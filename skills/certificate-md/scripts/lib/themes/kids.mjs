// Kids' award: scalloped border, confetti, rosette badge, rounded type, bright colours.

import { nameBlock, footerSlots, resolveSeal } from '../parts.mjs';
import { prng, star, ringText, roundedRect, fmt } from '../ornaments.mjs';
import { esc, JOINED } from '../text.mjs';

const INK = '#2b2350';
const COLORS = ['#ff5b3a', '#ffc22e', '#2c9cf0', '#34b864', '#8b5cf6'];
const CARD = 15;

function frame(w, h) {
  // Scallops: circles along a rounded rectangle.
  const shape = roundedRect(9, 9, w - 18, h - 18, 6);
  const count = Math.round(shape.length / 8.6);
  let scallops = '';
  for (let i = 0; i < count; i++) {
    const [x, y] = shape.at((shape.length * i) / count);
    scallops += `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="5" fill="${COLORS[i % 4]}"/>`;
  }
  // Confetti inside the card, kept away from the text column.
  const rnd = prng(11);
  const safe = { x0: 40, x1: w - 40, y0: 26, y1: h - 22 };
  let confetti = '';
  let placed = 0;
  for (let tries = 0; placed < 46 && tries < 2000; tries++) {
    const x = CARD + 4 + rnd() * (w - 2 * CARD - 8);
    const y = CARD + 4 + rnd() * (h - 2 * CARD - 8);
    if (x > safe.x0 && x < safe.x1 && y > safe.y0 && y < safe.y1) continue;
    if (x > 62 && x < w - 62) continue; // keep the title column clear
    if (y > h - 50 && x > 24 && x < w - 24) continue; // keep the signatures clear
    if (x > w - 95 && y < 28) continue; // room for the check ID
    if (y > h - 40 && x > w / 2 - 25 && x < w / 2 + 25) continue; // room for the badge
    const col = COLORS[placed % COLORS.length];
    const kind = placed % 4;
    const rot = Math.round(rnd() * 180);
    if (kind === 0) confetti += `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(0.8 + rnd() * 0.8)}" fill="${col}"/>`;
    else if (kind === 1) confetti += `<rect x="${fmt(x - 1.6)}" y="${fmt(y - 0.6)}" width="3.2" height="1.2" rx=".5" fill="${col}" transform="rotate(${rot} ${fmt(x)} ${fmt(y)})"/>`;
    else if (kind === 2) confetti += `<path d="${star(x, y, 2.3, 1, 5)}" fill="${col}" transform="rotate(${rot % 72} ${fmt(x)} ${fmt(y)})"/>`;
    else confetti += `<path d="M${fmt(x - 2.4)} ${fmt(y)}q1.2 -1.6 2.4 0t2.4 0" fill="none" stroke="${col}" stroke-width=".7" stroke-linecap="round" transform="rotate(${rot} ${fmt(x)} ${fmt(y)})"/>`;
    placed++;
  }
  return `<symbol id="kids-frame" viewBox="0 0 ${w} ${h}">
${scallops}
<rect x="${CARD}" y="${CARD}" width="${w - 2 * CARD}" height="${h - 2 * CARD}" rx="8" fill="#fffdf6"/>
<rect x="${CARD + 3}" y="${CARD + 3}" width="${w - 2 * CARD - 6}" height="${h - 2 * CARD - 6}" rx="6" fill="none" stroke="${INK}" stroke-width=".5" stroke-dasharray="2.2 1.8" stroke-linecap="round" opacity=".55"/>
${confetti}
</symbol>`;
}

function badge(doc) {
  const seal = resolveSeal(doc, { byDefault: true });
  if (!seal) return '';
  const c = 25;
  let petals = '';
  for (let i = 0; i < 16; i++) {
    const a = (2 * Math.PI * i) / 16;
    petals += `<circle cx="${fmt(c + 14.2 * Math.cos(a))}" cy="${fmt(c + 14.2 * Math.sin(a))}" r="4.4" fill="#ffc22e"/>`;
  }
  const ring = seal.text.length > 26 ? seal.year : `${seal.text} · ${seal.year}`;
  return `<symbol id="kids-badge" viewBox="0 0 50 62">
<path d="M17 36l-6 24 6-4 4 6 6-22z" fill="#2c9cf0"/><path d="M33 36l6 24-6-4-4 6-6-22z" fill="#ff5b3a"/>
${petals}
<circle cx="${c}" cy="${c}" r="14.5" fill="#ffc22e"/>
<circle cx="${c}" cy="${c}" r="13" fill="#ff5b3a"/>
<circle cx="${c}" cy="${c}" r="8.6" fill="#fffdf6"/>
${ringText('kids-ring', c, c, 10.4, ring, { size: 2.6, cls: 'kids-ring' })}
<path d="${star(c, c + 0.4, 6.6, 2.9, 5)}" fill="#ffc22e" stroke="${INK}" stroke-width=".5" stroke-linejoin="round"/>
</symbol>`;
}

const graphemes = (s) => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map((g) => g.segment);

export default {
  id: 'kids',
  label: "Kids' award",
  fonts: ['Fredoka:wght@400;500;600;700', 'Caveat:wght@600', 'Baloo+Bhaijaan+2:wght@500;700', 'Noto+Sans+SC:wght@500;700'],
  defs(doc, paper) {
    return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${frame(paper.w, paper.h)}${badge(doc)}</svg>`;
  },
  css: () => `
.theme-kids .page{background:#fff1cf;color:${INK};font-family:"Fredoka","Baloo Bhaijaan 2","Noto Sans SC","Avenir Next Rounded","Arial Rounded MT Bold",system-ui,sans-serif}
.k{position:absolute;inset:24mm 30mm 22mm 30mm;display:flex;flex-direction:column;align-items:center;text-align:center}
.k-issuer{display:flex;align-items:center;gap:2.5mm;font-size:10.5pt;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#1f7fcc}
.k-issuer img{height:10mm;max-width:40mm;object-fit:contain}
.k-title{font-size:38pt;font-weight:700;line-height:1;margin-top:3mm;letter-spacing:.01em}
.k-title span{display:inline-block}
.k-title span:nth-child(odd){transform:rotate(-3deg)}
.k-title span:nth-child(even){transform:rotate(3deg) translateY(-.4mm)}
.k-mid{flex:1;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-bottom:3mm}
.k-intro{font-size:16pt;font-weight:500}
.k-name{width:100%;font-weight:700;line-height:1.2;margin-top:.5mm;padding:0 2mm}
.k-squiggle{width:120mm;height:4mm;margin-top:1mm}
.k-desc{font-size:15pt;margin-top:3mm;max-width:200mm;line-height:1.3}
.k-event{font-size:21pt;font-weight:700;color:#1f7fcc;margin-top:1mm;line-height:1.15;max-width:220mm}
.k-meta{font-size:11.5pt;font-weight:500;margin-top:2mm;color:#6a6386}
.k-meta span+span::before{content:"★";color:#ffc22e;padding:0 2mm}
.k-foot{width:100%;display:grid;grid-template-columns:1fr 36mm 1fr;align-items:end;gap:6mm}
.k-badge{width:34mm;height:42mm;justify-self:center;margin-bottom:-3mm}
.kids-ring{font-family:"Fredoka",sans-serif;font-weight:600;fill:#fffdf6;letter-spacing:.05em}
.theme-kids .sig{text-align:center;width:62mm}
.theme-kids .sig:first-child{justify-self:start}.theme-kids .sig:last-child{justify-self:end}
.theme-kids .sig-mark{height:13mm;display:flex;align-items:flex-end;justify-content:center}
.theme-kids .sig-script{font-family:"Caveat","Chalkboard SE",cursive;font-weight:600;font-size:25pt;line-height:1;white-space:nowrap;color:#1f5fb0}
.theme-kids .sig-line{height:1.2mm;margin-top:.8mm;background:repeating-linear-gradient(90deg,${INK} 0 1.6mm,transparent 1.6mm 2.6mm);opacity:.6;border-radius:1mm}
.theme-kids .sig-name{font-size:10.5pt;font-weight:600;margin-top:1.4mm}
.theme-kids .sig-role{font-size:9.5pt;color:#6a6386}
.theme-kids .sig-datetext{font-size:15pt;font-weight:600;color:#1f5fb0;padding-bottom:1mm}
.k-check{position:absolute;right:24mm;top:23.5mm;font-size:7pt;color:#8a84a3;letter-spacing:.06em}
`,
  page(c) {
    // Rainbow letters for Latin, Cyrillic, CJK and similar. Arabic, Hebrew,
    // Indic and Thai titles get one colour per word, so letters stay joined.
    const parts = JOINED.test(c.titleText) ? c.titleText.split(/(\s+)/) : graphemes(c.titleText);
    const letters = parts
      .map((g, i) => (g.trim() ? `<span style="color:${COLORS[i % COLORS.length]}">${esc(g)}</span>` : ' '))
      .join('');
    const sigs = footerSlots(c);
    return `<svg class="orn" viewBox="0 0 ${c.paper.w} ${c.paper.h}" aria-hidden="true"><use href="#kids-frame"/></svg>
<div class="k">
<div class="k-issuer">${c.logo ? `<img src="${c.logo}" alt="">` : ''}<span dir="${c.issuerDir}">${c.issuer}</span></div>
<h1 class="k-title" dir="${c.titleDir}" aria-label="${esc(c.titleText)}">${letters}</h1>
<div class="k-mid">
<div class="k-intro">${c.intro}</div>
${nameBlock(c, { widthMm: c.paper.w - 70, basePt: 60, minPt: 16, factor: 1.08, cls: 'k-name' })}
<svg class="k-squiggle" viewBox="0 0 120 4" aria-hidden="true"><path d="M2 2q3.5-2.4 7 0t7 0 7 0 7 0 7 0 7 0 7 0 7 0 7 0 7 0 7 0 7 0 7 0 7 0 7 0 7 0 7 0" fill="none" stroke="#ff5b3a" stroke-width="1.1" stroke-linecap="round"/></svg>
<div class="k-desc">${c.description}</div>
<div class="k-event">${c.event}</div>
<div class="k-meta">${c.signatures.length === 2 ? `<span>${c.date}</span>` : ''}${c.meta.map((m) => `<span>${m}</span>`).join('')}</div>
</div>
<div class="k-foot">${sigs[0] || '<div></div>'}<svg class="k-badge" viewBox="0 0 50 62" aria-hidden="true">${resolveSeal(c.doc, { byDefault: true }) ? '<use href="#kids-badge"/>' : ''}</svg>${sigs[1] || '<div></div>'}</div>
</div>
<div class="k-check">ID ${c.id}${c.verify ? ` · ${c.verify}` : ''}</div>`;
  },
};
