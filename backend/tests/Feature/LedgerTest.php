<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class LedgerTest extends TestCase
{
    private bool $transactionStarted = false;

    protected function setUp(): void
    {
        parent::setUp();
        $database = getenv('LEDGER_TEST_DATABASE');
        if (! $database) {
            $this->markTestSkipped('Set LEDGER_TEST_DATABASE to the migrated local MySQL database. Tests roll back their own records.');
        }
        config(['database.default' => 'mysql', 'database.connections.mysql.database' => $database]);
        DB::beginTransaction();
        $this->transactionStarted = true;
    }

    protected function tearDown(): void
    {
        if ($this->transactionStarted) {
            DB::rollBack();
        }
        parent::tearDown();
    }

    public function test_customer_credit_payment_and_session_round_trip_preserve_balance(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);
        $customer = $this->postJson('/api/customers', ['name' => 'Juan Dela Cruz'])
            ->assertSuccessful()->assertJsonPath('data.outstanding_balance', '0.00')->json('data.id');
        $credit = $this->postJson('/api/transactions', $this->entry($customer, 'UTANG', '160.00'))
            ->assertCreated()->assertJsonPath('data.amount', '160.00')->json('data.id');
        $this->getJson("/api/customers/$customer")->assertJsonPath('data.outstanding_balance', '160.00');
        $this->postJson('/api/transactions', $this->entry($customer, 'PAYMENT', '100.00'))->assertCreated();
        $this->getJson("/api/customers/$customer")->assertJsonPath('data.outstanding_balance', '60.00');

        Auth::guard('web')->logout();
        $this->app['auth']->forgetGuards();
        $this->getJson("/api/customers/$customer")->assertUnauthorized();
        $this->actingAs($user->fresh());
        $this->getJson("/api/customers/$customer")->assertJsonPath('data.outstanding_balance', '60.00');
        $this->getJson("/api/transactions?customer_id=$customer")->assertJsonCount(2, 'data');
        $this->getJson("/api/transactions/$credit")->assertJsonPath('data.type', 'UTANG');
        $this->postJson('/api/transactions', $this->entry($customer, 'PAYMENT', '100.00'))
            ->assertUnprocessable()->assertJsonValidationErrors('amount');
        $this->assertSame(2, Transaction::where('customer_id', $customer)->count());
        $this->postJson('/api/transactions', $this->entry($customer, 'PAYMENT', '60.00'))->assertCreated();
        $this->getJson("/api/customers/$customer")->assertJsonPath('data.outstanding_balance', '0.00')->assertJsonPath('data.overdue_amount', '0.00');
    }

    public function test_customer_search_edit_and_archive_preserve_history_and_allow_collection(): void
    {
        $user = User::factory()->create();
        $customer = Customer::factory()->for($user)->create(['name' => 'Juan', 'phone' => '09171234567']);
        Transaction::factory()->for($customer)->create();
        $this->actingAs($user);
        $this->getJson('/api/customers?search=0917123')->assertJsonCount(1, 'data');
        $this->patchJson("/api/customers/$customer->id", ['name' => 'Juan Updated', 'notes' => 'Suki'])
            ->assertOk()->assertJsonPath('data.outstanding_balance', '160.00');
        $this->patchJson("/api/customers/$customer->id/archive")->assertOk();
        $this->getJson('/api/customers')->assertJsonCount(0, 'data');
        $this->getJson('/api/customers?status=archived')->assertJsonCount(1, 'data');
        $this->getJson("/api/transactions?customer_id=$customer->id")->assertJsonCount(1, 'data');
        $this->postJson('/api/transactions', $this->entry($customer->id, 'UTANG', '10.00'))->assertUnprocessable();
        $this->postJson('/api/transactions', $this->entry($customer->id, 'PAYMENT', '160.00'))->assertCreated();
    }

    public function test_other_owner_cannot_read_or_write_customer_or_transactions(): void
    {
        $customer = Customer::factory()->create();
        $transaction = Transaction::factory()->for($customer)->create();
        $this->actingAs(User::factory()->create());
        $this->getJson('/api/customers')->assertJsonCount(0, 'data');
        $this->getJson('/api/transactions')->assertJsonCount(0, 'data');
        $this->getJson("/api/customers/$customer->id")->assertNotFound();
        $this->patchJson("/api/customers/$customer->id", ['name' => 'Changed'])->assertNotFound();
        $this->patchJson("/api/customers/$customer->id/archive")->assertNotFound();
        $this->getJson("/api/transactions/$transaction->id")->assertNotFound();
        $this->getJson("/api/transactions?customer_id=$customer->id")->assertNotFound();
        foreach (['UTANG', 'PAYMENT'] as $type) {
            $this->postJson('/api/transactions', $this->entry($customer->id, $type, '1.00'))->assertNotFound();
        }
        $this->assertSame(1, $customer->transactions()->count());
        $this->assertNull($customer->fresh()->archived_at);
        $this->getJson('/api/dashboard')->assertJsonPath('data.total_outstanding', '0.00');
    }

    public function test_financial_request_retries_do_not_duplicate_records(): void
    {
        $customer = Customer::factory()->create();
        $this->actingAs($customer->user);
        $payload = $this->entry($customer->id, 'UTANG', '160.00');
        $id = $this->postJson('/api/transactions', $payload)->assertCreated()->json('data.id');
        $this->postJson('/api/transactions', $payload)->assertCreated()->assertJsonPath('data.id', $id);
        $this->postJson('/api/transactions', [...$payload, 'amount' => '170.00'])->assertUnprocessable();
        $payment = $this->entry($customer->id, 'PAYMENT', '100.00');
        $this->postJson('/api/transactions', $payment)->assertCreated();
        $this->postJson('/api/transactions', $payment)->assertCreated();
        $this->assertSame(2, $customer->transactions()->count());
        $this->getJson("/api/customers/$customer->id")->assertJsonPath('data.outstanding_balance', '60.00');
    }

    public function test_item_totals_are_calculated_server_side_and_invalid_items_save_nothing(): void
    {
        $customer = Customer::factory()->create();
        $this->actingAs($customer->user);
        $payload = [...$this->entry($customer->id, 'UTANG', '1.00'), 'items' => [
            ['name' => 'Rice', 'quantity' => 2, 'unit_price' => '50.00'],
            ['name' => 'Sardines', 'quantity' => 3, 'unit_price' => '20.00'],
        ]];
        $this->postJson('/api/transactions', $payload)->assertCreated()
            ->assertJsonPath('data.amount', '160.00')->assertJsonPath('data.items.0.subtotal', '100.00');
        $payload['request_id'] = (string) Str::uuid();
        $payload['items'][1]['quantity'] = -1;
        $this->postJson('/api/transactions', $payload)->assertUnprocessable();
        $this->assertSame(1, $customer->transactions()->count());
        $this->assertSame('Rice', $customer->transactions()->first()->items()->first()->name);
    }

    public function test_fifo_allocations_settle_old_debt_before_new_and_dashboard_uses_real_totals(): void
    {
        $this->travelTo(now('Asia/Manila')->setDate(2026, 10, 22)->setTime(12, 0));
        $customer = Customer::factory()->create();
        $this->actingAs($customer->user);
        $this->postJson('/api/transactions', [...$this->entry($customer->id, 'UTANG', '160.00'), 'due_date' => '2026-10-20'])->assertCreated();
        $this->postJson('/api/transactions', [...$this->entry($customer->id, 'UTANG', '40.00'), 'due_date' => '2026-12-01'])->assertCreated();
        $this->postJson('/api/transactions', $this->entry($customer->id, 'PAYMENT', '100.00'))->assertCreated();
        $this->getJson('/api/dashboard')->assertOk()
            ->assertJsonPath('data.total_outstanding', '100.00')
            ->assertJsonPath('data.payments_today', '100.00')
            ->assertJsonPath('data.overdue_amount', '60.00')
            ->assertJsonPath('data.customers_with_balance', 1)
            ->assertJsonPath('data.overdue_customers', 1);
        $this->postJson('/api/transactions', $this->entry($customer->id, 'PAYMENT', '60.00'))->assertCreated();
        $this->getJson("/api/customers/$customer->id")->assertJsonPath('data.outstanding_balance', '40.00')
            ->assertJsonPath('data.overdue_amount', '0.00');
    }

    public static function invalidAmounts(): array
    {
        return [['0'], ['-1'], ['0.001'], ['1e2'], ['10000000000.00'], ['not money']];
    }

    #[DataProvider('invalidAmounts')]
    public function test_invalid_amount_returns_422_without_saving(string $amount): void
    {
        $customer = Customer::factory()->create();
        $this->actingAs($customer->user);
        $this->postJson('/api/transactions', $this->entry($customer->id, 'UTANG', $amount))
            ->assertUnprocessable()->assertJsonValidationErrors('amount');
        $this->assertSame(0, $customer->transactions()->count());
    }

    public function test_private_endpoints_return_401_without_authentication(): void
    {
        foreach (['/api/customers', '/api/customers/1', '/api/transactions', '/api/transactions/1', '/api/dashboard'] as $url) {
            $this->getJson($url)->assertUnauthorized();
        }
        $this->postJson('/api/customers', ['name' => 'Juan'])->assertUnauthorized();
        $this->postJson('/api/transactions', $this->entry(1, 'UTANG', '160.00'))->assertUnauthorized();
        $this->patchJson('/api/customers/1', ['name' => 'Juan'])->assertUnauthorized();
        $this->patchJson('/api/customers/1/archive')->assertUnauthorized();
    }

    public function test_customer_validation_and_owner_fields_cannot_be_overridden(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $this->actingAs($user);
        $this->postJson('/api/customers', [])->assertUnprocessable()->assertJsonValidationErrors('name');
        $id = $this->postJson('/api/customers', ['name' => 'Juan', 'user_id' => $other->id, 'outstanding_balance' => '999.00'])
            ->assertSuccessful()->assertJsonPath('data.outstanding_balance', '0.00')->json('data.id');
        $this->assertSame($user->id, Customer::findOrFail($id)->user_id);
    }

    public function test_customer_credit_limit_prevents_overage_and_records_authorized_exception(): void
    {
        $customer = Customer::factory()->create();
        $this->actingAs($customer->user);

        $this->patchJson("/api/customers/$customer->id", [
            'name' => $customer->name,
            'credit_limit' => '100.00',
        ])
            ->assertOk()
            ->assertJsonPath('data.credit_limit', '100.00')
            ->assertJsonPath('data.available_credit', '100.00');

        $this->postJson('/api/transactions', $this->entry($customer->id, 'UTANG', '85.00'))
            ->assertCreated();
        $this->getJson("/api/customers/$customer->id")
            ->assertJsonPath('data.outstanding_balance', '85.00')
            ->assertJsonPath('data.available_credit', '15.00');

        $this->postJson('/api/transactions', $this->entry($customer->id, 'UTANG', '20.00'))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('credit_limit_override');

        $exception = $this->entry($customer->id, 'UTANG', '20.00');
        $this->postJson('/api/transactions', [
            ...$exception,
            'credit_limit_override' => true,
            'credit_limit_override_reason' => 'Approved for a long-time customer',
        ])
            ->assertCreated()
            ->assertJsonPath('data.credit_limit_override', true)
            ->assertJsonPath('data.credit_limit_override_reason', 'Approved for a long-time customer');

        $this->getJson("/api/customers/$customer->id")
            ->assertJsonPath('data.outstanding_balance', '105.00')
            ->assertJsonPath('data.available_credit', '0.00');

        $this->postJson('/api/transactions', $this->entry($customer->id, 'PAYMENT', '105.00'))
            ->assertCreated();
        $this->getJson("/api/customers/$customer->id")
            ->assertJsonPath('data.available_credit', '100.00');
    }

    private function entry(int $customer, string $type, string $amount): array
    {
        return ['customer_id' => $customer, 'type' => $type, 'amount' => $amount, 'request_id' => (string) Str::uuid()];
    }
}
