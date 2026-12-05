<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DocumentTemplate;
use App\Models\Offer;
use App\Services\DocumentNumberService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OfferController extends Controller
{
    public function __construct(private DocumentNumberService $numberService) {}

    public function index(Request $request)
    {
        $workspace = $request->user()->currentWorkspace();

        $offers = $workspace->offers()
            ->with(['customer', 'items', 'documentTemplate'])
            ->latest()
            ->get();

        return response()->json($offers);
    }

    public function store(Request $request)
    {
        $workspace = $request->user()->currentWorkspace();

        $validated = $this->validateOffer($request, true);
        $this->validateDocumentTemplate($request, $validated['document_template_id'] ?? null, 'offer');

        $customer = $workspace->customers()->findOrFail($validated['customer_id']);

        return DB::transaction(function () use ($workspace, $customer, $validated) {
            $number = $this->numberService->next($workspace, $customer, 'ANG');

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

            $offer = $workspace->offers()->create([
                'customer_id' => $customer->id,
                'number' => $number,
                'date' => $validated['date'],
                'period' => $validated['period'] ?? null,
                'hourly_rate' => $hourlyRate,
                'hours' => $hours,
                'amount' => $amount,
                'status' => $validated['status'] ?? 'draft',
                'document_template_id' => $validated['document_template_id'] ?? null,
                'custom_fields' => $validated['custom_fields'] ?? null,
            ]);

            if ($items) {
                $this->syncItems($offer, $workspace, $items);
            }

            return response()->json($offer->load(['customer', 'items']), 201);
        });
    }

    public function show(Request $request, Offer $offer)
    {
        $this->authorizeOffer($request, $offer);

        return response()->json($offer->load(['customer', 'items', 'documentTemplate']));
    }

    public function update(Request $request, Offer $offer)
    {
        $this->authorizeOffer($request, $offer);

        $validated = $this->validateOffer($request, false);
        $this->validateDocumentTemplate($request, $validated['document_template_id'] ?? null, 'offer');

        return DB::transaction(function () use ($offer, $validated) {
            $data = [
                'customer_id' => $validated['customer_id'] ?? $offer->customer_id,
                'date' => $validated['date'] ?? $offer->date,
                'period' => $validated['period'] ?? $offer->period,
                'status' => $validated['status'] ?? $offer->status,
                'document_template_id' => array_key_exists('document_template_id', $validated)
                    ? $validated['document_template_id']
                    : $offer->document_template_id,
                'custom_fields' => array_key_exists('custom_fields', $validated)
                    ? $validated['custom_fields']
                    : $offer->custom_fields,
            ];

            if (isset($validated['items'])) {
                $amount = $this->calculateItemsTotal($validated['items']);
                $data['hourly_rate'] = 0;
                $data['hours'] = 0;
                $data['amount'] = $amount;
            } elseif (isset($validated['hourly_rate']) || isset($validated['hours'])) {
                $hourlyRate = $validated['hourly_rate'] ?? $offer->hourly_rate;
                $hours = $validated['hours'] ?? $offer->hours;
                $data['hourly_rate'] = $hourlyRate;
                $data['hours'] = $hours;
                $data['amount'] = round($hourlyRate * $hours, 2);
            }

            if (isset($validated['customer_id']) && $validated['customer_id'] !== $offer->customer_id) {
                $offer->workspace->customers()->findOrFail($validated['customer_id']);
            }

            $offer->update($data);

            if (isset($validated['items'])) {
                $offer->items()->delete();
                $this->syncItems($offer, $offer->workspace, $validated['items']);
            }

            return response()->json($offer->load(['customer', 'items']));
        });
    }

    public function destroy(Request $request, Offer $offer)
    {
        $this->authorizeOffer($request, $offer);

        $offer->delete();

        return response()->json(['message' => 'Angebot gelöscht.']);
    }

    public function accept(Request $request, Offer $offer)
    {
        $this->authorizeOffer($request, $offer);

        $offer->update(['status' => 'angenommen']);

        return response()->json($offer->load(['customer', 'items']));
    }

    public function reject(Request $request, Offer $offer)
    {
        $this->authorizeOffer($request, $offer);

        $offer->update(['status' => 'abgelehnt']);

        return response()->json($offer->load(['customer', 'items']));
    }

    public function share(Request $request, Offer $offer)
    {
        $this->authorizeOffer($request, $offer);

        if (empty($offer->public_token)) {
            $offer->public_token = (string) \Illuminate\Support\Str::uuid();
            $offer->save();
        }

        return response()->json(['token' => $offer->public_token]);
    }

    private function validateOffer(Request $request, bool $isCreate): array
    {
        $rules = [
            'customer_id' => [$isCreate ? 'required' : 'sometimes', 'exists:customers,id'],
            'date' => [$isCreate ? 'required' : 'sometimes', 'date'],
            'period' => ['nullable', 'string', 'max:255'],
            'status' => ['sometimes', 'in:draft,verschickt,angenommen,abgelehnt,storniert'],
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

    private function syncItems(Offer $offer, $workspace, array $items): void
    {
        foreach ($items as $item) {
            $offer->items()->create([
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

    private function authorizeOffer(Request $request, Offer $offer): void
    {
        abort_unless($offer->workspace_id === $request->user()->currentWorkspace()?->id, 403);
    }
}
