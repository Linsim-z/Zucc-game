import { Graphics } from 'pixi.js';
import { TAU, clamp, lerp, rng, smooth } from '../engine/math';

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

/**
 * SEGNO DI PENNELLO ASCIUTTO: è il fendente dell'attacco base. Le setole partono unite sulla punta, si aprono nel mezzo e
 * si sfilacciano verso la coda. Dura pochi fotogrammi: la punta corre, il segno resta intero un istante, poi le setole si
 * spengono da dentro a fuori. `at(t, off)` dice dove passa la setola: t = 0..1 lungo il gesto, off = 0 (filo) .. 1 (dorso).
 */
export interface Brush { w: number; tint: number; core?: number; seed?: number; n?: number }
const INK = 0x17151a;
/** larghezza di un segno: fine in coda, piena poco prima della punta */
const belly = (peak: number, k: number) => (t: number) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(clamp(t), peak))), k);
/** quanto è avanti la punta e quanto la coda, a q = 0..1 */
const run = (q: number) => [1 - Math.pow(1 - clamp(q / .3), 3), Math.pow(clamp((q - .26) / .74), 1.5) * .98] as const;
function bristles(g: Graphics, q: number, o: Brush, prof: (t: number) => number, at: (t: number, off: number) => P2) {
  const n = o.n ?? 13, R = rng(o.seed ?? 3), [H, S] = run(q), M = 14, core = o.core ?? 0xf3eadc;
  // ombra d'inchiostro e lavatura velata: tengono insieme le setole finché il segno è fresco
  const wash = (d: number, a0: number, a1: number, c: number, al: number) => { const s = lerp(S, H, .16), h = lerp(S, H, .97); if (al <= .02 || h - s < .05) return; const a: number[] = [], b: number[] = []; for (let i = 0; i <= M; i++) { const t = lerp(s, h, i / M), w = Math.sin(Math.PI * Math.min(1, .5 + i / M)) , p = at(t, a0), z = at(t, lerp(a0, a1, Math.min(1, i / M * 3) * (.35 + .65 * w))); a.push(p.x + d, p.y + d * 1.6); b.unshift(z.x + d, z.y + d * 1.6); } g.poly([...a, ...b]).fill({ color: c, alpha: al }); };
  const fresh = 1 - clamp((q - .34) / .3); wash(4, .02, 1, INK, .42 * fresh); wash(0, .1, .9, o.tint, .42 * fresh);
  for (let i = n - 1; i >= 0; i--) {
    const u = i / (n - 1), r1 = R(), r2 = R(), r3 = R(), r4 = R(), live = lerp(1.02, .52, Math.pow(u, .8)) - .12 * r1, a = clamp((live - q) / .3); if (a <= 0) continue;
    const h = H - .1 * r2 * (.3 + u), s = Math.max(S + .2 * r3 * S, (.02 + .34 * r1) * Math.pow(u, .7)); if (h - s < .04) continue; const off = u + (r4 - .5) * .06, p: P2[] = []; for (let j = 0; j <= M; j++) p.push(at(lerp(s, h, j / M), off));
    const c = u < .24 ? core : u < .5 ? mix(core, o.tint, (u - .24) / .26) : mix(o.tint, INK, (u - .5) * (.4 + .5 * r3)), cover = u < .3 ? 1.55 : .55 + 1.05 * r4;
    band(g, p, t => o.w * prof(lerp(s, h, t)) / (n - 1) * .5 * cover * smooth(t / .3) * (1 - .8 * smooth((t - .82) / .18)) * a + .7 * a * Math.min(1, t * 6), c, .97);
  }
  if (q < .75 && H - S > .1) { const p: P2[] = []; for (let i = 0; i <= M; i++) p.push(at(lerp(S, H, .16 + .82 * i / M), -.03)); band(g, p, t => 2.8 * Math.sin(Math.PI * Math.pow(t, .8)) * (1 - q), 0xfffaf0, .95); }   // il filo: una luce sottile sul bordo che taglia
  // schizzi che scappano dalla punta
  for (let i = 0; i < 8; i++) { const t = .42 + .56 * R(), v = R(), z = R(), e = (q - .1 - .08 * v) * 1.7; if (t > H || e <= 0 || e >= 1) continue; const off = -.06 - ease3(e) * (.3 + 1.1 * v), b = at(t, off), f = at(t + .06 + .1 * z, off - .12), d = Math.hypot(f.x - b.x, f.y - b.y) || 1, k = (4 + 9 * z * z) * (1 - e), dx = (f.x - b.x) / d, dy = (f.y - b.y) / d, L = 1.4 + 2 * v; g.poly([b.x - dy * k * .5, b.y + dx * k * .5, b.x + dx * k * L, b.y + dy * k * L, b.x + dy * k * .5, b.y - dx * k * .5, b.x - dx * k * .6, b.y - dy * k * .6]).fill({ color: z > .45 ? core : o.tint, alpha: 1 - e * e }); }
}
const ease3 = (t: number) => 1 - Math.pow(1 - t, 3);
/** fendente ad arco attorno all'origine: r = fin dove taglia, da a0 ad a1 (radianti), schiacciato di `flat` */
export function brushArc(g: Graphics, r: number, a0: number, a1: number, q: number, o: Brush & { flat?: number }) {
  if (q <= 0 || q >= 1) return; const f = o.flat ?? 1, prof = belly(1.3, .8), grow = 1 + .06 * q; bristles(g, q, o, prof, (t, off) => { const a = lerp(a0, a1, t), d = (r - off * o.w * prof(t)) * grow; return { x: Math.cos(a) * d, y: Math.sin(a) * d * f }; });
}
/** affondo dritto davanti, dall'origine verso +x: linee di velocità che si stringono sulla punta, e l'onda d'urto che la precede */
export function brushLine(g: Graphics, len: number, q: number, o: Brush & { bend?: number; shock?: number }) {
  if (q <= 0 || q >= 1) return; const R = rng(o.seed ?? 5), [H, S] = run(q), n = o.n ?? 11, core = o.core ?? 0xf3eadc, prof = belly(2.1, .7), M = 8, at = (t: number, v: number): P2 => ({ x: t * len * (1 + .05 * q), y: v * o.w * .5 * prof(Math.min(1, t)) + (o.bend ?? 0) * Math.sin(Math.PI * t) }), L: [number, number, number][] = [];
  for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1; L.push([u, R(), R()]); } L.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]));
  for (const [dx, k, c, al] of [[4, 1.5, INK, .4], [0, 1, 0, .97]]) for (const [u, r1, r2] of L) {
    const e = Math.abs(u), a = clamp((lerp(1.02, .5, e) - .1 * r1 - q) / .3); if (a <= 0) continue; const h = Math.min(H, lerp(1, .8, e) + .05 * r2), s = Math.max(S * (1 + .25 * r1), .5 * e * r1 + .3 * r2 * e); if (h - s < .05) continue; const p: P2[] = []; for (let j = 0; j <= M; j++) { const z = at(lerp(s, h, j / M), u + (r2 - .5) * .12); p.push({ x: z.x + dx, y: z.y + dx * 1.6 }); }
    band(g, p, t => (o.w / n * .5 * (e < .3 ? 1.9 : .6 + 1.1 * r2) * Math.sin(Math.PI * Math.pow(t, 1.7)) + .5) * a * k, c || (e < .34 ? core : e < .62 ? mix(core, o.tint, (e - .34) / .28) : mix(o.tint, INK, .35 * r1)), al * (dx ? a : 1));
  }
  // l'onda d'urto: due archetti davanti alla punta, che si allargano
  const w = o.shock ?? o.w * .9, e = clamp((q - .12) / .7); if (w && e > 0 && e < 1) for (const [m, d] of [[1, 0], [.66, .16]]) { const z = clamp((e - d) / (1 - d)); if (z <= 0 || z >= 1) continue; const x = len * .97 + 38 * ease3(z) - w * .55 * m, r = w * m * (.62 + .5 * ease3(z)), p: P2[] = []; for (let i = 0; i <= 12; i++) { const a = lerp(-1.05, 1.05, i / 12); p.push({ x: x + Math.cos(a) * r, y: Math.sin(a) * r * 1.12 }); } band(g, p, t => w * .17 * m * Math.sin(Math.PI * t) * (1 - z) + .4, INK, .35 * (1 - z)); band(g, p, t => w * .13 * m * Math.sin(Math.PI * t) * (1 - z) + .4, d ? o.tint : core, .97); }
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
