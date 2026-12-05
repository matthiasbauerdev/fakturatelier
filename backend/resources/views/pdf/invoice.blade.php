<!DOCTYPE html>
<html lang="de">
<head>
    <meta charset="UTF-8">
    <title>Rechnung {{ $invoice->number }}</title>
    <style>
        body { font-family: Arial, sans-serif; font-size: 12px; color: #333; }
        .header { margin-bottom: 30px; display: flex; justify-content: space-between; }
        .header-left h1 { margin: 0; font-size: 24px; }
        .header-right { text-align: right; font-size: 10px; color: #666; }
        .header-right img { max-height: 60px; margin-bottom: 5px; }
        .meta { margin-top: 10px; }
        .meta p { margin: 4px 0; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background: #f5f5f5; }
        .total { font-weight: bold; }
        .footer { margin-top: 40px; font-size: 10px; color: #666; }
    </style>
</head>
<body>
    <div class="header">
        <div class="header-left">
            <h1>Rechnung</h1>
            <div class="meta">
                <p><strong>Nummer:</strong> {{ $invoice->number }}</p>
                <p><strong>Datum:</strong> {{ $invoice->date->format('d.m.Y') }}</p>
                <p><strong>Status:</strong> {{ $invoice->status }}</p>
                @if($invoice->offer)
                    <p><strong>Angebot:</strong> {{ $invoice->offer->number }}</p>
                @endif
            </div>
        </div>
        <div class="header-right">
            @if($invoice->workspace->logo_path)
                <img src="{{ asset('storage/' . $invoice->workspace->logo_path) }}" alt="Logo">
            @endif
            <p><strong>{{ $invoice->workspace->name }}</strong></p>
            @if($invoice->workspace->address)
                <p>{!! nl2br(e($invoice->workspace->address)) !!}</p>
            @endif
            @if($invoice->workspace->vat_id)
                <p>USt-IdNr.: {{ $invoice->workspace->vat_id }}</p>
            @endif
            @if($invoice->workspace->phone)
                <p>Tel.: {{ $invoice->workspace->phone }}</p>
            @endif
            @if($invoice->workspace->email)
                <p>{{ $invoice->workspace->email }}</p>
            @endif
        </div>
    </div>

    <div>
        <h2>Kunde</h2>
        <p>{{ $invoice->customer->name }}</p>
        @if($invoice->customer->contact)
            <p>{{ $invoice->customer->contact }}</p>
        @endif
    </div>

    <table>
        <thead>
            <tr>
                <th>Beschreibung</th>
                <th>Menge</th>
                <th>Einzelpreis</th>
                <th>Betrag</th>
            </tr>
        </thead>
        <tbody>
            @if($invoice->items->isNotEmpty())
                @foreach($invoice->items as $item)
                    <tr>
                        <td>{{ $item->description }}</td>
                        <td>{{ number_format((float) $item->quantity, 2, ',', '.') }}</td>
                        <td>{{ number_format((float) $item->unit_price, 2, ',', '.') }} €</td>
                        <td>{{ number_format((float) $item->amount, 2, ',', '.') }} €</td>
                    </tr>
                @endforeach
            @else
                <tr>
                    <td>Beratungsleistung</td>
                    <td>{{ number_format((float) $invoice->hours, 2, ',', '.') }}</td>
                    <td>{{ number_format((float) $invoice->hourly_rate, 2, ',', '.') }} €</td>
                    <td>{{ number_format((float) $invoice->amount, 2, ',', '.') }} €</td>
                </tr>
            @endif
        </tbody>
        <tfoot>
            <tr class="total">
                <td colspan="3">Gesamtbetrag</td>
                <td>{{ number_format((float) $invoice->amount, 2, ',', '.') }} €</td>
            </tr>
        </tfoot>
    </table>

    <div class="footer">
        <p>{{ $invoice->workspace->name }}</p>
    </div>
</body>
</html>
