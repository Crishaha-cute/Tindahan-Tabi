<?php

namespace Database\Factories;

use App\Models\Customer;
use App\TransactionType;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class TransactionFactory extends Factory
{
    public function definition(): array
    {
        return [
            'customer_id' => Customer::factory(),
            'user_id' => fn (array $attributes) => Customer::findOrFail($attributes['customer_id'])->user_id,
            'type' => TransactionType::Utang, 'amount' => '160.00',
            'request_id' => (string) Str::uuid(), 'request_hash' => hash('sha256', 'factory'),
        ];
    }
}
