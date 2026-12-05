<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class StatisticsController extends Controller
{
    public function index(Request $request)
    {
        $workspace = $request->user()->currentWorkspace();
        $months = max(1, min((int) $request->query('months', 12), 36));

        $start = Carbon::now()->subMonths($months - 1)->startOfMonth();
        $end = Carbon::now()->endOfMonth();

        $offers = $workspace->offers()
            ->with('customer:id,kundennummer,name')
            ->get(['id', 'customer_id', 'number', 'date', 'hours', 'amount', 'status']);

        $invoices = $workspace->invoices()
            ->with('customer:id,kundennummer,name')
            ->get(['id', 'customer_id', 'offer_id', 'number', 'date', 'hours', 'amount', 'status']);

        $monthly = $this->emptyMonths($start);
        $offerStatuses = $this->emptyOfferStatuses();
        $invoiceStatuses = $this->emptyInvoiceStatuses();
        $topCustomers = [];
        $activeCustomerIds = [];
        $receivables = ['openCount' => 0, 'openAmount' => 0.0];

        $summary = [
            'customers' => $workspace->customers()->count(),
            'offers' => ['count' => 0, 'amount' => 0.0],
            'invoices' => ['count' => 0, 'amount' => 0.0, 'paidAmount' => 0.0, 'outstandingAmount' => 0.0, 'hours' => 0.0],
            'activeCustomers' => 0,
            'conversion' => ['accepted' => 0, 'total' => 0, 'rate' => 0.0],
            'receivables' => $receivables,
            'offerStatuses' => $offerStatuses,
            'invoiceStatuses' => $invoiceStatuses,
        ];

        foreach ($invoices as $invoice) {
            $amount = (float) $invoice->amount;

            if ($invoice->status !== 'bezahlt') {
                $receivables['openCount']++;
                $receivables['openAmount'] += $amount;
            }

            $date = $invoice->date;
            if (! $date || $date->lt($start) || $date->gt($end)) {
                continue;
            }

            $key = $date->format('Y-m');
            if (! isset($monthly[$key])) {
                continue;
            }

            $hours = (float) $invoice->hours;
            $monthly[$key]['invoicesCount']++;
            $monthly[$key]['invoicesAmount'] += $amount;
            if ($invoice->status === 'bezahlt') {
                $monthly[$key]['paidCount']++;
                $monthly[$key]['paidAmount'] += $amount;
            }

            $summary['invoices']['count']++;
            $summary['invoices']['amount'] += $amount;
            $summary['invoices']['hours'] += $hours;
            if ($invoice->status === 'bezahlt') {
                $summary['invoices']['paidAmount'] += $amount;
            } else {
                $summary['invoices']['outstandingAmount'] += $amount;
            }

            $this->addStatus($invoiceStatuses, $invoice->status, $amount);
            $activeCustomerIds[$invoice->customer_id] = true;
            $this->addInvoiceToCustomer($topCustomers, $invoice, $amount, $hours);
        }

        foreach ($offers as $offer) {
            $date = $offer->date;
            if (! $date || $date->lt($start) || $date->gt($end)) {
                continue;
            }

            $key = $date->format('Y-m');
            if (! isset($monthly[$key])) {
                continue;
            }

            $amount = (float) $offer->amount;
            $monthly[$key]['offersCount']++;
            $monthly[$key]['offersAmount'] += $amount;

            $summary['offers']['count']++;
            $summary['offers']['amount'] += $amount;
            $this->addStatus($offerStatuses, $offer->status, $amount);
            $activeCustomerIds[$offer->customer_id] = true;
            $this->addOfferToCustomer($topCustomers, $offer, $amount);
        }

        $summary['activeCustomers'] = count($activeCustomerIds);
        $summary['conversion']['accepted'] = $offerStatuses['angenommen']['count'];
        $summary['conversion']['total'] = $summary['offers']['count'];
        $summary['conversion']['rate'] = $summary['conversion']['total'] > 0
            ? round(($summary['conversion']['accepted'] / $summary['conversion']['total']) * 100, 1)
            : 0.0;
        $summary['receivables'] = [
            'openCount' => $receivables['openCount'],
            'openAmount' => round($receivables['openAmount'], 2),
        ];

        $topCustomers = collect($topCustomers)
            ->sort(fn (array $a, array $b) => ($b['invoicesAmount'] <=> $a['invoicesAmount']) ?: ($b['offersAmount'] <=> $a['offersAmount']))
            ->take(10)
            ->map(fn (array $customer) => [
                'id' => $customer['id'],
                'kundennummer' => $customer['kundennummer'],
                'name' => $customer['name'],
                'offersCount' => $customer['offersCount'],
                'offersAmount' => round($customer['offersAmount'], 2),
                'invoicesCount' => $customer['invoicesCount'],
                'invoicesAmount' => round($customer['invoicesAmount'], 2),
                'paidAmount' => round($customer['paidAmount'], 2),
                'hours' => round($customer['hours'], 2),
            ])
            ->values()
            ->all();

        $monthly = collect($monthly)
            ->map(fn (array $row) => [
                'month' => $row['month'],
                'offersCount' => $row['offersCount'],
                'offersAmount' => round($row['offersAmount'], 2),
                'invoicesCount' => $row['invoicesCount'],
                'invoicesAmount' => round($row['invoicesAmount'], 2),
                'paidCount' => $row['paidCount'],
                'paidAmount' => round($row['paidAmount'], 2),
            ])
            ->values()
            ->all();

        $summary['offers']['amount'] = round($summary['offers']['amount'], 2);
        $summary['invoices']['amount'] = round($summary['invoices']['amount'], 2);
        $summary['invoices']['paidAmount'] = round($summary['invoices']['paidAmount'], 2);
        $summary['invoices']['outstandingAmount'] = round($summary['invoices']['outstandingAmount'], 2);
        $summary['invoices']['hours'] = round($summary['invoices']['hours'], 2);
        $summary['offerStatuses'] = $this->roundStatuses($offerStatuses);
        $summary['invoiceStatuses'] = $this->roundStatuses($invoiceStatuses);

        return response()->json([
            'range' => [
                'months' => $months,
                'from' => $start->toDateString(),
                'to' => $end->toDateString(),
            ],
            'summary' => $summary,
            'monthly' => $monthly,
            'topCustomers' => $topCustomers,
        ]);
    }

    private function emptyMonths(Carbon $start): array
    {
        $months = [];
        $cursor = $start->copy()->startOfMonth();
        $last = Carbon::now()->startOfMonth();

        while ($cursor->lte($last)) {
            $key = $cursor->format('Y-m');
            $months[$key] = [
                'month' => $key,
                'offersCount' => 0,
                'offersAmount' => 0.0,
                'invoicesCount' => 0,
                'invoicesAmount' => 0.0,
                'paidCount' => 0,
                'paidAmount' => 0.0,
            ];
            $cursor->addMonth();
        }

        return $months;
    }

    private function emptyOfferStatuses(): array
    {
        return [
            'draft' => ['count' => 0, 'total' => 0.0],
            'verschickt' => ['count' => 0, 'total' => 0.0],
            'angenommen' => ['count' => 0, 'total' => 0.0],
            'abgelehnt' => ['count' => 0, 'total' => 0.0],
        ];
    }

    private function emptyInvoiceStatuses(): array
    {
        return [
            'vorbereitet' => ['count' => 0, 'total' => 0.0],
            'verschickt' => ['count' => 0, 'total' => 0.0],
            'bezahlt' => ['count' => 0, 'total' => 0.0],
        ];
    }

    private function addStatus(array &$statuses, string $status, float $amount): void
    {
        if (! isset($statuses[$status])) {
            $statuses[$status] = ['count' => 0, 'total' => 0.0];
        }
        $statuses[$status]['count']++;
        $statuses[$status]['total'] += $amount;
    }

    private function roundStatuses(array $statuses): array
    {
        return collect($statuses)->map(fn (array $status) => [
            'count' => $status['count'],
            'total' => round($status['total'], 2),
        ])->all();
    }

    private function addInvoiceToCustomer(array &$topCustomers, $invoice, float $amount, float $hours): void
    {
        $customer = $invoice->customer;
        $customerId = $invoice->customer_id;

        if (! isset($topCustomers[$customerId])) {
            $topCustomers[$customerId] = $this->emptyCustomerBucket($customerId, $customer);
        }

        $topCustomers[$customerId]['invoicesCount']++;
        $topCustomers[$customerId]['invoicesAmount'] += $amount;
        $topCustomers[$customerId]['hours'] += $hours;
        if ($invoice->status === 'bezahlt') {
            $topCustomers[$customerId]['paidAmount'] += $amount;
        }
    }

    private function addOfferToCustomer(array &$topCustomers, $offer, float $amount): void
    {
        $customer = $offer->customer;
        $customerId = $offer->customer_id;

        if (! isset($topCustomers[$customerId])) {
            $topCustomers[$customerId] = $this->emptyCustomerBucket($customerId, $customer);
        }

        $topCustomers[$customerId]['offersCount']++;
        $topCustomers[$customerId]['offersAmount'] += $amount;
    }

    private function emptyCustomerBucket(int $customerId, $customer): array
    {
        return [
            'id' => $customerId,
            'kundennummer' => $customer?->kundennummer ?? '-',
            'name' => $customer?->name ?? 'Unbekannt',
            'offersCount' => 0,
            'offersAmount' => 0.0,
            'invoicesCount' => 0,
            'invoicesAmount' => 0.0,
            'paidAmount' => 0.0,
            'hours' => 0.0,
        ];
    }
}
