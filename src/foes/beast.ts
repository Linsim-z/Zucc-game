import { Container, Graphics } from 'pixi.js';
import type { Arena } from '../combat/arena';
import { DEG, Spring, clamp, damp, ease, lerp, noise1, smooth } from '../engine/math';
import { shapes } from '../fx/fx';
import { part } from './art';
import { Mob } from './mob';
import { P, see } from './parts';

/**
 * CREATURA: la base di chi è montato con i «pezzi vivi» (parts.ts). Chi la estende scrive tre cose: le sue mosse
 * (`moves`), come si sposta quando non attacca (`roam`) e come si mettono i pezzi (`pose`). Il resto è qui: il giro
 * carica → colpisce → riprende fiato, l'inclinazione, lo schiacciamento, l'uscita di scena, chi vola.
 *
 * Una mossa: `wind` secondi di preavviso (il punto esclamativo), `T` secondi di colpo, `rest` secondi scoperta.
 */
export interface Move {
  near?: number; far: number; wind: number; T: number; rest?: number; /** pausa prima della prossima */ after?: number; /** quanto spesso la sceglie rispetto alle altre */ odds?: number;
  can?(d: number, a: number): boolean; on?(): void; load?(dt: number, q: number): void; go?(): void; /** falso = finita prima */ run?(dt: number, q: number, t: number): unknown; end?(): void; tired?(dt: number, q: number): void;
}
export type Feel = 'calm' | 'wind' | 'strike' | 'rest' | 'ouch' | 'dizzy' | 'sleep' | 'mute' | 'dance' | 'bye';

export abstract class Beast extends Mob {
  /** il corpo, in unità del disegno (`K` = quante unità di gioco vale una) */ protected readonly c = new Container(); protected readonly rock = new Container(); protected K = .36; /** gradi fra di fronte e tre quarti */ protected turn = 40; /** il corpo si inclina attorno a questo punto, sopra i piedi */ protected pivot = 60; protected wide = 1;
  protected low = 0; protected a = 0; protected dt = 0;
  protected moves: Record<string, Move> = {}; protected atk = ''; protected get m() { return this.moves[this.atk]; }
  /** chi vola: a che altezza sta dal pavimento (null = cammina) */ protected air: number | null = null; protected airX: number | null = null; protected airV = 260; /** in volo libero: va dove lo spinge la sua velocità (un tuffo, una picchiata) */ protected glide = false;
  /** quanto più in alto della testa va il punto esclamativo */ protected crest = 0; protected byes: string[] = []; /** come cammina uscendo */ protected outV = 110;
  constructor(A: Arena, home: number, hp: number, o: { w?: number; h?: number; dir?: number; mass?: number; person?: boolean; alfa?: boolean } = {}) { super(A, home, hp); if (o.alfa) { this.alfa = true; this.poise = 17; this.rest = 1.2; this.shadow.tint = 0x2c0a0e; } this.w = o.w ?? 46; this.h = o.h ?? 120; this.dir = this.yaw = o.dir ?? -1; this.mass = o.mass ?? (o.alfa ? 1.9 : 1); this.person = !!o.person; this.rock.addChild(this.c, this.gear); this.body.addChild(this.rock); }

  /** ALFA: più grosso, non si lascia interrompere da un colpetto, e la sua barra ha la cornice d'oro */ readonly alfa!: boolean;
  override bar(g: Graphics) {
    if (!this.alfa) { super.bar(g); return; } if (this.ko > 0 || this.gone || this.coming || this.hp >= this.max && this.barT <= 0) return; const w = 176, x = this.x - w / 2, y = this.y + 20, q = this.hp / this.max; g.poly([x - 9, y - 6, x + w + 9, y - 7, x + w + 6, y + 16, x - 11, y + 17]).fill({ color: 0x17151a, alpha: .94 }).poly([x - 9, y - 6, x + w + 9, y - 7, x + w + 6, y + 16, x - 11, y + 17]).stroke({ color: 0xc9973c, width: 2.4 }); if (this.lag > this.hp) g.rect(x, y, w * this.lag / this.max, 9).fill(0xf3eadc); if (q > 0) g.rect(x, y, w * q, 9).fill(0xb0503f).rect(x, y, w * q, 3).fill({ color: 0xe6a08a, alpha: .8 }); g.poly([x - 20, y + 4.5, x - 9, y - 7, x + 2, y + 4.5, x - 9, y + 16]).fill(0xc9973c).poly([x - 15, y + 4.5, x - 9, y - 2, x - 3, y + 4.5, x - 9, y + 11]).fill(0x5d3339);
  }

  // ------------------------------------------------------------ canali morbidi
  private qs: Record<string, number> = {}; private sp: Record<string, Spring> = {};
  /** insegue un valore: ogni canale ha un nome, e il passaggio viene morbido da solo */ protected q(n: string, to: number, rate = 12) { return (this.qs[n] = damp(this.qs[n] ?? to, to, rate, this.dt)); }
  /** lo stesso con una molla: per quello che ciondola e arriva dopo */ protected s(n: string, to: number, k = 160, c = 11) { return (this.sp[n] ??= new Spring(to, k, c)).step(to, this.dt); }
  protected jolt(n: string, v: number, k = 160, c = 11) { (this.sp[n] ??= new Spring(0, k, c)).kick(v); }
  /** un punto del corpo (destra, alto, davanti) visto da come è girato */ protected at3(x: number, y: number, z: number) { return see(x, y, z, this.a); }
  /** le due braccia (o orecchie, o ali): quella vicina passa davanti, quella lontana dietro. `l` è quella a sinistra di chi guarda quando è di fronte */
  protected sides(l: Container, r: Container, front: Container, back: Container) { const n = this.a > .04 ? 1 : this.a < -.04 ? -1 : this.sideN; if (n === this.sideN) return; this.sideN = n; if (n > 0) { front.addChild(l); back.addChild(r); } else { front.addChild(r); back.addChild(l); } } private sideN = 9;
  /** da unità del disegno a coordinate del mondo */ protected world(x: number, y: number): P { return [this.x + x * this.K * this.scale, this.y + y * this.K * this.scale]; }

  /** che faccia ha adesso */
  protected get feel(): Feel {
    if (this.mode === 'out') return this.mt < .55 ? 'ouch' : 'bye'; if (this.has('sleep')) return 'sleep'; if (this.has('stun') || this.has('open')) return 'dizzy'; if (this.hurtT > .04 || this.has('hang') || this.has('split')) return 'ouch'; if (this.has('mute')) return 'mute'; if (this.has('dance')) return 'dance';
    return this.mode === 'wind' ? 'wind' : this.mode === 'strike' ? 'strike' : this.mode === 'rest' ? 'rest' : 'calm';
  }
  /** avanzamento della carica e del colpo, 0..1 */ protected get wq() { return this.mode === 'wind' ? clamp(this.mt * this.pace / (this.m?.wind ?? 1)) : 0; } protected get sq() { return this.mode === 'strike' ? clamp(this.mt / (this.m?.T ?? 1)) : 0; }
  /** dove guarda, −1..1 per gli occhi */ protected get gaze(): P { if (this.out) return [this.dir * .3, .2]; const p = this.prey, dx = p.x - this.x, dy = p.y - 110 - (this.y - this.h * .7), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160); return [dx / d * k * .9, dy / d * k * .9]; }

  // ------------------------------------------------------------ che cosa fa
  /** modi in più della creatura: vero = ci ha pensato lei */ protected extra(_dt: number, _d: number, _a: number): boolean { return false; }
  protected abstract roam(dt: number, d: number, a: number): void;
  protected choose(d: number, a: number) { const L = Object.entries(this.moves).filter(([, m]) => a <= m.far && a >= (m.near ?? 0) && (!m.can || m.can(d, a))); if (!L.length) return null; let n = L.reduce((s, [, m]) => s + (m.odds ?? 1), 0) * (.5 + .5 * this.A.rnd()); for (const [k, m] of L) { n -= m.odds ?? 1; if (n <= 0) return k; } return L[0][0]; }
  /** comincia una mossa senza chiedere il turno (serve alle prove e al Registro) */ begin(k: string) { this.atk = k; this.go('wind'); this.face(this.prey.x); this.m.on?.(); }
  protected think(dt: number) {
    const p = this.prey, d = p.x - this.x, a = Math.abs(d); if (this.extra(dt, d, a)) return; const m = this.m;
    switch (this.mode) {
      case 'idle': { this.face(p.x); if (this.wait <= 0 && (this.grounded || this.air !== null)) { const k = this.choose(d, a); if (k && this.A.may(this)) { this.begin(k); break; } } this.roam(dt, d, a); break; }
      case 'wind': this.walk(0, dt); if (this.mt < m.wind * .6) this.face(p.x); m.load?.(dt, this.wq); if (this.mode === 'wind' && this.mt * this.pace > m.wind) { this.go('strike'); m.go?.(); } break;
      case 'strike': if (m.run?.(dt, this.sq, this.mt) === false || this.mode === 'strike' && this.mt > m.T) { m.end?.(); if (this.mode === 'strike') this.go('rest'); } break;
      case 'rest': this.walk(0, dt); m.tired?.(dt, clamp(this.mt / (m.rest ?? .6))); if (this.mode === 'rest' && this.mt > (m.rest ?? .6) / this.pace) { this.go('idle'); this.wait = m.after ?? this.rest; } break;
      default: this.go('idle');
    }
  }
  /** passa davanti a chi si comanda (per afferrarlo, o per finirgli addosso) e poi torna al suo posto */ protected ahead(on: boolean) { const p = on ? this.A.front : this.A.mid; if (this.view.parent !== p && this.view.parent) p.addChild(this.view); }
  /** cammina verso la preda fino a `stop`, indietreggia se è sotto `min` */
  protected stalk(dt: number, d: number, v: number, stop: number, min = 0) { const a = Math.abs(d), s = Math.sign(d) || 1; this.walk(a > stop ? s * v : a < min ? -s * v * .7 : 0, dt, 6); }

  protected override fly(dt: number) {
    if (this.air === null || this.held || this.has('hang') || this.out || this.has('stun') || this.has('flat') || this.has('sleep')) { super.fly(dt); return; }
    if (this.glide) { const [l, r] = this.A.bounds; this.grounded = false; this.x = clamp(this.x + this.vx * dt, l + this.w, r - this.w); this.y = Math.min(this.A.G, this.y + this.vy * dt); this.free(dt); return; }
    const A = this.A, ty = A.G - this.air + 14 * noise1(this.t * .8, this.n) * 2; this.grounded = false; this.vy = damp(this.vy, clamp((ty - this.y) * 4, -520, 520), 6, dt); if (this.airX !== null) this.vx = damp(this.vx, clamp((this.airX - this.x) * 3, -this.airV, this.airV) * this.pace, 4, dt); else this.vx *= Math.exp(-2.4 * dt);
    this.x += this.vx * dt; this.y = Math.min(A.G - 2, this.y + this.vy * dt); const [l, r] = A.bounds; this.x = clamp(this.x, l + this.w, r - this.w); this.spin = damp(this.spin, Math.round(this.spin / 360) * 360, 8, dt); this.free(dt);
  }

  // ------------------------------------------------------------ come se ne va
  private bid = false;
  protected leave(dt: number) {
    super.fly(dt); this.tilt.step(this.grounded ? 0 : this.lean * 12, dt); if (this.grounded) { this.spin = damp(this.spin, Math.round(this.spin / 360) * 360, 14, dt); if (this.mt < 1.4) this.vx *= Math.exp(-5 * dt); }
    if (this.mt > .75 && !this.bid) { this.bid = true; if (this.byes.length) this.say(this.byes[this.n % this.byes.length], 1.9); this.bow(); } if (this.mt > 1.5) this.away(dt, this.outV, 1.7); this.yaw = damp(this.yaw, this.dir, 9, dt);
  }
  /** l'ultimo gesto prima di andarsene */ protected bow() { this.A.sfx('chime', .3, 1, this.x); }
  protected override gone_(dir: number) { this.vx = dir * 170; if (this.mass < 2) { this.vy = -260; this.grounded = false; } this.A.fx.dust(this.x, this.y - this.h * .4, 0, 7, 1, 0x6a5f66); }

  // ------------------------------------------------------------ effetti che servono a tanti
  /** pezzetti che saltano via: `names` sono pezzi disegnati, oppure usa le schegge */
  protected burst(x: number, y: number, n: number, names: string[] | null, tint: number[] = [0xf3eadc], k = 1, v = 1) {
    const A = this.A, S = shapes(); for (let i = 0; i < n; i++) { const vx = A.rnd(-320, 320) * v, vy = A.rnd(-520, -140) * v; if (names) { const s = part(names[i % names.length], 0, 0, k * A.rnd(.8, 1.15)); let X = x, Y = y, u = vy, w = vx, r = A.rnd(-3, 3); const vr = A.rnd(-9, 9), T = A.rnd(.8, 1.3); A.add(s, 'front', (dt, t) => { u += 1500 * dt; X += w * dt; Y += u * dt; if (Y > A.G - 4 && u > 0) { Y = A.G - 4; u *= -.35; w *= .6; } r += vr * dt * (Math.abs(u) > 40 ? 1 : 0); s.position.set(X, Y); s.rotation = r; s.alpha = clamp((T - t) / .25); return t < T; }); } else A.fx.emit({ tex: i % 2 ? S.tri : S.shard, x, y, vx, vy, g: 1300, life: A.rnd(.3, .6), vr: A.rnd(-9, 9), s0: A.rnd(.05, .13) * k, s1: .02, tint: tint[i % tint.length] }); }
  }
  /** onda che corre sul pavimento: si salta. Torna l'oggetto, così chi la lancia può fermarla */
  protected wave(x: number, dir: number, v: number, far: number, dmg: number, draw: (g: Graphics, x: number, t: number, q: number) => void, o: { h?: number; w?: number } = {}) {
    const A = this.A, g = new Graphics(), y = this.A.G; let X = x, hit = false; return A.add(g, 'front', (dt, t) => { X += dir * v * dt; const q = Math.abs(X - x) / far, [l, r] = A.bounds; if (q >= 1 || X < l - 20 || X > r + 20) return false; g.clear(); g.position.set(0, y); draw(g, X, t, q); if (!hit && dt > 0 && A.bite(X - (o.w ?? 26), X + (o.w ?? 26), y - (o.h ?? 46), y + 4, dmg, X - dir * 40, { kx: 220, ky: 220 })) hit = true; return true; });
  }

  // ------------------------------------------------------------ disegno
  /** mette i pezzi al loro posto, in unità del disegno; il corpo è girato di `this.a` */ protected abstract pose(dt: number): void;
  draw(dt: number, frozen: boolean) {
    const v = this.view; v.visible = !this.gone; if (this.gone) return; this.dt = dt; const dp = smooth(this.depth); v.position.set(this.x, this.y - 26 * dp); this.shiver(frozen);
    const flat = this.has('flat') ? 1 : 0, L = (this.low = damp(this.low, flat, flat ? 60 : 9, dt)), sq = clamp(this.squash.step(0, dt), -.35, .35), k = this.scale * (1 - .2 * dp), hang = this.has('hang'), pv = hang ? this.h : this.pivot;
    this.body.scale.set((1 - sq * .6) * lerp(1, 1.4, L) * k, (1 + sq) * lerp(1, .22, L) * k); this.rock.pivot.set(0, -pv); this.rock.position.set(0, -pv); this.rock.rotation = (this.tilt.x * (hang ? 1 : .42) + this.spin) * DEG; this.c.scale.set(this.K); this.a = this.yaw * this.turn * DEG; this.pose(dt);
    this.c.tint = this.dye; this.cast(this.wide * this.w / 46 * k); this.mist(this.c); const g = this.marks, Y = -(this.h + 34 + this.crest) * this.scale; g.clear(); if (this.mode === 'wind' && !this.quiet) this.warn(g, Y, clamp(this.mt / Math.min(.7, this.m?.wind ?? .7))); else this.signs(g, Y); if (this.hot > 0) this.rushMarks(g, Y);
  }
  /** vero = niente punto esclamativo: il preavviso lo dà da sola */ protected quiet = false;
  protected override get mouthY() { return this.y - (this.h + 10) * this.scale; }
}
/** quanto dura un gesto che va e torna: 0 → 1 → 0 */
export const hump = (t: number, a: number, b: number) => smooth(clamp(t / a)) * (1 - smooth(clamp((t - b) / (1 - b))));
export { clamp, damp, ease, lerp, smooth, noise1, DEG };
