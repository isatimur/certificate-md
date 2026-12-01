// Text helpers: HTML escaping, {{field}} placeholders, text direction, safe URLs.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for HTML text and attribute positions. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

export const PLACEHOLDER = /\{\{\s*([A-Za-z0-9_.-]+)\s*\}\}/g;

/** List the field names used as {{field}} in a template string. */
export function placeholders(template) {
  if (typeof template !== 'string') return [];
  return [...template.matchAll(PLACEHOLDER)].map((m) => m[1]);
}

/**
 * Fill {{field}} placeholders and return safe HTML.
 * Literal text and values are both escaped. Each value sits in <bdi>, so a
 * right-to-left value inside a left-to-right sentence keeps its own order.
 */
export function fillHtml(template, fields) {
  if (typeof template !== 'string' || template === '') return '';
  let out = '';
  let last = 0;
  for (const m of template.matchAll(PLACEHOLDER)) {
    out += esc(template.slice(last, m.index));
    const value = fields[m[1]];
    out += value == null || value === '' ? '' : `<bdi>${esc(value)}</bdi>`;
    last = m.index + m[0].length;
  }
  return out + esc(template.slice(last));
}

/** Fill {{field}} placeholders and return plain text (for titles and JSON). */
export function fillText(template, fields) {
  if (typeof template !== 'string') return '';
  return template.replace(PLACEHOLDER, (_, key) => String(fields[key] ?? ''));
}

const RTL_CHAR = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;
const LETTER = /\p{L}/u;

/** Direction of the first strong letter: 'rtl', 'ltr', or 'auto' when none. */
export function textDir(text) {
  for (const ch of String(text ?? '')) {
    if (RTL_CHAR.test(ch)) return 'rtl';
    if (LETTER.test(ch)) return 'ltr';
  }
  return 'auto';
}

/**
 * Letters from scripts that the browser must shape as whole words: Arabic
 * joins letters, Hebrew and Arabic run right to left, Indic and Thai scripts
 * build clusters. Splitting such text into letters, or adding space between
 * letters, breaks it. Latin, Greek, Cyrillic and CJK are safe to split.
 */
export const JOINED = /[^\P{L}\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Armenian}\p{Script=Georgian}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Bopomofo}]/u;

/** dir attribute value for a name: explicit rtl, otherwise auto. */
export function dirAttr(text) {
  return textDir(text) === 'rtl' ? 'rtl' : 'auto';
}

const IMAGE_DATA = /^data:image\/(png|jpe?g|gif|webp|svg\+xml)[;,]/i;

/** Return the URL when it is http(s), a data:image URI, or a relative path. Else ''. */
export function safeUrl(url) {
  if (typeof url !== 'string') return '';
  const u = url.trim();
  if (u === '') return '';
  if (/^https?:\/\//i.test(u) || IMAGE_DATA.test(u)) return u;
  // A relative path has no scheme before the first slash.
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u) && !u.startsWith('//')) return u;
  return '';
}

/**
 * Estimate the width of a line in em units. Used to pick a starting font size
 * for names; the inline fit script then corrects it in the browser.
 */
export function estimateEm(text, { caps = false } = {}) {
  let em = 0;
  for (const ch of String(text ?? '')) {
    if (/\s/.test(ch)) em += 0.27;
    else if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(ch)) em += 1.0;
    else if (/\p{M}/u.test(ch)) em += 0;
    else if (caps || /\p{Lu}/u.test(ch)) em += 0.7;
    else if (/[il.,'’|!]/.test(ch)) em += 0.28;
    else if (/[mwMW]/.test(ch)) em += 0.8;
    else em += 0.52;
  }
  return Math.max(em, 1);
}

const PT_PER_MM = 72 / 25.4;

/** Font size in pt so `text` fits `widthMm`, never above `basePt` or below `minPt`. */
export function fitPt(text, widthMm, basePt, { minPt = 12, factor = 1, caps = false } = {}) {
  const em = estimateEm(text, { caps }) * factor;
  const pt = (widthMm * PT_PER_MM) / em;
  return Math.round(Math.max(minPt, Math.min(basePt, pt)) * 10) / 10;
}
