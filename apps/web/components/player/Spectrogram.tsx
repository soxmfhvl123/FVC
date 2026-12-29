'use client';

import { useEffect, useRef, useState } from 'react';
import { coverInks } from '@/lib/still';
import { getSpectrumAnalyser } from './PlayerProvider';
import s from './player.module.css';

const MAX_HZ = 18000;
const HEIGHT = 120;
/** Scroll speed: a laptop-wide strip fills in about half a minute. */
const PX_PER_S = 40;

/** 4×4 ordered dither: louder = more dots, so only the cover's two colours are ever printed. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/**
 * Live spectrogram: newest sound enters on the right and flows left.
 * Linear frequency axis 0–18 kHz (top = 18 kHz), printed in the colours of the
 * cover that is playing.
 */
export function Spectrogram({ playing, ground }: { playing: boolean; ground: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [windowS, setWindowS] = useState(60);

  // Size once (and on resize, or for a cover in another colour); pausing keeps what has been drawn.
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const fit = () => {
      cv.width = Math.max(320, Math.round(cv.clientWidth));
      cv.height = HEIGHT;
      setWindowS(Math.round(cv.width / PX_PER_S));
      const ctx = cv.getContext('2d')!;
      ctx.fillStyle = ground;
      ctx.fillRect(0, 0, cv.width, cv.height);
    };
    fit();
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, [ground]);

  useEffect(() => {
    const cv = ref.current;
    if (!cv || !playing) return;
    const ctx = cv.getContext('2d')!;
    const [off, on] = [rgb(ground), rgb(coverInks(ground).body)];
    let column = 0;
    let raf = 0;
    let last = performance.now();
    let carry = 0;
    const draw = (now: number) => {
      const a = getSpectrumAnalyser();
      if (a) {
        // frames stop in a hidden tab: do not smear one moment over the whole gap
        carry += (Math.min(now - last, 100) / 1000) * PX_PER_S;
        const dx = Math.floor(carry);
        if (dx > 0) {
          carry -= dx;
          const bins = new Uint8Array(a.frequencyBinCount);
          a.getByteFrequencyData(bins);
          const hzPerBin = a.context.sampleRate / a.fftSize;
          const top = Math.min(bins.length - 1, Math.floor(MAX_HZ / hzPerBin));
          // shift left, then paint the new columns on the right
          ctx.drawImage(cv, -dx, 0);
          const col = ctx.createImageData(dx, HEIGHT);
          for (let y = 0; y < HEIGHT; y++) {
            const lo = Math.floor(((HEIGHT - 1 - y) / HEIGHT) * top);
            const hi = Math.max(lo + 1, Math.floor(((HEIGHT - y) / HEIGHT) * top));
            let v = 0;
            for (let b = lo; b < hi; b++) if (bins[b] > v) v = bins[b];
            for (let x = 0; x < dx; x++) {
              const o = (y * dx + x) * 4;
              // squared: quiet stays clear ground
              const dot = (v / 255) ** 2 > (BAYER[(y % 4) * 4 + ((column + x) % 4)] + 0.5) / 16;
              const c = dot ? on : off;
              col.data[o] = c[0];
              col.data[o + 1] = c[1];
              col.data[o + 2] = c[2];
              col.data[o + 3] = 255;
            }
          }
          ctx.putImageData(col, cv.width - dx, 0);
          column += dx;
        }
      }
      last = now;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [playing, ground]);

  return (
    <div className={s.spectro} style={{ ['--ground' as string]: ground, ['--ink' as string]: coverInks(ground).body }} role="img" aria-label="Live spectrogram of the track playing now, 0 to 18 kilohertz">
      <canvas ref={ref} className={s.spectroCanvas} />
      <span className={`${s.spectroAxis} fvc-mono`} aria-hidden="true">
        <span>18k</span>
        <span>9k</span>
        <span>0 Hz</span>
      </span>
      <span className={`${s.spectroNote} fvc-note`} aria-hidden="true">
        Spectrogram, last {windowS}s
      </span>
    </div>
  );
}
