<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DocumentTemplate;
use App\Models\Invoice;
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
            ->with(['customer', 'offer', 'items', 'documentTemplate'])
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

        return response()->json($invoice->load(['customer', 'offer', 'items', 'documentTemplate']));
    }

    public function update(Request $request, Invoice $invoice)
    {
        $this->authorizeInvoice($request, $invoice);

        $validated = $this->validateInvoice($request, false);
        $this->validateDocumentTemplate($request, $validated['document_template_id'] ?? null, 'invoice');

        return DB::transaction(function () use ($invoice, $validated) {
            $data = [
                'date' => $validated['date'] ?? $invoice->date,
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

            $invoice->update($data);

            if (isset($validated['items'])) {
                $invoice->items()->delete();
                $this->syncItems($invoice, $invoice->workspace, $validated['items']);
            }

            return response()->json($invoice->load(['customer', 'offer', 'items']));
        });
    }

    public function destroy(Request $request, Invoice $invoice)
    {
        $this->authorizeInvoice($request, $invoice);

        $invoice->delete();

        return response()->json(['message' => 'Rechnung gelöscht.']);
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
            'status' => ['sometimes', 'in:vorbereitet,verschickt,bezahlt'],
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
