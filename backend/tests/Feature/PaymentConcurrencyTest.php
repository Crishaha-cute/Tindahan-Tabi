<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\Process\InputStream;
use Symfony\Component\Process\Process;
use Tests\TestCase;

class PaymentConcurrencyTest extends TestCase
{
    public function test_two_simultaneous_payments_cannot_overpay_the_customer(): void
    {
        $database = getenv('LEDGER_TEST_DATABASE');
        if (! $database) {
            $this->markTestSkipped('Set LEDGER_TEST_DATABASE to run the local MySQL concurrency test.');
        }
        config(['database.default' => 'mysql', 'database.connections.mysql.database' => $database]);
        $user = User::factory()->create();
        $customer = Customer::factory()->for($user)->create();
        $debt = Transaction::factory()->for($customer)->create(['amount' => '160.00']);
        $first = null;
        $second = null;
        try {
            $input = new InputStream;
            $first = new Process([PHP_BINARY, base_path('tests/Fixtures/record-ledger-payment.php'), $database, (string) $user->id, (string) $customer->id, (string) Str::uuid(), 'hold']);
            $first->setInput($input)->setTimeout(20)->start();
            $this->assertTrue($first->waitUntil(fn ($type, $output): bool => str_contains($output, 'LOCKED')));
            $second = new Process([PHP_BINARY, base_path('tests/Fixtures/record-ledger-payment.php'), $database, (string) $user->id, (string) $customer->id, (string) Str::uuid(), 'run']);
            $second->setTimeout(20)->start();
            $this->assertTrue($second->waitUntil(fn ($type, $output): bool => str_contains($output, 'STARTED')));
            $input->write("continue\n");
            $input->close();
            $first->wait();
            $second->wait();
            $this->assertSame(0, $first->getExitCode(), $first->getErrorOutput());
            $this->assertSame(0, $second->getExitCode(), $second->getErrorOutput());
            $this->assertStringContainsString('CREATED', $first->getOutput());
            $this->assertStringContainsString('REJECTED', $second->getOutput());
            $this->assertSame(2, $customer->transactions()->count());
            $this->actingAs($user)->getJson("/api/customers/$customer->id")->assertJsonPath('data.outstanding_balance', '60.00');
        } finally {
            $first?->stop();
            $second?->stop();
            // Only records created by this test are removed; no shared records are touched.
            DB::table('payment_allocations')->where('utang_id', $debt->id)->delete();
            $customer->transactions()->delete();
            $customer->delete();
            $user->delete();
        }
    }
}
