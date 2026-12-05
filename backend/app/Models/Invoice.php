<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;

#[Fillable(['workspace_id', 'customer_id', 'offer_id', 'number', 'date', 'due_date', 'hourly_rate', 'hours', 'amount', 'status', 'paid_at', 'storno_of_id', 'storno_reason', 'document_template_id', 'custom_fields'])]
class Invoice extends Model
{
    protected function casts(): array
    {
        return [
            'date' => 'date',
            'due_date' => 'date',
            'paid_at' => 'datetime',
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

    public function payments(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(InvoicePayment::class);
    }

    public function stornoOf(): BelongsTo
    {
        return $this->belongsTo(Invoice::class, 'storno_of_id');
    }

    public function stornoDocument(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(Invoice::class, 'storno_of_id');
    }
}
