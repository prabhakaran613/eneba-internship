
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('payment_status')->default('pending');
            $table->string('payment_method')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->string('payment_token_hash')->nullable()->unique();
            $table->timestamp('payment_token_expires_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropUnique(['payment_token_hash']);
            $table->dropColumn([
                'payment_status',
                'payment_method',
                'paid_at',
                'payment_token_hash',
                'payment_token_expires_at',
            ]);
        });
    }
};
