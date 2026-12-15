# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- Unraid template (`unraid/kontolupe.xml`) with instructions in the README; listed in Unraid Community Applications.
- CasaOS / ZimaOS app definition (`casaos/docker-compose.yml`).
- German README is now the default (`README.md`), English in `README.en.md`; uniform screenshot gallery.
- Animated tour, 30-second demo command and project contact addresses in the README.
- README redesign: cover image (German and English), key figures, uniform badges, light/dark screenshot and an "Under the hood" section.
- **Paperless-ngx as tax archive** (owner only):
  - Postbox sync additionally tags tax-relevant documents with `Steuer <year>` and `Kapital` (annual tax certificate, settlements, cost information; year taken from the name, otherwise January–May documents count for the previous year). Can be switched off under Automation.
  - Taxes → tax package: "Create tax tags in Paperless" creates `Steuer <year>`, `Steuer-Paket`, the area tags (Grundlagen, Arbeit, Vorsorge, Sonderausgaben, Kinder, Wohnen, Gesundheit, Kapital, Einkünfte) and the document types Bescheinigung, Rechnung, Bescheid, Quittung, Abrechnung, Steuer-Übersicht; "Send tax overview to Paperless" files the PDF with `Steuer <year>` and `Steuer-Paket`.
  - The document checklist reads all Paperless documents tagged `Steuer <year>` (metadata only) and shows per area and item which documents are already there, with links into Paperless and a "mark as done" suggestion.
  - Private vs. business: tags `Privat` / `Gewerblich`. Postbox documents and the tax overview get the tag chosen under Automation (default `Privat`). "Create tax tags" also creates the saved views `Steuer <year>`, `Steuer <year> – Privat` and `Steuer <year> – Gewerblich` in the Paperless sidebar, and the checklist can be filtered by private/business.
- Tax groups recognise many more keywords: statutory and private health insurers, charities and parties, local transport subscriptions, trades, medical billing offices, ALG I, pension service, Airbnb payouts, tax software, further unions, chambers and crypto exchanges.

### Fixed
- Tax group "Handwerkerleistungen" never matched its category and missed e.g. "Malermeister".
- Nursing services, kindergartens and first-aid courses run by charities no longer count as donations.
- Tax software, dog tax, vehicle tax and fines no longer appear under "Zahlungen an/vom Finanzamt".
- Paperless-ngx: connection test and upload failed with "HTTP 406" on current Paperless-ngx (2.x, API versions 9/10). Kontolupe no longer pins an old API version and uses the server's default.

## [1.1.0] – 2026-12-13

### Added
- **12 languages**: German, English, French, Spanish, Italian, Dutch, Polish, Portuguese, Turkish, Russian, Ukrainian and Chinese (Simplified). The language is detected from the browser/system on first sign-in, saved per user and can be changed at any time (🌐 in the top bar and on the sign-in pages). Numbers and dates follow the chosen language; amounts stay in EUR.
- Monthly report, tax package and e-mails in the user's language. PDFs use the built-in PDF font, so Polish, Turkish, Russian, Ukrainian and Chinese PDFs are produced in English; e-mails and the HTML report use the full language.
- New logo (magnifier over a bar chart, as in the Android app) in the sidebar, on the sign-in pages, as favicon and app icon; web app manifest for "add to home screen".

### Changed
- Renamed from "Finance Console" to **Kontolupe** (same name as the Kontolupe Android app). Repository: `t0m5d1n3r/kontolupe-server`, image: `ghcr.io/t0m5d1n3r/kontolupe-server`, container: `kontolupe`. The data volume keeps the name `finance-console-data`; the old image name keeps receiving updates for now.
- German tax and legal terms (e.g. "Anlage KAP") stay in German in all languages, with a short explanation, because they refer to German forms.

## [1.0.0] – 2026-12-11

First public release.

### Added
- comdirect REST API: accounts, transactions, depot, orders, trading (off by default), Postbox, API explorer
- Encrypted credential vault (AES-256-GCM, scrypt) and encrypted app data
- Multi-user with roles (owner, member, read-only), invitation codes, overview of signed-in users and sessions
- Overview, analysis, planning (forecast, subscription & contract radar with jump to transactions, budgets, savings goals, tags)
- Depot extras: dividend calendar, tax-free allowance, advance lump-sum tax estimate, allocation targets
- Taxes: 21 tax groups with form hints, per-year document checklist, tax package ZIP
- Automation: Postbox → Paperless-ngx, monthly PDF report by e-mail and/or Paperless
- Export center (CSV, JSON, HTML report, Postbox PDFs as ZIP)
- 19 colour themes × light/dark and 10 styles
- Demo mode (`DEMO_MODE=true`) with fictional data
- Multi-arch Docker image (amd64, arm64) on GitHub Container Registry
