# Contributing

Thank you for helping. Bug reports, fixes, new themes and better docs are all welcome.

## Before you start

- For a small fix, open a pull request.
- For a new theme, a new command or a change to the certificate format, open an issue first. Then we can agree on the shape before you write code.
- Report security problems privately. See [SECURITY.md](SECURITY.md).

## Set up

You need Node 20 or newer. There is nothing to install.

```bash
git clone https://github.com/isatimur/certificate-md
cd certificate-md
npm test
```

## Layout

- `skills/certificate-md/` is the skill: `SKILL.md`, `references/`, and the engine in `scripts/`. A skill installed on its own carries this folder only, so the engine must not import anything outside it.
- `cli/certificate-md.mjs` calls the engine in the skill folder.
- `schema/certificate.schema.json` is the JSON Schema. Keep the copy in `skills/certificate-md/references/` the same; a test checks this.
- `examples/` holds five invented events, each with a CSV of names.
- `site/` is the website. `scripts/` holds the tools that build and check it.

## Rules for the engine

- No runtime dependencies. Use only Node's built-in modules.
- Escape every value that reaches HTML. Use `esc()` and `fillHtml()` in `lib/text.mjs`.
- Each certificate must print on exactly one page.
- Test names in many scripts, right to left text, and long names.

## Check your change

```bash
npm test         # unit tests, edge cases, manifests, site links
npm run proof    # every example x theme x paper prints one page each (needs Playwright)
npm run site     # rebuild site/examples and site/shots (needs Playwright)
npm run og       # rebuild site/og.png (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed somewhere Node cannot find.

If your change shows on a certificate, attach a screenshot of the page before and after to the pull request.

## Commits and pull requests

- Keep each pull request to one change.
- Write commit messages in the imperative: "Fix the kids title for Arabic", not "Fixed".
- Add a line under `[Unreleased]` in [CHANGELOG.md](CHANGELOG.md).

## Code of conduct

This project follows the [Contributor Covenant](CODE_OF_CONDUCT.md). By taking part, you agree to follow it.
