# certificate-md

[![CI](https://github.com/isatimur/certificate-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/certificate-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/certificate-md)](https://github.com/isatimur/certificate-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io%2Fcertificate--md-1d3540)](https://isatimur.github.io/certificate-md/)

![An engraved certificate made with certificate-md, issued to Zoë Ñúñez](site/shots/engraved.jpg)

Turn a list of names into a print-ready certificate for every person.

certificate-md is an agent skill for Claude Code, Cursor, Codex and other coding agents. You describe the event and give the names. The agent makes one HTML file with one page per person. You print it, or save it as a PDF.

Website: https://isatimur.github.io/certificate-md/

## What it does

- Makes one certificate per person from pasted names or a CSV file.
- Prints each certificate on exactly one page, A4 or US Letter, landscape.
- Handles names in any script. Arabic and Hebrew read right to left. Long names shrink to fit one line.
- Prints a short check ID on each certificate, and can write a `verify.html` page to host. Two people with the same name get different IDs when any other column, such as the email, differs.
- Ships five themes, drawn in SVG and CSS. No images, no runtime dependencies.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/certificate-md
/plugin install certificate-md@certificate-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/certificate-md
```

Command line (Node 20 or newer, nothing to install):

```bash
git clone https://github.com/isatimur/certificate-md
cd certificate-md
node cli/certificate-md.mjs render examples/little-comets.json \
  --csv examples/little-comets.csv --theme kids --out comets.html
```

## Ask your agent

> Make certificates of completion for my SQL course. The names are in names.csv.

The skill will:

1. Ask for the details it is missing: issuer, event, date, hours, who signs.
2. Show you the first certificate in three themes, so you can pick one.
3. Write a small certificate JSON file next to your names.
4. Validate it, and fix problems such as a missing `{{field}}` value.
5. Render one HTML file with a page per person, and open it for you to print.

The skill never invents signatures of real people or accreditation claims.

## Commands

From a clone, run them as `node cli/certificate-md.mjs <command>`.

```text
certificate-md validate <cert.json> [--csv names.csv]
certificate-md render <cert.json> [--csv names.csv] [--theme t] [--paper a4|letter] [--out file.html]
certificate-md preview <cert.json> [--csv names.csv] [--themes a,b,c] [--out previews.html]
certificate-md verify-page <cert.json> [--csv names.csv] [--out verify.html]
certificate-md ids <cert.json> [--csv names.csv] [--json]
certificate-md pdf <file.html> [--out file.pdf]    # only if Playwright is installed
```

The certificate format is in [skills/certificate-md/references/schema.md](skills/certificate-md/references/schema.md) and [schema/certificate.schema.json](schema/certificate.schema.json).

## Themes

| | |
| --- | --- |
| ![Engraved classic](site/shots/engraved.jpg) **engraved**: guilloche border, rosette seal | ![Academic diploma](site/shots/diploma.jpg) **diploma**: blackletter, gold seal |
| ![Modern minimal](site/shots/minimal.jpg) **minimal**: big serif name, hairlines | ![Hackathon terminal](site/shots/terminal.jpg) **terminal**: dark screen, neon type |
| ![Kids' award](site/shots/kids.jpg) **kids**: confetti, rosette badge | ![Arabic name](site/shots/arabic.jpg) Any script, left or right |

More in [skills/certificate-md/references/themes.md](skills/certificate-md/references/themes.md).

## Examples

Five invented events in [examples/](examples/), each with a CSV of names. Rendered versions are in [site/examples/](site/examples/).

## Develop

```bash
npm test                 # node --test, no dependencies
npm run proof            # every example x theme x paper; checks one printed page each (needs Playwright)
npm run site             # rebuild site/examples and site/shots (needs Playwright)
npm run og               # rebuild site/og.png and the favicons (needs Playwright)
npm run site:shoot       # screenshot the site at 1440, 768 and 390 px wide (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed somewhere Node cannot find.

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks from notes), [menu-md](https://github.com/isatimur/menu-md) and [invoice-md](https://github.com/isatimur/invoice-md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems privately, as [SECURITY.md](SECURITY.md) explains. Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## License

MIT. See [LICENSE](LICENSE).
