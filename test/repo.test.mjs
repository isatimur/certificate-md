// Repository checks: plugin and skills.sh manifests, version agreement, the
// npm package contents, and every link and asset on the site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const pkg = json('package.json');
const SITE_URL = 'https://isatimur.github.io/certificate-md/';

// ---------- manifests ----------

test('.claude-plugin/plugin.json is valid', () => {
  const p = json('.claude-plugin/plugin.json');
  assert.equal(p.name, 'certificate-md');
  assert.match(p.version, /^\d+\.\d+\.\d+$/);
  assert.equal(p.version, pkg.version, 'plugin version matches package.json');
  assert.equal(typeof p.description, 'string');
  assert.ok(p.author && p.author.name, 'author.name');
  assert.equal(p.license, 'MIT');
  assert.equal(p.homepage, SITE_URL);
  assert.equal(p.repository, 'https://github.com/isatimur/certificate-md');
});

test('.claude-plugin/marketplace.json is valid and points at the plugin', () => {
  const m = json('.claude-plugin/marketplace.json');
  assert.equal(m.name, 'certificate-md');
  assert.ok(m.owner && m.owner.name, 'owner.name');
  assert.ok(Array.isArray(m.plugins) && m.plugins.length === 1);
  const [plugin] = m.plugins;
  assert.equal(plugin.name, 'certificate-md');
  assert.equal(plugin.source, './');
  assert.ok(fs.existsSync(path.join(root, plugin.source, '.claude-plugin', 'plugin.json')));
  assert.ok(fs.existsSync(path.join(root, plugin.source, 'skills', 'certificate-md', 'SKILL.md')));
});

test('skills.sh.json is valid and every listed skill has a SKILL.md', () => {
  const s = json('skills.sh.json');
  assert.ok(Array.isArray(s.groupings) && s.groupings.length > 0);
  for (const g of s.groupings) {
    assert.equal(typeof g.title, 'string');
    assert.ok(Array.isArray(g.skills) && g.skills.length > 0);
    for (const name of g.skills) assert.ok(fs.existsSync(path.join(root, 'skills', name, 'SKILL.md')), `skills/${name}/SKILL.md`);
  }
});

test('SKILL.md front matter: name matches the folder, version matches package.json', () => {
  const md = read('skills/certificate-md/SKILL.md');
  const fm = md.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(fm, 'front matter present');
  assert.match(fm[1], /^name: certificate-md$/m);
  assert.match(fm[1], /^description: .{50,1024}$/m);
  assert.match(fm[1], new RegExp(`^\\s+version: "${pkg.version.replace(/\./g, '\\.')}"$`, 'm'));
});

test('every file the skill links to exists', () => {
  const md = read('skills/certificate-md/SKILL.md');
  for (const [, href] of md.matchAll(/\]\(([^)#]+)\)/g)) {
    if (/^https?:/.test(href)) continue;
    assert.ok(fs.existsSync(path.join(root, 'skills/certificate-md', href)), href);
  }
});

// ---------- npm package ----------

test('npm pack ships only what users need', () => {
  const out = execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const files = JSON.parse(out)[0].files.map((f) => f.path);
  for (const must of ['cli/certificate-md.mjs', 'skills/certificate-md/SKILL.md', 'skills/certificate-md/scripts/certificate-md.mjs', 'schema/certificate.schema.json', 'README.md', 'CHANGELOG.md', 'LICENSE', 'package.json']) {
    assert.ok(files.includes(must), `ships ${must}`);
  }
  for (const f of files) assert.doesNotMatch(f, /^(test|site|scripts|\.github|\.claude-plugin)\//, `does not ship ${f}`);
  assert.equal(pkg.engines.node, '>=20');
  for (const k of ['repository', 'homepage', 'bugs', 'keywords', 'license']) assert.ok(pkg[k], k);
});

// ---------- site ----------

const sitePages = fs.readdirSync(path.join(root, 'site')).filter((f) => f.endsWith('.html'));

/** Every URL-like attribute value in an HTML page. */
function refs(html) {
  const out = [];
  for (const [, attr, value] of html.matchAll(/\s(href|src|srcset|poster|content)="([^"]*)"/g)) {
    if (attr === 'srcset') out.push(...value.split(',').map((s) => s.trim().split(/\s+/)[0]));
    else if (attr === 'content') {
      if (value.startsWith(SITE_URL)) out.push(value);
    } else out.push(value);
  }
  return out.filter(Boolean);
}

test('every local link and asset on the site exists', () => {
  assert.ok(sitePages.includes('index.html'));
  for (const page of sitePages) {
    const html = read(`site/${page}`);
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (let ref of refs(html)) {
      if (ref.startsWith(SITE_URL)) ref = ref.slice(SITE_URL.length) || 'index.html';
      if (/^(https?:|mailto:|data:)/.test(ref) || ref.startsWith('//')) continue;
      if (ref.startsWith('#')) {
        if (ref.length > 1) assert.ok(ids.has(ref.slice(1)), `${page}: anchor ${ref}`);
        continue;
      }
      const file = decodeURIComponent(ref.replace(/[?#].*$/, '').replace(/^\/certificate-md\//, ''));
      const target = path.join(root, 'site', file.endsWith('/') || file === '' ? `${file}index.html` : file);
      assert.ok(fs.existsSync(target), `${page}: ${ref} -> ${path.relative(root, target)}`);
    }
  }
});

test('every image on the site has alt text', () => {
  for (const page of sitePages) {
    for (const [tag] of read(`site/${page}`).matchAll(/<img\b[^>]*>/g)) assert.match(tag, /\salt="[^"]*"/, `${page}: ${tag.slice(0, 80)}`);
  }
});
