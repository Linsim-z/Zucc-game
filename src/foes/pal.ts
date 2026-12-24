import { damp, ease, noise1, track } from '../engine/math';
import { Fx, shapes } from '../fx/fx';
import { Folk, REST } from './folk';

/**
 * UN COLLEGA CHE SI È SVEGLIATO: non è un bersaglio. Sta in piedi con la sua tazza, beve un sorso ogni tanto, si gira verso
 * chi arriva e ha qualcosa da dire. Le battute stanno nel file dei testi del piano.
 */
export class Pal {
  readonly f: Folk; private t = Math.random() * 9; private sip = 2.5 + Math.random() * 4; private side: number; private steam = 0; /** sta parlando: gesticola con la mano libera */ talking = false;
  constructor(look: string, mug: string, readonly x: number, readonly y: number, readonly seed: number) { this.side = seed % 2 ? 1 : -1; this.f = new Folk({ id: look, face: 'awake', near: 'hand-open', far: 'hand-fist' }); this.f.c.position.set(x, y); this.f.yaw = this.side; this.f.grip(mug); this.f.set(REST); this.f.snap(); }
  update(dt: number, x: number, fx?: Fx) {
    this.t += dt; this.sip -= dt; const t = this.t, f = this.f, d = x - this.x, near = Math.abs(d) < 420, to = near ? Math.sign(d) || 1 : this.side * (noise1(t * .13, this.seed) > -.45 ? 1 : -1); f.yaw = damp(f.yaw, to, near ? 8 : 3, dt); if (this.sip < -2.1) this.sip = 5 + Math.random() * 6; if (this.talking && this.sip < .4) this.sip = 1.5;
    const q = this.sip < 0 ? track([[0, 0], [.45, 1, ease.outBack], [1.5, 1], [2.1, 0]], -this.sip) : 0, br = Math.sin(t * 1.6 + this.seed), w = Math.sin(t * .5 + this.seed), g = this.talking ? 1 : 0; f.mood = q > .6 ? 'doze' : 'awake';
    f.set({ ...REST, hx: w * 7, lean: 2 + w * 1.4 - 4 * q, curl: 6 + br, head: 3 + br * 1.6 - 13 * q + 5 * g * Math.sin(t * 5.3), hy: br * 1.5, nx: -78 - 26 * g * Math.abs(Math.sin(t * 2.1)), ny: 208 - g * (70 + 34 * Math.sin(t * 4.2)), fx: 82 - 34 * q, fy: 112 - 118 * q + br * 2, fr: -78 - 20 * q, ax: w * 3 }); f.update(dt, 11);
    this.steam -= dt; if (fx && this.steam < 0 && q < .2) { this.steam = .42; const p = f.tip, k = f.c.scale; fx.emit({ tex: shapes().puff[Math.floor(Math.random() * 3)], x: this.x + (p.x + 26) * k.x, y: this.y + (p.y - 56) * k.y, vx: Math.random() * 8 - 4, vy: -26, drag: .4, life: 1.2, r: Math.random() * 6, vr: .5, s0: .04, s1: .15, a0: .32, a1: 0, hold: .1, tint: 0xe6d6c4, back: true }); }
  }
}
