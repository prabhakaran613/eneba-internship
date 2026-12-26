<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Product;
use RuntimeException;

class OrderStockService
{
    /**
     * Restore stock for an unpaid order exactly once.
     *
     * The caller must execute this inside a database transaction
     * and lock the order before calling this method.
     */
    public function restore(Order $order): bool
    {
        // Never restore stock for a successfully paid order.
        if ($order->payment_status === 'successful') {
            return false;
        }

        // Prevent duplicate stock restoration.
        if ($order->stock_restored_at !== null) {
            return false;
        }

        $order->loadMissing('items');

        foreach ($order->items as $item) {
            $product = Product::where('id', $item->product_id)
                ->lockForUpdate()
                ->first();

            if (!$product) {
                throw new RuntimeException(
                    "Product ID {$item->product_id} was not found. Stock restoration stopped."
                );
            }

            $product->increment('stock', $item->quantity);
        }

        $order->stock_restored_at = now();
        $order->save();

        return true;
    }
}
