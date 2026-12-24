import { Graphics } from 'pixi.js';
import { TAU, clamp, lerp, rng } from '../engine/math';

/** Segni disegnati fotogramma per fotogramma: scie, mezzelune, lampi, impatti. Il nero e la luce dei gesti veloci. */
export type P2 = { x: number; y: number };

/** Catmull-Rom: la mano di chi disegna non fa spezzate */
export function curve(p: P2[], sub = 4): P2[] {
  if (p.length < 3) return p; const o: P2[] = [];
  for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let j = 0; j < sub; j++) { const t = j / sub, t2 = t * t, t3 = t2 * t, f = (k: 'x' | 'y') => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3); o.push({ x: f('x'), y: f('y') }); } }
  o.push(p[p.length - 1]); return o;
}
/** nastro che si assottiglia: w(t) = metà larghezza a t = 0 (coda) .. 1 (testa) */
export function band(g: Graphics, p: P2[], w: (t: number) => number, color: number, alpha = 1) {
  const n = p.length; if (n < 2) return; const L: number[] = [], R: number[] = [];
  for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, k = w(i / (n - 1)); L.push(p[i].x - dy / d * k, p[i].y + dx / d * k); R.unshift(p[i].x + dy / d * k, p[i].y - dx / d * k); }
  g.poly([...L, ...R]).fill({ color, alpha });
}

/** Scia attaccata a un punto che si muove (guantone, racchetta, bottiglia): ricorda dov'è passato negli ultimi istanti */
export class Ribbon {
  readonly g = new Graphics(); private p: (P2 & { t: number })[] = []; private t = 0; on = true;
  constructor(readonly w: number, readonly tint: number, readonly life = .11, readonly core = 0xf3eadc) {}
  push(x: number, y: number) { this.p.push({ x, y, t: this.t }); }
  /** restituisce falso quando è finita */
  draw(dt: number, alpha = 1) {
    this.t += dt; while (this.p.length && this.t - this.p[0].t > this.life) this.p.shift(); this.g.clear(); if (this.p.length < 2) return this.on;
    let d = 0; for (let i = 1; i < this.p.length; i++) d += Math.hypot(this.p[i].x - this.p[i - 1].x, this.p[i].y - this.p[i - 1].y); const k = clamp(d / 90) * alpha; if (k < .05) return this.on || this.p.length > 0;
    const q = curve(this.p, 5); band(this.g, q, t => this.w * Math.pow(t, .8) * (1 - .25 * t), this.tint, .55 * k); band(this.g, q.slice(Math.floor(q.length * .35)), t => this.w * .5 * Math.pow(t, .9) * (1 - .3 * t), this.core, .85 * k); return true;
  }
}

/** mezzaluna: l'arco di un fendente, da a0 ad a1 (radianti), che si svuota da dietro quando q passa 0..1 */
export function crescent(g: Graphics, r: number, a0: number, a1: number, w: number, q: number, tint: number, core = 0xf3eadc, flat = 1) {
  const head = clamp(q / .35), tail = clamp((q - .22) / .78), s = lerp(a0, a1, tail * tail), e = lerp(a0, a1, 1 - Math.pow(1 - head, 3)); if (Math.abs(e - s) < .02) return;
  const n = 18, ring = (rr: number, k: number, from = 0) => { const p: P2[] = []; for (let i = 0; i <= n; i++) { const t = lerp(from, 1, i / n), a = lerp(s, e, t); p.push({ x: Math.cos(a) * rr * (1 + k * Math.sin(t * Math.PI) * .04), y: Math.sin(a) * rr * flat }); } return p; };
  band(g, ring(r, 1), t => w * Math.sin(Math.pow(t, .7) * Math.PI) * (1 - tail * .7), tint, .7 * (1 - tail * .6)); band(g, ring(r * 1.03, 1, .25), t => w * .42 * Math.sin(Math.pow(t, .75) * Math.PI) * (1 - tail * .8), core, .95 * (1 - tail * .5));
}

/** stella d'impatto spigolosa, come nelle tavole a fumetti */
export function starburst(g: Graphics, r: number, n: number, seed: number, color: number, alpha = 1, inner = .42) {
  const R = rng(seed), p: number[] = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU + (R() - .5) * .22, d = i % 2 ? r * inner * (.8 + R() * .4) : r * (.62 + R() * .5); p.push(Math.cos(a) * d, Math.sin(a) * d); } g.poly(p).fill({ color, alpha });
}
/** saetta spezzata da a a b, con rametti */
export function lightning(g: Graphics, a: P2, b: P2, seed: number, w = 5, color = 0xffc46b, core = 0xfff3d6, jag = 26) {
  const R = rng(seed), d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(3, Math.round(d / 44)), nx = -(b.y - a.y) / (d || 1), ny = (b.x - a.x) / (d || 1), p: P2[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, o = i === 0 || i === n ? 0 : (R() * 2 - 1) * jag; p.push({ x: lerp(a.x, b.x, t) + nx * o, y: lerp(a.y, b.y, t) + ny * o }); }
  const go = (q: P2[], k: number, c: number, al: number) => { g.moveTo(q[0].x, q[0].y); for (const v of q.slice(1)) g.lineTo(v.x, v.y); g.stroke({ color: c, width: k, alpha: al, join: 'miter' }); };
  go(p, w * 2.6, color, .28); go(p, w * 1.2, color, .95); go(p, w * .45, core, 1);
  for (let i = 1; i < n; i++) if (R() < .4) { const s = p[i], l = 18 + R() * 40, h = (R() - .5) * 2.4 + Math.atan2(b.y - a.y, b.x - a.x), e = { x: s.x + Math.cos(h) * l, y: s.y + Math.sin(h) * l }; go([s, e], w * .6, color, .8); }
}
/** cerchio a pennello, aperto: l'enso */
export function enso(g: Graphics, r: number, q: number, w: number, color: number, alpha = 1, start = -2.2) {
  const n = 40, p: P2[] = [], e = TAU * .93 * clamp(q); for (let i = 0; i <= n; i++) { const t = i / n, a = start + e * t; p.push({ x: Math.cos(a) * r * (1 + .02 * Math.sin(a * 3)), y: Math.sin(a) * r * (1 - .02 * Math.cos(a * 2)) }); }
  if (e > .05) band(g, p, t => w * (.35 + .65 * Math.sin(Math.pow(t, .55) * Math.PI)) * (1 - .35 * t), color, alpha);
}

/** STOFFA: griglia di punti con inerzia (Verlet), appesa per il bordo alto. Cappa, telo, bandiera. */
export class Cloth {
  private x: Float32Array; private y: Float32Array; private ox: Float32Array; private oy: Float32Array; private on = false;
  constructor(readonly w: number, readonly h: number, readonly nx = 6, readonly ny = 6) { const n = (nx + 1) * (ny + 1); this.x = new Float32Array(n); this.y = new Float32Array(n); this.ox = new Float32Array(n); this.oy = new Float32Array(n); }
  private i(c: number, r: number) { return r * (this.nx + 1) + c; }
  /** a e b sono i due capi del bordo alto; wind = spinta orizzontale (px/s²) */
  step(dt: number, a: P2, b: P2, wind = 0, g = 1500) {
    const { nx, ny, x, y, ox, oy } = this; if (!this.on) { this.on = true; for (let r = 0; r <= ny; r++) for (let c = 0; c <= nx; c++) { const i = this.i(c, r); x[i] = ox[i] = lerp(a.x, b.x, c / nx); y[i] = oy[i] = lerp(a.y, b.y, c / nx) + this.h * r / ny * .4; } }
    const n = Math.max(1, Math.ceil(dt / .009)), h = dt / n; for (let s = 0; s < n; s++) {
      for (let r = 1; r <= ny; r++) for (let c = 0; c <= nx; c++) { const i = this.i(c, r), vx = (x[i] - ox[i]) * .985, vy = (y[i] - oy[i]) * .985; ox[i] = x[i]; oy[i] = y[i]; x[i] += vx + (wind + Math.sin(c * 1.3 + r * .9 + x[i] * .02) * 260) * h * h; y[i] += vy + g * h * h; }
      for (let c = 0; c <= nx; c++) { const i = this.i(c, 0); x[i] = lerp(a.x, b.x, c / nx); y[i] = lerp(a.y, b.y, c / nx) + Math.sin(c / nx * Math.PI) * 5; }
      const pull = (i: number, j: number, L: number, fi: boolean) => { const dx = x[j] - x[i], dy = y[j] - y[i], d = Math.hypot(dx, dy) || 1, k = (d - L) / d * (fi ? 1 : .5); if (!fi) { x[i] += dx * k; y[i] += dy * k; } x[j] -= dx * k; y[j] -= dy * k; };
      for (let it = 0; it < 4; it++) { for (let r = 1; r <= ny; r++) for (let c = 0; c <= nx; c++) { pull(this.i(c, r - 1), this.i(c, r), this.h / ny, r === 1); if (c) pull(this.i(c - 1, r), this.i(c, r), this.w / nx, false); } }
    }
  }
  /** strisce verticali, più scure dove la stoffa si piega; stripe = banda colorata in fondo */
  draw(g: Graphics, col: number, dark: number, rim = 0xf3c0a0, stripe?: number, alpha = 1) {
    const { nx, ny, x, y } = this; for (let c = 0; c < nx; c++) {
      const L: number[] = [], R: number[] = []; for (let r = 0; r <= ny; r++) { const i = this.i(c, r), j = this.i(c + 1, r); L.push(x[i], y[i]); R.unshift(x[j], y[j]); }
      const m = this.i(c, ny >> 1), q = this.i(c + 1, ny >> 1), fold = clamp(.5 + (x[q] - x[m]) / (this.w / nx) * .5 + (c % 2 ? .16 : -.1)); g.poly([...L, ...R]).fill({ color: mix(dark, col, fold), alpha });
      if (stripe !== undefined) { const r0 = ny - 2, a = this.i(c, r0), b = this.i(c + 1, r0), d = this.i(c + 1, r0 + 1), e = this.i(c, r0 + 1), t = .55; g.poly([x[a], y[a], x[b], y[b], lerp(x[b], x[d], t), lerp(y[b], y[d], t), lerp(x[a], x[e], t), lerp(y[a], y[e], t)]).fill({ color: stripe, alpha: alpha * (.55 + .4 * fold) }); }
    }
    g.moveTo(x[0], y[0]); for (let r = 1; r <= ny; r++) g.lineTo(x[this.i(0, r)], y[this.i(0, r)]); for (let c = 1; c <= nx; c++) g.lineTo(x[this.i(c, ny)], y[this.i(c, ny)]); g.stroke({ color: rim, width: 3, alpha: .8 * alpha, join: 'round' });
  }
}
const mix = (a: number, b: number, t: number) => { const f = (s: number) => Math.round(lerp(a >> s & 255, b >> s & 255, t)) << s; return f(16) | f(8) | f(0); };

/** fiammata a strati di lingue spigolose, dall'origine in avanti (d = verso): colori dal bordo al cuore */
export function blaze(g: Graphics, d: number, len: number, h: number, ph: number, a: number, cols: readonly number[] = [0x8d3c3a, 0xe0683c, 0xffc46b]) {
  cols.forEach((c, m) => {
    const k = [1, .78, .48, .24][m], r = [1, .9, .74, .5][m], P: number[] = [0, -6 * k], B: number[] = [], n = 9;
    for (let i = 1; i <= n; i++) { const u = i / n, x = d * len * r * u, w = h * k * Math.pow(u, .6) * (i === n ? 0 : 1), z = (i % 2 ? 1.16 : .62) * (1 + .14 * Math.sin(ph * 1.7 + i * 2 + m)), y = 10 * Math.sin(ph + u * 5) * u; P.push(x + d * (i % 2 ? 26 : 0) * k, y - w * z); B.unshift(x + d * (i % 2 ? 0 : 22) * k, y + w * (i % 2 ? .6 : 1.02)); }
    g.poly([...P, ...B, 0, 8 * k]).fill({ color: c, alpha: a });
  });
}
