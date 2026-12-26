<?php

namespace App\Console\Commands;

use App\Models\Order;
use App\Services\OrderStockService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ExpireUnpaidOrders extends Command
{
    protected $signature = 'orders:expire-unpaid';

    protected $description = 'Expire unpaid orders and restore reserved stock';

    public function handle(OrderStockService $stockService): int
    {
        $expiredCount = 0;

        // Find unpaid orders whose payment window has expired.
        $orderIds = Order::whereIn('status', ['pending'])
            ->whereIn('payment_status', ['pending', 'failed'])
            ->whereNotNull('payment_token_expires_at')
            ->where('payment_token_expires_at', '<=', now())
            ->pluck('id');

        foreach ($orderIds as $orderId) {
            try {
                $expired = DB::transaction(function () use (
                    $orderId,
                    $stockService
                ) {
                    $order = Order::where('id', $orderId)
                        ->lockForUpdate()
                        ->first();

                    // Recheck all conditions after acquiring the lock.
                    if (
                        !$order ||
                        $order->status !== 'pending' ||
                        !in_array($order->payment_status, ['pending', 'failed'], true) ||
                        !$order->payment_token_expires_at ||
                        $order->payment_token_expires_at->isFuture()
                    ) {
                        return false;
                    }

                    // Restore reserved stock exactly once.
                    $stockService->restore($order);

                    $order->status = 'expired';
                    $order->save();

                    return true;
                });

                if ($expired) {
                    $expiredCount++;
                }

            } catch (\Throwable $error) {
                report($error);

                $this->error(
                    "Could not expire order #{$orderId}: {$error->getMessage()}"
                );
            }
        }

        $this->info("Expired {$expiredCount} unpaid order(s).");

        return self::SUCCESS;
    }
}
