// Academic diploma: blackletter issuer, notched triple rule, gold seal with ribbons.

import { nameBlock, footerSlots, resolveSeal } from '../parts.mjs';
import { ringText, star, fmt } from '../ornaments.mjs';
import { esc } from '../text.mjs';

const INK = '#1d1a16';
const RED = '#7c1d1d';
const PAPER_BG = '#fbf7ec';

function notched(w, h, i, s) {
  return `M${i + s} ${i}H${w - i - s}V${i + s}H${w - i}V${h - i - s}H${w - i - s}V${h - i}H${i + s}V${h - i - s}H${i}V${i + s}H${i + s}Z`;
}

function frame(w, h) {
  const corners = [[16, 16], [w - 16, 16], [w - 16, h - 16], [16, h - 16]];
  const fleurons = corners
    .map(([x, y]) => {
      const cx = x < w / 2 ? x + 2.5 : x - 2.5;
      const cy = y < h / 2 ? y + 2.5 : y - 2.5;
      return `<path d="${star(cx, cy, 2.6, 0.75, 4, 0)}" fill="${RED}"/><circle cx="${fmt(cx)}" cy="${fmt(cy)}" r=".55" fill="${PAPER_BG}"/>`;
    })
    .join('');
  return `<symbol id="dip-frame" viewBox="0 0 ${w} ${h}">
<defs><pattern id="dip-chain" width="2.4" height="2.4" patternUnits="userSpaceOnUse"><path d="M1.2 .15L2.25 1.2 1.2 2.25 .15 1.2Z" fill="none" stroke="${INK}" stroke-width=".18"/></pattern></defs>
<rect x="9.4" y="9.4" width="${w - 18.8}" height="${h - 18.8}" fill="none" stroke="${INK}" stroke-width="1.1"/>
<path d="M10.6 10.6H${w - 10.6}V${h - 10.6}H10.6Z M13 13V${h - 13}H${w - 13}V13Z" fill="url(#dip-chain)" fill-rule="evenodd"/>
<rect x="13" y="13" width="${w - 26}" height="${h - 26}" fill="none" stroke="${INK}" stroke-width=".25"/>
<path d="${notched(w, h, 16, 5)}" fill="none" stroke="${INK}" stroke-width=".45"/>
<path d="${notched(w, h, 17.1, 5)}" fill="none" stroke="${INK}" stroke-width=".15"/>
${fleurons}
</symbol>`;
}

function seal(doc) {
  const s = resolveSeal(doc, { byDefault: true });
  if (!s) return '';
  const c = 22;
  let burst = '';
  const n = 36;
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? 17.2 : 18.6;
    const a = (Math.PI * i) / n;
    burst += `${i ? 'L' : 'M'}${fmt(c + r * Math.cos(a))} ${fmt(c + r * Math.sin(a))}`;
  }
  const text = s.text.length > 34 ? s.text.slice(0, 34) : s.text;
  return `<symbol id="dip-seal" viewBox="0 0 44 60">
<defs><radialGradient id="dip-gold" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f6e3a1"/><stop offset=".55" stop-color="#c9a046"/><stop offset="1" stop-color="#94701f"/></radialGradient></defs>
<path d="M14 32L7 58l6.5-3.5L17 60l6-24z" fill="${RED}"/><path d="M30 32l7 26-6.5-3.5L27 60l-6-24z" fill="#9a2a2a"/>
<path d="${burst}Z" fill="url(#dip-gold)" stroke="#8a6a1e" stroke-width=".2"/>
<circle cx="${c}" cy="${c}" r="15.2" fill="none" stroke="#7a5b16" stroke-width=".35"/>
<circle cx="${c}" cy="${c}" r="10.2" fill="none" stroke="#7a5b16" stroke-width=".3"/>
${ringText('dip-ring', c, c, 12, `${text} · ${s.year} · `, { size: 2.5, cls: 'dip-ring' })}
<text x="${c}" y="${c + 2.4}" text-anchor="middle" class="dip-mono" font-size="${s.center.length > 2 ? 5.4 : 7}">${esc(s.center)}</text>
</symbol>`;
}

export default {
  id: 'diploma',
  label: 'Academic diploma',
  fonts: ['UnifrakturMaguntia', 'EB+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500', 'Pinyon+Script', 'Amiri:ital@0;1', 'Noto+Serif+SC:wght@500'],
  defs(doc, paper) {
    return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${frame(paper.w, paper.h)}${seal(doc)}</svg>`;
  },
  css: () => `
.theme-diploma .page{background:radial-gradient(ellipse at 50% 40%,#fffdf6 0%,${PAPER_BG} 65%,#f1e9d4 100%);color:${INK};font-family:"EB Garamond","Amiri","Noto Serif SC",Garamond,"Times New Roman",serif}
.d{position:absolute;inset:25mm 30mm 24mm 30mm;display:flex;flex-direction:column;align-items:center;text-align:center}
.d-logo{height:12mm;max-width:50mm;object-fit:contain;margin-bottom:1.5mm}
.d-issuer{width:100%;font-family:"UnifrakturMaguntia","Amiri","Noto Serif SC","Old English Text MT",serif;line-height:1.2;padding:0 4mm}
.d-issuer[dir=rtl]{font-family:"Amiri",serif;font-weight:700}
.d-title{font-size:14pt;font-weight:500;letter-spacing:.42em;text-transform:uppercase;margin-top:2.5mm;padding-left:.42em;color:${RED}}
.d-mid{flex:1;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-bottom:6mm}
.d-intro{font-style:italic;font-size:14.5pt}
.d-name{width:100%;font-weight:500;line-height:1.25;letter-spacing:.01em;margin-top:1mm;padding:0 2mm}
.d-desc{font-style:italic;font-size:14pt;margin-top:3.5mm;max-width:210mm;line-height:1.3}
.d-event{font-size:20pt;font-weight:500;font-variant:small-caps;letter-spacing:.06em;margin-top:1mm;max-width:230mm;line-height:1.15}
.d-meta{font-size:11.5pt;margin-top:2.2mm;font-style:italic}
.d-meta span+span::before{content:"·";font-style:normal;padding:0 2mm}
.d-foot{width:100%;display:grid;grid-template-columns:1fr 36mm 1fr;align-items:end;gap:6mm}
.d-seal{width:34mm;height:46mm;justify-self:center;margin-bottom:-6mm}
.dip-ring{font-family:"EB Garamond",Garamond,serif;font-weight:600;fill:#4b3a0e;letter-spacing:.06em}
.dip-mono{font-family:"UnifrakturMaguntia","EB Garamond",serif;fill:#4b3a0e}
.theme-diploma .sig{text-align:center;width:66mm}
.theme-diploma .sig:first-child{justify-self:start}.theme-diploma .sig:last-child{justify-self:end}
.theme-diploma .sig-mark{height:13mm;display:flex;align-items:flex-end;justify-content:center}
.theme-diploma .sig-script{font-family:"Pinyon Script","Snell Roundhand","Amiri",cursive;font-size:22pt;line-height:1;white-space:nowrap;color:#1c2741}
.theme-diploma .sig-line{border-top:.3mm solid ${INK};margin-top:1mm}
.theme-diploma .sig-name{font-size:11pt;font-weight:600;margin-top:1.4mm}
.theme-diploma .sig-role{font-size:10pt;font-style:italic}
.theme-diploma .sig-datetext{font-size:15pt;font-style:italic;padding-bottom:1mm}
.d-check{position:absolute;right:28mm;bottom:19.6mm;text-align:right;font-size:7pt;letter-spacing:.14em;text-transform:uppercase;color:#5d5546}
.d-check .cid{font-family:ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em}
`,
  page(c) {
    const sigs = footerSlots(c);
    const issuerPt = Math.min(34, Math.max(18, (c.paper.w - 90) * 2.835 / (c.issuerText.length * 0.52 || 1)));
    const issuer = `<div class="d-issuer fit" dir="${c.issuerDir}" style="font-size:${issuerPt.toFixed(1)}pt" data-fit="${issuerPt.toFixed(1)}">${c.issuer}</div>`;
    return `<svg class="orn" viewBox="0 0 ${c.paper.w} ${c.paper.h}" aria-hidden="true"><use href="#dip-frame"/></svg>
<div class="d">
${c.logo ? `<img class="d-logo" src="${c.logo}" alt="">` : ''}
${issuer}
<h1 class="d-title">${c.title}</h1>
<div class="d-mid">
<div class="d-intro">${c.intro}</div>
${nameBlock(c, { widthMm: c.paper.w - 72, basePt: 50, minPt: 15, cls: 'd-name' })}
<div class="d-desc">${c.description}</div>
<div class="d-event">${c.event}</div>
<div class="d-meta">${c.signatures.length === 2 ? `<span>${c.date}</span>` : ''}${c.meta.map((m) => `<span>${m}</span>`).join('')}</div>
</div>
<div class="d-foot">${sigs[0] || '<div></div>'}<svg class="d-seal" viewBox="0 0 44 60" aria-hidden="true">${resolveSeal(c.doc, { byDefault: true }) ? '<use href="#dip-seal"/>' : ''}</svg>${sigs[1] || '<div></div>'}</div>
</div>
<div class="d-check">Check ID <span class="cid">${c.id}</span>${c.verify ? ` · ${c.verify}` : ''}</div>`;
  },
};
