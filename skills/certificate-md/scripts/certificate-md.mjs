#!/usr/bin/env node
// certificate-md CLI. Zero runtime dependencies. Node 20 or newer.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { csvToRecipients } from './lib/csv.mjs';
import { validateCertificate, THEMES as THEME_IDS } from './lib/validate.mjs';
import { renderCertificates, renderPreview, THEMES } from './lib/render.mjs';
import { renderVerifyPage, verifyEntries } from './lib/verify.mjs';

const HELP = `certificate-md: print-ready certificates from JSON and a list of names

Usage:
  certificate-md validate <cert.json> [--csv names.csv]
  certificate-md render <cert.json> [--csv names.csv] [--theme <t>] [--paper a4|letter] [--out file.html]
  certificate-md preview <cert.json> [--csv names.csv] [--themes a,b,c] [--paper a4|letter] [--out previews.html]
  certificate-md verify-page <cert.json> [--csv names.csv] [--out verify.html]
  certificate-md ids <cert.json> [--csv names.csv] [--json]
  certificate-md pdf <file.html> [--out file.pdf]      (needs Playwright)
  certificate-md themes

Themes: ${THEME_IDS.join(', ')}
Options:
  --csv <file>      Recipients from CSV (header row with a "name" column). Replaces inline recipients.
  --no-webfonts     Do not link Google Fonts; use local fallbacks only.
`;

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (v !== undefined) out[k] = v;
      else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') && !['json', 'no-webfonts', 'help'].includes(k)) out[k] = argv[++i];
      else out[k] = true;
    } else if (a === '-h') out.help = true;
    else out._.push(a);
  }
  return out;
}

function fail(msg, code = 1) {
  process.stderr.write(`${msg}\n`);
  process.exit(code);
}

function load(file, args) {
  if (!file) fail('Missing the certificate JSON file.\n\n' + HELP, 2);
  let doc;
  try {
    doc = JSON.parse(fs.readFileSync(file, 'utf8').trimStart());
  } catch (e) {
    fail(`Cannot read ${file}: ${e.message}`);
  }
  let recipients;
  if (args.csv) {
    try {
      recipients = csvToRecipients(fs.readFileSync(args.csv, 'utf8'));
    } catch (e) {
      fail(`${args.csv}: ${e.message}`);
    }
  }
  const result = validateCertificate(doc, { recipients });
  return { doc, ...result };
}

function report({ errors, warnings }, file) {
  for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    process.stderr.write(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n`);
    for (const e of errors) process.stderr.write(`  - ${e}\n`);
    process.exit(1);
  }
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

const defaultOut = (file, suffix) => `${path.basename(file).replace(/\.json$/i, '')}${suffix}`;

export async function main(argv = process.argv.slice(2)) {
  // `certificate-md ids ... | head` closes the pipe early. Exit quietly.
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (!cmd || args.help || cmd === 'help') {
    process.stdout.write(HELP);
    return;
  }
  const webfonts = !args['no-webfonts'];
  switch (cmd) {
    case 'validate': {
      const r = load(file, args);
      report(r, file);
      process.stdout.write(`ok: ${file} is valid, ${r.recipients.length} recipient${r.recipients.length === 1 ? '' : 's'}\n`);
      break;
    }
    case 'render': {
      const r = load(file, args);
      report(r, file);
      const theme = args.theme || r.doc.theme || 'engraved';
      const out = args.out || defaultOut(file, `-${theme}.html`);
      const { html, pages } = renderCertificates(r.doc, { recipients: r.recipients, theme, paper: args.paper, webfonts });
      write(out, html);
      process.stdout.write(`wrote ${out}: ${pages} certificate${pages === 1 ? '' : 's'}, theme ${theme}, paper ${args.paper || r.doc.paper || 'a4'}\n`);
      break;
    }
    case 'preview': {
      const r = load(file, args);
      report(r, file);
      const themes = typeof args.themes === 'string' ? args.themes.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
      const out = args.out || defaultOut(file, '-previews.html');
      const { html, pages } = renderPreview(r.doc, { recipients: r.recipients, themes, paper: args.paper, webfonts });
      write(out, html);
      process.stdout.write(`wrote ${out}: ${pages} theme preview${pages === 1 ? '' : 's'}\n`);
      break;
    }
    case 'verify-page': {
      const r = load(file, args);
      report(r, file);
      const out = args.out || 'verify.html';
      write(out, renderVerifyPage(r.doc, r.recipients));
      process.stdout.write(`wrote ${out}: ${r.recipients.length} check IDs\n`);
      break;
    }
    case 'ids': {
      const r = load(file, args);
      report(r, file);
      const entries = verifyEntries(r.doc, r.recipients);
      if (args.json) process.stdout.write(JSON.stringify(entries, null, 2) + '\n');
      else for (const e of entries) process.stdout.write(`${e.id}\t${e.name}\n`);
      break;
    }
    case 'pdf': {
      if (!file) fail('Missing the HTML file.', 2);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = args.out || file.replace(/\.html?$/i, '') + '.pdf';
      try {
        const { pages } = await htmlToPdf(file, out);
        process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}\n`);
      } catch (e) {
        fail(e.message);
      }
      break;
    }
    case 'themes': {
      for (const t of Object.values(THEMES)) process.stdout.write(`${t.id.padEnd(10)} ${t.label}\n`);
      break;
    }
    default:
      fail(`Unknown command "${cmd}".\n\n${HELP}`, 2);
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => fail(e.stack || String(e)));
}
