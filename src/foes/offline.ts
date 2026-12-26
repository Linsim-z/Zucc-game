import { Container, Sprite } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { Foe } from '../combat/foe';
import { txt } from '../ui/ui';
import { foes, part } from './art';
import { Beast, DEG, clamp, damp, ease, lerp } from './beast';
import { TILT, Vox } from './parts';

/**
 * NESSUNA CONNESSIONE (alfa): il dinosauro che si vede quando cade la rete, disegnato riempiendo i quadretti del quaderno.
 * Fa sempre il suo gioco: corre da una parte all'altra e salta i cactus a memoria. Se qualcuno glieli sposta, inciampa.
 */
const CELL = 26;
export class Offline extends Beast {
  protected override K = .47; private head = new Vox('of-head', 62); private jaw = new Vox('of-jaw', 54); private body_ = new Vox('of-body', 84); private t0 = new Vox('of-t0', 50); private t1 = new Vox('of-t1', 34); private tie = new Vox('of-tie', 12, 2); private th = [new Vox('of-thigh', 40), new Vox('of-thigh', 40)]; private sh = [new Vox('of-shin', 34), new Vox('of-shin', 34)]; private arm = [new Vox('of-arm', 20, 3), new Vox('of-arm', 20, 3)]; private eye = part('of-eye0'); private theta = Math.PI;
  private ph = 0; private pass = 0; private course: Cactus[] = []; private goal = 0; private marksX: number[] = []; private hitMe = false; private score = 0; private board = txt('', { size: 30, bold: true, color: 0xf3eadc, anchor: [.5, 1], shadow: 1 }); private retry = part('of-retry', 0, 0, .62); private dark = 0; private over_ = 0; private bitten = 0; private sent = 0; private biteQ = 0;
  constructor(A: Arena, home: number) {
    super(A, home, 184, { alfa: true, w: 62, h: 270, mass: 2 }); this.turn = 40; this.pivot = 40; this.theta = this.dir > 0 ? 0 : Math.PI; this.byes = ['Rete ripristinata.', 'Sei di nuovo online.', 'Riprova più tardi.']; const c = this.c; c.addChild(this.arm[1], this.th[1], this.sh[1], this.t1, this.t0, this.body_, this.tie, this.jaw, this.head, this.eye, this.th[0], this.sh[0], this.arm[0]); this.view.addChild(this.board, this.retry); this.board.visible = this.retry.visible = false;
    this.moves = {
      corsa: { far: 1500, can: () => !this.course.length, wind: 1.15, T: 3.4, rest: .5, after: 1, odds: 2, on: () => this.plant(), go: () => { this.hitMe = false; this.pass++; this.score = 0; A.sfx('blip', .7, .8, this.x); }, run: dt => this.dash_(dt), end: () => { this.vx *= .2; this.clear_(); } },
      morso: { far: 250, wind: .6, T: .42, rest: .6, after: .9, on: () => { this.bitten = 0; A.sfx('growl', .8, .8, this.x); }, run: (_, q) => { this.biteQ = q; if (!this.bitten && q > .3) { this.bitten = 1; A.sfx('snap', 1, .6, this.x); A.bite(this.x + this.dir * 10, this.x + this.dir * 236, this.y - 250, this.y - 40, 13, this.x, { kx: 420, ky: 200 }); } } },
      stormo: { near: 260, far: 1400, wind: .8, T: 1.3, rest: .5, after: 1, on: () => { this.sent = 0; A.sfx('shout', .5, .6, this.x); this.say('Ricerca della rete…', 1.2); }, run: (_, _q, t) => { if (this.sent < 3 && t > .1 + this.sent * .42) this.ptero(this.sent++); } },
    };
  }
  override frail(b: Blow) { return super.frail(b) * (this.mode === 'finita' ? 1.6 : 1); }
  /** i cactus spuntano sul percorso: lui se ne ricorda il posto esatto */
  private plant() { const A = this.A, [l, r] = A.bounds, d = Math.sign(A.me.x - this.x) || 1; this.goal = d > 0 ? r - 110 : l + 110; let L = Math.abs(this.goal - this.x); if (L < 520) { this.goal = d > 0 ? l + 110 : r - 110; L = Math.abs(this.goal - this.x); } const e = Math.sign(this.goal - this.x); this.face(this.goal); this.marksX = []; const n = Math.min(3, Math.max(1, Math.floor(L / 420))); for (let i = 0; i < n; i++) { const x = this.x + e * L * (i + 1) / (n + 1); this.marksX.push(x); A.later(.12 + i * .16, () => { if (this.out || this.mode !== 'wind' && this.mode !== 'strike') return; const c = new Cactus(A, x, i % 2); this.course.push(c); A.addFoe(c); }); } }
  private clear_() { for (const c of this.course) c.close(); this.course = []; this.marksX = []; }
  private dash_(dt: number) {
    const A = this.A, e = Math.sign(this.goal - this.x) || 1, v = 560 + Math.min(4, this.pass) * 70; this.dir = e; this.vx = damp(this.vx, e * v, 5, dt); this.score += Math.abs(this.vx) * dt * .1; if (Math.floor(this.ph * 2) !== Math.floor((this.ph + Math.abs(this.vx) * dt / 300) * 2) && this.grounded) { A.sfx('thud', .28, 1.5, this.x); A.shake(.05); }
    if (this.grounded) for (const x of this.marksX) if ((x - this.x) * e > 0 && (x - this.x) * e < v * .24) { this.vy = -940; this.grounded = false; A.sfx('jump', .7, .7, this.x); break; }
    if (this.grounded || this.y > A.G - 50) for (const c of this.course) if (!c.gone && Math.abs(c.x - this.x) < 66 && c.y > A.G - 60) { this.trip(c); return true; }
    if (!this.hitMe && A.bite(this.x - 66, this.x + 66, this.y - 236, this.y - 6, 14, this.x - e * 60, { kx: 520, ky: 300 })) { this.hitMe = true; A.sfx('ball', .8, .6, A.me.x); } return Math.abs(this.goal - this.x) > 70;
  }
  private trip(c: Cactus) { const A = this.A; c.struck(9, Math.sign(this.vx) || 1); this.go('finita'); this.vy = -420; this.vx *= .55; this.grounded = false; this.over_ = 0; A.sfx('ball', 1, .5, this.x); A.shake(.5); A.word('GAME OVER', this.x, this.y - 330, { size: 62, color: 0xf3eadc, ui: true, T: 1.6 }); A.sfx('no', .8, .6, this.x); this.clear_(); }
  private ptero(i: number) {
    const A = this.A, d = this.dir, c = new Container(), a = part('of-pt0', 0, 0, .52), b = part('of-pt1', 0, 0, .52), y = [A.G - 64, A.G - 190, A.G - 112][(i + this.pass) % 3]; for (const s of [a, b]) s.scale.x *= -d; c.addChild(a, b); A.sfx('flap', .6, .8, this.x);
    A.shoot({ x: this.x + d * 90, y: this.y - 220, vx: d * 440, vy: 0, r: 22, dmg: 7, life: 3.4, c, free: true, from: this, blow: { kind: 'paper', kx: 220 }, up: (s, dt) => { s.y = damp(s.y, y + 9 * Math.sin(s.t * 6), 5, dt); s.vx += d * 90 * dt; const w = Math.floor(s.t * 7) % 2; a.visible = !w; b.visible = !!w; c.rotation = clamp((y - s.y) * .002, -.3, .3) * d; } });
  }
  protected override fumble() { if (this.mode !== 'finita') this.clear_(); }
  protected override gone_(d: number) { this.clear_(); super.gone_(d); }
  protected override extra(dt: number) {
    if (this.mode !== 'finita') { if (!this.dark && this.hp < this.max * .55 && this.mode === 'idle') this.night(); return false; } this.over_ += dt; if (this.grounded) this.vx *= Math.exp(-3.2 * dt); if (this.mt > 3.3) { this.go('idle'); this.wait = .7; this.A.sfx('rewind', .5, 1.2, this.x); } return true;
  }
  /** a metà partita viene notte, come nel gioco vero */
  private night() { const A = this.A; this.dark = 1; A.sfx('hush', .6, .8, this.x); A.dark(.42, 9, 0x141626); const m = part('of-moon', 0, 0, .8), c = new Container(); c.addChild(m); A.add(c, 'back', (_, t) => { const q = clamp(t / 1.2) * clamp((10 - t) / 1); c.alpha = q; c.position.set(A.view.x + A.view.w * .7 - t * 16, A.G - 560 + 20 * Math.sin(t)); return t < 10 && !this.gone; }); }
  protected roam(dt: number, d: number) { this.stalk(dt, d, 130, 230, 120); }

  protected pose(dt: number) {
    // la rotazione è quella vera di un pezzo spesso: di taglio si vedono gli strati, mai una figurina che si schiaccia
    const want = this.dir > 0 ? 0 : Math.PI, turnT = this.mode === 'strike' && this.atk === 'corsa' ? 16 : 9; this.theta = damp(this.theta, want, turnT, dt); const th = this.theta, F = (x: number, z: number): number => x * Math.cos(th) + z * Math.sin(th), Z = (x: number, z: number) => z * Math.cos(th) - x * Math.sin(th), f = this.feel, t = this.t, m = this.mode, v = Math.abs(this.vx) / this.K, run = clamp(v / 700), over = m === 'finita', air = !this.grounded && !over; this.ph += Math.abs(this.vx) * dt / 300;
    const P = this.ph * 6.283, down = this.q('down', over && this.mt > .28 ? 1 : f === 'sleep' ? .8 : 0, 9), cr = this.q('cr', m === 'wind' ? 1 : 0, 12), lean = this.q('lean', over || f === 'sleep' ? -9 * down : m === 'strike' && this.atk === 'morso' ? 16 : m === 'wind' && this.atk === 'morso' ? -12 : m === 'wind' ? -5 : run * 9 + (air ? -6 : 0), 14) + (f === 'dizzy' ? 5 * Math.sin(t * 6) : f === 'dance' ? 9 * Math.sin(t * 9) : 0), R = lean * DEG;
    // le zampe decidono a che altezza sta il corpo: il piede che regge tocca sempre terra
    const legs = [0, 1].map(i => { const q = P + i * Math.PI, A = (28 + 20 * run) * run, h = air ? (i ? 24 : -18) : lerp(-A * Math.sin(q) - 16 * cr + (i ? 3 : -3), -84 - i * 7, down), k = air ? 46 : lerp(clamp(Math.sin(q + 1.2)) * 62 * run + 34 * cr, 6, down); return [h * DEG, (h + k) * DEG]; }), drop_ = (r: number, x: number, y: number) => x * Math.sin(r) + y * Math.cos(r), reach = Math.max(...legs.map(([h, k]) => drop_(R, -.2 * CELL, .4 * CELL) + drop_(h, .1 * CELL, 4 * CELL) + Math.max(drop_(k, -1.3 * CELL, 5.4 * CELL), drop_(k, 3.7 * CELL, 5.4 * CELL)))), hipY = -(air ? 250 : Math.max(reach, 62)) + 3 * Math.sin(t * 1.9) * (1 - down);
    const set = (o: Vox, x: number, y: number, z: number, r: number) => { o.position.set(F(x, z), y + Z(x, z) * TILT); o.turn(th, r); }, at = (x: number, y: number, o: [number, number], r: number): [number, number] => { const c = Math.cos(r), s = Math.sin(r); return [o[0] + x * c - y * s, o[1] + x * s + y * c]; };
    const H: [number, number] = [0, hipY]; set(this.body_, H[0], H[1], 0, R); const tw = this.s('tail', clamp(this.vx * .02 * this.dir, -14, 14) + 7 * Math.sin(t * 2.4), 120, 10) + (run > .4 ? 8 * Math.sin(P * 2) : 0), T0 = at(-3.4 * CELL, -1.6 * CELL, H, R), r0 = R - (8 + tw) * DEG + .1 * down; set(this.t0, T0[0], T0[1], 0, r0); const T1 = at(-5.6 * CELL, -.1 * CELL, T0, r0); set(this.t1, T1[0], T1[1], 0, r0 - (10 + tw * 1.4) * DEG);
    // la testa resta più dritta del corpo; la mascella si apre quando attacca
    const N = at(3.6 * CELL, -7.4 * CELL, H, R), bq = m === 'strike' && this.atk === 'morso' ? this.biteQ : -1, open = this.q('open', over ? 12 : f === 'ouch' ? 26 : m === 'wind' && this.atk !== 'corsa' ? 34 : bq >= 0 ? (bq < .3 ? 40 : 0) : this.atk === 'stormo' && m === 'strike' ? 30 : run > .5 ? 8 + 6 * Math.sin(P * 2) : 3 + 2 * Math.sin(t * 2), bq >= 0 ? 44 : 14), stretch = this.q('st', bq >= .2 && bq < .7 ? 74 : m === 'wind' && this.atk === 'morso' ? -26 : 0, bq >= 0 ? 34 : 12), hr = R * .35 + (this.s('nod', 0, 180, 10) + (m === 'wind' && this.atk === 'stormo' ? -24 : 0) + (f === 'sleep' ? 20 : 0) + 20 * (over ? down : 0) + (f === 'rest' ? 9 : 0) + 3 * Math.sin(t * 1.4)) * DEG, hx = N[0] + stretch, hy = N[1] + stretch * .16; set(this.head, hx, hy, 0, hr); const J = at(2.1 * CELL, -1.95 * CELL, [hx, hy], hr); set(this.jaw, J[0], J[1], 0, hr + open * DEG); const E = at(1.2 * CELL, -5.3 * CELL, [hx, hy], hr), kE = Math.cos(th), en = over ? 3 : f === 'sleep' || Math.sin(t * 1.7) > .985 ? 2 : m === 'wind' || m === 'strike' ? 1 : f === 'dizzy' || f === 'ouch' ? 3 : 0; if (en !== this.eyeN) { this.eyeN = en; const s = foes().size('of-eye' + en); this.eye.texture = foes().tex('of-eye' + en); this.eye.anchor.set(s.ax, s.ay); this.eyeK = 1 / s.s; } this.eye.visible = Math.abs(kE) > .3; this.eye.position.set(F(E[0], 34 * Math.sign(kE || 1)), E[1]); this.eye.scale.set(this.eyeK * Math.max(.1, Math.abs(kE)) * Math.sign(kE || 1), this.eyeK); this.eye.rotation = hr * Math.sign(kE || 1);
    const TI = at(4.2 * CELL, -5.6 * CELL, H, R); set(this.tie, TI[0], TI[1], 0, (-this.s('tie', this.vx * this.dir * .05, 90, 7) + 4 * Math.sin(t * 2)) * DEG);
    // zampe: anca e ginocchio; in volo si raccolgono, come nel gioco
    for (let i = 0; i < 2; i++) { const z = (i ? -1 : 1) * 30, [ra, rk] = legs[i], hp = at(-.2 * CELL, .4 * CELL, H, R); set(this.th[i], hp[0], hp[1], z, ra); const kn = at(.1 * CELL, 4 * CELL, hp, ra); set(this.sh[i], kn[0], kn[1], z, rk); const a = at(5.2 * CELL, -3.4 * CELL, H, R); set(this.arm[i], a[0], a[1], z * .8, (16 + 14 * Math.sin(P * 2 + i) * run + 5 * Math.sin(t * 2 + i) - (m === 'wind' ? 30 : 0)) * DEG); }
    // chi sta davanti cambia quando si gira
    const near = Math.cos(th) >= 0 ? 0 : 1; if (near !== this.nearN) { this.nearN = near; const a = near, b = 1 - near, c = this.c; for (const o of [this.arm[b], this.th[b], this.sh[b], this.t1, this.t0, this.body_, this.tie, this.jaw, this.head, this.eye, this.th[a], this.sh[a], this.arm[a]]) c.addChild(o); }
    const sc = m === 'strike' && this.atk === 'corsa'; this.board.visible = sc; if (sc) { this.board.text = 'HI ' + String(Math.round(this.score)).padStart(5, '0'); this.board.position.set(0, -this.h - 26); } this.retry.visible = over && this.mt > .5; if (this.retry.visible) { const q = ease.outBack(clamp((this.mt - .5) / .25)); this.retry.position.set(this.dir * 40, -262); this.retry.rotation = Math.max(0, this.mt - 2.6) * -9; this.retry.scale.set(.62 / foes().size('of-retry').s * q); }
  } private eyeN = -1; private eyeK = 1; private nearN = -1;
}

/** un cactus del percorso: colpito, scivola via, e il dinosauro non lo trova più dove se lo ricordava */
export class Cactus extends Foe {
  private s: Sprite; private life = 0; private end = 0; private wob = 0; private wv = 0;
  constructor(A: Arena, x: number, kind: number) { super(A, x, 1e6); this.small = this.prop = true; this.w = 34; this.h = 110; this.s = part('of-cac' + kind, 0, 0, .4); this.body.addChild(this.s); A.sfx('pop', .5, .8 + kind * .2, x); }
  protected fall() { this.hp = this.max; }
  override struck(n: number, dir: number) { if (this.end) return; this.flash = 1; this.vx = dir * (300 + Math.min(20, n) * 9); this.vy = -260; this.grounded = false; this.wv = dir * 9; this.A.sfx('thud', .6, 1.6, this.x); }
  close() { if (!this.end) { this.end = .001; this.ko = 99; } }
  step(dt: number) { this.life += dt; if (this.end) { this.end += dt; if (this.end > .4) this.A.remove(this); return; } this.clocks(dt); const A = this.A, [l, r] = A.bounds; this.vy += 2000 * dt; this.x = clamp(this.x + this.vx * dt, l + 40, r - 40); this.y += this.vy * dt; if (this.y > A.G) { this.y = A.G; this.vy = 0; this.grounded = true; } this.vx *= Math.exp(-(this.grounded ? 5 : .5) * dt); this.wv += (-this.wob * 160 - this.wv * 9) * dt; this.wob += this.wv * dt; if (this.life > 6) this.close(); }
  draw() { const v = this.view; v.visible = !this.gone; v.position.set(this.x, this.y); const q = this.end ? 1 - clamp(this.end / .35) : ease.outBack(clamp(this.life / .3)); this.body.scale.set(q, q); this.body.rotation = this.wob * .3; this.s.tint = this.lit ? 0xffd9a0 : 0xffffff; this.cast(.8); this.marks.clear(); }
  override bar() {}
}
