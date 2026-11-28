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
            'items' => $this->whenLoaded('items', fn () => $this->items->map(function ($item): array {
                $imageUrl = $item->relationLoaded('product') ? $item->product?->image_url : null;
                if (! $imageUrl && ! $item->product_id) {
                    $imageUrl = \App\Models\Product::query()
                        ->where('user_id', $this->user_id)
                        ->where('name', $item->name)
                        ->value('image_url');
                }

                return [
                    'id' => $item->id, 'product_id' => $item->product_id, 'name' => $item->name, 'quantity' => $item->quantity,
                    'unit_price' => $item->unit_price, 'subtotal' => $item->subtotal,
                    'image_url' => $imageUrl,
                ];
            })),
        ];
    }
}
