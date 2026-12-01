# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-01

First release.

### Added

- Agent skill `certificate-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing details, shows three theme previews, writes a certificate JSON file, validates it and renders the certificates.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `verify-page`, `ids`, `pdf` and `themes`.
- One HTML file with one printed page per person, A4 or US Letter, landscape.
- Five themes drawn in SVG and CSS: `engraved`, `minimal`, `terminal`, `kids` and `diploma`.
- Names from a CSV file or an inline list. The CSV parser handles a UTF-8 BOM, CRLF line endings, quoted commas, escaped quotes and newlines inside quotes.
- Extra CSV columns as `{{field}}` placeholders in the title, intro, description and event.
- Names in any script. Arabic and Hebrew names, events, descriptions and CSV values read right to left in every theme, with joined letters. Long names shrink to fit one line.
- A check ID on each certificate: 10 hex characters from SHA-256 over issuer, event, date, name and the other fields of the row. Rows with the same name get distinct IDs when any other field differs.
- A static `verify.html` page that lists each check ID with name, event and date. It holds no email addresses.
- Validation for missing fields, typos in field names, impossible dates, placeholders with no value, unsafe image URLs and duplicate rows.
- JSON Schema for the certificate file in `schema/certificate.schema.json`.
- `pdf` command that writes a PDF when Playwright is installed.
- `--no-webfonts` option that uses local fonts only.
- Claude Code plugin marketplace manifest and a `skills.sh.json` for `npx skills add`.
- Five example events with CSV files, and a website with rendered examples.

[Unreleased]: https://github.com/isatimur/certificate-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/certificate-md/releases/tag/v0.1.0
