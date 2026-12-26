import { Container } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { Strip, part } from './art';
import { Beast, clamp, damp, ease } from './beast';
import { seize } from './hold';
import { Box, Legs, Plane, V3, hinge, pair, see } from './parts';

/**
 * LA SPILLATRICE: un coccodrillo da scrivania. La coda è il caricatore: cinque punti, e ogni colpo la accorcia. Da vicino
 * morde e ti spilla al pavimento. Finita la coda deve aprirsi tutta per ricaricare, e lì sotto non ha corazza.
 */
const L = 424, W = 84, BASE = 36, JAW = 68, LEG = 34, TAIL = 240;
export class Stapler extends Beast {
  protected override K = .42; private base = new Box(W, BASE, L, { left: 'sb-l', right: 'sb-r', top: 'sb-top', front: 'sb-front', back: 'sb-front' }, { rim: 0 }); private jaw = new Box(W, JAW, L, { left: 'sp-l', right: 'sp-r', bottom: 'sp-pal', top: 'sp-top', front: 'sp-front', back: 'sp-front' }, { rim: 0 });
  private lo = [new Plane('sp-teeth'), new Plane('sp-teeth')]; private up = [new Plane('sp-teeth'), new Plane('sp-teeth')]; private loF = new Plane('sp-teethF'); private upF = new Plane('sp-teethF'); private eyes = pair(21, 21, 'amber', 0x8a3a40); private tail = new Strip('sp-tail', 14); private legs = new Legs({ hip: 44, h: LEG, L: 54, four: 250, foot: .92, step: 30, lift: 18, split: true }); private far = new Container(); private near = new Container();
  private ammo = 5; private shot = 0; private bit = false; private clack = 0; private tailQ = 1; private ph = 0;
  constructor(A: Arena, home: number) {
    super(A, home, 78, { w: 84, h: 92, mass: 1.2 }); this.turn = 66; this.pivot = 16; this.crest = 64; this.byes = ['Punti finiti.', 'Torno nel cassetto.', 'Clac.']; this.c.addChild(this.legs.c, this.tail.mesh, this.far, this.base.c, this.near, this.legs.front); this.far.addChild(this.lo[0].mesh, this.up[0].mesh); this.near.addChild(this.lo[1].mesh, this.loF.mesh, this.jaw.c, this.up[1].mesh, this.upF.mesh, this.eyes[1].c, this.eyes[0].c);
    this.moves = {
      punti: { near: 210, far: 860, wind: .6, T: .92, rest: .6, after: 1.2, can: () => this.ammo > 0, on: () => { this.shot = 0; A.sfx('creak', .4, 1.3, this.x); }, run: (_, _q, t) => { if (this.shot < 3 && this.ammo > 0 && t > .06 + this.shot * .28) { this.shot++; this.fire(); } } },
      morso: { far: 250, wind: .55, T: .34, rest: .75, after: 1.1, odds: 1.5, on: () => A.sfx('creak', .6, .8, this.x), go: () => { this.bit = false; this.vx = this.dir * 760; A.sfx('whoosh', .5, .8, this.x); }, run: (_, q) => { this.vx *= .985; if (q > .5 && !this.bit) { this.bit = true; this.clack = 1; A.sfx('snap', 1, .6, this.x); A.shake(.2); const x = this.x + this.dir * 84; A.fx.sparks(x + this.dir * 20, A.G - 50, 6, 0xf3eadc, .8); if (A.bite(x - 62, x + 62, A.G - 96, A.G, 12, this.x)) { const X = A.me.x; seize(A, { T: 1.25, taps: 4, pose: 'stuck', to: () => [X, A.G] }); A.word('SPILLATO', X, A.G - 262, { size: 46, color: 0xc9584a, ui: true, T: .9 }); for (const d of [-20, 18]) this.pinAt(X + d, 1.4); } } } },
    };
  }
  override frail(b: Blow) { return super.frail(b) * (this.mode === 'vuota' ? 1.65 : .9); }
  private pinAt(x: number, T: number) { const s = part('sp-shot', 0, 0, .5); this.A.add(s, 'front', (_, t) => { s.position.set(x, this.A.G - 4 - 8 * (1 - ease.out3(clamp(t * 12)))); s.rotation = Math.PI * 0 + .08; s.alpha = clamp((T - t) * 5); return t < T; }); }
  private fire() {
    const A = this.A, p = this.prey; this.ammo--; this.clack = 1; this.jolt('rec', -9); const [x, y] = this.world(Math.sin(this.a) * 210, -(LEG + 96)), d = Math.hypot(p.x - x, p.y - 104 - y) || 1, v = 780, c = new Container(), s = part('sp-shot', 0, 0, .66); s.rotation = Math.PI / 2; c.addChild(s); A.sfx('snap', .8, 1.25, x); A.sfx('clink', .4, 1.5, x); A.fx.sparks(x, y, 5, 0xffe2ae, .7);
    A.shoot({ x, y, vx: (p.x - x) / d * v, vy: (p.y - 104 - y) / d * v + A.rnd(-26, 26), g: 120, r: 15, dmg: 6, life: 2, c, from: this, wild: this.has('drunk'), up: q => { c.rotation = Math.atan2(q.vy, q.vx); }, blow: { kind: 'cut', kx: 90 }, end: q => { if (!q.mine && Math.abs(A.me.x - q.x) < 64 && Math.abs(A.me.y - 104 - q.y) < 120) { A.weigh(this, .55); A.later(1.2, () => A.weigh(this)); } else if (q.y > A.G - 26) this.pinAt(q.x, 1.6); } });
  }
  protected override extra(dt: number) {
    if (this.mode === 'idle' && this.ammo <= 0) { this.go('vuota'); this.say('Punti finiti.', 1.3); this.A.sfx('creak', .8, .6, this.x); }
    if (this.mode === 'vuota') { this.walk(0, dt); if (this.mt > 2.1 && this.ammo < 5) { this.ammo = 5; this.A.sfx('drip', .5, .8, this.x); this.A.sfx('wheels', .5, 1.4, this.x); } if (this.mt > 2.7) { this.clack = 1; this.A.sfx('snap', 1, .6, this.x); this.A.shake(.15); this.go('idle'); this.wait = .5; } return true; } return false;
  }
  protected roam(dt: number, d: number) { this.stalk(dt, d, 96, 330, 130); }

  protected pose(dt: number) {
    const f = this.feel, a = this.a, t = this.t, v = this.vx / this.K, w = this.wq, s = this.sq, n = Math.sin(a) >= 0 ? 0 : 1, walk = clamp(Math.abs(v) / 200), bite = this.atk === 'morso', rel = this.mode === 'vuota', bye = f === 'bye'; this.clack = damp(this.clack, 0, 9, dt); this.tailQ = damp(this.tailQ, this.ammo / 5, this.ammo === 5 ? 7 : 22, dt); this.ph += dt * (3 + walk * 6);
    const want = rel ? (this.mt < 2.5 ? 1.75 + .05 * Math.sin(t * 7) : .1) : f === 'ouch' ? .5 : f === 'dizzy' ? .3 + .1 * Math.sin(t * 5) : f === 'sleep' ? .02 : this.mode === 'wind' ? (bite ? .95 * ease.outBack(w) : .2 + .12 * w) : this.mode === 'strike' ? (bite ? (s < .5 ? .95 : 0) : .34 * (1 - this.clack)) : bye ? .06 : .1 + .05 * Math.sin(t * 2.1) + .1 * walk * Math.abs(Math.sin(this.ph)), op = this.q('op', want, this.mode === 'strike' ? 60 : rel ? 12 : 18), pitch = this.q('pi', this.mode === 'wind' ? (bite ? .1 : .34) : this.mode === 'strike' && !bite ? .3 : bite && this.mode === 'strike' ? .03 : 0, 13) + this.s('rec', 0, 220, 12) * .004 + .02 * Math.sin(this.ph) * walk, cr = this.q('cr', this.mode === 'wind' ? 12 : 0, 12), Y = -(LEG - cr + 2.5 * Math.sin(this.ph * 2) * walk + 1.5 * Math.sin(t * 2));
    const pit = (p: V3) => hinge(p, 0, -120, pitch), mj = (p: V3) => { p.y += BASE + 4; hinge(p, BASE, -196, op); pit(p); }; this.base.set(a, pit, 0, Y); this.jaw.set(a, mj, 0, Y); const X = [W / 2 - 3, -W / 2 + 3];
    // denti: quelli lontani dietro, quelli vicini davanti. La fila di sotto guarda in su
    [0, 1].forEach(i => { const x = i ? X[1 - n] : X[n]; this.lo[i].set(a, (u, q, p) => { p.x = x; p.y = BASE + 30 * q - 3; p.z = 204 - 190 * u; pit(p); }, 0, Y); this.up[i].set(a, (u, q, p) => { p.x = x; p.y = 3 - 34 * q; p.z = 206 - 196 * u; mj(p); }, 0, Y); }); this.loF.set(a, (u, q, p) => { p.x = (u - .5) * 72; p.y = BASE + 28 * q - 3; p.z = 208; pit(p); }, 0, Y); this.upF.set(a, (u, q, p) => { p.x = (u - .5) * 72; p.y = 3 - 32 * q; p.z = 211; mj(p); }, 0, Y);
    this.eyes.forEach((e, i) => { const p: V3 = { x: i ? 25 : -25, y: JAW + 11, z: 46 }; mj(p); const [x, y] = see(p.x, p.y, p.z, a); e.c.position.set(x, Y + y); e.update(dt, { look: this.gaze, lid: f === 'wind' || f === 'strike' ? .3 : rel ? .05 : .36, slope: f === 'wind' || f === 'strike' ? 1 : rel || bye ? -.8 : .3, pupil: rel ? .7 : 1, mode: f === 'sleep' ? 'shut' : f === 'dizzy' ? 'swirl' : f === 'ouch' ? 'wince' : 'open' }); }); if ((this.near.children[this.near.children.length - 1] === this.eyes[0].c) !== (n === 0)) this.near.addChild(this.eyes[n].c);
    // coda: quello che non c'è più è già dentro
    const hid = TAIL * (1 - clamp(this.tailQ)), at = (u: number): [number, number] => { const e = Math.max(0, u - hid), k = e / TAIL, p: V3 = { x: 30 * Math.sin(this.ph * .9 - k * 3) * k, y: 20 + 46 * k * k + 14 * Math.sin(this.ph - k * 4) * k, z: -200 - (u - hid) * .96 }; pit(p); const [x, y] = see(p.x, p.y, p.z, a); return [x, Y + y]; }; this.tail.bend((u, o) => { const [x, y] = at(u), [x1, y1] = at(u + 4); o.x = x; o.y = y; o.a = Math.atan2(y1 - y, x1 - x); });
    this.legs.update(dt, v, a, { y: -cr, up: this.y < this.A.G - 6 ? 12 : 0, wide: 1.2 });
  }
}
