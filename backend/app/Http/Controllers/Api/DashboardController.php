<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $workspace = $request->user()->currentWorkspace();

        $offers = $workspace->offers()
            ->selectRaw('status, COUNT(*) as count, SUM(amount) as total')
            ->groupBy('status')
            ->get()
            ->keyBy('status');

        $invoices = $workspace->invoices()
            ->selectRaw('status, COUNT(*) as count, SUM(amount) as total')
            ->groupBy('status')
            ->get()
            ->keyBy('status');

        $receivables = $workspace->invoices()
            ->with('customer')
            ->withSum('payments', 'amount')
            ->whereIn('status', ['vorbereitet', 'verschickt'])
            ->orderByRaw('COALESCE(due_date, date) ASC')
            ->get()
            ->map(function ($invoice) {
                $paid = (float) ($invoice->payments_sum_amount ?? 0);
                $remaining = round((float) $invoice->amount - $paid, 2);
                $dueDate = $invoice->due_date
                    ? Carbon::parse($invoice->due_date)
                    : Carbon::parse($invoice->date)->addDays(14);
                $overdueDays = $dueDate->isPast() && ! $dueDate->isToday()
                    ? (int) $dueDate->startOfDay()->diffInDays(Carbon::today())
                    : 0;

                return [
                    'id' => $invoice->id,
                    'number' => $invoice->number,
                    'date' => $invoice->date,
                    'due_date' => $invoice->due_date ?? $dueDate->toDateString(),
                    'amount' => (float) $invoice->amount,
                    'paid_amount' => $paid,
                    'remaining' => $remaining,
                    'overdue_days' => $overdueDays,
                    'customer_name' => $invoice->customer?->name,
                    'customer_kundennummer' => $invoice->customer?->kundennummer,
                ];
            })
            ->filter(fn ($item) => $item['remaining'] > 0.004)
            ->values();

        return response()->json([
            'offers' => $offers,
            'invoices' => $invoices,
            'receivables' => [
                'total' => round($receivables->sum('remaining'), 2),
                'count' => $receivables->count(),
                'items' => $receivables,
            ],
        ]);
    }
}
