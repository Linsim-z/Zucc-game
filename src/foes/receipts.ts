import { Graphics } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { Strip, part } from './art';
import { clamp, ease, lerp, smooth } from './beast';
import { FolkPose, Mood, Person } from './person';

/**
 * LA NOTA SPESE: una mummia di scontrini mai rimborsati. Frusta con una striscia e tira a sé chi prende. Ogni volta che
 * perde un terzo della vita trova il capo del rotolo: gira su se stessa come una trottola, si srotola, e resta più sottile.
 */
export class Receipts extends Person {
  private strip = new Strip('re-strip', 22); private long = 0; private hitMe = false; private layer = 0; private thin = 1; private rib = new Graphics(); private spinA = 0; private own = false; private pull = 0;
  constructor(A: Arena, home: number) {
    super(A, home, 72, { id: 're', face: 'numb', shoe: 're-foot' }); this.gait = { amp: 44, lift: 12, drag: .75, arms: .2 }; this.byes = ['Rimborso a novanta giorni.', 'Allego originale.', 'Manca il totale.']; this.f.c.addChild(this.strip.mesh, this.rib);
    this.moves = {
      frusta: { near: 0, far: 440, wind: .62, T: .5, rest: .6, after: .8, odds: 1.5, on: () => { this.hitMe = false; A.sfx('paper', .5, .8, this.x); }, go: () => { A.sfx('rip', .7, 1.3, this.x); A.sfx('whoosh', .6, 1.4, this.x); }, run: (dt, q) => this.whip(dt, q), end: () => { A.weigh(this); } },
      trottola: { near: 130, far: 760, wind: .7, T: 1.2, rest: .2, after: 1, on: () => { this.own = true; this.hitMe = false; A.sfx('rewind', .4, .8, this.x); }, run: (dt, q) => this.whirl(dt, q, 13), end: () => { this.put('stun', 1.1); } },
    };
  }
  override frail(b: Blow) { return super.frail(b) * (1 + .2 * this.layer); }
  private whip(dt: number, q: number) {
    const A = this.A, d = this.dir, e = q < .42 ? ease.out3(q / .42) : 1 - smooth((q - .55) / .45); this.long = e; const far = 90 + 340 * e, y = this.y - 118; this.vx *= Math.exp(-9 * dt);
    if (!this.hitMe && q > .12 && q < .6 && A.bite(this.x + d * 30, this.x + d * far, y - 40, y + 46, 8, this.x + d * 900, { kx: 620, ky: 180 })) { this.hitMe = true; A.sfx('snap', .8, 1.2, A.me.x); A.weigh(this, .6); A.later(1.3, () => A.weigh(this)); this.pull = .3; A.word('ALLEGARE ORIGINALE', A.me.x, A.me.y - 262, { size: 34, color: 0xf3eadc, ui: true, T: .9 }); }
  }
  private whirl(dt: number, q: number, dmg: number) { const A = this.A; this.spinA += dt * 26 * Math.sin(clamp(q * 1.08) * Math.PI) + dt * 5; if (this.own) this.vx = this.dir * 430 * Math.sin(clamp(q * 1.1 + .08) * Math.PI); if (!this.hitMe && A.bite(this.x - 84, this.x + 84, this.y - 180, this.y, dmg, this.x, { kx: 420, ky: 240 })) { this.hitMe = true; A.sfx('rip', .7, .9, this.x); } if (Math.random() < dt * 26) this.shred(1, 1); if (Math.floor(q * 9) !== Math.floor((q - dt / 1.2) * 9)) A.sfx('whoosh', .3, 1.2 + q * .4, this.x); }
  /** scontrini che volano via */
  private shred(n: number, v: number) { const A = this.A; for (let i = 0; i < n; i++) { const c = part('re-curl' + i % 2, 0, 0, .34); let vx = A.rnd(-420, 420) * v, vy = A.rnd(-460, -80) * v, X = this.x, Y = this.y - A.rnd(30, 170), r = A.rnd(-3, 3); const T = A.rnd(.7, 1.3), w = A.rnd(-8, 8); A.add(c, 'front', (dt, t) => { vy += 620 * dt; vx *= Math.exp(-1.5 * dt); X += vx * dt; Y = Math.min(A.G - 4, Y + vy * dt); r += w * dt; c.position.set(X, Y); c.rotation = r; c.alpha = clamp((T - t) / .3); return t < T; }); } }
  override struck(n: number, dir: number, b: Blow) { super.struck(n, dir, b); if (this.ko > 0) return; this.shred(2, .8); if (this.layer < 2 && this.hp < this.max * (1 - (this.layer + 1) / 3)) { this.layer++; this.go('srotola'); this.own = false; this.hitMe = false; this.st.delete('stun'); this.A.sfx('rewind', .7, 1.2, this.x); this.A.word('CAPO TROVATO', this.x, this.y - 230, { size: 40, color: 0xf0c469, ui: true, T: .9 }); } }
  protected override extra(dt: number) { if (this.pull > 0) { this.pull -= dt; this.A.me.vx = clamp((this.x + this.dir * 110 - this.A.me.x) * 6, -760, 760); } if (this.mode !== 'srotola') return false; const q = this.mt / 1.3; this.whirl(dt, clamp(q), 9); this.vx *= Math.exp(-4 * dt); if (q >= 1) { this.go('idle'); this.put('stun', 1.8); this.wait = 1; } return true; }
  protected roam(dt: number, d: number) { this.stalk(dt, d, 84 + 34 * this.layer, 190, 0); }
  /** dentro non c'è nessuno: la striscia vola via e resta il foglio di totale */
  protected override gone_(d: number) { this.A.weigh(this); super.gone_(d); this.shred(8, 1.2); }

  private get turning() { return this.mode === 'srotola' || this.atk === 'trottola' && this.mode === 'strike'; }
  protected act(p: FolkPose): [Mood, number] {
    const m = this.mode, q = this.wq, a = this.atk, t = this.t;
    if (this.turning) { const w = this.own ? 1 : 0; p.nx = lerp(-190, -60, w); p.fx = lerp(190, 60, w); p.ny = p.fy = lerp(-10, 30, w); p.hy = 6; p.ax = 24; p.bx = -24; this.plant = true; p.lean = 5 * Math.sin(t * 11); return ['ouch', 30]; }
    if (a === 'trottola' && m === 'wind') { const e = smooth(q * 1.4); p.nx = lerp(-92, 40, e); p.ny = lerp(200, 90, e); p.fx = lerp(96, -40, e); p.fy = lerp(200, 70, e); p.lean = -8 * e; p.hy = 26 * e; p.curl = 24 * e; return ['yell', 18]; }
    if (a === 'frusta' && m === 'wind') { const e = ease.outBack(q); p.fx = lerp(96, -70, e); p.fy = lerp(200, -110, e); p.nx = -120; p.ny = 150; p.lean = -14 * e; p.head = -6; return ['yell', 20]; }
    if (a === 'frusta' && m === 'strike') { p.fx = 190; p.fy = 36; p.nx = -150; p.ny = 120; p.lean = 20; p.bx = 60; p.ax = -50; this.plant = true; return ['yell', 50]; }
    const g = Math.sin(t * 1.4 + this.n); p.nx = -20 + 8 * g; p.ny = 40; p.fx = 172; p.fy = 26 + 12 * g; p.fr = 14; p.lean = 10 + 3 * g; p.curl = 14; p.head = 6 + 4 * g; return ['numb', 9];
  }
  protected override wear(dt: number) {
    const f = this.f, T = this.t; this.thin += ((1 - .15 * this.layer) - this.thin) * (1 - Math.exp(-3 * Math.max(0, dt))); f.c.scale.x = Math.abs(f.c.scale.x) * f.way * this.thin; const spin = this.turning; if (spin) { f.c.scale.x *= .82 + .18 * Math.abs(Math.cos(this.spinA)); this.yaw = Math.sin(this.spinA * .5) * .9; }
    // la striscia: arrotolata nel pugno, poi tesa
    const L = this.mode === 'strike' && this.atk === 'frusta' ? this.long : 0, x0 = f.tip.x + 14, y0 = f.tip.y + 4, len = lerp(64, 1180, L); this.strip.mesh.visible = !spin && this.mode !== 'out'; const wn = this.mode === 'wind' && this.atk === 'frusta' ? this.wq : 0; this.strip.bend((u, o) => { const q = clamp(f.way < 0 ? 1 - u / 460 : u / 460, 0, 1.02); if (L > .02) { const w = (1 - L) * 60 + 12; o.x = x0 + q * len; o.y = y0 + Math.sin(q * 9 - T * 30) * w * q + 40 * q * q * (1 - L); o.a = Math.cos(q * 9 - T * 30) * .5 * q; } else { const s = q * (150 + 160 * wn), sw = .3 * Math.sin(T * 2.4) - 1.1 * wn; o.x = x0 + Math.sin(sw * q * 1.6) * s * .8 + 12 * Math.sin(q * 7 + T * 3) * q; o.y = y0 + s * Math.cos(sw * q); o.a = Math.PI / 2 - sw * q; } });
    // giri di carta attorno alla trottola
    const g = this.rib; g.clear(); if (spin) for (let i = 0; i < 7; i++) {
      const y = -40 - i * 96, r = (150 - i * 9) * (1 + .1 * Math.sin(i * 2.1 + this.spinA)), dx = 13 * Math.sin(this.spinA * .8 + i * .9), h = 25 - i, n = 12, sl = 13 * Math.sin(this.spinA * .5 + i * 1.4), up: number[] = [], dn: number[] = []; for (let k = 0; k <= n; k++) { const e = k / n * Math.PI, x = dx - Math.cos(e) * r, yy = y + Math.sin(e) * 25 + sl * Math.cos(e), w = h * (.55 + .45 * Math.sin(e)); up.push(x, yy - w); dn.push(x, yy + w); } const pts = [...up]; for (let k = dn.length - 2; k >= 0; k -= 2) pts.push(dn[k], dn[k + 1]);
      g.poly(pts).fill(0xe9dfcc).poly(pts).stroke({ color: 0x0f0d12, width: 5.4, join: 'round' }); for (let k = 0; k < 6; k++) { const e = (k / 6 * 6.283 + this.spinA * 1.6 + i) % 6.283; if (e > 3) continue; const x = dx - Math.cos(e) * r, yy = y + Math.sin(e) * 25 + sl * Math.cos(e); g.moveTo(x, yy - h * .55).lineTo(x + 5, yy + h * .55).stroke({ color: 0x5a4c52, width: 5 * Math.sin(e), alpha: .8 }); }
      const e = this.spinA * 1.6 + i * 1.7, x = dx - Math.cos(e) * r; if (Math.sin(e) > -.3 && i % 2 === 0) { const d = Math.sin(e + 1.57) > 0 ? 1 : -1; g.moveTo(x, y + 10).quadraticCurveTo(x + d * 60, y - 6, x + d * 104, y + 24 * Math.sin(T * 20 + i)).stroke({ color: 0x0f0d12, width: 26, cap: 'round' }).moveTo(x, y + 10).quadraticCurveTo(x + d * 60, y - 6, x + d * 104, y + 24 * Math.sin(T * 20 + i)).stroke({ color: 0xe9dfcc, width: 16, cap: 'round' }); }
    }
  }
}
