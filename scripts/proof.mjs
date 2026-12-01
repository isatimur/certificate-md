#!/usr/bin/env node
// Render every example in every theme on both paper sizes, check that each
// certificate prints as exactly one page, report overflow, and screenshot
// sample pages. Output goes to /tmp/certificate-md-proof (or the first arg).
import fs from 'node:fs';
import path from 'node:path';
import { csvToRecipients } from '../skills/certificate-md/scripts/lib/csv.mjs';
import { renderCertificates, THEMES } from '../skills/certificate-md/scripts/lib/render.mjs';
import { withBrowser, openCertificates, shootPage, layoutProblems, pdfPages } from './capture.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const outDir = process.argv[2] || '/tmp/certificate-md-proof';
const renderDir = path.join(outDir, 'render');
const shotDir = path.join(outDir, 'certs');
fs.mkdirSync(renderDir, { recursive: true });
fs.mkdirSync(shotDir, { recursive: true });

const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
const load = (ex) => ({
  doc: JSON.parse(fs.readFileSync(path.join(root, 'examples', `${ex}.json`), 'utf8')),
  recipients: csvToRecipients(fs.readFileSync(path.join(root, 'examples', `${ex}.csv`), 'utf8')),
});

// Sample pages: the 60-character name and the Arabic name live in saltmarsh-sql.
const SAMPLE = 'saltmarsh-sql';
const { recipients: sampleRecipients } = load(SAMPLE);
const longIdx = sampleRecipients.findIndex((r) => r.name.length >= 60);
const arabicIdx = sampleRecipients.findIndex((r) => /\p{Script=Arabic}/u.test(r.name));

let failures = 0;
await withBrowser(async (browser) => {
  for (const ex of examples) {
    const { doc, recipients } = load(ex);
    for (const theme of Object.keys(THEMES)) {
      for (const paper of ['a4', 'letter']) {
        const file = path.join(renderDir, `${ex}-${theme}-${paper}.html`);
        const { html, pages } = renderCertificates(doc, { recipients, theme, paper });
        fs.writeFileSync(file, html);
        const printed = await pdfPages(browser, file);
        const page = await openCertificates(browser, file, { scale: 1 });
        const problems = await layoutProblems(page);
        const ok = printed === recipients.length && pages === recipients.length && problems.length === 0;
        if (!ok) failures++;
        console.log(`${ok ? 'PASS' : 'FAIL'} ${ex} ${theme} ${paper}: ${recipients.length} names, ${printed} printed pages${problems.length ? `\n  ${problems.join('\n  ')}` : ''}`);
        if (ex === SAMPLE && paper === 'a4') {
          await shootPage(page, 0, path.join(shotDir, `${theme}-first.png`));
          await shootPage(page, longIdx, path.join(shotDir, `${theme}-long-name.png`));
          await shootPage(page, arabicIdx, path.join(shotDir, `${theme}-arabic.png`));
        }
        if (doc.theme === theme && paper === (doc.paper || 'a4')) {
          await shootPage(page, 1, path.join(shotDir, `${ex}-own-theme.png`));
        }
        await page.close();
      }
    }
  }
});
console.log(failures ? `${failures} FAILED` : 'all renders print one page per certificate, no overflow');
process.exit(failures ? 1 : 0);
