<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;

#[Fillable(['workspace_id', 'customer_id', 'number', 'date', 'period', 'hourly_rate', 'hours', 'amount', 'status', 'public_token', 'document_template_id', 'custom_fields'])]
class Offer extends Model
{
    protected static function booted(): void
    {
        static::creating(function (Offer $offer) {
            if (empty($offer->public_token)) {
                $offer->public_token = (string) \Illuminate\Support\Str::uuid();
            }
        });
    }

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

    public function items(): MorphMany
    {
        return $this->morphMany(DocumentItem::class, 'documentable');
    }

    public function documentTemplate(): BelongsTo
    {
        return $this->belongsTo(DocumentTemplate::class);
    }
}
