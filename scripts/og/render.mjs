#!/usr/bin/env node
// Render the social preview (site/og.png, 1280x640) from scripts/og/og.html,
// and the PNG favicons (32x32 and a 180x180 apple-touch-icon) from
// site/favicon.svg. Needs Playwright; set PLAYWRIGHT_PATH if Node cannot find it.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { withBrowser } from '../capture.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..', '..', 'site');

await withBrowser(async (browser) => {
  // Social preview.
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.join(here, 'og.html')).href, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const broken = await page.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src));
  if (broken.length) throw new Error(`images did not load: ${broken.join(', ')}`);
  await page.screenshot({ path: path.join(site, 'og.png'), clip: { x: 0, y: 0, width: 1280, height: 640 } });
  console.log('site/og.png 1280x640');
  await page.close();

  // Favicons from the SVG mark.
  const svg = fs.readFileSync(path.join(site, 'favicon.svg'), 'utf8');
  for (const [size, file, pad, bg] of [[32, 'favicon-32.png', 0, 'transparent'], [180, 'apple-touch-icon.png', 22, '#f4eddd']]) {
    const p = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await p.setContent(`<html><body style="margin:0;background:${bg};display:grid;place-items:center;width:${size}px;height:${size}px">${svg.replace('<svg ', `<svg width="${size - 2 * pad}" height="${size - 2 * pad}" `)}</body></html>`);
    await p.screenshot({ path: path.join(site, file), omitBackground: bg === 'transparent' });
    console.log(`site/${file} ${size}x${size}`);
    await p.close();
  }
});
