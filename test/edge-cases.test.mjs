// Edge cases: big batches, duplicate names, emoji and combining marks, empty
// input, and right-to-left text in every field of every theme.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { csvToRecipients } from '../skills/certificate-md/scripts/lib/csv.mjs';
import { checkId } from '../skills/certificate-md/scripts/lib/ids.mjs';
import { validateCertificate } from '../skills/certificate-md/scripts/lib/validate.mjs';
import { renderCertificates, THEMES } from '../skills/certificate-md/scripts/lib/render.mjs';
import { renderVerifyPage } from '../skills/certificate-md/scripts/lib/verify.mjs';
import { fitPt, JOINED } from '../skills/certificate-md/scripts/lib/text.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = path.join(root, 'cli', 'certificate-md.mjs');
const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'cert-md-'));
const pageCount = (html) => (html.match(/<section class="page"/g) || []).length;
const base = () => ({
  title: 'Certificate of Completion',
  issuer: 'Test Guild',
  event: 'Unit Testing 101',
  date: '2026-03-01',
  signatures: [{ name: 'Ada Example', role: 'Teacher' }],
});

// ---------- 500 names ----------

test('500-row CSV: renders fast in every theme, one page per row, distinct IDs', () => {
  const lines = ['name,email,track'];
  for (let i = 0; i < 500; i++) lines.push(`Person ${i} Example,p${i}@example.org,Track ${i % 7}`);
  const recipients = csvToRecipients(lines.join('\n'));
  assert.equal(recipients.length, 500);
  const doc = { ...base(), description: 'has completed the {{track}} track' };
  assert.deepEqual(validateCertificate(doc, { recipients }).errors, []);
  for (const theme of Object.keys(THEMES)) {
    const t0 = performance.now();
    const { html, pages, ids } = renderCertificates(doc, { recipients, theme });
    const ms = performance.now() - t0;
    assert.equal(pages, 500, theme);
    assert.equal(pageCount(html), 500, theme);
    assert.equal(new Set(ids).size, 500, `${theme}: IDs are distinct`);
    assert.ok(ms < 3000, `${theme}: 500 pages took ${Math.round(ms)} ms`);
  }
});

test('500-row CSV through the CLI: under 5 seconds, page count matches', () => {
  const tmp = tmpDir();
  const lines = ['name,team'];
  for (let i = 0; i < 500; i++) lines.push(`"Name ${i}, Jr.",Team ${i % 9}`);
  fs.writeFileSync(path.join(tmp, 'names.csv'), lines.join('\r\n'));
  fs.writeFileSync(path.join(tmp, 'cert.json'), JSON.stringify(base()));
  const out = path.join(tmp, 'out.html');
  const t0 = performance.now();
  const r = spawnSync(process.execPath, [cli, 'render', path.join(tmp, 'cert.json'), '--csv', path.join(tmp, 'names.csv'), '--out', out], { encoding: 'utf8' });
  const ms = performance.now() - t0;
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /500 certificates/);
  assert.equal(pageCount(fs.readFileSync(out, 'utf8')), 500);
  assert.ok(ms < 5000, `CLI took ${Math.round(ms)} ms`);
});

// ---------- duplicate names ----------

test('duplicate names: same ID only when every field matches', () => {
  const doc = base();
  // Same name, nothing else: same ID, and validate warns.
  assert.equal(checkId(doc, { name: 'Ana' }), checkId(doc, { name: 'Ana' }));
  const same = validateCertificate({ ...doc, recipients: [{ name: 'Ana' }, { name: ' Ana ' }] });
  assert.ok(same.warnings.some((w) => /in every field, so both get the same check ID/.test(w)));

  // Same name, a different email or track: distinct IDs, no warning.
  const a = { name: 'Ana', email: 'ana1@x.org' };
  const b = { name: 'Ana', email: 'ana2@x.org' };
  assert.notEqual(checkId(doc, a), checkId(doc, b));
  assert.notEqual(checkId(doc, { name: 'Ana', track: 'SQL' }), checkId(doc, { name: 'Ana', track: 'BI' }));
  const diff = validateCertificate({ ...doc, recipients: [a, b] });
  assert.ok(!diff.warnings.some((w) => /same check ID/.test(w)));

  // Rendered pages carry the distinct IDs too.
  const { ids } = renderCertificates(doc, { recipients: [a, b] });
  assert.equal(new Set(ids).size, 2);
});

test('check ID rule: a bare name keeps its ID; empty columns, key order and spacing do not matter', () => {
  const doc = base();
  const plain = checkId(doc, 'Ana');
  assert.equal(checkId(doc, { name: 'Ana' }), plain);
  assert.equal(checkId(doc, { name: 'Ana', email: '', track: '  ' }), plain, 'empty fields are ignored');
  assert.equal(checkId(doc, { track: 'SQL', name: 'Ana', email: 'a@x.org' }), checkId(doc, { name: 'Ana', email: 'a@x.org', track: 'SQL' }));
  assert.equal(checkId(doc, { name: 'Ana', track: ' SQL ' }), checkId(doc, { name: 'Ana', track: 'SQL' }));
});

test('the verify page and the printed page agree on every ID', () => {
  const doc = base();
  const recipients = [{ name: 'Ana', email: 'a1@x.org' }, { name: 'Ana', email: 'a2@x.org' }, { name: 'Bo' }];
  const { ids } = renderCertificates(doc, { recipients });
  const verify = renderVerifyPage(doc, recipients);
  for (const id of ids) assert.ok(verify.includes(`data-id="${id}"`), id);
});

// ---------- emoji and combining marks ----------

test('a name with emoji, ZWJ sequences and combining marks', () => {
  const nfd = 'Zoë Ñúñez 👩🏽‍💻 🎓 Adébáyọ̀';
  const nfc = nfd.normalize('NFC');
  const doc = base();
  assert.equal(checkId(doc, nfd), checkId(doc, nfc), 'NFD and NFC give the same ID');
  const recipients = csvToRecipients(`name\n${nfd}\n`);
  assert.deepEqual(validateCertificate(doc, { recipients }).errors, []);
  const pt = fitPt(nfc, 200, 60);
  assert.ok(Number.isFinite(pt) && pt > 0 && pt <= 60);
  for (const theme of Object.keys(THEMES)) {
    const { html, pages } = renderCertificates(doc, { recipients, theme });
    assert.equal(pages, 1);
    assert.ok(html.includes(nfc), `${theme}: the name is printed in NFC form`);
    assert.ok(html.includes('👩🏽‍💻'), `${theme}: the ZWJ emoji stays whole`);
  }
});

// ---------- empty input ----------

test('empty CSV: clear error, exit 1', () => {
  const tmp = tmpDir();
  fs.writeFileSync(path.join(tmp, 'cert.json'), JSON.stringify(base()));
  for (const [content, want] of [
    ['', /the file is empty\. Add a header row with a "name" column/],
    ['\n\n', /the file is empty/],
    ['﻿', /the file is empty/],
    ['name\n', /No recipients\. Add a "recipients" list or pass --csv/],
  ]) {
    fs.writeFileSync(path.join(tmp, 'names.csv'), content);
    for (const cmd of ['validate', 'render']) {
      const r = spawnSync(process.execPath, [cli, cmd, path.join(tmp, 'cert.json'), '--csv', path.join(tmp, 'names.csv'), '--out', path.join(tmp, 'x.html')], { encoding: 'utf8' });
      assert.equal(r.status, 1, `${cmd} ${JSON.stringify(content)}`);
      assert.match(r.stderr, want);
      assert.doesNotMatch(r.stderr, /at .*\.mjs:\d+/, 'no stack trace');
    }
  }
  assert.ok(!fs.existsSync(path.join(tmp, 'x.html')), 'nothing is written on error');
});

test('CLI: a closed pipe (ids | head) exits cleanly', () => {
  const ex = path.join(root, 'examples', 'saltmarsh-sql.json');
  const csv = path.join(root, 'examples', 'saltmarsh-sql.csv');
  const r = spawnSync('sh', ['-c', `"${process.execPath}" "${cli}" ids "${ex}" --csv "${csv}" | head -1`], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /^[0-9A-F]{10}\t/);
  assert.doesNotMatch(r.stderr, /EPIPE/);
});

// ---------- right-to-left text in every field ----------

const RTL_DOC = {
  title: 'شهادة إتمام',
  issuer: 'مدرسة البيانات',
  event: 'ورشة تحليل البيانات',
  intro: 'نشهد بأن',
  description: 'أتمّ مسار {{track}} في فريق {{team}}',
  date: '2026-10-23',
  signatures: [{ name: 'ليلى حداد', role: 'مديرة التعليم' }],
  seal: true,
};
const RTL_PEOPLE = [
  { name: 'ليلى حداد', track: 'تحليل البيانات', team: 'الصقور' },
  { name: 'נועה לוי', track: 'ניתוח נתונים', team: 'הנשרים' },
];

test('JOINED matches scripts that must not be split into letters', () => {
  for (const s of ['شهادة', 'שלום', 'प्रमाणपत्र', 'ประกาศนียบัตร']) assert.ok(JOINED.test(s), s);
  for (const s of ['Certificate', 'Zoë Ñúñez', 'Сертификат', '证书', 'Ναι', '123 · 2026']) assert.ok(!JOINED.test(s), s);
});

test('RTL title, intro, description and event get dir="rtl" in every theme', () => {
  for (const theme of Object.keys(THEMES)) {
    const { html } = renderCertificates(RTL_DOC, { recipients: RTL_PEOPLE, theme });
    assert.ok(html.includes('<span dir="rtl" class="shaped">نشهد بأن</span>'), `${theme}: intro`);
    assert.ok(html.includes('<span dir="rtl" class="shaped">ورشة تحليل البيانات</span>'), `${theme}: event`);
    // The description keeps its words in order, with each CSV value isolated.
    assert.ok(html.includes('<span dir="rtl" class="shaped">أتمّ مسار <bdi>تحليل البيانات</bdi> في فريق <bdi>الصقور</bdi></span>'), `${theme}: description`);
    assert.ok(html.includes('<span dir="rtl" class="shaped">أتمّ مسار <bdi>ניתוח נתונים</bdi> في فريق <bdi>הנשרים</bdi></span>'), `${theme}: Hebrew values`);
    // Letter spacing would pull Arabic letters apart.
    assert.match(html, /\.page \[dir=rtl\],\.page \.shaped\{letter-spacing:0\}/, `${theme}: no letter spacing on RTL`);
  }
});

test('an English template with an Arabic CSV value stays left to right', () => {
  const doc = { ...base(), description: 'has completed the {{track}} track' };
  const { html } = renderCertificates(doc, { recipients: [{ name: 'Ana', track: 'تحليل البيانات' }], theme: 'terminal' });
  assert.ok(html.includes('has completed the <bdi>تحليل البيانات</bdi> track'));
  assert.ok(!html.includes('<span dir="rtl" class="shaped">has completed'));
});

test('kids theme colours an Arabic title by word, not by letter', () => {
  const { html } = renderCertificates(RTL_DOC, { recipients: RTL_PEOPLE, theme: 'kids' });
  const h1 = html.match(/<h1 class="k-title"[^>]*>(.*?)<\/h1>/s);
  assert.ok(h1, 'kids title present');
  assert.match(h1[0], /dir="rtl"/);
  const spans = [...h1[1].matchAll(/<span[^>]*>(.*?)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(spans, ['شهادة', 'إتمام']);
  // A Latin title still gets one colour per letter.
  const latin = renderCertificates(base(), { recipients: [{ name: 'Ana' }], theme: 'kids' }).html.match(/<h1 class="k-title"[^>]*>(.*?)<\/h1>/s)[1];
  assert.equal([...latin.matchAll(/<span/g)].length, 'CertificateofCompletion'.length);
});

test('seal ring text in Arabic is not stretched letter by letter', () => {
  for (const theme of ['kids', 'diploma']) {
    const { html } = renderCertificates(RTL_DOC, { recipients: RTL_PEOPLE, theme });
    const ring = html.match(/<textPath[^>]*>([^<]*مدرسة[^<]*)<\/textPath>/);
    assert.ok(ring, `${theme}: ring text present`);
    assert.doesNotMatch(ring[0], /lengthAdjust="spacing"/, `${theme}: no letter spacing on the ring`);
  }
  const latin = renderCertificates({ ...base(), seal: true }, { recipients: [{ name: 'Ana' }], theme: 'diploma' }).html;
  assert.match(latin, /lengthAdjust="spacing"/, 'Latin ring text still fills the ring');
});

test('terminal theme: Arabic and Hebrew fall back to proportional fonts, not monospace', () => {
  const { html } = renderCertificates(RTL_DOC, { recipients: RTL_PEOPLE, theme: 'terminal', webfonts: false });
  const stack = html.match(/\.theme-terminal \.page\{[^}]*font-family:([^;]+);/)[1];
  const at = (f) => stack.indexOf(f);
  for (const f of ['"cm-arabic"', '"cm-hebrew"']) {
    assert.ok(at(f) > 0 && at(f) < at('ui-monospace'), `${f} comes before ui-monospace`);
  }
  assert.match(html, /@font-face\{font-family:"cm-arabic";src:local\("Noto Sans Arabic"\)[^}]*unicode-range:U\+0600-06FF/);
  assert.match(html, /@font-face\{font-family:"cm-hebrew";[^}]*unicode-range:U\+0590-05FF/);
  assert.match(renderCertificates(RTL_DOC, { recipients: RTL_PEOPLE, theme: 'terminal' }).html, /Noto\+Sans\+Hebrew/);
});

test('verify page sets RTL events right to left', () => {
  const html = renderVerifyPage(RTL_DOC, RTL_PEOPLE);
  assert.ok(html.includes('<td dir="rtl">ورشة تحليل البيانات</td>'));
});
