import { Container, Sprite, Texture } from 'pixi.js';
import { TAU, clamp, lerp, rng } from '../engine/math';
import type { Actor } from '../characters/actor';

/** Piccole forme disegnate al volo, nello stile spigoloso della tavola. */
type Draw = (g: CanvasRenderingContext2D, s: number) => void;
function make(w: number, h: number, draw: Draw): Texture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!; g.lineCap = 'round'; g.lineJoin = 'round'; draw(g, w); return Texture.from(c);
}
const poly = (g: CanvasRenderingContext2D, pts: number[][], col: string) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = col; g.fill(); };
function blob(seed: number, n: number) {
  return make(96, 96, g => {
    const r = rng(seed), pts: number[][] = [];
    for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * .35, d = 28 + r() * 17; pts.push([48 + Math.cos(a) * d, 48 + Math.sin(a) * d * .86]); }
    poly(g, pts, '#ffffff');
    g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip();
    poly(g, pts.map(([x, y]) => [x * .9 + 14, y * .9 + 18]), 'rgba(120,110,112,.55)'); g.restore();
  });
}
let T: ReturnType<typeof build> | null = null;
function build() {
  const glow = (stops: [number, string][]) => make(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [o, c] of stops) q.addColorStop(o, c); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  return {
    puff: [blob(3, 7), blob(11, 8), blob(23, 6)],
    shard: make(64, 64, g => poly(g, [[8, 40], [30, 6], [58, 30], [36, 58]], '#fff')),
    tri: make(64, 64, g => poly(g, [[32, 4], [60, 56], [4, 50]], '#fff')),
    streak: make(256, 16, g => { const q = g.createLinearGradient(0, 0, 256, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.75, '#fff'); q.addColorStop(1, 'rgba(255,255,255,.2)'); poly(g, [[0, 8], [200, 2], [256, 8], [200, 14]], '#fff'); g.globalCompositeOperation = 'source-in'; g.fillStyle = q; g.fillRect(0, 0, 256, 16); }),
    ring: make(256, 256, g => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 116, 0, TAU); g.stroke(); }),
    arc: make(128, 128, g => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(20, 64, 88, -.62, .62); g.stroke(); }),
    glow: glow([[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.55)'], [.6, 'rgba(255,255,255,.14)'], [1, 'rgba(255,255,255,0)']]),
    dot: make(32, 32, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 12, 0, TAU); g.fill(); }),
    page: make(64, 80, g => { poly(g, [[4, 6], [56, 2], [60, 74], [8, 78]], '#fff'); g.strokeStyle = 'rgba(40,34,34,.65)'; g.lineWidth = 4; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(14, 20 + i * 12); g.lineTo(i % 2 ? 40 : 50, 18 + i * 12); g.stroke(); } }),
    bolt: make(96, 128, g => poly(g, [[62, 4], [14, 70], [42, 66], [28, 124], [84, 48], [54, 54]], '#fff')),
    bubble: make(48, 48, g => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(24, 24, 18, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(); }),
    star: make(64, 64, g => poly(g, [[32, 0], [38, 26], [64, 32], [38, 38], [32, 64], [26, 38], [0, 32], [26, 26]], '#fff')),
    square: make(32, 32, g => { g.fillStyle = '#fff'; g.fillRect(4, 4, 24, 24); }),
  };
}
export const shapes = () => (T ??= build());

export interface Emit {
  tex: Texture; x: number; y: number; vx?: number; vy?: number; g?: number; drag?: number; life: number; delay?: number;
  r?: number; vr?: number; s0: number; s1?: number; sx?: number; sy?: number; a0?: number; a1?: number; tint?: number; add?: boolean; back?: boolean; hold?: number;
}
interface Bit { s: Sprite; e: Emit; t: number; vx: number; vy: number }
interface Ghost { m: Container; t: number; life: number; a: number; set: (a: number) => void }
interface Timed { c: Container; t: number; life: number; up: (q: number) => void }

/** Polvere, schegge, scie. Vive nelle coordinate del mondo. */
export class Fx {
  readonly back = new Container(); readonly front = new Container();
  private bits: Bit[] = []; private pool: Sprite[] = []; private ghosts: Ghost[] = []; private timeds: Timed[] = [];
  private R = rng(7);
  rnd(a = -1, b = 1) { return a + this.R() * (b - a); }

  emit(e: Emit) {
    if (this.bits.length > 420) return;
    const s = this.pool.pop() ?? new Sprite(); s.texture = e.tex; s.anchor.set(.5); s.tint = e.tint ?? 0xffffff; s.blendMode = e.add ? 'add' : 'normal'; s.visible = !e.delay;
    (e.back ? this.back : this.front).addChild(s); this.bits.push({ s, e, t: -(e.delay ?? 0), vx: e.vx ?? 0, vy: e.vy ?? 0 }); this.place(this.bits[this.bits.length - 1], 0);
  }
  /** oggetto del mondo con una durata: up riceve l'avanzamento 0..1 */
  timed(c: Container, life: number, up: (q: number) => void, front = false) { (front ? this.front : this.back).addChild(c); up(0); this.timeds.push({ c, t: 0, life, up }); }
  private place(b: Bit, q: number) {
    const e = b.e, k = lerp(e.s0, e.s1 ?? 0, 1 - Math.pow(1 - q, 2)), h = e.hold ?? .35;
    b.s.position.set(e.x, e.y); b.s.rotation = e.r ?? 0; b.s.scale.set(k * (e.sx ?? 1), k * (e.sy ?? 1)); b.s.alpha = lerp(e.a0 ?? 1, e.a1 ?? 0, clamp((q - h) / (1 - h)));
  }
  update(dt: number) {
    this.updateTimed(dt);
    for (let i = this.bits.length - 1; i >= 0; i--) {
      const b = this.bits[i], e = b.e; b.t += dt; if (b.t < 0) continue; b.s.visible = true;
      if (b.t >= e.life) { b.s.removeFromParent(); this.pool.push(b.s); this.bits.splice(i, 1); continue; }
      const d = Math.exp(-(e.drag ?? 0) * dt); b.vx *= d; b.vy = b.vy * d + (e.g ?? 0) * dt; e.x += b.vx * dt; e.y += b.vy * dt; e.r = (e.r ?? 0) + (e.vr ?? 0) * dt; this.place(b, b.t / e.life);
    }
    for (let i = this.ghosts.length - 1; i >= 0; i--) { const g = this.ghosts[i]; g.t += dt; if (g.t >= g.life) { g.m.destroy({ children: true }); this.ghosts.splice(i, 1); } else g.set(g.a * Math.pow(1 - g.t / g.life, 1.4)); }
  }
  private updateTimed(dt: number) { for (let i = this.timeds.length - 1; i >= 0; i--) { const o = this.timeds[i]; o.t += dt; if (o.t >= o.life) { o.c.destroy({ children: true }); this.timeds.splice(i, 1); } else o.up(o.t / o.life); } }
  clear() {
    for (const o of this.timeds) o.c.destroy({ children: true }); this.timeds = []; for (const b of this.bits) { b.s.removeFromParent(); this.pool.push(b.s); } this.bits = []; for (const g of this.ghosts) g.m.destroy({ children: true }); this.ghosts = []; }

  // ------------------------------------------------------------ ricette
  dust(x: number, y: number, dir = 0, n = 5, pow = 1, tint = 0x9c9189) {
    const S = shapes();
    for (let i = 0; i < n; i++) { const a = this.rnd(-1, 1); this.emit({ tex: S.puff[i % 3], x: x + a * 16 * pow, y: y - 5, vx: (dir * 150 + a * 130) * pow, vy: this.rnd(-95, -20) * pow, drag: 4.5, g: -30, life: this.rnd(.28, .52), r: this.rnd(0, 6), vr: this.rnd(-4, 4), s0: this.rnd(.16, .34) * pow, s1: .04, a0: .85, a1: .2, tint, back: i % 2 === 0 }); }
  }
  ring(x: number, y: number, r: number, tint = 0xdfd2c7, life = .35, flat = .22) { this.emit({ tex: shapes().ring, x, y, s0: r * .3 / 128, s1: r / 128, sy: flat, life, tint, a0: .9, a1: 0, hold: .1, back: true }); }
  streaks(x: number, y: number, dir: number, n = 5, tint = 0xdfd2c7, spread = 90) { for (let i = 0; i < n; i++) this.emit({ tex: shapes().streak, x: x - dir * this.rnd(0, 60), y: y + this.rnd(-spread, spread * .7), vx: -dir * this.rnd(60, 260), life: this.rnd(.16, .3), s0: this.rnd(.5, 1), s1: .7, sx: dir, sy: this.rnd(.35, .7), tint, a0: .75, a1: 0, hold: 0, back: i % 3 > 0 }); }
  sparks(x: number, y: number, n = 8, tint = 0xffd9a0, pow = 1) { for (let i = 0; i < n; i++) { const a = this.rnd(0, TAU), v = this.rnd(120, 420) * pow; this.emit({ tex: shapes().tri, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 900, drag: 1.5, life: this.rnd(.25, .5), r: a, vr: this.rnd(-12, 12), s0: this.rnd(.08, .2), s1: 0, tint }); } }
  /** copia della sagoma, per le scie */
  ghost(a: Actor, tint: number, alpha = .5, life = .25, fill = 1) {
    const m = a.rig.ghost(a.texture); const c = new Container(); c.addChild(m); c.position.copyFrom(a.view.position); m.scale.copyFrom(a.body.scale); m.position.copyFrom(a.body.position);
    const u = (m.shader as any).resources.rig.uniforms.uFlash as Float32Array; u[0] = (tint >> 16 & 255) / 255; u[1] = (tint >> 8 & 255) / 255; u[2] = (tint & 255) / 255; u[3] = fill;
    c.alpha = alpha; this.back.addChild(c); this.ghosts.push({ m: c, t: 0, life, a: alpha, set: v => { c.alpha = v; } });
  }
}
