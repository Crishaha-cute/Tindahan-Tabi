<?php

namespace App\Http\Controllers;

use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', Rule::in(['active', 'inactive', 'low_stock', 'all'])],
            'category' => ['nullable', Rule::in(['Food', 'Beverages', 'Hygiene', 'Household & Cleaning'])],
            'sort' => ['nullable', Rule::in(['name', 'price', 'stock', 'created_at'])],
            'direction' => ['nullable', Rule::in(['asc', 'desc'])],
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

        if (! empty($data['category'])) {
            $query->where('category', $data['category']);
        }

        if (!empty($data['search'])) {
            $term = '%' . $data['search'] . '%';
            $query->where(fn($q) => $q->where('name', 'like', $term)
                ->orWhere('sku', 'like', $term));
        }

        $sort = $data['sort'] ?? 'created_at';
        $direction = $data['direction'] ?? ($sort === 'created_at' ? 'desc' : 'asc');

        return ProductResource::collection(
            $query->orderBy($sort, $direction)->orderBy('id', $direction)->paginate(20),
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $data['is_active'] = array_key_exists('is_active', $data) ? (bool) $data['is_active'] : true;
        $product = $request->user()->products()->create($data);

        return (new ProductResource($product->fresh()))->response()->setStatusCode(201);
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
        DB::transaction(function () use ($request, $product): void {
            $record = $request->user()->products()->whereKey($product)->lockForUpdate()->firstOrFail();
            DB::table('transaction_items')
                ->where('product_id', $record->id)
                ->update(['product_id' => null]);
            $record->delete();
        });

        return response()->json(['message' => 'Product deleted successfully']);
    }

    public function uploadImage(Request $request): JsonResponse
    {
        $request->validate([
            'image' => ['required', 'image', 'max:5120'],
        ]);

        $path = $request->file('image')->store('products', 'public');

        return response()->json([
            'url' => '/storage/'.$path,
        ], 201);
    }

    private function validated(Request $request): array
    {
        if ($request->has('category') && ($request->input('category') === null || trim((string) $request->input('category')) === '')) {
            $request->merge(['category' => null]);
        }
        if ($request->has('sku') && ($request->input('sku') === null || trim((string) $request->input('sku')) === '')) {
            $request->merge(['sku' => null]);
        }
        if ($request->has('image_url') && ($request->input('image_url') === null || trim((string) $request->input('image_url')) === '')) {
            $request->merge(['image_url' => null]);
        }
        if ($request->has('description') && ($request->input('description') === null || trim((string) $request->input('description')) === '')) {
            $request->merge(['description' => null]);
        }

        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', Rule::in(['Food', 'Beverages', 'Hygiene', 'Household & Cleaning'])],
            'sku' => ['nullable', 'string', 'max:100', Rule::unique('products')->ignore($request->route('product'))->where('user_id', $request->user()->id)],
            'unit' => ['required', 'string', 'max:20'],
            'price' => ['required', 'numeric', 'min:0', 'max:9999999999.99'],
            'stock' => ['required', 'integer', 'min:0', 'max:1000000'],
            'low_stock_threshold' => ['required', 'integer', 'min:0', 'max:1000000'],
            'description' => ['nullable', 'string', 'max:5000'],
            'image_url' => [
                'nullable',
                'string',
                'max:500',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (! is_string($value)) {
                        return;
                    }
                    if (str_starts_with($value, '/storage/')) {
                        return;
                    }
                    if (! filter_var($value, FILTER_VALIDATE_URL)) {
                        $fail('The image url field must be a valid URL.');
                    }
                },
            ],
            'is_active' => ['boolean'],
        ]);
    }
}