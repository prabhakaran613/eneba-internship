<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('orders', 'payment_status')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->string('payment_status')->default('pending');
            });
        }

        if (!Schema::hasColumn('orders', 'payment_method')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->string('payment_method')->nullable();
            });
        }

        if (!Schema::hasColumn('orders', 'paid_at')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->timestamp('paid_at')->nullable();
            });
        }

        if (!Schema::hasColumn('orders', 'payment_token_hash')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->string('payment_token_hash')->nullable();
            });
        }

        if (!Schema::hasColumn('orders', 'payment_token_expires_at')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->timestamp('payment_token_expires_at')->nullable();
            });
        }
    }

    public function down(): void
    {
        // Intentionally preserve existing order data and columns.
    }
};
