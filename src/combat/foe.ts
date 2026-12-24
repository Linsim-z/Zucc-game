import { Container, Graphics, Sprite } from 'pixi.js';
import { piece, swap } from '../characters/skills/art';
import { Spring, approach, clamp, damp, ease, lerp, noise1, smooth } from '../engine/math';
import { shapes } from '../fx/fx';
import type { Arena, Blow } from './arena';

/**
 * MISIRIZZI: il manichino della sala formazione. Non è un nemico del gioco, è un bersaglio che reagisce: si inclina,
 * cade, torna in piedi, e ogni tanto tira una pallina di carta così si provano anche le difese.
 * La faccia sul post-it dice sempre in che stato è.
 */
export type State = 'stun' | 'sleep' | 'dance' | 'mute' | 'drunk' | 'hang' | 'split' | 'flat' | 'lure' | 'link' | 'mark' | 'burn' | 'open' | 'grab';
/** chi è in uno di questi stati non può attaccare */
const BUSY: State[] = ['stun', 'sleep', 'dance', 'mute', 'hang', 'split', 'flat', 'grab'];
const FACE: [State, string][] = [['flat', 'ko'], ['grab', 'hit'], ['hang', 'hit'], ['split', 'lure'], ['sleep', 'sleep'], ['dance', 'dance'], ['mute', 'mute'], ['drunk', 'drunk'], ['lure', 'lure'], ['stun', 'dizzy']];

export const FOE_W = 50, FOE_H = 196;
let count = 0;

export class Foe {
  readonly view = new Container(); readonly body = new Container(); private rock = new Container(); private topC = new Container(); /** cinghie, cornici e altri oggetti addosso al manichino */ readonly gear = new Container(); private low: Sprite; private top: Sprite; private headC = new Container(); private head: Sprite; private face: Sprite; private cut: Sprite; private cutTop: Sprite; private marks = new Graphics(); private shadow = new Sprite(shapes().glow); private flag: Sprite;
  x: number; y: number; vx = 0; vy = 0; hp: number; grounded = true; readonly n = ++count;
  /** inclinazione in gradi, molla che lo rimette in piedi; giro completo quando vola */
  tilt = new Spring(0, 62, 4.6); spin = 0; spinV = 0; private squash = new Spring(0, 380, 13); private neck = new Spring(0, 160, 9);
  readonly st = new Map<State, number>(); readonly len = new Map<State, number>();
  /** governato da un'abilità: niente fisica finché è vero */
  held = false;
  /** scomparso per un attimo (botola) */
  gone = false; ko = 0; private hurtT = 0; private shown = 'calm'; private flash = 0; private atk: number; private wind = 0; aim = 0; private t = Math.random() * 9; private hangX = 0; private hangY = 0; private low0 = 0; scale = 1; private lean = 0; private hop = 0; private sep = new Spring(0, 130, 11); private hops = 0;
  /** ritardo della barra: si vede quanto è costato l'ultimo colpo */
  lag: number; barT = 0; /** quanti numeri ha già mostrato: si alternano ai due lati */ shownN = 0; readonly max: number;

  constructor(readonly A: Arena, readonly home: number, readonly kind: 'still' | 'fight', label = 1, max = 100) {
    this.x = home; this.y = A.G; this.max = this.hp = this.lag = max; this.atk = 1.6 + (this.n % 3) * .9;
    this.low = piece('foe', 'low'); const plate = piece('foe', 'plate-' + label); plate.position.set(0, -15.5); this.top = piece('foe', 'top'); this.head = piece('foe', 'head'); this.face = piece('foe', 'face-calm', .92); this.face.position.set(4, -28); this.headC.position.set(0, -134); this.headC.addChild(this.head, this.face);
    this.cut = piece('foe', 'cut'); this.cut.position.set(0, -76); this.cut.visible = false; this.cutTop = piece('foe', 'cut'); this.cutTop.position.set(0, -76); this.cutTop.visible = false; this.cutTop.scale.y *= -1; this.flag = piece('foe', 'flag', .9); this.flag.position.set(48, -60); this.flag.visible = false;
    this.topC.addChild(this.cutTop, this.top, this.headC); this.rock.addChild(this.low, plate, this.cut, this.topC, this.flag, this.gear); this.body.addChild(this.rock); this.shadow.anchor.set(.5); this.shadow.tint = 0x050405; this.view.addChild(this.shadow, this.body, this.marks);
  }

  // ------------------------------------------------------------ stati
  has(s: State) { return this.st.has(s); }
  put(s: State, T: number) { if (this.gone || this.ko > 0) return; if (s !== 'mark' && s !== 'link' && this.st.has('flat') && s !== 'flat') return; this.st.set(s, Math.max(T, this.st.get(s) ?? 0)); this.len.set(s, T); if (s === 'hang') { this.hangX = this.x; this.hangY = this.y; } if (BUSY.includes(s)) this.wind = 0; }
  drop(s: State) { this.st.delete(s); if (s === 'hang') { this.held = false; } }
  left(s: State) { return this.st.get(s) ?? 0; }
  get busy() { return this.ko > 0 || this.gone || this.held || BUSY.some(s => this.st.has(s)); }
  get alive() { return !this.gone && this.ko <= 0; }
  /** centro del corpo, tenendo conto dell'inclinazione */
  get cx() { return this.x + Math.sin(this.tilt.x * Math.PI / 180) * 90; }
  get cy() { return this.y - 98 * this.scale; }
  /** quanto è vulnerabile adesso (a prescindere da chi colpisce) */
  frail(b: Blow) { let m = 1; if (this.has('sleep')) m *= 1.5; if (this.has('split')) m *= 1.4; if (this.has('open')) m *= 1.3; if (this.has('hang') && b.kind === 'punch') m *= 1.4; return m; }

  /** molleggia: v positivo si allunga, negativo si schiaccia */
  squeeze(v: number) { this.squash.kick(v); }
  /** riceve un colpo: dir = verso della spinta */
  struck(n: number, dir: number, b: Blow) {
    this.lag = Math.max(this.lag, this.hp); this.hp -= n; this.barT = 2.6; this.hurtT = Math.max(this.hurtT, .28 + n * .008); this.flash = 1; const heavy = clamp(n / 40, .12, 1);
    if (this.has('sleep') && !b.soft) this.drop('sleep');
    this.neck.kick(dir * (160 + 420 * heavy)); this.squash.kick(b.ky && b.ky < 0 ? 2.2 : -1.4 - 2 * heavy);
    if (!this.held) {
      const kx = (b.kx ?? 90 + n * 7), ky = b.ky ?? 0; if (this.has('hang')) { this.tilt.kick(-dir * kx * .55); } else {
        this.vx = dir * kx + this.vx * .3; if (ky < 0) { this.vy = ky; this.grounded = false; this.spinV = dir * clamp(-ky * .35, 0, 420) * (b.spin ?? 1); } else if (ky > 0 && !this.grounded) this.vy = Math.max(this.vy, ky); this.tilt.kick(dir * (120 + 300 * heavy)); }
    }
    if (b.stun) this.put('stun', b.stun); if (this.hp <= 0) this.fall(dir);
  }
  private fall(dir: number) { this.hp = 0; this.ko = 1.5; this.lean = dir; this.st.clear(); this.held = false; this.wind = 0; this.A.kos++; this.A.sfx('squeak', .7, .7); }
  /** torna come nuovo */
  revive() { for (const c of this.gear.removeChildren()) c.destroy({ children: true }); this.hp = this.lag = this.max; this.ko = 0; this.st.clear(); this.held = this.gone = false; this.barT = 0; this.spin = this.spinV = 0; this.scale = 1; }

  /** al suo posto, dritto e come nuovo */
  reset() { this.revive(); this.x = this.home; this.y = this.A.G; this.vx = this.vy = this.wind = this.tilt.x = this.tilt.v = 0; this.grounded = true; }

  // ------------------------------------------------------------ fisica e comportamento (tempo di gioco)
  step(dt: number) {
    this.t += dt; for (const [s, v] of this.st) { if (v - dt <= 0) this.drop(s); else this.st.set(s, v - dt); }
    this.hurtT -= dt; this.flash = Math.max(0, this.flash - dt * 7); this.barT -= dt; this.lag = this.barT < 2.1 ? approach(this.lag, this.hp, dt * 90) : this.lag;
    if (this.ko > 0) { this.ko -= dt; if (this.ko <= 0) { this.revive(); this.tilt.kick(-this.lean * 260); this.squash.kick(3); this.A.sfx('squeak', .8, 1.3); } }
    if (this.gone) return;
    if (this.has('hang')) { this.x = damp(this.x, this.hangX, 9, dt); this.y = damp(this.y, this.A.G - 86, 10, dt); this.grounded = false; this.vx = this.vy = 0; this.tilt.k = 26; this.tilt.c = .9; }
    else if (!this.held) {
      this.tilt.k = this.has('stun') || this.has('drunk') ? 34 : 62; this.tilt.c = this.has('stun') ? 2.2 : 4.6;
      this.vy = this.grounded ? 0 : Math.min(1500, this.vy + 2300 * dt); this.x += this.vx * dt; this.y += this.vy * dt; this.vx *= Math.exp(-(this.grounded ? 5.2 : .9) * dt);
      const f = this.A.floor(this.x, this.y - this.vy * dt, this.y); if (this.y >= f && this.vy >= 0) { if (!this.grounded) this.land(); this.y = f; this.vy = 0; this.grounded = true; } else if (this.y < f - 2) this.grounded = false;
      const [l, r] = this.A.bounds; if (this.x < l + FOE_W) { this.x = l + FOE_W; if (this.vx < -260) this.wall(1); this.vx = Math.abs(this.vx) * .4; } if (this.x > r - FOE_W) { this.x = r - FOE_W; if (this.vx > 260) this.wall(-1); this.vx = -Math.abs(this.vx) * .4; }
      // torna piano al suo posto, dondolando a saltelli
      if (this.grounded && !this.busy && this.hurtT <= 0 && this.wind <= 0 && !this.has('lure')) { const d = this.home - this.x; if (Math.abs(d) > 26) { this.hop += dt; if (this.hop > .62) { this.hop = 0; this.vy = -250; this.grounded = false; this.vx = clamp(d * 1.6, -210, 210); this.tilt.kick(Math.sign(d) * 70); } } }
    }
    if (this.grounded || this.held) { this.spin = damp(this.spin, Math.round(this.spin / 360) * 360, this.held ? 0 : 14, dt); this.spinV = 0; } else this.spin += this.spinV * dt;
    let to = 0; const T = this.A.beatT; if (this.has('dance')) to = Math.sin(T * Math.PI) * 17; else if (this.has('drunk')) to = noise1(this.t * .9, this.n) * 26; else if (this.has('sleep')) to = 15 + Math.sin(this.t * 1.6) * 3; if (this.ko > 0) to = this.lean * 74 * (this.ko > .25 ? 1 : 0);
    if (this.has('drunk') && this.grounded && !this.held) this.vx += Math.sin(this.t * 2.1 + this.n) * 260 * dt;
    if (this.has('dance') && this.grounded && !this.held) { const b = Math.floor(T); if (b !== this.hops) { this.hops = b; this.squash.kick(2); this.vx += (b % 2 ? 1 : -1) * 90; } }
    this.fight(dt); if (this.wind > 0) to += -this.aim * 30 * smooth((.62 - this.wind) / .3);
    this.tilt.step(to, dt);
  }
  private land() { const v = this.vy; this.squash.kick(-1.2 - v * .0026); this.tilt.kick(this.vx * .28); if (v > 420) { this.A.fx.dust(this.x, this.y, 0, 4, .8); this.A.sfx('land', clamp(v / 1200) * .7, .8); } this.vy = 0; }
  private wall(d: number) { this.A.hit(this, { dmg: 6, dir: d, kx: 160, ky: -200, kind: 'thud', raw: true, quiet: true }); }

  /** il suo unico attacco: si tira indietro, scatta e lancia una pallina di carta */
  private fight(dt: number) {
    if (this.kind !== 'fight' || !this.A.foesFight || this.busy || !this.grounded) { if (this.busy) this.wind = 0; this.atk = Math.max(this.atk, .8); return; }
    if (this.wind > 0) { this.wind -= dt; if (this.wind <= 0) { this.atk = 2.6 + (this.n % 3) * .5; this.tilt.kick(this.aim * 330); this.A.lob(this); } return; }
    this.atk -= dt; const p = this.A.target(this); if (this.atk <= 0 && Math.abs(p.x - this.x) < 1100) { this.wind = .62; this.aim = Math.sign(p.x - this.x) || 1; this.A.sfx('squeak', .25, 1.6); }
  }

  // ------------------------------------------------------------ disegno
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
    const tint = this.flash > .45 ? 0xffd9a0 : this.has('burn') ? 0xffb27a : 0xffffff; for (const o of [this.low, this.top, this.head]) o.tint = tint;
    this.shadow.position.y = A.G - this.y + 2; const h = clamp((A.G - this.y) / 420); this.shadow.scale.set(lerp(1.35, .7, h), lerp(.17, .09, h)); this.shadow.alpha = lerp(.8, .25, h);
    this.drawMarks(dt);
  }
  /** segni sopra la testa: attacco in arrivo, stelline, note, bavaglio */
  private drawMarks(_dt: number) {
    const g = this.marks, T = this.t; g.clear(); const y = -214 * this.scale; if (this.wind > 0) { const q = 1 - this.wind / .62, k = ease.outBack(clamp(q * 3)); g.poly([-5 * k, y - 34 * k, 6 * k, y - 34 * k, 3 * k, y - 8 * k, -2 * k, y - 8 * k]).fill(0xe0683c).circle(0, y, 4.5 * k).fill(0xe0683c); return; }
    if (this.has('stun') || this.has('open')) for (let i = 0; i < 3; i++) { const a = T * 4.4 + i * 2.094, x = Math.cos(a) * 34, z = Math.sin(a), k = 6 + 2.5 * z; g.star(x + Math.sin(this.tilt.x * .0175) * 150, y + z * 8 + 6, 4, k, k * .42, a).fill({ color: 0xffc46b, alpha: .65 + .35 * z }); }
    if (this.has('dance')) for (let i = 0; i < 2; i++) { const q = (T * .7 + i * .5) % 1, x = (i ? 30 : -34) + Math.sin(q * 6) * 8, yy = y - q * 46 + 16; g.circle(x, yy, 6).fill({ color: 0xf0c8d8, alpha: 1 - q }).rect(x + 4, yy - 24, 2.6, 24).fill({ color: 0xf0c8d8, alpha: 1 - q }).poly([x + 4, yy - 24, x + 15, yy - 19, x + 15, yy - 13, x + 4, yy - 17]).fill({ color: 0xf0c8d8, alpha: 1 - q }); }
    if (this.has('drunk')) for (let i = 0; i < 3; i++) { const q = (T * .55 + i * .33) % 1; g.circle(Math.sin(q * 7 + i * 2) * 20 + 10, y - q * 50 + 24, 3 + 5 * q).stroke({ color: 0xe6c79a, width: 2, alpha: .9 - .9 * q }); }
    if (this.has('sleep')) for (let i = 0; i < 2; i++) { const q = (T * .45 + i * .5) % 1, k = 6 + 9 * q, x = 26 + q * 30, yy = y - q * 40 + 20; g.moveTo(x - k, yy - k).lineTo(x + k, yy - k).lineTo(x - k, yy + k).lineTo(x + k, yy + k).stroke({ color: 0xdfd2c7, width: 3.4, alpha: 1 - q }); }
    if (this.has('mark')) { const k = 1 + .08 * Math.sin(T * 9); g.moveTo(-26 * k, y - 4).lineTo(-26 * k, y - 26).lineTo(26 * k, y - 26).lineTo(26 * k, y - 4).stroke({ color: 0x7fc9c8, width: 3, alpha: .9 }).poly([-8, y - 20, 8, y - 20, 0, y - 8]).fill(0x7fc9c8); }
  }
  /** barra della vita: la disegna l'arena sopra a tutto */
  bar(g: Graphics) {
    if (this.gone || (this.hp >= this.max && this.barT <= 0)) return; const w = 104, x = this.x - w / 2, y = this.y + 20, q = this.hp / this.max; g.poly([x - 3, y - 2, x + w + 4, y - 3, x + w + 2, y + 10, x - 5, y + 11]).fill({ color: 0x17151a, alpha: .9 }); if (this.lag > this.hp) g.rect(x, y, w * this.lag / this.max, 7).fill(0xf3eadc); if (q > 0) g.rect(x, y, w * q, 7).fill(0xb0503f).rect(x, y, w * q, 2.4).fill({ color: 0xe6a08a, alpha: .8 });
  }
}
