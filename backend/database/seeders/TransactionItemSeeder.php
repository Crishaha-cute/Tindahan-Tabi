<?php

namespace Database\Seeders;

use App\Ledger;
use App\Models\Customer;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class TransactionItemSeeder extends Seeder
{
    public function run(Ledger $ledger): void
    {
        if (! app()->environment('local', 'testing')) {
            return;
        }
        $customer = Customer::factory()->create();
        $ledger->record($customer->user, [
            'customer_id' => $customer->id, 'type' => 'UTANG', 'request_id' => (string) Str::uuid(),
            'items' => [
                ['name' => 'Rice', 'quantity' => 2, 'unit_price' => '50.00'],
                ['name' => 'Sardines', 'quantity' => 3, 'unit_price' => '20.00'],
            ],
        ]);
    }
}
