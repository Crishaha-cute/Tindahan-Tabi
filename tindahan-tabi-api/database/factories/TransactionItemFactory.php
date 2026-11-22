<?php

namespace Database\Factories;

use App\Models\Transaction;
use Illuminate\Database\Eloquent\Factories\Factory;

class TransactionItemFactory extends Factory
{
    public function definition(): array
    {
        return ['transaction_id' => Transaction::factory(), 'name' => 'Rice', 'quantity' => 2, 'unit_price' => '50.00', 'subtotal' => '100.00'];
    }
}
