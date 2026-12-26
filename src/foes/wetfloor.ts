import { Container, Graphics } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { Strip, part } from './art';
import { Beast, clamp, damp, ease, hump, lerp, smooth } from './beast';
import { Limb, P, Plane, V3 } from './parts';

/**
 * L'UOMO DEL CARTELLO: è sceso dal suo triangolo giallo. Il cartello lo usa come tavola da surf, e dove passa resta bagnato:
 * chi ci cammina scivola. Lui compreso. Se lo si colpisce mentre ha i piedi sul bagnato, fa quello che c'è disegnato.
 */
const HIP = 196, TORSO = 176;
interface Man { hip: P; lean: number; head: number; hn: P; hf: P; fn: P; ff: P }
const STAND: Man = { hip: [0, -HIP], lean: 0, head: 0, hn: [26, -196], hf: [-26, -200], fn: [22, -8], ff: [-22, -8] };
/** la figura del cartello: gambe all'aria, una mano indietro */
const FALLEN: Man = { hip: [10, -58], lean: -1.05, head: .25, hn: [-150, -16], hf: [-60, -176], fn: [176, -150], ff: [186, -66] };
export class WetFloor extends Beast {
  protected override K = .4; private head = part('wf-head'); private spine = new Strip('wf-torso', 7, true); private arms = [new Limb('wf-arm', null, 168), new Limb('wf-arm', null, 168)]; private legs = [new Limb('wf-leg', null, 200), new Limb('wf-leg', null, 200)]; private sign = new Plane('wf-sign', 1, 4); private signB = new Plane('wf-signb', 1, 4);
  private m0: Man = JSON.parse(JSON.stringify(STAND)); private ph = 0; private lay = 0; private wet: Wet | null = null; private bit = false; private streaks = new Graphics(); private sx = 0; private swing = 0;
  constructor(A: Arena, home: number) {
    super(A, home, 64, { w: 44, h: 196, person: true }); this.turn = 60; this.pivot = 20; this.byes = ['Attenzione.', 'Torno nel triangolo.']; this.c.addChild(this.sign.mesh, this.signB.mesh, this.arms[1].c, this.legs[1].c, this.spine.mesh, this.head, this.legs[0].c, this.arms[0].c, this.streaks);
    this.moves = {
      surf: { near: 190, far: 1000, wind: .75, T: 1.25, rest: .5, after: 1.4, on: () => A.sfx('whoosh', .4, .8, this.x), go: () => { this.bit = false; this.wet = A.live.length ? new Wet(A, this.x) : null; A.sfx('zip', .6, .7, this.x); }, run: (dt, q) => { this.vx = this.dir * 640 * (1 - .5 * q * q); this.wet?.grow(this.x); if (!this.bit && A.bite(this.x - 74, this.x + 74, A.G - 84, A.G, 12, this.x - this.dir * 80, { kx: 340, ky: 360 })) { this.bit = true; A.sfx('thud', .7, .9, this.x); } const [l, r] = A.bounds; if (Math.random() < dt * 40) A.fx.dust(this.x - this.dir * 60, A.G, -this.dir, 1, .5, 0x8fa8b4); return !(this.dir > 0 ? this.x > r - 90 : this.x < l + 90); }, end: () => { this.wet = null; this.vx *= .4; A.sfx('clap', .5, .8, this.x); } },
      cartello: { far: 200, wind: .55, T: .34, rest: .55, after: 1.1, odds: 1.7, on: () => A.sfx('creak', .5, 1, this.x), go: () => { this.bit = false; this.vx = this.dir * 240; A.sfx('whoosh', .7, .7, this.x); }, run: (_, q) => { if (q > .5 && !this.bit) { this.bit = true; const x = this.x + this.dir * 118; A.sfx('clap', 1, .6, x); A.shake(.22); A.fx.dust(x, A.G, this.dir, 6, 1); if (A.bite(x - 78, x + 78, A.G - 220, A.G, 13, this.x, { kx: 300, ky: 120 })) A.word('CIAC', x, A.G - 250, { size: 52, color: 0xf0c469, ui: true, T: .6 }); } } },
    };
  }
  override frail(b: Blow) { return super.frail(b) * (this.mode === 'cade' ? 1.6 : 1); }
  override struck(n: number, dir: number, b: Blow) { super.struck(n, dir, b); if (this.ko <= 0 && this.mode !== 'cade' && this.grounded && !b.quiet && Wet.at(this.A, this.x)) this.slip(dir); }
  private slip(dir: number) { const A = this.A; this.go('cade'); this.wet = null; this.vx = dir * 300; this.vy = -340; this.grounded = false; A.sfx('zip', .8, 1.3, this.x); A.sfx('squeak', .6, .7, this.x); }
  protected override extra(dt: number) { if (this.mode !== 'cade') return false; if (this.grounded) this.vx *= Math.exp(-1.7 * dt); if (this.mt > .4 && this.mt - dt <= .4) { this.A.sfx('thud', .8, .7, this.x); this.A.fx.dust(this.x, this.A.G, 0, 6, 1); this.say('Come da cartello.', 1.5); } if (this.mt > 2.1) { this.go('idle'); this.wait = .6; } return true; }
  protected roam(dt: number, d: number) { this.stalk(dt, d, 112, 150, 0); }
  protected override gone_(d: number) { super.gone_(d); this.wet = null; }
  /** se ne va come è arrivato: rientra nel cartello */
  protected override leave(dt: number) { super.leave(dt); }

  protected pose(dt: number) {
    const A = this.A, f = this.feel, a = this.a, t = this.t, v = this.vx / this.K, w = this.wq, s = this.sq, dir = Math.sin(a) >= 0 ? 1 : -1, sd = Math.abs(Math.sin(a)), surf = this.atk === 'surf', on = surf && this.mode === 'strike', slam = this.atk === 'cartello', fallen = this.mode === 'cade' || f === 'dizzy' && this.grounded, run = clamp(Math.abs(v) / 260); this.ph += Math.abs(v) / 420 * dt;
    // posa: un omino da pittogramma, tutto braccia e gambe
    let M: Man = { ...STAND }; const sw = Math.sin(this.ph * 6.283), S = 92 * run; if (fallen) M = FALLEN; else if (on || surf && this.mode === 'wind' && w > .5) { const b = Math.sin(t * 7) * 6; M = { hip: [-10, -150 + b], lean: .3, head: -.2, hn: [128, -250 + b * 2], hf: [-138, -262 - b * 2], fn: [72, -26], ff: [-66, -26] }; } else if (surf && this.mode === 'wind') M = { hip: [-14, -178], lean: -.22, head: .1, hn: [70, -330], hf: [30, -330], fn: [34, -8], ff: [-30, -8] };
    else if (slam && this.mode === 'wind') { const q = ease.outBack(w); M = { hip: [-16, -176], lean: -.34 * q, head: .2, hn: [lerp(40, -40, q), lerp(-300, -470, q)], hf: [lerp(10, -70, q), lerp(-300, -450, q)], fn: [46, -8], ff: [-44, -8] }; } else if (slam && this.mode === 'strike') { const q = ease.out3(clamp(s * 2.1)); M = { hip: [24, -160], lean: .55 * q, head: -.1, hn: [lerp(-40, 170, q), lerp(-470, -110, q)], hf: [lerp(-70, 140, q), lerp(-450, -130, q)], fn: [78, -8], ff: [-52, -8] }; }
    else if (f === 'ouch') M = { hip: [-14, -186], lean: -.3, head: -.4, hn: [60, -260], hf: [-70, -300], fn: [28, -8], ff: [-22, -8] }; else if (f === 'sleep') M = { ...STAND, lean: .12, head: .5 }; else { const l = (p: number): P => { let q = (this.ph + p) % 1; return q < .55 ? [lerp(S, -S, q / .55) + 6, -8] : [lerp(-S, S, smooth((q - .55) / .45)) + 6, -8 - 44 * run * Math.sin((q - .55) / .45 * Math.PI)]; }, n = l(0), g = l(.5); M = { hip: [0, -HIP + 7 * Math.abs(sw) * run + 3 * Math.sin(t * 2)], lean: .12 * run, head: .05 * Math.sin(t * 1.5), hn: [lerp(26, -78 * sw, run), -196 - 30 * run], hf: [34 + 6 * Math.sin(t * 2), -214], fn: [n[0] + 24 * (1 - run), n[1]], ff: [g[0] - 30 * (1 - run), g[1]] }; }
    const m = this.m0, r = this.mode === 'strike' ? 34 : fallen ? 13 : 17, go = (p: P, q: P) => { p[0] = damp(p[0], q[0], r, dt); p[1] = damp(p[1], q[1], r, dt); }; go(m.hip, M.hip); go(m.hn, M.hn); go(m.hf, M.hf); go(m.fn, M.fn); go(m.ff, M.ff); m.lean = damp(m.lean, M.lean, r, dt); m.head = damp(m.head, M.head, r, dt);
    // chi si gira passa di fronte: la distanza in avanti si accorcia, quella di lato si apre
    const X = (x: number, z: number) => x * dir * sd + z * Math.cos(a), hop = this.y < A.G - 6 && !fallen ? 1 : 0, hx = X(m.hip[0], 0), hy = m.hip[1], la = m.lean * dir * sd, ax = hx + Math.sin(la) * TORSO, ay = hy - Math.cos(la) * TORSO; this.spine.bend((u, o) => { const q = clamp(-u / TORSO), b = la * (.55 + .45 * q); o.x = hx + Math.sin(b) * -u; o.y = hy - Math.cos(b) * -u; o.a = b; }); this.head.position.set(ax + Math.sin(la) * 22, ay - 6 - 14 * Math.cos(la)); this.head.rotation = la + m.head * dir;
    const limb = (l: Limb, x0: number, y0: number, p: P, z: number, bx: number, by: number) => l.set(x0, y0, X(p[0], z), p[1] - hop * 14, bx, by); limb(this.legs[0], hx + X(0, 17), hy, m.fn, 24, dir, -.3); limb(this.legs[1], hx - X(0, 17), hy, m.ff, -24, dir, -.3); limb(this.arms[0], ax + X(-4, 34), ay + 22, m.hn, 36, -dir * .8, .5); limb(this.arms[1], ax - X(4, 34), ay + 22, m.hf, -36, -dir * .8, .5);
    // il cartello: in spalla, sotto i piedi, o in faccia a qualcuno
    this.lay = damp(this.lay, fallen || on || surf && this.mode === 'wind' && w > .42 ? 1 : 0, 15, dt); this.swing = damp(this.swing, slam && this.mode === 'strike' ? 1.75 * ease.out3(clamp(s * 2.1)) : slam && this.mode === 'wind' ? -.5 * w : slam && this.mode === 'rest' ? 1.6 * (1 - clamp(this.mt * 3)) : 0, 40, dt); this.sx = damp(this.sx, fallen ? -190 * dir : 0, 6, dt); const L = this.lay, hold = slam && this.mode !== 'idle' ? 1 : 0, lift = (1 - L) * (run * 10 + 14), bz = -30, sz = this.q('sz', hold ? 60 : bz, 18), put = (u: number, q: number, p: V3) => { const x = (u - .5) * 250, h = (1 - q) * 404; p.x = x; p.y = lerp(h + lift + (hold ? 120 * hump(clamp(s + (this.mode === 'wind' ? w * .3 : 0)), .3, .6) : 0), 13, smooth(L)); p.z = lerp(sz - h * .05, (h - 202) * .98, smooth(L)); if (this.swing) { const c = Math.cos(this.swing), k = Math.sin(this.swing), y = p.y - 60, z = p.z - sz; p.y = 60 + y * c - z * k; p.z = sz + z * c + y * k; } }; const back = Math.cos(a) < 0;
    this.sign.set(a, put, this.sx, 0); this.signB.set(a, (u, q, p) => put(1 - u, q, p), this.sx, 0); const flip = L < .5 && !back; this.sign.mesh.visible = flip || L >= .5; this.signB.mesh.visible = !this.sign.mesh.visible; const top = hold && this.mode !== 'wind'; if ((this.c.children[0] === this.sign.mesh) === top) { if (top) this.c.addChild(this.sign.mesh); else this.c.addChildAt(this.sign.mesh, 0); }
    // trattini di chi sta cadendo, come sul disegno
    const g = this.streaks; g.clear(); if (this.mode === 'cade' && this.mt < .9) for (let i = 0; i < 3; i++) { const q = clamp(1 - this.mt / .9), x = hx + dir * (70 - i * 54); g.moveTo(x, hy - 150 - i * 26).lineTo(x + dir * 30 * q, hy - 150 - i * 26 - 58 * q).stroke({ color: 0xe6d9c6, width: 9 * q, cap: 'round' }); }
  }
}

/** BAGNATO: chi ci mette i piedi scivola. Si asciuga in pochi secondi */
export class Wet {
  static on = new WeakMap<Arena, Wet[]>(); static at(A: Arena, x: number) { return (Wet.on.get(A) ?? []).find(w => x > w.x0 - 8 && x < w.x1 + 8 && w.k > .3); }
  x0: number; x1: number; k = 0; private last = 0;
  constructor(private A: Arena, x: number, w = 30, T = 6) {
    this.x0 = x - w; this.x1 = x + w; const L = Wet.on.get(A) ?? []; Wet.on.set(A, L); L.push(this); const g = new Graphics(), n = Math.random() * 9;
    A.add(g, 'back', (dt, t) => {
      this.k = clamp(t * 4) * clamp((T - t) * .8); if (t > T) { L.splice(L.indexOf(this), 1); return false; } const W = this.x1 - this.x0, c = (this.x0 + this.x1) / 2, y = A.G + 7; g.clear(); const pts: number[] = []; for (let i = 0; i <= 26; i++) { const q = i / 26 * 6.283, r = 1 + .07 * Math.sin(q * 5 + n) + .05 * Math.sin(q * 9 + n * 2); pts.push(c + Math.cos(q) * W / 2 * r, y + Math.sin(q) * 11 * r * this.k); } g.poly(pts).fill({ color: 0x9fc0cc, alpha: .3 * this.k }).poly(pts).stroke({ color: 0xdfeef0, width: 2.4, alpha: .5 * this.k }); for (let i = 0; i < 4; i++) { const q = ((i * .27 + t * .06) % 1), x = lerp(this.x0 + 14, this.x1 - 50, q); g.poly([x, y - 2, x + 34, y - 4, x + 30, y - 1.4, x + 4, y + .6]).fill({ color: 0xf3fbff, alpha: .55 * this.k * Math.sin(q * Math.PI) }); }
      // ghiaccio: la velocità cambia piano
      const m = A.me; if (!m || dt <= 0) return true; const inn = m.grounded && !m.dashing && m.x > this.x0 && m.x < this.x1 && this.k > .3; if (inn && Wet.at(A, m.x) === this) { const lim = 620 * dt, v = this.last + clamp(m.vx - this.last, -lim, lim); m.vx = v; } this.last = m.vx; return true;
    });
  }
  grow(x: number) { this.x0 = Math.min(this.x0, x - 30); this.x1 = Math.max(this.x1, x + 30); }
}
