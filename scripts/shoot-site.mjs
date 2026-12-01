#!/usr/bin/env node
// Full-page screenshots of the site at desktop, tablet and phone sizes, plus
// the 404 page. Serves site/ at /certificate-md/ like GitHub Pages does, and
// reports horizontal overflow and broken images.
// Usage: node scripts/shoot-site.mjs [out-dir]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { withBrowser } from './capture.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const site = path.join(root, 'site');
const out = process.argv[2] || '/tmp/certificate-md-proof';
fs.mkdirSync(out, { recursive: true });

const TYPES = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.xml': 'application/xml', '.txt': 'text/plain' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const rel = url.endsWith('/') ? `${url}index.html` : url;
  const file = rel.startsWith('/certificate-md/') ? path.join(site, rel.slice('/certificate-md/'.length)) : null;
  if (file && file.startsWith(site) && fs.existsSync(file) && fs.statSync(file).isFile()) {
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  } else {
    res.writeHead(404, { 'content-type': TYPES['.html'] });
    fs.createReadStream(path.join(site, '404.html')).pipe(res);
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/certificate-md/`;

const SHOTS = [
  ['', 'site', [[1440, 900], [768, 1024], [390, 844]]],
  ['no-such-page/', '404', [[1440, 900], [390, 844]]],
];

try {
  await withBrowser(async (browser) => {
    for (const [route, name, sizes] of SHOTS) {
      for (const [w, h] of sizes) {
        const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
        await page.goto(base + route, { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts.ready);
        // Load lazy images now, so the full-page screenshot shows them.
        await page.evaluate(async () => {
          const imgs = [...document.images];
          imgs.forEach((i) => { i.loading = 'eager'; });
          await Promise.all(imgs.map((i) => (i.complete && i.naturalWidth ? null : new Promise((r) => { i.onload = r; i.onerror = r; }))));
        });
        await page.waitForLoadState('networkidle');
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (overflow > 0) {
          const wide = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1).slice(0, 6).map((e) => `${e.tagName}.${e.className}`));
          console.log(`  wider than the viewport: ${wide.join(', ')}`);
        }
        const broken = await page.evaluate(() => [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src));
        const file = path.join(out, `${name}-${w}x${h}.png`);
        await page.screenshot({ path: file, fullPage: true });
        console.log(`${file}  horizontal overflow: ${overflow}px  broken images: ${broken.length ? broken.join(', ') : 'none'}`);
        await page.close();
      }
    }
  });
} finally {
  server.close();
}
