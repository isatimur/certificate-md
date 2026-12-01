import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

import { parseCsv, csvToRecipients } from '../skills/certificate-md/scripts/lib/csv.mjs';
import { checkId } from '../skills/certificate-md/scripts/lib/ids.mjs';
import { validateCertificate, THEMES as THEME_IDS } from '../skills/certificate-md/scripts/lib/validate.mjs';
import { renderCertificates, renderPreview, THEMES } from '../skills/certificate-md/scripts/lib/render.mjs';
import { renderVerifyPage } from '../skills/certificate-md/scripts/lib/verify.mjs';
import { esc, fillHtml, textDir, safeUrl, fitPt } from '../skills/certificate-md/scripts/lib/text.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = path.join(root, 'bin', 'certificate-md.mjs');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json'));
const loadExample = (f) => ({
  doc: JSON.parse(fs.readFileSync(path.join(root, 'examples', f), 'utf8')),
  recipients: csvToRecipients(fs.readFileSync(path.join(root, 'examples', f.replace(/\.json$/, '.csv')), 'utf8')),
});
const base = () => ({
  title: 'Certificate of Completion',
  issuer: 'Test Guild',
  event: 'Unit Testing 101',
  date: '2026-03-01',
  signatures: [{ name: 'Ada Example', role: 'Teacher' }],
});
const pageCount = (html) => (html.match(/<section class="page"/g) || []).length;

// ---------- examples ----------

test('there are five examples, each with a CSV of 6 to 12 names', () => {
  assert.equal(examples.length, 5);
  for (const f of examples) {
    const { recipients } = loadExample(f);
    assert.ok(recipients.length >= 6 && recipients.length <= 12, `${f}: ${recipients.length} names`);
  }
});

test('every example validates with its CSV', () => {
  for (const f of examples) {
    const { doc, recipients } = loadExample(f);
    const r = validateCertificate(doc, { recipients });
    assert.deepEqual(r.errors, [], `${f}: ${r.errors.join('; ')}`);
  }
});

test('examples include non-Latin and right-to-left names', () => {
  const all = examples.flatMap((f) => loadExample(f).recipients.map((r) => r.name));
  assert.ok(all.some((n) => /\p{Script=Arabic}/u.test(n)), 'an Arabic name');
  assert.ok(all.some((n) => /\p{Script=Hebrew}/u.test(n)), 'a Hebrew name');
  assert.ok(all.some((n) => /\p{Script=Han}/u.test(n)), 'a Chinese or Japanese name');
  assert.ok(all.includes('Zoë Ñúñez'));
  assert.ok(all.some((n) => n.length === 60), 'a 60-character name');
});

test('the skill copy of the schema matches schema/', () => {
  const a = fs.readFileSync(path.join(root, 'schema/certificate.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/certificate-md/references/certificate.schema.json'), 'utf8');
  assert.equal(a, b);
  const schema = JSON.parse(a);
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
});

// ---------- CSV ----------

test('CSV: quoted commas and escaped quotes', () => {
  const rows = parseCsv('name,note\n"Peña, Ana","She said ""hi"""\n');
  assert.deepEqual(rows, [['name', 'note'], ['Peña, Ana', 'She said "hi"']]);
});

test('CSV: CRLF line endings', () => {
  assert.deepEqual(parseCsv('name,email\r\nAna,a@x.org\r\nBo,b@x.org\r\n'), [['name', 'email'], ['Ana', 'a@x.org'], ['Bo', 'b@x.org']]);
});

test('CSV: UTF-8 BOM is removed from the first header', () => {
  const recs = csvToRecipients('﻿name,email\nZoë Ñúñez,z@x.org\n');
  assert.deepEqual(recs, [{ name: 'Zoë Ñúñez', email: 'z@x.org' }]);
});

test('CSV: empty trailing lines are ignored', () => {
  assert.equal(csvToRecipients('name\nAna\nBo\n\n\n').length, 2);
  assert.equal(csvToRecipients('name\r\nAna\r\n\r\n').length, 1);
  const bom = String.fromCharCode(0xfeff);
  assert.deepEqual(csvToRecipients(`${bom}name,team\r\nAna,Owls\r\n\r\n`), [{ name: 'Ana', team: 'Owls' }]);
});

test('CSV: newline inside quotes stays in the field', () => {
  assert.deepEqual(parseCsv('a,b\n"line 1\nline 2",x'), [['a', 'b'], ['line 1\nline 2', 'x']]);
});

test('CSV: empty fields and a last line without newline', () => {
  assert.deepEqual(parseCsv('name,team,role\nAna,,lead'), [['name', 'team', 'role'], ['Ana', '', 'lead']]);
});

test('CSV: UTF-8 names in many scripts survive', () => {
  const names = ['李明', 'ليلى حداد', 'נועה לוי', 'Анастасия Волкова', 'Oluwaseun Adébáyọ̀'];
  const recs = csvToRecipients(`name\n${names.join('\n')}\n`);
  assert.deepEqual(recs.map((r) => r.name), names);
});

test('CSV: header names are normalised and "name" is required', () => {
  assert.deepEqual(csvToRecipients('Name, First Track \nAna,SQL'), [{ name: 'Ana', first_track: 'SQL' }]);
  assert.throws(() => csvToRecipients('email\na@x.org'), /"name" column/);
});

test('CSV: unterminated quote and extra cells raise clear errors', () => {
  assert.throws(() => parseCsv('name\n"Ana'), /no closing quote/);
  assert.throws(() => csvToRecipients('name\nPeña, Ana'), /more cells than the header/);
});

// ---------- check IDs ----------

test('check IDs are deterministic, 10 hex characters', () => {
  const doc = base();
  const a = checkId(doc, 'Zoë Ñúñez');
  assert.match(a, /^[0-9A-F]{10}$/);
  assert.equal(checkId(doc, 'Zoë Ñúñez'), a);
  assert.equal(checkId(doc, '  Zoë Ñúñez '), a, 'surrounding spaces do not change the ID');
  assert.equal(checkId(doc, 'Zoë Ñúñez'), a, 'decomposed (NFD) input gives the same ID');
  assert.equal(checkId(doc,'Zoë Ñúñez'.normalize('NFD')), a, 'NFD input gives the same ID');
});

test('check IDs differ by name, event, issuer and date', () => {
  const doc = base();
  const id = checkId(doc, 'Ana');
  assert.notEqual(checkId(doc, 'Bo'), id);
  assert.notEqual(checkId({ ...doc, event: 'Other' }, 'Ana'), id);
  assert.notEqual(checkId({ ...doc, issuer: 'Other' }, 'Ana'), id);
  assert.notEqual(checkId({ ...doc, date: '2026-03-02' }, 'Ana'), id);
});

test('check IDs are distinct across every example', () => {
  for (const f of examples) {
    const { doc, recipients } = loadExample(f);
    const ids = recipients.map((r) => checkId(doc, r.name));
    assert.equal(new Set(ids).size, ids.length, f);
  }
});

test('a duplicate name gives a warning', () => {
  const r = validateCertificate({ ...base(), recipients: [{ name: 'Ana' }, { name: 'Ana' }] });
  assert.equal(r.errors.length, 0);
  assert.ok(r.warnings.some((w) => /same check ID/.test(w)));
});

// ---------- escaping and placeholders ----------

test('placeholders are filled and escaped', () => {
  const html = fillHtml('for {{project}} & more', { project: '<img src=x onerror=alert(1)>' });
  assert.equal(html, 'for <bdi>&lt;img src=x onerror=alert(1)&gt;</bdi> &amp; more');
});

test('rendered HTML escapes names, fields and certificate text (XSS)', () => {
  const doc = { ...base(), description: 'for {{project}}', title: 'Cert <b>bold</b>' };
  const evil = '<script>alert(1)</script>';
  const { html } = renderCertificates(doc, { recipients: [{ name: `"><img src=x onerror=alert(1)>`, project: evil }], theme: 'minimal' });
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(!html.includes('<img src=x'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('Cert &lt;b&gt;bold&lt;/b&gt;'));
  // The only <script> is the fit helper.
  assert.equal((html.match(/<script>/g) || []).length, 1);
});

test('unsafe image URLs are rejected', () => {
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(safeUrl('data:text/html,<b>x</b>'), '');
  assert.equal(safeUrl('https://example.org/s.png'), 'https://example.org/s.png');
  assert.equal(safeUrl('data:image/png;base64,AAAA'), 'data:image/png;base64,AAAA');
  assert.equal(safeUrl('img/sig.png'), 'img/sig.png');
  const r = validateCertificate({ ...base(), logo: 'javascript:alert(1)', recipients: [{ name: 'A' }] });
  assert.ok(r.errors.some((e) => /logo/.test(e)));
});

test('a placeholder with no value is a validation error', () => {
  const r = validateCertificate({ ...base(), description: 'for {{project}}', recipients: [{ name: 'Ana', project: 'X' }, { name: 'Bo' }] });
  assert.equal(r.errors.length, 1);
  assert.match(r.errors[0], /recipient 2 \(Bo\): \{\{project\}\} has no value/);
});

test('esc covers all five HTML characters', () => {
  assert.equal(esc(`<>&"'`), '&lt;&gt;&amp;&quot;&#39;');
});

// ---------- direction ----------

test('text direction detection', () => {
  assert.equal(textDir('ليلى حداد'), 'rtl');
  assert.equal(textDir('נועה לוי'), 'rtl');
  assert.equal(textDir('李明'), 'ltr');
  assert.equal(textDir('Zoë'), 'ltr');
  assert.equal(textDir('123'), 'auto');
});

test('an RTL name renders with dir="rtl"; others with dir="auto"', () => {
  for (const theme of Object.keys(THEMES)) {
    const { html } = renderCertificates(base(), { recipients: [{ name: 'ليلى حداد' }, { name: 'Ana' }], theme });
    assert.match(html, /class="[^"]*fit" dir="rtl"[^>]*>ليلى حداد/, theme);
    assert.match(html, /class="[^"]*fit" dir="auto"[^>]*>Ana/, theme);
  }
});

// ---------- rendering ----------

test('every theme renders; page count equals recipient count', () => {
  for (const f of examples) {
    const { doc, recipients } = loadExample(f);
    for (const theme of Object.keys(THEMES)) {
      for (const paper of ['a4', 'letter']) {
        const { html, pages, ids } = renderCertificates(doc, { recipients, theme, paper });
        assert.equal(pages, recipients.length);
        assert.equal(pageCount(html), recipients.length, `${f} ${theme} ${paper}`);
        assert.equal(ids.length, recipients.length);
        for (const id of ids) assert.ok(html.includes(id), `${id} printed`);
        assert.ok(html.includes(`@page{size:${paper === 'a4' ? 'A4' : 'letter'} landscape;margin:0}`));
      }
    }
  }
});

test('each page carries its check ID and the theme class', () => {
  const { html, ids } = renderCertificates(base(), { recipients: [{ name: 'Ana' }, { name: 'Bo' }], theme: 'kids' });
  assert.equal(ids.length, 2);
  for (const id of ids) assert.ok(html.includes(`data-check-id="${id}"`));
  assert.equal((html.match(/class="sheet theme-kids"/g) || []).length, 2);
});

test('a 60-character name gets a smaller starting size than a short one', () => {
  const long = 'Bartholomew Maximilian Fitzgerald-Montgomery dela Cruz-Vance';
  assert.equal(long.length, 60);
  for (const theme of Object.keys(THEMES)) {
    const { html } = renderCertificates(base(), { recipients: [{ name: 'Ana Li' }, { name: long }], theme });
    const sizes = [...html.matchAll(/class="(?!d-issuer)[^"]*fit" dir="auto" style="font-size:([\d.]+)pt"/g)].map((m) => Number(m[1]));
    assert.equal(sizes.length, 2, theme);
    assert.ok(sizes[1] < sizes[0], `${theme}: ${sizes}`);
    assert.ok(sizes[1] >= 12, `${theme}: long name stays readable`);
  }
  assert.ok(fitPt(long, 200, 60) < fitPt('Ana', 200, 60));
});

test('names stay on one line (nowrap) and the fit script is present', () => {
  const { html } = renderCertificates(base(), { recipients: [{ name: 'Ana' }], theme: 'engraved' });
  assert.match(html, /\.fit\{white-space:nowrap/);
  assert.match(html, /function fit\(\)/);
});

test('preview renders one page per theme for the first recipient', () => {
  const { html, pages } = renderPreview({ ...base(), recipients: [{ name: 'Ana' }, { name: 'Bo' }] }, { themes: ['engraved', 'kids', 'terminal'] });
  assert.equal(pages, 3);
  assert.ok(html.includes('theme-engraved') && html.includes('theme-kids') && html.includes('theme-terminal'));
  assert.ok(!html.includes('>Bo<'));
});

test('one signature puts the date opposite it', () => {
  const { html } = renderCertificates(base(), { recipients: [{ name: 'Ana' }], theme: 'diploma' });
  assert.ok(html.includes('sig-date'));
});

test('signature images are used when given; typed script otherwise', () => {
  const doc = { ...base(), signatures: [{ name: 'Ada', role: 'Lead', image: 'data:image/png;base64,AAAA' }, { name: 'Bea' }] };
  const { html } = renderCertificates(doc, { recipients: [{ name: 'Ana' }], theme: 'engraved' });
  assert.ok(html.includes('<img class="sig-img" src="data:image/png;base64,AAAA"'));
  assert.ok(html.includes('<span class="sig-script" dir="ltr">Bea</span>') || html.includes('<span class="sig-script" dir="auto">Bea</span>'));
});

test('--no-webfonts drops the font link', () => {
  const a = renderCertificates(base(), { recipients: [{ name: 'Ana' }] }).html;
  const b = renderCertificates(base(), { recipients: [{ name: 'Ana' }], webfonts: false }).html;
  assert.ok(a.includes('fonts.googleapis.com'));
  assert.ok(!b.includes('fonts.googleapis.com'));
});

// ---------- validation ----------

test('validation catches missing fields, typos and bad values', () => {
  const r = validateCertificate({ title: '', issuer: 'X', event: 'Y', date: '2026-02-30', theme: 'gold', paper: 'a3', signatures: [{}, {}, {}], titel: 'x' });
  const all = r.errors.join('\n');
  assert.match(all, /"title" is required/);
  assert.match(all, /real date/);
  assert.match(all, /"theme" must be one of/);
  assert.match(all, /"paper" must be/);
  assert.match(all, /1 or 2 signatures/);
  assert.match(all, /Unknown field "titel"/);
  assert.match(all, /No recipients/);
});

// ---------- verify page ----------

test('verify page lists every ID and escapes names, with no emails', () => {
  const { doc, recipients } = loadExample('saltmarsh-sql.json');
  const html = renderVerifyPage(doc, recipients);
  for (const r of recipients) assert.ok(html.includes(checkId(doc, r.name)));
  assert.ok(!html.includes('@example.org'), 'emails stay private');
  const evil = renderVerifyPage(base(), [{ name: '<script>x</script>' }]);
  assert.ok(evil.includes('&lt;script&gt;x&lt;/script&gt;'));
  assert.match(html, /<td dir="rtl">ليلى حداد<\/td>/);
});

// ---------- CLI ----------

test('CLI: validate, render, ids, verify-page, preview, themes', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cert-md-'));
  const ex = path.join(root, 'examples', 'little-comets.json');
  const csv = path.join(root, 'examples', 'little-comets.csv');
  const run = (...args) => execFileSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  assert.match(run('validate', ex, '--csv', csv), /ok: .* 8 recipients/);
  const out = path.join(tmp, 'out.html');
  assert.match(run('render', ex, '--csv', csv, '--theme', 'kids', '--paper', 'letter', '--out', out), /8 certificates/);
  assert.equal(pageCount(fs.readFileSync(out, 'utf8')), 8);
  const ids = run('ids', ex, '--csv', csv).trim().split('\n');
  assert.equal(ids.length, 8);
  assert.match(ids[0], /^[0-9A-F]{10}\t/);
  assert.match(run('verify-page', ex, '--csv', csv, '--out', path.join(tmp, 'verify.html')), /8 check IDs/);
  assert.match(run('preview', ex, '--csv', csv, '--themes', 'kids,engraved,minimal', '--out', path.join(tmp, 'p.html')), /3 theme previews/);
  assert.match(run('themes'), /engraved/);
});

test('CLI: invalid input exits 1 with a clear message', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cert-md-'));
  const bad = path.join(tmp, 'bad.json');
  fs.writeFileSync(bad, JSON.stringify({ ...base(), description: 'for {{project}}', recipients: [{ name: 'Ana' }] }));
  const r = spawnSync(process.execPath, [cli, 'validate', bad], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /\{\{project\}\} has no value/);
  const u = spawnSync(process.execPath, [cli, 'nope'], { encoding: 'utf8' });
  assert.equal(u.status, 2);
});

test('package.json declares zero runtime dependencies', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(Object.keys(pkg.dependencies || {}).length, 0);
  assert.equal(pkg.bin['certificate-md'], 'bin/certificate-md.mjs');
});
