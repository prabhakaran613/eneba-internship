<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class OrderController extends Controller
{
    public function store(Request $request)
    {
        $customer = Auth::guard('sanctum')->user();

        if ($customer && $customer->is_admin) {
            return response()->json([
                'success' => false,
                'message' => 'Administrators cannot place customer orders.',
            ], 403);
        }

        $rules = [
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|integer|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
        ];

        if (!$customer) {
            $rules['customer_name'] = 'required|string|max:255';
            $rules['customer_email'] = 'required|email|max:255';
        }

        $validator = Validator::make($request->all(), $rules);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid order details.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $validated = $validator->validated();

        // Generate a secure payment token.
        $paymentToken = Str::random(64);

        try {
            $order = DB::transaction(function () use (
                $validated,
                $customer,
                $paymentToken
            ) {
                $total = 0;
                $orderProducts = [];
                $quantities = [];

                // Combine duplicate product entries.
                foreach ($validated['items'] as $item) {
                    $productId = (int) $item['product_id'];
                    $quantity = (int) $item['quantity'];

                    $quantities[$productId] =
                        ($quantities[$productId] ?? 0) + $quantity;
                }

                ksort($quantities);

                // Check stock and calculate database prices.
                foreach ($quantities as $productId => $quantity) {
                    $product = Product::where('id', $productId)
                        ->lockForUpdate()
                        ->firstOrFail();

                    if ($product->stock < $quantity) {
                        throw new \RuntimeException(
                            "Insufficient stock for {$product->name}. Available: {$product->stock}, requested: {$quantity}."
                        );
                    }

                    $price = (float) $product->price;

                    $total += $price * $quantity;

                    $orderProducts[] = [
                        'product' => $product,
                        'quantity' => $quantity,
                        'price' => $price,
                    ];
                }

                // Create the order with pending payment.
                $order = Order::create([
                    'user_id' => $customer?->id,
                    'customer_name' => $customer
                        ? $customer->name
                        : $validated['customer_name'],
                    'customer_email' => $customer
                        ? $customer->email
                        : $validated['customer_email'],
                    'total_amount' => $total,
                    'status' => 'pending',
                    'payment_status' => 'pending',
                    'payment_token_hash' => hash(
                        'sha256',
                        $paymentToken
                    ),
                    'payment_token_expires_at' => now()->addHours(24),
                ]);

                // Create order items and reserve stock.
                foreach ($orderProducts as $item) {
                    $order->items()->create([
                        'product_id' => $item['product']->id,
                        'quantity' => $item['quantity'],
                        'unit_price' => $item['price'],
                    ]);

                    $item['product']->decrement(
                        'stock',
                        $item['quantity']
                    );
                }

                return $order->load('items.product');
            });

            return response()->json([
                'success' => true,
                'message' => 'Order created successfully. Proceed to demo payment.',
                'order' => $order,
                'payment_token' => $paymentToken,
            ], 201);

        } catch (\RuntimeException $error) {
            return response()->json([
                'success' => false,
                'message' => $error->getMessage(),
            ], 422);

        } catch (\Throwable $error) {
            report($error);

            return response()->json([
                'success' => false,
                'message' => 'Unable to create the order.',
            ], 500);
        }
    }
}
