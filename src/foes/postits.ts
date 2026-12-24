import { Container, Sprite } from 'pixi.js';
import type { Arena } from '../combat/arena';
import { RIGS } from '../characters/rigs';
import type { Rig } from '../rig/rig';
import { Foe } from '../combat/foe';
import { TAU, clamp, damp, noise1 } from '../engine/math';
import { part } from './art';

/**
 * SCIAME DI POST-IT: farfalle di promemoria. Si staccano dalla lavagna, ti girano attorno e a turno si tuffano; chi arriva
 * si appiccica addosso e pesa. In tre pesano come un armadio. La colla dura poco: corri, o scatta, e cadono.
 */
const TINT = [0xe0bd55, 0xe0a48c, 0xa9bd86, 0x9db9c9, 0xecd68a];
let diving = 0;

export class Moth extends Foe {
  private c = new Container(); private L = new Container(); private R = new Container(); private wings: Sprite[] = []; mode: 'sit' | 'fly' | 'aim' | 'dive' | 'down' = 'sit'; mt = 0; private i: number; private ph = Math.random() * TAU; private flapT = Math.random() * 9; private wait: number; private bank = 0; private ax = 0; private ay = 0; private left0: number; /** finché è attaccato alla lavagna si muove con lei: dice a che x sta adesso */ pin: (() => number) | null = null;
  constructor(A: Arena, x: number, y: number, i: number, peel = 0) {
    super(A, x, 4); this.y = y; this.i = i % 5; this.small = true; this.w = 28; this.h = 50; this.grounded = false; this.wait = 1.2 + (i % 5) * .7; this.left0 = peel; const j = (this.i + 2) % 5;
    for (const [side, f] of [[this.R, 1], [this.L, -1]] as const) { const b = part('wingL' + (f > 0 ? j : this.i), 6, 12), a = part('wing' + (f > 0 ? this.i : j), 5, -18); side.addChild(b, a); this.wings.push(a, b); } this.c.addChild(this.L, this.R, part('moth')); this.c.scale.set(.34); this.body.addChild(this.c, this.gear); this.shadow.visible = false;
  }
  protected fall() { this.hp = 0; this.ko = 99; this.st.clear(); this.held = false; if (this.mode === 'dive' || this.mode === 'aim') diving = Math.max(0, diving - 1); this.mode = 'down'; const A = this.A; A.kos++; A.sfx('rip', .3, 1.5, this.x); for (const w of [0, 1, 2]) flutter(A, this.x, this.y - 30, TINT[(this.i + w * 2) % 5]); A.remove(this); }
  protected override interrupt() { if (this.mode === 'dive' || this.mode === 'aim') { diving = Math.max(0, diving - 1); this.mode = 'fly'; this.mt = 0; this.wait = 1.4; } }

  step(dt: number) {
    this.clocks(dt); this.mt += dt; if (this.ko > 0 || this.gone) return; if (this.held) return; const A = this.A, m = A.target(this);
    if (this.has('hang')) { this.fly(dt); return; } if (this.busy || this.has('dance')) { this.vx = damp(this.vx, 0, 3, dt); this.vy = damp(this.vy, this.has('dance') ? Math.sin(this.t * 6) * 120 : 170, 4, dt); this.x += this.vx * dt; this.y = Math.min(A.G - 4, this.y + this.vy * dt); return; }
    if (this.mode === 'sit') { if (this.pin) this.x = this.pin(); if (this.mt > this.left0) { this.mode = 'fly'; this.mt = 0; this.vy = -180; this.vx = A.rnd(-160, 160); A.sfx('peel', .4, A.rnd(.9, 1.3), this.x); } return; }
    let tx: number, ty: number, k = 5.2, top = 330;
    if (this.mode === 'fly') {
      this.wait -= dt; const a = this.ph + this.t * (.9 + this.i * .11) * (this.i % 2 ? 1 : -1), r = 190 + 60 * Math.sin(this.t * .7 + this.i); tx = m.x + Math.cos(a) * r * 1.25; ty = m.y - 190 + Math.sin(a) * r * .5; if (this.wait < 0 && A.foesFight && A.kit.hp > 0 && diving < 2 && Math.abs(m.x - this.x) < 420) { diving++; this.mode = 'aim'; this.mt = 0; A.sfx('flap', .4, 1.5, this.x); }
    } else if (this.mode === 'aim') { tx = this.x; ty = this.y - 60; k = 9; top = 120; if (this.mt > .42) { this.mode = 'dive'; this.mt = 0; const dx = m.x - this.x, dy = m.y - 96 - this.y, d = Math.hypot(dx, dy) || 1; this.ax = dx / d; this.ay = dy / d; A.sfx('whoosh', .25, 1.7, this.x); } }
    else { tx = this.x + this.ax * 400; ty = this.y + this.ay * 400; k = 8; top = 720; const me = A.me; if (Math.abs(me.x - this.x) < 44 && this.y - 25 < me.y && this.y - 25 > me.y - 200 && A.graceT <= 0 && !me.dashing) { diving = Math.max(0, diving - 1); this.stick(); return; } if (this.mt > .85 || this.y > A.G - 8) { diving = Math.max(0, diving - 1); this.mode = 'fly'; this.mt = 0; this.wait = 1.6 + Math.random() * 1.4; this.ph = Math.atan2(this.y - m.y + 190, this.x - m.x); } }
    const dx = tx - this.x + noise1(this.t * 1.7, this.n) * 90, dy = ty - this.y + noise1(this.t * 2.1, this.n + 5) * 60, d = Math.hypot(dx, dy) || 1, v = Math.min(top, d * 3.4); this.vx = damp(this.vx, dx / d * v, k, dt); this.vy = damp(this.vy, dy / d * v, k, dt);
    for (const o of A.foes) if (o !== this && o instanceof Moth) { const ex = this.x - o.x, ey = this.y - o.y, e = ex * ex + ey * ey; if (e < 3600 && e > 1) { this.vx += ex * 5 * dt * 6; this.vy += ey * 5 * dt * 6; } }
    this.x += this.vx * dt; this.y = Math.min(A.G - 6, this.y + this.vy * dt); const [l, r] = A.bounds; this.x = clamp(this.x, l + 10, r - 10);
  }
  private stick() { const A = this.A; glueOf(A).add(this.i); A.hurt(2, this.x - this.vx); this.ko = 99; A.kos++; A.remove(this); }
  draw(dt: number) {
    const v = this.view; v.visible = !this.gone; if (this.gone) return; v.position.set(this.x, this.y); const on = this.mode !== 'sit' && !this.busy, sp = this.mode === 'dive' ? 34 : this.mode === 'aim' ? 26 : 13 + 5 * clamp(-this.vy / 200); this.flapT += dt * sp; const f = on ? Math.cos(this.flapT) : this.mode === 'sit' ? .9 : -.2, s = this.mode === 'dive' ? .42 + .2 * f : .62 + .42 * f; this.R.scale.set(s, 1); this.L.scale.set(-s, 1); this.R.rotation = -.22 * f; this.L.rotation = .22 * f;
    this.bank = damp(this.bank, this.mode === 'dive' ? Math.atan2(this.ay, this.ax) + Math.PI / 2 : clamp(this.vx / 520, -.6, .6), 9, dt); this.c.rotation = this.bank + (this.busy ? Math.sin(this.t * 9) * .3 : 0); this.c.position.set(0, -25 - 4 * f * (on ? 1 : 0)); this.c.scale.set(.34 * this.scale); this.c.tint = this.lit ? 0xffd9a0 : 0xffffff; const w = this.mode === 'aim' ? (Math.sin(this.mt * 50) > 0 ? 0xff9a7a : 0xffffff) : 0xffffff; for (const q of this.wings) q.tint = w;
    const g = this.marks; g.clear(); if (this.mode === 'aim') this.warn(g, -66, clamp(this.mt / .42)); else this.signs(g, -64);
  }
}
/** foglietto colorato che scende a foglia morta */
function flutter(A: Arena, x: number, y: number, tint: number) { const c = part('stuck0', 0, 0, .3); c.tint = tint === TINT[0] ? 0xffffff : tint; let vx = A.rnd(-200, 200), vy = A.rnd(-280, -90), r = A.rnd(-2, 2); const p = A.rnd(0, 6); A.add(c, 'front', (dt, t) => { vy = Math.min(130, vy + 700 * dt); vx *= Math.exp(-2 * dt); x += (vx + Math.sin(t * 5 + p) * 80 * clamp(t * 2)) * dt; y = Math.min(A.G - 2, y + vy * dt); r += Math.cos(t * 5 + p) * 3 * dt; c.position.set(x, y); c.rotation = r; c.alpha = clamp((1.5 - t) / .4); return t < 1.5; }); }

/** quello che resta attaccato addosso a chi si comanda, e quanto pesa */
const BONES: [Parameters<Rig['point']>[0], number, number][] = [['torso', 14, 62], ['head', 6, -96], ['torso', -30, 34], ['torso', 24, 26], ['head', 34, -52], ['torso', -14, 96], ['torso', 36, 88]]; // posto rispetto al collo
class Glue {
  private list: { s: Sprite; b: number; t: number; r: number; i: number }[] = []; private run = 0;
  constructor(private A: Arena) { A.add(new Container(), 'back', dt => this.tick(dt)); }
  get n() { return this.list.length; }
  add(i: number) {
    const A = this.A, used = new Set(this.list.map(o => o.b)), b = BONES.findIndex((_, k) => !used.has(k)); if (b < 0) return; const s = part('stuck' + i, 0, 0, .44); A.me.infront.addChild(s); this.list.push({ s, b, t: 0, r: A.rnd(-.4, .4), i }); A.sfx('stick', .7, .8 + b * .06, A.me.x); this.weigh(); this.run = 0; if (this.n === 3) { A.word('Pesantissimo!', A.me.x, A.me.y - 280, { size: 44, color: 0xe0bd55, ui: true, T: 1.1 }); A.sfx('thud', .6, .6); }
  }
  private weigh() { this.A.weigh(this, [1, .88, .76, .56, .5, .46, .43, .4][Math.min(7, this.n)]); }
  private shed() { const o = this.list.pop(); if (!o) return; const m = this.A.me; flutter(this.A, m.x + o.s.x, m.y + o.s.y, TINT[o.i]); o.s.destroy(); this.A.sfx('peel', .4, 1.1, m.x); this.weigh(); }
  private tick(dt: number) {
    const m = this.A.me; if (m.view.destroyed) return false; if (m.dashing) while (this.n) this.shed(); if (Math.abs(m.vx) > 90 && m.grounded || this.A.kit.cast) this.run += dt; else this.run = Math.max(0, this.run - dt * .5); if (this.run > .75 && this.n) { this.run = .5; this.shed(); }
    for (const o of this.list) { o.t += dt; const [bone, x, y] = BONES[o.b], N = RIGS[m.id].neck, p = m.at(bone, [N[0] + x, N[1] + y]); o.s.position.set(p.x, p.y); o.s.rotation = o.r + Math.sin(o.t * 9) * .07 * clamp(Math.abs(m.vx) / 200) + (this.run > .3 ? Math.sin(o.t * 40) * .09 : 0); } return true;
  }
  clear() { for (const o of this.list) o.s.destroy(); this.list = []; this.weigh(); }
}
const GLUE = new WeakMap<Arena, Glue>();
export const glueOf = (A: Arena) => { let g = GLUE.get(A); if (!g) { const me = g = new Glue(A); GLUE.set(A, me); A.tidy.add(() => { me.clear(); GLUE.delete(A); }); } return g; };
