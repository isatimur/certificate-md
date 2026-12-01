// Shared building blocks for themes: page context, name, signatures, seal.

import { esc, fillHtml, fillText, dirAttr, textDir, safeUrl, fitPt, JOINED } from './text.mjs';
import { checkId } from './ids.mjs';

const STOP = new Set(['of', 'the', 'and', 'for', 'a', 'an', 'de', 'la', '&']);

export function formatDate(doc) {
  if (doc.date_label) return doc.date_label;
  const [y, m, d] = doc.date.split('-').map(Number);
  return new Intl.DateTimeFormat(doc.locale || 'en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
}

const num = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10));

function initials(text) {
  const words = String(text).split(/\s+/).filter((w) => w && !STOP.has(w.toLowerCase()));
  return words.slice(0, 3).map((w) => [...w][0].toUpperCase()).join('');
}

/** Resolve the seal setting into {text, center, year} or null. */
export function resolveSeal(doc, { byDefault = false } = {}) {
  if (doc.seal === false) return null;
  if (doc.seal === undefined && !byDefault) return null;
  const s = typeof doc.seal === 'object' ? doc.seal : {};
  return {
    text: (s.text || doc.issuer).toUpperCase(),
    center: s.center || initials(doc.issuer),
    year: doc.date.slice(0, 4),
  };
}

/**
 * Fill a template and, when its text starts right to left, wrap it in an RTL
 * span. The span gives Arabic or Hebrew text its own base direction, so words
 * and {{field}} values keep their order, while the theme keeps its alignment.
 */
function filled(template, fields) {
  const html = fillHtml(template, fields);
  const text = fillText(template, fields);
  if (textDir(text) === 'rtl') return `<span dir="rtl" class="shaped">${html}</span>`;
  return JOINED.test(text) ? `<span class="shaped">${html}</span>` : html;
}

/** Everything a theme needs for one page. All string values are safe HTML. */
export function buildContext(doc, rec, paper) {
  const name = String(rec.name).normalize('NFC').trim();
  const id = checkId(doc, rec);
  const dateText = formatDate(doc);
  const hours = rec.hours !== undefined && rec.hours !== '' ? Number(rec.hours) : doc.hours;
  const credits = rec.credits !== undefined && rec.credits !== '' ? Number(rec.credits) : doc.credits;
  const fields = {
    ...rec,
    name,
    title: doc.title,
    issuer: doc.issuer,
    event: doc.event,
    date: dateText,
    id,
    hours: hours ?? '',
    credits: credits ?? '',
  };
  const meta = [];
  if (hours) meta.push(`${num(hours)} ${hours === 1 ? 'hour' : 'hours'}`);
  if (credits) meta.push(`${num(credits)} ${doc.credits_label || (credits === 1 ? 'credit' : 'credits')}`);
  const verifyHost = doc.verify_url ? doc.verify_url.replace(/^https?:\/\//i, '').replace(/\/$/, '') : '';
  return {
    doc,
    paper,
    id,
    name: esc(name),
    nameText: name,
    nameDir: dirAttr(name),
    title: filled(doc.title, fields),
    titleText: fillText(doc.title, fields),
    titleDir: dirAttr(fillText(doc.title, fields)),
    issuer: esc(doc.issuer),
    issuerText: doc.issuer,
    issuerDir: dirAttr(doc.issuer),
    event: filled(doc.event, fields),
    eventText: fillText(doc.event, fields),
    intro: filled(doc.intro ?? 'This certifies that', fields),
    description: filled(doc.description ?? 'has completed', fields),
    date: esc(dateText),
    isoDate: esc(doc.date),
    meta: meta.map(esc),
    verify: esc(verifyHost),
    logo: esc(safeUrl(doc.logo)),
    signatures: (doc.signatures || []).map((s) => ({
      name: esc(s.name),
      nameDir: dirAttr(s.name),
      role: esc(s.role || ''),
      image: esc(safeUrl(s.image)),
    })),
  };
}

/** Name block that starts at an estimated size and shrinks in the browser if needed. */
export function nameBlock(c, { widthMm, basePt, minPt = 14, factor = 1, caps = false, cls = 'name', after = '' }) {
  const pt = fitPt(c.nameText, widthMm, basePt, { minPt, factor, caps });
  return `<div class="${cls} fit" dir="${c.nameDir}" style="font-size:${pt}pt" data-fit="${pt}">${c.name}${after}</div>`;
}

/** One signature: image or typed script name, a line, the printed name and role. */
export function signatureBlock(s) {
  const mark = s.image
    ? `<img class="sig-img" src="${s.image}" alt="Signature of ${s.name}">`
    : `<span class="sig-script" dir="${s.nameDir}">${s.name}</span>`;
  return `<div class="sig"><div class="sig-mark">${mark}</div><div class="sig-line"></div><div class="sig-name" dir="${s.nameDir}">${s.name}</div>${s.role ? `<div class="sig-role">${s.role}</div>` : ''}</div>`;
}

/** A date set like a signature, used opposite a single signature. */
export function dateBlock(c, label = 'Date') {
  return `<div class="sig sig-date"><div class="sig-mark"><span class="sig-datetext">${c.date}</span></div><div class="sig-line"></div><div class="sig-name">${label}</div></div>`;
}

/** Left and right footer slots: two signatures, or the date and one signature. */
export function footerSlots(c) {
  const sigs = c.signatures.map(signatureBlock);
  if (sigs.length === 2) return sigs;
  if (sigs.length === 1) return [dateBlock(c), sigs[0]];
  return [dateBlock(c), '<div></div>'];
}

export function checkLine(c, label = 'Check ID') {
  return `${label} <span class="cid">${c.id}</span>${c.verify ? ` · verify at ${c.verify}` : ''}`;
}
