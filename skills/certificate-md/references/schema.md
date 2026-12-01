# Certificate JSON

One file describes one batch: the design text plus who receives it. The JSON Schema is [certificate.schema.json](certificate.schema.json). The validator (`validate`) checks the same rules and a few more.

## Fields

| Field | Required | Type | Notes |
| --- | --- | --- | --- |
| `title` | yes | string, up to 80 | "Certificate of Completion", "Diploma", "Star Explorer Award". |
| `issuer` | yes | string, up to 120 | The organisation. Part of the check ID. |
| `event` | yes | string, up to 140 | Course, workshop, hackathon or award. Part of the check ID. |
| `date` | yes | `YYYY-MM-DD` | Issue date. Part of the check ID. |
| `date_label` | no | string, up to 80 | Printed date, e.g. "11–13 September 2026". Default: the formatted `date`. |
| `locale` | no | BCP 47 tag | Date format. Default `en-GB` ("23 October 2026"). `en-US` gives "October 23, 2026". |
| `hours` | no | number > 0 | Printed as "24 hours". A recipient's `hours` column overrides it. |
| `credits` | no | number > 0 | Printed as "12 credits". A recipient's `credits` column overrides it. |
| `credits_label` | no | string | Word after the credits number. Default "credits". |
| `intro` | no | string, up to 80 | Line above the name. Default "This certifies that". |
| `description` | no | string, up to 260 | Line under the name. Default "has completed". |
| `signatures` | no | 1 or 2 objects | `{ "name", "role", "image" }`. Only real signers the user names. |
| `logo` | no | URL | https URL, `data:image/...` URI or relative path. |
| `seal` | no | `true`, `false` or object | `{ "text": "Ring text", "center": "AIL" }`. Default ring text is the issuer; default center is its initials. `false` hides it. |
| `verify_url` | no | https URL | Address of the hosted `verify.html`. Printed next to the check ID. |
| `theme` | no | enum | `engraved`, `minimal`, `terminal`, `kids`, `diploma`. `--theme` overrides it. |
| `paper` | no | enum | `a4` or `letter`, both landscape. `--paper` overrides it. |
| `recipients` | no | list | `[{ "name": "...", "email": "...", ...fields }]`. A CSV passed with `--csv` replaces it. |

Unknown top-level fields are errors. This catches typos such as `"titel"`.

## Placeholders

`title`, `intro`, `description` and `event` accept `{{field}}`. The value comes from the recipient's row. Built-in fields: `{{name}}`, `{{email}}`, `{{issuer}}`, `{{event}}`, `{{date}}`, `{{hours}}`, `{{credits}}`, `{{id}}`.

```json
"description": "for shipping {{project}} with team {{team}}"
```

Every value is HTML-escaped. A value like `<script>` prints as text. If any recipient has no value for a placeholder, `validate` fails and names the row.

## Recipients from CSV

- The first row is the header. It needs a `name` column. Headers are lower-cased; spaces become `_` ("First Track" → `first_track`).
- RFC 4180: quote a value that contains a comma, quote or newline. Double a quote inside quotes: `"Diego ""Dee"" Alvarez"`.
- UTF-8, with or without a BOM. CRLF or LF. Blank lines are ignored.
- Names in any script work. Arabic and Hebrew names get `dir="rtl"`.

```csv
name,email,track
Zoë Ñúñez,zoe@example.org,Analytics
"Ana María de la Peña, Jr.",ana@example.org,Reporting
ليلى حداد,layla@example.org,Data Engineering
```

Emails are never printed and never go on the verify page. They are there for the user's own mail merge.

## Check IDs

Each certificate prints a check ID: the first 10 hex characters (upper case) of SHA-256 over `issuer`, `event`, `name` and `date`, joined by newlines. When the recipient has other non-empty fields (CSV columns such as `email` or `track`), each one is added as a `key=value` line, sorted by key. Every value is trimmed and Unicode-normalised (NFC) first. The same inputs always give the same ID, so the user can re-render at any time.

The rule for duplicates: two rows with the same name get distinct IDs when any other field differs, for example the email. They get the same ID only when every field matches. `validate` warns about that case; add a column that tells the two people apart, or a middle initial.

Changing any field of a row changes its ID. Fix typos before you send the certificates.

## Long names

Names never wrap. The renderer picks a starting size from the name's length, and a small inline script shrinks it in the browser until it fits the line. A 60-character name fits on every theme.

## Full example

```json
{
  "$schema": "https://raw.githubusercontent.com/isatimur/certificate-md/main/schema/certificate.schema.json",
  "title": "Certificate of Participation",
  "issuer": "Lantern Hill Hackathon",
  "event": "Lantern Hill Hackathon 2026: Build for the Library",
  "date": "2026-09-13",
  "date_label": "11–13 September 2026",
  "hours": 48,
  "intro": "awarded to",
  "description": "for shipping {{project}} with team {{team}}",
  "signatures": [
    { "name": "Priya Lindqvist", "role": "Organiser" },
    { "name": "Mateo Okafor", "role": "Head Judge" }
  ],
  "theme": "terminal",
  "paper": "letter",
  "recipients": [
    { "name": "Sam Achterberg", "team": "Night Owls", "project": "ShelfScan" }
  ]
}
```
