import { Container, Graphics, Sprite } from 'pixi.js';
import { Spring, approach, clamp, damp, ease, noise1, smooth } from '../engine/math';
import { shapes } from '../fx/fx';
import type { Arena, Blow } from './arena';

/**
 * BERSAGLIO: quello che hanno in comune il manichino della sala formazione (dummy.ts) e chi abita i piani (../foes/).
 * Sa cadere, volare via, inclinarsi, subire gli stati delle abilità. Come è fatto e che cosa vuole lo decide chi lo estende.
 *
 * Le abilità lo toccano così: `held = true` e poi ne scrivono la posizione; `put('hang', 3)` per uno stato; `gear` per
 * attaccargli addosso qualcosa; `gone` per farlo sparire un attimo. Chi estende questa classe deve reggere tutto questo.
 */
export type State = 'stun' | 'sleep' | 'dance' | 'mute' | 'drunk' | 'hang' | 'split' | 'flat' | 'lure' | 'link' | 'mark' | 'burn' | 'open' | 'grab';
/** chi è in uno di questi stati non può attaccare */
export const BUSY: State[] = ['stun', 'sleep', 'dance', 'mute', 'hang', 'split', 'flat', 'grab'];
let count = 0;

export abstract class Foe {
  readonly view = new Container(); readonly body = new Container(); /** cinghie, cornici e altri oggetti addosso */ readonly gear = new Container(); protected marks = new Graphics(); readonly shadow = new Sprite(shapes().glow);
  x: number; y: number; vx = 0; vy = 0; hp: number; readonly max: number; grounded = true; readonly n = ++count;
  /** mezza larghezza e altezza di quello che i colpi prendono; quanto pesa (2 = si sposta la metà) */
  w = 50; h = 196; mass = 1;
  /** piccolo o già in volo: i colpi lo prendono, ma nessuna abilità lo sceglie come bersaglio */ small = false;
  /** un oggetto della stanza: risponde ai colpi, ma non c'è un danno da contare e non ferma quello che è diretto a qualcun altro */ prop = false;
  /** una persona (torna a casa) o un oggetto (torna al suo posto): serve al cartellino di fine piano */ person = false;
  /** sta arrivando dal fondo della sala: si vede, ma non è ancora un bersaglio */ coming = false;
  /** inclinazione in gradi, molla che lo rimette in piedi; giro completo quando vola */
  tilt = new Spring(0, 62, 4.6); spin = 0; spinV = 0; protected squash = new Spring(0, 380, 13); protected neck = new Spring(0, 160, 9);
  readonly st = new Map<State, number>(); readonly len = new Map<State, number>();
  /** governato da un'abilità: niente fisica finché è vero */
  held = false;
  /** scomparso per un attimo (botola) */
  gone = false; ko = 0; protected hurtT = 0; protected flash = 0; aim = 0; protected t = Math.random() * 9; protected hangX = 0; scale = 1; protected lean = 0; private beat = 0;
  /** ritardo della barra: si vede quanto è costato l'ultimo colpo */
  lag: number; barT = 0; /** quanti numeri ha già mostrato: si alternano ai due lati */ shownN = 0;

  constructor(readonly A: Arena, readonly home: number, max = 100) {
    this.x = home; this.y = A.G; this.max = this.hp = this.lag = max; this.shadow.anchor.set(.5); this.shadow.tint = 0x050405; this.view.addChild(this.shadow, this.body, this.marks);
  }

  // ------------------------------------------------------------ stati
  has(s: State) { return this.st.has(s); }
  put(s: State, T: number) { if (this.gone || this.ko > 0) return; if (s !== 'mark' && s !== 'link' && this.st.has('flat') && s !== 'flat') return; this.st.set(s, Math.max(T, this.st.get(s) ?? 0)); this.len.set(s, T); if (s === 'hang') { this.hangX = this.x; } if (BUSY.includes(s)) this.interrupt(); }
  drop(s: State) { this.st.delete(s); if (s === 'hang') { this.held = false; } }
  left(s: State) { return this.st.get(s) ?? 0; }
  get busy() { return this.ko > 0 || this.gone || this.held || BUSY.some(s => this.st.has(s)); }
  get alive() { return !this.gone && this.ko <= 0 && !this.coming; }
  /** sta attaccando o sta per farlo: l'arena conta quanti sono */
  get striking() { return false; }
  /** centro del corpo, tenendo conto dell'inclinazione */
  get cx() { return this.x + Math.sin(this.tilt.x * Math.PI / 180) * this.h * .46; }
  get cy() { return this.y - this.h * .5 * this.scale; }
  /** quanto è vulnerabile adesso (a prescindere da chi colpisce) */
  frail(b: Blow) { let m = 1; if (this.has('sleep')) m *= 1.5; if (this.has('split')) m *= 1.4; if (this.has('open')) m *= 1.3; if (this.has('hang') && b.kind === 'punch') m *= 1.4; return m; }

  /** molleggia: v positivo si allunga, negativo si schiaccia */
  squeeze(v: number) { this.squash.kick(v); }
  /** riceve un colpo: dir = verso della spinta */
  struck(n: number, dir: number, b: Blow) {
    this.lag = Math.max(this.lag, this.hp); this.hp -= n; this.barT = 2.6; this.hurtT = Math.max(this.hurtT, .28 + n * .008); this.flash = 1; const heavy = clamp(n / 40, .12, 1);
    if (this.has('sleep') && !b.soft) this.drop('sleep');
    this.neck.kick(dir * (160 + 420 * heavy)); this.squash.kick(b.ky && b.ky < 0 ? 2.2 : -1.4 - 2 * heavy);
    if (!this.held) this.shove(b.kx ?? 90 + n * 7, b.ky ?? 0, dir, heavy, b);
    if (b.stun) this.put('stun', b.stun); if (this.hp <= 0) this.fall(dir);
  }
  /** la spinta di un colpo */
  protected shove(kx: number, ky: number, dir: number, heavy: number, b: Blow) {
    kx /= this.mass; if (this.has('hang')) { this.tilt.kick(-dir * kx * .55); return; }
    this.vx = dir * kx + this.vx * .3; if (ky < 0) { this.vy = ky / Math.sqrt(this.mass); this.grounded = false; this.spinV = dir * clamp(-ky * .35, 0, 420) * (b.spin ?? 1) / this.mass; } else if (ky > 0 && !this.grounded) this.vy = Math.max(this.vy, ky); this.tilt.kick(dir * (120 + 300 * heavy) / this.mass);
  }
  /** ha finito la vita */
  protected abstract fall(dir: number): void;
  /** quello che stava per fare va a monte */
  protected interrupt() {}
  /** torna com'era all'inizio, al suo posto */
  reset() {}

  // ------------------------------------------------------------ fisica (tempo di gioco)
  /** scorre stati e tempi; falso se adesso non è in scena */
  protected clocks(dt: number) {
    this.t += dt; for (const [s, v] of this.st) { if (v - dt <= 0) this.drop(s); else this.st.set(s, v - dt); }
    this.hurtT -= dt; this.flash = Math.max(0, this.flash - dt * 7); this.barT -= dt; this.lag = this.barT < 2.1 ? approach(this.lag, this.hp, dt * 90) : this.lag;
  }
  /** cade, scivola, rimbalza sui muri, resta appeso */
  protected fly(dt: number) {
    if (this.has('hang')) { this.x = damp(this.x, this.hangX, 9, dt); this.y = damp(this.y, this.A.G - 86, 10, dt); this.grounded = false; this.vx = this.vy = 0; this.tilt.k = 26; this.tilt.c = .9; }
    else if (!this.held) {
      this.tilt.k = this.has('stun') || this.has('drunk') ? 34 : 62; this.tilt.c = this.has('stun') ? 2.2 : 4.6;
      this.vy = this.grounded ? 0 : Math.min(1500, this.vy + 2300 * dt); this.x += this.vx * dt; this.y += this.vy * dt; this.vx *= Math.exp(-(this.grounded ? this.grip : .9) * dt);
      const f = this.A.floor(this.x, this.y - this.vy * dt, this.y); if (this.y >= f && this.vy >= 0) { if (!this.grounded) this.land(); this.y = f; this.vy = 0; this.grounded = true; } else if (this.y < f - 2) this.grounded = false;
      const [l, r] = this.A.bounds, w = this.w; if (this.x < l + w) { this.x = l + w; if (this.vx < -260) this.wall(1); this.vx = Math.abs(this.vx) * .4; } if (this.x > r - w) { this.x = r - w; if (this.vx > 260) this.wall(-1); this.vx = -Math.abs(this.vx) * .4; }
      this.free(dt);
    }
    if (this.grounded || this.held) { this.spin = damp(this.spin, Math.round(this.spin / 360) * 360, this.held ? 0 : 14, dt); this.spinV = 0; } else this.spin += this.spinV * dt;
  }
  /** attrito a terra */ protected grip = 5.2;
  /** a terra o in aria, ma padrone di sé: chi estende decide che cosa fa */
  protected free(_dt: number) {}
  /** inclinazione che gli danno gli stati */
  protected sway(dt: number) {
    let to = 0; const T = this.A.beatT; if (this.has('dance')) to = Math.sin(T * Math.PI) * 17; else if (this.has('drunk')) to = noise1(this.t * .9, this.n) * 26; else if (this.has('sleep')) to = 15 + Math.sin(this.t * 1.6) * 3;
    if (this.has('drunk') && this.grounded && !this.held) this.vx += Math.sin(this.t * 2.1 + this.n) * 260 * dt;
    if (this.has('dance') && this.grounded && !this.held) { const b = Math.floor(T); if (b !== this.beat) { this.beat = b; this.squash.kick(2); this.vx += (b % 2 ? 1 : -1) * 90; } } return to;
  }
  protected land() { const v = this.vy; this.squash.kick(-1.2 - v * .0026); this.tilt.kick(this.vx * .28); if (v > 420) { this.A.fx.dust(this.x, this.y, 0, 4, .8); this.A.sfx('land', clamp(v / 1200) * .7, .8); } this.vy = 0; }
  protected wall(d: number) { this.A.hit(this, { dmg: 6, dir: d, kx: 160, ky: -200, kind: 'thud', raw: true, quiet: true }); }
  abstract step(dt: number): void;

  // ------------------------------------------------------------ disegno
  abstract draw(dt: number, frozen: boolean): void;
  /** ombra a terra: si stringe e sbiadisce quando è in aria */
  protected cast(k = 1) { this.shadow.position.y = this.A.G - this.y + 2; const h = clamp((this.A.G - this.y) / 420); this.shadow.scale.set((1.35 - .65 * h) * k, .17 - .08 * h); this.shadow.alpha = .8 - .55 * h; }
  /** attacco in arrivo: q = quanto manca, da 0 a 1 */
  protected warn(g: Graphics, y: number, q: number, x = 0) { if (this.A.muteT > 0) return; const k = ease.outBack(clamp(q * 3)); g.poly([x - 5 * k, y - 34 * k, x + 6 * k, y - 34 * k, x + 3 * k, y - 8 * k, x - 2 * k, y - 8 * k]).fill(0xe0683c).circle(x, y, 4.5 * k).fill(0xe0683c); }
  /** segni sopra la testa: stelline, note, bolle, sonno, bersaglio */
  protected signs(g: Graphics, y: number) {
    const T = this.t; if (this.has('stun') || this.has('open')) for (let i = 0; i < 3; i++) { const a = T * 4.4 + i * 2.094, x = Math.cos(a) * 34, z = Math.sin(a), k = 6 + 2.5 * z; g.star(x + Math.sin(this.tilt.x * .0175) * this.h * .76, y + z * 8 + 6, 4, k, k * .42, a).fill({ color: 0xffc46b, alpha: .65 + .35 * z }); }
    if (this.has('dance')) for (let i = 0; i < 2; i++) { const q = (T * .7 + i * .5) % 1, x = (i ? 30 : -34) + Math.sin(q * 6) * 8, yy = y - q * 46 + 16; g.circle(x, yy, 6).fill({ color: 0xf0c8d8, alpha: 1 - q }).rect(x + 4, yy - 24, 2.6, 24).fill({ color: 0xf0c8d8, alpha: 1 - q }).poly([x + 4, yy - 24, x + 15, yy - 19, x + 15, yy - 13, x + 4, yy - 17]).fill({ color: 0xf0c8d8, alpha: 1 - q }); }
    if (this.has('drunk')) for (let i = 0; i < 3; i++) { const q = (T * .55 + i * .33) % 1; g.circle(Math.sin(q * 7 + i * 2) * 20 + 10, y - q * 50 + 24, 3 + 5 * q).stroke({ color: 0xe6c79a, width: 2, alpha: .9 - .9 * q }); }
    if (this.has('sleep')) for (let i = 0; i < 2; i++) { const q = (T * .45 + i * .5) % 1, k = 6 + 9 * q, x = 26 + q * 30, yy = y - q * 40 + 20; g.moveTo(x - k, yy - k).lineTo(x + k, yy - k).lineTo(x - k, yy + k).lineTo(x + k, yy + k).stroke({ color: 0xdfd2c7, width: 3.4, alpha: 1 - q }); }
    if (this.has('mark')) { const k = 1 + .08 * Math.sin(T * 9); g.moveTo(-26 * k, y - 4).lineTo(-26 * k, y - 26).lineTo(26 * k, y - 26).lineTo(26 * k, y - 4).stroke({ color: 0x7fc9c8, width: 3, alpha: .9 }).poly([-8, y - 20, 8, y - 20, 0, y - 8]).fill(0x7fc9c8); }
  }
  /** barra della vita: la disegna l'arena sopra a tutto */
  bar(g: Graphics) {
    if (this.gone || (this.hp >= this.max && this.barT <= 0)) return; const w = 104, x = this.x - w / 2, y = this.y + 20, q = this.hp / this.max; g.poly([x - 3, y - 2, x + w + 4, y - 3, x + w + 2, y + 10, x - 5, y + 11]).fill({ color: 0x17151a, alpha: .9 }); if (this.lag > this.hp) g.rect(x, y, w * this.lag / this.max, 7).fill(0xf3eadc); if (q > 0) g.rect(x, y, w * q, 7).fill(0xb0503f).rect(x, y, w * q, 2.4).fill({ color: 0xe6a08a, alpha: .8 });
  }
  /** 0..1: quanto è acceso il lampo del colpo appena preso */
  protected get lit() { return this.flash > .45; }
}
