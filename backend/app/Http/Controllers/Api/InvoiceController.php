<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DocumentTemplate;
use App\Models\Invoice;
use App\Models\InvoicePayment;
use App\Models\Offer;
use App\Services\DocumentNumberService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class InvoiceController extends Controller
{
    public function __construct(private DocumentNumberService $numberService) {}

    public function index(Request $request)
    {
        $workspace = $request->user()->currentWorkspace();

        $invoices = $workspace->invoices()
            ->with(['customer', 'offer', 'items', 'documentTemplate', 'payments', 'stornoOf'])
            ->latest()
            ->get();

        return response()->json($invoices);
    }

    public function store(Request $request)
    {
        $workspace = $request->user()->currentWorkspace();

        $validated = $this->validateInvoice($request, true);
        $this->validateDocumentTemplate($request, $validated['document_template_id'] ?? null, 'invoice');

        $customer = $workspace->customers()->findOrFail($validated['customer_id']);

        return DB::transaction(function () use ($workspace, $customer, $validated) {
            $number = $this->numberService->next($workspace, $customer, 'RE');

            $items = $validated['items'] ?? null;
            if ($items) {
                $amount = $this->calculateItemsTotal($items);
                $hourlyRate = 0;
                $hours = 0;
            } else {
                $hourlyRate = $validated['hourly_rate'];
                $hours = $validated['hours'];
                $amount = round($hourlyRate * $hours, 2);
            }

            $invoice = $workspace->invoices()->create([
                'customer_id' => $customer->id,
                'offer_id' => $validated['offer_id'] ?? null,
                'number' => $number,
                'date' => $validated['date'],
                'due_date' => $validated['due_date'] ?? null,
                'hourly_rate' => $hourlyRate,
                'hours' => $hours,
                'amount' => $amount,
                'status' => $validated['status'] ?? 'vorbereitet',
                'document_template_id' => $validated['document_template_id'] ?? null,
                'custom_fields' => $validated['custom_fields'] ?? null,
            ]);

            if ($items) {
                $this->syncItems($invoice, $workspace, $items);
            }

            return response()->json($invoice->load(['customer', 'offer', 'items']), 201);
        });
    }

    public function show(Request $request, Invoice $invoice)
    {
        $this->authorizeInvoice($request, $invoice);

        return response()->json($invoice->load(['customer', 'offer', 'items', 'payments', 'stornoOf', 'documentTemplate']));
    }

    public function update(Request $request, Invoice $invoice)
    {
        $this->authorizeInvoice($request, $invoice);

        $validated = $this->validateInvoice($request, false);
        $this->validateDocumentTemplate($request, $validated['document_template_id'] ?? null, 'invoice');

        return DB::transaction(function () use ($invoice, $validated) {
            $data = [
                'customer_id' => $validated['customer_id'] ?? $invoice->customer_id,
                'offer_id' => array_key_exists('offer_id', $validated) ? $validated['offer_id'] : $invoice->offer_id,
                'date' => $validated['date'] ?? $invoice->date,
                'due_date' => array_key_exists('due_date', $validated) ? $validated['due_date'] : $invoice->due_date,
                'status' => $validated['status'] ?? $invoice->status,
                'document_template_id' => array_key_exists('document_template_id', $validated)
                    ? $validated['document_template_id']
                    : $invoice->document_template_id,
                'custom_fields' => array_key_exists('custom_fields', $validated)
                    ? $validated['custom_fields']
                    : $invoice->custom_fields,
            ];

            if (isset($validated['items'])) {
                $amount = $this->calculateItemsTotal($validated['items']);
                $data['hourly_rate'] = 0;
                $data['hours'] = 0;
                $data['amount'] = $amount;
            } elseif (isset($validated['hourly_rate']) || isset($validated['hours'])) {
                $hourlyRate = $validated['hourly_rate'] ?? $invoice->hourly_rate;
                $hours = $validated['hours'] ?? $invoice->hours;
                $data['hourly_rate'] = $hourlyRate;
                $data['hours'] = $hours;
                $data['amount'] = round($hourlyRate * $hours, 2);
            }

            if (isset($validated['customer_id']) && $validated['customer_id'] !== $invoice->customer_id) {
                $invoice->workspace->customers()->findOrFail($validated['customer_id']);
            }

            if (isset($validated['offer_id']) && $validated['offer_id']) {
                $invoice->workspace->offers()->findOrFail($validated['offer_id']);
            }

            $invoice->update($data);

            if (isset($validated['items'])) {
                $invoice->items()->delete();
                $this->syncItems($invoice, $invoice->workspace, $validated['items']);
            }

            return response()->json($invoice->load(['customer', 'offer', 'items', 'payments', 'stornoOf']));
        });
    }

    public function destroy(Request $request, Invoice $invoice)
    {
        $this->authorizeInvoice($request, $invoice);

        $invoice->delete();

        return response()->json(['message' => 'Rechnung gelöscht.']);
    }

    public function storno(Request $request, Invoice $invoice)
    {
        $this->authorizeInvoice($request, $invoice);

        abort_if($invoice->status === 'storniert', 422, 'Rechnung ist bereits storniert.');
        abort_if($invoice->stornoDocument()->exists(), 422, 'Für diese Rechnung existiert bereits ein Stornobeleg.');

        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        return DB::transaction(function () use ($invoice, $validated) {
            $workspace = $invoice->workspace;
            $number = $this->numberService->next($workspace, $invoice->customer, 'RE');

            $storno = $workspace->invoices()->create([
                'customer_id' => $invoice->customer_id,
                'offer_id' => $invoice->offer_id,
                'number' => $number,
                'date' => now()->toDateString(),
                'due_date' => null,
                'hourly_rate' => -1 * $invoice->hourly_rate,
                'hours' => -1 * $invoice->hours,
                'amount' => -1 * $invoice->amount,
                'status' => 'storniert',
                'storno_of_id' => $invoice->id,
                'storno_reason' => $validated['reason'] ?? null,
                'document_template_id' => $invoice->document_template_id,
                'custom_fields' => $invoice->custom_fields,
            ]);

            foreach ($invoice->items as $item) {
                $storno->items()->create([
                    'workspace_id' => $workspace->id,
                    'description' => $item->description,
                    'quantity' => -1 * $item->quantity,
                    'unit_price' => $item->unit_price,
                    'amount' => -1 * $item->amount,
                ]);
            }

            $invoice->update(['status' => 'storniert']);

            return response()->json($storno->load(['customer', 'offer', 'items', 'stornoOf']), 201);
        });
    }

    public function storePayment(Request $request, Invoice $invoice)
    {
        $this->authorizeInvoice($request, $invoice);

        abort_if($invoice->status === 'storniert', 422, 'Zahlungen können auf stornierte Rechnungen nicht erfasst werden.');

        $validated = $request->validate([
            'date' => ['required', 'date'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        return DB::transaction(function () use ($invoice, $validated) {
            $invoice->payments()->create([
                'workspace_id' => $invoice->workspace_id,
                ...$validated,
            ]);

            $this->recalculatePaymentStatus($invoice);

            return response()->json($invoice->fresh(['payments', 'customer', 'items']));
        });
    }

    public function destroyPayment(Request $request, Invoice $invoice, InvoicePayment $payment)
    {
        $this->authorizeInvoice($request, $invoice);
        abort_unless($payment->invoice_id === $invoice->id, 404);

        return DB::transaction(function () use ($invoice, $payment) {
            $payment->delete();
            $this->recalculatePaymentStatus($invoice);

            return response()->json($invoice->fresh(['payments', 'customer', 'items']));
        });
    }

    private function recalculatePaymentStatus(Invoice $invoice): void
    {
        if ($invoice->status === 'storniert') {
            return;
        }

        $paid = (float) $invoice->payments()->sum('amount');
        $amount = (float) $invoice->amount;

        if ($amount > 0 && $paid >= $amount) {
            $invoice->update([
                'status' => 'bezahlt',
                'paid_at' => $invoice->paid_at ?? now(),
            ]);
        } elseif ($paid < $amount && $invoice->status === 'bezahlt' && $paid > 0) {
            $invoice->update(['status' => 'verschickt', 'paid_at' => null]);
        } elseif ($paid <= 0 && $invoice->status === 'bezahlt' && ! $invoice->payments()->exists()) {
            // Manuell als bezahlt markiert – Status bleibt erhalten.
        }
    }

    public function generate(Request $request, Offer $offer)
    {
        $this->authorizeOffer($request, $offer);

        abort_unless($offer->status === 'angenommen', 422, 'Angebot muss angenommen sein.');

        $existing = $offer->workspace->invoices()->where('offer_id', $offer->id)->first();
        if ($existing) {
            return response()->json($existing->load(['customer', 'offer', 'items', 'documentTemplate']), 200);
        }

        return DB::transaction(function () use ($offer) {
            $workspace = $offer->workspace;
            $customer = $offer->customer;
            $number = $this->numberService->next($workspace, $customer, 'RE');
            $offerTemplate = $offer->documentTemplate;
            $invoiceTemplateId = $offerTemplate && in_array($offerTemplate->applies_to, ['invoice', 'both'], true)
                ? $offerTemplate->id
                : null;

            $invoice = $workspace->invoices()->create([
                'customer_id' => $customer->id,
                'offer_id' => $offer->id,
                'number' => $number,
                'date' => now()->toDateString(),
                'hourly_rate' => $offer->hourly_rate,
                'hours' => $offer->hours,
                'amount' => $offer->amount,
                'status' => 'vorbereitet',
                'document_template_id' => $invoiceTemplateId,
                'custom_fields' => $offer->custom_fields,
            ]);

            foreach ($offer->items as $item) {
                $invoice->items()->create([
                    'workspace_id' => $workspace->id,
                    'description' => $item->description,
                    'quantity' => $item->quantity,
                    'unit_price' => $item->unit_price,
                    'amount' => $item->amount,
                ]);
            }

            return response()->json($invoice->load(['customer', 'offer', 'items', 'documentTemplate']), 201);
        });
    }

    private function validateInvoice(Request $request, bool $isCreate): array
    {
        $rules = [
            'customer_id' => [$isCreate ? 'required' : 'sometimes', 'exists:customers,id'],
            'offer_id' => ['nullable', 'exists:offers,id'],
            'date' => [$isCreate ? 'required' : 'sometimes', 'date'],
            'due_date' => ['nullable', 'date'],
            'status' => ['sometimes', 'in:vorbereitet,verschickt,bezahlt,storniert'],
            'hourly_rate' => ['sometimes', 'numeric', 'min:0'],
            'hours' => ['sometimes', 'numeric', 'min:0'],
            'items' => ['nullable', 'array'],
            'items.*.description' => ['required_with:items', 'string', 'max:255'],
            'items.*.quantity' => ['required_with:items', 'numeric', 'min:0'],
            'items.*.unit_price' => ['required_with:items', 'numeric', 'min:0'],
            'document_template_id' => ['nullable', 'integer', 'exists:document_templates,id'],
            'custom_fields' => ['nullable', 'array'],
            'custom_fields.*' => ['nullable', 'string', 'max:2000'],
        ];

        if ($isCreate && ! $request->has('items')) {
            $rules['hourly_rate'] = ['required', 'numeric', 'min:0'];
            $rules['hours'] = ['required', 'numeric', 'min:0'];
        }

        return $request->validate($rules);
    }

    private function calculateItemsTotal(array $items): float
    {
        $total = 0;
        foreach ($items as $item) {
            $total += $item['quantity'] * $item['unit_price'];
        }

        return round($total, 2);
    }

    private function syncItems(Invoice $invoice, $workspace, array $items): void
    {
        foreach ($items as $item) {
            $invoice->items()->create([
                'workspace_id' => $workspace->id,
                'description' => $item['description'],
                'quantity' => $item['quantity'],
                'unit_price' => $item['unit_price'],
                'amount' => round($item['quantity'] * $item['unit_price'], 2),
            ]);
        }
    }

    private function validateDocumentTemplate(Request $request, ?int $templateId, string $type): void
    {
        if (! $templateId) {
            return;
        }

        $template = DocumentTemplate::where('workspace_id', $request->user()->currentWorkspace()?->id)
            ->findOrFail($templateId);

        abort_unless(
            in_array($template->applies_to, [$type, 'both'], true),
            422,
            'Das ausgewählte Template kann nicht für diesen Belegtyp verwendet werden.'
        );
    }

    private function authorizeInvoice(Request $request, Invoice $invoice): void
    {
        abort_unless($invoice->workspace_id === $request->user()->currentWorkspace()?->id, 403);
    }

    private function authorizeOffer(Request $request, Offer $offer): void
    {
        abort_unless($offer->workspace_id === $request->user()->currentWorkspace()?->id, 403);
    }
}
