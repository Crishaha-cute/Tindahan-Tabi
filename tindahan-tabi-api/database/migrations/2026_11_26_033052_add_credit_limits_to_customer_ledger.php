<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->decimal('credit_limit', 12, 2)->nullable()->after('notes');
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->boolean('credit_limit_override')->default(false)->after('notes');
            $table->text('credit_limit_override_reason')->nullable()->after('credit_limit_override');
        });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropColumn(['credit_limit_override', 'credit_limit_override_reason']);
        });

        Schema::table('customers', function (Blueprint $table) {
            $table->dropColumn('credit_limit');
        });
    }
};
