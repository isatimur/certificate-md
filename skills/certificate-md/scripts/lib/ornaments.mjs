// SVG ornament generators. All units are millimetres in a page-sized viewBox.

import { esc, estimateEm, JOINED } from './text.mjs';

const f = (n) => (Math.round(n * 100) / 100).toString();

/** Points along a rounded rectangle, clockwise, with outward normals. */
export function roundedRect(x, y, w, h, r) {
  const segs = [];
  const line = (ax, ay, bx, by, nx, ny) => segs.push({ len: Math.hypot(bx - ax, by - ay), at: (t) => [ax + (bx - ax) * t, ay + (by - ay) * t, nx, ny] });
  const arc = (cx, cy, a0) => segs.push({
    len: (Math.PI / 2) * r,
    at: (t) => {
      const a = a0 + (Math.PI / 2) * t;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a)];
    },
  });
  line(x + r, y, x + w - r, y, 0, -1);
  arc(x + w - r, y + r, -Math.PI / 2);
  line(x + w, y + r, x + w, y + h - r, 1, 0);
  arc(x + w - r, y + h - r, 0);
  line(x + w - r, y + h, x + r, y + h, 0, 1);
  arc(x + r, y + h - r, Math.PI / 2);
  line(x, y + h - r, x, y + r, -1, 0);
  arc(x + r, y + r, Math.PI);
  const total = segs.reduce((s, g) => s + g.len, 0);
  return {
    length: total,
    at(s) {
      let d = ((s % total) + total) % total;
      for (const g of segs) {
        if (d <= g.len) return g.at(g.len ? d / g.len : 0);
        d -= g.len;
      }
      return segs[0].at(0);
    },
  };
}

/** Closed path that follows `shape`, displaced along the normal by offset(u). */
function offsetPath(shape, steps, offset) {
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const s = (shape.length * i) / steps;
    const [x, y, nx, ny] = shape.at(s);
    const o = offset((2 * Math.PI * i) / steps);
    d += `${i ? 'L' : 'M'}${f(x + nx * o)} ${f(y + ny * o)}`;
  }
  return d + 'Z';
}

/**
 * Guilloche band: interlaced sine curves around a rounded rectangle.
 * mid: inset of the band centre line; amp: half band width; period: wave length.
 */
export function guillocheBand(w, h, { mid, amp, period = 6, radius = 6, strands = 6 }) {
  const shape = roundedRect(mid, mid, w - 2 * mid, h - 2 * mid, radius);
  const waves = Math.round(shape.length / period);
  const steps = waves * 10;
  const paths = [];
  for (let k = 0; k < strands; k++) {
    const ph = (2 * Math.PI * k) / strands;
    paths.push(offsetPath(shape, steps, (u) => amp * Math.sin(waves * u + ph)));
  }
  const half = Math.max(2, Math.round(waves / 2));
  for (let k = 0; k < 2; k++) {
    paths.push(offsetPath(shape, steps, (u) => amp * 0.55 * Math.sin(half * u + k * Math.PI)));
  }
  const edgeIn = offsetPath(shape, steps, () => -(amp + 0.7));
  const edgeOut = offsetPath(shape, steps, () => amp + 0.7);
  return { strands: paths, edges: [edgeIn, edgeOut] };
}

/** Guilloche rosette: wavy circles rotated against each other. */
export function rosette(cx, cy, { r, amp, lobes = 12, rings = 8, steps = 360 }) {
  const paths = [];
  for (let k = 0; k < rings; k++) {
    const ph = (2 * Math.PI * k) / rings;
    let d = '';
    for (let i = 0; i <= steps; i++) {
      const t = (2 * Math.PI * i) / steps;
      const rr = r + amp * Math.sin(lobes * t + ph);
      d += `${i ? 'L' : 'M'}${f(cx + rr * Math.cos(t))} ${f(cy + rr * Math.sin(t))}`;
    }
    paths.push(d + 'Z');
  }
  return paths;
}

/** Star polygon path. */
export function star(cx, cy, outer, inner, points = 5, rot = -Math.PI / 2) {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = rot + (Math.PI * i) / points;
    d += `${i ? 'L' : 'M'}${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`;
  }
  return d + 'Z';
}

/** Seeded pseudo-random numbers so ornaments are the same on every render. */
export function prng(seed = 7) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Text that runs around a circle. Used by seals. */
export function ringText(id, cx, cy, r, text, { size = 3, cls = '' } = {}) {
  const circ = 2 * Math.PI * r;
  const path = `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 1 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 1 ${f(-2 * r)} 0`;
  // Joined scripts (Arabic and others) break apart when the browser adds
  // spacing between letters. Repeat the text until it about fills the ring,
  // then scale the glyphs (not the gaps) to close it, so letters stay joined.
  if (JOINED.test(text)) {
    const unit = /·\s*$/.test(text) ? text : `${text} · `;
    // estimateEm runs about 20% wide for Arabic letters.
    const reps = Math.max(1, Math.round((circ * 0.97) / (estimateEm(unit) * 0.8 * size)));
    return `<path id="${id}" d="${path}" fill="none"/><text class="${cls}" font-size="${size}" style="letter-spacing:0"><textPath href="#${id}" textLength="${f(circ * 0.97)}" lengthAdjust="spacingAndGlyphs">${esc(unit.repeat(reps))}</textPath></text>`;
  }
  return `<path id="${id}" d="${path}" fill="none"/><text class="${cls}" font-size="${size}"><textPath href="#${id}" textLength="${f(circ * 0.97)}" lengthAdjust="spacing">${esc(text)}</textPath></text>`;
}

export { f as fmt };
