import { Container, Sprite } from 'pixi.js';
import { piece, swap } from '../characters/skills/art';
import { Spring, clamp, damp, lerp, smooth } from '../engine/math';
import type { Arena } from './arena';
import { Foe, State } from './foe';

/**
 * MISIRIZZI: il manichino della sala formazione. Non è un nemico del gioco, è un bersaglio che reagisce: si inclina,
 * cade, torna in piedi, e ogni tanto tira una pallina di carta così si provano anche le difese.
 * La faccia sul post-it dice sempre in che stato è.
 */
const FACE: [State, string][] = [['flat', 'ko'], ['grab', 'hit'], ['hang', 'hit'], ['split', 'lure'], ['sleep', 'sleep'], ['dance', 'dance'], ['mute', 'mute'], ['drunk', 'drunk'], ['lure', 'lure'], ['stun', 'dizzy']];

export class Dummy extends Foe {
  private rock = new Container(); private topC = new Container(); private low: Sprite; private top: Sprite; private headC = new Container(); private head: Sprite; private face: Sprite; private cut: Sprite; private cutTop: Sprite; private flag: Sprite;
  private shown = 'calm'; private atk: number; private wind = 0; private low0 = 0; private hop = 0; private sep = new Spring(0, 130, 11);
  /** fin dove si lascia spingere: oltre, è come se fosse legato al suo posto */ tie = Infinity;
  constructor(A: Arena, home: number, readonly kind: 'still' | 'fight', label = 1, max = 100) {
    super(A, home, max); this.atk = 1.6 + (this.n % 3) * .9;
    this.low = piece('foe', 'low'); const plate = piece('foe', 'plate-' + label); plate.position.set(0, -15.5); this.top = piece('foe', 'top'); this.head = piece('foe', 'head'); this.face = piece('foe', 'face-calm', .92); this.face.position.set(4, -28); this.headC.position.set(0, -134); this.headC.addChild(this.head, this.face);
    this.cut = piece('foe', 'cut'); this.cut.position.set(0, -76); this.cut.visible = false; this.cutTop = piece('foe', 'cut'); this.cutTop.position.set(0, -76); this.cutTop.visible = false; this.cutTop.scale.y *= -1; this.flag = piece('foe', 'flag', .9); this.flag.position.set(48, -60); this.flag.visible = false;
    this.topC.addChild(this.cutTop, this.top, this.headC); this.rock.addChild(this.low, plate, this.cut, this.topC, this.flag, this.gear); this.body.addChild(this.rock);
  }
  override get cx() { return this.x + Math.sin(this.tilt.x * Math.PI / 180) * 90; }
  protected override interrupt() { this.wind = 0; }
  protected fall(dir: number) { this.hp = 0; this.ko = 1.5; this.lean = dir; this.st.clear(); this.held = false; this.wind = 0; this.A.kos++; this.A.sfx('squeak', .7, .7); }
  /** torna come nuovo */
  revive() { for (const c of this.gear.removeChildren()) c.destroy({ children: true }); this.hp = this.lag = this.max; this.ko = 0; this.st.clear(); this.held = this.gone = false; this.barT = 0; this.spin = this.spinV = 0; this.scale = 1; }
  /** al suo posto, dritto e come nuovo */
  override reset() { this.revive(); this.x = this.home; this.y = this.A.G; this.vx = this.vy = this.wind = this.tilt.x = this.tilt.v = 0; this.grounded = true; }

  step(dt: number) {
    this.clocks(dt); if (this.ko > 0) { this.ko -= dt; if (this.ko <= 0) { this.revive(); this.tilt.kick(-this.lean * 260); this.squash.kick(3); this.A.sfx('squeak', .8, 1.3); } }
    if (this.gone) return; { const d = this.x - this.home; if (Math.abs(d) > this.tie && d * this.vx > 0) this.vx *= Math.exp(-26 * dt); } this.fly(dt); let to = this.sway(dt); if (this.ko > 0) to = this.lean * 74 * (this.ko > .25 ? 1 : 0); this.fight(dt); if (this.wind > 0) to += -this.aim * 30 * smooth((.62 - this.wind) / .3); this.tilt.step(to, dt);
  }
  /** torna piano al suo posto, dondolando a saltelli */
  protected override free(dt: number) { if (this.grounded && !this.busy && this.hurtT <= 0 && this.wind <= 0 && !this.has('lure')) { const d = this.home - this.x; if (Math.abs(d) > 26) { this.hop += dt; if (this.hop > (this.tie < 1e3 ? .3 : .62)) { this.hop = 0; this.vy = -250; this.grounded = false; this.vx = clamp(d * 1.6, -210, 210); this.tilt.kick(Math.sign(d) * 70); } } } }
  /** il suo unico attacco: si tira indietro, scatta e lancia una pallina di carta */
  private fight(dt: number) {
    if (this.kind !== 'fight' || !this.A.foesFight || this.busy || !this.grounded) { if (this.busy) this.wind = 0; this.atk = Math.max(this.atk, .8); return; }
    if (this.wind > 0) { this.wind -= dt; if (this.wind <= 0) { this.atk = 2.6 + (this.n % 3) * .5; this.tilt.kick(this.aim * 330); this.A.lob(this); } return; }
    this.atk -= dt; const p = this.A.target(this); if (this.atk <= 0 && Math.abs(p.x - this.x) < 1100) { this.wind = .62; this.aim = Math.sign(p.x - this.x) || 1; this.A.sfx('squeak', .25, 1.6); }
  }

  draw(dt: number, frozen: boolean) {
    const v = this.view, A = this.A; v.visible = !this.gone; if (this.gone) return; v.position.set(this.x, this.y);
    const sq = clamp(this.squash.step(0, dt), -.35, .35), flat = this.has('flat') ? 1 : 0; this.low0 = damp(this.low0, flat, flat ? 60 : 9, dt); const f = this.low0, bounce = flat ? 0 : Math.sin(f * 9) * .12 * f;
    this.body.scale.set((1 - sq * .7) * lerp(1, 1.55, f) * this.scale, (1 + sq) * lerp(1, .2, f) * (1 + bounce) * this.scale);
    // dondola sul fondo tondo: il punto d'appoggio rotola con lui
    const a = clamp(this.tilt.x, -88, 88), r = a * Math.PI / 180; if (this.has('hang')) { this.rock.pivot.set(0, -200); this.rock.position.set(0, -200); this.rock.rotation = r; } else { const h = r + this.spin * Math.PI / 180, c = Math.cos(h), e = Math.abs(Math.sin(h)), up = this.A.G - this.y; this.rock.pivot.set(0, -58); this.rock.position.set(r * 46, -58 - Math.max(0, Math.max(52 * (c + e), c < 0 ? 138 * -c + 30 * e : 0) - 58 - (Math.abs(this.spin % 360) > 1 ? up : 0))); this.rock.rotation = h; }
    if (frozen && this.flash > .2) this.body.position.set((Math.random() - .5) * 9, (Math.random() - .5) * 4); else this.body.position.set(0, 0);
    this.headC.rotation = clamp(this.neck.step(0, dt), -40, 40) * Math.PI / 180 - r * .25;
    // tagliato in due: la metà di sopra galleggia per conto suo
    const sp = this.has('split'), s = clamp(this.sep.step(sp ? 1 : 0, dt), -.1, 1.3); this.cut.visible = this.cutTop.visible = s > .03; this.topC.position.set(s * 40 * Math.sin(this.t * 1.7 + 1), -s * (34 + 8 * Math.sin(this.t * 2.6))); this.topC.rotation = s * .16 * Math.sin(this.t * 2.1);
    let want = this.ko > 0 ? 'ko' : 'calm'; if (this.ko <= 0) { const q = FACE.find(([k]) => this.st.has(k)); if (this.hurtT > .06) want = 'hit'; else if (q) want = q[1]; else if (this.wind > 0) want = 'angry'; } if (want !== this.shown) { this.shown = want; swap(this.face, 'foe', 'face-' + want, .92); }
    this.face.x = damp(this.face.x, 4 + clamp((A.target(this).x - this.x) / 120, -1, 1) * 7, 8, dt); this.flag.visible = this.ko > 0 && this.ko < 1.2; if (this.flag.visible) this.flag.rotation = -this.lean * 1.1 + Math.sin(this.t * 9) * .16;
    const tint = this.lit ? 0xffd9a0 : this.has('burn') ? 0xffb27a : 0xffffff; for (const o of [this.low, this.top, this.head]) o.tint = tint;
    this.cast(); const g = this.marks, y = -214 * this.scale; g.clear(); if (this.wind > 0) this.warn(g, y, 1 - this.wind / .62); else this.signs(g, y);
  }
}
