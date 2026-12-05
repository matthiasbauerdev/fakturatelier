<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DocumentTemplate;
use App\Models\Invoice;
use App\Models\Offer;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;

class PdfController extends Controller
{
    public function offer(Request $request, Offer $offer)
    {
        $this->authorizeOffer($request, $offer);

        $offer->load(['customer', 'workspace', 'items', 'documentTemplate']);
        $template = $this->resolveTemplate($offer, 'offer');

        $pdf = $template
            ? Pdf::loadView('pdf.document', ['document' => $offer, 'template' => $template, 'type' => 'offer'])
            : Pdf::loadView('pdf.offer', compact('offer'));
        $pdf->setPaper('a4');

        return $pdf->download("angebot-{$offer->number}.pdf");
    }

    public function invoice(Request $request, Invoice $invoice)
    {
        $this->authorizeInvoice($request, $invoice);

        $invoice->load(['customer', 'offer', 'workspace', 'items', 'documentTemplate']);
        $template = $this->resolveTemplate($invoice, 'invoice');

        $pdf = $template
            ? Pdf::loadView('pdf.document', ['document' => $invoice, 'template' => $template, 'type' => 'invoice'])
            : Pdf::loadView('pdf.invoice', compact('invoice'));
        $pdf->setPaper('a4');

        return $pdf->download("rechnung-{$invoice->number}.pdf");
    }

    private function resolveTemplate(Offer|Invoice $document, string $type): ?DocumentTemplate
    {
        if ($document->documentTemplate) {
            return $document->documentTemplate;
        }

        return $document->workspace->documentTemplates()
            ->whereIn('applies_to', [$type, 'both'])
            ->where('is_default', true)
            ->first();
    }

    private function authorizeOffer(Request $request, Offer $offer): void
    {
        abort_unless($offer->workspace_id === $request->user()->currentWorkspace()?->id, 403);
    }

    private function authorizeInvoice(Request $request, Invoice $invoice): void
    {
        abort_unless($invoice->workspace_id === $request->user()->currentWorkspace()?->id, 403);
    }
}
