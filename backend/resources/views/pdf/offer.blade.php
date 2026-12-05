<!DOCTYPE html>
<html lang="de">
<head>
    <meta charset="UTF-8">
    <title>Angebot {{ $offer->number }}</title>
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
            <h1>Angebot</h1>
            <div class="meta">
                <p><strong>Nummer:</strong> {{ $offer->number }}</p>
                <p><strong>Datum:</strong> {{ $offer->date->format('d.m.Y') }}</p>
                <p><strong>Status:</strong> {{ $offer->status }}</p>
            </div>
        </div>
        <div class="header-right">
            @if($offer->workspace->logo_path)
                <img src="{{ asset('storage/' . $offer->workspace->logo_path) }}" alt="Logo">
            @endif
            <p><strong>{{ $offer->workspace->name }}</strong></p>
            @if($offer->workspace->address)
                <p>{!! nl2br(e($offer->workspace->address)) !!}</p>
            @endif
            @if($offer->workspace->vat_id)
                <p>USt-IdNr.: {{ $offer->workspace->vat_id }}</p>
            @endif
            @if($offer->workspace->phone)
                <p>Tel.: {{ $offer->workspace->phone }}</p>
            @endif
            @if($offer->workspace->email)
                <p>{{ $offer->workspace->email }}</p>
            @endif
        </div>
    </div>

    <div>
        <h2>Kunde</h2>
        <p>{{ $offer->customer->name }}</p>
        @if($offer->customer->contact)
            <p>{{ $offer->customer->contact }}</p>
        @endif
    </div>

    @if($offer->period)
        <p><strong>Leistungszeitraum:</strong> {{ $offer->period }}</p>
    @endif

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
            @if($offer->items->isNotEmpty())
                @foreach($offer->items as $item)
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
                    <td>{{ number_format((float) $offer->hours, 2, ',', '.') }}</td>
                    <td>{{ number_format((float) $offer->hourly_rate, 2, ',', '.') }} €</td>
                    <td>{{ number_format((float) $offer->amount, 2, ',', '.') }} €</td>
                </tr>
            @endif
        </tbody>
        <tfoot>
            <tr class="total">
                <td colspan="3">Gesamtbetrag</td>
                <td>{{ number_format((float) $offer->amount, 2, ',', '.') }} €</td>
            </tr>
        </tfoot>
    </table>

    <div class="footer">
        <p>{{ $offer->workspace->name }}</p>
    </div>
</body>
</html>
