// Engraved classic: banknote-style guilloche border, rosette watermark, serif type.

import { guillocheBand, rosette, roundedRect } from '../ornaments.mjs';
import { nameBlock, footerSlots, checkLine, resolveSeal } from '../parts.mjs';
import { esc } from '../text.mjs';

const INK = '#22404a';
const RED = '#7e2f26';
const PAPER_BG = '#f7f1e2';

function frame(w, h) {
  const band = guillocheBand(w, h, { mid: 14, amp: 4, period: 5.2, radius: 7, strands: 6 });
  const wm = rosette(w / 2, h / 2 + 4, { r: 46, amp: 7, lobes: 18, rings: 10, steps: 540 });
  const wm2 = rosette(w / 2, h / 2 + 4, { r: 27, amp: 4.5, lobes: 12, rings: 8, steps: 420 });
  const corners = [
    [14, 14], [w - 14, 14], [w - 14, h - 14], [14, h - 14],
  ];
  const cornerArt = corners.map(([x, y]) => {
    const petals = rosette(x, y, { r: 5.2, amp: 1.6, lobes: 8, rings: 6, steps: 200 });
    return `<circle cx="${x}" cy="${y}" r="8" fill="${PAPER_BG}" stroke="${INK}" stroke-width=".35"/><circle cx="${x}" cy="${y}" r="7.2" fill="none" stroke="${INK}" stroke-width=".15"/>${petals.map((d) => `<path d="${d}"/>`).join('')}<circle cx="${x}" cy="${y}" r="1" fill="${RED}"/>`;
  }).join('');
  const rule = (inset, sw) => {
    const s = roundedRect(inset, inset, w - 2 * inset, h - 2 * inset, 2);
    return `<rect x="${inset}" y="${inset}" width="${w - 2 * inset}" height="${h - 2 * inset}" rx="2" fill="none" stroke="${INK}" stroke-width="${sw}" data-len="${Math.round(s.length)}"/>`;
  };
  return `<symbol id="eng-frame" viewBox="0 0 ${w} ${h}">
<g fill="none" stroke="${INK}" stroke-width=".1" opacity=".11">${wm.concat(wm2).map((d) => `<path d="${d}"/>`).join('')}</g>
${rule(7, 0.5)}${rule(8.2, 0.15)}
<g fill="none" stroke="${INK}" stroke-width=".14">${band.strands.map((d) => `<path d="${d}"/>`).join('')}</g>
<g fill="none" stroke="${INK}" stroke-width=".3">${band.edges.map((d) => `<path d="${d}"/>`).join('')}</g>
${rule(20.5, 0.4)}${rule(21.6, 0.12)}
<g fill="none" stroke="${INK}" stroke-width=".12">${cornerArt}</g>
</symbol>`;
}

function medallion(doc) {
  const seal = resolveSeal(doc, { byDefault: true });
  if (!seal) return '';
  const petals = rosette(20, 20, { r: 14.5, amp: 2.2, lobes: 16, rings: 8, steps: 300 });
  const inner = rosette(20, 20, { r: 9.2, amp: 1.1, lobes: 10, rings: 5, steps: 220 });
  return `<symbol id="eng-medal" viewBox="0 0 40 40">
<circle cx="20" cy="20" r="18.6" fill="${PAPER_BG}" stroke="${INK}" stroke-width=".35"/>
<g fill="none" stroke="${INK}" stroke-width=".13">${petals.map((d) => `<path d="${d}"/>`).join('')}</g>
<g fill="none" stroke="${RED}" stroke-width=".12">${inner.map((d) => `<path d="${d}"/>`).join('')}</g>
<circle cx="20" cy="20" r="6.6" fill="${PAPER_BG}" stroke="${INK}" stroke-width=".3"/>
<text x="20" y="22.1" text-anchor="middle" font-size="${seal.center.length > 2 ? 4.2 : 5.4}" class="medal-text">${esc(seal.center)}</text>
</symbol>`;
}

export default {
  id: 'engraved',
  label: 'Engraved classic',
  fonts: ['Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500', 'Pinyon+Script', 'Amiri:ital@0;1', 'Noto+Serif+SC:wght@500'],
  defs(doc, paper) {
    return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${frame(paper.w, paper.h)}${medallion(doc)}</svg>`;
  },
  css: () => `
.theme-engraved .page{background:radial-gradient(ellipse at 50% 45%,#fbf7ec 0%,${PAPER_BG} 60%,#efe6d0 100%);color:${INK};font-family:"Cormorant Garamond","Amiri","Noto Serif SC","Iowan Old Style",Palatino,Georgia,serif}
.eng-content{position:absolute;top:27mm;bottom:27mm;left:31mm;right:31mm;display:flex;flex-direction:column;align-items:center;text-align:center}
.eng-logo{height:12mm;max-width:50mm;object-fit:contain;margin-bottom:2mm}
.eng-issuer{font-size:10.5pt;font-weight:600;letter-spacing:.32em;text-transform:uppercase;padding-left:.32em}
.eng-title{font-size:29pt;font-weight:600;letter-spacing:.13em;text-transform:uppercase;line-height:1.1;margin-top:3mm;padding-left:.13em}
.eng-divider{width:70mm;height:4mm;margin-top:2.2mm}
.eng-mid{flex:1;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-bottom:4mm}
.eng-intro{font-style:italic;font-size:15pt}
.eng-name{width:100%;font-style:italic;font-weight:500;color:${RED};line-height:1.25;margin-top:.5mm;padding:0 2mm}
.eng-rule{width:150mm;height:0;border-top:.25mm solid ${INK};opacity:.55;margin-top:.5mm}
.eng-desc{font-size:14pt;margin-top:4mm;max-width:205mm;line-height:1.3}
.eng-event{font-size:19pt;font-weight:600;font-variant:small-caps;letter-spacing:.05em;margin-top:1.2mm;max-width:225mm;line-height:1.15}
.eng-meta{font-size:11.5pt;font-style:italic;margin-top:2mm;letter-spacing:.02em}
.eng-meta span+span::before{content:"\\2009·\\2009";font-style:normal;padding:0 1.5mm}
.eng-foot{width:100%;display:grid;grid-template-columns:1fr 34mm 1fr;align-items:end;gap:6mm}
.eng-foot .sig{text-align:center}
.eng-foot .sig:first-child{justify-self:start;width:64mm}
.eng-foot .sig:last-child{justify-self:end;width:64mm}
.eng-medal{width:30mm;height:30mm;justify-self:center;margin-bottom:-2mm}
.medal-text{font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;fill:${INK};letter-spacing:.04em}
.theme-engraved .sig-mark{height:13mm;display:flex;align-items:flex-end;justify-content:center}
.theme-engraved .sig-script{font-family:"Pinyon Script","Snell Roundhand","Amiri",cursive;font-size:23pt;line-height:1;white-space:nowrap;color:#1b2f45}
.theme-engraved .sig-line{border-top:.25mm solid ${INK};margin-top:1mm}
.theme-engraved .sig-name{font-size:10.5pt;font-weight:600;letter-spacing:.08em;text-transform:uppercase;margin-top:1.5mm}
.theme-engraved .sig-role{font-size:10pt;font-style:italic}
.theme-engraved .sig-datetext{font-size:15pt;font-style:italic;padding-bottom:1mm}
.eng-check{position:absolute;bottom:23mm;left:0;right:0;text-align:center;font-size:7.5pt;letter-spacing:.14em;text-transform:uppercase;opacity:.75}
.eng-check .cid{font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.08em;font-size:7pt}
`,
  page(c) {
    const { w } = c.paper;
    const sigs = footerSlots(c);
    return `<svg class="orn" viewBox="0 0 ${c.paper.w} ${c.paper.h}" aria-hidden="true"><use href="#eng-frame"/></svg>
<div class="eng-content">
${c.logo ? `<img class="eng-logo" src="${c.logo}" alt="">` : ''}
<div class="eng-issuer" dir="${c.issuerDir}">${c.issuer}</div>
<h1 class="eng-title">${c.title}</h1>
<svg class="eng-divider" viewBox="0 0 70 4" aria-hidden="true"><g stroke="${INK}" stroke-width=".3" fill="none"><path d="M2 2H29M41 2H68"/><path d="M29 2l3-1.6 3 1.6-3 1.6z M35 2l3-1.6 3 1.6-3 1.6z" fill="${RED}" stroke="none"/></g></svg>
<div class="eng-mid">
<div class="eng-intro">${c.intro}</div>
${nameBlock(c, { widthMm: w - 70, basePt: 58, minPt: 16, cls: 'eng-name' })}
<div class="eng-rule"></div>
<div class="eng-desc">${c.description}</div>
<div class="eng-event">${c.event}</div>
<div class="eng-meta">${c.signatures.length === 2 ? `<span>${c.date}</span>` : ''}${c.meta.map((m) => `<span>${m}</span>`).join('')}</div>
</div>
<div class="eng-foot">${sigs[0] || '<div></div>'}<svg class="eng-medal" viewBox="0 0 40 40" aria-hidden="true">${resolveSeal(c.doc, { byDefault: true }) ? '<use href="#eng-medal"/>' : ''}</svg>${sigs[1] || '<div></div>'}</div>
</div>
<div class="eng-check">${checkLine(c)}</div>`;
  },
};
