<?php

namespace App;

use App\Models\Customer;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class Ledger
{
    public function customers(User $user): Builder
    {
        $balance = Transaction::query()->selectRaw('COALESCE(SUM(CASE WHEN type = ? THEN amount ELSE -amount END), 0)', [TransactionType::Utang->value])
            ->whereColumn('customer_id', 'customers.id');
        $overdue = Transaction::query()
            ->selectRaw('COALESCE(SUM(amount - COALESCE((SELECT SUM(pa.amount) FROM payment_allocations pa WHERE pa.utang_id = transactions.id), 0)), 0)')
            ->whereColumn('customer_id', 'customers.id')
            ->where('type', TransactionType::Utang)
            ->where('due_date', '<', now('Asia/Manila')->toDateString());

        return $user->customers()->getQuery()->select('customers.*')
            ->addSelect(['outstanding_balance' => $balance, 'overdue_amount' => $overdue])
            ->withCasts(['outstanding_balance' => 'decimal:2', 'overdue_amount' => 'decimal:2']);
    }

    /** Financial writes and archive operations share a customer-row lock. */
    public function record(User $user, array $input): Transaction
    {
        return DB::transaction(function () use ($user, $input): Transaction {
            $customer = $user->customers()->whereKey($input['customer_id'])->lockForUpdate()->firstOrFail();
            $hash = hash('sha256', json_encode($input, JSON_THROW_ON_ERROR));
            $existing = $customer->transactions()->where('request_id', $input['request_id'])->lockForUpdate()->first();
            if ($existing) {
                if (! hash_equals($existing->request_hash, $hash)) {
                    throw ValidationException::withMessages(['request_id' => 'This request was already saved with different details. Reload before recording a new transaction.']);
                }

                return $existing->load(['customer', 'items']);
            }
            $type = TransactionType::from($input['type']);
            if ($customer->archived_at && $type === TransactionType::Utang) {
                throw ValidationException::withMessages(['customer_id' => 'Archived customers cannot receive new utang.']);
            }

            $items = [];
            $total = 0;
            foreach ($input['items'] ?? [] as $item) {
                $quantity = (int) $item['quantity'];
                $productId = isset($item['product_id']) ? (int) $item['product_id'] : null;
                $unitPrice = (string) $item['unit_price'];
                $name = (string) $item['name'];

                if ($productId) {
                    $product = $user->products()->whereKey($productId)->lockForUpdate()->firstOrFail();
                    if ($product->stock < $quantity) {
                        throw ValidationException::withMessages([
                            'items' => "Not enough stock for {$product->name} ({$product->stock} {$product->unit} available).",
                        ]);
                    }
                    $product->decrement('stock', $quantity);
                    $name = $product->name;
                    $unitPrice = (string) $product->price;
                }

                $subtotal = Money::cents($unitPrice) * $quantity;
                $total += $subtotal;
                if ($total > Money::MAX_CENTS) {
                    throw ValidationException::withMessages(['items' => 'The item total is too large.']);
                }
                $items[] = [
                    'product_id' => $productId,
                    'name' => $name,
                    'quantity' => $quantity,
                    'unit_price' => Money::decimal(Money::cents($unitPrice)),
                    'subtotal' => Money::decimal($subtotal),
                ];
            }
            $amount = $items ? $total : Money::cents((string) $input['amount']);
            $history = $customer->transactions()->orderBy('id')->lockForUpdate()->get();
            $balance = $history->sum(fn (Transaction $entry): int => Money::cents($entry->amount) * ($entry->type === TransactionType::Utang ? 1 : -1));
            if ($type === TransactionType::Payment && $amount > $balance) {
                throw ValidationException::withMessages(['amount' => "Payment cannot be greater than the customer's outstanding balance."]);
            }
            $creditLimitOverride = (bool) ($input['credit_limit_override'] ?? false);
            $creditLimitReason = trim((string) ($input['credit_limit_override_reason'] ?? ''));
            if ($type === TransactionType::Utang && $customer->credit_limit !== null) {
                $limit = Money::cents((string) $customer->credit_limit);
                $projectedBalance = $balance + $amount;
                if ($projectedBalance > $limit) {
                    if (! $creditLimitOverride || $creditLimitReason === '') {
                        throw ValidationException::withMessages([
                            'credit_limit_override' => 'This utang exceeds the customer credit limit. Record an authorized exception and provide a reason.',
                        ]);
                    }
                } else {
                    $creditLimitOverride = false;
                    $creditLimitReason = '';
                }
            } elseif ($type === TransactionType::Utang) {
                $creditLimitOverride = false;
                $creditLimitReason = '';
            }

            $entry = new Transaction([
                'type' => $type, 'amount' => Money::decimal($amount),
                'due_date' => $input['due_date'] ?? null, 'notes' => $input['notes'] ?? null,
                'request_id' => $input['request_id'], 'request_hash' => $hash,
                'credit_limit_override' => $creditLimitOverride,
                'credit_limit_override_reason' => $creditLimitOverride ? $creditLimitReason : null,
            ]);
            $entry->user()->associate($user);
            $entry->customer()->associate($customer);
            $entry->save();
            $entry->items()->createMany($items);

            if ($type === TransactionType::Payment) {
                $allocated = DB::table('payment_allocations')
                    ->whereIn('utang_id', $history->pluck('id'))
                    ->selectRaw('utang_id, SUM(amount) AS paid')->groupBy('utang_id')->pluck('paid', 'utang_id');
                $remaining = $amount;
                foreach ($history as $debt) {
                    if ($debt->type !== TransactionType::Utang || $remaining === 0) {
                        continue;
                    }
                    $unpaid = Money::cents($debt->amount) - Money::cents((string) ($allocated[$debt->id] ?? '0'));
                    $portion = min($remaining, $unpaid);
                    if ($portion > 0) {
                        DB::table('payment_allocations')->insert([
                            'payment_id' => $entry->id, 'utang_id' => $debt->id, 'amount' => Money::decimal($portion),
                        ]);
                        $remaining -= $portion;
                    }
                }
            }

            return $entry->load(['customer', 'items']);
        }, 3);
    }
}
