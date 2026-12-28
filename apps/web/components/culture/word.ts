import type { Food } from '@/lib/culture';

/**
 * Any words as food: set in Archivo Black on a small canvas, wrapped to fill the view, then turned
 * into a distance field. `zoom` > 1 means the view should pull back so that cells fit the strokes.
 */
export function layWord(text: string, hw: number, hh: number): { food: Food; zoom: number } {
  const cv = document.createElement('canvas');
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  const FONT = '900 100px Archivo, sans-serif';
  g.font = FONT;
  // letters sit GAP em apart so that neighbours do not grow together
  const GAP = 0.09;
  // letter by letter, as they are drawn: measuring the whole word would count the kerning
  const plain = (t: string) => [...t].reduce((a, ch) => a + g.measureText(ch).width, 0);
  const width = (t: string) => plain(t) + (t.length - 1) * GAP * 100;
  const LEAD = 0.92;
  const words = text.trim().split(/\s+/).filter(Boolean);
  const W0 = hw * 1.8;
  const H0 = hh * 1.42;
  let best = { em: 0, lines: [] as string[] };
  for (let cut = 1; cut <= words.length; cut++) {
    // wrap to about `cut` lines
    const target = width(words.join(' ')) / cut;
    const lines: string[] = [];
    for (const w of words) {
      const last = lines[lines.length - 1];
      if (last && width(`${last} ${w}`) <= target * 1.12) lines[lines.length - 1] = `${last} ${w}`;
      else lines.push(w);
    }
    const wide = Math.max(...lines.map((l) => width(l))) / 100;
    const em = Math.min(W0 / wide, H0 / (0.7 + (lines.length - 1) * LEAD));
    if (em > best.em) best = { em, lines };
  }
  if (!best.em) return { food: () => 1, zoom: 1 };
  const zoom = Math.max(1, Math.min(2, 46 / best.em));
  const em = best.em * zoom;
  const R = 3; // pixels per unit
  const w = (cv.width = Math.ceil(hw * zoom * 2 * R));
  const h = (cv.height = Math.ceil(hh * zoom * 2 * R));
  g.font = FONT.replace('100px', `${em * R}px`);
  g.textBaseline = 'alphabetic';
  best.lines.forEach((l, i) => {
    const gap = GAP * em * R;
    const y = h / 2 + (0.35 + (i - (best.lines.length - 1) / 2) * LEAD) * em * R;
    let x = (w - plain(l) - (l.length - 1) * gap) / 2;
    for (const ch of l) {
      g.fillText(ch, x, y);
      x += g.measureText(ch).width + gap;
    }
  });
  const px = g.getImageData(0, 0, w, h).data;
  // two-pass chamfer distance to the other side of the edge
  const dist = (inside: boolean) => {
    const d = new Float32Array(w * h).fill(1e4);
    for (let i = 0; i < d.length; i++) if (px[i * 4 + 3] > 127 !== inside) d[i] = 0;
    const D = Math.SQRT2;
    for (let y = 1; y < h; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      d[i] = Math.min(d[i], d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + D, d[i - w + 1] + D);
    }
    for (let y = h - 2; y >= 0; y--) for (let x = w - 2; x > 0; x--) {
      const i = y * w + x;
      d[i] = Math.min(d[i], d[i + 1] + 1, d[i + w] + 1, d[i + w + 1] + D, d[i + w - 1] + D);
    }
    return d;
  };
  const out = dist(false);
  const inn = dist(true);
  const at = (x: number, y: number) => {
    const i = Math.max(1, Math.min(h - 2, y)) * w + Math.max(1, Math.min(w - 2, x));
    return (out[i] - inn[i]) / R;
  };
  const food: Food = (x, y) => {
    const fx = x * R + w / 2;
    const fy = y * R + h / 2;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const u = fx - x0;
    const v = fy - y0;
    return (at(x0, y0) * (1 - u) + at(x0 + 1, y0) * u) * (1 - v) + (at(x0, y0 + 1) * (1 - u) + at(x0 + 1, y0 + 1) * u) * v;
  };
  return { food, zoom };
}
