<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\Request;

class CustomerOrderController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        // Prevent administrators from accessing customer order history.
        if ($user->is_admin) {
            return response()->json([
                'success' => false,
                'message' => 'This endpoint is for customer accounts only.',
            ], 403);
        }

        // Retrieve customer orders, products, and generated digital keys.
        $orders = Order::where('user_id', $user->id)
            ->with([
                'items.product',
                'items.digitalKeys',
            ])
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'orders' => $orders,
        ]);
    }
}
