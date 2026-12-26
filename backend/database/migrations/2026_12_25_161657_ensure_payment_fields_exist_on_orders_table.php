<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {

            if (!Schema::hasColumn('orders', 'payment_status')) {
                $table->string('payment_status')->default('pending');
            }

            if (!Schema::hasColumn('orders', 'payment_method')) {
                $table->string('payment_method')->nullable();
            }

            if (!Schema::hasColumn('orders', 'paid_at')) {
                $table->timestamp('paid_at')->nullable();
            }

            if (!Schema::hasColumn('orders', 'payment_token_hash')) {
                $table->string('payment_token_hash')->nullable();
            }

            if (!Schema::hasColumn('orders', 'payment_token_expires_at')) {
                $table->timestamp('payment_token_expires_at')->nullable();
            }
        });

        // Add the unique index only if it does not already exist.
        $indexes = collect(
            \Illuminate\Support\Facades\DB::select(
                "PRAGMA index_list('orders')"
            )
        );

        if (!$indexes->contains(
            fn ($index) => $index->name === 'orders_payment_token_hash_unique'
        )) {
            Schema::table('orders', function (Blueprint $table) {
                $table->unique(
                    'payment_token_hash',
                    'orders_payment_token_hash_unique'
                );
            });
        }
    }

    public function down(): void
    {
        // Intentionally leave existing order data and columns untouched.
    }
};
