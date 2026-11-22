<?php

namespace Database\Seeders;

use App\Ledger;
use App\Models\Customer;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class TransactionSeeder extends Seeder
{
    public function run(Ledger $ledger): void
    {
        if (! app()->environment('local', 'testing')) {
            return;
        }
        $customer = Customer::factory()->create();
        foreach ([['UTANG', '160.00'], ['PAYMENT', '100.00']] as [$type, $amount]) {
            $ledger->record($customer->user, [
                'customer_id' => $customer->id, 'type' => $type, 'amount' => $amount, 'request_id' => (string) Str::uuid(),
            ]);
        }
    }
}
