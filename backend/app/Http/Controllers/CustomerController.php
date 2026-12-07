<?php

namespace App\Http\Controllers;

use App\Http\Resources\CustomerResource;
use App\Ledger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CustomerController extends Controller
{
    public function index(Request $request, Ledger $ledger): AnonymousResourceCollection
    {
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', Rule::in(['active', 'archived', 'all'])],
            'sort' => ['nullable', Rule::in(['name', 'balance', 'date'])],
            'order' => ['nullable', Rule::in(['asc', 'desc'])],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);
        $query = $ledger->customers($request->user());
        $status = $data['status'] ?? 'active';
        if ($status === 'active') {
            $query->whereNull('archived_at');
        } elseif ($status === 'archived') {
            $query->whereNotNull('archived_at');
        }
        if (! empty($data['search'])) {
            $term = '%'.$data['search'].'%';
            $query->where(fn ($q) => $q->where('name', 'like', $term)->orWhere('phone', 'like', $term));
        }
        if (! empty($data['date_from'])) {
            $query->whereDate('customers.created_at', '>=', $data['date_from']);
        }
        if (! empty($data['date_to'])) {
            $query->whereDate('customers.created_at', '<=', $data['date_to']);
        }

        $sort = $data['sort'] ?? 'name';
        $order = $data['order'] ?? 'asc';
        if ($sort === 'balance') {
            $query->orderBy('outstanding_balance', $order);
        } elseif ($sort === 'date') {
            $query->orderBy('customers.created_at', $order);
        } else {
            $query->orderBy('name', $order);
        }

        return CustomerResource::collection($query->orderBy('id')->paginate(20));
    }

    public function store(Request $request, Ledger $ledger): JsonResponse
    {
        $customer = $request->user()->customers()->create($this->validated($request));

        return (new CustomerResource($ledger->customers($request->user())->findOrFail($customer->id)))->response()->setStatusCode(201);
    }

    public function show(Request $request, string $customer, Ledger $ledger): CustomerResource
    {
        return new CustomerResource($ledger->customers($request->user())->findOrFail($customer));
    }

    public function update(Request $request, string $customer, Ledger $ledger): CustomerResource
    {
        $record = $request->user()->customers()->findOrFail($customer);
        $record->update($this->validated($request));

        return new CustomerResource($ledger->customers($request->user())->findOrFail($customer));
    }

    public function archive(Request $request, string $customer, Ledger $ledger): CustomerResource
    {
        DB::transaction(function () use ($request, $customer): void {
            $record = $request->user()->customers()->whereKey($customer)->lockForUpdate()->firstOrFail();
            $record->archived_at ??= now();
            $record->save();
        });

        return new CustomerResource($ledger->customers($request->user())->findOrFail($customer));
    }

    public function destroy(Request $request, string $customer): JsonResponse
    {
        DB::transaction(function () use ($request, $customer): void {
            $record = $request->user()->customers()->whereKey($customer)->lockForUpdate()->firstOrFail();
            $transactionIds = $record->transactions()->pluck('id');

            if ($transactionIds->isNotEmpty()) {
                DB::table('payment_allocations')
                    ->whereIn('payment_id', $transactionIds)
                    ->orWhereIn('utang_id', $transactionIds)
                    ->delete();
                DB::table('transaction_items')
                    ->whereIn('transaction_id', $transactionIds)
                    ->delete();
                DB::table('transactions')
                    ->whereIn('id', $transactionIds)
                    ->delete();
            }

            $record->delete();
        });

        return response()->json(['data' => ['message' => 'Customer deleted.']]);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:40'],
            'address' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string', 'max:5000'],
            'credit_limit' => ['nullable', 'regex:/^\d{1,10}(\.\d{1,2})?$/', 'numeric', 'max:9999999999.99'],
        ]);
    }
}
