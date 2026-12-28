'use client';

import { useEffect, useRef } from 'react';
import { subscribeLevels } from '@/components/player/PlayerProvider';
import { coverCulture, Culture, dishFood, fvcFood, type SpeciesId } from '@/lib/culture';
import { useInView, useReducedMotion } from '@/lib/hooks';
import type { EffectId } from './effects';
import { CultureView, type Look, TrackView } from './view';
import { layWord } from './word';

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

type Props = {
  effect?: EffectId;
  /** every change of `shots` saves the picture as a PNG called `file` */
  shots?: number;
  file?: string;
} & (
  | { kind: 'fvc'; seed: number; ink: string; className?: string; label: string }
  /** with `body` and `dust` the cells are solid, for a coloured ground */
  | { kind: 'word'; seed: number; ink: string; text: string; species: SpeciesId; body?: string; dust?: string; className?: string; label: string }
  /** `plant`: a click drops a cell; every change of `drops` drops one somewhere */
  | { kind: 'dish'; seed: number; ink: string; species: SpeciesId; plant?: boolean; drops?: number; className?: string; label: string }
  | { kind: 'cover'; seed: number; species: SpeciesId; body: string; dust: string; ink?: string; className?: string }
);

export function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * A growing culture on a canvas. 'fvc' and 'word' grow into letters, 'dish' is an open plate you
 * plant on, 'cover' is one species seen close. `ink` puts the tracking on top. The pointer pushes
 * cells aside and the music (when playing) drives them. Reduced motion: one still, fully grown. Off screen: paused.
 */
export function CultureCanvas(p: Props) {
  const box = useRef<HTMLDivElement>(null);
  const gl = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(box);
  const running = useRef(false);
  const wake = useRef<() => void>(() => {});
  const { kind, seed, effect = 'none', shots = 0, file = 'fvc' } = p;
  const fx = useRef<EffectId>(effect);
  const redraw = useRef<() => void>(() => {});
  const species = p.kind === 'fvc' ? 'rod' : p.species;
  const text = p.kind === 'word' ? p.text : '';
  const plant = p.kind === 'dish' && !!p.plant;
  const drops = p.kind === 'dish' ? (p.drops ?? 0) : 0;
  const planter = useRef<(x?: number, y?: number) => void>(() => {});
  const solid = p.kind === 'cover' || (p.kind === 'word' && !!p.body);
  const body = ('body' in p && p.body) || '#F7F7F5';
  const dust = ('dust' in p && p.dust) || '#F7F7F5';
  const ink = p.ink ?? '';

  useEffect(() => {
    running.current = inView && !reduce;
    if (running.current) wake.current();
  }, [inView, reduce]);

  useEffect(() => {
    const el = box.current;
    const cv = gl.current;
    if (!el || !cv) return;
    const dark = kind !== 'cover';
    let gone = false;
    const paint = () => {
      view?.draw(dpr, c.drive, fx.current);
      // folded pictures have no boxes to draw
      if (fx.current === 'mirror') over.current?.getContext('2d')?.clearRect(0, 0, w * dpr, h * dpr);
      else track?.draw(w, h, dpr);
    };
    redraw.current = paint;
    const look: Look = !solid
      ? { body: rgb(body), dust: rgb(dust), fill: 0.07, rim: 0.3, grain: 0.95, per: 96 }
      : { body: rgb(body), dust: rgb(dust), fill: 1, rim: 0, grain: 0.95, per: dark ? 22 : 150 };
    let c: Culture;
    let view: CultureView | null = null;
    let track: TrackView | null = null;
    let raf = 0;
    let last = 0;
    let drive = 0;
    let w = 0;
    let h = 0;
    let dpr = 1;

    const build = async () => {
      if (kind === 'word') await document.fonts.load('900 100px Archivo', text);
      if (gone) return;
      w = el.clientWidth;
      h = el.clientHeight;
      if (!w || !h) return;
      dpr = Math.min(dark ? 2 : 1.5, devicePixelRatio || 1);
      if (dark) {
        // keep cells about the same size on screen, but never more than the CPU likes
        const hh0 = Math.max(52, Math.min(74, h / 11.4));
        const hh = w >= h * 0.95 ? hh0 : Math.max(96, h / 9);
        const hw = (hh * w) / h;
        if (kind === 'dish') {
          // planted plates start with one cell and have food nearly to the edge
          const food = plant ? (x: number, y: number) => Math.max(Math.abs(x) - hw * 0.95, Math.abs(y) - hh * 0.95) : dishFood(Math.min(hw, hh) * 0.82, seed);
          c = new Culture({ seed, species, food, hw, hh, max: 1500, founders: plant ? 1 : 3 });
          c.run(plant ? 1 : 3);
        } else if (kind === 'word') {
          const W = layWord(text, hw, hh);
          c = new Culture({ seed, species, food: W.food, hw: hw * W.zoom, hh: hh * W.zoom, max: 1900, founders: 6 + text.length * 5, swimmers: 10, cycle: true });
          c.run(3);
        } else {
          c = new Culture({ seed, species, food: fvcFood(hw * 1.8, hh * 1.42), hw, hh, max: 1500, founders: 24, swimmers: 14, cycle: true });
          c.run(3.5);
        }
      } else {
        c = coverCulture(seed, species, w / h);
        c.run(9);
      }
      if (reduce) c.run(kind === 'fvc' ? 26 : 14);
      for (const k of [cv, over.current]) {
        if (!k) continue;
        k.width = Math.round(w * dpr);
        k.height = Math.round(h * dpr);
      }
      view?.destroy();
      view = CultureView.create(cv, c, look);
      // the counts would cover a small banner
      const tiny = kind === 'word' && w < 480 && w > h * 1.5;
      const g = ink && !tiny ? over.current?.getContext('2d') : null;
      if (!g) over.current?.getContext('2d')?.clearRect(0, 0, w * dpr, h * dpr);
      track = g ? new TrackView(g, c, ink, getComputedStyle(document.documentElement).getPropertyValue('--fvc-font-mono') || 'monospace') : null;
      paint();
      if (running.current) wake.current();
    };

    const frame = (now: number) => {
      raf = 0;
      if (!running.current || !view) return;
      const dt = Math.min(0.034, (now - last) / 1000 || 0.016);
      last = now;
      c.drive += (drive - c.drive) * 0.25;
      c.step(dt);
      paint();
      raf = requestAnimationFrame(frame);
    };
    wake.current = () => {
      if (raf || !view) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    void build();
    let to: ReturnType<typeof setTimeout>;
    const ro = new ResizeObserver(() => {
      // phones resize the height while scrolling; only a new width or a big change regrows
      if (el.clientWidth === w && Math.abs(el.clientHeight - h) < 120) return;
      clearTimeout(to);
      to = setTimeout(() => void build(), 200);
    });
    ro.observe(el);
    const off = subscribeLevels((l) => (drive = l.bass));
    const area = el.parentElement ?? el;
    const move = (e: PointerEvent) => {
      if (!c) return;
      const r = el.getBoundingClientRect();
      c.poke.x = ((e.clientX - r.left) / r.width) * 2 * c.o.hw - c.o.hw;
      c.poke.y = ((e.clientY - r.top) / r.height) * 2 * c.o.hh - c.o.hh;
      c.poke.on = !plant;
    };
    const down = (e: PointerEvent) => {
      if (!plant || !c) return;
      move(e);
      planter.current(c.poke.x, c.poke.y);
    };
    planter.current = (x, y) => {
      if (!c) return;
      const a = Math.random() * 6.283;
      const r = Math.sqrt(Math.random()) * Math.min(c.o.hw, c.o.hh) * 0.65;
      c.plant(x ?? Math.cos(a) * r, y ?? Math.sin(a) * r);
      if (reduce) c.run(8);
      paint();
    };
    const leave = () => {
      if (c) c.poke.on = false;
    };
    area.addEventListener('pointermove', move);
    area.addEventListener('pointerleave', leave);
    el.addEventListener('pointerdown', down);
    return () => {
      gone = true;
      planter.current = () => {};
      redraw.current = () => {};
      cancelAnimationFrame(raf);
      clearTimeout(to);
      ro.disconnect();
      off();
      area.removeEventListener('pointermove', move);
      area.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointerdown', down);
      view?.destroy();
      wake.current = () => {};
    };
  }, [kind, seed, species, solid, body, dust, ink, text, plant, reduce]);

  useEffect(() => {
    fx.current = effect;
    redraw.current();
  }, [effect]);

  useEffect(() => {
    const cv = gl.current;
    if (!shots || !cv) return;
    redraw.current(); // the drawing buffer is only readable right after a draw
    const out = document.createElement('canvas');
    out.width = cv.width;
    out.height = cv.height;
    const g = out.getContext('2d')!;
    for (let el: HTMLElement | null = box.current; el; el = el.parentElement) {
      const bg = getComputedStyle(el).backgroundColor;
      if (bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') continue;
      g.fillStyle = bg;
      g.fillRect(0, 0, out.width, out.height);
      break;
    }
    g.drawImage(cv, 0, 0);
    if (over.current) g.drawImage(over.current, 0, 0);
    out.toBlob((b) => b && download(`${file}.png`, b));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one picture per press
  }, [shots]);

  useEffect(() => {
    if (drops) planter.current();
  }, [drops]);

  return (
    <div ref={box} className={p.className} style={{ position: 'absolute', inset: 0, cursor: plant ? 'crosshair' : undefined }} role={p.kind === 'cover' ? undefined : 'img'} aria-label={p.kind === 'cover' ? undefined : p.label}>
      <canvas ref={gl} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      {ink && <canvas ref={over} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />}
    </div>
  );
}
