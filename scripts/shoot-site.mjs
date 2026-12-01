#!/usr/bin/env node
// Full-page screenshots of site/index.html at desktop and phone sizes.
// Usage: node scripts/shoot-site.mjs [out-dir]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { withBrowser } from './capture.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = process.argv[2] || '/tmp/certificate-md-proof';
fs.mkdirSync(out, { recursive: true });

await withBrowser(async (browser) => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(path.join(root, 'site', 'index.html')).href, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    // Load lazy images now, so the full-page screenshot shows them.
    await page.evaluate(async () => {
      const imgs = [...document.images];
      imgs.forEach((i) => { i.loading = 'eager'; });
      await Promise.all(imgs.map((i) => (i.complete && i.naturalWidth ? null : new Promise((r) => { i.onload = r; i.onerror = r; }))));
    });
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) {
        window.scrollTo(0, y);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 0) {
      const wide = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1).slice(0, 6).map((e) => `${e.tagName}.${e.className}`));
      console.log(`  wider than the viewport: ${wide.join(', ')}`);
    }
    const broken = await page.evaluate(() => [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src));
    const file = path.join(out, `site-${w}x${h}.png`);
    await page.screenshot({ path: file, fullPage: true });
    console.log(`${file}  horizontal overflow: ${overflow}px  broken images: ${broken.length ? broken.join(', ') : 'none'}`);
    await page.close();
  }
});
