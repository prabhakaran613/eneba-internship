<?php

use Illuminate\Support\Facades\Route;

use App\Http\Controllers\API\ProductController;
use App\Http\Controllers\API\OrderController;
use App\Http\Controllers\API\OrderPaymentController;
use App\Http\Controllers\API\AdminAuthController;
use App\Http\Controllers\API\AdminOrderController;
use App\Http\Controllers\API\CustomerAuthController;
use App\Http\Controllers\API\CustomerOrderController;

use App\Models\Platform;
use App\Models\Region;

// PUBLIC MARKETPLACE FILTER OPTIONS
Route::get('/marketplace-filters', function () {
    return response()->json([
        'success' => true,

        'platforms' => Platform::orderBy('name')
            ->get(['id', 'name']),

        'regions' => Region::orderBy('name')
            ->get(['id', 'name']),
    ]);
});

// PUBLIC PRODUCT ROUTES
Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/{id}', [ProductController::class, 'show']);

// PUBLIC CUSTOMER AUTHENTICATION
Route::post('/register', [CustomerAuthController::class, 'register']);
Route::post('/login', [CustomerAuthController::class, 'login']);

// PUBLIC CHECKOUT
Route::post('/orders', [OrderController::class, 'store']);

// PUBLIC SIMULATED PAYMENT
Route::post('/orders/{id}/simulate-payment', [
    OrderPaymentController::class,
    'simulate'
]);

// ADMIN LOGIN
Route::post('/admin/login', [AdminAuthController::class, 'login']);

// CUSTOMER PROTECTED ROUTES
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [CustomerAuthController::class, 'logout']);
    Route::get('/me', [CustomerAuthController::class, 'me']);
    Route::get('/my-orders', [CustomerOrderController::class, 'index']);
});

// ADMIN PROTECTED ROUTES
Route::middleware(['auth:sanctum', 'admin'])->group(function () {
    Route::post('/admin/logout', [AdminAuthController::class, 'logout']);
    Route::get('/admin/me', [AdminAuthController::class, 'me']);

    Route::post('/products', [ProductController::class, 'store']);
    Route::put('/products/{id}', [ProductController::class, 'update']);
    Route::delete('/products/{id}', [ProductController::class, 'destroy']);

    Route::get('/admin/orders', [AdminOrderController::class, 'index']);
    Route::get('/admin/orders/{id}', [AdminOrderController::class, 'show']);
    Route::put('/admin/orders/{id}/status', [AdminOrderController::class, 'updateStatus']);
});
