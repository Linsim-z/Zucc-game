import { Container, Graphics } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import type { Cast } from '../combat/kit';
import { shapes } from '../fx/fx';
import { part } from './art';
import { clamp, ease, lerp, smooth } from './beast';
import { canHold, loose, seize } from './hold';
import { FolkPose, Mood, Person } from './person';

/**
 * IL CONSULENTE (alfa): altissimo, senza faccia, fattura a ore. Se gli si danno le spalle si avvicina senza muovere i piedi;
 * se lo si guarda sta fermo, e a guardarlo abbastanza a lungo si imbarazza: in fondo non sa neanche lui perché è qui.
 */
const STARE = 2.7, TALK = ['Ci allineiamo?', 'Facciamo sintesi.', 'Era nello scope?', 'Vi mando una nota.'];
export class Consultant extends Person {
  protected override K = .36; private seen = 0; private hours = 0; private grab: Cast | null = null; private hitMe = false; private long = 0; private shot = 0; private line = 0; private smoke = 0; private ring = new Graphics(); private gone0 = 0; private fx_ = 0;
  constructor(A: Arena, home: number) {
    super(A, home, 188, { id: 'cs', blank: true, near: 'cs-open', far: 'cs-open', shoe: 'cs-shoe', dims: [-372, 328, 352, 352, 62, 24] }, { alfa: true, h: 312, w: 46 }); this.gait = { amp: 0, lift: 0, drag: 1, arms: 0 }; this.pivot = 60; this.line = this.n; this.f.give('cs-case', true); this.view.addChild(this.ring);
    this.moves = {
      mano: { near: 90, far: 640, wind: .85, T: .62, rest: .75, after: 1.1, odds: 1.4, on: () => { this.hitMe = false; this.say(TALK[this.line++ % TALK.length], 1.2); A.sfx('creak', .6, .6, this.x); }, go: () => { this.f.hands('cs-open', 'cs-grab'); A.sfx('whoosh', .9, .6, this.x); }, run: (_, q) => this.stretch(q), end: () => { this.long = 0; this.f.hands('cs-open', 'cs-open'); } },
      slide: { near: 240, far: 1100, wind: .7, T: .95, rest: .5, after: 1, on: () => { this.shot = 0; A.sfx('paper', .6, .8, this.x); }, run: (_, q) => { if (this.shot < 3 && q > .04 + this.shot * .3) this.slide(this.shot++); } },
      spalle: { near: 60, far: 1200, can: d => !this.watched(d) && this.smoke <= 0, wind: .35, T: .95, rest: .6, after: 1.2, odds: 2.4, on: () => A.sfx('hush', .7, .7, this.x), go: () => this.vanish(), run: (_, q) => { if (!this.hitMe && q > .72) { this.hitMe = true; const d = this.dir; A.sfx('whoosh', .9, .7, this.x); if (A.bite(this.x + d * 10, this.x + d * 190, this.y - 250, this.y - 10, 13, this.x, { kx: 440, ky: 200 })) this.bill(1); } } },
    };
  }
  /** chi si comanda lo sta guardando? */ private watched(d: number) { const m = this.A.me; return Math.sign(-d) === m.facing && Math.abs(d) < 940; }
  override frail(b: Blow) { return super.frail(b) * (this.mode === 'scoperto' ? 1.6 : 1); }
  /** ogni volta che ci riesce, segna le ore */ private bill(h: number) { this.hours += h; const m = this.A.me; this.A.word(`+${h} ${h > 1 ? 'ORE' : 'ORA'} IN FATTURA`, m.x, m.y - 270, { size: 36, color: 0xf0c469, ui: true, T: 1 }); this.byes = [this.hours > 1 ? `Vi mando la fattura: ${this.hours} ore.` : 'La prima ora è gratis.']; }
  private slide(i: number) {
    const A = this.A, d = this.dir, c = new Container(), s = part('cs-s' + i % 3, 0, 0, .42), y = this.y - [210, 120, 165][i % 3], g = new Graphics().rect(-38, -2.4, 76, 4.8).fill(0xe9dfcc).rect(-38, -2.4, 76, 4.8).stroke({ color: 0x0f0d12, width: 2.4 }); c.addChild(g, s); A.sfx('cut', .4, 1.5, this.x); const sy = s.scale.y;
    A.shoot({ x: this.x + d * 60, y, vx: d * 640, vy: 0, r: 20, dmg: 7, life: 2.4, c, from: this, blow: { kind: 'paper', kx: 200 }, up: (q, dt) => { const e = Math.cos(q.t * 9); s.scale.y = sy * Math.max(.06, Math.abs(e)); s.alpha = Math.abs(e) > .12 ? 1 : 0; c.rotation = .1 * Math.sin(q.t * 5); q.vx += d * 260 * dt; } });
  }
  /** il braccio si allunga raso al petto e, se trova qualcuno, lo tira a sé */
  private stretch(q: number) {
    const A = this.A, d = this.dir, e = q < .5 ? ease.out3(q / .5) : 1 - ease.io3((q - .5) / .5); this.long = e; const far = 70 + 540 * e, y = this.y - 118; const m = A.me; if (this.hitMe || q < .06 || q > .55 || (m.x - this.x) * d < 30 || (m.x - this.x) * d > far + 26 || m.y - 186 > y + 30 || m.y < y - 44) return; if (!canHold(A)) { if (!m.dashing && A.hurt(6, this.x)) this.hitMe = true; return; } this.hitMe = true; A.sfx('snap', .9, .6, m.x); const x0 = Math.abs(m.x - this.x);
    this.grab = seize(A, { T: 1.7, taps: 6, pose: 'bow', to: t => [this.x + d * lerp(x0, 100, ease.io3(clamp((t - .25) / 1.1))), A.G], out: () => { this.fumble(); this.go('idle'); this.put('stun', 1.5); }, end: () => { this.fumble(); this.go('idle'); this.wait = 1.1; A.hurt(12, this.x, undefined, { kx: 620, ky: 300 }); A.sfx('stamp', .9, .7, this.x); this.bill(2); } }); if (this.grab) { this.go('tiene'); this.say('Si fermi pure.', 1.2); }
  }
  /** si scioglie nel buio e riappare alle spalle di chi non guardava */
  private vanish() { const A = this.A, x = this.x; this.hitMe = false; this.gone0 = .001; this.fog(x); A.dark(.42, .5, 0x0b0910); A.later(.3, () => { if (this.out || this.mode !== 'strike') return; const p = A.me, [l, r] = A.bounds; let to = p.x - p.facing * 128; if (to < l + 60 || to > r - 60) to = p.x + p.facing * 150; this.x = to; this.dir = this.yaw = Math.sign(p.x - to) || 1; this.fog(to); A.sfx('hush', .8, .5, to); }); }
  private fog(x: number) { const A = this.A, S = shapes(); for (let i = 0; i < 30; i++) { const soft = i % 5 !== 0; A.fx.emit({ tex: soft ? S.glow : S.puff[i % 3], x: x + A.rnd(-30, 30), y: A.G - A.rnd(10, 320), vx: A.rnd(-46, 46), vy: -A.rnd(10, 90), life: A.rnd(.4, .9), r: A.rnd(0, 6), vr: A.rnd(-1, 1), s0: soft ? .5 : .16, s1: soft ? 1 : .42, tint: 0x100d14, a0: soft ? .85 : .55, a1: 0 }); } }
  protected override fumble() { loose(this.A, this.grab); this.grab = null; this.long = 0; this.gone0 = 0; this.f.hands('cs-open', 'cs-open'); }
  protected override gone_(d: number) { this.fumble(); super.gone_(d); }
  protected override extra(dt: number, d: number) {
    this.smoke -= dt; if (this.mode === 'tiene') { this.walk(0, dt); if (!this.grab || this.mt > 2.2) { this.fumble(); this.go('idle'); } return true; }
    if (this.mode === 'scoperto') { this.walk(0, dt); if (this.mt > 2.9) { this.go('idle'); this.wait = .4; } return true; }
    const on = this.watched(d) && !this.A.me.doing; this.seen = clamp(this.seen + (on ? dt : -dt * .55), 0, STARE); if (this.seen >= STARE && (this.mode === 'idle' || this.mode === 'rest')) { this.seen = 0; this.go('scoperto'); this.A.sfx('squeak', .5, .5, this.x); this.say(['Ehm… era una riunione aperta?', 'Io… affianco.', 'Mi hanno detto di venire.'][this.line++ % 3], 2.2); return true; } return false;
  }
  protected roam(dt: number, d: number) { const a = Math.abs(d), s = Math.sign(d); if (this.watched(d)) { this.vx *= Math.exp(-14 * dt); return; } this.vx += ((a > 150 ? s * 430 : 0) - this.vx) * (1 - Math.exp(-3 * dt)); if (Math.random() < dt * 9) this.A.fx.emit({ tex: shapes().puff[0], x: this.x, y: this.A.G - 6, vx: 0, vy: -20, life: .7, s0: .3, s1: .7, tint: 0x17131b, a0: .5, a1: 0 }); }

  protected act(p: FolkPose): [Mood, number] {
    const m = this.mode, q = this.wq, a = this.atk, t = this.t, B = Math.sin(t * 1.1); p.hx = 0; p.hy = 0; p.curl = 4 + 2 * B; p.head = 4 * B; this.plant = true; p.ax = -16; p.bx = 18;
    if (m === 'scoperto') { const w = Math.sin(t * 10) * 4; p.lean = 8; p.curl = 26; p.head = 18 + w; p.nx = -30; p.ny = -52 + w; p.nr = -120; p.fx = 90; p.fy = 250; return ['numb', 9]; }
    if (a === 'mano' && m === 'wind') { const e = ease.outBack(q); p.fx = lerp(70, -150, e); p.fy = lerp(300, 120, e); p.lean = -12 * e; p.nx = -110; p.ny = 250; p.head = -10 * e; return ['numb', 16]; }
    if (a === 'mano' && m === 'strike' || m === 'tiene') { const X = this.fx_ = m === 'tiene' ? Math.abs(this.A.me.x - this.x) / this.K - 60 : 120 + 1420 * this.long; p.fx = X; p.fy = 330 - 60 * clamp(1 - X / 500); p.fr = -8; const e = clamp(X / 600); p.lean = 6 + 14 * e; p.curl = 14; p.head = m === 'tiene' ? 16 + 4 * Math.sin(t * 9) : 10; p.nx = -170; p.ny = 180; p.bx = 20 + 40 * e; p.ax = -60; return ['numb', 60]; }
    if (a === 'slide' && (m === 'wind' || m === 'strike')) { const f = m === 'strike' ? (this.sq * 3.3) % 1 : 0; p.fx = m === 'wind' ? lerp(70, -90, q) : lerp(330, 0, f); p.fy = m === 'wind' ? lerp(300, 60, q) : lerp(60, 110, f); p.lean = m === 'wind' ? -8 : 6; p.nx = -90; p.ny = 300; return ['numb', 28]; }
    if (a === 'spalle' && m === 'strike') { const u = this.sq; const e = u < .66 ? smooth((u - .3) * 4) : 0, s = ease.out3(clamp((u - .68) / .14)); p.fx = lerp(lerp(60, 40, e), 330, s); p.fy = lerp(lerp(300, -260, e), 160, s); p.nx = lerp(-70, -200, e); p.ny = lerp(300, 60, e); p.lean = lerp(14, 30, s); p.curl = 20; p.head = 14; return ['numb', 40]; }
    // fermo: una mano nell'altra, la testa che si inclina di lato un grado alla volta
    p.nx = -84; p.ny = 318; p.fx = 74; p.fy = 322; p.head = 9 * Math.sin(t * .7 + this.n); p.lean = Math.abs(this.vx) > 60 ? 9 : 1; return ['numb', 7];
  }
  protected override wear(dt: number) {
    const f = this.f, far = this.mode === 'tiene' || this.mode === 'strike' && this.atk === 'mano', S = far ? Math.max(1, Math.hypot(this.fx_ - 62, 300) / 352 * 1.015) : 1; f.armK = [1, far ? S : lerp(f.armK[1], S, 1 - Math.exp(-14 * Math.max(0, dt)))]; if (this.gone0) { this.gone0 += dt; const u = this.gone0; this.c.alpha = u < .18 ? 1 - u / .18 : u < .34 ? 0 : clamp((u - .34) / .14); if (u > .5) { this.gone0 = 0; this.c.alpha = 1; } } else this.c.alpha = 1;
    // l'imbarazzo che sale: un arco attorno alla testa
    const g = this.ring, q = this.seen / STARE; g.clear(); if (q > .06 && this.mode !== 'scoperto' && !this.out) { const r = 40, y = -this.h - 14, x = f.neck.x * this.K * f.way; g.arc(x, y + 6, r, -Math.PI / 2 - 1.15, -Math.PI / 2 + 1.15).stroke({ color: 0x17151a, width: 11, alpha: .8, cap: 'round' }); g.arc(x, y + 6, r, -Math.PI / 2 - 1.15, -Math.PI / 2 - 1.15 + 2.3 * q).stroke({ color: q > .8 ? 0xf6b8a4 : 0xf0c469, width: 6, cap: 'round' }); }
  }
}
