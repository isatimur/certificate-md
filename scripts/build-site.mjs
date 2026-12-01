#!/usr/bin/env node
// Build the site assets: render each example in its own theme into
// site/examples/, write a sample verify page, draw the guilloche banner, and
// take real screenshots into site/shots/. Needs Playwright for the shots.
import fs from 'node:fs';
import path from 'node:path';
import { csvToRecipients } from '../skills/certificate-md/scripts/lib/csv.mjs';
import { renderCertificates } from '../skills/certificate-md/scripts/lib/render.mjs';
import { renderVerifyPage } from '../skills/certificate-md/scripts/lib/verify.mjs';
import { rosette } from '../skills/certificate-md/scripts/lib/ornaments.mjs';
import { withBrowser, openCertificates, shootPage, layoutProblems } from './capture.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
fs.mkdirSync(exDir, { recursive: true });
fs.mkdirSync(shotDir, { recursive: true });

const load = (ex) => ({
  doc: JSON.parse(fs.readFileSync(path.join(root, 'examples', `${ex}.json`), 'utf8')),
  recipients: csvToRecipients(fs.readFileSync(path.join(root, 'examples', `${ex}.csv`), 'utf8')),
});

// Theme -> example that uses it, and which recipient to show.
const GALLERY = [
  { theme: 'engraved', ex: 'saltmarsh-sql', pick: 0 },
  { theme: 'minimal', ex: 'kestrel-finch-workshop', pick: 1 },
  { theme: 'terminal', ex: 'lantern-hill-hackathon', pick: 1 },
  { theme: 'kids', ex: 'little-comets', pick: 1 },
  { theme: 'diploma', ex: 'ashgrove-diploma', pick: 1 },
];

// 1. Rendered examples.
const files = [];
for (const { ex } of GALLERY) {
  const { doc, recipients } = load(ex);
  const out = path.join(exDir, `${ex}.html`);
  const { html, pages } = renderCertificates(doc, { recipients, theme: doc.theme, paper: doc.paper });
  fs.writeFileSync(out, html);
  files.push(out);
  console.log(`site/examples/${ex}.html: ${pages} certificates`);
}
{
  const { doc, recipients } = load('saltmarsh-sql');
  fs.writeFileSync(path.join(exDir, 'saltmarsh-sql-verify.html'), renderVerifyPage(doc, recipients));
  console.log('site/examples/saltmarsh-sql-verify.html');
}

// 2. Guilloche banner for the site, drawn by the same code as the engraved theme.
{
  const w = 600;
  // A straight guilloche strip: interlaced sine strands, like a banknote edge.
  const strand = (amp, period, ph) => {
    let d = '';
    for (let x = 0; x <= w; x += 1) d += `${x ? 'L' : 'M'}${x} ${(11 + amp * Math.sin((2 * Math.PI * x) / period + ph)).toFixed(2)}`;
    return d;
  };
  const band = { strands: [] };
  for (let k = 0; k < 7; k++) band.strands.push(strand(8, 15, (2 * Math.PI * k) / 7));
  for (let k = 0; k < 2; k++) band.strands.push(strand(4.5, 30, k * Math.PI));
  const rose = rosette(150, 150, { r: 105, amp: 16, lobes: 24, rings: 14, steps: 720 })
    .concat(rosette(150, 150, { r: 62, amp: 10, lobes: 16, rings: 10, steps: 540 }));
  fs.writeFileSync(path.join(site, 'assets', 'band.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 22" width="${w}" height="22"><g fill="none" stroke="#22404a" stroke-width=".45">${band.strands.map((d) => `<path d="${d}"/>`).join('')}</g></svg>\n`);
  fs.writeFileSync(path.join(site, 'assets', 'rosette.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><g fill="none" stroke="#22404a" stroke-width=".4">${rose.map((d) => `<path d="${d}"/>`).join('')}</g></svg>\n`);
  console.log('site/assets/band.svg, site/assets/rosette.svg');
}

// 3. Screenshots of real rendered certificates.
await withBrowser(async (browser) => {
  for (const { theme, ex, pick } of GALLERY) {
    const page = await openCertificates(browser, path.join(exDir, `${ex}.html`), { scale: 1.6 });
    const problems = await layoutProblems(page);
    if (problems.length) throw new Error(`${ex}: ${problems.join('; ')}`);
    await shootPage(page, pick, path.join(shotDir, `${theme}.jpg`), { jpeg: true });
    console.log(`site/shots/${theme}.jpg`);
    if (ex === 'saltmarsh-sql') {
      const { recipients } = load(ex);
      const long = recipients.findIndex((r) => r.name.length >= 60);
      const arabic = recipients.findIndex((r) => /\p{Script=Arabic}/u.test(r.name));
      const cjk = recipients.findIndex((r) => /\p{Script=Han}/u.test(r.name));
      await shootPage(page, long, path.join(shotDir, 'long-name.jpg'), { jpeg: true });
      await shootPage(page, arabic, path.join(shotDir, 'arabic.jpg'), { jpeg: true });
      await shootPage(page, cjk, path.join(shotDir, 'chinese.jpg'), { jpeg: true });
      console.log('site/shots/long-name.jpg, arabic.jpg, chinese.jpg');
    }
    await page.close();
  }
});
