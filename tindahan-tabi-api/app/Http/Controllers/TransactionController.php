<?php

namespace App\Http\Controllers;

use App\Http\Resources\TransactionResource;
use App\Ledger;
use App\TransactionType;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class TransactionController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $data = $request->validate([
            'customer_id' => ['nullable', 'integer', 'min:1'],
            'type' => ['nullable', Rule::enum(TransactionType::class)],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);
        $query = $request->user()->transactions()->with(['customer', 'items.product']);
        if (! empty($data['customer_id'])) {
            $customer = $request->user()->customers()->findOrFail($data['customer_id']);
            $query->where('customer_id', $customer->id);
        }
        if (! empty($data['type'])) {
            $query->where('type', $data['type']);
        }

        return TransactionResource::collection($query->orderByDesc('id')->paginate(20));
    }

    public function show(Request $request, string $transaction): TransactionResource
    {
        return new TransactionResource($request->user()->transactions()->with(['customer', 'items.product'])->findOrFail($transaction));
    }

    public function store(Request $request, Ledger $ledger): JsonResponse
    {
        $money = ['regex:/^\\d{1,10}(\\.\\d{1,2})?$/', 'numeric', 'gt:0', 'max:9999999999.99'];
        $data = $request->validate([
            'customer_id' => ['required', 'integer', 'min:1'],
            'type' => ['required', Rule::enum(TransactionType::class)],
            'request_id' => ['required', 'uuid'],
            'amount' => ['required_without:items', 'nullable', ...$money],
            'due_date' => ['nullable', 'date_format:Y-m-d', 'prohibited_if:type,PAYMENT'],
            'notes' => ['nullable', 'string', 'max:5000'],
            'items' => ['sometimes', 'array', 'min:1', 'max:100', 'prohibited_if:type,PAYMENT'],
            'items.*' => ['array'],
            'items.*.product_id' => ['nullable', 'integer', 'min:1'],
            'items.*.name' => ['required', 'string', 'max:255'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:100000'],
            'items.*.unit_price' => ['required', ...$money],
            'credit_limit_override' => ['nullable', 'boolean', 'prohibited_if:type,PAYMENT'],
            'credit_limit_override_reason' => ['nullable', 'string', 'max:500', 'required_if:credit_limit_override,true', 'prohibited_if:type,PAYMENT'],
        ]);

        return (new TransactionResource($ledger->record($request->user(), $data)))->response()->setStatusCode(201);
    }
}
