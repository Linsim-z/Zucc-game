import { Container, Graphics } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { shapes } from '../fx/fx';
import { part } from './art';
import { Beast, clamp, ease, hump, lerp, smooth } from './beast';
import { Arms, Eye, INK, Legs, Mouth, P, Slab, ink, spline, wire } from './parts';

/**
 * L'INTERRUTTORE: acceso è elettrico e quasi non sente i colpi; il primo che gli arriva però lo spegne. Da spento va a
 * tentoni, al buio, e lì fa male. Poi si ricorda chi è, e si riaccende.
 */
const HIP = 74, SCOSSA = [0xd8ecff, 0x8fb8f0, 0xf1c860];
export class Toggle extends Beast {
  private on = true; private offT = 0; private back = new Container(); private fore = new Container(); private track: Slab; private dim: Slab; private knob = new Slab('tg-knob', 30, 0x5b5058, 3); private mug = new Container(); private eye = new Eye(37, 'blue', 0xb9aca0); private mouth = new Mouth(74, { up: 4, low: 3, fang: 17, lip: 6 }); private legs = new Legs({ hip: 82, h: HIP, L: 92, foot: 1.05, step: 40 }); private arms = new Arms('k-limb2', 'k-fist', 150, 1.05); private cable = new Graphics(); private plug = part('k-plug', 0, 0, .8); private bolts = [0, 1, 0, 1].map(i => part('tg-bolt' + i, 0, 0, .8)); private rot = 0; private pl: P = [160, -10];
  constructor(A: Arena, home: number) {
    super(A, home, 66, { w: 60, h: 124 }); this.byes = ['Clic.', 'Risparmio energetico.', 'Buio in sala.']; this.track = new Slab('tg-on', 74); this.dim = new Slab('tg-off', 74); this.mug.addChild(this.eye.c, this.mouth.c); this.eye.c.position.set(0, -20); this.mouth.c.position.set(0, 34); this.knob.c.addChild(this.mug); this.hub.addChild(this.track.c, this.dim.c, this.knob.c); this.c.addChild(this.cable, this.plug, this.back, this.legs.c, this.hub, this.fore, ...this.bolts);
    this.moves = {
      scossa: { far: 460, wind: .95, T: .62, rest: .75, after: 1.5, can: () => this.on, on: () => A.sfx('buzz', .5, .8, this.x), load: (_, q) => { if (Math.random() < .3 * q) this.spark(1); }, go: () => { this.done = false; A.sfx('whoosh', .4, .7, this.x); }, run: (_, q) => { if (q > .4 && !this.done) this.slam(); } },
    };
  }
  private hub = new Container(); private done = false;
  override frail(b: Blow) { return super.frail(b) * (this.on ? .4 : 1.35); }
  override struck(n: number, dir: number, b: Blow) { super.struck(n, dir, b); if (this.on && !b.quiet && this.ko <= 0) this.off(); }
  private off() { const A = this.A; this.on = false; this.offT = 3.4; this.go('off'); A.sfx('snap', .8, .6, this.x); A.sfx('drone', .3, .7, this.x); this.spark(8); if (A.vol === 1) A.dark(.34, 2.6); this.say('Clic.', .8); }
  private wakeUp() { const A = this.A; this.on = true; this.go('boot'); A.sfx('snap', .8, 1.2, this.x); A.sfx('zap', .6, 1.1, this.x); this.squash.kick(3); this.spark(7); A.fx.ring(this.x, this.y - 60, 120, 0x8fb8f0); if (Math.abs(A.me.x - this.x) < 96 && A.me.y > this.y - 170) A.hurt(5, this.x, undefined, { kx: 420, ky: 260 }); }
  protected override extra(dt: number, d: number) {
    if (this.mode === 'off') { this.offT -= dt; this.walk(Math.sin(this.t * 1.7) * 34, dt); if (this.offT <= 0) this.wakeUp(); return true; } if (this.mode === 'boot') { this.walk(0, dt); if (this.mt > .45) { this.go('idle'); this.wait = .7; } return true; } if (!this.on) { this.go('off'); return true; } void d; return false;
  }
  protected roam(dt: number, d: number) { this.stalk(dt, d, 62, 210, 120); if (Math.random() < dt * .7) this.spark(1); }
  /** i pugni a terra: due scosse corrono sul pavimento, una per parte */
  private slam() {
    this.done = true; const A = this.A, y = A.G; A.sfx('zap', .9, .8, this.x); A.sfx('thud', .8, .7, this.x); A.shake(.32); A.fx.dust(this.x - 50, y, -1, 5, 1); A.fx.dust(this.x + 50, y, 1, 5, 1); A.fx.ring(this.x, y - 10, 150, 0x8fb8f0); if (!this.grounded) return;
    for (const s of [-1, 1]) { let k = 0; this.wave(this.x + s * 60, s, 600, 460, 11, (g, _x, t, q) => { const a = 1 - smooth((q - .75) / .25), n = Math.floor(t * 26); k = n; for (let j = 0; j < 3; j++) { const X = -s * j * 26, H = (62 - j * 17) * a, p: P[] = Array.from({ length: 6 }, (_, i) => [X + Math.sin(k * 7.3 + i * 4.1 + j) * 13 * (i ? 1 : .3), 2 - H * i / 5]); ink(g, p, u => 11 * (1 - u * .7), INK, .9 * a); ink(g, p, u => 6 * (1 - u * .7), SCOSSA[(k + j) % 3], a); } g.ellipse(-s * 20, 0, 52, 7).fill({ color: 0x8fb8f0, alpha: .4 * a }); }); }
  }
  private spark(n: number) { const A = this.A; for (let i = 0; i < n; i++) A.fx.emit({ tex: shapes().shard, x: this.x + A.rnd(-56, 56), y: this.y - A.rnd(20, 110), vx: A.rnd(-220, 220), vy: A.rnd(-320, -40), g: 900, life: A.rnd(.2, .45), vr: 8, s0: A.rnd(.05, .1), s1: .01, tint: SCOSSA[i % 3], add: true }); }
  protected override bow() { this.on = false; this.A.sfx('snap', .5, .6, this.x); }

  protected pose(dt: number) {
    const f = this.feel, a = this.a, t = this.t, v = this.vx / this.K, w = this.wq, s = this.sq, on = this.q('on', this.on && f !== 'bye' && f !== 'sleep' && f !== 'mute' ? 1 : 0, 26), hurt = f === 'ouch', dead = !this.on, walk = clamp(Math.abs(v) / 120);
    const hop = this.mode === 'strike' ? 74 * hump(s, .3, .32) : 0, crouch = this.mode === 'wind' ? 26 * ease.out3(clamp(w * 1.6)) : this.mode === 'strike' && s > .4 ? 34 * (1 - smooth((s - .4) / .5)) : 0, bob = Math.abs(Math.sin(this.legs.ph * 6.283)) * 9 * walk + Math.sin(t * 2.2) * 2.4, Y = -(HIP + 86) + crouch - hop - bob; this.rot = this.q('rot', dead ? Math.sin(t * 2.3) * .09 : this.mode === 'wind' ? -.06 * this.dir : clamp(v / 900, -.12, .12), 9);
    this.hub.position.set(0, Y); this.hub.rotation = this.rot + (this.mode === 'wind' ? Math.sin(t * 70) * .012 * w : 0); const [fx, fy] = this.track.set(a); this.dim.set(a); this.dim.c.visible = on < .99; this.dim.c.alpha = 1 - on; void fx; void fy;
    const kx = lerp(-78, 78, ease.outBack(clamp(on), 1.6)), [X, Yk] = this.at3(kx, 0, 48); this.knob.c.position.set(X, Yk); this.knob.set(a); this.mug.position.set(Math.sin(a) * 34, 4); this.mug.scale.set(Math.cos(a), 1);
    const g = this.gaze; this.eye.update(dt, { look: dead ? [Math.sin(t * 1.4), .3] : g, lid: f === 'wind' ? .3 : dead ? .62 : .24, slope: this.on ? f === 'wind' || f === 'strike' ? .7 : .2 : -.4, pupil: dead ? 1.35 : f === 'wind' ? .7 : 1, mode: f === 'sleep' || f === 'bye' ? 'shut' : f === 'dizzy' ? 'swirl' : hurt ? 'wince' : 'open' }); this.mouth.set(dt, f === 'wind' ? 16 + 10 * w : f === 'strike' ? 40 : hurt ? 26 : dead ? 7 + 3 * Math.sin(t * 2) : 2, { smile: this.on ? .5 : -.7, w: dead ? .6 : 1 });
    const base = this.y < this.A.G - 6 ? 14 : 0; this.legs.update(dt, v, a, { y: crouch * -.9 + hop + bob * .6, up: hop * .8 + base, wide: this.mode === 'wind' ? 1.35 : 1.05 }); const T = this.turn * Math.PI / 180, sw = Math.sin(this.legs.ph * 6.283) * 26 * walk, sh = { x: 128, y: 0, Y: Y + 40 };
    if (this.mode === 'wind') this.arms.update(dt, a, T, sh, { f: -20, o: 26, u: 150 + 14 * w, r: 80 }, { f: 30, o: 26, u: 150 + 14 * w, r: 80 }, 18); else if (this.mode === 'strike') { const d = s < .36; this.arms.update(dt, a, T, sh, d ? { f: 20, o: 20, u: 170, r: 80 } : { f: 62, o: 40, u: Y + 60, r: -70 }, d ? { f: 40, o: 20, u: 170, r: 80 } : { f: 62, o: 40, u: Y + 60, r: -70 }, 34); }
    else if (dead || f === 'sleep') this.arms.update(dt, a, T, sh, { f: 84 + 22 * Math.sin(t * 2.3), o: 10, u: 18 + 16 * Math.sin(t * 3.1), r: 0 }, { f: 96 + 22 * Math.sin(t * 2 + 2), o: 10, u: 24 + 16 * Math.sin(t * 2.7 + 1), r: 0 }, 9); else this.arms.update(dt, a, T, sh, { f: 18 + sw, o: 26, u: -84 }, { f: 24 - sw, o: 26, u: -84 }, 12); this.sides(this.arms.L.c, this.arms.R.c, this.fore, this.back);
    // la coda: un cavo che striscia, con la spina in fondo
    const d = this.dir, ex = this.q('cx', -d * (212 + 26 * Math.sin(t * .9)) - v * .16, 5), gy = (this.A.G - this.y) / this.K; this.pl = [ex, Math.min(-8 + gy, 60)]; const c0: P = [-Math.sin(a) * 60 - d * 30, Y + 34], q = spline([c0, [lerp(c0[0], ex, .34), Y + 92 + 12 * Math.sin(t * 2)], [lerp(c0[0], ex, .7), this.pl[1] - 6 + 8 * Math.sin(t * 1.7)], this.pl], 7); this.cable.clear(); wire(this.cable, q, 13, 0x3a3340, 0xa99fae); const l = q[q.length - 1], m = q[q.length - 4]; this.plug.position.set(...l); this.plug.rotation = Math.atan2(l[1] - m[1], l[0] - m[0]);
    this.bolts.forEach((b, i) => { const k = this.mode === 'wind' ? w : this.mode === 'boot' ? 1 : 0, n = Math.floor(t * 18 + i * 3); b.visible = k > .1 && (n + i) % 3 !== 0; if (b.visible) { const r = n * 2.4 + i * 1.7; b.position.set(Math.cos(r) * 190, Y + Math.sin(r) * 120); b.rotation = r + 1.5; b.alpha = k; b.scale.set(.5 + .5 * k); } });
  }
}
