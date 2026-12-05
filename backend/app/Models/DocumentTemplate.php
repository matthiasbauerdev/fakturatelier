<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['workspace_id', 'name', 'applies_to', 'is_default', 'fields', 'layout', 'logo_path', 'header_image_path', 'footer_image_path'])]
class DocumentTemplate extends Model
{
    protected function casts(): array
    {
        return [
            'fields' => 'array',
            'layout' => 'array',
            'is_default' => 'boolean',
        ];
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }
}
