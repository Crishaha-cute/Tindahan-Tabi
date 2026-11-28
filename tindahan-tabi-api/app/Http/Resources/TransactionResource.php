<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TransactionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id, 'reference' => 'TT-'.str_pad((string) $this->id, 8, '0', STR_PAD_LEFT),
            'type' => $this->type->value, 'amount' => $this->amount,
            'customer' => ['id' => $this->customer->id, 'name' => $this->customer->name],
            'due_date' => $this->due_date?->toDateString(), 'notes' => $this->notes,
            'credit_limit_override' => $this->credit_limit_override,
            'credit_limit_override_reason' => $this->credit_limit_override_reason,
            'created_at' => $this->created_at->toISOString(),
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn ($item): array => [
                'id' => $item->id, 'name' => $item->name, 'quantity' => $item->quantity,
                'unit_price' => $item->unit_price, 'subtotal' => $item->subtotal,
            ])),
        ];
    }
}
