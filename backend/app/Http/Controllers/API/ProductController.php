<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\OrderItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    // Display products with search, filters and price sorting.
    public function index(Request $request)
    {
        $validated = $request->validate([
            'search' => 'sometimes|nullable|string|max:255',
            'category' => 'sometimes|nullable|string|max:255',
            'platform_id' => 'sometimes|nullable|integer|exists:platforms,id',
            'region_id' => 'sometimes|nullable|integer|exists:regions,id',
            'sort_by' => ['sometimes', Rule::in(['price', 'name', 'created_at'])],
            'sort_order' => ['sometimes', Rule::in(['asc', 'desc'])],
        ]);

        $query = Product::with(['platforms', 'regions']);

        if (!empty($validated['search'])) {
            $search = $validated['search'];

            $query->where('name', 'like', "%{$search}%");
        }

        if (!empty($validated['category'])) {
            $query->where('category', $validated['category']);
        }

        if (!empty($validated['platform_id'])) {
            $platformId = $validated['platform_id'];

            $query->whereHas('platforms', function ($platformQuery) use ($platformId) {
                $platformQuery->where('platforms.id', $platformId);
            });
        }

        if (!empty($validated['region_id'])) {
            $regionId = $validated['region_id'];

            $query->whereHas('regions', function ($regionQuery) use ($regionId) {
                $regionQuery->where('regions.id', $regionId);
            });
        }

        $sortBy = $validated['sort_by'] ?? 'created_at';
        $sortOrder = $validated['sort_order'] ?? 'desc';

        $products = $query
            ->orderBy($sortBy, $sortOrder)
            ->get();

        return response()->json([
            'success' => true,
            'products' => $products,
        ]);
    }

    // Display one product with its platforms and regions.
    public function show($id)
    {
        $product = Product::with(['platforms', 'regions'])->find($id);

        if (!$product) {
            return response()->json([
                'success' => false,
                'message' => 'Product not found'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'product' => $product
        ]);
    }

    // Add a new product.
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'required|numeric|min:0',
            'image' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:5120',
            'category' => 'nullable|string|max:255',
            'stock' => 'nullable|integer|min:0',

            'platform_ids' => 'sometimes|array',
            'platform_ids.*' => 'integer|distinct|exists:platforms,id',

            'region_ids' => 'sometimes|array',
            'region_ids.*' => 'integer|distinct|exists:regions,id',
        ]);

        if ($request->hasFile('image')) {
            $validated['image'] = $request->file('image')
                ->store('products', 'public');
        }

        $platformIds = $validated['platform_ids'] ?? [];
        $regionIds = $validated['region_ids'] ?? [];

        unset($validated['platform_ids'], $validated['region_ids']);

        $product = Product::create($validated);

        $product->platforms()->sync($platformIds);
        $product->regions()->sync($regionIds);

        $product->load(['platforms', 'regions']);

        return response()->json([
            'success' => true,
            'message' => 'Product created successfully',
            'product' => $product
        ], 201);
    }

    // Update an existing product.
    public function update(Request $request, $id)
    {
        $product = Product::find($id);

        if (!$product) {
            return response()->json([
                'success' => false,
                'message' => 'Product not found'
            ], 404);
        }

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'sometimes|required|numeric|min:0',
            'image' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:5120',
            'category' => 'nullable|string|max:255',
            'stock' => 'sometimes|required|integer|min:0',

            'platform_ids' => 'sometimes|array',
            'platform_ids.*' => 'integer|distinct|exists:platforms,id',

            'region_ids' => 'sometimes|array',
            'region_ids.*' => 'integer|distinct|exists:regions,id',
        ]);

        if ($request->hasFile('image')) {
            if ($product->image && Storage::disk('public')->exists($product->image)) {
                Storage::disk('public')->delete($product->image);
            }

            $validated['image'] = $request->file('image')
                ->store('products', 'public');
        }

        $platformIds = $validated['platform_ids'] ?? null;
        $regionIds = $validated['region_ids'] ?? null;

        unset($validated['platform_ids'], $validated['region_ids']);

        $product->update($validated);

        if ($platformIds !== null) {
            $product->platforms()->sync($platformIds);
        }

        if ($regionIds !== null) {
            $product->regions()->sync($regionIds);
        }

        $product->load(['platforms', 'regions']);

        return response()->json([
            'success' => true,
            'message' => 'Product updated successfully',
            'product' => $product
        ]);
    }

    // Delete a product.
    public function destroy($id)
    {
        $product = Product::find($id);

        if (!$product) {
            return response()->json([
                'success' => false,
                'message' => 'Product not found'
            ], 404);
        }

        $hasOrders = OrderItem::where('product_id', $product->id)->exists();

        if ($hasOrders) {
            return response()->json([
                'success' => false,
                'message' => 'This product belongs to existing orders. Set its stock to zero instead of deleting it.'
            ], 409);
        }

        if ($product->image && Storage::disk('public')->exists($product->image)) {
            Storage::disk('public')->delete($product->image);
        }

        $product->delete();

        return response()->json([
            'success' => true,
            'message' => 'Product deleted successfully'
        ]);
    }
}
