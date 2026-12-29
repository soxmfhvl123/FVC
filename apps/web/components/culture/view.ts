import { color } from '@fvc/engine';
import { type Blob, type Culture, type Shape, Tracker } from '@/lib/culture';
import type { EffectId } from './effects';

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
uniform float uT, uR, uBend, uWave, uBead, uPx, uDrive, uFreq, uTail, uHair;
uniform int uShape; // 0 capsule, 1 square, 2 star, 3 fork, 4 ring, 5 club
vec4 cellA(int i){ return texelFetch(uCells, ivec2(i % 128, (i / 128) * 2), 0); }
vec4 cellB(int i){ return texelFetch(uCells, ivec2(i % 128, (i / 128) * 2 + 1), 0); }
float mid(float u, float l, float id){
  float s = id > .5 ? 1. : -1.;
  float w = uWave * sin(u * uFreq + id * 6.283 - uT * 5.);
  return uBend * (u*u/((l+uR)*(l+uR)) - .4) * s + w;
}
float whip(float s, float id){ return min(1., s / 3.) * sin(s * 1.5 + id * 6.283 - uT * 9.); }
float h1(uint n){ n = (n << 13U) ^ n; n = n * (n * n * 15731U + 789221U) + 1376312589U; return float(n & 0x7fffffffU) / 2147483647.; }
`;

const BODY_VS = `${COMMON}
out vec2 vP; flat out vec4 vC;
void main(){
  vec4 A = cellA(gl_InstanceID), B = cellB(gl_InstanceID);
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2. - 1.;
  float ext = 1.6 + uHair + (uShape == 3 ? uR : 0.);
  float pad = uR + ext + uWave + uBend;
  vP = q * vec2(A.w + uR + ext, pad);
  if (q.x < 0.) vP.x -= uTail;
  float c = cos(A.z), s = sin(A.z);
  vec2 w = A.xy + vec2(c*vP.x - s*vP.y, s*vP.x + c*vP.y);
  vC = vec4(A.w, B.x, B.y, B.z);
  gl_Position = vec4(w.x / uView.x, -w.y / uView.y, 0, 1);
}`;
const BODY_FS = `${COMMON}
in vec2 vP; flat in vec4 vC; out vec4 o;
uniform vec3 uBody; uniform float uFill, uRim;
float star(vec2 p, float w){ return (length(p) - uR * (.7 + .42 * cos(5. * atan(p.y, p.x) + w))) * .7; }
float seg(vec2 p, vec2 a, vec2 b){ vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / max(dot(d, d), 1e-4), 0., 1.)); }
void main(){
  float l = vC.x, id = vC.y;
  float u = clamp(vP.x, -l, l);
  vec2 d = vP - vec2(u, mid(u, l, id));
  float waist = l > uR ? .16 * smoothstep(uR * 1.3, 0., abs(u)) * smoothstep(.55, 1., vC.w) : 0.;
  float beads = uBead * .2 * (1. - abs(cos(u / uR * 1.5708)));
  float r = uR * ((uHair > 0. ? .6 : .93) - waist - beads);
  float sd = length(d) - r;
  if (uShape == 1) {
    vec2 b = abs(vP) - vec2(l + uR * .72, uR * .72);
    sd = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - uR * .16;
    if (vC.w > .75) sd = max(sd, .14 - abs(vP.x));
  } else if (uShape == 2) {
    // a dividing star is two stars drawing apart
    float w = id * 6.283 + sin(uT + id * 9.) * .5;
    sd = min(star(vP - vec2(l, 0.), w), star(vP + vec2(l, 0.), w));
  } else if (uShape == 3) {
    vec2 k = vec2(l * .1, 0.);
    float open = uR * (1.7 + .35 * sin(uT * 1.6 + id * 6.283));
    sd = min(seg(vP, vec2(-l, 0.), k), min(seg(vP, k, vec2(l, open)), seg(vP, k, vec2(l, -open)))) - uR * .7;
  } else if (uShape == 4) {
    r = uR * .26;
    sd = abs(length(d) - uR * .7) - r;
  } else if (uShape == 5) {
    sd = min(length(d) - uR * .55, length(vP - vec2(l, 0.)) - uR * 1.15);
  }
  float blur = uPx * (.7 + vC.z * 1.6);
  float in_ = 1. - smoothstep(-blur, blur, sd);
  float rim = in_ * smoothstep(-r * .62, -r * .05, sd);
  float a = uFill * in_ + uRim * rim * (1. - vC.z * .45);
  // tail and hairs: thin lines outside the body
  float line = 0.;
  if (uTail > 0. && vP.x < -l) {
    float s = -vP.x - l - uR * .8;
    if (s > 0. && s < uTail) line = 1. - smoothstep(.16, .16 + blur * 2., abs(vP.y - whip(s, id)) * .75);
  }
  if (uHair > 0. && sd > 0. && sd < uHair) {
    float cap = sign(vP.x) * max(abs(vP.x) - l, 0.);
    float along = cap == 0. ? abs(fract(vP.x / .6 + .18 * sin(sd * 2.2 + uT * 3. + id * 9.)) - .5) * .6
                            : abs(fract(atan(cap, abs(vP.y)) * uR / .75 + .18 * sin(sd * 2.2 + uT * 3. + id * 9.)) - .5) * .75 * length(d) / uR;
    line = 1. - smoothstep(.09, .09 + blur * 2., along);
  }
  a = max(a, line * min(1., uFill + uRim * 1.8));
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
  float th = b * 6.283 + uT * (.3 + a);
  if (uShape == 2) { u = A.w * sign(cos(th)) + uR * .6 * f * cos(th); v = uR * .6 * f * sin(th); }
  if (uShape == 3) { v *= .7; float t = max(0., (u - A.w * .1) / max(A.w * .9, .1)); v += (e > .5 ? 1.7 : -1.7) * uR * min(t, 1.); }
  if (uShape == 4) { float q = uR * (.5 + .4 * f); u = A.w * sign(cos(th)) + q * cos(th); v = q * sin(th); if (e > .6) { u = A.w * sin(th); v = (a > .5 ? q : -q); } }
  if (uHair > 0.) v *= .62;
  if (uShape == 5) { v *= .55; if (e > .5) { u = A.w + uR * f * cos(th); v = uR * f * sin(th); } }
  if (uTail > 0. && k % 5 == 1) { float s = f * uTail; u = -A.w - uR * .8 - s; v = whip(s, B.x); }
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

/** Density of the colony: every cell adds a soft hill, about 1 where it is packed. */
const FIELD_VS = `${COMMON}
uniform float uK;
out vec2 vP; flat out vec2 vC;
void main(){
  vec4 A = cellA(gl_InstanceID), B = cellB(gl_InstanceID);
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2. - 1.;
  vP = q * vec2(A.w + uK, uK);
  float c = cos(A.z), s = sin(A.z);
  vec2 w = A.xy + vec2(c*vP.x - s*vP.y, s*vP.x + c*vP.y);
  vC = vec2(A.w, B.x);
  gl_Position = vec4(w.x / uView.x, -w.y / uView.y, 0, 1);
}`;
const FIELD_FS = `#version 300 es
precision highp float;
in vec2 vP; flat in vec2 vC; out vec4 o; uniform float uK, uWeight;
void main(){
  float q = length(vP - vec2(clamp(vP.x, -vC.x, vC.x), 0.)) / uK;
  float f = max(0., 1. - q * q);
  o = vec4(f * f * uWeight * (.6 + .8 * vC.y));
}`;
const FULL_VS = `#version 300 es
void main(){ gl_Position = vec4(vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 4. - 1., 0, 1); }`;
/** Trails: the last picture, a little fainter, under the new one. */
const KEEP_FS = `#version 300 es
precision highp float;
uniform sampler2D uScene, uLast; uniform vec2 uRes; uniform float uFade; out vec4 o;
void main(){ vec2 p = gl_FragCoord.xy / uRes; o = max(texture(uScene, p), max(texture(uLast, p) * uFade - .003, 0.)); }`;
const POST_FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uScene, uField; uniform vec2 uRes; uniform float uT, uDot, uDrive; uniform int uMode;
uniform vec3 uBody, uInks[4]; out vec4 o;
float h(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
float F(vec2 px){ return texture(uField, px / uRes).r; }
vec4 S(vec2 px){ vec2 p = px / uRes; return p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1. ? vec4(0) : texture(uScene, p); }
void main(){
  vec2 px = gl_FragCoord.xy;
  float f = F(px), a = 0.;
  if (uMode == 1) { o = S(px); return; }
  if (uMode == 2) { // liquid: one skin, with cut lines inside
    float w = fwidth(f) + 1e-4;
    a = smoothstep(.42 - w, .42 + w, f + uDrive * .1) * smoothstep(.8, 1.6, min(abs(f - .68), abs(f - 1.)) / w / uDot);
  } else if (uMode == 3) { // contour
    float v = f * 8. - uT * .4 - uDrive;
    a = (1. - smoothstep(.5, 1.3, abs(fract(v) - .5) / (fwidth(v) + 1e-4) / uDot)) * smoothstep(.03, .06, f);
  } else if (uMode == 4) { // halftone
    float s = 8. * uDot; mat2 R = mat2(.7071, .7071, -.7071, .7071);
    vec2 q = R * px, c = (floor(q / s) + .5) * s;
    float r = s * .66 * sqrt(clamp(F(c * R) * (.8 + uDrive * .4), 0., 1.));
    a = 1. - smoothstep(r - .7, r + .7, length(q - c)); if (r < s * .1) a = 0.;
  } else if (uMode == 5) { // bitmap, ordered dither
    vec2 c = floor(px / (4. * uDot)); ivec2 i = ivec2(c) & 3;
    int m[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
    a = step((float(m[i.y * 4 + i.x]) + .5) / 16., F((c + .5) * 4. * uDot) * (.85 + uDrive * .3));
  } else if (uMode == 6) { // heat, in flat inks
    int b = int(floor(f * 4.2 + uDrive * .5));
    if (b < 1) { o = vec4(0); return; }
    o = vec4(uInks[min(b, 4) - 1], 1.); return;
  } else if (uMode == 7) { // scan: strips slip sideways
    float row = floor(px.y / uDot / 14.), n = h(row + floor(uT * 1.4 + h(row) * 3.) * 31.);
    float slip = n > .68 ? (h(n * 91.) - .5) * (.16 + uDrive * .2) * uRes.x : 0.;
    o = S(px + vec2(slip, 0.)) * step(.25, fract(px.y / uDot / 4.)); return;
  } else { // mirror: six folds
    vec2 q = px - uRes * .5; float g = 1.0472;
    float t = abs(mod(atan(q.y, q.x) + uT * .06, g) - g * .5) + uT * .03;
    o = S(uRes * .5 + length(q) * vec2(cos(t), sin(t))); return;
  }
  o = vec4(uBody * a, a);
}`;
const MODE: Record<Exclude<EffectId, 'none'>, number> = { trails: 1, liquid: 2, contour: 3, halftone: 4, bitmap: 5, heat: 6, scan: 7, mirror: 8 };
const SHAPES: Shape[] = ['capsule', 'square', 'star', 'fork', 'ring', 'club'];
const HEAT = [color.cobalt, color.magenta, color.spot, color.yellow].flatMap((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255));

interface Target {
  fb: WebGLFramebuffer;
  tex: WebGLTexture;
  w: number;
  h: number;
}

const UNIFORMS = ['uCells', 'uView', 'uT', 'uR', 'uBend', 'uWave', 'uBead', 'uPx', 'uDrive', 'uBody', 'uFill', 'uRim', 'uPer', 'uDot', 'uDust', 'uGrain', 'uFreq', 'uTail', 'uHair', 'uShape', 'uK', 'uWeight', 'uScene', 'uLast', 'uField', 'uRes', 'uFade', 'uMode', 'uInks'] as const;
type Prog = { p: WebGLProgram; u: Partial<Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>> };

export class CultureView {
  private readonly body: Prog;
  private readonly dot: Prog;
  private readonly tex: WebGLTexture;
  private data: Float32Array;
  private rows: number;
  /** made when an effect first needs them */
  private fx: { field: Prog; keep: Prog; post: Prog } | null = null;
  private readonly targets = new Map<string, Target>();
  private flip = false;
  private last: EffectId = 'none';

  static create(canvas: HTMLCanvasElement, c: Culture, look: Look) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    return gl ? new CultureView(gl, c, look) : null;
  }

  private constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly c: Culture,
    private readonly look: Look,
  ) {
    this.body = this.make(BODY_VS, BODY_FS);
    this.dot = this.make(DOT_VS, DOT_FS);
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

  private make(vs: string, fs: string): Prog {
    const { gl } = this;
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
  }

  private target(name: string, w: number, h: number, float = false): Target {
    const { gl } = this;
    const old = this.targets.get(name);
    if (old && old.w === w && old.h === h) return old;
    if (old) {
      gl.deleteTexture(old.tex);
      gl.deleteFramebuffer(old.fb);
    }
    const half = float && !!gl.getExtension('EXT_color_buffer_float');
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, half ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const t = { fb, tex, w, h };
    this.targets.set(name, t);
    return t;
  }

  private into(t: Target | null) {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t?.fb ?? null);
    gl.viewport(0, 0, t?.w ?? gl.drawingBufferWidth, t?.h ?? gl.drawingBufferHeight);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  private common(g: Prog, px: number, drive: number) {
    const { gl, c } = this;
    const { u } = g;
    gl.useProgram(g.p);
    gl.uniform1i(u.uCells!, 0);
    gl.uniform2f(u.uView!, c.o.hw, c.o.hh);
    gl.uniform1f(u.uT!, c.t);
    gl.uniform1f(u.uR!, c.sp.r);
    gl.uniform1f(u.uBend!, c.sp.bend);
    gl.uniform1f(u.uWave!, c.sp.wave);
    gl.uniform1f(u.uBead!, c.sp.bead);
    gl.uniform1f(u.uFreq!, c.sp.freq ?? 1.25);
    gl.uniform1f(u.uTail!, c.sp.tail ?? 0);
    gl.uniform1f(u.uHair!, c.sp.hair ?? 0);
    gl.uniform1i(u.uShape!, SHAPES.indexOf(c.sp.shape ?? 'capsule'));
    gl.uniform1f(u.uPx!, px);
    gl.uniform1f(u.uDrive!, drive);
  }

  draw(dpr: number, drive = 0, effect: EffectId = 'none') {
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
    const px = (c.o.hw * 2) / W;
    const scene = () => {
      this.common(this.body, px, drive);
      gl.uniform3fv(this.body.u.uBody!, look.body);
      gl.uniform1f(this.body.u.uFill!, look.fill);
      gl.uniform1f(this.body.u.uRim!, look.rim);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, c.n);
      this.common(this.dot, px, drive);
      gl.uniform1i(this.dot.u.uPer!, look.per);
      gl.uniform1f(this.dot.u.uDot!, Math.min(1.9 * dpr, 0.34 / px)); // finer where cells are small
      gl.uniform3fv(this.dot.u.uDust!, look.dust);
      gl.uniform1f(this.dot.u.uGrain!, look.grain);
      gl.drawArrays(gl.POINTS, 0, c.n * look.per);
    };
    if (effect === 'none') {
      this.last = effect;
      this.into(null);
      scene();
      return;
    }

    this.fx ??= { field: this.make(FIELD_VS, FIELD_FS), keep: this.make(FULL_VS, KEEP_FS), post: this.make(FULL_VS, POST_FS) };
    const { field, keep, post } = this.fx;
    const bind = (unit: number, t: Target) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.activeTexture(gl.TEXTURE0);
    };
    const F = this.target('field', Math.ceil(W / 3), Math.ceil(H / 3), true);
    let S = this.target('scene', W, H);
    gl.activeTexture(gl.TEXTURE0);
    if (effect === 'trails' || effect === 'scan' || effect === 'mirror') {
      this.into(S);
      scene();
      if (effect === 'trails') {
        const a = this.target('a', W, H);
        const b = this.target('b', W, H);
        const [from, to] = this.flip ? [a, b] : [b, a];
        this.flip = !this.flip;
        gl.disable(gl.BLEND);
        this.into(to);
        gl.useProgram(keep.p);
        bind(1, S);
        bind(2, from);
        gl.uniform1i(keep.u.uScene!, 1);
        gl.uniform1i(keep.u.uLast!, 2);
        gl.uniform2f(keep.u.uRes!, W, H);
        gl.uniform1f(keep.u.uFade!, this.last === 'trails' ? 0.975 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.enable(gl.BLEND);
        S = to;
      }
    } else {
      // weight so that a packed colony of this species sums to about 1
      const { r, divide } = c.sp;
      const l = divide * 0.6;
      const K = r * 2 + 2.2;
      const weight = (4 * l * r + Math.PI * r * r) / (0.85 * ((Math.PI * K * K) / 3 + (l * K * 32) / 15));
      this.into(F);
      gl.blendFunc(gl.ONE, gl.ONE);
      this.common(field, px, drive);
      gl.uniform1f(field.u.uK!, K);
      gl.uniform1f(field.u.uWeight!, weight);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, c.n);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    this.last = effect;
    gl.disable(gl.BLEND);
    this.into(null);
    gl.useProgram(post.p);
    bind(1, S);
    bind(2, F);
    gl.uniform1i(post.u.uScene!, 1);
    gl.uniform1i(post.u.uField!, 2);
    gl.uniform2f(post.u.uRes!, W, H);
    gl.uniform1f(post.u.uT!, c.t);
    gl.uniform1f(post.u.uDot!, dpr);
    gl.uniform1f(post.u.uDrive!, drive);
    gl.uniform1i(post.u.uMode!, MODE[effect]);
    gl.uniform3fv(post.u.uBody!, look.body);
    gl.uniform3fv(post.u.uInks!, HEAT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    // nothing may stay bound that the next frame draws into
    for (const u of [1, 2, 3]) {
      gl.activeTexture(gl.TEXTURE0 + u);
      gl.bindTexture(gl.TEXTURE_2D, null);
    }
    gl.activeTexture(gl.TEXTURE0);
  }

  destroy() {
    const { gl } = this;
    gl.deleteTexture(this.tex);
    gl.deleteProgram(this.body.p);
    gl.deleteProgram(this.dot.p);
    if (this.fx) for (const g of Object.values(this.fx)) gl.deleteProgram(g.p);
    for (const t of this.targets.values()) {
      gl.deleteTexture(t.tex);
      gl.deleteFramebuffer(t.fb);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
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
