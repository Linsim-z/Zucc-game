import { Container } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { Foe } from '../combat/foe';
import { part } from './art';
import { clamp, damp, ease, lerp } from './beast';
import { FolkPose, Mood, Person } from './person';

/**
 * L'ARRETRATO: spinge da anni una palla di pratiche. La fa rotolare addosso a chi incontra, poi le corre dietro. La palla si
 * rimanda: torna indietro e lo travolge. E se la si colpisce mentre la tiene sopra la testa, gli cade addosso.
 */
const R = 72, LINES = ['Ancora due pratiche.', 'Ci sono quasi.', 'Lunedì finisco.', 'È sempre così, a dicembre.'];
export class Sisyphus extends Person {
  ball: Ball | null = null; private got = true; private up = 0; private none = 0; private line = 0;
  constructor(A: Arena, home: number) {
    super(A, home, 84, { id: 'si', face: 'numb' }); this.gait = { amp: 52, lift: 14, drag: .5, arms: .4 }; this.byes = ['Lascio tutto a chi viene dopo.', 'E se la lasciassi qui?', 'Domani è un altro mucchio.']; this.line = this.n;
    this.moves = {
      spinta: { near: 150, far: 1150, can: () => this.got && !!this.ball, wind: .95, T: .35, rest: .9, after: .3, odds: 1.3, on: () => { this.say(LINES[this.line++ % LINES.length], 1.4); A.sfx('groan', .6, .8, this.x); }, load: (_, q) => { if (this.ball) this.ball.press = .12 * q + .02 * Math.sin(q * 60); if (Math.random() < .2) A.fx.dust(this.x - this.dir * 30, A.G, -this.dir, 1, .5); }, go: () => { this.got = false; this.vx = this.dir * 300; this.ball?.launch(this.dir * 860, false); A.sfx('wheels', .8, .6, this.x); A.sfx('whoosh', .7, .6, this.x); } },
      solleva: { far: 250, can: () => this.got && !!this.ball, wind: 1.1, T: .5, rest: .8, after: 1, on: () => A.sfx('groan', .7, .7, this.x), load: (_, q) => { this.up = ease.io3(clamp(q * 1.25)); }, go: () => A.sfx('whoosh', .8, .5, this.x), run: (_, q) => { const e = ease.in3(clamp(q * 2.6)); this.up = 1 - e; if (e >= 1 && this.ball && !this.ball.down) { this.ball.down = true; const x = this.x + this.dir * 150; A.sfx('thud', 1, .55, x); A.shake(.42); A.bite(x - 110, x + 110, A.G - 150, A.G, 17, this.x, { kx: 420, ky: 320 }); this.ball.shed(8); for (const d of [-1, 1]) A.fx.dust(x + d * 60, A.G, d, 7, 1.3); } } },
    };
  }
  override frail(b: Blow) { return super.frail(b) * (this.none > 0 ? 1.5 : 1); }
  protected override fumble() { const u = this.up; this.up = 0; if (u > .25 && this.ball) this.crushed(); }
  /** la palla gli cade in testa */
  private crushed() { const A = this.A; this.got = false; this.put('flat', 1.7); A.sfx('thud', 1, .5, this.x); A.shake(.35); this.ball?.set(this.x, A.G - 250); this.ball?.launch(-this.dir * 60, true); }
  /** chi è stato travolto dalla sua stessa palla */ hitBy(dir: number, n: number) { this.A.hit(this, { dmg: n, dir, kind: 'paper', kx: 420, ky: -260, stun: 1.5 }); this.say('Anche oggi.', 1.4); }
  /** è finita: non ci crede neanche lui */ freed() { this.ball = null; this.got = false; this.none = 3; this.go('vuoto'); this.say('…finito?', 1.6); }
  protected override extra(dt: number, d: number) {
    if (!this.ball && this.none <= 0 && this.mode !== 'vuoto') { this.ball = new Ball(this.A, this, this.x + this.dir * 96); this.A.addFoe(this.ball); this.got = true; }
    if (this.mode === 'vuoto') { this.walk(0, dt); this.none -= dt; if (this.none < .9 && this.none + dt >= .9) { this.say('Ah. No.', 1.2); this.A.sfx('groan', .5, .8, this.x); this.ball = new Ball(this.A, this, this.x + (d > 0 ? -1 : 1) * 620, .55); this.A.addFoe(this.ball); this.ball.launch((d > 0 ? 1 : -1) * 420, true); } if (this.none <= 0) { this.none = 0; this.go('idle'); } return true; }
    if (this.mode === 'idle' && !this.got && this.ball) { const b = this.ball, x = b.x - this.x, a = Math.abs(x); this.dir = x > 0 ? 1 : -1; this.walk(this.dir * (a > 130 ? 210 : 90), dt, 7); if (a < 108 && Math.abs(b.vx) < 200) { this.got = true; b.vx = 0; this.wait = Math.max(this.wait, .4); } return true; }
    return false;
  }
  protected roam(dt: number, d: number) { this.stalk(dt, d, 72, 240, 0); }
  protected override gone_(d: number) { super.gone_(d); this.ball?.burst_(); this.ball = null; }
  override step(dt: number) { super.step(dt); const b = this.ball; if (!b || !this.got || this.ko > 0) return; if (this.busy && !this.grounded) { this.got = false; b.launch(0, true); return; } const u = this.up, d = this.yaw; b.hold(this.x + d * lerp(96, -4, Math.sin(clamp(u) * Math.PI / 2)), this.A.G - u * 232 - 26 * Math.sin(u * Math.PI), dt); }

  protected act(p: FolkPose): [Mood, number] {
    const m = this.mode, q = this.wq, a = this.atk, t = this.t, T = this.f.way;
    if (m === 'vuoto') { const w = this.none > 1; p.head = w ? -14 : 16; p.curl = w ? -4 : 30; p.lean = 0; p.nx = -120; p.ny = w ? 96 : 210; p.fx = 124; p.fy = w ? 90 : 206; return [w ? 'awake' : 'numb', 9]; }
    if (a === 'solleva' && (m === 'wind' || m === 'strike' || m === 'rest' && this.mt < .4)) { const u = this.up, s = Math.sin(t * 38) * 3 * u; this.plant = true; p.ax = -40; p.bx = 44; p.hy = lerp(36, 4, u) + s; p.lean = lerp(30, -8, u); p.curl = lerp(30, -4, u); p.head = lerp(16, -10, u); p.nx = lerp(40, -54, u) + s; p.ny = lerp(120, -176, u); p.fx = lerp(120, 70, u) - s; p.fy = lerp(110, -172, u); if (m === 'strike') { p.bx = 90; p.lean += 14 * (1 - u); } return ['yell', 30]; }
    if (this.got || a === 'spinta' && (m === 'strike' || m === 'wind')) { const w = m === 'wind' ? q : 0, sh = Math.sin(t * 44) * 3 * w; p.lean = 22 + 12 * w + (m === 'strike' ? 14 : 0) + sh; p.curl = 18; p.head = 4 - 10 * w; p.hx = -20 - 50 * w; p.hy = 10 + 22 * w; p.fx = 92 + 26 * w; p.fy = 66; p.nx = 44 + 30 * w; p.ny = 104; p.fr = -50; p.nr = -40; if (m === 'wind') { this.plant = true; const k = (t * 3.4) % 1; p.ax = -120 + 70 * k; p.bx = -40 - 70 * k; p.ay = -16 * Math.sin(k * 6.28); p.by = 16 * Math.sin(k * 6.28) - 8; } if (m === 'strike') { p.fx = 176; p.nx = 140; } void T; return [w ? 'yell' : 'numb', m === 'strike' ? 40 : 16]; }
    if (m === 'rest') { const b = Math.sin(t * 9); p.lean = 34; p.curl = 24 + 4 * b; p.head = 20 - 3 * b; p.nx = -30; p.ny = 196; p.fx = 76; p.fy = 190; p.hy = 16; return ['yell', 12]; }
    p.lean = 14; p.head = -4; p.fx = 176; p.fy = 40 + 20 * Math.sin(t * 9); p.nx = 60; p.ny = 60 - 20 * Math.sin(t * 9); return ['yell', 14];
  }
}

/** la palla: rotola, rimbalza sulle pareti, raccoglie. Chi la colpisce la rimanda; dopo un po' si disfa */
class Ball extends Foe {
  private s = part('si-ball', 0, 0, .305); private sh = part('si-shade', 0, 0, .305); private c = new Container(); private roll = 0; private free_ = false; private mine = false; private seen = new Set<Foe>(); private cool = 0; private load = 0; down = false; press = 0; private pop = 0;
  constructor(A: Arena, private boss: Sisyphus, x: number, private size = 1) { super(A, x, 1e6); this.small = this.prop = true; this.w = 62; this.h = 140; this.mass = 3; this.c.addChild(this.s, this.sh); this.body.addChild(this.c); }
  protected fall() { this.hp = this.max; }
  override get striking() { return false; }
  set(x: number, y: number) { this.x = x; this.y = y; }
  hold(x: number, y: number, dt: number) { const o = this.x; this.x = damp(this.x, x, 24, dt); this.y = damp(this.y, y, 30, dt); this.roll += (this.x - o) / R; this.vx = 0; this.vy = 0; this.free_ = false; this.mine = false; if (y > this.A.G - 20) this.size = Math.min(1.12, this.size + dt * .02); if (y < this.A.G - 40) this.down = false; }
  launch(v: number, soft: boolean) { this.free_ = true; this.vx = v; this.mine = false; this.press = 0; this.seen.clear(); this.cool = soft ? 9 : 0; if (soft) this.cool = 1; }
  /** qualcuno l'ha rimandata */
  override struck(n: number, dir: number) { this.flash = 1; this.squash.kick(-3); this.shed(3); this.load += Math.min(n, 40); if (this.load > 120) { this.boss.freed(); this.burst_(); this.A.word('ARRETRATO: ZERO', this.x, this.y - 190, { size: 46, color: 0xf0c469, ui: true, T: 1.3 }); return; } if (!this.free_) return; this.vx = dir * clamp(560 + n * 16, 560, 980); this.vy = -160; this.mine = true; this.seen.clear(); this.A.sfx('thud', .8, .8, this.x); }
  shed(n: number) { const A = this.A; for (let i = 0; i < n; i++) { const c = part('paper' + i % 3, 0, 0, .27); let vx = A.rnd(-260, 260), vy = A.rnd(-420, -160), X = this.x + A.rnd(-40, 40), Y = this.y - A.rnd(30, 130), r = A.rnd(-2, 2); const w = A.rnd(3, 6), T = A.rnd(1, 1.7); A.add(c, 'front', (dt, t) => { vy = Math.min(150, vy + 900 * dt); vx *= Math.exp(-1.9 * dt); X += (vx + Math.sin(t * w) * 60) * dt; Y = Math.min(A.G - 3, Y + vy * dt); if (Y < A.G - 4) r += Math.cos(t * w) * 2.4 * dt; c.position.set(X, Y); c.rotation = r; c.alpha = clamp((T - t) / .3); return t < T; }); } }
  burst_() { if (this.pop) return; this.pop = .001; this.ko = 99; this.shed(22); this.A.sfx('paper', .9, .8, this.x); this.A.sfx('pop', .8, .6, this.x); }
  step(dt: number) {
    if (this.pop) { this.pop += dt; if (this.pop > .3) this.A.remove(this); return; } this.clocks(dt); this.hp = this.max; if (!this.free_) return; const A = this.A, [l, r] = A.bounds; this.cool -= dt; this.vy += 2400 * dt; this.y += this.vy * dt; if (this.y >= A.G) { if (this.vy > 420) { A.sfx('thud', .6, .7, this.x); A.fx.dust(this.x, A.G, 0, 5, 1); } this.y = A.G; this.vy = this.vy > 260 ? -this.vy * .32 : 0; }
    this.vx *= Math.exp(-.42 * dt); this.x += this.vx * dt; this.roll += this.vx * dt / (R * this.size); if (this.x < l + R && this.vx < 0 || this.x > r - R && this.vx > 0) { this.vx *= -.62; A.sfx('thud', .8, .6, this.x); A.shake(.16); this.shed(3); this.squash.kick(-4); } this.x = clamp(this.x, l + R, r - R); if (Math.abs(this.vx) < 26) this.vx = 0; if (Math.abs(this.vx) > 200 && Math.random() < dt * 16) A.fx.dust(this.x, A.G, -Math.sign(this.vx), 1, .7);
    const v = Math.abs(this.vx), e = 58 * this.size; if (v > 190 && !this.mine && this.cool <= 0 && A.bite(this.x - e, this.x + e, this.y - 130 * this.size, this.y, 9 + 6 * this.size, this.x - Math.sign(this.vx) * 60, { kx: 460, ky: 320 })) { this.cool = .8; this.vx *= .6; A.sfx('thud', .9, .7, this.x); }
    if (this.mine && v > 200) for (const f of A.live) if (f !== this && !this.seen.has(f) && Math.abs(f.x - this.x) < e + f.w * .7 && f.y > this.y - 130) { this.seen.add(f); if (f === this.boss) { this.boss.hitBy(Math.sign(this.vx), 24); this.vx *= -.3; } else A.hit(f, { dmg: 16, dir: Math.sign(this.vx), kind: 'paper', kx: 380, ky: -220 }); }
  }
  draw(dt: number) { const v = this.view; v.visible = !this.gone; v.position.set(this.x, this.y); const k = this.size * (this.pop ? Math.max(.01, 1 - this.pop / .25) : 1), sq = clamp(this.squash.step(0, dt), -.3, .3) - this.press; this.c.position.set(0, -R * k * (1 + sq * .5)); this.c.scale.set(k * (1 - sq * .5), k * (1 + sq)); this.s.rotation = this.roll; this.c.tint = this.lit ? 0xffd9a0 : 0xffffff; this.cast(1.35 * k); this.marks.clear(); }
  override bar() {}
}
