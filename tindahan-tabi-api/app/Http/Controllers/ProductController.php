<?php

namespace App\Http\Controllers;

use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', Rule::in(['active', 'inactive', 'low_stock', 'all'])],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $query = $request->user()->products();

        $status = $data['status'] ?? 'active';
        if ($status === 'active') {
            $query->where('is_active', true);
        } elseif ($status === 'inactive') {
            $query->where('is_active', false);
        } elseif ($status === 'low_stock') {
            $query->where('is_active', true)
                ->whereRaw('stock <= low_stock_threshold');
        }

        if (!empty($data['search'])) {
            $term = '%' . $data['search'] . '%';
            $query->where(fn($q) => $q->where('name', 'like', $term)
                ->orWhere('sku', 'like', $term));
        }

        return ProductResource::collection($query->orderBy('name')->orderBy('id')->paginate(20));
    }

    public function store(Request $request): JsonResponse
    {
        $product = $request->user()->products()->create($this->validated($request));

        return (new ProductResource($product))->response()->setStatusCode(201);
    }

    public function show(Request $request, string $product): ProductResource
    {
        return new ProductResource($request->user()->products()->findOrFail($product));
    }

    public function update(Request $request, string $product): ProductResource
    {
        $record = $request->user()->products()->findOrFail($product);
        $record->update($this->validated($request));

        return new ProductResource($record->fresh());
    }

    public function destroy(Request $request, string $product): JsonResponse
    {
        $record = $request->user()->products()->findOrFail($product);
        $record->delete();

        return response()->json(['message' => 'Product deleted successfully']);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'sku' => ['nullable', 'string', 'max:100', Rule::unique('products')->ignore($request->route('product'))->where('user_id', $request->user()->id)],
            'unit' => ['required', 'string', 'max:20'],
            'price' => ['required', 'numeric', 'min:0', 'max:9999999999.99'],
            'stock' => ['required', 'integer', 'min:0', 'max:1000000'],
            'low_stock_threshold' => ['required', 'integer', 'min:0', 'max:1000000'],
            'description' => ['nullable', 'string', 'max:5000'],
            'image_url' => ['nullable', 'string', 'max:500', 'url'],
            'is_active' => ['boolean'],
        ]);
    }
}