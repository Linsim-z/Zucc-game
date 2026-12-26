import { Container, Sprite } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { Foe } from '../combat/foe';
import { foes, part } from './art';
import { clamp, damp, ease, lerp } from './beast';
import { FolkPose, Mood, Person } from './person';

/**
 * HA PERSO LA TESTA: se la porta sottobraccio, e quando serve la lancia. Rimbalza, morde e torna a balzelli; intanto il corpo
 * cerca a tentoni. Se qualcuno la calcia via gli tocca correrle dietro, senza vedere dove va.
 */
const LINES = ['Prendi!', 'Passo e chiudo.', 'Testa bassa.'], AWAY = ['Di qua! No, di là!', 'Sono qui. Più a destra.', 'Attento allo scalino.'];
export class Headless extends Person {
  head_: Skull | null = null; private hd = part('hl-h2-numb'); private hdN = ''; private swing = 0; private far_ = false; private line = 0; private hitMe = false; private hx = 0; private hy = 0;
  constructor(A: Arena, home: number) {
    super(A, home, 66, { id: 'hl', face: 'numb' }); this.byes = ['Ecco dov’era.', 'Oggi stacco presto.', 'Ho bisogno di ferie.']; this.line = this.n; this.f.headC.children[0].visible = false; this.f.headC.addChild(part('hl-stump')); this.f.c.addChild(this.hd);
    this.moves = {
      lancio: { near: 140, far: 950, can: () => !this.head_, wind: .7, T: .3, rest: .3, after: .6, odds: 1.4, on: () => { this.say(LINES[this.line++ % LINES.length], 1); A.sfx('inhale', .4, .9, this.x); }, go: () => this.toss() },
      mazza: { far: 190, can: () => !this.head_, wind: .65, T: .5, rest: .7, after: .9, odds: 1.7, on: () => { this.hitMe = false; A.sfx('whoosh', .3, .7, this.x); }, load: (dt, q) => { this.swing += dt * (6 + 16 * q); if (Math.floor(this.swing / 6.283) !== Math.floor((this.swing - dt * 20) / 6.283)) A.sfx('whoosh', .3, 1 + q * .4, this.x); }, run: (dt, q) => { this.swing += dt * 24; if (!this.hitMe && q > .1 && A.bite(this.x + this.dir * 20 - 60, this.x + this.dir * 170, this.y - 230, this.y - 40, 12, this.x, { kx: 480, ky: 260 })) { this.hitMe = true; A.sfx('tock', .9, .6, this.x + this.dir * 100); } } },
    };
  }
  override frail(b: Blow) { return super.frail(b) * (this.far_ ? 1.5 : 1); }
  private toss() { const A = this.A, p = this.prey, d = this.dir, T = clamp(Math.abs(p.x - this.x) / 640, .45, .9), x = this.x + d * 40, y = this.y - 190; A.sfx('whoosh', .7, .9, this.x); this.head_?.done(); this.head_ = new Skull(A, this, x, y, (p.x - x) / T, -.5 * 1500 * T + (p.y - 90 - y) / T); A.addFoe(this.head_); this.far_ = false; }
  /** ripresa al volo */ caught() { this.head_ = null; this.far_ = false; this.A.sfx('clap', .5, 1, this.x); this.wait = Math.max(this.wait, .5); if (this.mode === 'cerca') this.go('idle'); }
  /** gliel'hanno calciata via */ kicked(dir: number) { if (!this.far_) this.say(AWAY[this.line++ % AWAY.length], 1.6); this.far_ = true; void dir; if (this.mode !== 'out') this.go('cerca'); }
  protected override extra(dt: number) {
    const h = this.head_; if (h && this.mode === 'idle') this.go('cerca'); if (this.mode !== 'cerca') return false; if (!h) { this.go('idle'); return true; }
    const d = h.x - this.x, a = Math.abs(d); if (this.far_) { this.dir = d > 0 ? 1 : -1; this.walk(this.dir * 235, dt, 5); } else { const w = Math.sin(this.t * 1.3 + this.n); this.dir = w > 0 ? 1 : -1; this.walk(w * 90, dt, 4); } if (a < 62 && h.back && Math.abs(h.y - this.y) < 180) { h.done(); this.caught(); } return true;
  }
  protected roam(dt: number, d: number) { this.stalk(dt, d, 122, 150, 70); }
  protected override gone_(d: number) { super.gone_(d); this.head_?.done(); this.head_ = null; }

  protected act(p: FolkPose): [Mood, number] {
    const m = this.mode, q = this.wq, a = this.atk, t = this.t;
    if (m === 'cerca') { const s = Math.sin(t * 6) * 22; if (this.far_) { p.lean = 16; p.nx = 120; p.ny = 50 + s; p.fx = 180; p.fy = 40 - s; } else { p.lean = 4; p.nx = 60; p.ny = 70 + s; p.fx = 170; p.fy = 60 - s; } return ['ouch', 12]; }
    if (a === 'lancio' && m === 'wind') { const e = ease.outBack(q); p.nx = lerp(-60, -150, e); p.ny = lerp(150, -120, e); p.fx = 150; p.fy = 40; p.lean = -16 * e; p.ax = -40 * e; p.bx = 40 * e; p.hy = 14 * e; this.plant = true; return ['yell', 18]; }
    if (a === 'lancio' && m === 'strike') { p.nx = 170; p.ny = 20; p.fx = 60; p.fy = 190; p.lean = 24; p.bx = 70; p.ax = -60; this.plant = true; return ['yell', 44]; }
    if (a === 'mazza' && (m === 'wind' || m === 'strike')) { p.nx = -20; p.ny = m === 'wind' ? -150 : -60; p.fx = 120; p.fy = 130; p.lean = m === 'wind' ? -6 : 12; p.hy = 10; if (m === 'strike') { p.nx = 130; p.ny = -10; } return ['yell', 26]; }
    p.nx = -72 + 5 * Math.sin(t * 2); p.ny = 146; p.nr = 30; p.fx = 100; p.fy = 190; p.lean = 2; return ['numb', 14];
  }
  protected override wear(dt: number) {
    // la testa: sottobraccio, in alto prima del lancio, o in giro per aria tenuta per i capelli
    const f = this.f, s = this.hd, y = Math.abs(this.yaw), out = this.mode === 'out', home = out && this.mt > .8; s.visible = !this.head_; if (!s.visible) return; const moodN = this.feel === 'ouch' || this.feel === 'dizzy' ? 'ouch' : this.feel === 'sleep' ? 'doze' : out ? 'awake' : this.mode === 'wind' || this.mode === 'strike' ? 'yell' : 'numb', fi = y > .7 ? 2 : y > .24 ? 1 : 0, n = `hl-h${fi}-${moodN}`; if (n !== this.hdN) { this.hdN = n; const z = foes().size(n); s.texture = foes().tex(n); s.anchor.set(z.ax, z.ay); s.scale.set(.94 / z.s); }
    const mz = this.atk === 'mazza' && (this.mode === 'wind' || this.mode === 'strike'); let X: number, Y: number, R: number;
    if (home) { X = f.neck.x; Y = f.neck.y; R = 0; } else if (mz) { const w = this.swing, r = 150, e = this.mode === 'strike' ? .62 : .34; X = f.near.x + Math.cos(w) * r; Y = f.near.y + Math.sin(w) * r * e; R = Math.atan2(Math.sin(w) * e, Math.cos(w)) - Math.PI / 2; } else if (this.atk === 'lancio' && this.mode === 'wind') { X = f.near.x + 6; Y = f.near.y - 4; R = -.35; } else { X = f.near.x + 34; Y = f.near.y + 58; R = -.12 + .05 * Math.sin(this.t * 2); }
    const k = this.mode === 'idle' || home ? 13 : 40; if (!this.hx && !this.hy) { this.hx = X; this.hy = Y; } this.hx = damp(this.hx, X, k, dt); this.hy = damp(this.hy, Y, k, dt); s.position.set(this.hx, this.hy); s.rotation = mz ? R : damp(s.rotation, R, 14, dt); const front = !home; if (front !== (f.c.children[f.c.children.length - 1] === s)) { if (front) f.c.addChild(s); else f.c.addChildAt(s, f.c.children.length - 2); }
  }
}

/** la testa, quando è in giro da sola */
class Skull extends Foe {
  private s: Sprite; private c = new Container(); private n0 = ''; private roll = 0; private hops = 0; private bitten = false; back = false; private bye = false; private hopT = 0; private away = 0; private yaw = 0;
  constructor(A: Arena, private boss: Headless, x: number, y: number, vx: number, vy: number) { super(A, x, 1e6); this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.grounded = false; this.small = this.prop = true; this.w = 30; this.h = 66; this.s = part('hl-h2-yell', 0, 32, .305); this.c.addChild(this.s); this.body.addChild(this.c); }
  protected fall() { this.hp = this.max; } done() { if (this.bye) return; this.bye = true; this.ko = 99; this.A.remove(this); }
  override struck(n: number, dir: number) { this.hp = this.max; this.flash = 1; this.away = 1.5; this.back = false; this.bitten = true; this.vx = dir * clamp(560 + n * 10, 560, 900); this.vy = -620; this.grounded = false; this.hops = 0; this.A.sfx('tock', 1, .6, this.x); this.A.sfx('pop', .6, .7, this.x); this.boss.kicked(dir); }
  step(dt: number) {
    if (this.bye) return; const A = this.A, [l, r] = A.bounds; this.clocks(dt); this.away -= dt; this.vy += 1500 * dt; this.x += this.vx * dt; this.y += this.vy * dt; if (this.x < l + 30 && this.vx < 0 || this.x > r - 30 && this.vx > 0) { this.vx *= -.8; A.sfx('tock', .7, .8, this.x); } this.x = clamp(this.x, l + 30, r - 30); this.roll += this.vx * dt / 34;
    if (!this.bitten && this.hops < 3 && A.bite(this.x - 30, this.x + 30, this.y - 62, this.y, 10, this.x - Math.sign(this.vx) * 40, { kx: 260, ky: 160 })) { this.bitten = true; this.vx *= -.45; this.vy = -430; A.sfx('snap', .7, .8, this.x); A.word('GNAM', this.x, this.y - 110, { size: 42, color: 0xf0c469, ui: true, T: .55 }); }
    if (this.y >= A.G && this.vy > 0) { this.y = A.G; this.hops++; A.sfx('tock', .55, .7 + this.hops * .08, this.x); A.fx.dust(this.x, A.G, 0, 3, .6); this.squash.kick(-7); if (this.hops >= 3 && this.away <= 0) { this.back = true; const d = this.boss.x - this.x; this.vx = clamp(d * 2.1, -300, 300); this.vy = -380; } else { this.vy *= -.62; this.vx *= .7; if (this.away > 0 && Math.abs(this.vy) < 150) this.vy = -150; } } this.hopT += dt; if (this.boss.out) this.done();
  }
  draw(dt: number) { const v = this.view; v.visible = !this.bye; v.position.set(this.x, this.y); const d = this.back ? (this.boss.x > this.x ? 1 : -1) : Math.sign(this.vx) || 1; this.yaw = damp(this.yaw || d, d, 9, dt); const e = Math.abs(this.yaw), n = `hl-h${e > .7 ? 2 : e > .24 ? 1 : 0}-${this.away > 0 ? 'ouch' : this.back ? 'numb' : 'yell'}`; if (n !== this.n0) { this.n0 = n; const z = foes().size(n); this.s.texture = foes().tex(n); this.s.anchor.set(z.ax, z.ay); this.s.scale.set(.305 / z.s); } const sq = clamp(this.squash.step(0, dt), -.3, .3); this.c.position.set(0, -32); this.c.scale.set((1 - sq * .6) * (this.yaw < 0 ? -1 : 1), 1 + sq); this.c.rotation = this.back ? damp(this.c.rotation, 0, 8, dt) : this.roll; this.c.tint = this.lit ? 0xffd9a0 : 0xffffff; this.cast(.62); this.marks.clear(); }
  override bar() {}
}
