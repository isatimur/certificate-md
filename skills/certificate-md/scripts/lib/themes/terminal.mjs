// Hackathon terminal: dark phosphor screen, ruler frame, monospace, neon accents.

import { nameBlock, signatureBlock } from '../parts.mjs';
import { esc } from '../text.mjs';

const BG = '#0a0f0c';
const FG = '#d9ffe6';
const GREEN = '#4dff9a';
const PINK = '#ff4fd8';
const AMBER = '#ffc45c';
const MUTED = '#6f9481';

function frame(w, h) {
  const m = 8;
  let ticks = '';
  for (let x = m + 5; x < w - m; x += 5) {
    const long = Math.round(x - m) % 25 === 0;
    const len = long ? 2.4 : 1.1;
    ticks += `M${x} ${m}v${len}M${x} ${h - m}v-${len}`;
  }
  for (let y = m + 5; y < h - m; y += 5) {
    const long = Math.round(y - m) % 25 === 0;
    const len = long ? 2.4 : 1.1;
    ticks += `M${m} ${y}h${len}M${w - m} ${y}h-${len}`;
  }
  const b = 11;
  const brackets = `M${m - 2} ${m - 2 + b}V${m - 2}H${m - 2 + b}M${w - m + 2 - b} ${m - 2}H${w - m + 2}V${m - 2 + b}M${w - m + 2} ${h - m + 2 - b}V${h - m + 2}H${w - m + 2 - b}M${m - 2 + b} ${h - m + 2}H${m - 2}V${h - m + 2 - b}`;
  return `<symbol id="term-frame" viewBox="0 0 ${w} ${h}">
<rect x="${m}" y="${m}" width="${w - 2 * m}" height="${h - 2 * m}" fill="none" stroke="${GREEN}" stroke-opacity=".35" stroke-width=".25"/>
<path d="${ticks}" stroke="${GREEN}" stroke-opacity=".45" stroke-width=".2" fill="none"/>
<path d="${brackets}" stroke="${GREEN}" stroke-width=".9" fill="none" stroke-linecap="square"/></symbol>`;
}

const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 32);

export default {
  id: 'terminal',
  label: 'Hackathon terminal',
  fonts: ['JetBrains+Mono:wght@400;500;700;800', 'Reenie+Beanie', 'Noto+Sans+Arabic:wght@500;700', 'Noto+Sans+Hebrew:wght@500;700', 'Noto+Sans+SC:wght@500;700'],
  defs(doc, paper) {
    return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${frame(paper.w, paper.h)}</svg>`;
  },
  css: () => `
.theme-terminal .page{color:${FG};font-family:"JetBrains Mono","Noto Sans Arabic","Noto Sans Hebrew","cm-arabic","cm-hebrew","Noto Sans SC",ui-monospace,Menlo,monospace;background:
radial-gradient(ellipse at 88% 8%,rgba(255,79,216,.16),transparent 45%),
radial-gradient(ellipse at 6% 96%,rgba(77,255,154,.12),transparent 50%),
radial-gradient(circle,rgba(120,255,170,.13) .22mm,transparent .3mm) 0 0/5mm 5mm,
${BG}}
.theme-terminal .page::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.022) 0 .25mm,transparent .25mm .8mm);pointer-events:none}
.t{position:absolute;inset:17mm 21mm 17mm 21mm;display:flex;flex-direction:column;z-index:1}
.t-top{display:flex;justify-content:space-between;align-items:center;font-size:9pt;color:${MUTED}}
.t-top .g{color:${GREEN}}.t-top .p{color:${PINK}}
.t-top img{height:8mm;max-width:40mm;object-fit:contain}
.t-mid{flex:1;display:flex;flex-direction:column;justify-content:center;padding-bottom:4mm}
.t-title{color:${PINK};font-weight:700;font-size:12pt;letter-spacing:.2em;text-transform:uppercase}
.t-intro{margin-top:7mm;color:${MUTED};font-size:13pt}
.t-intro::before{content:"> ";color:${GREEN}}
.t-name{text-align:left;font-weight:800;line-height:1.15;letter-spacing:-.02em;color:#f2fff6;text-shadow:0 0 .8mm rgba(77,255,154,.75),0 0 4mm rgba(77,255,154,.35);margin-top:1mm;padding:1mm 0}
.t-cursor{display:inline-block;width:.5em;height:.82em;background:${GREEN};margin-left:.18em;vertical-align:-.08em;box-shadow:0 0 2mm rgba(77,255,154,.8)}
.t-name[dir=rtl] .t-cursor{margin-left:0;margin-right:.18em}
.t-desc{margin-top:4mm;font-size:13pt;color:#a9cdb7;max-width:220mm;line-height:1.4}
.t-event{margin-top:1.5mm;font-size:21pt;font-weight:700;color:${AMBER};line-height:1.2;max-width:240mm}
.t-foot{display:flex;justify-content:space-between;align-items:flex-end;gap:10mm}
.t-meta{font-size:9pt;width:112mm;border-top:.25mm dashed rgba(77,255,154,.4);padding-top:2mm}
.t-row{display:flex;gap:2mm;line-height:1.75}
.t-row .k{color:${MUTED};flex:none}
.t-row .dots{flex:1;border-bottom:.3mm dotted rgba(111,148,129,.6);transform:translateY(-1.4mm)}
.t-row .v{color:${FG};flex:none}
.t-row .v.id{color:${GREEN};font-weight:700;letter-spacing:.08em}
.t-sigs{display:flex;gap:9mm}
.theme-terminal .sig{width:58mm}
.theme-terminal .sig-mark{height:13mm;display:flex;align-items:flex-end}
.theme-terminal .sig-img{margin:0;filter:invert(1) hue-rotate(180deg)}
.theme-terminal .sig-script{font-family:"Reenie Beanie","Bradley Hand",cursive;font-size:27pt;line-height:.9;color:${GREEN};white-space:nowrap}
.theme-terminal .sig-line{border-top:.25mm solid rgba(77,255,154,.55);margin-top:1mm}
.theme-terminal .sig-name{font-size:9pt;font-weight:700;margin-top:1.5mm}
.theme-terminal .sig-name::before{content:"-- ";color:${MUTED}}
.theme-terminal .sig-role{font-size:8pt;color:${MUTED}}
`,
  page(c) {
    const rows = [['date', c.doc.date_label ? c.date : c.isoDate]];
    c.meta.forEach((m, i) => rows.push([i === 0 && c.doc.hours !== undefined ? 'hours' : 'credits', m]));
    rows.push(['check_id', c.id, 'id']);
    if (c.verify) rows.push(['verify', c.verify]);
    return `<svg class="orn" viewBox="0 0 ${c.paper.w} ${c.paper.h}" aria-hidden="true"><use href="#term-frame"/></svg>
<div class="t">
<div class="t-top"><div><span class="g">~/${esc(slug(c.issuerText)) || 'event'}</span> <span class="p">$</span> ./certify --id ${c.id}</div><div>${c.logo ? `<img src="${c.logo}" alt="">` : `<span dir="${c.issuerDir}">${c.issuer}</span>`}</div></div>
<div class="t-mid">
<div class="t-title">// ${c.title}</div>
<div class="t-intro">${c.intro}</div>
${nameBlock(c, { widthMm: c.paper.w - 46, basePt: 60, minPt: 15, factor: 1.12, cls: 't-name', after: '<span class="t-cursor"></span>' })}
<div class="t-desc">${c.description}</div>
<div class="t-event">${c.event}</div>
</div>
<div class="t-foot">
<div class="t-meta">${rows.map(([k, v, cls]) => `<div class="t-row"><span class="k">${k}</span><span class="dots"></span><span class="v${cls ? ` ${cls}` : ''}">${v}</span></div>`).join('')}</div>
<div class="t-sigs">${c.signatures.map(signatureBlock).join('')}</div>
</div>
</div>`;
  },
};
