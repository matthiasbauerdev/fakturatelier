# FAKTURatelier

Webanwendung zur Verwaltung von Kunden, Angeboten und Rechnungen – inklusive PDF-Export, Zahlungserfassung, Stornobelegen, Katalogen, Textbausteinen und einem öffentlichen Angebots-Link für Kunden.

## Projektstruktur

```
MyOffice/
├── backend/    # Laravel-API (REST, Multi-Tenant)
└── frontend/   # React-SPA (Vite, TypeScript, shadcn/ui)
```

## Verwendete Techniken und Begründung

### Backend – Laravel 13 + Sanctum

- **Laravel** als PHP-Framework: schnelles Entwicklungstempo, eingebaute Validierung, Eloquent-ORM, Blade-Templates für PDF-Rendering.
- **Laravel Sanctum** für Token-Auth: einfaches Bearer-Token-System für eine SPA ohne Cookie-/CSRF-Komplexität (`statefulApi()` wurde bewusst deaktiviert, da reine Token-Auth genutzt wird).
- **Multi-Tenant-Architektur**: `workspaces` als Mandant mit `workspace_user`-Pivot (Rollen `owner`/`member`); alle Geschäftsobjekte (Kunden, Belege, Kataloge) sind workspace-scoped. Ermöglicht spätere SaaS-Nutzung mit mehreren Arbeitsbereichen pro Installation.
- **SQLite in lokaler Entwicklung**, austauschbar gegen MySQL/PostgreSQL für die Produktion.
- **`DocumentItem` als `morphMany`**: Positionen werden polymorph an Angebote und Rechnungen gehängt – gleiche Tabellenstruktur, gleiche Logik für beide Belegtypen.
- **GoBD-konforme Stornobelege**: Stornierung erzeugt einen neuen Beleg mit negativen Beträgen und `storno_of_id`-Verweis; das Original bleibt unverändert erhalten (Revision-Sicherheit).
- **Automatische Nummernkreise** über `counters` (`ANG-2026-K01-001`, `RE-2026-K01-001`), bei Import wird der Zähler an die höchsten vorhandenen Nummern angeglichen.

### Frontend – React 19 + TypeScript + Vite

- **React 19 + TypeScript**: typsichere Entwicklung, moderner JSX-Standard.
- **Vite** als Build-Tool: sehr schnelles Dev-Server-Feedback und optimierte Production-Builds.
- **TanStack Query** für Server-State: automatisches Caching, Invalidierung nach Mutationen, keine manuelle Estado-Synchronisation.
- **React Hook Form**-Muster in Kombination mit kontrollierten Formularen für Belege.
- **shadcn/ui (Base UI)**: copy-paste UI-Komponenten ohne Runtime-Abhängigkeit, volle Gestaltungsfreiheit über Tailwind.
- **Tailwind CSS v4** mit CSS-Variablen-basiertem Theming: 5 Farbschemata × 3 Helligkeitsmodi, persistiert in `localStorage`.
- **Lingui** für i18n (de/en): `t\`…\``-Makros, Extraktion per CLI in `.po`-Kataloge, Fallback auf `de`.
- **Feature-Ordner-Struktur** (`src/features/{auth,dashboard,customers,offers,invoices,settings,statistics,templates}`) plus `src/shared` für api/types/utils – klare Trennung von Domänenlogik und Infrastruktur.

### Integration

- **Excel-Import** (`phpoffice/phpspreadsheet`): Migration bestehender Daten aus `Angebote_Rechnungen.xlsx`, idempotent über `updateOrCreate`.
- **YouTrack-API**: Tickets können als Belegpositionen importiert werden (Aufwand aus `spentTime`, Bezeichnung aus Ticket-ID + Summary).
- **Öffentlicher Angebots-Link**: UUID-Token pro Angebot, anonyme Endpoint-Gruppe ohne Auth-Middleware; Kunde kann per Link annehmen/ablehnen.
- **PDF-Export**: Blade-Templates, generisches Layout-System mit positionierbaren Blöcken (`document_templates`), optional pro Beleg wählbar.

## Lokale Entwicklung

Backend läuft in Docker (PHP/Composer sind lokal nicht installiert):

```powershell
# Backend (API auf :8000)
docker run --rm -v "F:\Projekte\MyOffice\backend:/app" -w /app -p 8000:8000 composer:2 php artisan serve --host=0.0.0.0 --port=8000

# Artisan-Befehle
docker exec suspicious_ishizaka php artisan migrate

# Frontend (Dev-Server auf :5173)
cd frontend
npm run dev
```

Test-Account: `test2@example.com` / `password123`

## Nützliche Befehle

```powershell
cd frontend
npm run build       # TypeScript-Check + Production-Build
npm run lint        # ESLint
npm run extract     # Lingui-Kataloge aktualisieren
```

## Changelog

### 2026-12-06 – UI-Fixes

- Dialoge zum Erstellen/Bearbeiten von Angeboten und Rechnungen auf `sm:max-w-4xl` verbreitert – Positions-Tabelle ohne horizontalen Scrollbalken
- Sidebar-Header auf `h-14` angeglichen, Header-Linien von Navigation und Content auf gleicher Höhe

### 2026-12-05/06 – Funktionsumfang-Belege, Zahlungen, Katalog, Portal

- **Belege bearbeiten**: Bearbeiten-Dialoge für Angebote, Rechnungen und Kunden (PATCH mit Items, Template, Custom Fields)
- **Storno (GoBD)**: Stornobeleg mit negativen Beträgen + Verweis auf Original; Status `storniert`
- **Zahlungserfassung**: Teilzahlungen (`invoice_payments`), automatischer Statuswechsel auf `bezahlt`, `paid_at`
- **Offene Posten**: Dashboard-Karte mit offenen Rechnungen, Restbeträgen und Überfällig-Markierung
- **Artikel-/Leistungskatalog**: CRUD in den Einstellungen, Übernahme als Position in Belegformularen
- **Textbausteine**: CRUD in den Einstellungen, Einfügen in Positionen per Dropdown
- **Angebots-Link**: öffentlicher Link (`/angebot/{token}`) mit Annehmen/Ablehnen durch den Kunden
- Migration `2026_12_05_000013_extend_documents_payments_catalog_portal`

### 2026-12-05 – Branding und Themes

- Umbenennung MyOffice → **FAKTURatelier** (App-Titel, Texte, `APP_NAME`, package.json)
- Logo-Konzept: `logo-4-atelier.svg` als Favicon/Sidebar-Icon, `logo-3-wordmark.svg` auf Login/Register
- Theme-Farben umfassen jetzt auch Hintergrund, Cards, Borders und Inputs

### 2026-12-04 – Basis-MVP

- Laravel-API: Workspaces, Multi-User, Kunden, Angebote, Rechnungen, Nummernkreise, Dashboard
- React-Frontend: Login/Register, Dashboard, Kunden, Angebote, Rechnungen, Einstellungen
- Excel-Import für Kunden/Angebote/Rechnungen (`import:excel` + API-Upload)
- PDF-Export für Angebote/Rechnungen mit Workspace-Firmendaten und Logo
- Mehrere Positionen pro Beleg (`document_items`)
- Workspace-Firmendaten + Logo-Upload
- YouTrack-Import als Belegpositionen
- Mehrere Stundensätze pro Kunde (`tiered_rates`)
- Theme-Auswahl (5 Farbschemata × 3 Helligkeitsmodi)
- Statistik-Bereich mit Umsatz-Charts, Status-Verteilungen, Top-Kunden
- Dokumentvorlagen-Editor (Bilder, Zusatzfelder, Drag-&-Drop-Layout)
- Sortierbare Spalten + einklappbare Schnellfilter in Beleglisten
- Sprachumschalter DE/EN via LingUI
- Öffentliche Seiten Impressum und Datenschutz (auch vom Login erreichbar, in der Navigation verlinkt)
- Workspace-Verwaltung: Workspaces anlegen/wechseln, Mitglieder einladen, Rollen ändern
