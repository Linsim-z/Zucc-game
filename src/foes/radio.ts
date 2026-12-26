import { Container, Sprite } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { part } from './art';
import { Beast, clamp, damp, smooth } from './beast';
import { Eye, Legs, Slab } from './parts';

/**
 * UNA SOLA RISPOSTA: tre pallini che vanno in giro insieme, ma uno solo è quello scelto. Colpirlo lo fa cambiare idea: la
 * scelta salta su un altro. Quello scelto si appallottola e ti rotola addosso come una boccia. I vuoti stanno a guardare.
 */
interface Ring { c: Container; on: Slab; off: Slab; tag: Sprite; legs: Legs; spin: Container; x: number; vx: number; r: number; tuck: number; hop: number }
const GAP = 88, R = 84;
export class Radio extends Beast {
  private rings: Ring[] = []; private others = new Container(); private sel = 1; private eye = new Eye(45, 'blue', 0x7c8fb4); private jumpT = 1; private from = 0; private cool = 0; private done = false; private turned = false;
  constructor(A: Arena, home: number) {
    super(A, home, 56, { w: 34, h: 78 }); this.pivot = 36; this.byes = ['Nessuna delle precedenti.', 'Deselezionato.', 'Risposta non data.']; this.sel = this.n % 3; this.view.addChildAt(this.others, 1);
    for (let i = 0; i < 3; i++) { const c = new Container(), spin = new Container(), on = new Slab('rd-on', 46, 0x33446a, 4), off = new Slab('rd-off', 46, 0x2c2631, 4), tag = part('rd-' + 'ABC'[i]), legs = new Legs({ hip: 28, h: 44, L: 62, limb: 'k-limb1', foot: .8, step: 26, lift: 18 }); spin.addChild(off.c, on.c); c.addChild(legs.c, spin, tag); this.rings.push({ c, on, off, tag, legs, spin, x: home + (i - this.sel) * GAP, vx: 0, r: 0, tuck: 0, hop: 0 }); }
    this.c.addChild(this.eye.c); this.seat();
    this.moves = { boccia: { near: 120, far: 760, wind: .85, T: 2.2, rest: .55, after: 1.1, on: () => A.sfx('creak', .5, 1.3, this.x), go: () => { this.done = this.turned = false; A.sfx('wheels', .7, 1.2, this.x); A.fx.dust(this.x, this.y, -this.dir, 6, 1); }, run: (dt, _, t) => this.roll(dt, t), end: () => { this.vx *= .3; } } };
  }
  /** quello scelto sta nel corpo vero, gli altri due gli stanno accanto */
  private seat() { this.rings.forEach((r, i) => { if (i === this.sel) this.c.addChildAt(r.c, 0); else this.others.addChild(r.c); }); }
  override struck(n: number, dir: number, b: Blow) { super.struck(n, dir, b); if (this.ko <= 0 && !b.quiet && this.cool <= 0 && !this.held) this.jump(); }
  /** la scelta cambia pallino */
  private jump() {
    const A = this.A, me = A.me.x, old = this.sel, [l, r] = A.bounds, L = this.rings.map((o, i) => ({ i, d: Math.abs(o.x - me), ok: i !== old && o.x > l + 30 && o.x < r - 30 })).filter(o => o.ok).sort((p, q) => q.d - p.d); if (!L.length) return; const to = L[0].i, X = this.x, o = this.rings[old], q = this.rings[to]; o.x = X; o.vx = this.vx; o.r = this.rings[old].r; this.sel = to; this.from = (X - q.x) / this.K; this.x = q.x; this.vx *= .2; this.vy = 0; this.y = A.G; this.grounded = true; this.jumpT = 0; this.cool = 1.05; this.seat(); this.squash.kick(2.4); A.sfx('pop', .6, 1.3, this.x); A.sfx('tick', .7, 1.4, this.x); this.wait = Math.max(this.wait, .8);
  }
  private roll(dt: number, t: number) {
    const A = this.A, v = 690 * (t < .15 ? t / .15 : 1), [l, r] = A.bounds; this.vx = this.dir * v * this.pace; if (Math.random() < dt * 20) A.fx.dust(this.x - this.dir * 24, this.y, -this.dir, 1, .7); if (!this.done && A.bite(this.x - 26, this.x + 26, this.y - 62, this.y + 2, 11, this.x - this.dir * 20, { kx: 300, ky: 300 })) this.done = true;
    if (this.x < l + this.w + 6 && this.dir < 0 || this.x > r - this.w - 6 && this.dir > 0) { if (this.turned) return false; this.turned = true; this.dir *= -1; this.done = false; A.sfx('ball', .7, .7, this.x); A.shake(.14); this.squash.kick(-2); this.vy = -260; this.grounded = false; this.vx = this.dir * 400; }
    if (this.turned && t > .5) { const o = this.rings[(this.sel + 1) % 3]; if ((this.x - o.x) * this.dir > -60) return false; } return true;
  }
  protected roam(dt: number, d: number) { this.stalk(dt, d, 78, 300, 170); }
  override step(dt: number) {
    super.step(dt); this.cool -= dt; const me = this.rings[this.sel]; me.x = this.x; if (this.mode === 'strike' || this.coming) return;
    this.rings.forEach((o, i) => { if (i === this.sel) return; const [l, r] = this.A.bounds, to = clamp(this.x + (i - this.sel) * GAP, l + 34, r - 34), v = clamp((to - o.x) * 5, -190, 190); o.vx = damp(o.vx, v, 8, dt); o.x += o.vx * dt; });
  }
  protected override gone_(dir: number) { super.gone_(dir); this.A.sfx('no', .4, 1, this.x); }

  protected pose(dt: number) {
    const f = this.feel, a = this.a, t = this.t, K = this.K; this.others.scale.set(K * this.scale * (1 - .2 * smooth(this.depth))); this.others.alpha = this.coming ? 1 : 1; this.others.tint = this.depth ? 0x687a80 : 0xffffff; this.jumpT = Math.min(1, this.jumpT + dt / .3); const J = this.jumpT, roll = this.mode === 'strike' ? 1 : this.mode === 'wind' ? smooth((this.wq - .35) / .4) : 0;
    this.rings.forEach((o, i) => {
      const me = i === this.sel, v = (me ? this.vx : o.vx) / K, walk = clamp(Math.abs(v) / 100); o.tuck = damp(o.tuck, me ? roll : 0, 16, dt); if (!me) o.c.position.set((o.x - this.x) / K / this.scale, 0); else o.c.position.set(0, 0);
      const on = me && J > .8; o.on.c.visible = on; o.off.c.visible = !on; o.on.set(a); o.off.set(a); if (me && this.mode === 'strike') o.r += this.vx * dt / (R * K); else if (me && this.mode === 'wind') o.r += this.dir * dt * 17 * roll * this.wq; else o.r = damp(o.r, Math.round(o.r / 6.2832) * 6.2832, 6, dt);
      const wat = !me && this.mode === 'strike' ? Math.abs(Math.sin(t * 7 + i)) * 16 : 0, bob = Math.abs(Math.sin(o.legs.ph * 6.283)) * 7 * walk + Math.sin(t * 2 + i * 1.8) * 2 + wat, Y = -(R + 40 * (1 - o.tuck)) - bob; o.spin.position.set(0, Y); o.spin.rotation = o.r + (me ? 0 : Math.sin(t * 1.6 + i) * .06); o.legs.update(dt, v, a, { y: bob, fold: o.tuck, up: o.tuck * 30 + wat * .5 }); o.legs.c.visible = o.tuck < .8; o.tag.position.set(Math.sin(a) * 26 + 40 * Math.cos(a), Y + 58); o.tag.rotation = this.s('tag' + i, clamp(-v / 500, -.7, .7), 90, 5); o.tag.visible = o.tuck < .4; if (me) this.eye.c.position.set(Math.sin(a) * 26 + this.from * (1 - smooth(J)), Y + 2 - 130 * Math.sin(Math.PI * J) * (J < 1 ? 1 : 0));
    });
    const E = this.eye, on = f !== 'bye'; E.c.scale.set(Math.cos(a) * (J < 1 ? .9 : 1) * (on ? 1 : this.q('fade', 0, 4)), (J < 1 ? 1.12 : 1) * (on ? 1 : this.q('fade', 0, 4))); E.c.rotation = this.mode === 'strike' ? this.rings[this.sel].r : 0; E.update(dt, { look: this.mode === 'strike' ? [0, 0] : this.gaze, lid: f === 'wind' ? .4 : .16, slope: f === 'wind' || f === 'strike' ? .8 : 0, pupil: f === 'wind' ? .7 : 1.1, mode: f === 'sleep' ? 'shut' : f === 'dizzy' ? 'swirl' : f === 'ouch' && J >= 1 ? 'wince' : 'open' });
  }
}
