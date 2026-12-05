<?php

namespace App\Services;

use App\Models\Counter;
use App\Models\Customer;
use App\Models\Workspace;
use Illuminate\Support\Facades\DB;

class DocumentNumberService
{
    public function next(Workspace $workspace, Customer $customer, string $docType): string
    {
        $year = now()->year;
        $prefix = $docType === 'ANG' ? 'ANG' : 'RE';

        return DB::transaction(function () use ($workspace, $customer, $year, $prefix, $docType) {
            $counter = Counter::where('workspace_id', $workspace->id)
                ->where('year', $year)
                ->where('customer_code', $customer->kundennummer)
                ->where('doc_type', $docType)
                ->lockForUpdate()
                ->first();

            if (! $counter) {
                $counter = Counter::create([
                    'workspace_id' => $workspace->id,
                    'year' => $year,
                    'customer_code' => $customer->kundennummer,
                    'doc_type' => $docType,
                    'last_number' => 0,
                ]);
            }

            $counter->increment('last_number');
            $counter->refresh();

            $number = sprintf(
                '%s-%d-%s-%s',
                $prefix,
                $year,
                $customer->kundennummer,
                str_pad((string) $counter->last_number, 3, '0', STR_PAD_LEFT)
            );

            return $number;
        });
    }
}
