import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { clamp, damp, lerp, noise1, smooth } from '../engine/math';
import { Rain, halo } from '../fx/ambient';
import { Diorama } from '../fx/diorama';
import { shapes } from '../fx/fx';
import { ARCH, CLOUDS, DATA, GATE, POSTS } from './select.set';

/**
 * QUELLO CHE SUCCEDE FUORI DALLA FINESTRA: la cabina che sale e scende, i fogli che scappano dall'archivio, chi rientra
 * con l'ombrello, i corvi. E sul davanzale il caffè dimenticato, che fuma ancora.
 */
interface Crow { s: Sprite; p: number; x: number; y: number; k: number; t: number; fly: number; vx: number; vy: number; f: number; mode: 'sit' | 'fly' | 'gone' }
interface Orbit { s: Sprite; a: number; v: number; rx: number; ry: number; y: number; k: number; back: Container; front: Container }
const RAIL = ARCH * .78, wrap = (v: number, m: number) => ((v + m) % (2 * m) + 2 * m) % (2 * m) - m;

export class Dusk {
  private t = Math.random() * 30; private clouds: { s: Sprite; v: number }[] = []; private cab = new Container(); private rose: Sprite; private crane: Sprite; private puffs: { s: Sprite; q: number }[] = []; private sheets: { g: Graphics; q: number; v: number; seed: number }[] = [];
  private lamps: { s: Sprite; a: number; seed: number; bad: boolean }[] = []; private crows: Crow[] = []; private wheel: Orbit[] = []; private walkers: { s: Sprite; kind: number; q: number; v: number }[] = []; private steam: { s: Sprite; q: number }[] = []; private wet = new Graphics(); private drops: { x: number; t: number }[] = []; private drips: { g: Graphics; x: number; y0: number; t: number }[] = []; private flash = new Sprite(Texture.WHITE); private rain = new Rain(1000, 900, .95); private warm: Sprite[] = [];

  constructor(private d: Diorama) {
    const P = d.props, T = DATA.tower as Record<string, number[]>;
    for (const [n, p, y, x, v, a] of CLOUDS) { const s = P.sprite(n, x, y); s.alpha = a; d.plane(p).addChild(s); this.clouds.push({ s, v }); }
    // la Torre: cabina, rosone, sfiato, gru, fogli
    const tw = d.plane(.101, .1); this.rose = halo(T.rose[0], T.rose[1], 74, 0xf3c26a, .5); this.crane = halo(T.crane[0], T.crane[1], 17, 0xff5a48, 1); this.cab.addChild(halo(0, 0, 24, 0xffc873, .95), new Graphics().rect(-3.4, -5, 6.8, 10).fill(0xffe2a6)); tw.addChild(this.rose, this.crane, this.cab);
    for (let i = 0; i < 6; i++) { const s = new Sprite(shapes().glow); s.anchor.set(.5); s.tint = 0xd9ccd0; tw.addChild(s); this.puffs.push({ s, q: i / 6 }); } for (let i = 0; i < 8; i++) { const g = new Graphics().poly([-3.4, -2.2, 3, -2.8, 3.6, 2, -3, 2.6]).fill(0xf0e4d0); tw.addChild(g); this.sheets.push({ g, q: i / 8, v: .1 + Math.random() * .06, seed: i * 9.1 }); }
    // luci della strada e del cancello
    const lamp = (z: number, p: number, x: number, y: number, r: number, a: number, bad = false) => { const s = halo(x, y, r, 0xf6c876, a); d.plane(z, p).addChild(s); this.lamps.push({ s, a, seed: x * .37 + y, bad }); }, L = DATA.lamp; POSTS.forEach(([x, y, k, f], i) => { lamp(.262, .26, x + L.post[0] * k * (f ? -1 : 1), y + L.post[1] * k, 76 * k, .6, i === 1); lamp(.262, .26, x + L.post[0] * k * (f ? -1 : 1), y + 2, 74 * k, .2); }); lamp(.404, .4, -GATE + L.gate[0], 716 + L.gate[1], 118, .8); lamp(.404, .4, -GATE, 716, 150, .13); lamp(.256, .3, 518, 604, 90, .4);
    // chi rientra per l'ultimo turno
    for (let i = 0; i < 3; i++) { const s = P.sprite(`walk${i * 4}`, 0, 0); d.plane(.263, .26).addChild(s); this.walkers.push({ s, kind: i, q: i / 3 + .08, v: .021 + i * .002 }); }
    // corvi: sui rami, sul pilastro, sul davanzale; e quelli che girano intorno alle guglie
    const sit = (z: number, p: number, x: number, y: number, k: number, f = 1) => { const s = P.sprite('crow0', x, y, k); s.scale.x *= f; d.plane(z, p).addChild(s); this.crows.push({ s, p, x, y, k, t: 1 + Math.random() * 4, fly: 0, vx: 0, vy: 0, f, mode: 'sit' }); }, tip = (id: 'a' | 'b', i: number) => (DATA.tips as Record<string, number[][]>)[id][i];
    for (const [i, f] of [[1, 1], [7, -1], [16, 1]] as const) { const [x, y] = tip('a', i); sit(.4021, .4, -566 + x, 722 + y, .56, f); } { const [x, y] = tip('b', 13); sit(.4021, .4, 604 - x, 720 + y, .52, -1); } sit(.4031, .4, GATE, 346, .6, -1); sit(.781, .78, RAIL + 222, 699, 1.18, -1); sit(.781, .78, RAIL - 262, 699, 1.02, 1); sit(.781, .78, RAIL - 412, 699, 1.12, 1);
    for (let i = 0; i < 5; i++) { const s = P.sprite('crow4', 0, 0), back = d.plane(.099, .1), front = d.plane(.102, .1); back.addChild(s); this.wheel.push({ s, a: i * 1.3, v: .2 + i * .024, rx: 118 + i * 34, ry: 15 + i * 5, y: 86 + i * 34, k: .15 + (i % 3) * .035, back, front }); }
    // sul davanzale: vapore, gocce, pioggia che rimbalza
    for (let i = 0; i < 5; i++) { const s = new Sprite(shapes().glow); s.anchor.set(.5); s.tint = 0xf0e6e2; d.plane(.781, .78).addChild(s); this.steam.push({ s, q: i / 5 }); } d.plane(.782, .78).addChild(this.wet); for (let i = 0; i < 5; i++) { const g = new Graphics().poly([0, -11, 2.6, 0, 1.6, 3, -1.6, 3, -2.6, 0]).fill({ color: 0xe6dde4, alpha: .85 }); d.plane(.806, .8).addChild(g); this.drips.push({ g, x: [-398, -352, 338, 372, 392][i], y0: [604, 366, 330, 470, 672][i], t: -Math.random() * 5 }); }
    this.flash.tint = 0xfff2e2; this.flash.blendMode = 'add'; this.flash.alpha = 0; const sheet = d.plane(.6, 0); sheet.addChild(this.flash, this.rain.c); this.rain.c.position.set(-30, 0); this.warm = [halo(ARCH * .8 - 300, 778, 250, 0xf0a050, .2), halo(ARCH * .8 + 390, 778, 250, 0xf0a050, .2)]; d.plane(.807, .8).addChild(...this.warm);
  }
  size(W: number) { this.rain.size(W + 60, 1000); this.flash.width = W; this.flash.height = 1080; }
  /** chi sta sul davanzale vola via quando qualcuno entra */
  scare() { for (const c of this.crows) if (c.mode === 'sit' && (c.p > .7 || Math.random() < .4)) { c.mode = 'fly'; c.fly = 0; c.t = Math.random() * .22; const f = c.x < RAIL + 60 ? -1 : 1; c.f = f; c.vx = f * (260 + Math.random() * 160); c.vy = -300 - Math.random() * 120; } }
  /** e quando la sala si svuota torna */
  settle() { for (const c of this.crows) if (c.mode === 'gone') { c.mode = 'sit'; c.s.visible = true; c.s.position.set(c.x, c.y); c.s.alpha = 0; c.s.rotation = 0; } }

  update(dt: number, C: number, bolt: number) {
    this.t += dt; const t = this.t, P = this.d.props; this.rain.update(dt, C * .5); this.flash.alpha = bolt * .3;
    for (const c of this.clouds) c.s.x = wrap(c.s.x + c.v * dt, 1420);
    // cabina: sale, si ferma, ci ripensa
    { const S = DATA.shaft, q = (t / 30) % 1, z = (q < .5 ? smooth(clamp(q * 2.3 - .08)) : 1 - smooth(clamp((q - .5) * 2.3 - .08))) * (S.length - 1), n = Math.min(S.length - 2, Math.floor(z)), u = z - n; this.cab.position.set(lerp(S[n][0], S[n + 1][0], u), lerp(S[n][1], S[n + 1][1], u)); }
    this.rose.alpha = .42 + .1 * noise1(t * .7, 3); this.crane.alpha = Math.pow(Math.max(0, Math.sin(t * 2.6)), 3); const V = (DATA.tower as Record<string, number[]>);
    for (const p of this.puffs) { p.q = (p.q + dt * .13) % 1; const q = p.q; p.s.position.set(V.vent[0] + 26 * q + 7 * Math.sin(q * 7 + t * .3), V.vent[1] - 62 * q); p.s.scale.set(.09 + q * .3); p.s.alpha = .34 * Math.sin(Math.PI * Math.min(1, q * 1.15)) * (1 - q * .3); }
    for (const p of this.sheets) { p.q += dt * p.v; if (p.q > 1) { p.q -= 1; p.seed = Math.random() * 99; } const q = p.q; p.g.position.set(V.papers[0] - 190 * q - 30 * Math.sin(q * 9 + p.seed), V.papers[1] - 34 * Math.sin(q * 3.4) + 190 * q * q + 12 * Math.sin(q * 16 + p.seed)); p.g.rotation = Math.sin(q * 13 + p.seed) * 1.2; p.g.scale.set(1, .45 + .55 * Math.abs(Math.cos(q * 19 + p.seed))); p.g.alpha = clamp(q * 8) * clamp((1 - q) * 5); }
    for (const l of this.lamps) { const n = l.bad ? (noise1(t * 9, l.seed) > -.1 && noise1(t * 1.1, l.seed) > -.4 ? 1 : .15) : .93 + .07 * noise1(t * 3, l.seed); l.s.alpha = damp(l.s.alpha, l.a * n, 26, dt); }
    this.warm.forEach((s, i) => { s.alpha = .2 + .05 * noise1(t * 4, i * 5) + .03 * noise1(t * 11, i); });
    // strada: si parte dal cancello e si rimpicciolisce fino alla curva
    for (const w of this.walkers) { w.q += dt * w.v; if (w.q > 1) w.q -= 1.12; const q = clamp(w.q), y = lerp(728, 667, Math.pow(q, .8)), x = lerp(-66, 62, smooth(q) * .4 + q * .6) + (w.kind - 1) * 9 * (1 - q), k = lerp(.68, .22, Math.pow(q, .8)); w.s.texture = P.tex(`walk${w.kind * 4 + Math.floor(t * 4.6 + w.kind) % 4}`); const z = P.size(`walk${w.kind * 4 + Math.floor(t * 4.6 + w.kind) % 4}`); w.s.anchor.set(z.ax, z.ay); w.s.scale.set(k / z.s); w.s.position.set(x, y); w.s.alpha = w.q < 0 ? 0 : clamp((1 - q) * 7) * .95; }
    this.birds(dt); this.sill(dt);
  }
  private pose(c: Crow | Orbit, i: number, k: number, f: number) { const n = `crow${i}`, z = this.d.props.size(n); c.s.texture = this.d.props.tex(n); c.s.anchor.set(z.ax, z.ay); c.s.scale.set(k / z.s * f, k / z.s); }
  private birds(dt: number) {
    const t = this.t; for (const c of this.crows) {
      c.t -= dt; if (c.mode === 'sit') { c.s.alpha = Math.min(1, c.s.alpha + dt * 2); if (c.t <= 0) { const r = Math.random(), i = r < .5 ? 0 : r < .85 ? 1 : 2; this.pose(c, i, c.k, c.f); c.t = i === 2 ? .35 : i === 1 ? .8 + Math.random() * 1.6 : 1.5 + Math.random() * 5; } c.s.y = c.y + (c.t < .1 ? -1.5 * c.k : 0); continue; }
      if (c.mode === 'gone' || c.t > 0) continue; c.fly += dt; c.vy += (c.fly < .5 ? -500 : 60) * dt; c.vx += Math.sign(c.vx) * 320 * dt; c.s.x += c.vx * dt * c.k * .8; c.s.y += c.vy * dt * c.k * .8; c.s.rotation = clamp(c.vy / 1400, -.5, .3) * c.f; this.pose(c, 3 + Math.floor(c.fly * 15) % 4, c.k, c.f); c.s.alpha = clamp((1.7 - c.fly) * 2); if (c.fly > 1.7) { c.mode = 'gone'; c.s.visible = false; }
    }
    for (const o of this.wheel) { o.a += dt * o.v; const s = Math.sin(o.a), c = Math.cos(o.a), far = s < 0, want = far ? o.back : o.front; if (o.s.parent !== want) want.addChild(o.s); const glide = noise1(t * .4, o.rx) > .05, z = 1 + .24 * s; this.pose(o, glide ? 4 : 3 + Math.floor(t * 8 + o.rx) % 4, o.k * z, 1); o.s.scale.x *= Math.abs(s) < .14 ? Math.sign(-s) * Math.max(.4, Math.abs(s) / .14) : -Math.sign(s); o.s.position.set(-2 + c * o.rx, o.y + s * o.ry + 7 * noise1(t * .5, o.k * 90)); o.s.rotation = .16 * c; o.s.alpha = far ? .55 : .85; }
  }
  private sill(dt: number) {
    const [mx, my] = DATA.mug, t = this.t; for (const p of this.steam) { p.q = (p.q + dt * .3) % 1; const q = p.q; p.s.position.set(RAIL + mx + 9 * Math.sin(q * 6 + t * .7) * q, my - 4 - 70 * q); p.s.scale.set(.09 + .13 * q, .16 + .26 * q); p.s.alpha = .3 * Math.sin(Math.PI * q); }
    if (Math.random() < dt * 26) this.drops.push({ x: RAIL + (Math.random() * 2 - 1) * 480, t: 0 }); const g = this.wet.clear(); this.drops = this.drops.filter(o => (o.t += dt) < .17); for (const o of this.drops) { const u = o.t / .17, h = Math.sin(u * 3); for (const [d, k] of [[-1, .8], [.1, 1.15], [1, .7]]) { const x = o.x + d * (2 + 3 * u), X = o.x + d * (3 + 9 * u), y = 696.5 - 8.5 * h * k; g.poly([x - .8, 697, X - .2, y, X + .3, y - .4, x + .8, 697]); } } if (this.drops.length) g.fill({ color: 0xf0e6dc, alpha: .8 });
    for (const o of this.drips) { o.t += dt; const h = 698 - o.y0; if (o.t < 0) { o.g.visible = o.t > -.8; o.g.scale.set(1 + o.t * .9); o.g.position.set(ARCH * .8 + o.x, o.y0 + 10); continue; } const y = 900 * o.t * o.t; o.g.scale.set(1, 1 + o.t * 1.4); o.g.y = o.y0 + 10 + y; if (y > h) { o.t = -1.5 - Math.random() * 6; o.g.visible = false; for (let i = 0; i < 2; i++) this.drops.push({ x: o.g.x + i * 5 - 2, t: 0 }); } }
  }
}
