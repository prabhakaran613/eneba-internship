<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\OrderStockService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AdminOrderController extends Controller
{
    public function index()
    {
        $orders = Order::with('items.product')
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'orders' => $orders,
        ]);
    }

    public function show($id)
    {
        $order = Order::with('items.product')->find($id);

        if (!$order) {
            return response()->json([
                'success' => false,
                'message' => 'Order not found.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'order' => $order,
        ]);
    }

    public function updateStatus(
        Request $request,
        $id,
        OrderStockService $stockService
    ) {
        $validated = $request->validate([
            'status' => [
                'required',
                'string',
                Rule::in([
                    'pending',
                    'processing',
                    'completed',
                    'cancelled',
                ]),
            ],
        ]);

        try {
            $result = DB::transaction(function () use (
                $id,
                $validated,
                $stockService
            ) {
                $order = Order::where('id', $id)
                    ->lockForUpdate()
                    ->first();

                if (!$order) {
                    return [
                        'error' => 'Order not found.',
                        'status' => 404,
                    ];
                }

                $newStatus = $validated['status'];
                $currentStatus = $order->status;

                if ($currentStatus === $newStatus) {
                    return [
                        'order' => $order->load('items.product'),
                        'message' => 'Order status is already ' . $newStatus . '.',
                    ];
                }

                // Final states cannot be changed.
                if (in_array($currentStatus, [
                    'completed',
                    'cancelled',
                    'expired',
                ], true)) {
                    return [
                        'error' => "A {$currentStatus} order cannot be changed.",
                        'status' => 422,
                    ];
                }

                // Paid orders need a separate refund workflow.
                if (
                    $newStatus === 'cancelled' &&
                    $order->payment_status === 'successful'
                ) {
                    return [
                        'error' => 'Paid orders cannot be cancelled through this endpoint. A refund workflow is required.',
                        'status' => 422,
                    ];
                }

                // Processing and completion require successful payment.
                if (
                    in_array($newStatus, ['processing', 'completed'], true) &&
                    $order->payment_status !== 'successful'
                ) {
                    return [
                        'error' => 'An order must be paid before it can be processed or completed.',
                        'status' => 422,
                    ];
                }

                // Restore unpaid order stock exactly once.
                if ($newStatus === 'cancelled') {
                    $stockService->restore($order);
                }

                $order->status = $newStatus;
                $order->save();

                return [
                    'order' => $order->fresh('items.product'),
                    'message' => 'Order status updated successfully.',
                ];
            });

            if (isset($result['error'])) {
                return response()->json([
                    'success' => false,
                    'message' => $result['error'],
                ], $result['status']);
            }

            return response()->json([
                'success' => true,
                'message' => $result['message'],
                'order' => $result['order'],
            ]);

        } catch (\Throwable $error) {
            report($error);

            return response()->json([
                'success' => false,
                'message' => 'Unable to update order status.',
            ], 500);
        }
    }
}
