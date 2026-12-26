import { Container, Sprite, Text } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { UI, txt } from '../ui/ui';
import { Strip, part } from './art';
import { Beast, clamp, damp, lerp, noise1, smooth } from './beast';
import { Mouth, TILT, pair } from './parts';

/**
 * NOVANTANOVE PER CENTO: una barra di avanzamento che striscia come un bruco. Si carica da sola, in fretta all'inizio e
 * pianissimo alla fine. A 99 si ferma, trema, e se nessuno la rimanda indietro a sberle arriva a 100 ed esplode di gioia.
 */
const LEN = 580, FEET = [64, 176, 290, 404, 516];
export class Progress extends Beast {
  protected override K = .31; private tube = new Strip('pg-bar', 22); private fill = new Strip('pg-fill', 22); private head = new Container(); private skull = part('pg-head'); private hat = part('pg-hat', 6, -62); private eyes = pair(27, 31, 'amber', 0xb3a79a); private mouth = new Mouth(84, { up: 5, low: 4, fang: 18, lip: 6 }); private feet: Sprite[] = []; private label: Text; private tagC = new Container(); private tagBg = part('pg-c0'); private shown = -1; private stuckT = 0;
  p = 20 + (this.n % 4) * 12; private ph = Math.random(); private g = 0; private boom = 0;
  constructor(A: Arena, home: number) {
    super(A, home, 58, { w: 82, h: 62 }); this.pivot = 30; this.rest = 1.1; this.byes = ['0 di 0.', 'Operazione annullata.', 'Riprova più tardi.']; this.label = txt('0%', { size: 30, font: UI, bold: true, color: 0xf3eadc, anchor: [.5, .5], shadow: .9 }); this.tagBg.visible = false; for (let i = 0; i < 5; i++) { const s = part('k-shoe', 0, 0, .74); this.feet.push(s); this.c.addChild(s); }
    this.c.addChild(this.tube.mesh, this.fill.mesh, this.head); this.head.addChild(this.hat, this.skull, this.eyes[0].c, this.eyes[1].c, this.mouth.c); this.tagC.addChild(this.label); this.view.addChild(this.tagC);
    this.moves = {
      morso: { far: 150, wind: .5, T: .3, rest: .5, after: 1.5, can: () => this.p < 99, on: () => { this.quiet = false; A.sfx('growl', .3, 1.6, this.x); }, go: () => { this.bit = false; this.vx = this.dir * 330; A.sfx('snap', .5, .9, this.x); }, run: () => { if (!this.bit && A.bite(this.x + this.dir * 40, this.x + this.dir * 128, this.y - 76, this.y, 7, this.x)) this.bit = true; } },
      festa: { far: 9999, wind: 2.5, T: .5, rest: 1.7, after: .8, odds: 9, can: () => this.p >= 99, on: () => { this.stuckT = 0; this.quiet = true; }, load: dt => { this.stuckT -= dt; if (this.stuckT < 0) { this.stuckT = .5; A.sfx('tick', .7, 1.5, this.x); this.squash.kick(1.1); } }, go: () => { this.quiet = false; this.party(); } },
    };
  }
  private bit = false;
  override frail(b: Blow) { return super.frail(b) * (this.mode === 'rest' && this.atk === 'festa' ? 1.5 : 1); }
  override struck(n: number, dir: number, b: Blow) { const was = this.p; this.p = Math.max(0, this.p - 6 - n * .8); super.struck(n, dir, b); if (was >= 99 && this.ko <= 0 && !b.quiet) { this.A.word('−' + Math.round(was - this.p) + '%', this.x, this.y - 130, { size: 40, color: 0xe0683c, ui: true, T: .8 }); this.A.sfx('rewind', .5, 1.2, this.x); } }
  /** cento: coriandoli, tromba, e chi è vicino si prende tutto */
  private party() {
    const A = this.A, x = this.x, y = this.y - 40; this.p = 0; this.boom = 1; A.sfx('boom', .8, 1.2, x); A.sfx('crowd', .5, 1.2, x); A.sfx('ding', .7, 1, x); A.shake(.5); A.flashScreen(0xffd9a0, .22); A.fx.ring(x, y, 230, 0xf1c860); A.fx.ring(x, y, 150, 0xe0683c); this.burst(x, y, 46, ['pg-c0', 'pg-c1', 'pg-c2', 'pg-c3'], [], .5, 1.7); A.word('100%', x, y - 90, { size: 76, color: 0xf1c860, T: 1.2 }); const m = A.me; if (Math.abs(m.x - x) < 205 && m.y > this.y - 210) A.hurt(20, x, undefined, { kx: 520, ky: 420 });
  }
  protected override extra(dt: number) { if (this.mode === 'idle' || this.mode === 'rest') { this.p = Math.min(99, this.p + dt * this.pace * (this.p < 78 ? 13 : this.p < 92 ? 7 : 3.4)); if (this.p >= 99 && this.mode === 'idle') this.wait = Math.min(this.wait, .05); } return false; }
  /** avanza come un bruco: raccoglie la coda, poi allunga la testa */
  protected roam(dt: number, d: number, a: number) { const f = this.p >= 99 ? 0 : a > 70 ? 1.05 : .4; this.ph += f * dt * this.pace; const push = .2 * LEN * this.K * Math.PI * f * Math.abs(Math.sin(2 * Math.PI * this.ph)); this.vx = damp(this.vx, Math.sign(d) * push * this.pace, 20, dt); }
  protected override bow() { super.bow(); this.p = 0; }

  protected pose(dt: number) {
    const f = this.feel, t = this.t, sd = this.yaw, cz = Math.sqrt(Math.max(0, 1 - sd * sd)), jam = this.mode === 'wind' && this.atk === 'festa', bite = this.mode === 'strike' && this.atk === 'morso', party = this.mode === 'strike' && this.atk === 'festa'; if (this.mode === 'out' && this.depth) this.ph += dt * 1.5;
    this.g = damp(this.g, this.mode === 'idle' || this.depth ? .5 - .5 * Math.cos(2 * Math.PI * this.ph) : this.mode === 'wind' ? (jam ? .3 + .16 * Math.sin(t * 6) : .95) : bite ? -.08 : party ? 0 : .2, bite ? 34 : 14, dt); const g = this.g, C = LEN * (1 - .4 * g), H = g > .01 ? 2 * C / Math.PI * Math.sqrt(LEN / C - 1) * 1.05 : 0, jig = jam ? this.wq * 5 : 0, wob = f === 'dizzy' || f === 'dance' ? 26 : 0, fly = this.y < this.A.G - 8 ? 30 : 0;
    const at = (u: number) => { const s = clamp(u / LEN), F = (s - .5) * C, h = 82 + H * Math.pow(Math.sin(Math.PI * s), 1.6) + noise1(t * 26 + s * 9, this.n) * jig + wob * Math.sin(t * 7 + s * 6) - fly * Math.sin(Math.PI * s); return [F * sd, -h + F * cz * TILT * 1.1] as const; };
    // la striscia va da sinistra a destra: verso sinistra la testa sta all'inizio, così le tacche restano in alto
    const flip = sd < 0, path = (u: number) => at(flip ? LEN - u : u), dir = (u: number) => { const p = path(clamp(u, 4, LEN - 4) - 4), q = path(clamp(u, 4, LEN - 4) + 4); return Math.atan2(q[1] - p[1], Math.max(.01, q[0] - p[0])); }; this.tube.bend((u, o) => { const [x, y] = path(clamp(u, 0, LEN)), e = u < 0 ? u : u > LEN ? u - LEN : 0; o.a = dir(u); o.x = x + Math.cos(o.a) * e; o.y = y + Math.sin(o.a) * e; });
    const P = this.q('p', this.p, 9) / 100 * 552 + 14; this.fill.bend((u, o) => { u = flip ? Math.max(u, LEN - P) : Math.min(u, P); const [x, y] = path(clamp(u, 0, LEN)); o.a = dir(u); o.x = x; o.y = y; }); this.fill.mesh.visible = this.p > 1; this.fill.mesh.tint = jam && Math.floor(t * 8) % 2 ? 0xffb08a : 0xffffff;
    const far = this.has('hang') || fly; this.feet.forEach((s, i) => { const u = FEET[i], [x, y] = at(u), a = dir(flip ? LEN - u : u), k = .74 * (Math.abs(sd) < .3 ? .7 : 1); s.position.set(x, y + 65); s.rotation = a * .8 + (far ? .5 * Math.sin(t * 9 + i) : 0); s.scale.set(Math.abs(s.scale.y) * (sd < 0 ? -1 : 1) * k / .74, Math.abs(s.scale.y)); });
    // la testa sta davanti, e guarda
    const [hx, hy] = at(LEN), nod = this.s('nod', this.mode === 'wind' && !jam ? -14 : bite ? 16 : jam ? 6 * Math.sin(t * 24) : 0, 240, 13); this.head.position.set(hx + sd * 34 + (bite ? sd * 40 * smooth(this.sq * 4) * (1 - this.sq) : 0), hy - 20); this.head.rotation = nod * (sd < 0 ? -1 : 1) * .0175 + (f === 'bye' ? .12 * sd : 0); const X = sd * 30, G = this.gaze, happy = jam || party; this.eyes.forEach((e, i) => { const s = i ? 1 : -1; e.c.position.set(X + s * 32 * lerp(1, .84, Math.abs(sd)), -14 + (i ? -4 : 0)); e.c.scale.x = s * sd > 0 ? .86 : 1; e.update(dt, { look: G, lid: f === 'wind' && !happy ? .34 : happy ? .02 : f === 'bye' ? .6 : .3, slope: happy ? -.3 : f === 'wind' || f === 'strike' ? .8 : -.15, pupil: happy ? .5 : 1, mode: f === 'sleep' ? 'shut' : f === 'dizzy' ? 'swirl' : f === 'ouch' ? 'wince' : 'open' }); });
    this.mouth.c.position.set(X, 34); this.mouth.set(dt, jam ? 12 + 8 * Math.sin(t * 20) : party ? 44 : bite ? 48 : this.mode === 'wind' ? 22 : f === 'ouch' ? 22 : 3, { smile: happy ? .9 : f === 'bye' || f === 'rest' ? -.6 : .25, w: bite ? 1.15 : 1 }); this.hat.rotation = this.s('hat', -this.vx / 900 + (jam ? .1 * Math.sin(t * 30) : 0), 120, 6); this.hat.x = 6 + sd * 6; this.boom = Math.max(0, this.boom - dt * 2);
    const n = Math.floor(this.p); if (n !== this.shown) { this.shown = n; this.label.text = n + '%'; } const J = jam ? 1.25 + .12 * Math.sin(t * 16) : 1; this.tagC.visible = !this.depth && this.ko <= 0 && !(this.mode === 'wind' && !jam); this.tagC.scale.set(J * this.scale); this.tagC.position.set(this.x * 0 + sd * 8, -(H * this.K * .9 + 66) * this.scale - 14); this.label.tint = jam ? 0xffb08a : 0xffffff;
  }
}
