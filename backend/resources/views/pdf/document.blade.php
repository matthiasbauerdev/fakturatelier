<!DOCTYPE html>
<html lang="de">
<head>
    <meta charset="UTF-8">
    <title>{{ $type === 'offer' ? 'Angebot' : 'Rechnung' }} {{ $document->number }}</title>
    <style>
        @page { margin: 0; }
        body { font-family: Arial, sans-serif; font-size: 11px; color: #333; margin: 0; }
        .page { position: relative; width: 210mm; height: 297mm; }
        .block { position: absolute; overflow: hidden; box-sizing: border-box; }
        .block h1 { margin: 0 0 4mm; font-size: 20px; }
        .block h2 { margin: 0 0 2mm; font-size: 12px; }
        .block p { margin: 0 0 1mm; }
        .block img { max-width: 100%; max-height: 100%; }
        .items-table { width: 100%; border-collapse: collapse; font-size: 9px; }
        .items-table th, .items-table td { border: 1px solid #ddd; padding: 1.5mm; text-align: left; vertical-align: top; }
        .items-table th { background: #f5f5f5; }
        .total-row td { font-weight: bold; }
        .custom-row { display: flex; gap: 2mm; margin-bottom: 1mm; }
        .custom-label { font-weight: bold; min-width: 30mm; }
    </style>
</head>
<body>
@php
    $workspace = $document->workspace;
    $customer = $document->customer;
    $isInvoice = $type === 'invoice';
    $docTitle = $isInvoice ? 'Rechnung' : 'Angebot';
    $offerRef = $isInvoice ? ($document->offer ?? null) : null;
    $statusLabels = $isInvoice
        ? ['vorbereitet' => 'Vorbereitet', 'verschickt' => 'Verschickt', 'bezahlt' => 'Bezahlt']
        : ['draft' => 'Entwurf', 'verschickt' => 'Verschickt', 'angenommen' => 'Angenommen', 'abgelehnt' => 'Abgelehnt'];
    $statusLabel = $statusLabels[$document->status] ?? $document->status;
    $money = fn ($value) => number_format((float) $value, 2, ',', '.') . ' €';
    $customFields = $document->custom_fields ?? [];
    $customRows = [];
    if (! empty($template?->fields)) {
        foreach ($template->fields as $field) {
            $key = $field['key'] ?? null;
            if ($key !== null && array_key_exists($key, $customFields)) {
                $customRows[] = ['label' => $field['label'] ?? $key, 'value' => $customFields[$key]];
            }
        }
    } else {
        foreach ($customFields as $key => $value) {
            $customRows[] = ['label' => $key, 'value' => $value];
        }
    }
    $layout = $template?->layout ?: [];
@endphp
<div class="page">
    @foreach($layout as $block)
        @php
            $left = (float) ($block['x'] ?? 0);
            $top = (float) ($block['y'] ?? 0);
            $width = (float) ($block['w'] ?? 50);
            $height = (float) ($block['h'] ?? 20);
            $blockType = $block['type'] ?? 'text';
        @endphp
        <div class="block" style="left: {{ $left }}mm; top: {{ $top }}mm; width: {{ $width }}mm; height: {{ $height }}mm;">
            @switch($blockType)
                @case('image')
                    @php
                        $source = $block['source'] ?? 'logo';
                        $imagePath = match ($source) {
                            'header' => $template?->header_image_path,
                            'footer' => $template?->footer_image_path,
                            default => $template?->logo_path ?: $workspace->logo_path,
                        };
                    @endphp
                    @if($imagePath)
                        <img src="{{ asset('storage/' . $imagePath) }}" alt="">
                    @endif
                    @break
                @case('company')
                    <p><strong>{{ $workspace->name }}</strong></p>
                    @if($workspace->address)
                        <p>{!! nl2br(e($workspace->address)) !!}</p>
                    @endif
                    @if($workspace->vat_id)
                        <p>USt-IdNr.: {{ $workspace->vat_id }}</p>
                    @endif
                    @if($workspace->phone)
                        <p>Tel.: {{ $workspace->phone }}</p>
                    @endif
                    @if($workspace->email)
                        <p>{{ $workspace->email }}</p>
                    @endif
                    @break
                @case('title')
                    <h1>{{ $docTitle }}</h1>
                    <p><strong>Nummer:</strong> {{ $document->number }}</p>
                    @break
                @case('meta')
                    <p><strong>Datum:</strong> {{ $document->date?->format('d.m.Y') }}</p>
                    <p><strong>Status:</strong> {{ $statusLabel }}</p>
                    @if(!$isInvoice && $document->period)
                        <p><strong>Leistungszeitraum:</strong> {{ $document->period }}</p>
                    @endif
                    @if($offerRef)
                        <p><strong>Angebot:</strong> {{ $offerRef->number }}</p>
                    @endif
                    @break
                @case('customer')
                    <h2>Kunde</h2>
                    <p><strong>{{ $customer->name }}</strong></p>
                    @if($customer->kundennummer)
                        <p>Kundennummer: {{ $customer->kundennummer }}</p>
                    @endif
                    @if($customer->contact)
                        <p>{!! nl2br(e($customer->contact)) !!}</p>
                    @endif
                    @break
                @case('items')
                    <table class="items-table">
                        <thead>
                            <tr>
                                <th>Beschreibung</th>
                                <th>Menge</th>
                                <th>Einzelpreis</th>
                                <th>Betrag</th>
                            </tr>
                        </thead>
                        <tbody>
                            @if($document->items->isNotEmpty())
                                @foreach($document->items as $item)
                                    <tr>
                                        <td>{{ $item->description }}</td>
                                        <td>{{ number_format((float) $item->quantity, 2, ',', '.') }}</td>
                                        <td>{{ $money($item->unit_price) }}</td>
                                        <td>{{ $money($item->amount) }}</td>
                                    </tr>
                                @endforeach
                            @else
                                <tr>
                                    <td>Beratungsleistung</td>
                                    <td>{{ number_format((float) $document->hours, 2, ',', '.') }}</td>
                                    <td>{{ $money($document->hourly_rate) }}</td>
                                    <td>{{ $money($document->amount) }}</td>
                                </tr>
                            @endif
                            <tr class="total-row">
                                <td colspan="3">Gesamtbetrag</td>
                                <td>{{ $money($document->amount) }}</td>
                            </tr>
                        </tbody>
                    </table>
                    @break
                @case('custom_fields')
                    @foreach($customRows as $row)
                        <div class="custom-row">
                            <span class="custom-label">{{ $row['label'] }}:</span>
                            <span>{{ $row['value'] }}</span>
                        </div>
                    @endforeach
                    @break
                @case('text')
                    <p>{!! nl2br(e($block['content'] ?? '')) !!}</p>
                    @break
                @default
            @endswitch
        </div>
    @endforeach
</div>
</body>
</html>
