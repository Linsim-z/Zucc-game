import { Container, Graphics } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { UI, txt } from '../ui/ui';
import { part } from './art';
import { clamp, ease, lerp, smooth } from './beast';
import { Folk } from './folk';
import { FolkPose, Look, Mood, Person, REST } from './person';

/**
 * DALLA VITA IN SU: giacca e cravatta fin dove arriva l'inquadratura, sotto il pigiama. Va a scatti perché ha poca linea.
 * L'inquadratura lo protegge; quando la lancia per condividere lo schermo resta in ciabatte, e lì si vergogna.
 */
const LOOK: Look = { id: 'rm', face: 'numb', shoe: 'rm-slip' }, LAG = ['…mi sentite?', 'Siete in muto?', 'Mi vedete?', 'Ho cambiato stanza.'];
/** la finestra della chiamata con la barra dei comandi */
const window_ = () => { const c = new Container(), a = part('rm-frame'), b = part('rm-bar', 0, 150); c.addChild(a); return { c, a, b }; };
export class Remote extends Person {
  private w0 = window_(); private bare = false; private still = 0; private go_ = .8; private off = 0; private seenX = 0; private kicked = false; private hidden = 0; private n0 = 0; private pop = 1;
  constructor(A: Arena, home: number) {
    super(A, home, 70, LOOK); this.gait = { amp: 34, lift: 10, drag: .8, arms: .3 }; this.n0 = this.n; this.seenX = home; this.byes = ['Devo saltare su un’altra.', 'Vi sento a scatti. Ciao!', 'Lascio la parola.']; this.f.c.addChildAt(this.w0.c, 0); this.f.c.addChild(this.w0.b);
    this.moves = {
      condividi: { near: 90, far: 620, wind: .75, T: 1.15, rest: .9, after: .9, odds: 1.4, on: () => { this.say('Vi condivido lo schermo.', 1.3); A.sfx('blip', .5, 1.1, this.x); }, go: () => this.share(), end: () => { this.bare = false; this.pop = 0; A.sfx('pop', .5, 1.2, this.x); } },
      linea: { near: 180, far: 1000, wind: .6, T: .95, rest: .6, after: 1.2, on: () => { this.say(LAG[this.n0++ % LAG.length], 1.1); A.sfx('zip', .3, .5, this.x); }, load: () => { this.still = .1; }, go: () => this.jump(), run: (dt, _q, t) => this.arriveBehind(dt, t), end: () => { this.hidden = 0; } },
    };
  }
  override frail(b: Blow) { return super.frail(b) * (this.bare ? 1.5 : this.busy ? 1 : .6); }
  /** la finestra parte, arriva grande e torna indietro */
  private share() {
    const A = this.A, d = this.dir, c = new Container(), k = this.K * this.scale, f = part('rm-frame', 0, 0, k), t0 = txt('condivisione\nin corso…', { size: 21, font: UI, bold: true, color: 0xf3eadc, anchor: [.5, .5], align: 'center', lh: 20, shadow: 1 }), x0 = this.x, y0 = this.y - 548 * this.K; c.addChild(f, t0); t0.y = -8; this.bare = true; let hit = 0; A.sfx('whoosh', .8, .8, this.x);
    A.add(c, 'front', (dt, t) => { const q = t / 1.1; if (q >= 1 || this.out) return false; const e = Math.sin(Math.PI * clamp(q)), x = lerp(x0, this.x, q) + d * e * 470, z = 1 + .55 * e; c.position.set(x, y0 + 40 * e + 8 * Math.sin(t * 9)); c.scale.set(z); c.rotation = d * .1 * Math.sin(q * 6.28); hit -= dt; if (dt > 0 && hit <= 0 && q > .06 && A.bite(x - 66 * z, x + 66 * z, c.y - 52 * z, c.y + 52 * z, 11, x - d * 40 * (q < .5 ? 1 : -1), { kx: 300, ky: 140 })) { hit = 9; A.sfx('thud', .6, 1.2, x); } return true; });
  }
  /** resta un fermo immagine; lui intanto ha cambiato stanza */
  private jump() {
    const A = this.A, k = this.K * this.scale, g = new Folk(LOOK, k), w = window_(), c = new Container(), wheel = new Graphics(), x = this.x, y = this.y; w.c.addChild(w.b); g.yaw = this.yaw; g.set({ ...REST, fx: 120, fy: 60, nx: -130, ny: 90, head: -8 }); g.snap(); g.mood = 'yell'; g.update(.001, 99); this.dress(w, g, 1); g.c.addChildAt(w.c, 0); g.c.tint = 0xa9c4cc; c.addChild(g.c, wheel); c.position.set(x, y); this.hidden = 1; this.kicked = false; A.sfx('zip', .7, .5, x);
    A.add(c, 'mid', (_, t) => { wheel.clear(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, on = (Math.floor(t * 12) % 8 + 8 - i) % 8; wheel.circle(Math.cos(a) * 20, -166 + Math.sin(a) * 20, 4.6).fill({ color: 0xf3eadc, alpha: 1 - on * .11 }); } if (t > .85) { this.pixels(x, y); return false; } return true; });
    A.later(.36, () => { if (this.out || this.mode !== 'strike') return; const p = A.me, [l, r] = A.bounds; let to = p.x - p.facing * 118; if (to < l + 60 || to > r - 60) to = p.x + p.facing * 118; this.x = this.seenX = to; this.dir = this.yaw = Math.sign(p.x - to) || 1; });
  }
  private pixels(x: number, y: number) { const A = this.A; A.sfx('blip', .4, .7, x); for (let i = 0; i < 26; i++) { const s = A.rnd(7, 15), g = new Graphics().rect(-s / 2, -s / 2, s, s).fill([0x33405c, 0x7fa3ad, 0xc8c4ac, 0x8fa3bd, 0x39323f][i % 5]), X = x + A.rnd(-56, 56), Y = y - A.rnd(6, 200), v = A.rnd(-60, 60), T = A.rnd(.3, .7); A.add(g, 'front', (_, t) => { g.position.set(X + v * t, Y - 50 * t); g.scale.set(1 - t / T); return t < T; }); } }
  /** calcio con la ciabatta a coniglio */
  private arriveBehind(_dt: number, t: number) { if (t > .4) this.hidden = 0; if (t > .62 && !this.kicked) { this.kicked = true; const A = this.A, d = this.dir; A.sfx('squeak', .9, .9, this.x); if (A.bite(this.x + d * 10, this.x + d * 124, this.y - 150, this.y, 10, this.x, { kx: 420, ky: 240 })) A.word('SQUIK', this.x + d * 90, this.y - 190, { size: 44, color: 0xffb4a4, ui: true, T: .6 }); } return true; }
  protected override fumble() { this.hidden = 0; this.bare = false; }
  protected override gone_(d: number) { this.hidden = 0; super.gone_(d); }
  protected roam(dt: number, d: number) { this.stalk(dt, d, 104, 210, 110); }
  override get alive() { return super.alive && !this.hidden; }

  protected act(p: FolkPose): [Mood, number] {
    const m = this.mode, q = this.wq, t = this.t, a = this.atk;
    if (this.bare) { const s = Math.sin(t * 16) * 3; p.lean = 8; p.curl = 22; p.head = 12 + s; p.nx = -14; p.ny = 236; p.fx = 26; p.fy = 238; p.ax = 14; p.bx = -12; p.ar = -10; return ['ouch', 18]; }
    if (a === 'linea' && m === 'strike') { const u = this.mt; if (u > .4) { this.plant = true; const e = u < .58 ? -smooth((u - .4) / .18) : ease.outBack(clamp((u - .58) / .12)) * (1 - smooth((u - .78) / .16)); p.bx = e < 0 ? e * 80 : e * 210; p.by = e < 0 ? e * 40 : -e * 110; p.br = -34 * Math.max(0, e); p.lean = e < 0 ? 8 : -16 * e; p.nx = -140; p.ny = 90; p.fx = 140; p.fy = 90; } return ['yell', 40]; }
    if (a === 'condividi' && m === 'wind') { const e = ease.outBack(q); p.nx = lerp(-92, -160, e); p.ny = lerp(200, -20, e); p.fx = lerp(96, 60, e); p.fy = lerp(200, 40, e); p.lean = -10 * e; p.head = -6; return ['yell', 18]; }
    if (a === 'linea' && m === 'wind') { p.fx = 60; p.fy = -10; p.fr = -60; p.head = 12; p.lean = 8; return ['yell', 14]; }
    const g = Math.sin(t * 2.3 + this.n), h = Math.sin(t * 1.7); p.nx = -118 - 14 * g; p.ny = 108 - 24 * g; p.fx = 112 + 16 * h; p.fy = 112 + 26 * h; p.head += 4 * h; p.curl = 6; return [Math.sin(t * 1.1 + this.n) > .1 ? 'yell' : 'numb', 12];
  }
  /** la finestra gli sta dietro, la barra dei comandi davanti */
  private dress(w: ReturnType<typeof window_>, f: Folk, k: number) { const sd = f.way, y = Math.abs(f.yaw), set = (s: { scale: { x: number; y: number; set(x: number, y: number): void } }, e: number) => s.scale.set(Math.abs(s.scale.y) * sd * e, Math.abs(s.scale.y)); w.c.position.set(f.neck.x * .55 + 6 * y, f.neck.y - 62); w.c.scale.set(k); w.b.position.set(f.neck.x * .55 + 6 * y, f.neck.y + 92); set(w.a, lerp(1, .9, y)); set(w.b, lerp(1, .9, y)); }
  protected override wear(dt: number) {
    // poca linea: resta fermo un attimo e poi recupera di colpo
    if (dt > 0) { this.go_ -= dt; if (this.go_ < 0 && this.mode === 'idle') { this.go_ = .5 + .9 * Math.random(); this.still = .16 + .2 * Math.random(); } this.still -= dt; const gap = this.x - this.seenX; if (this.still <= 0 || Math.abs(gap) > 90) this.seenX += gap * (1 - Math.exp(-34 * dt)); this.off = this.seenX - this.x; this.pop = Math.min(1, this.pop + dt * 5); }
    this.c.x = this.mode === 'out' ? 0 : this.off; this.c.alpha = this.hidden ? 0 : 1; const w = this.w0; this.dress(w, this.f, this.pop < 1 ? ease.outBack(this.pop) : 1); w.c.visible = w.b.visible = !this.bare && this.mode !== 'out' && !this.has('hang'); const j = this.still > 0 && this.mode === 'idle' ? 1 : 0; this.f.c.alpha = j && Math.floor(this.t * 24) % 5 === 0 ? .72 : 1;
  }
}
