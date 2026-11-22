<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->string('name');
            $table->string('phone', 40)->nullable();
            $table->string('address', 500)->nullable();
            $table->text('notes')->nullable();
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'archived_at', 'name']);
        });
        Schema::create('transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->foreignId('customer_id')->constrained()->restrictOnDelete();
            $table->string('type', 16);
            $table->decimal('amount', 12, 2);
            $table->date('due_date')->nullable();
            $table->text('notes')->nullable();
            $table->uuid('request_id');
            $table->string('request_hash', 64);
            $table->timestamps();
            $table->unique(['customer_id', 'request_id']);
            $table->index(['user_id', 'created_at', 'id']);
            $table->index(['customer_id', 'type', 'due_date']);
        });
        Schema::create('transaction_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('transaction_id')->constrained()->restrictOnDelete();
            // Reserved for a future catalog; API only accepts manual items for now.
            $table->unsignedBigInteger('product_id')->nullable();
            $table->string('name');
            $table->unsignedInteger('quantity');
            $table->decimal('unit_price', 12, 2);
            $table->decimal('subtotal', 12, 2);
            $table->timestamps();
        });
        Schema::create('payment_allocations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_id')->constrained('transactions')->restrictOnDelete();
            $table->foreignId('utang_id')->constrained('transactions')->restrictOnDelete();
            $table->decimal('amount', 12, 2);
            $table->unique(['payment_id', 'utang_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_allocations');
        Schema::dropIfExists('transaction_items');
        Schema::dropIfExists('transactions');
        Schema::dropIfExists('customers');
    }
};
