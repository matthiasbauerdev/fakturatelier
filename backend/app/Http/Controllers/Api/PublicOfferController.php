<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Offer;
use Illuminate\Http\Request;

class PublicOfferController extends Controller
{
    public function show(string $token)
    {
        $offer = Offer::with(['customer', 'items', 'workspace'])
            ->where('public_token', $token)
            ->firstOrFail();

        return response()->json([
            'number' => $offer->number,
            'date' => $offer->date,
            'period' => $offer->period,
            'amount' => $offer->amount,
            'status' => $offer->status,
            'customer_name' => $offer->customer?->name,
            'workspace' => [
                'name' => $offer->workspace?->name,
                'address' => $offer->workspace?->address,
                'vat_id' => $offer->workspace?->vat_id,
                'email' => $offer->workspace?->email,
                'phone' => $offer->workspace?->phone,
            ],
            'items' => $offer->items->map(fn ($item) => [
                'description' => $item->description,
                'quantity' => $item->quantity,
                'unit_price' => $item->unit_price,
                'amount' => $item->amount,
            ]),
        ]);
    }

    public function respond(Request $request, string $token)
    {
        $offer = Offer::where('public_token', $token)->firstOrFail();

        $validated = $request->validate([
            'decision' => ['required', 'in:angenommen,abgelehnt'],
        ]);

        abort_unless(
            in_array($offer->status, ['draft', 'verschickt'], true),
            422,
            'Dieses Angebot wurde bereits beantwortet.'
        );

        $offer->update(['status' => $validated['decision']]);

        return response()->json(['status' => $offer->status]);
    }
}
