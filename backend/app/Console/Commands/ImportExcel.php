<?php

namespace App\Console\Commands;

use App\Models\Counter;
use App\Models\Customer;
use App\Models\Invoice;
use App\Models\Offer;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Console\Command;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Shared\Date;

class ImportExcel extends Command
{
    protected $signature = 'import:excel {file} {--workspace= : Workspace-ID oder E-Mail des Users}';

    protected $description = 'Importiert Kunden, Angebote und Rechnungen aus einem Excel-File';

    public function handle(): int
    {
        $file = $this->argument('file');
        $workspaceOption = $this->option('workspace');

        if (! file_exists($file)) {
            $this->error("Datei nicht gefunden: {$file}");
            return self::FAILURE;
        }

        $workspace = $this->resolveWorkspace($workspaceOption);
        if (! $workspace) {
            $this->error('Workspace nicht gefunden.');
            return self::FAILURE;
        }

        $this->info("Importiere in Workspace: {$workspace->name} (ID {$workspace->id})");

        $spreadsheet = IOFactory::load($file);

        $this->importCustomers($spreadsheet, $workspace);
        $this->importOffers($spreadsheet, $workspace);
        $this->importInvoices($spreadsheet, $workspace);

        $this->info('Import abgeschlossen.');

        return self::SUCCESS;
    }

    private function resolveWorkspace(?string $option): ?Workspace
    {
        if (! $option) {
            return Workspace::first();
        }

        if (is_numeric($option)) {
            return Workspace::find((int) $option);
        }

        $user = User::where('email', $option)->first();

        return $user?->currentWorkspace();
    }

    private function importCustomers($spreadsheet, Workspace $workspace): void
    {
        $sheet = $spreadsheet->getSheetByName('Kunden');
        if (! $sheet) {
            $this->warn('Sheet "Kunden" nicht gefunden.');
            return;
        }

        $highestRow = $sheet->getHighestDataRow();
        $count = 0;

        for ($row = 2; $row <= $highestRow; $row++) {
            $kundennummer = trim((string) $sheet->getCell("A{$row}")->getValue());
            $name = trim((string) $sheet->getCell("B{$row}")->getValue());

            if ($kundennummer === '' || $name === '') {
                continue;
            }

            $contact = $this->nullableString($sheet->getCell("C{$row}")->getValue());
            $notes = $this->nullableString($sheet->getCell("D{$row}")->getValue());
            $hourlyRate = $this->extractHourlyRate($notes);

            Customer::updateOrCreate(
                ['workspace_id' => $workspace->id, 'kundennummer' => $kundennummer],
                [
                    'name' => $name,
                    'contact' => $contact,
                    'notes' => $notes,
                    'hourly_rate' => $hourlyRate,
                ]
            );

            $count++;
        }

        $this->info("Kunden importiert: {$count}");
    }

    private function importOffers($spreadsheet, Workspace $workspace): void
    {
        $sheet = $spreadsheet->getSheetByName('Angebote');
        if (! $sheet) {
            $this->warn('Sheet "Angebote" nicht gefunden.');
            return;
        }

        $highestRow = $sheet->getHighestDataRow();
        $count = 0;

        for ($row = 2; $row <= $highestRow; $row++) {
            $number = trim((string) $sheet->getCell("A{$row}")->getValue());
            if ($number === '') {
                continue;
            }

            $customerCode = trim((string) $sheet->getCell("C{$row}")->getValue());
            $customer = $this->findCustomer($workspace, $customerCode);
            if (! $customer) {
                $this->warn("Kunde {$customerCode} für Angebot {$number} nicht gefunden.");
                continue;
            }

            $date = $this->parseDate($sheet->getCell("B{$row}")->getValue());
            $period = $this->nullableString($sheet->getCell("D{$row}")->getValue());
            $hourlyRate = $this->parseNumber($sheet->getCell("E{$row}")->getValue());
            $hours = $this->parseNumber($sheet->getCell("F{$row}")->getValue());
            $amount = $this->parseNumber($sheet->getCell("G{$row}")->getValue());
            $status = $this->normalizeOfferStatus($sheet->getCell("H{$row}")->getValue());

            $offer = Offer::updateOrCreate(
                ['workspace_id' => $workspace->id, 'number' => $number],
                [
                    'customer_id' => $customer->id,
                    'date' => $date,
                    'period' => $period,
                    'hourly_rate' => $hourlyRate,
                    'hours' => $hours,
                    'amount' => $amount,
                    'status' => $status,
                ]
            );

            $offer->items()->delete();
            $offer->items()->create([
                'workspace_id' => $workspace->id,
                'description' => 'Beratungsleistung',
                'quantity' => $hours,
                'unit_price' => $hourlyRate,
                'amount' => $amount,
            ]);

            $this->updateCounter($workspace, $number, 'ANG');
            $count++;
        }

        $this->info("Angebote importiert: {$count}");
    }

    private function importInvoices($spreadsheet, Workspace $workspace): void
    {
        $sheet = $spreadsheet->getSheetByName('Rechnungen');
        if (! $sheet) {
            $this->warn('Sheet "Rechnungen" nicht gefunden.');
            return;
        }

        $highestRow = $sheet->getHighestDataRow();
        $count = 0;

        for ($row = 2; $row <= $highestRow; $row++) {
            $number = trim((string) $sheet->getCell("A{$row}")->getValue());
            if ($number === '') {
                continue;
            }

            $customerCode = trim((string) $sheet->getCell("C{$row}")->getValue());
            $offerNumber = $this->nullableString($sheet->getCell("D{$row}")->getValue());
            $customer = $this->findCustomer($workspace, $customerCode);
            if (! $customer) {
                $this->warn("Kunde {$customerCode} für Rechnung {$number} nicht gefunden.");
                continue;
            }

            $offer = null;
            if ($offerNumber) {
                $offer = $workspace->offers()->where('number', $offerNumber)->first();
            }

            $date = $this->parseDate($sheet->getCell("B{$row}")->getValue());
            $hourlyRate = $this->parseNumber($sheet->getCell("E{$row}")->getValue());
            $hours = $this->parseNumber($sheet->getCell("F{$row}")->getValue());
            $amount = $this->parseNumber($sheet->getCell("G{$row}")->getValue());
            $status = $this->normalizeInvoiceStatus($sheet->getCell("H{$row}")->getValue());

            $invoice = Invoice::updateOrCreate(
                ['workspace_id' => $workspace->id, 'number' => $number],
                [
                    'customer_id' => $customer->id,
                    'offer_id' => $offer?->id,
                    'date' => $date,
                    'hourly_rate' => $hourlyRate,
                    'hours' => $hours,
                    'amount' => $amount,
                    'status' => $status,
                ]
            );

            $invoice->items()->delete();
            $invoice->items()->create([
                'workspace_id' => $workspace->id,
                'description' => 'Beratungsleistung',
                'quantity' => $hours,
                'unit_price' => $hourlyRate,
                'amount' => $amount,
            ]);

            $this->updateCounter($workspace, $number, 'RE');
            $count++;
        }

        $this->info("Rechnungen importiert: {$count}");
    }

    private function findCustomer(Workspace $workspace, string $customerCode): ?Customer
    {
        $customer = $workspace->customers()->where('kundennummer', $customerCode)->first();

        if (! $customer && str_starts_with($customerCode, 'KD')) {
            $customer = $workspace->customers()->where('kundennummer', 'K' . substr($customerCode, 2))->first();
        }

        return $customer;
    }

    private function updateCounter(Workspace $workspace, string $number, string $docType): void
    {
        if (! preg_match('/^(ANG|RE)-(\d{4})-(K\d+)-(\d+)$/', $number, $matches)) {
            return;
        }

        [, , $year, $customerCode, $lastNumber] = $matches;

        Counter::updateOrCreate(
            [
                'workspace_id' => $workspace->id,
                'year' => (int) $year,
                'customer_code' => $customerCode,
                'doc_type' => $docType,
            ],
            ['last_number' => max((int) $lastNumber, Counter::where('workspace_id', $workspace->id)->where('year', (int) $year)->where('customer_code', $customerCode)->where('doc_type', $docType)->value('last_number') ?? 0)]
        );
    }

    private function parseDate($value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        if ($value instanceof \DateTimeInterface) {
            return $value->format('Y-m-d');
        }

        if (is_numeric($value)) {
            try {
                return Date::excelToDateTimeObject((float) $value)->format('Y-m-d');
            } catch (\Throwable) {
                return null;
            }
        }

        try {
            return \Carbon\Carbon::parse((string) $value)->toDateString();
        } catch (\Throwable) {
            return null;
        }
    }

    private function parseNumber($value): float
    {
        if ($value === null || $value === '') {
            return 0.0;
        }

        if (is_numeric($value)) {
            return (float) $value;
        }

        $cleaned = str_replace(['€', ' ', ','], ['', '', '.'], (string) $value);
        $cleaned = preg_replace('/[^0-9.\-]/', '', $cleaned);

        return is_numeric($cleaned) ? (float) $cleaned : 0.0;
    }

    private function nullableString($value): ?string
    {
        if ($value === null) {
            return null;
        }

        $string = trim((string) $value);

        return $string === '' || $string === '-' ? null : $string;
    }

    private function extractHourlyRate(?string $notes): float
    {
        if (! $notes) {
            return 0.0;
        }

        if (preg_match('/(\d+(?:[.,]\d+)?)/', $notes, $matches)) {
            return $this->parseNumber($matches[1]);
        }

        return 0.0;
    }

    private function normalizeOfferStatus($value): string
    {
        $status = strtolower(trim((string) $value));

        return match ($status) {
            'angenommen' => 'angenommen',
            'abgelehnt' => 'abgelehnt',
            'verschickt' => 'verschickt',
            default => 'draft',
        };
    }

    private function normalizeInvoiceStatus($value): string
    {
        $status = strtolower(trim((string) $value));

        return match ($status) {
            'bezahlt' => 'bezahlt',
            'verschickt' => 'verschickt',
            'vorbereitet' => 'vorbereitet',
            default => 'vorbereitet',
        };
    }
}
