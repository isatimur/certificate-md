// Modern minimal: editorial grid, one big serif name, hairlines, a single accent.

import { nameBlock, signatureBlock } from '../parts.mjs';

const INK = '#151515';
const MUTED = '#6d6a64';
const ACCENT = '#d4421c';

export default {
  id: 'minimal',
  label: 'Modern minimal',
  fonts: ['Instrument+Serif:ital@0;1', 'Schibsted+Grotesk:wght@400;500;600', 'IBM+Plex+Mono:wght@400;500', 'Homemade+Apple', 'Noto+Naskh+Arabic:wght@400;500', 'Noto+Serif+SC:wght@400'],
  css: () => `
.theme-minimal .page{background:#fbfaf6;color:${INK};font-family:"Schibsted Grotesk","Noto Naskh Arabic","Helvetica Neue",Arial,sans-serif}
.min{position:absolute;inset:15mm 18mm 15mm 18mm;display:flex;flex-direction:column}
.min-head{display:flex;justify-content:space-between;align-items:center;padding-bottom:4mm;border-bottom:.2mm solid ${INK}}
.min-issuer{display:flex;align-items:center;gap:3mm;font-weight:600;font-size:11pt;letter-spacing:.01em}
.min-issuer img{height:8mm;max-width:40mm;object-fit:contain}
.min-no{font-family:"IBM Plex Mono",ui-monospace,Menlo,monospace;font-size:8pt;color:${MUTED};letter-spacing:.06em}
.min-no b{color:${INK};font-weight:500}
.min-body{flex:1;display:flex;flex-direction:column;justify-content:center;padding:2mm 0 4mm}
.min-title{display:flex;align-items:center;gap:2.5mm;font-size:9pt;font-weight:600;letter-spacing:.22em;text-transform:uppercase}
.min-dot{width:2.6mm;height:2.6mm;background:${ACCENT};border-radius:50%;flex:none}
.min-intro{font-size:12pt;color:${MUTED};margin-top:9mm}
.min-name{text-align:left;font-family:"Instrument Serif","Noto Naskh Arabic","Noto Serif SC",Georgia,serif;font-weight:400;line-height:1.22;letter-spacing:-.015em;margin-top:0;padding-bottom:.5mm}
.min-desc{font-size:12.5pt;color:${MUTED};margin-top:5mm;max-width:190mm;line-height:1.35}
.min-event{font-family:"Instrument Serif","Noto Naskh Arabic",Georgia,serif;font-style:italic;font-size:24pt;line-height:1.1;margin-top:1mm;max-width:235mm}
.min-foot{display:grid;grid-template-columns:var(--cols);border-top:.2mm solid ${INK}}
.min-cell{padding:3.2mm 4mm 0 0;min-height:27mm;display:flex;flex-direction:column}
.min-cell+.min-cell{padding-left:4mm;border-left:.2mm solid #cfccc4}
.min-label{font-size:7pt;letter-spacing:.2em;text-transform:uppercase;color:${MUTED};font-weight:500}
.min-value{font-size:11.5pt;margin-top:auto;padding-bottom:1mm;font-weight:500}
.theme-minimal .sig{display:flex;flex-direction:column;height:100%}
.theme-minimal .sig-mark{height:11mm;display:flex;align-items:flex-end;margin-top:auto}
.theme-minimal .sig-img{margin:0}
.theme-minimal .sig-script{font-family:"Homemade Apple","Bradley Hand",cursive;font-size:13pt;line-height:1;white-space:nowrap}
.theme-minimal .sig-line{border-top:.2mm solid ${INK};margin-top:1.5mm;width:92%}
.theme-minimal .sig-name{font-size:9.5pt;font-weight:600;margin-top:1.2mm}
.theme-minimal .sig-role{font-size:8.5pt;color:${MUTED};padding-bottom:1mm}
.min-side{position:absolute;right:6.5mm;top:50%;transform:translate(50%,-50%) rotate(90deg);font-family:"IBM Plex Mono",ui-monospace,monospace;font-size:6.5pt;letter-spacing:.3em;color:${MUTED};white-space:nowrap;text-transform:uppercase}
`,
  page(c) {
    const cells = [`<div class="min-cell"><div class="min-label">Date</div><div class="min-value">${c.date}</div></div>`];
    c.meta.forEach((m, i) => {
      const label = i === 0 && c.doc.hours !== undefined ? 'Time' : c.doc.credits_label ? 'Credit' : 'Credits';
      cells.push(`<div class="min-cell"><div class="min-label">${label}</div><div class="min-value">${m}</div></div>`);
    });
    c.signatures.forEach((s) => cells.push(`<div class="min-cell min-sig"><div class="min-label">Signed</div>${signatureBlock(s)}</div>`));
    const cols = cells.map((_, i) => (i < cells.length - c.signatures.length ? '1fr' : '1.5fr')).join(' ');
    return `<div class="min">
<header class="min-head"><div class="min-issuer">${c.logo ? `<img src="${c.logo}" alt="">` : ''}<span dir="${c.issuerDir}">${c.issuer}</span></div><div class="min-no">No. <b>${c.id}</b>${c.verify ? ` · ${c.verify}` : ''}</div></header>
<div class="min-body">
<div class="min-title"><i class="min-dot"></i><span>${c.title}</span></div>
<div class="min-intro">${c.intro}</div>
${nameBlock(c, { widthMm: c.paper.w - 40, basePt: 92, minPt: 18, factor: 0.92, cls: 'min-name' })}
<div class="min-desc">${c.description}</div>
<div class="min-event">${c.event}</div>
</div>
<footer class="min-foot" style="--cols:${cols}">${cells.join('')}</footer>
</div>
<div class="min-side">${c.isoDate} · ${c.id}</div>`;
  },
};
