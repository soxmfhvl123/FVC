import { type Blob, type Culture, Tracker } from '@/lib/culture';

/**
 * Draws a Culture as a microscope sees it (WebGL2, no dependencies): each body is a lit edge
 * around a faint inside, filled with a few dozen drifting particles; some particles leak out.
 */
export interface Look {
  /** r,g,b 0–1 */
  body: [number, number, number];
  dust: [number, number, number];
  /** opacity of the inside, the edge, the particles */
  fill: number;
  rim: number;
  grain: number;
  /** particles per cell */
  per: number;
}

const COMMON = `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D uCells;
uniform vec2 uView;      // half-extent, world units
uniform float uT, uR, uBend, uWave, uBead, uPx, uDrive;
vec4 cellA(int i){ return texelFetch(uCells, ivec2(i % 128, (i / 128) * 2), 0); }
vec4 cellB(int i){ return texelFetch(uCells, ivec2(i % 128, (i / 128) * 2 + 1), 0); }
float mid(float u, float l, float id){
  float s = id > .5 ? 1. : -1.;
  float w = uWave * sin(u * 1.25 + id * 6.283 - uT * 5.);
  return uBend * (u*u/((l+uR)*(l+uR)) - .4) * s + w;
}
float h1(uint n){ n = (n << 13U) ^ n; n = n * (n * n * 15731U + 789221U) + 1376312589U; return float(n & 0x7fffffffU) / 2147483647.; }
`;

const BODY_VS = `${COMMON}
out vec2 vP; flat out vec4 vC;
void main(){
  vec4 A = cellA(gl_InstanceID), B = cellB(gl_InstanceID);
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2. - 1.;
  float pad = uR + 1.6 + uWave + uBend;
  vP = q * vec2(A.w + uR + 1.6, pad);
  float c = cos(A.z), s = sin(A.z);
  vec2 w = A.xy + vec2(c*vP.x - s*vP.y, s*vP.x + c*vP.y);
  vC = vec4(A.w, B.x, B.y, B.z);
  gl_Position = vec4(w.x / uView.x, -w.y / uView.y, 0, 1);
}`;
const BODY_FS = `${COMMON}
in vec2 vP; flat in vec4 vC; out vec4 o;
uniform vec3 uBody; uniform float uFill, uRim;
void main(){
  float l = vC.x, id = vC.y;
  float u = clamp(vP.x, -l, l);
  vec2 d = vP - vec2(u, mid(u, l, id));
  float waist = l > uR ? .16 * smoothstep(uR * 1.3, 0., abs(u)) * smoothstep(.55, 1., vC.w) : 0.;
  float beads = uBead * .2 * (1. - abs(cos(u / uR * 1.5708)));
  float r = uR * (.93 - waist - beads);
  float sd = length(d) - r;
  float blur = uPx * (.7 + vC.z * 1.6);
  float in_ = 1. - smoothstep(-blur, blur, sd);
  float rim = in_ * smoothstep(-r * .62, -r * .05, sd);
  float a = uFill * in_ + uRim * rim * (1. - vC.z * .45);
  if (a < .004) discard;
  o = vec4(uBody, min(a, 1.));
}`;
const DOT_VS = `${COMMON}
uniform int uPer; uniform float uDot;
out float vA;
void main(){
  int c = gl_VertexID / uPer, k = gl_VertexID % uPer;
  vec4 A = cellA(c), B = cellB(c);
  uint n = uint(int(B.x * 65535.) * 131 + k * 7919);
  float a = h1(n), b = h1(n + 17U), e = h1(n + 41U), f = h1(n + 97U);
  // stream round inside the body
  float L = A.w + uR * .75;
  float u = L * sin(uT * (.25 + a * .7) + b * 6.283);
  float half_ = sqrt(max(0., 1. - pow(max(0., abs(u) - A.w) / uR, 2.))) * uR * .82;
  float v = half_ * sin(uT * (.4 + b) + a * 40.) + mid(clamp(u, -A.w, A.w), A.w, B.x);
  vec2 p = A.xy + vec2(cos(A.z) * u - sin(A.z) * v, sin(A.z) * u + cos(A.z) * v);
  vA = .35 + .65 * e;
  // a third leak out and wander off, thinning as they go
  if (k % 3 == 0) {
    float life = fract(uT * (.06 + .1 * e) + f);
    float ang = f * 40. + sin(uT * .6 + a * 9.) * 1.3;
    float far = life * (1.5 + 34. * a * a * a) * (1. + uDrive);
    p += far * vec2(cos(ang), sin(ang)) + .8 * vec2(sin(uT * 2. + b * 9.), cos(uT * 1.7 + a * 9.)) * life;
    vA *= 1. - life * life;
  }
  gl_Position = vec4(p.x / uView.x, -p.y / uView.y, 0, 1);
  gl_PointSize = uDot * (.55 + 1.1 * f * f);
}`;
const DOT_FS = `#version 300 es
precision highp float; in float vA; out vec4 o; uniform vec3 uDust; uniform float uGrain;
void main(){ vec2 q = gl_PointCoord * 2. - 1.; if (dot(q, q) > 1.) discard; o = vec4(uDust, vA * uGrain); }`;

const UNIFORMS = ['uCells', 'uView', 'uT', 'uR', 'uBend', 'uWave', 'uBead', 'uPx', 'uDrive', 'uBody', 'uFill', 'uRim', 'uPer', 'uDot', 'uDust', 'uGrain'] as const;
type Prog = { p: WebGLProgram; u: Partial<Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>> };

export class CultureView {
  private readonly body: Prog;
  private readonly dot: Prog;
  private readonly tex: WebGLTexture;
  private data: Float32Array;
  private rows: number;

  static create(canvas: HTMLCanvasElement, c: Culture, look: Look) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    return gl ? new CultureView(gl, c, look) : null;
  }

  private constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly c: Culture,
    private readonly look: Look,
  ) {
    const make = (vs: string, fs: string): Prog => {
      const p = gl.createProgram();
      for (const [t, src] of [
        [gl.VERTEX_SHADER, vs],
        [gl.FRAGMENT_SHADER, fs],
      ] as const) {
        const s = gl.createShader(t)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
        const log = gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s)).join('\n');
        throw new Error(`culture shader: ${gl.getProgramInfoLog(p)} ${log}`);
      }
      return { p, u: Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(p, n)])) };
    };
    this.body = make(BODY_VS, BODY_FS);
    this.dot = make(DOT_VS, DOT_FS);
    this.rows = Math.ceil(c.x.length / 128) * 2;
    this.data = new Float32Array(128 * this.rows * 4);
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 128, this.rows, 0, gl.RGBA, gl.FLOAT, null);
    gl.bindVertexArray(gl.createVertexArray());
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  draw(dpr: number, drive = 0) {
    const { gl, c, look, data } = this;
    for (let i = 0; i < c.n; i++) {
      const o = (Math.floor(i / 128) * 256 + (i % 128)) * 4;
      data[o] = c.x[i];
      data[o + 1] = c.y[i];
      data[o + 2] = c.a[i];
      data[o + 3] = c.l[i];
      const q = o + 512;
      data[q] = c.id[i];
      data[q + 1] = c.free[i] ? 0.2 : Math.max(0, c.id[i] * 1.6 - 0.9); // a few sit out of focus
      data[q + 2] = Math.min(1, c.l[i] / c.sp.divide);
    }
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, this.rows, gl.RGBA, gl.FLOAT, data);
    const W = gl.drawingBufferWidth;
    const H = gl.drawingBufferHeight;
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const px = (c.o.hw * 2) / W;
    for (const g of [this.body, this.dot]) {
      const u = g.u;
      gl.useProgram(g.p);
      gl.uniform1i(u.uCells!, 0);
      gl.uniform2f(u.uView!, c.o.hw, c.o.hh);
      gl.uniform1f(u.uT!, c.t);
      gl.uniform1f(u.uR!, c.sp.r);
      gl.uniform1f(u.uBend!, c.sp.bend);
      gl.uniform1f(u.uWave!, c.sp.wave);
      gl.uniform1f(u.uBead!, c.sp.bead);
      gl.uniform1f(u.uPx!, px);
      gl.uniform1f(u.uDrive!, drive);
    }
    gl.useProgram(this.body.p);
    gl.uniform3fv(this.body.u.uBody!, look.body);
    gl.uniform1f(this.body.u.uFill!, look.fill);
    gl.uniform1f(this.body.u.uRim!, look.rim);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, c.n);
    gl.useProgram(this.dot.p);
    gl.uniform1i(this.dot.u.uPer!, look.per);
    gl.uniform1f(this.dot.u.uDot!, Math.min(1.9 * dpr, 0.34 / px)); // finer where cells are small
    gl.uniform3fv(this.dot.u.uDust!, look.dust);
    gl.uniform1f(this.dot.u.uGrain!, look.grain);
    gl.drawArrays(gl.POINTS, 0, c.n * look.per);
  }

  destroy() {
    const { gl } = this;
    gl.deleteTexture(this.tex);
    gl.deleteProgram(this.body.p);
    gl.deleteProgram(this.dot.p);
  }
}

/** The tracking layer: a box round every colony, its number and cell count, paths of swimmers. */
export class TrackView {
  private readonly tracker = new Tracker();
  private n = 0;
  constructor(
    private readonly g: CanvasRenderingContext2D,
    private readonly c: Culture,
    private readonly ink: string,
    private readonly font: string,
  ) {}

  draw(w: number, h: number, dpr: number) {
    const { g, c } = this;
    // tracking runs at a third of the frame rate, like the real thing
    if (this.n++ % 3 && this.tracker.blobs.length) return;
    const blobs = this.tracker.update(c);
    const k = w / (c.o.hw * 2);
    const X = (x: number) => (x + c.o.hw) * k;
    const Y = (y: number) => (y + c.o.hh) * k;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.strokeStyle = this.ink;
    g.fillStyle = this.ink;
    g.lineWidth = 1;
    g.font = `11px ${this.font}`;
    const groups = blobs.filter((b) => !b.free).slice(0, 22);
    // each colony to its nearest neighbour
    g.beginPath();
    groups.forEach((b: Blob, i) => {
      let best: Blob | null = null;
      let bd = Infinity;
      groups.forEach((o, j) => {
        const d = Math.hypot(o.cx - b.cx, o.cy - b.cy);
        if (j > i && d < bd) {
          bd = d;
          best = o;
        }
      });
      if (best) {
        g.moveTo(X(b.cx), Y(b.cy));
        g.lineTo(X((best as Blob).cx), Y((best as Blob).cy));
      }
    });
    g.globalAlpha = 0.55;
    g.stroke();
    g.beginPath();
    for (const b of blobs) if (b.free) for (let i = 0; i < b.trail.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(b.trail[i]), Y(b.trail[i + 1]));
    g.stroke();
    g.globalAlpha = 1;
    const boxes = c.phase === 'leave' ? blobs.slice(0, 60) : [...groups, ...blobs.filter((b) => b.free)];
    for (const b of boxes) {
      const pad = b.free ? 5 : 6;
      const x = Math.round(X(b.x0) - pad) + 0.5;
      const y = Math.round(Y(b.y0) - pad) + 0.5;
      const bw = Math.round((b.x1 - b.x0) * k + pad * 2);
      const bh = Math.round((b.y1 - b.y0) * k + pad * 2);
      g.strokeRect(x, y, bw, bh);
      if (!b.free) {
        g.fillRect(X(b.cx) - 1.5, Y(b.cy) - 1.5, 3, 3);
        if (b.n > 2) g.fillText(`${b.id}  ×${b.n}`, x, y - 5);
      }
    }
  }
}
