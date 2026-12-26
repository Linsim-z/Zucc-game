import { Container } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { part } from './art';
import { Beast, clamp, damp, ease, lerp } from './beast';
import { Arms, Box, Lathe, Mouth, Skin, V3, pair, see } from './parts';

/**
 * IL TIMBRO: prima di colpire fa girare la fascetta, e quello che c'è scritto è quello che succede. RESPINTO ti butta
 * indietro, URGENTE mette fretta ai colleghi, COPIA ne fa un altro più piccolo. Ogni tanto sbaglia e timbra APPROVATO: è un
 * regalo. Se va a vuoto resta incollato al pavimento dal suo stesso inchiostro.
 */
const W = 212, H = 104, D = 132, NECK = 246, COL = [0xc94a4a, 0xd98a3c, 0x6f8fc9, 0x86c07a], NAME = ['RESPINTO', 'URGENTE', 'COPIA', 'APPROVATO'];
const V = [0, .04, .12, .27, .42, .55, .64, .78, .9, 1], Rr = [0, .46, .8, 1, .86, .52, .43, .5, .74, .8], prof = (v: number) => { let i = 1; while (i < V.length - 1 && V[i] < v) i++; const k = clamp((v - V[i - 1]) / (V[i] - V[i - 1])); return lerp(Rr[i - 1], Rr[i], i === 1 ? Math.sqrt(k) : k * k * (3 - 2 * k)); };
export class Stamp extends Beast {
  protected override K = .42; private box = new Box(W, H, D, { back: 'st-front', left: 'st-side', right: 'st-side', front: 'st-front', top: 'st-top' }, { rim: 0 }); private body_ = new Lathe('st-skin', NECK, 64, 64, prof, { n: 18 }); private label = new Skin('st-w0'); private eyes = pair(22, 20, 'amber', 0xa8703f); private mouth = new Mouth(58, { up: 4, low: 3, fang: 13, lip: 5 }); private arms = new Arms('k-limb2', 'k-fist', 128, .86); private back = new Container(); private front = new Container();
  private word = 0; private roll = 0; private hopT = .4; private down = false; private hitMe = false; private sx = 0; private copies = 0;
  constructor(A: Arena, home: number, private mini = false) {
    super(A, home, mini ? 20 : 66, { w: 50, h: 146, mass: mini ? .7 : 1.1 }); if (mini) { this.scale = .6; this.h = 146; } this.pivot = 50; this.quiet = true; this.byes = ['Visto, si archivi.', 'Pratica chiusa.']; this.c.addChild(this.back, this.box.c, this.label.mesh, this.body_.c, this.mouth.c, this.eyes[0].c, this.eyes[1].c, this.front);
    this.moves = {
      timbro: { far: 820, wind: .95, T: 1.6, rest: .5, after: 1, on: () => { this.word = this.draw_(); this.roll = 0; A.sfx('wheels', .4, 1.5, this.x); }, load: (dt, q) => { this.roll -= dt; if (q < .62 && this.roll < 0) { this.roll = .07; this.label.swap('st-w' + Math.floor(A.rnd(0, 3.99))); A.sfx('tick', .25, 1.5, this.x); } else if (q >= .62 && this.roll > -9) { this.roll = -99; this.label.swap('st-w' + this.word); A.sfx('tock', .7, 1.1, this.x); this.jolt('kick', 6); A.word(NAME[this.word], this.x, this.y - (this.h + 78) * this.scale, { size: this.mini ? 30 : 42, color: COL[this.word], ui: true, T: .9 }); } }, go: () => { this.air = 0; this.glide = true; this.vy = -1500; this.down = this.hitMe = false; this.sx = this.prey.x; A.sfx('spring', .7, .8, this.x); }, run: (dt, _q, t) => this.fly_(dt, t), end: () => this.ground() },
    };
  }
  private draw_() { const A = this.A, r = A.rnd(), own = !this.mini; if (r < .16) return 3; if (r < .36 && own && !this.copies && A.live.length < 6) return 2; if (r < .58 && A.live.some(o => o !== this && !o.prop && Math.abs(o.x - this.x) < 520)) return 1; return 0; }
  override frail(b: Blow) { return super.frail(b) * (this.mode === 'incollato' ? 1.55 : 1); }
  private ground() { this.air = null; this.glide = false; this.vx = 0; this.vy = 0; this.y = Math.min(this.y, this.A.G); }
  protected override fumble() { this.ground(); this.ahead(false); }
  protected override gone_(d: number) { this.ground(); this.ahead(false); super.gone_(d); }
  /** su, sopra la testa, e giù */
  private fly_(dt: number, t: number) {
    const A = this.A; if (t < .5) { const p = this.prey.x; this.sx = damp(this.sx, p, 6, dt); this.vx = (this.sx - this.x) * 9; this.vy = (A.G - 370 - this.y) * 8; if (t > .1) this.ahead(true); return true; } if (t < .68) { this.vx = 0; this.vy = -60; return true; } if (!this.down) { this.down = true; A.sfx('whoosh', .7, .7, this.x); } this.vy = 2700; this.vx = 0; if (this.y < A.G - 2) return true;
    this.y = A.G; this.slam(); return false;
  }
  private slam() {
    const A = this.A, w = this.word, k = this.mini ? .5 : 1, x = this.x, R = 84 * (this.mini ? .66 : 1); A.sfx('stamp', 1, this.mini ? 1.2 : .8, x); A.sfx('thud', .7 * k, .8, x); A.shake(.26 * k); this.jolt('sq', -9); for (const d of [-1, 1]) A.fx.dust(x + d * 40, A.G, d, 5, 1);
    const m = part('st-m' + w, 0, 0, .5 * this.scale), sy = Math.abs(m.scale.y); m.position.set(x, A.G + 9); A.add(m, 'back', (_, t) => { m.scale.y = sy * .36; m.alpha = clamp((3.6 - t) * 1.5) * .95; return t < 3.6; });
    const p = A.me, near = Math.abs(p.x - x) < R + 26 && p.y > A.G - 120; if (w === 3) { if (near) { A.kit.heal(12); A.word('APPROVATO', p.x, p.y - 270, { size: 50, color: COL[3], ui: true, T: 1 }); this.hitMe = true; } this.say('Errore mio.', 1.4); this.put('stun', 1.3); return; }
    if (near) this.hitMe = A.hurt([13, 8, 8][w] * k, x, undefined, w ? { kx: 200 } : { kx: 760, ky: 330 }); if (w === 0 && this.hitMe) A.word('RESPINTO', p.x, p.y - 270, { size: 50, color: COL[0], ui: true, T: .8 });
    if (w === 1) for (const o of A.live) if (o !== this && !o.prop && Math.abs(o.x - x) < 520 && 'hot' in o) { (o as unknown as { hot: number }).hot = 4; A.fx.ring(o.x, o.cy, 60, COL[1]); } if (w === 2) { this.copies++; const o = new Stamp(A, clamp(x + this.dir * 120, A.bounds[0] + 60, A.bounds[1] - 60), true); o.y = x === o.x ? A.G : A.G - 40; o.vy = -420; o.vx = this.dir * 120; o.grounded = false; o.wait = 1.6; A.addFoe(o); A.sfx('pop', .7, 1.3, o.x); }
  }
  protected override extra(dt: number) {
    if (this.mode === 'rest' && !this.hitMe && this.down && !this.has('stun')) { this.down = false; this.go('incollato'); return true; } if (this.mode !== 'incollato') return false;
    this.walk(0, dt); if (this.mt > .45 && this.mt - dt <= .45) this.A.sfx('stick', .6, .8, this.x); if (this.mt > 1.5) { this.A.sfx('pop', .8, .7, this.x); this.jolt('sq', 9); this.vy = -340; this.grounded = false; this.go('idle'); this.wait = .5; } return true;
  }
  protected roam(dt: number, d: number) { if (!this.grounded) return; this.walk(0, dt, 16); this.hopT -= dt; if (this.hopT < 0) { this.hopT = .5; this.ahead(false); const a = Math.abs(d); this.vx = Math.sign(d) * (a > 240 ? 230 : a < 130 ? -190 : 0); this.vy = -300; this.grounded = false; this.A.sfx('tock', .22, 1.2, this.x); this.jolt('sq', 4); } }

  protected pose(dt: number) {
    const f = this.feel, a = this.a, t = this.t, w = this.wq, stuck = this.mode === 'incollato', sq = this.s('sq', 0, 300, 13) * .03, cr = this.q('cr', this.mode === 'wind' ? .2 * ease.out2(w) : 0, 12), up = this.air !== null, pull = stuck ? .1 + .16 * Math.abs(Math.sin(t * 9)) * clamp(this.mt * 2) : 0, st = 1 + sq - cr + pull + (up ? (this.down ? .16 : .06) : this.grounded ? .012 * Math.sin(t * 3) : .06), wd = 1 / Math.sqrt(Math.max(.4, st)), tilt = this.q('ti', up && !this.down ? -.12 * this.dir : 0, 12) + this.s('kick', 0, 220, 9) * .01, sway = this.s('sw', clamp(-this.vx / 1500, -.3, .3), 120, 7) + (stuck ? .1 * Math.sin(t * 13) : 0);
    const mb = (p: V3) => { if (stuck) p.y *= 1 + pull * .3; const x = p.x * Math.cos(tilt) - p.y * Math.sin(tilt); p.y = p.x * Math.sin(tilt) + p.y * Math.cos(tilt); p.x = x; }, mh = (p: V3) => { const h = p.y; p.x = p.x * wd; p.z *= wd; p.y = H + h * st; p.x += Math.tan(sway) * h * (h / NECK); mb(p); }; this.box.set(a, mb); this.body_.set(a, mh, 0, 0); this.box.patch(this.label, -76, -31, 76, 19, a, 0, 0, 2, mb);
    const face = (x: number, v: number, out: number): [number, number, number] => { const p = this.body_.at(x, v, out); mh(p); return see(p.x, p.y, p.z, a); }; this.eyes.forEach((e, i) => { const [x, y, z] = face((i ? .4 : -.44), .24, 2); e.c.visible = z > 6; e.c.position.set(x, y); e.c.scale.set(lerp(1, .78, Math.abs(Math.sin(a + (i ? .4 : -.44)))), 1); e.update(dt, { look: this.gaze, lid: f === 'wind' ? .3 : f === 'strike' ? .16 : stuck ? .04 : .26, slope: f === 'wind' || f === 'strike' ? 1 : stuck ? -.8 : .35, mode: f === 'sleep' ? 'shut' : f === 'dizzy' ? 'swirl' : f === 'ouch' ? 'wince' : 'open' }); }); const [mx, my] = face(0, .44, 1); this.mouth.c.position.set(mx, my); this.mouth.c.scale.x = Math.cos(a) * .4 + .55; this.mouth.set(dt, up && this.down ? 34 : stuck ? 13 + 6 * Math.sin(t * 13) : f === 'ouch' ? 18 : f === 'wind' ? 3 : 1, { smile: f === 'wind' ? .7 : stuck || f === 'ouch' ? -.6 : -.1, w: stuck ? .7 : 1 });
    const T = this.turn * Math.PI / 180, [sx, sy] = see(0, H + 126 * st, 0, 0), sh = { x: 30, y: -sy, X: sx + sway * 60 }; if (up) this.arms.update(dt, a, T, sh, this.down ? { f: 6, o: 40, u: 104, r: 100 } : { f: 10, o: 74, u: 60, r: 60 }, this.down ? { f: 6, o: 40, u: 104, r: 100 } : { f: -10, o: 74, u: 60, r: 60 }, 26); else if (stuck) this.arms.update(dt, a, T, sh, { f: 20, o: 34, u: -96 + 12 * Math.sin(t * 13), r: -80 }, { f: 6, o: 34, u: -96 + 12 * Math.sin(t * 13), r: -80 }, 20); else if (this.mode === 'wind') this.arms.update(dt, a, T, sh, { f: 70, o: 20, u: -40 + 26 * Math.sin(t * 26), r: 20 }, { f: 60, o: 20, u: -40 - 26 * Math.sin(t * 26), r: 20 }, 20); else this.arms.update(dt, a, T, sh, { f: 16 + 8 * Math.sin(t * 2.2), o: 62, u: -58 - clamp(-this.vy / 9, -30, 40) }, { f: 10, o: 62, u: -58 - clamp(-this.vy / 9, -30, 40) }, 12); this.sides(this.arms.L.c, this.arms.R.c, this.front, this.back);
  }
}
