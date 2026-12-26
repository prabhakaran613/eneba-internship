<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\OrderStockService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OrderPaymentController extends Controller
{
    public function simulate(
        Request $request,
        int $id,
        OrderStockService $stockService
    ) {
        $validated = $request->validate([
            'payment_token' => ['required', 'string'],
            'payment_method' => ['required', 'in:card,paypal,bank_transfer'],
            'outcome' => ['required', 'in:successful,failed'],
        ]);

        try {
            $result = DB::transaction(function () use (
                $validated,
                $id,
                $stockService
            ) {
                $order = Order::where('id', $id)
                    ->lockForUpdate()
                    ->firstOrFail();

                // Verify the payment token.
                if (
                    !$order->payment_token_hash ||
                    !hash_equals(
                        $order->payment_token_hash,
                        hash('sha256', $validated['payment_token'])
                    )
                ) {
                    abort(403, 'Invalid payment token.');
                }

                // Already-paid orders remain valid even after token expiry.
                if ($order->payment_status === 'successful') {
                    return [
                        'order' => $order->load('items.digitalKeys', 'items.product'),
                        'already_paid' => true,
                        'expired' => false,
                    ];
                }

                // Reject cancelled and previously expired orders.
                if (in_array($order->status, ['cancelled', 'expired'], true)) {
                    abort(422, 'This order is no longer payable.');
                }

                // Expire the order and restore stock if its payment window ended.
                if (
                    $order->payment_token_expires_at &&
                    $order->payment_token_expires_at->isPast()
                ) {
                    $stockService->restore($order);

                    $order->status = 'expired';
                    $order->save();

                    return [
                        'order' => $order->load('items.product'),
                        'already_paid' => false,
                        'expired' => true,
                    ];
                }

                $order->payment_method = $validated['payment_method'];

                // Simulate a failed payment. Stock remains reserved for retry.
                if ($validated['outcome'] === 'failed') {
                    $order->payment_status = 'failed';
                    $order->save();

                    return [
                        'order' => $order->load('items.digitalKeys', 'items.product'),
                        'already_paid' => false,
                        'expired' => false,
                    ];
                }

                // Simulate successful payment.
                $order->payment_status = 'successful';
                $order->paid_at = now();
                $order->status = 'processing';
                $order->save();

                $order->load('items');

                // Generate one unique demo key for each purchased unit.
                foreach ($order->items as $item) {
                    $existingKeys = $item->digitalKeys()->count();
                    $missingKeys = $item->quantity - $existingKeys;

                    for ($i = 0; $i < $missingKeys; $i++) {
                        $item->digitalKeys()->create([
                            'key_code' => 'DEMO-' . Str::upper(Str::random(20)),
                            'status' => 'active',
                        ]);
                    }
                }

                return [
                    'order' => $order->load('items.digitalKeys', 'items.product'),
                    'already_paid' => false,
                    'expired' => false,
                ];
            });

            if ($result['expired']) {
                return response()->json([
                    'success' => false,
                    'message' => 'Payment window expired. Reserved stock has been restored.',
                    'order' => $result['order'],
                ], 422);
            }

            return response()->json([
                'success' => true,
                'message' => $result['order']->payment_status === 'successful'
                    ? 'Simulated payment successful. Demo keys are available.'
                    : 'Simulated payment failed. You may try again.',
                'order' => $result['order'],
                'already_paid' => $result['already_paid'],
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $error) {
            return response()->json([
                'success' => false,
                'message' => 'Order not found.',
            ], 404);

        } catch (\Symfony\Component\HttpKernel\Exception\HttpException $error) {
            return response()->json([
                'success' => false,
                'message' => $error->getMessage(),
            ], $error->getStatusCode());

        } catch (\Throwable $error) {
            report($error);

            return response()->json([
                'success' => false,
                'message' => 'Unable to process simulated payment.',
            ], 500);
        }
    }
}
