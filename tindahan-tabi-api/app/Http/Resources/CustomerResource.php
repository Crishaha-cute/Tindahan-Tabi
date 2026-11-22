<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CustomerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id, 'name' => $this->name, 'phone' => $this->phone,
            'address' => $this->address, 'notes' => $this->notes,
            'archived_at' => $this->archived_at?->toISOString(),
            'outstanding_balance' => $this->outstanding_balance ?? '0.00',
            'overdue_amount' => $this->overdue_amount ?? '0.00',
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
