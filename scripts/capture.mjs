#!/usr/bin/env node
// Dev helper: screenshot certificate pages and count printed PDF pages.
// Usage: node scripts/capture.mjs <file.html> <out-prefix> [--pages 0,3] [--pdf] [--scale 1.5] [--jpeg]
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { findPlaywright, countPdfPages } from '../skills/certificate-md/scripts/lib/pdf.mjs';

export async function withBrowser(fn) {
  const pw = findPlaywright();
  if (!pw) throw new Error('Playwright not found. Set PLAYWRIGHT_PATH or install playwright.');
  const browser = await pw.chromium.launch();
  try {
    return await fn(browser);
  } finally {
    await browser.close();
  }
}

export async function openCertificates(browser, file, { scale = 1.5 } = {}) {
  const page = await browser.newPage({ viewport: { width: 1300, height: 900 }, deviceScaleFactor: scale });
  await page.goto(pathToFileURL(path.resolve(file)).href, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => document.documentElement.getAttribute('data-ready') === '1', null, { timeout: 15000 }).catch(() => {});
  return page;
}

/** Screenshot page `index` of an open certificate document. */
export async function shootPage(page, index, out, { jpeg = false } = {}) {
  const el = page.locator('section.page').nth(index);
  await el.screenshot({ path: out, type: jpeg ? 'jpeg' : 'png', quality: jpeg ? 86 : undefined });
  return out;
}

/** Report names that overflow their box and elements that spill out of the page. */
export async function layoutProblems(page) {
  return page.evaluate(() => {
    const problems = [];
    document.querySelectorAll('section.page').forEach((p, i) => {
      const pr = p.getBoundingClientRect();
      p.querySelectorAll('.fit').forEach((el) => {
        if (el.scrollWidth > el.clientWidth + 1) problems.push(`page ${i + 1}: "${el.textContent.trim()}" still overflows`);
      });
      p.querySelectorAll('*').forEach((el) => {
        if (el.closest('svg.orn') || el.tagName === 'use') return;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return;
        if (r.bottom > pr.bottom + 1 || r.right > pr.right + 1 || r.top < pr.top - 1 || r.left < pr.left - 1) {
          problems.push(`page ${i + 1}: <${el.tagName.toLowerCase()} class="${el.getAttribute('class') || ''}"> spills outside the page`);
        }
      });
    });
    return problems;
  });
}

export async function pdfPages(browser, file) {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(path.resolve(file)).href, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  const buf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  await page.close();
  return countPdfPages(buf);
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  const [file, prefix, ...rest] = process.argv.slice(2);
  const opt = (k) => {
    const i = rest.indexOf(`--${k}`);
    return i >= 0 ? rest[i + 1] ?? true : undefined;
  };
  await withBrowser(async (browser) => {
    const page = await openCertificates(browser, file, { scale: Number(opt('scale') || 1.5) });
    const pages = (opt('pages') || '0').split(',').map(Number);
    for (const i of pages) console.log(await shootPage(page, i, `${prefix}-${i}.${opt('jpeg') ? 'jpg' : 'png'}`, { jpeg: !!opt('jpeg') }));
    const problems = await layoutProblems(page);
    console.log(problems.length ? problems.join('\n') : 'layout: no overflow');
    if (opt('pdf')) {
      const n = await pdfPages(browser, file);
      const want = await page.locator('section.page').count();
      console.log(`pdf pages: ${n} (certificates: ${want}) ${n === want ? 'OK' : 'MISMATCH'}`);
    }
  });
}
