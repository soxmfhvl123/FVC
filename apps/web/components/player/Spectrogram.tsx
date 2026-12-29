'use client';

import { useEffect, useRef, useState } from 'react';
import { isSolid, penWidth, singleCell, SPECIES, type SpeciesId } from '@/lib/culture';
import { coverInks } from '@/lib/still';
import { getSpectrumAnalyser } from './PlayerProvider';
import s from './player.module.css';

const HEIGHT = 120;
/** One bacterium per cell of the picture: a pitch band (row) at a moment (column). */
const CELL = 10;
const ROWS = HEIGHT / CELL;
/** Scroll speed: a laptop-wide strip fills in about half a minute. */
const PX_PER_S = 40;
/** Rows are even steps in pitch, as we hear it. */
const LOW_HZ = 40;
const HIGH_HZ = 16000;

/** The moment a column was heard: where the strip had scrolled to, and how loud each row was, 0–1. */
interface Column {
  at: number;
  loud: Float32Array;
}

const VARIANTS = 4;
const SPRITE = 48;

/** The cover's bacterium, drawn a few times over so that no two neighbours match. */
function sprites(species: SpeciesId, ink: string) {
  const sp = SPECIES[species];
  return Array.from({ length: VARIANTS }, (_, i) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = SPRITE;
    const ctx = cv.getContext('2d')!;
    const { d, reach } = singleCell(species, (i + 0.5) / VARIANTS);
    const k = SPRITE / 2 / (reach + 0.2);
    ctx.setTransform(k, 0, 0, k, SPRITE / 2, SPRITE / 2);
    ctx.lineWidth = penWidth(sp);
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.fillStyle = ctx.strokeStyle = ink;
    const path = new Path2D(d);
    if (isSolid(sp)) ctx.fill(path);
    ctx.stroke(path);
    return cv;
  });
}

/** Constant 0–1 for a cell. */
const hash = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Live spectrogram made of the bacteria on the cover that is playing, in its two colours:
 * the louder a pitch, the bigger its cell. New sound grows in on the right and drifts left.
 */
export function Spectrogram({ playing, ground, species }: { playing: boolean; ground: string; species: SpeciesId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [windowS, setWindowS] = useState(36);
  /** kept while paused; a cover change starts a new strip */
  const strip = useRef<{ key: string; scroll: number; cols: Column[] }>({ key: '', scroll: 0, cols: [] });

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d')!;
    const key = ground + species;
    if (strip.current.key !== key) strip.current = { key, scroll: 0, cols: [] };
    const st = strip.current;
    const cells = sprites(species, coverInks(ground).body);
    let w = 0;
    let dpr = 1;

    const paint = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = ground;
      ctx.fillRect(0, 0, cv.width, cv.height);
      const t = st.scroll / PX_PER_S;
      for (const c of st.cols) {
        const age = st.scroll - c.at;
        const n = Math.round(c.at / CELL);
        const grown = Math.min(1, 0.25 + age / 28);
        for (let r = 0; r < ROWS; r++) {
          const size = c.loud[r] * grown * CELL * 1.5;
          if (size < 1.5) continue;
          const id = hash(n, r);
          // each cell keeps its own heading and rocks about it
          const a = id * 6.283 + Math.sin(t * (1 + id) + id * 40) * 0.5;
          const x = w - age + CELL / 2 + Math.sin(t * 0.9 + id * 25) * 0.8;
          // every other column sits half a cell lower, so the rows pack like a colony
          const y = HEIGHT - (r + (n % 2 ? 0.25 : 0.75)) * CELL + Math.cos(t * 0.8 + id * 30) * 0.8;
          const cos = Math.cos(a) * dpr;
          const sin = Math.sin(a) * dpr;
          ctx.setTransform(cos, sin, -sin, cos, x * dpr, y * dpr);
          ctx.drawImage(cells[Math.floor(id * VARIANTS)], -size / 2, -size / 2, size, size);
        }
      }
    };

    const fit = () => {
      w = Math.max(320, cv.clientWidth);
      dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = Math.round(w * dpr);
      cv.height = HEIGHT * dpr;
      setWindowS(Math.round(w / PX_PER_S));
      paint();
    };
    fit();
    addEventListener('resize', fit);

    let raf = 0;
    if (playing) {
      let last = performance.now();
      const peak = new Float32Array(ROWS);
      let bins = new Uint8Array(0);
      const draw = (now: number) => {
        const an = getSpectrumAnalyser();
        if (an) {
          if (bins.length !== an.frequencyBinCount) bins = new Uint8Array(an.frequencyBinCount);
          an.getByteFrequencyData(bins);
          const hzPerBin = an.context.sampleRate / an.fftSize;
          for (let r = 0; r < ROWS; r++) {
            const lo = Math.round((LOW_HZ * (HIGH_HZ / LOW_HZ) ** (r / ROWS)) / hzPerBin);
            const hi = Math.max(lo + 1, Math.round((LOW_HZ * (HIGH_HZ / LOW_HZ) ** ((r + 1) / ROWS)) / hzPerBin));
            let sum = 0;
            for (let b = lo; b < hi; b++) sum += bins[b];
            peak[r] = Math.max(peak[r], sum / (hi - lo) / 255);
          }
          // frames stop in a hidden tab: do not smear one moment over the whole gap
          st.scroll += (Math.min(now - last, 100) / 1000) * PX_PER_S;
          const next = st.cols.length ? st.cols[st.cols.length - 1].at + CELL : 0;
          if (st.scroll >= next) {
            // music gets quieter as it gets higher; lift the top rows to match
            st.cols.push({ at: next, loud: peak.map((v, r) => Math.min(1, Math.max(0, (v + (r / ROWS) * 0.18 - 0.3) / 0.65)) ** 1.6) });
            peak.fill(0);
          }
          while (st.cols.length && st.scroll - st.cols[0].at > w + CELL * 2) st.cols.shift();
          paint();
        }
        last = now;
        raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
    }
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', fit);
    };
  }, [playing, ground, species]);

  return (
    <div className={s.spectro} style={{ ['--ground' as string]: ground, ['--ink' as string]: coverInks(ground).body }} role="img" aria-label="Live spectrogram of the track playing now, 40 hertz to 16 kilohertz, drawn with the bacteria on its cover">
      <canvas ref={ref} className={s.spectroCanvas} />
      <span className={`${s.spectroAxis} fvc-mono`} aria-hidden="true">
        <span>16k</span>
        <span>800</span>
        <span>40 Hz</span>
      </span>
      <span className={`${s.spectroNote} fvc-note`} aria-hidden="true">
        Spectrogram, last {windowS}s
      </span>
    </div>
  );
}
