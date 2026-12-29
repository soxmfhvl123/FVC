/**
 * A culture: bacteria that really grow. Every cell is a rod with a position, a heading and a
 * length; it creeps along its own axis, grows, divides, and is pushed by its neighbours.
 * Pure and seeded (same seed + same steps = same colony), so the build can run it for stills.
 * Units: a cell of the plain species is 2 wide.
 */
export type SpeciesId =
  | 'rod' | 'coccus' | 'vibrio' | 'spirillum' | 'chain' | 'filament'
  | 'square' | 'star' | 'ring' | 'fork' | 'club' | 'comet' | 'pili' | 'spring';
export type Shape = 'capsule' | 'square' | 'star' | 'fork' | 'ring' | 'club';

export interface Species {
  /** radius */
  r: number;
  /** half-length at which a cell divides (0 = round) */
  divide: number;
  /** doublings per second when there is room */
  growth: number;
  /** creep speed along the axis, units per second */
  creep: number;
  /** comma curve of the body */
  bend: number;
  /** corkscrew amplitude */
  wave: number;
  /** pinches along the body, 0–1 */
  bead: number;
  /** corkscrew turns, radians per unit (1.25 when absent) */
  freq?: number;
  /** outline of the body; the simulation always sees a capsule */
  shape?: Shape;
  /** length of a whipping tail */
  tail?: number;
  /** length of the hairs all round */
  hair?: number;
}

export const SPECIES: Record<SpeciesId, Species> = {
  rod: { r: 1, divide: 3.4, growth: 0.5, creep: 5, bend: 0, wave: 0, bead: 0 },
  coccus: { r: 1.9, divide: 1.7, growth: 0.34, creep: 1.5, bend: 0, wave: 0, bead: 0 },
  vibrio: { r: 1.25, divide: 4, growth: 0.36, creep: 5, bend: 1.5, wave: 0, bead: 0 },
  spirillum: { r: 0.75, divide: 8, growth: 0.36, creep: 9, bend: 0, wave: 1.15, bead: 0 },
  chain: { r: 1.35, divide: 9.5, growth: 0.36, creep: 3, bend: 0, wave: 0, bead: 1 },
  filament: { r: 0.8, divide: 13, growth: 0.4, creep: 7, bend: 1.2, wave: 0, bead: 0 },
  square: { r: 1.9, divide: 2.6, growth: 0.36, creep: 1.5, bend: 0, wave: 0, bead: 0, shape: 'square' },
  star: { r: 2.1, divide: 1.5, growth: 0.36, creep: 2, bend: 0, wave: 0, bead: 0, shape: 'star' },
  ring: { r: 2.1, divide: 2.2, growth: 0.36, creep: 2, bend: 0, wave: 0, bead: 0, shape: 'ring' },
  fork: { r: 1.25, divide: 5, growth: 0.36, creep: 4, bend: 0, wave: 0, bead: 0, shape: 'fork' },
  club: { r: 1.3, divide: 4.4, growth: 0.36, creep: 4, bend: 0, wave: 0, bead: 0, shape: 'club' },
  comet: { r: 1.2, divide: 2.6, growth: 0.34, creep: 11, bend: 0, wave: 0, bead: 0, tail: 9 },
  pili: { r: 2.4, divide: 3.6, growth: 0.32, creep: 2, bend: 0, wave: 0, bead: 0, hair: 1.5 },
  spring: { r: 0.8, divide: 8, growth: 0.36, creep: 8, bend: 0, wave: 1.7, bead: 0, freq: 2.2 },
};

/** Signed distance to where the food is: negative = food. */
export type Food = (x: number, y: number) => number;

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const segDist = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
};

/** The letters F, V, C as food, in a row (landscape) or stacked (portrait), centred on 0,0. */
export function fvcFood(w: number, h: number): Food {
  const row = w >= h * 0.95;
  // one letter box is 0.86 × 1; stroke is a fat 0.27
  const gap = 0.18;
  const lw = 0.86;
  const size = row ? Math.min(w / (3 * lw + 2 * gap), h) : Math.min(w / lw, h / (3 + 2 * gap));
  const k = 0.135;
  const F = (x: number, y: number) =>
    Math.min(segDist(x, y, -0.27, -0.365, -0.27, 0.365), segDist(x, y, -0.27, -0.365, 0.28, -0.365), segDist(x, y, -0.27, 0.03, 0.18, 0.03)) - k;
  const V = (x: number, y: number) => Math.min(segDist(x, y, -0.3, -0.365, 0, 0.365), segDist(x, y, 0.3, -0.365, 0, 0.365)) - k;
  const C = (x: number, y: number) => {
    const a = Math.atan2(y, x);
    const open = 0.72;
    if (Math.abs(a) > open) return Math.abs(Math.hypot(x, y) - 0.365) - k;
    const s = Math.sign(a) || 1;
    return Math.hypot(x - 0.365 * Math.cos(open), y - 0.365 * Math.sin(open) * s) - k;
  };
  const letters = [F, V, C];
  const pitch = (row ? lw + gap : 1 + gap) * size;
  return (x, y) => {
    let d = Infinity;
    for (let i = 0; i < 3; i++) {
      const o = (i - 1) * pitch;
      d = Math.min(d, letters[i]((x - (row ? o : 0)) / size, (y - (row ? 0 : o)) / size) * size);
    }
    return d;
  };
}

/** A round, slightly uneven patch of food. */
export function dishFood(radius: number, seed: number): Food {
  const p = rng(seed)() * 6.283;
  return (x, y) => {
    const a = Math.atan2(y, x);
    return Math.hypot(x, y) - radius * (1 + 0.12 * Math.sin(3 * a + p) + 0.07 * Math.sin(5 * a - p));
  };
}

export interface CultureOptions {
  seed: number;
  species: SpeciesId;
  food: Food;
  /** half-extent of the view */
  hw: number;
  hh: number;
  max: number;
  founders: number;
  /** free swimmers passing through */
  swimmers?: number;
  /** when full, swim apart and start again */
  cycle?: boolean;
}

const COL = 8; // hash cell

export class Culture {
  n = 0;
  readonly sp: Species;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly a: Float32Array;
  /** half-length of the axis */
  readonly l: Float32Array;
  /** per-cell constant 0–1 */
  readonly id: Float32Array;
  /** seconds since the last division */
  readonly age: Float32Array;
  /** which founder it descends from */
  readonly line: Uint8Array;
  /** 1 = free swimmer */
  readonly free: Uint8Array;
  private readonly press: Float32Array;
  private readonly goal: Float32Array;
  private readonly rand: () => number;
  private head = new Int32Array(0);
  private next: Int32Array;
  private gw: number;
  private gh: number;
  t = 0;
  phase: 'grow' | 'hold' | 'leave' = 'grow';
  private since = 0;
  private still = 0;
  private lastN = 0;
  /** outside push (the pointer): position and strength */
  poke = { x: 0, y: 0, on: false };
  /** 0–1, from the music: more creep, faster growth */
  drive = 0;

  readonly o: CultureOptions;

  constructor(o: CultureOptions) {
    this.o = o;
    this.sp = SPECIES[o.species];
    const m = o.max + 64;
    this.x = new Float32Array(m);
    this.y = new Float32Array(m);
    this.a = new Float32Array(m);
    this.l = new Float32Array(m);
    this.id = new Float32Array(m);
    this.age = new Float32Array(m);
    this.line = new Uint8Array(m);
    this.free = new Uint8Array(m);
    this.press = new Float32Array(m);
    this.goal = new Float32Array(m);
    this.next = new Int32Array(m);
    this.rand = rng(o.seed);
    this.gw = Math.ceil((o.hw * 2 + 60) / COL);
    this.gh = Math.ceil((o.hh * 2 + 60) / COL);
    this.head = new Int32Array(this.gw * this.gh);
    this.sow(o.founders);
    for (let i = 0; i < (o.swimmers ?? 0); i++) this.addSwimmer(true);
  }

  private add(x: number, y: number, a: number, l: number, free = 0) {
    if (this.n >= this.x.length) return -1;
    const i = this.n++;
    this.x[i] = x;
    this.y[i] = y;
    this.a[i] = a;
    this.l[i] = l;
    this.id[i] = this.rand();
    this.age[i] = 0;
    this.free[i] = free;
    this.line[i] = i & 255;
    this.goal[i] = this.sp.divide * (0.85 + this.rand() * 0.3);
    return i;
  }

  private sow(k: number) {
    // best of a few tries each, so founders land spread out and no corner stays empty
    const from = this.n;
    const gap2 = (this.o.hw * this.o.hh) / (k * 5);
    for (let tries = 0; k > 0 && tries < 4000; tries++) {
      const x = (this.rand() * 2 - 1) * this.o.hw;
      const y = (this.rand() * 2 - 1) * this.o.hh;
      if (this.o.food(x, y) > -this.sp.r * 2) continue;
      let close = false;
      if (tries < 1500) for (let i = from; i < this.n; i++) if ((this.x[i] - x) ** 2 + (this.y[i] - y) ** 2 < gap2) close = true;
      if (close) continue;
      this.add(x, y, this.rand() * 6.283, this.sp.divide * 0.5);
      k--;
    }
  }

  /** Drop one cell on the food (a click on the dish); a full or resting culture grows again. */
  plant(x: number, y: number) {
    if (this.o.food(x, y) > 0) return;
    this.add(x, y, this.rand() * 6.283, this.sp.divide * 0.5);
    this.phase = 'grow';
    this.since = this.still = this.lastN = 0;
  }

  private addSwimmer(anywhere = false) {
    const { hw, hh } = this.o;
    const side = this.rand() < 0.5 ? -1 : 1;
    const x = anywhere ? (this.rand() * 2 - 1) * hw : side * (hw + 8);
    const y = (this.rand() * 2 - 1) * hh * 0.75;
    this.add(x, y, anywhere ? this.rand() * 6.283 : side > 0 ? 3.14 : 0, this.sp.divide * 0.55, 1);
  }

  private kill(i: number) {
    const j = --this.n;
    if (i === j) return;
    for (const f of [this.x, this.y, this.a, this.l, this.id, this.age, this.goal, this.press]) f[i] = f[j];
    this.free[i] = this.free[j];
    this.line[i] = this.line[j];
  }

  /** Run ahead by `sec` seconds (stills, reduced motion). */
  run(sec: number, dt = 1 / 30) {
    for (let t = 0; t < sec; t += dt) this.step(dt);
    return this;
  }

  step(dt: number) {
    this.t += dt;
    this.since += dt;
    const { sp, o, x, y, a, l, press, free, age } = this;
    const leaving = this.phase === 'leave';
    const drive = 1 + this.drive * 1.6;

    // ---- move, turn, feed
    for (let i = this.n - 1; i >= 0; i--) {
      const swim = free[i] || leaving;
      const w = this.id[i] * 6.283;
      age[i] += dt;
      let v = sp.creep * drive * (Math.sin(this.t * 0.5 + w * 7) > 0 ? 1 : -1);
      let turn = Math.sin(this.t * (0.9 + this.id[i]) + w) * 0.5 + (this.rand() - 0.5) * 3;
      if (swim) {
        const go = leaving ? Math.min(1, Math.max(0, this.since - this.id[i] * 2.5)) : 1;
        v = (13 + this.id[i] * 14) * drive * go + v * (1 - go);
        turn = Math.sin(this.t * 1.7 + w * 3) * 1.6 + (this.rand() < dt * 0.35 ? (this.rand() - 0.5) * 60 : 0);
        // swimmers keep clear of the top and bottom edges, where the page has its text
        if (!leaving && Math.abs(y[i]) > o.hh * 0.78) turn += Math.sin((y[i] > 0 ? -1.571 : 1.571) - a[i]) * 4;
        if (leaving) turn += Math.sin(Math.atan2(y[i], x[i]) - a[i]) * 2.2; // outward
      }
      a[i] += turn * dt;
      x[i] += Math.cos(a[i]) * v * dt;
      y[i] += Math.sin(a[i]) * v * dt;

      if (this.poke.on) {
        const dx = x[i] - this.poke.x;
        const dy = y[i] - this.poke.y;
        const d = Math.hypot(dx, dy) || 1;
        const R = 15;
        if (d < R) {
          const f = ((R - d) / R) * 70 * dt;
          x[i] += (dx / d) * f;
          y[i] += (dy / d) * f;
        }
      }

      if (!swim) {
        const f = o.food(x[i], y[i]);
        if (f > -sp.r) {
          const e = 0.5;
          const gx = o.food(x[i] + e, y[i]) - o.food(x[i] - e, y[i]);
          const gy = o.food(x[i], y[i] + e) - o.food(x[i], y[i] - e);
          const pull = Math.min(f + sp.r, 6) * Math.min(1, 7 * dt);
          x[i] -= gx * pull;
          y[i] -= gy * pull;
        }
        if (f < 0 && press[i] < 0.5 * sp.r && this.phase === 'grow') l[i] += (l[i] + sp.r) * sp.growth * drive * (0.7 + this.id[i] * 0.6) * dt;
        if (l[i] > this.goal[i] && this.n < o.max) {
          // divide: two half cells, end to end
          const q = (l[i] - sp.r) / 2;
          const half = Math.max(0, q);
          const off = half + sp.r * 0.95;
          const cx = Math.cos(a[i]) * off;
          const cy = Math.sin(a[i]) * off;
          const j = this.add(x[i] + cx, y[i] + cy, a[i] + (this.rand() - 0.5) * 0.35, half);
          if (j >= 0) {
            this.line[j] = this.line[i];
            x[i] -= cx;
            y[i] -= cy;
            l[i] = half;
            age[i] = 0;
          }
        }
      }
      press[i] *= 0.8;
      if (Math.abs(x[i]) > o.hw + 14 || Math.abs(y[i]) > o.hh + 14) {
        const wasFree = free[i];
        this.kill(i);
        if (wasFree && !leaving && this.countFree() < (o.swimmers ?? 0)) this.addSwimmer();
      }
    }

    this.collide();

    // ---- life cycle
    let settled = 0;
    for (let i = 0; i < this.n; i++) if (!free[i]) settled++;
    if (this.phase === 'grow') {
      this.still = settled > this.lastN * 1.004 ? 0 : this.still + dt;
      if (this.still === 0) this.lastN = settled;
      if (this.since > 6 && (this.since > 17 || this.still > 2.5 || settled >= o.max - 40)) this.enter('hold');
    } else if (this.phase === 'hold' && o.cycle && this.since > 10) this.enter('leave');
    else if (this.phase === 'leave' && this.since > 9) {
      this.lastN = 0;
      this.sow(o.founders);
      this.enter('grow');
      while (this.countFree() < (o.swimmers ?? 0)) this.addSwimmer();
    }
  }

  private countFree() {
    let k = 0;
    for (let i = 0; i < this.n; i++) k += this.free[i];
    return k;
  }

  private enter(p: Culture['phase']) {
    if (p === 'grow') for (let i = 0; i < this.n - this.o.founders; i++) this.free[i] = 1; // stragglers swim on
    this.phase = p;
    this.since = 0;
    this.still = 0;
  }

  /** Push overlapping rods apart (and turn them), neighbours found on a grid. */
  private collide() {
    const { x, y, a, l, press, head, next, gw, gh, sp, n } = this;
    const ox = this.o.hw + 30;
    const oy = this.o.hh + 30;
    // long species are hashed by several beads worth of reach
    const reach = Math.ceil((sp.divide * 2.3 + sp.r * 2) / COL);
    head.fill(-1);
    for (let i = 0; i < n; i++) {
      const c = Math.max(0, Math.min(gw - 1, ((x[i] + ox) / COL) | 0)) + gw * Math.max(0, Math.min(gh - 1, ((y[i] + oy) / COL) | 0));
      next[i] = head[c];
      head[c] = i;
    }
    const D = sp.r * 2;
    for (let i = 0; i < n; i++) {
      const cx = Math.max(0, Math.min(gw - 1, ((x[i] + ox) / COL) | 0));
      const cy = Math.max(0, Math.min(gh - 1, ((y[i] + oy) / COL) | 0));
      for (let gy = Math.max(0, cy - reach); gy <= Math.min(gh - 1, cy + reach); gy++)
        for (let gx = Math.max(0, cx - reach); gx <= Math.min(gw - 1, cx + reach); gx++)
          for (let j = head[gy * gw + gx]; j >= 0; j = next[j]) {
            if (j <= i) continue;
            const rx = x[j] - x[i];
            const ry = y[j] - y[i];
            const far = l[i] + l[j] + D;
            if (rx * rx + ry * ry > far * far) continue;
            // closest points of the two axes
            const ux = Math.cos(a[i]);
            const uy = Math.sin(a[i]);
            const vx = Math.cos(a[j]);
            const vy = Math.sin(a[j]);
            const b = ux * vx + uy * vy;
            const d1 = ux * rx + uy * ry;
            const d2 = vx * rx + vy * ry;
            const den = 1 - b * b;
            let s = den > 1e-4 ? (d1 - b * d2) / den : d1 / 2;
            s = Math.max(-l[i], Math.min(l[i], s));
            let q = s * b - d2;
            q = Math.max(-l[j], Math.min(l[j], q));
            s = Math.max(-l[i], Math.min(l[i], q * b + d1));
            const px = rx + vx * q - ux * s;
            const py = ry + vy * q - uy * s;
            const d = Math.hypot(px, py) || 1e-3;
            if (d >= D) continue;
            const ov = (D - d) * 0.42;
            const nx = px / d;
            const ny = py / d;
            const Li = l[i] + sp.r;
            const Lj = l[j] + sp.r;
            const fi = Lj / (Li + Lj);
            x[i] -= nx * ov * fi;
            y[i] -= ny * ov * fi;
            x[j] += nx * ov * (1 - fi);
            y[j] += ny * ov * (1 - fi);
            a[i] -= Math.max(-0.12, Math.min(0.12, ((ux * ny - uy * nx) * s * ov) / (Li * Li)));
            a[j] += Math.max(-0.12, Math.min(0.12, ((vx * ny - vy * nx) * q * ov) / (Lj * Lj)));
            press[i] += ov * 0.35;
            press[j] += ov * 0.35;
          }
    }
  }
}

/* ---------- blob tracking ---------- */

export interface Blob {
  id: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  /** cells inside */
  n: number;
  free: boolean;
  /** where it has been (free swimmers) */
  trail: number[];
}

/** Finds the colonies (connected cells on a coarse grid) and keeps their numbers over time. */
export class Tracker {
  blobs: Blob[] = [];
  private serial = 0;
  /** grid step */
  readonly g = 3;

  update(c: Culture): Blob[] {
    const { hw, hh } = c.o;
    const W = Math.ceil((hw * 2) / this.g) + 2;
    const H = Math.ceil((hh * 2) / this.g) + 2;
    const grid = new Int32Array(W * H);
    const at = (x: number, y: number) => {
      const i = Math.floor((x + hw) / this.g) + 1;
      const j = Math.floor((y + hh) / this.g) + 1;
      return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i;
    };
    for (let i = 0; i < c.n; i++) {
      if (c.free[i]) continue;
      const k = Math.max(1, Math.ceil(c.l[i] / this.g));
      for (let q = -k; q <= k; q++) {
        const p = at(c.x[i] + (Math.cos(c.a[i]) * c.l[i] * q) / k, c.y[i] + (Math.sin(c.a[i]) * c.l[i] * q) / k);
        if (p >= 0) grid[p] = -1;
      }
    }
    const found: Blob[] = [];
    const stack: number[] = [];
    for (let s = 0; s < grid.length; s++) {
      if (grid[s] !== -1) continue;
      const id = found.length + 1;
      found.push({ id: 0, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, cx: 0, cy: 0, n: 0, free: false, trail: [] });
      grid[s] = id;
      stack.push(s);
      while (stack.length) {
        const p = stack.pop()!;
        const i = p % W;
        for (const q of [i > 0 ? p - 1 : -1, i < W - 1 ? p + 1 : -1, p - W, p + W])
          if (q >= 0 && q < grid.length && grid[q] === -1) {
            grid[q] = id;
            stack.push(q);
          }
      }
    }
    const R = c.sp.r + c.sp.wave + c.sp.bend * 0.5;
    const grow = (b: Blob, i: number) => {
      const ex = Math.abs(Math.cos(c.a[i])) * c.l[i] + R;
      const ey = Math.abs(Math.sin(c.a[i])) * c.l[i] + R;
      b.x0 = Math.min(b.x0, c.x[i] - ex);
      b.x1 = Math.max(b.x1, c.x[i] + ex);
      b.y0 = Math.min(b.y0, c.y[i] - ey);
      b.y1 = Math.max(b.y1, c.y[i] + ey);
      b.cx += c.x[i];
      b.cy += c.y[i];
      b.n++;
    };
    for (let i = 0; i < c.n; i++) {
      if (c.free[i]) {
        const b: Blob = { id: 0, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, cx: 0, cy: 0, n: 0, free: true, trail: [] };
        grow(b, i);
        found.push(b);
        continue;
      }
      const p = at(c.x[i], c.y[i]);
      if (p >= 0 && grid[p] > 0) grow(found[grid[p] - 1], i);
    }
    const live = found.filter((b) => b.n > 0).sort((p, q) => q.n - p.n);
    const old = [...this.blobs];
    for (const b of live) {
      b.cx /= b.n;
      b.cy /= b.n;
      let best = -1;
      let bd = b.free ? 9 : 14;
      old.forEach((o, k) => {
        const d = Math.hypot(o.cx - b.cx, o.cy - b.cy);
        if (o.free === b.free && d < bd) {
          bd = d;
          best = k;
        }
      });
      if (best >= 0) {
        const [o] = old.splice(best, 1);
        b.id = o.id;
        b.trail = o.trail;
      } else b.id = ++this.serial;
      if (b.free) {
        b.trail.push(b.cx, b.cy);
        if (b.trail.length > 90) b.trail.splice(0, 2);
      }
    }
    this.blobs = live;
    return live;
  }
}

/* ---------- covers ---------- */

export const COVER_VIEW = 30;
/** The colony on a cover: one species on a round patch, seen close up. `aspect` widens the view. */
export const coverCulture = (seed: number, species: SpeciesId, aspect = 1) =>
  new Culture({ seed, species, food: dishFood(COVER_VIEW * 0.78, seed), hw: COVER_VIEW * Math.max(1, aspect), hh: COVER_VIEW * Math.max(1, 1 / aspect), max: 420, founders: 3 });

/* ---------- stills ---------- */

/** Closed outline (species drawn filled) rather than an axis to stroke. */
export const isSolid = (sp: Species) => !!(sp.tail || sp.hair || sp.shape === 'square' || sp.shape === 'star' || sp.shape === 'club');
/** Stroke width that goes with culturePath. */
export const penWidth = (sp: Species) => (isSolid(sp) ? 0.3 : sp.r * (sp.shape === 'ring' ? 0.5 : sp.shape === 'fork' ? 1.4 : 1.8));

/** The lines of one cell in its own frame, for species that are not a plain stroked axis. */
function cellLines(sp: Species, l: number, id: number): number[][] {
  const { r } = sp;
  const oval = (r0: number, at = l, from = -l, n = 8) => {
    const p: number[] = [];
    for (let k = 0; k <= n; k++) p.push(at + r0 * Math.sin((k / n) * Math.PI), -r0 * Math.cos((k / n) * Math.PI));
    for (let k = 0; k <= n; k++) p.push(from - r0 * Math.sin((k / n) * Math.PI), r0 * Math.cos((k / n) * Math.PI));
    return [...p, p[0], p[1]];
  };
  if (sp.shape === 'square') {
    const X = l + r * 0.8;
    const Y = r * 0.8;
    return [[X, -Y, X, Y, -X, Y, -X, -Y, X, -Y]];
  }
  if (sp.shape === 'star') {
    const one = (at: number) => {
      const p: number[] = [];
      for (let k = 0; k <= 40; k++) {
        const a = (k / 40) * 6.2832;
        const q = r * (0.7 + 0.42 * Math.cos(5 * a + id * 6.283));
        p.push(at + q * Math.cos(a), q * Math.sin(a));
      }
      return p;
    };
    return l > 0.2 ? [one(-l), one(l)] : [one(0)];
  }
  if (sp.shape === 'ring') return [oval(r * 0.7)];
  if (sp.shape === 'fork') return [[-l, 0, l * 0.1, 0, l, r * 1.7], [l * 0.1, 0, l, -r * 1.7]];
  if (sp.shape === 'club') return [oval(r * 0.55), oval(r * 1.15, l, l)];
  const core = r * (sp.hair ? 0.6 : 0.9);
  const out = [oval(core)];
  if (sp.tail) {
    // out and back again, so that a filled path adds no area
    const p: number[] = [];
    for (let k = 0; k <= 18; k++) {
      const s = (k / 18) * sp.tail;
      p.push(-l - r * 0.8 - s, Math.min(1, s / 3) * Math.sin(s * 1.5 + id * 6.283));
    }
    const back: number[] = [];
    for (let k = p.length - 2; k >= 0; k -= 2) back.push(p[k], p[k + 1]);
    out.push([...p, ...back]);
  }
  if (sp.hair) {
    const n = Math.max(1, Math.round(l / 0.55));
    for (let k = -n; k <= n; k++) for (const s of [-1, 1]) out.push([(k / n) * l, s * core, (k / n) * l + 0.25 * Math.sin(k * 2.3 + id * 9), s * (core + sp.hair)]);
    for (let k = -3; k <= 3; k++)
      for (const s of [-1, 1]) {
        const a = k * 0.4;
        out.push([s * (l + core * Math.cos(a)), core * Math.sin(a), s * (l + (core + sp.hair) * Math.cos(a)), (core + sp.hair) * Math.sin(a)]);
      }
  }
  return out;
}

/** What culturePath reads: a whole culture, or cells laid out by hand. */
export type Cells = { sp: Species; n: number } & Record<'x' | 'y' | 'a' | 'l' | 'id', ArrayLike<number>>;

/** One cell on its own, lying along x at 0,0, as a path and the half-size it needs. */
export function singleCell(species: SpeciesId, id: number) {
  const sp = SPECIES[species];
  // short enough to read as one mark; two-star and long-thread cells are cut down
  const l = sp.shape === 'star' ? 0 : Math.min(3.2, sp.divide * 0.35);
  const reach = l + sp.r * 1.1 + (sp.hair ?? 0) + (sp.tail ?? 0) * 0.5;
  return { d: culturePath({ sp, n: 1, x: [0], y: [0], a: [0], l: [l], id: [id] }), reach };
}

/** One SVG path of a culture: stroke it `penWidth` wide with round caps, and fill it when `isSolid`. */
export function culturePath(c: Cells, only?: (i: number) => boolean): string {
  const { sp } = c;
  const f = (v: number) => v.toFixed(1);
  let d = '';
  for (let i = 0; i < c.n; i++) {
    if (only && !only(i)) continue;
    const ca = Math.cos(c.a[i]);
    const sa = Math.sin(c.a[i]);
    if (sp.shape || sp.tail || sp.hair) {
      for (const p of cellLines(sp, c.l[i], c.id[i])) for (let q = 0; q < p.length; q += 2) d += `${q ? 'L' : 'M'}${f(c.x[i] + ca * p[q] - sa * p[q + 1])} ${f(c.y[i] + sa * p[q] + ca * p[q + 1])}`;
      continue;
    }
    const k = sp.wave ? Math.ceil((c.l[i] * 3 * (sp.freq ?? 1.25)) / 1.25) + 2 : sp.bend ? 6 : 1;
    for (let q = 0; q <= k; q++) {
      const u = c.l[i] * ((2 * q) / k - 1);
      const v = centreline(sp, u, c.l[i], c.id[i]);
      d += `${q ? 'L' : 'M'}${f(c.x[i] + ca * u - sa * v)} ${f(c.y[i] + sa * u + ca * v)}`;
    }
    if (!c.l[i]) d += 'h.1';
  }
  return d;
}

/** Sideways offset of the body at `u` along its axis (same formula as the shader, at t = 0). */
export const centreline = (sp: Species, u: number, l: number, id: number) =>
  sp.bend * ((u * u) / ((l + sp.r) * (l + sp.r)) - 0.4) * (id > 0.5 ? 1 : -1) + sp.wave * Math.sin(u * (sp.freq ?? 1.25) + id * 6.283);
