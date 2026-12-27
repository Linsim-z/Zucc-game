import { Graphics } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { part } from './art';
import { Beast, DEG, clamp, ease, lerp, smooth } from './beast';
import { P, Plane, cable, pair, spline } from './parts';

/**
 * LA GRAFFETTA PREMUROSA: un filo di ferro che cambia forma. Indovina che cosa si sta per fare, lo dice ad alta voce e
 * attacca proprio lì: basta fare il contrario del suo consiglio. Quando sbaglia previsione si piega, e deve raddrizzarsi.
 */
const N = 44, SHAPES = { clip: [[-18, 112], [-18, 252], [-4, 286], [30, 288], [46, 256], [46, 62], [28, 22], [-26, 20], [-50, 58], [-50, 296], [-26, 342], [50, 344], [78, 300], [78, 126]] } as Record<string, P[]>;
/** divide una linea in N punti a distanza uguale: così ogni forma si trasforma nell'altra senza strappi */
const even = (p: P[], sub = 8): P[] => { const s = spline(p, sub), d = [0]; for (let i = 1; i < s.length; i++) d.push(d[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1])); const L = d[d.length - 1], o: P[] = []; for (let i = 0, k = 0; i < N; i++) { const t = L * i / (N - 1); while (k < s.length - 2 && d[k + 1] < t) k++; const q = clamp((t - d[k]) / Math.max(1e-6, d[k + 1] - d[k])); o.push([lerp(s[k][0], s[k + 1][0], q), lerp(s[k][1], s[k + 1][1], q)]); } return o; };
const coil = (h: number, r: number, turns = 5): P[] => { const o: P[] = []; for (let i = 0; i < N; i++) { const q = i / (N - 1); o.push([r * Math.sin(q * turns * 6.283 + 1.57) * (1 - .12 * q), 14 + h * q]); } return o; };
type Wish = 'saltare' | 'scappare' | 'colpirmi'; const SAY: Record<Wish, string[]> = { saltare: ['Sembra che tu stia per saltare.', 'Vuoi un aiuto a saltare?'], scappare: ['Sembra che tu stia per scappare.', 'Ti accompagno verso l’uscita?'], colpirmi: ['Sembra che tu voglia colpirmi.', 'Posso aiutarti a colpirmi?'] };
export class Clip extends Beast {
  protected override K = .46; private g = new Graphics(); private pad = new Plane('cl-pad', 12, 2); private p: P[] = even(SHAPES.clip); private v: P[] = this.p.map(() => [0, 0]); private to: P[] = this.p; private eyes = pair(25, 25, 'blue', 0x9b939f); private brows = [part('cl-brow'), part('cl-brow')]; private E: P = [14, 286]; private reach = 0; private hitMe = false; private wish: Wish = 'colpirmi'; private hop = 0; private hops = 0; private gap = 0; private count = { air: 0, far: 0, near: 0 }; private line = 0;
  constructor(A: Arena, home: number) {
    super(A, home, 76, { w: 38, h: 160, mass: .8 }); this.turn = 44; this.pivot = 30; this.quiet = true; this.byes = ['Era un piacere.', 'Non mostrare più questo consiglio.', 'Chiudo il suggerimento.']; this.c.addChild(this.pad.k.mesh, this.g, ...this.eyes.map(e => e.c), ...this.brows);
    const tell = (w: Wish) => () => { this.hitMe = false; this.reach = 0; this.say(SAY[w][this.line++ % 2], 1.3); A.sfx('pop', .5, 1.5, this.x); }, miss = () => { this.reach = 0; if (!this.hitMe) this.crook(); };
    this.moves = {
      lancia: { far: 1000, can: () => this.wish === 'scappare', wind: 1.05, T: .5, rest: .35, after: 1, on: tell('scappare'), go: () => A.sfx('spring', .8, 1.4, this.x), run: (_, q) => { this.reach = q < .34 ? ease.out4(q / .34) : 1 - ease.io3((q - .34) / .66); if (!this.hitMe && q < .5 && A.bite(this.x + this.dir * 20, this.x + this.dir * (60 + 560 * this.reach), this.y - 128, this.y - 66, 11, this.x, { kx: 380, ky: 120 })) this.got('clink'); }, end: miss },
      antenna: { far: 1000, can: () => this.wish === 'saltare', wind: 1.05, T: .62, rest: .35, after: 1, on: tell('saltare'), go: () => A.sfx('spring', .8, 1.7, this.x), run: (_, q) => { this.reach = q < .3 ? ease.out4(q / .3) : 1 - ease.io3((q - .3) / .7); const d = this.dir, L = 150 + 420 * this.reach; if (!this.hitMe && q < .55) for (let i = 2; i < 9; i++) { const u = i / 8, X = this.x + d * L * .78 * u, Y = this.y - 90 - L * .72 * u; if (A.bite(X - 26, X + 26, Y - 26, Y + 26, 10, this.x, { kx: 260, ky: -200 })) { this.got('clink'); break; } } }, end: miss },
      molla: { far: 1000, can: () => this.wish === 'colpirmi', wind: 1.05, T: 2.5, rest: .4, after: 1, on: tell('colpirmi'), go: () => { this.hops = this.hop = this.gap = 0; }, run: dt => this.bounce(dt), end: () => { this.vx = 0; miss(); } },
    };
  }
  private got(s: 'clink' | 'ball') { this.hitMe = true; this.A.sfx(s, .8, 1.1, this.A.me.x); this.A.sfx('ding', .4, 1.4, this.x); }
  /** ha sbagliato previsione */ private crook() { if (this.out || this.ko > 0) return; this.go('storta'); this.A.sfx('creak', .8, 1.5, this.x); this.say(this.line % 2 ? 'Ah. Pensavo di sì.' : 'Consiglio non pertinente.', 1.4); }
  override frail(b: Blow) { return super.frail(b) * (this.mode === 'storta' ? 1.6 : 1); }
  /** tre salti da molla su chi sta vicino */
  private bounce(dt: number) {
    const A = this.A; if (!this.grounded) return true;
    if (this.hop) { this.hop = 0; this.gap = .08; this.vx *= .2; this.squash.kick(-5); A.sfx('tock', .5, 1.2, this.x); A.fx.dust(this.x, A.G, 0, 5, .8, 0x8a7d84); if (Math.abs(A.me.x - this.x) < 86 && A.bite(this.x - 70, this.x + 70, this.y - 110, this.y, 8, this.x, { kx: 240, ky: 200 })) this.got('ball'); }
    this.gap -= dt; if (this.gap > 0) return true; if (this.hops >= 3) return false; this.hops++; this.hop = 1; this.vy = -700; this.grounded = false; this.vx = clamp((this.prey.x - this.x) * 2.1, -400, 400); this.face(this.prey.x); A.sfx('spring', .7, 1 + this.hops * .15, this.x); this.squash.kick(3); return true;
  }
  protected override extra(dt: number, d: number, a: number) {
    const m = this.A.me, c = this.count; c.air = c.air * Math.exp(-dt * .9) + (m.grounded ? 0 : dt * 2.2); c.far = c.far * Math.exp(-dt * .9) + (a > 330 || m.vx * d > 120 && a > 200 ? dt : 0); c.near = c.near * Math.exp(-dt * .9) + (a <= 330 ? dt * .9 : 0); if (this.mode === 'idle') this.wish = c.air > c.far && c.air > c.near ? 'saltare' : c.far > c.near ? 'scappare' : 'colpirmi';
    if (this.mode !== 'storta') return false; this.walk(0, dt); if (this.mt > 1.9) { this.go('idle'); this.wait = .5; this.A.sfx('chime', .4, 1.6, this.x); } return true;
  }
  protected roam(dt: number, d: number) { const p = Math.sin(this.t * 1.1 + this.home); this.stalk(dt, d, 128, 300 + 70 * p, 190); }
  protected override fumble() { this.reach = 0; this.hop = 0; }

  // ---------------------------------------------------------------- le forme
  private shape(): [P[], P] {
    const f = this.feel, t = this.t, d = this.dir, m = this.mode, r = this.reach / (this.K * this.scale), q = this.wq, w = this.atk;
    if (f === 'bye' && this.mt > .8) { const o: P[] = []; for (let i = 0; i < N; i++) { const a = i / (N - 1) * 6.283, s = Math.sin(a); o.push([84 * s * s * s, 190 + 76 * Math.cos(a) - 28 * Math.cos(2 * a) - 11 * Math.cos(3 * a) - 4 * Math.cos(4 * a)]); } return [o, [0, 214]]; }
    if (f === 'dizzy' || m === 'storta') { const k = m === 'storta' ? 1 - ease.outElastic(clamp((this.mt - 1.35) / .5)) : 1, b = (62 + 5 * Math.sin(t * 7)) * k * d; return [even(SHAPES.clip).map(([x, y], i) => { const u = smooth((y - 120) / 90), a = b * u * DEG, X = x + 6 * Math.sin(i * 1.3) * k, Y = y - 130; return u ? [X * Math.cos(a) + Y * Math.sin(a) * u, 130 + Y * Math.cos(a) - X * Math.sin(a)] : [X, y]; }), [14 + 96 * Math.sin(b * DEG), 130 + 140 * Math.cos(b * DEG)]]; }
    if (f === 'ouch' || this.has('hang')) return [coil(300 + 30 * Math.sin(t * 20), 44, 4), [0, 318]];
    if (f === 'sleep') { const b = 3 * Math.sin(t * 2); return [even([[-120, 12], [-60, 10], [60, 12], [110, 30], [96, 62], [20, 66], [-80, 62], [-128, 78], [-116, 112 + b], [-40, 116 + b], [60, 112 + b], [98, 96 + b]]), [36, 118 + b]]; }
    if (w === 'lancia' && (m === 'wind' || m === 'strike')) {
      if (m === 'wind') { const e = ease.io3(clamp(q * 1.4)), s = 24 * e * Math.sin(t * 26) * q * .3; return [even([[-30 * d, 16], [34 * d, 14], [52 * d, 52], [0, 82], [-56 * d, 108], [-60 * d, 168], [0, 214], [lerp(20, -70, e) * d, 232 + s], [lerp(70, -20, e) * d, 236], [lerp(120, 56, e) * d, 232 - s]]), [lerp(20, -26, e) * d, 264]]; }
      const L = 90 + 560 * r * .42 * 1.04 / .42; return [even([[-30 * d, 16], [30 * d, 14], [44 * d, 50], [8 * d, 90], [-24 * d, 150], [0, 214], [40 * d, 234], [L * .5 * d, 236], [L * d, 234]]), [30 * d, 262]];
    }
    if (w === 'antenna' && (m === 'wind' || m === 'strike')) {
      if (m === 'wind') { const e = ease.io3(clamp(q * 1.4)); return [even([[-34 * d, 14], [40 * d, 14], [58 * d, 40], [0, 58], [-54 * d, 78], [-46 * d, 112], [30 * d, 124], [40 * d, lerp(200, 150, e)], [14 * d, lerp(260, 170, e)], [34 * d, lerp(320, 196, e)]]), [-4 * d, lerp(280, 188, e)]]; }
      const L = 220 + 780 * r * .42; return [even([[-34 * d, 14], [36 * d, 14], [50 * d, 46], [0, 76], [-22 * d, 130], [10 * d, 190], [L * .4 * d, 190 + L * .32], [L * .8 * d, 190 + L * .72]]), [2 * d, 214]];
    }
    if (w === 'molla' && (m === 'wind' || m === 'strike')) { const h = m === 'wind' ? lerp(240, 116, ease.io3(q)) + 9 * Math.sin(t * 30) * q : this.grounded ? 150 : clamp(230 - this.vy * .12, 150, 320); return [coil(h, 52), [0, h + 40]]; }
    if (m === 'rest' || f === 'dance') { const o = SHAPES.clip.map(([x, y]) => [x + 10 * Math.sin(t * 9 + y * .02) * (y / 340), y] as P); return [even(o), [14, 286]]; }
    // a riposo: respira, e ogni tanto l'estremità di fuori si alza come un dito
    const b = 5 * Math.sin(t * 1.9), h = this.q('dito', m === 'idle' && Math.sin(t * .8 + this.home) > .55 ? 1 : 0, 7), o = SHAPES.clip.map(([x, y], i) => [x + b * .5 * (y / 340), y + b * (y / 340) - (i === 13 ? -190 * h : i === 12 ? -30 * h : 0) + (i === 13 ? 0 : 0)] as P); o[13][0] += 62 * h * (d > 0 ? 1 : .4); return [even(o), [14, 286 + b]];
  }
  protected pose(dt: number) {
    const [to, e] = this.shape(), k = dt, a = this.a, f = this.feel, t = this.t, hard = this.mode === 'strike', S = hard ? 2600 : 520, C = hard ? 74 : 26, ca = Math.cos(a), sa = Math.sin(a), lean = this.q('ln', clamp(this.vx * .16, -26, 26), 8); this.to = to; const n = Math.max(1, Math.ceil(k / .009));
    for (let s = 0; s < n && k > 0; s++) { const h = k / n; for (let i = 0; i < N; i++) { const p = this.p[i], v = this.v[i]; v[0] += ((to[i][0] - p[0]) * S - v[0] * C) * h; v[1] += ((to[i][1] - p[1]) * S - v[1] * C) * h; p[0] += v[0] * h; p[1] += v[1] * h; } }
    const plane = !(hard || this.mode === 'wind') ? 1 : 0, w = this.q('pl', plane, 12), X = (x: number, y: number, z: number) => x * lerp(1, ca, w) + z * sa * w - lean * (y / 340); const pts = this.p.map(([x, y], i) => [X(x, y, 30 * Math.cos(i / N * 9)), -y - 14] as P), g = this.g; g.clear(); cable(g, pts, 16, 0x9aa2ae, 0xf6f1ea, 3);
    this.E = [this.q('ex', e[0], hard ? 40 : 16), this.q('ey', e[1], hard ? 40 : 16)]; const [gx, gy] = this.gaze, big = this.feel === 'wind' ? 1.12 : 1; this.eyes.forEach((q, i) => { const s = i ? 1 : -1, ex = X(this.E[0] + s * 27 * lerp(1, ca, w), this.E[1], 26), ey = -this.E[1] - 14 - (i ? 6 : 0); q.c.position.set(ex, ey); q.c.scale.set(big); q.update(dt, { look: [gx, gy], lid: f === 'sleep' ? 1 : f === 'rest' ? .35 : f === 'dizzy' || this.mode === 'storta' ? .2 : 0, mode: f === 'dizzy' || this.mode === 'storta' ? 'swirl' : f === 'ouch' ? 'wince' : f === 'sleep' ? 'shut' : 'open' }); const B = this.brows[i], up = this.s('b' + i, this.mode === 'idle' ? 8 * Math.max(0, Math.sin(t * 1.3 + i * .6)) : f === 'wind' ? 14 : 0, 240, 13); B.position.set(ex + s * 2, ey - 38 - up); B.rotation = s * (f === 'wind' ? -.24 : f === 'strike' ? .34 : f === 'rest' || this.mode === 'storta' ? -.42 : -.08); });
    // il foglio: lo porta in giro come un tappeto, e l'onda corre quando si muove
    const v = clamp(Math.abs(this.vx) / 130), up = this.grounded ? 1 : 0, sh = this.q('pad', up, 14); this.pad.k.mesh.alpha = sh; this.pad.set(a * .5, (u, z, p) => { p.x = (u - .5) * 236; p.z = (.5 - z) * 210; p.y = 6 + (9 * v + 3) * Math.sin(u * 6 - t * 9 * Math.sign(this.vx || 1)) * (.4 + .6 * Math.abs(u - .5) * 2) + 18 * Math.pow(Math.abs(u - .5) * 2, 6); }, 0, 6);
  }
}
