'use client';

import { type Genome, germ2, pixelRing, toBox } from '@fvc/engine';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useInView, useReducedMotion } from '@/lib/hooks';

const U = 300 / 2.9; // body unit → 300 box

/**
 * A living germ: the engine redraws it every frame with the time (`germ2(..., { t })`), so the
 * body wobbles, squashes and leans, hairs sway, flagella swim and halos twinkle, all on the
 * germ's own pixel grid. It blinks now and then and its pupils follow the pointer (or wander).
 * Reduced motion or off screen: the plain still germ, pupils baked in, exactly as the engine draws it.
 */
export function LiveGerm({
  seed,
  genome,
  N,
  two,
  spot,
  ink,
  bg,
  label,
  className = 'lab-art',
}: {
  seed: number;
  genome: Genome;
  N: number;
  two: boolean;
  spot: string;
  ink: string;
  /** colour behind the germ (eye whites show it) */
  bg: string;
  label: string;
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref);
  const live = !reduce;
  const running = live && inView;
  const [clock, setClock] = useState(0);
  const G = useMemo(() => germ2(seed, genome, { N, two, livePupils: live, t: running ? clock : undefined }), [seed, genome, N, two, live, running, clock]);
  const cell = 300 / N;
  const snap = (v: number) => Math.round(v / cell) * cell;

  // pointer → gaze (-1..1), relative to the germ's own box
  const [gaze, setGaze] = useState<{ x: number; y: number } | null>(null);
  const [blink, setBlink] = useState(false);

  // the clock: a stepped frame rate keeps the bitmap feel (and the CPU calm on fine grids)
  useEffect(() => {
    if (!running) return;
    const fps = N > 140 ? 5 : N > 110 ? 7 : 10;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const tick = (now: number) => {
      acc += now - last;
      last = now;
      if (acc >= 1000 / fps) {
        const dt = acc;
        acc = 0;
        setClock((c) => c + dt / 1000);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, N]);

  useEffect(() => {
    const svg = ref.current;
    const area = svg?.closest('section, header') ?? svg;
    if (!svg || !area || !running) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const r = svg.getBoundingClientRect();
      let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      let y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      const m = Math.hypot(x, y);
      if (m > 1) {
        x /= m;
        y /= m;
      }
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setGaze({ x, y }));
    };
    const onLeave = () => setGaze(null);
    area.addEventListener('pointermove', onMove as EventListener);
    area.addEventListener('pointerleave', onLeave);
    return () => {
      area.removeEventListener('pointermove', onMove as EventListener);
      area.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf);
    };
  }, [running]);

  // blinks at uneven gaps, sometimes twice
  useEffect(() => {
    if (!running || !G.eyes.length) return;
    let to: ReturnType<typeof setTimeout>;
    let alive = true;
    const once = (then: () => void) => {
      setBlink(true);
      to = setTimeout(() => {
        setBlink(false);
        then();
      }, 130);
    };
    const loop = () => {
      to = setTimeout(() => {
        if (!alive) return;
        once(() => (Math.random() < 0.25 ? (to = setTimeout(() => once(loop), 160)) : loop()));
      }, 2200 + Math.random() * 3800);
    };
    loop();
    return () => {
      alive = false;
      clearTimeout(to);
      setBlink(false);
    };
  }, [running, G.eyes.length]);

  const look = gaze ?? { x: Math.sin(clock * 1.2) * 0.7, y: Math.cos(clock * 0.8) * 0.4 };

  const eyes = useMemo(
    () =>
      G.eyes.map((e, i) => {
        const cx = toBox(e.cx);
        const cy = toBox(e.cy);
        const r = e.r * U;
        // visible part of the white: under the lid, inside the circle
        let clip = '';
        if (e.lid) {
          const pts: string[] = [];
          for (let k = 0; k <= 16; k++) {
            const dx = -e.r + (2 * e.r * k) / 16;
            const lim = Math.sqrt(Math.max(0, e.r * e.r - dx * dx));
            const lidY = Math.min(lim, Math.max(-lim, e.lid.top + (e.lid.curve * dx * dx) / e.r));
            pts.push(`${(toBox(e.cx + dx)).toFixed(2)} ${toBox(e.cy + lidY).toFixed(2)}`);
          }
          for (let k = 16; k >= 0; k--) {
            const dx = -e.r + (2 * e.r * k) / 16;
            const lim = Math.sqrt(Math.max(0, e.r * e.r - dx * dx));
            pts.push(`${toBox(e.cx + dx).toFixed(2)} ${toBox(e.cy + lim).toFixed(2)}`);
          }
          clip = `M${pts.join('L')}Z`;
        }
        return {
          id: `lg-${i}`,
          cx,
          cy,
          r,
          clip,
          spiral: !!e.spiral,
          pupil: pixelRing(e.pr * U, 0, cell),
          px: toBox(e.cx + e.px),
          py: toBox(e.cy + e.py),
          travel: Math.max(0, (e.r - e.pr) * U - cell),
          lid: pixelRing(r, 0, cell),
        };
      }),
    [G.eyes, cell],
  );

  const key = `${seed}-${G.code}-${N}`;
  return (
    <svg ref={ref} viewBox="0 0 300 300" role="img" aria-label={label} className={className}>
      <g key={key}>
        {G.spot && <path d={G.spot} fill={spot} />}
        <path d={G.ink} fill={ink} />
        {/* overlays ride the body's lean and squash */}
        <g transform={`translate(150 150) rotate(${(G.motion.rot * 180) / Math.PI}) scale(${G.motion.sx} ${G.motion.sy}) translate(-150 -150)`}>
          {live && (
            <>
              <defs>
                {eyes.map((e) => (
                  <clipPath key={e.id} id={`${key}-${e.id}`}>
                    {e.clip ? <path d={e.clip} /> : <circle cx={e.cx} cy={e.cy} r={e.r} />}
                  </clipPath>
                ))}
              </defs>
              {eyes.map((e) =>
                e.spiral ? null : (
                  <g key={e.id} clipPath={`url(#${key}-${e.id})`}>
                    <path d={e.pupil} fill={ink} transform={`translate(${snap(e.px + look.x * e.travel)} ${snap(e.py + look.y * e.travel)})`} />
                  </g>
                ),
              )}
              {blink &&
                eyes.map((e) => (
                  <g key={`b-${e.id}`}>
                    <path d={e.lid} fill={bg} transform={`translate(${e.cx} ${e.cy})`} />
                    <rect x={snap(e.cx - e.r)} y={snap(e.cy - cell)} width={snap(e.r * 2)} height={Math.max(cell * 2, 2)} fill={ink} />
                  </g>
                ))}
            </>
          )}
        </g>
      </g>
    </svg>
  );
}
