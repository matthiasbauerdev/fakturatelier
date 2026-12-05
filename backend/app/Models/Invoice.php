<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;

#[Fillable(['workspace_id', 'customer_id', 'offer_id', 'number', 'date', 'hourly_rate', 'hours', 'amount', 'status', 'document_template_id', 'custom_fields'])]
class Invoice extends Model
{
    protected function casts(): array
    {
        return [
            'date' => 'date',
            'hourly_rate' => 'decimal:2',
            'hours' => 'decimal:2',
            'amount' => 'decimal:2',
            'custom_fields' => 'array',
        ];
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function offer(): BelongsTo
    {
        return $this->belongsTo(Offer::class);
    }

    public function items(): MorphMany
    {
        return $this->morphMany(DocumentItem::class, 'documentable');
    }

    public function documentTemplate(): BelongsTo
    {
        return $this->belongsTo(DocumentTemplate::class);
    }
}
