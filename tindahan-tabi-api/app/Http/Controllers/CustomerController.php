<?php

namespace App\Http\Controllers;

use App\Http\Resources\CustomerResource;
use App\Ledger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CustomerController extends Controller
{
    public function index(Request $request, Ledger $ledger): AnonymousResourceCollection
    {
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', Rule::in(['active', 'archived', 'all'])],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);
        $query = $ledger->customers($request->user());
        $status = $data['status'] ?? 'active';
        if ($status === 'active') {
            $query->whereNull('archived_at');
        } elseif ($status === 'archived') {
            $query->whereNotNull('archived_at');
        }
        if (! empty($data['search'])) {
            $term = '%'.$data['search'].'%';
            $query->where(fn ($q) => $q->where('name', 'like', $term)->orWhere('phone', 'like', $term));
        }

        return CustomerResource::collection($query->orderBy('name')->orderBy('id')->paginate(20));
    }

    public function store(Request $request, Ledger $ledger): JsonResponse
    {
        $customer = $request->user()->customers()->create($this->validated($request));

        return (new CustomerResource($ledger->customers($request->user())->findOrFail($customer->id)))->response()->setStatusCode(201);
    }

    public function show(Request $request, string $customer, Ledger $ledger): CustomerResource
    {
        return new CustomerResource($ledger->customers($request->user())->findOrFail($customer));
    }

    public function update(Request $request, string $customer, Ledger $ledger): CustomerResource
    {
        $record = $request->user()->customers()->findOrFail($customer);
        $record->update($this->validated($request));

        return new CustomerResource($ledger->customers($request->user())->findOrFail($customer));
    }

    public function archive(Request $request, string $customer, Ledger $ledger): CustomerResource
    {
        DB::transaction(function () use ($request, $customer): void {
            $record = $request->user()->customers()->whereKey($customer)->lockForUpdate()->firstOrFail();
            $record->archived_at ??= now();
            $record->save();
        });

        return new CustomerResource($ledger->customers($request->user())->findOrFail($customer));
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:40'],
            'address' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string', 'max:5000'],
            'credit_limit' => ['nullable', 'regex:/^\d{1,10}(\.\d{1,2})?$/', 'numeric', 'max:9999999999.99'],
        ]);
    }
}
