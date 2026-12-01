// Render certificates to one self-contained HTML file: one printed page each.

import { esc, fillText } from './text.mjs';
import { buildContext } from './parts.mjs';
import { THEMES as THEME_IDS } from './validate.mjs';
import engraved from './themes/engraved.mjs';
import minimal from './themes/minimal.mjs';
import terminal from './themes/terminal.mjs';
import kids from './themes/kids.mjs';
import diploma from './themes/diploma.mjs';

export const THEMES = { engraved, minimal, terminal, kids, diploma };
if (THEME_IDS.join() !== Object.keys(THEMES).join()) throw new Error('Theme list out of sync');

export const PAPER = {
  a4: { id: 'a4', w: 297, h: 210, css: 'A4 landscape', label: 'A4' },
  letter: { id: 'letter', w: 279.4, h: 215.9, css: 'letter landscape', label: 'US Letter' },
};

const FIT_SCRIPT = `(function(){
function fit(){var els=document.querySelectorAll('.fit');for(var i=0;i<els.length;i++){var el=els[i];var s=parseFloat(el.getAttribute('data-fit'));el.style.fontSize=s+'pt';var g=0;while(el.scrollWidth>el.clientWidth+1&&g<60){s=s*0.97;el.style.fontSize=s.toFixed(2)+'pt';g++;}}}
function zoom(){var p=document.querySelector('.page');if(!p)return;var w=p.offsetWidth+32;var z=Math.min(1,window.innerWidth/w);document.documentElement.style.setProperty('--screen-zoom',z);}
fit();zoom();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){fit();document.documentElement.setAttribute('data-ready','1');});
window.addEventListener('beforeprint',fit);window.addEventListener('resize',zoom);
})();`;

// Local fallbacks for Arabic and Hebrew. Without them a monospace stack falls
// through to a mono system font, which sets Arabic as fixed-width letters.
// unicode-range keeps these faces to their own script, so Latin text still
// uses the theme's font.
const LOCAL_SCRIPT_FACES = `@font-face{font-family:"cm-arabic";src:local("Noto Sans Arabic"),local("NotoSansArabic-Regular"),local("Geeza Pro Regular"),local("GeezaPro"),local("Segoe UI"),local("SegoeUI"),local("Arial"),local("DejaVu Sans");unicode-range:U+0600-06FF,U+0750-077F,U+0870-08FF,U+FB50-FDFF,U+FE70-FEFF}
@font-face{font-family:"cm-hebrew";src:local("Noto Sans Hebrew"),local("NotoSansHebrew-Regular"),local("Arial Hebrew"),local("ArialHebrew"),local("Segoe UI"),local("SegoeUI"),local("Arial"),local("DejaVu Sans");unicode-range:U+0590-05FF,U+FB1D-FB4F}`;

function baseCss(paper) {
  return `${LOCAL_SCRIPT_FACES}
@page{size:${paper.css};margin:0}
:root{--pw:${paper.w}mm;--ph:${paper.h}mm;--screen-zoom:1}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#d8d5ce;font-synthesis:none;text-rendering:optimizeLegibility}
.sheets{display:flex;flex-direction:column;align-items:center;gap:12mm;padding:12mm 0;zoom:var(--screen-zoom)}
.sheet{break-after:page;page-break-after:always;break-inside:avoid}
.sheet:last-child{break-after:auto;page-break-after:auto}
.page{width:var(--pw);height:var(--ph);position:relative;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.12),0 12px 32px rgba(0,0,0,.16)}
.orn{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fit{white-space:nowrap;overflow:hidden;max-width:100%}
.sig-img{max-height:15mm;max-width:58mm;object-fit:contain;display:block;margin:0 auto}
bdi{unicode-bidi:isolate}
.page{text-align:left}
.page [dir=rtl],.page .shaped{letter-spacing:0}
@media print{body{background:none}.sheets{display:block;padding:0;gap:0;zoom:1}.page{box-shadow:none;margin:0}}`;
}

/** Google Fonts link for the theme. Each family has local fallbacks in the CSS. */
function fontLinks(theme) {
  const q = theme.fonts.map((f) => `family=${f}`).join('&');
  return `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?${q}&display=swap">`;
}

export function pickTheme(id) {
  const theme = THEMES[id || 'engraved'];
  if (!theme) throw new Error(`Unknown theme "${id}". Use one of: ${Object.keys(THEMES).join(', ')}`);
  return theme;
}

export function pickPaper(id) {
  const paper = PAPER[id || 'a4'];
  if (!paper) throw new Error(`Unknown paper "${id}". Use a4 or letter.`);
  return paper;
}

/**
 * Build one HTML document from a list of {theme, recipient} pages.
 * Each page sits in a .sheet wrapper that carries its theme class, so pages in
 * different themes can share one file (used by `preview`).
 */
function documentHtml(doc, paper, items, { webfonts = true, title } = {}) {
  const themes = [...new Set(items.map((it) => it.theme))];
  const contexts = [];
  const sheets = items.map(({ theme, recipient }) => {
    const c = buildContext(doc, recipient, paper);
    contexts.push(c);
    return `<div class="sheet theme-${theme.id}"><section class="page" data-check-id="${c.id}" data-theme="${theme.id}" aria-label="Certificate for ${c.name}">${theme.page(c)}</section></div>`;
  });
  const fonts = webfonts ? fontLinks({ fonts: [...new Set(themes.flatMap((t) => t.fonts))] }) : '';
  const html = `<!doctype html>
<html lang="${esc((doc.locale || 'en').split('-')[0])}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="certificate-md">
<title>${esc(title || `${fillText(doc.title, {})} · ${fillText(doc.event, {})}`)}</title>
${fonts}
<style>
${baseCss(paper)}
${themes.map((t) => t.css(paper)).join('\n')}
</style>
</head>
<body class="paper-${paper.id}">
${themes.map((t) => (t.defs ? t.defs(doc, paper) : '')).join('\n')}
<main class="sheets">
${sheets.join('\n')}
</main>
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
  return { html, pages: sheets.length, ids: contexts.map((c) => c.id) };
}

/**
 * Render every recipient into one HTML document, one printed page each.
 * @returns {{html: string, pages: number, ids: string[]}}
 */
export function renderCertificates(doc, { recipients, theme: themeId, paper: paperId, webfonts = true } = {}) {
  const theme = pickTheme(themeId || doc.theme);
  const paper = pickPaper(paperId || doc.paper);
  const list = recipients ?? doc.recipients ?? [];
  return documentHtml(doc, paper, list.map((recipient) => ({ theme, recipient })), { webfonts });
}

/**
 * Render the first recipient in several themes, one page per theme, so a
 * person can pick a look before rendering the whole batch.
 */
export function renderPreview(doc, { recipients, themes, paper: paperId, webfonts = true } = {}) {
  const paper = pickPaper(paperId || doc.paper);
  const list = recipients ?? doc.recipients ?? [];
  if (list.length === 0) throw new Error('No recipients to preview.');
  const picked = (themes && themes.length ? themes : Object.keys(THEMES).slice(0, 3)).map(pickTheme);
  return documentHtml(doc, paper, picked.map((theme) => ({ theme, recipient: list[0] })), {
    webfonts,
    title: `Theme preview · ${fillText(doc.event, {})}`,
  });
}
