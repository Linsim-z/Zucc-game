import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import type { Actor, Level } from '../characters/actor';
import { ATLAS } from '../engine/assets';
import { RIGS } from '../characters/rigs';
import { copyPose, zeroPose } from '../rig/pose';
import { Rig } from '../rig/rig';
import type { Sfx } from '../engine/audio';
import { VH, game } from '../engine/app';
import { TAU, clamp, damp, ease, lerp, rng, smooth } from '../engine/math';
import { Fx, shapes } from '../fx/fx';
import { P2, Ribbon, crescent, starburst } from '../fx/strokes';
import { COL, GOTH, UI, txt } from '../ui/ui';
import { piece } from '../characters/skills/art';
import type { Foe } from './foe';
import type { Kit } from './kit';

/**
 * ARENA: tutto quello che succede fra chi si comanda e i bersagli. Colpi, spinte, fermo immagine, proiettili,
 * numeri, rallentatore, buio in sala. Le abilità (characters/skills/) parlano solo con questa classe.
 *
 * Il tempo di gioco si ferma per un istante a ogni impatto (tanto più quanto il colpo è forte) e rallenta quando
 * serve; le particelle continuano piano, così il fermo immagine non sembra un inceppamento.
 */
export type Kind = 'punch' | 'cut' | 'ball' | 'voice' | 'spark' | 'palm' | 'paper' | 'fire' | 'light' | 'glass' | 'thud' | 'holo';
export interface Blow {
  dmg: number; kind?: Kind; dir?: number; x?: number;      // verso della spinta, oppure da dove arriva
  kx?: number; ky?: number; spin?: number; stun?: number;  // spinta (ky negativa = in aria), stordimento in secondi
  stop?: number; crit?: boolean; at?: P2;                  // fermo immagine, colpo perfetto, punto d'impatto
  raw?: boolean; quiet?: boolean; soft?: boolean; hush?: boolean;   // senza regola del personaggio; senza scena; non sveglia; senza numero
  /** viene dall'attacco base, anche se il gesto è già finito (un proiettile arriva dopo) */ basic?: boolean;
}
const KIND: Record<Kind, { a: number; b: number; sfx: Sfx }> = {
  punch: { a: 0xf3eadc, b: 0xd98a4c, sfx: 'punch' }, cut: { a: 0xffe2ae, b: 0xf39a3c, sfx: 'cut' }, ball: { a: 0xf6f4d2, b: 0xdbe07a, sfx: 'ball' }, voice: { a: 0xf3eadc, b: 0xb3a9a4, sfx: 'thud' }, spark: { a: 0xfff3d6, b: 0xffc46b, sfx: 'zap' },
  palm: { a: 0xfff0c0, b: 0xd9a85c, sfx: 'palm' }, paper: { a: 0xf3eadc, b: 0xcfc4b8, sfx: 'flip' }, fire: { a: 0xffd9a0, b: 0xe0683c, sfx: 'fwoosh' }, light: { a: 0xfff6dc, b: 0xf0c8d8, sfx: 'chime' }, glass: { a: 0xe8f0ea, b: 0xd9a85c, sfx: 'clink' }, thud: { a: 0xdfd2c7, b: 0x9c9189, sfx: 'thud' }, holo: { a: 0xd8f4f2, b: 0x7fc9c8, sfx: 'holo' },
};

export interface ShotDef {
  x: number; y: number; vx: number; vy: number; r: number; g?: number; life?: number; mine?: boolean; wild?: boolean; dmg: number; c: Container; spin?: number; bounce?: number; pierce?: boolean; free?: boolean;
  blow?: Partial<Blow>; up?(s: Shot, dt: number): void; hit?(s: Shot, f: Foe): boolean | void; end?(s: Shot): void; from?: Foe;
  /** un proiettile nemico è arrivato davvero a chi si comanda (non schivato, non rimandato) */ got?(s: Shot): void;
}
export class Shot { t = 0; dead = false; mine: boolean; bounces = 0; readonly seen = new Set<Foe>(); constructor(readonly d: ShotDef, public x = d.x, public y = d.y, public vx = d.vx, public vy = d.vy, public dmg = d.dmg) { this.mine = !!d.mine; d.c.position.set(x, y); } }
export class Thing { t = 0; dead = false; constructor(readonly c: Container, readonly up: (dt: number, t: number) => unknown, readonly real: boolean) {} kill() { this.dead = true; } }
export type LayerName = 'back' | 'mid' | 'front' | 'over';
export interface Lure { x: number; y: number; hurt(s: Shot): void }

export class Arena {
  /** strati del mondo, dal fondo: velo, dietro, bersagli, personaggio, davanti, numeri */
  readonly world = new Container(); readonly veil = new Sprite(Texture.WHITE); readonly back = new Container(); readonly mid = new Container(); readonly hero = new Container(); readonly front = new Container(); private nums = new Container(); private bars = new Graphics();
  /** strato dello schermo: cornici, parole, entrate in scena (coordinate 0..W, 0..1080) */
  readonly over = new Container();
  readonly fx: Fx; readonly foes: Foe[] = []; shots: Shot[] = []; private things: Thing[] = [];
  me!: Actor; kit!: Kit; lvl!: Level; G: number; bounds: [number, number]; t = 0; foesFight = true; kos = 0; lure: Lure | null = null; readonly calm = game.calm;
  /** volume dei suoni; sotto a 1 non trema lo schermo e la musica non si abbassa: serve al monitor del menu, che recita le abilità in miniatura */ vol = 1;
  /** dove guarda la telecamera adesso (lo scrive la scena) e dove la vorrebbe chi sta facendo una super */
  view = { x: 0, y: 0, w: 1920, h: 1080 }; cam: { x: number | null; y: number | null; z: number; t: number } | null = null;
  /** il fondo dei fumetti con le parole: pallido nelle stanze, color carta nel Registro */ bubble = COL.pale;
  /** le scritte che stanno accanto a qualcuno (percentuali, conti alla rovescia, «Liberati!»): chiare con un'ombra nelle stanze, a inchiostro nel Registro */ tag: { color: number; shadow?: number } = { color: 0xf3eadc, shadow: .9 };
  /** danno fatto in totale, per le misure */ dealt = 0; log: { t: number; n: number; f: number; i: number }[] = []; private stop = 0; private held = 0; private slowK = 1; private slowT = 0; private foeStop = 0; private dim = 0; private dimTo = 0; private dimT = 0; private R = rng(5); private dimTint = 0x0d0c0f;

  constructor(G: number, bounds: [number, number], fx = new Fx()) {
    this.G = G; this.bounds = bounds; this.fx = fx; this.veil.tint = 0x0d0c0f; this.veil.alpha = 0;
    this.world.addChild(this.veil, this.back, fx.back, this.mid, this.hero, fx.front, this.front, this.bars, this.nums);
  }
  join(a: Actor, k: Kit, lvl: Level) { this.me = a; this.kit = k; this.lvl = lvl; this.hero.addChild(a.view); }
  addFoe(f: Foe) { this.foes.push(f); this.mid.addChild(f.view); return f; }
  /** esce di scena: resta in memoria finché la scena è aperta, perché un'abilità potrebbe ancora averlo per mano */
  remove(f: Foe) { const i = this.foes.indexOf(f); if (i >= 0) this.foes.splice(i, 1); f.view.removeFromParent(); this.off.push(f); this.onLeave(f); }
  /** qualcuno è appena uscito di scena (serve ai conti del cartellino) */ onLeave: (f: Foe) => void = () => {};
  private off: Foe[] = [];
  destroy() { for (const f of this.off) f.view.destroy({ children: true }); this.off = []; this.things.forEach(t => t.c.destroy({ children: true })); this.things = []; this.fx.clear(); }
  /** da chiamare quando si ripulisce tutto: chi tiene qualcosa fuori da `add` lo toglie qui */ readonly tidy = new Set<() => void>();
  /** quello che rallenta chi si comanda (post-it addosso, sonno): conta il peggiore, e sparisce con chi l'ha messo */
  private loads = new Map<unknown, number>(); weigh(who: unknown, k = 1) { if (k < 1) this.loads.set(who, k); else this.loads.delete(who); if (this.me) this.me.drag = Math.min(1, ...this.loads.values()); }
  /** via tutto quello che è in volo */
  clear() { for (const f of [...this.tidy]) f(); this.tidy.clear(); this.loads.clear(); if (this.me) this.me.drag = 1; for (const t of this.things) t.kill(); for (const s of this.shots) s.d.c.destroy({ children: true }); this.shots = []; this.things = this.things.filter(t => { t.c.destroy({ children: true }); return false; }); this.lure = null; this.held = this.stop = this.slowT = this.foeStop = 0; this.slowK = 1; this.dimTo = 0; this.dimT = 0; this.cam = null; this.fx.clear(); this.live2 = []; this.said = []; for (const n of this.nums.removeChildren()) n.destroy({ children: true }); }

  // ================================================================= tempo
  /** secondi di gioco che passano in dt secondi veri */
  rate(dt: number) {
    if (this.held > 0) { this.held -= dt; return 0; } if (this.stop > 0) { const u = Math.min(dt, this.stop); this.stop -= u; dt -= u; if (dt <= 0) return 0; }
    if (this.slowT > 0) { this.slowT -= dt; return dt * this.slowK; } return dt;
  }
  get frozen() { return this.stop > 0 || this.held > 0; }
  freeze(s: number) { if (!this.calm || s > .3) this.stop = Math.max(this.stop, s); }
  /** ferma tutto per s secondi veri (entrata in scena di una super) */
  hold(s: number) { this.held = Math.max(this.held, s); }
  slow(k: number, s: number) { this.slowK = k; this.slowT = s; }
  /** i bersagli restano immobili, il personaggio no */
  haltFoes(s: number) { this.foeStop = Math.max(this.foeStop, s); }
  get foesHalted() { return this.foeStop > 0; }
  dark(a: number, s: number, tint = 0x0d0c0f) { this.dimTo = a; this.dimT = s; this.dimTint = tint; }
  look(x: number | null, z: number, s: number, y: number | null = null) { this.cam = { x, y, z, t: s }; }
  shake(v: number) { if (this.vol === 1) game.shake(v); }
  /** abbassa la musica fino a k per s secondi */
  duck(k: number, s: number) { if (this.vol === 1) game.audio.duck(k, s); }
  sfx(n: Sfx, v = 1, p = 1, x = this.me?.x ?? 0) { if (this.muteT > 0) { v *= .1; p *= .7; } if (this.vol > 0) game.audio.play(n, v * this.vol, clamp((x - this.view.x - this.view.w / 2) / this.view.w * 1.6, -1, 1), p); }
  /** battute trascorse: quelle della musica se suona, altrimenti le stesse sul tempo di gioco */
  get beatT() { return game.audio.beatT ?? this.t * 92 / 60; }
  rnd(a = -1, b = 1) { return a + this.R() * (b - a); }

  // ================================================================= ricerca dei bersagli
  get live() { return this.foes.filter(f => f.alive); }
  box(x0: number, x1: number, y0 = -9e3, y1 = 9e3) { const [a, b] = x0 < x1 ? [x0, x1] : [x1, x0]; return this.live.filter(f => f.x + f.w * .8 > a && f.x - f.w * .8 < b && f.y - f.h * f.scale < y1 && f.y > y0); }
  circle(x: number, y: number, r: number) { return this.live.filter(f => { const dx = Math.max(0, Math.abs(f.x - x) - f.w * .7), dy = y < f.y - f.h ? f.y - f.h - y : y > f.y ? y - f.y : 0; return dx * dx + dy * dy < r * r; }); }
  /** dal più vicino al più lontano; dir = solo da quel lato */
  near(x: number, range = 9e3, dir = 0) { return this.live.filter(f => !f.small && Math.abs(f.x - x) < range && (!dir || (f.x - x) * dir > -20)).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)); }
  /** quota del pavimento (o di un ripiano appena attraversato) sotto x */
  floor(x: number, y0: number, y1: number) { let g = this.G; for (const s of this.lvl?.solids ?? []) if (x > s.x0 && x < s.x1 && y0 <= s.y0 + 1 && y1 >= s.y0 - 1 && s.y0 < g) g = s.y0; return g; }
  /** verso chi guarda un bersaglio: chi l'ha ingannato, se c'è */
  target(f: Foe): P2 { return f.has('lure') && this.lure ? this.lure : this.me ? { x: this.me.x, y: this.me.y } : { x: 0, y: 0 }; }

  // ================================================================= colpi
  hit(f: Foe, b: Blow): number {
    if (!f.alive) return 0; const K = KIND[b.kind ?? 'punch'], dir = b.dir ?? (Math.sign(f.x - (b.x ?? this.me.x)) || this.me.facing);
    if (f.prop) { const m = this.me, at = b.at ?? { x: clamp(m.x + m.facing * 92, f.x - f.w, f.x + f.w), y: clamp(m.y - 112, f.y - f.h + 10, f.y - 10) }; f.struck(b.dmg, dir, { ...b, at }); this.impact(at.x, at.y, b.kind ?? 'punch', .16, dir); this.freeze(.02); this.sfx(K.sfx, .5, 1.1, at.x); return b.dmg; }
    const pow = b.raw ? 1 : this.kit.power(f, b), fr = f.frail(b), n = Math.max(1, Math.round(b.dmg * pow * fr)), crit = !!b.crit || this.kit.wasCrit, heavy = clamp(n / 42, .1, 1.2);
    this.kit.wasCrit = false; f.struck(n, dir, b); this.dealt += Math.min(n, 999); this.log.push({ t: this.t, n, f: f.n, i: b.basic ? 4 : this.kit.cast?.i ?? -1 });
    const at = b.at ?? { x: f.cx - dir * 22, y: f.cy + this.rnd(-14, 14) }; if (!b.hush) this.number(n, f.x, f.y - f.h * f.scale - 24, crit, K.b, '', [-.5, .55, 0, -1, 1][f.shownN++ % 5]);
    if (!b.quiet) { this.impact(at.x, at.y, b.kind ?? 'punch', heavy * (crit ? 1.35 : 1), dir); this.freeze(b.stop ?? clamp(.012 + n * .0032, .02, .16)); this.sfx(K.sfx, .55 + heavy * .5, 1.12 - heavy * .24, f.x); if (n >= 18) this.shake(clamp(n / 90, .16, .55)); }
    if (!b.raw) this.kit.landed(f, n, b); return n;
  }
  /** se c'è qualcuno da colpire, gli oggetti della stanza non contano; se no, risponde soltanto il più vicino al colpo */
  first(list: Foe[]) { if (!list.some(f => f.prop)) return list; const v = list.filter(f => !f.prop); if (v.length) return v; const x = this.me.x + this.me.facing * 80, d = (f: Foe) => Math.max(0, Math.abs(f.x - x) - f.w); return [list.reduce((a, b) => d(b) < d(a) ? b : a)]; }
  /** colpisce tutti quelli dell'elenco; restituisce quanti */
  strike(list: Foe[], b: Blow | ((f: Foe) => Blow)) { let n = 0; for (const f of this.first(list)) if (this.hit(f, typeof b === 'function' ? b(f) : b) > 0) n++; return n; }

  /** scena dell'impatto: stella spigolosa, schegge nel verso del colpo, anello */
  impact(x: number, y: number, kind: Kind, pow = .5, dir = 0) {
    const K = KIND[kind], g = new Graphics(), r = 40 + 95 * pow, seed = Math.floor(this.R() * 999); g.position.set(x, y); g.rotation = this.rnd(0, TAU);
    this.fx.timed(g, .1 + .09 * pow, q => { g.clear(); const k = .55 + .6 * ease.out3(q), a = 1 - q * q; starburst(g, r * k, 9, seed, K.b, .9 * a); starburst(g, r * k * .62, 9, seed + 3, K.a, a); if (q > .35) { g.circle(0, 0, r * k * .5 * smooth((q - .35) / .5)).cut(); } }, true);
    const S = shapes(), n = 4 + Math.round(pow * 9); for (let i = 0; i < n; i++) { const a = dir ? (dir > 0 ? 0 : Math.PI) + this.rnd(-.95, .95) : this.rnd(0, TAU), v = this.rnd(160, 620) * (.6 + pow * .6); this.fx.emit({ tex: i % 3 ? S.tri : S.shard, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, g: 1000, drag: 2.2, life: this.rnd(.22, .5), r: a, vr: this.rnd(-14, 14), s0: this.rnd(.08, .2) * (1 + pow * .4), s1: 0, tint: i % 2 ? K.a : K.b }); }
    if (pow > .3) this.fx.emit({ tex: S.ring, x, y, s0: .1, s1: r / 95, life: .26, tint: K.b, a0: .8, a1: 0, hold: 0 });
  }
  number(n: number, x: number, y: number, crit = false, tint = COL.cream, sign = '', lane = this.rnd(-.5, .5)) {
    const c = digits(sign + n, crit ? 0xffd27a : mixTint(tint, 0xf3eadc, .55)), k = (crit ? .9 : .5 + clamp(n / 60) * .28) * clamp(game.ui, 1, 1.25); x += lane * 46; y += Math.abs(lane) * 14; this.said = this.said.filter(o => this.t - o.t < o.T && this.t >= o.t); const wide = (sign + n).length * 19 * k; for (let i = 0; i < 5 && this.said.some(o => Math.abs(o.x - x) < o.w + wide && Math.abs(o.y - y) < o.h); i++) y -= 44; this.said.push({ x, y, t: this.t, w: wide, h: 40, T: .3 }); c.position.set(x, y); const dx = lane * 52; let t = 0; this.nums.addChild(c); c.scale.set(k);
    this.live2.push({ c, up: dt => { t += dt; const q = t / (crit ? .95 : .7), p = ease.outBack(clamp(t / .16), crit ? 3 : 2); c.scale.set(k * p * (1 - .25 * smooth((q - .7) / .3))); c.position.set(x + dx * ease.out3(clamp(q)), y - 52 * ease.out3(clamp(q * 1.2)) + 30 * q * q); c.alpha = 1 - smooth((q - .62) / .38); return q < 1; } });
  }
  /** dove sono appena usciti gli altri numeri, per non scriverci sopra */
  private said: { x: number; y: number; t: number; w: number; h: number; T: number }[] = [];
  private live2: { c: Container; up: (dt: number) => boolean }[] = [];

  /** secondi di tregua dopo un colpo subìto (0 = nessuna, come in sala formazione) e quanti ne restano */
  /** stanza senza audio: suoni lontani e niente «!» sopra chi sta per attaccare */ muteT = 0; grace = 0; graceT = 0; /** chi se l'è cavata: conta i colpi presi e quelli schivati per il riepilogo */ taken = 0; dodged = 0;
  /** che cosa succede quando finisce la Pazienza. Se manca, una pausa caffè e si ricomincia: è così in sala formazione */ defeat: (() => void) | null = null;
  /** colpisce chi si comanda, se non è protetto. Durante lo scatto non lo prende nessuno */
  hurt(dmg: number, x: number, s?: Shot, o: { kx?: number; ky?: number } = {}) {
    const m = this.me, k = this.kit; if (k.hp <= 0 || this.graceT > 0) return false; if (m.dashing) { if (this.t - this.slipT > .4) this.dodged++; this.slipT = this.t; return false; }
    const v = k.guard(Math.round(dmg), x, s); if (v <= 0) return false; k.hp = Math.max(0, k.hp - v); const d = Math.sign(m.x - x) || 1; if (!m.doing) { m.vx += d * (o.kx ?? 190); if (o.ky) { m.vy = -o.ky; m.grounded = false; } } m.kick(-1.6); m.flinch(d, clamp(v / 14, .5, 1.2)); k.flash = 1; this.taken++; this.graceT = this.grace; this.number(Math.max(1, Math.round(v)), m.x, m.y - 236, false, 0xd0705c, '-'); this.sfx('thud', .5, 1.3); this.shake(clamp(v / 50, .2, .45)); if (this.grace) this.freeze(.05); if (k.hp <= 0) k.tired(); return true;
  }
  private slipT = -9;
  /** un morso, una testata, un'onda a terra: prende chi si comanda se sta nel riquadro */
  bite(x0: number, x1: number, y0: number, y1: number, dmg: number, from: number, o: { kx?: number; ky?: number } = {}) { const m = this.me, [a, b] = x0 < x1 ? [x0, x1] : [x1, x0]; return m.x + 26 > a && m.x - 26 < b && m.y - 186 < y1 && m.y > y0 && this.hurt(dmg, from, undefined, o); }
  /** quanti possono attaccare insieme, e quanto passa almeno fra un attacco e l'altro: si resta in tanti, ma uno per volta */
  turns = 2; pause = .45; private lastAtk = -9;
  /** chiede il permesso di attaccare */
  may(f: Foe) { if (!this.foesFight || this.kit.hp <= 0 || this.t - this.lastAtk < this.pause || this.foes.filter(o => o !== f && o.striking).length >= this.turns) return false; this.lastAtk = this.t; return true; }

  // ================================================================= proiettili
  shoot(d: ShotDef) { const s = new Shot(d); this.shots.push(s); this.front.addChild(d.c); return s; }
  /** pallina di carta del misirizzi: parabola che arriva dove sta mirando */
  lob(f: Foe) {
    const p = this.target(f), T = clamp(Math.abs(p.x - f.x) / 720, .5, 1), x = f.x + f.aim * 34, y = f.y - 170, g = 1500, wild = f.has('drunk'), tx = wild ? f.x + this.rnd(-500, 500) : p.x, c = piece('foe', 'ball', 1.1); this.sfx('flip', .5, 1.1, f.x);
    this.shoot({ x, y, vx: (tx - x) / T, vy: (p.y - 110 - y - .5 * g * T * T) / T, g, r: 18, dmg: 8, life: 4, c, spin: 9 * f.aim, wild, from: f, blow: { kind: 'paper', kx: 200 } });
  }
  /** rimanda indietro un proiettile: chi l'ha tirato lo riceve */
  reflect(s: Shot, k = 1.5, mul = 2) { const f = s.d.from; s.mine = true; s.seen.clear(); s.dmg = s.dmg * mul; s.t = 0; const tx = f?.alive ? f.x : s.x - Math.sign(s.vx) * 600, ty = f?.alive ? f.y - 100 : s.y; const d = Math.hypot(tx - s.x, ty - s.y) || 1, v = Math.max(900, Math.hypot(s.vx, s.vy) * k); s.vx = (tx - s.x) / d * v; s.vy = (ty - s.y) / d * v; (s.d as any).g = 0; }
  popShot(s: Shot, tint = 0xcfc4ba) { s.dead = true; this.fx.sparks(s.x, s.y, 5, tint, .5); }
  private stepShots(dt: number) {
    for (const s of this.shots) {
      const d = s.d; s.t += dt; s.vy += (d.g ?? 0) * dt; s.x += s.vx * dt; s.y += s.vy * dt; d.up?.(s, dt); if (s.dead) continue; if (s.t > (d.life ?? 3)) { s.dead = true; d.end?.(s); continue; }
      if (!d.free) { const fl = this.floor(s.x, s.y - s.vy * dt, s.y + d.r), [l, r] = this.bounds, max = d.bounce ?? 0; let b = false; if (s.y + d.r > fl && s.vy > 0) { s.y = fl - d.r; s.vy *= -.82; b = true; } if (s.x < l + d.r && s.vx < 0 || s.x > r - d.r && s.vx > 0) { s.vx *= -1; b = true; } if (b) { if (s.bounces++ >= max) { s.dead = true; d.end?.(s); this.fx.dust(s.x, s.y + d.r, 0, 2, .5); continue; } this.sfx('tock', .5, 1, s.x); this.fx.dust(s.x, s.y + d.r, 0, 2, .5); } }
      if (s.mine || d.wild) for (const f of this.live) if (f !== d.from || s.mine) { if (s.seen.has(f) || Math.abs(f.x - s.x) > f.w + d.r || s.y - d.r > f.y || s.y + d.r < f.y - f.h * f.scale) continue; s.seen.add(f); if (d.hit?.(s, f) === false) continue; if (s.dmg > 0) this.hit(f, { dmg: s.dmg, dir: Math.sign(s.vx) || 1, at: { x: s.x, y: s.y }, ...d.blow }); if (!d.pierce) { s.dead = true; d.end?.(s); break; } }
      if (s.dead || s.mine) continue; const L = this.lure; if (L && Math.abs(L.x - s.x) < 40 + d.r && s.y > L.y - 220 && s.y < L.y + 10 && s.t > .15) { L.hurt(s); this.popShot(s); continue; }
      const m = this.me; if (Math.abs(m.x - s.x) < 34 + d.r && s.y > m.y - 214 && s.y < m.y + 6) { if (this.hurt(s.dmg, s.x - s.vx, s)) { s.d.got?.(s); this.popShot(s); } else if (!s.mine && this.kit.eats) this.popShot(s); }
    }
    for (const s of this.shots) if (s.dead && !s.d.c.destroyed) s.d.c.destroy({ children: true }); this.shots = this.shots.filter(s => !s.dead);
  }

  // ================================================================= passo fisso e fotogramma
  step(dt: number) { this.t += dt; this.graceT -= dt; if (this.muteT > 0) this.muteT -= dt; if (this.foeStop > 0) this.foeStop -= dt; else for (const f of [...this.foes]) f.step(dt); if (this.foeStop <= 0) this.stepShots(dt); }
  /** real = secondi veri, dt = secondi di gioco */
  animate(real: number, dt: number) {
    const frozen = this.frozen; for (const f of this.foes) f.draw(frozen ? 0 : this.foeStop > 0 ? 0 : dt, frozen); for (const s of this.shots) { s.d.c.position.set(s.x, s.y); if (s.d.spin) s.d.c.rotation += s.d.spin * dt; }
    for (const t of [...this.things]) { const d = t.real ? real : dt; if (!t.dead) { t.t += d; if (t.up(d, t.t) === false) t.dead = true; } if (t.dead) { t.c.destroy({ children: true }); this.things.splice(this.things.indexOf(t), 1); } }
    for (const o of [...this.live2]) if (!o.up(real)) { if (!o.c.destroyed) o.c.destroy({ children: true }); this.live2.splice(this.live2.indexOf(o), 1); }
    this.fx.update(Math.max(dt, real * .14)); this.bars.clear(); for (const f of this.foes) f.bar(this.bars);
    if (this.dimT > 0) this.dimT -= dt; else this.dimTo = 0; this.dim = damp(this.dim, this.dimTo, 9, real); this.veil.tint = this.dimTint; this.veil.alpha = this.dim; const v = this.view; this.veil.position.set(v.x - 80, v.y - 80); this.veil.width = v.w + 160; this.veil.height = v.h + 160;
    if (this.cam) { this.cam.t -= dt; if (this.cam.t <= 0) this.cam = null; }
  }

  // ================================================================= cose che vivono nel mondo
  /** up riceve i secondi passati e l'età; se restituisce falso l'oggetto sparisce. real = ignora il fermo immagine */
  add(c: Container, layer: LayerName, up: (dt: number, t: number) => unknown, real = false) { this[layer].addChild(c); const t = new Thing(c, up, real); this.things.push(t); up(0, 0); return t; }
  /** nasconde quello che di c sta sotto il pavimento: serve a chi sale da terra o ci sprofonda */
  above(c: Container, extra = 5) { const m = new Graphics().rect(-9e3, -9e3, 2.4e4, 9e3 + this.G + extra).fill(0xffffff); this.world.addChild(m); c.mask = m; c.once('destroyed', () => m.destroy()); return c; }
  /** fra s secondi di gioco */
  later(s: number, f: () => void) { let d = false; return this.add(new Container(), 'back', (_, t) => { if (t >= s && !d) { d = true; f(); } return !d; }); }
  /** disegno rifatto a ogni fotogramma per T secondi; q = avanzamento */
  paint(T: number, layer: LayerName, f: (g: Graphics, q: number, t: number) => void, real = false) { const g = new Graphics(); return this.add(g, layer, (_, t) => { g.clear(); if (t >= T) return false; f(g, clamp(t / T), t); }, real); }
  /** scia attaccata a un punto per T secondi, dopo `wait` */
  smear(at: () => P2 | null, T: number, o: { w?: number; tint?: number; life?: number; core?: number; layer?: LayerName; wait?: number } = {}) { const r = new Ribbon(o.w ?? 17, o.tint ?? 0xd9a85c, o.life ?? .11, o.core); return this.add(r.g, o.layer ?? 'front', (dt, t) => { t -= o.wait ?? 0; if (t < 0) return; if (t < T) { const p = at(); if (p && dt > 0) r.push(p.x, p.y); } else r.on = false; return r.draw(dt) || t < T; }); }
  /** mezzaluna di un fendente */
  slash(x: number, y: number, r: number, a0: number, a1: number, o: { w?: number; tint?: number; core?: number; T?: number; flat?: number; layer?: LayerName; rot?: number } = {}) { return this.paint(o.T ?? .24, o.layer ?? 'front', (g, q) => { g.position.set(x, y); g.rotation = o.rot ?? 0; crescent(g, r, a0, a1, o.w ?? 26, q, o.tint ?? 0xd9a85c, o.core ?? 0xf3eadc, o.flat ?? 1); }); }
  /** parola che piomba in scena */
  word(s: string, x: number, y: number, o: { size?: number; color?: number; rot?: number; T?: number; rise?: number; ui?: boolean; layer?: LayerName; back?: number; real?: boolean } = {}) {
    const c = new Container(), k = clamp(game.ui, 1, 1.3), t = txt(s, { size: (o.size ?? 60) * k, font: o.ui ? UI : GOTH, bold: true, color: o.color ?? COL.white, anchor: [.5, .5], shadow: .9 }), T = o.T ?? .9; c.addChild(t); if ((o.layer ?? 'front') === 'front') { const v = this.view, w = t.width / 2 + 14; if (x > v.x && x < v.x + v.w && w * 2 < v.w) x = clamp(x, v.x + w, v.x + v.w - w); } // chi parla si vede: anche le parole, tutte intere
    c.position.set(x, y); c.rotation = o.rot ?? this.rnd(-.07, .07); if ((o.layer ?? 'front') === 'front') this.said.push({ x, y: y - (o.rise ?? 36) * .6, t: this.t, w: t.width / 2, h: 26 + t.height * .36, T: T * .7 });
    return this.add(c, o.layer ?? 'front', (_, u) => { const q = u / T; if (q >= 1) return false; const p = u < .1 ? lerp(1.9, .92, ease.out3(u / .1)) : u < .2 ? lerp(.92, 1, smooth((u - .1) / .1)) : 1; c.scale.set(p); c.alpha = clamp(u / .05) * (1 - smooth((q - .72) / .28)); c.y = y - (o.rise ?? 36) * ease.out3(q); }, o.real);
  }
  /** linee cinetiche che convergono su un punto dello schermo */
  rush(x: number, y: number, T: number, tint = 0xf3eadc, n = 26) { const R = rng(Math.floor(this.t * 60)), L = Array.from({ length: n }, () => [R() * TAU, .55 + R() * .5, 5 + R() * 13, R()] as const); return this.paint(T, 'over', (g, q) => { const W = game.W, a = 1 - q; for (const [h, r, w, s] of L) { const d0 = Math.max(W, VH) * (r + .12 * ((q * 3 + s) % 1)), d1 = d0 + 620, c = Math.cos(h), e = Math.sin(h); g.poly([x + c * d0, y + e * d0, x + c * d1 - e * w, y + e * d1 + c * w, x + c * d1 + e * w, y + e * d1 - c * w]).fill({ color: tint, alpha: .3 * a }); } }, true); }
  /** lampo a tutto schermo, breve e mai del tutto bianco */
  flashScreen(tint: number, a = .5, T = .22) { if (this.calm) return; this.paint(T, 'over', (g, q) => g.rect(0, 0, game.W, VH).fill({ color: tint, alpha: a * (1 - q) * (1 - q) }), true); }

  /** ENTRATA IN SCENA: fascia diagonale con il ritratto e il nome della super, a tempo fermo */
  cutIn(name: string, accent: number, sub: string) {
    const T = .92, W = game.W, c = new Container(), a = this.me, d = a.facing, band = new Graphics(), lines = new Graphics(), mask = new Graphics(), box = new Container(), rig = new Rig(a.texture, ATLAS[a.id], RIGS[a.id]), pose = zeroPose();
    const cx = W / 2 - d * W * .27, y0 = 290, y1 = 740, sl = 70 * d; this.hold(T - .1); this.sfx('super', 1); rig.mesh.scale.set(2.8 * d, 2.8); rig.turn(40); copyPose(pose, rig.rest); pose.legs = 'ref'; const head = rig.point('head', [RIGS[a.id].neck[0], RIGS[a.id].neck[1] - 42]);
    box.addChild(band, lines, rig.mesh); box.mask = mask; const t1 = txt(name, { size: 150, font: GOTH, color: COL.white, anchor: [.5, .5], shadow: .9 }), t2 = txt(sub, { size: 42, italic: true, color: accent, anchor: [.5, .5], shadow: .9 }), room = W * .5; t1.scale.set(Math.min(1, room / t1.width)); const veil = new Graphics().rect(0, 0, W, VH).fill(0x0d0c0f), edge = new Graphics(); c.addChild(veil, box, mask, edge, t1, t2); const R = rng(9), L = Array.from({ length: 22 }, () => [R(), R(), .5 + R() * 1.4, 2 + R() * 6]);
    this.add(c, 'over', (dt, t) => {
      const q = t / T; if (q >= 1) return false; const op = ease.out5(clamp(t / .16)), cl = ease.in3(clamp((t - T + .16) / .16)), h = op * (1 - cl), m = (y0 + y1) / 2, a0 = lerp(m, y0, h), a1 = lerp(m, y1, h), P = [-20, a0 + sl, W + 20, a0 - sl, W + 20, a1 - sl * .6, -20, a1 + sl * .6]; veil.alpha = .62 * h; mask.clear().poly(P).fill(0xffffff); band.clear().poly(P).fill(mixTint(accent, 0x17151a, .78)).poly([-20, a0 + sl, W + 20, a0 - sl, W + 20, lerp(a0, a1, .2) - sl, -20, lerp(a0, a1, .12) + sl]).fill({ color: accent, alpha: .16 });
      lines.clear(); for (const [u, v, s, w] of L) { const x = ((u * W + t * 2600 * s * -d) % (W + 500) + W + 500) % (W + 500) - 250, y = lerp(y0 - 40, y1 + 40, v) + sl * (1 - 2 * x / W); lines.poly([x - 200 * s, y, x, y - w * .5, x + 200 * s, y, x, y + w * .5]).fill({ color: accent, alpha: .3 }); }
      edge.clear().poly([-20, a0 + sl, W + 20, a0 - sl, W + 20, a0 - sl - 6, -20, a0 + sl - 9]).fill(0xf3eadc).poly([-20, a1 + sl * .6, W + 20, a1 - sl * .6, W + 20, a1 - sl * .6 + 8, -20, a1 + sl * .6 + 5]).fill(accent); edge.alpha = h;
      const x = cx - d * lerp(520, 0, ease.out4(clamp((t - .04) / .26))) + d * 26 * t; rig.wind = -500; rig.vx = 260; pose.tor = lerp(6, 1, clamp(t / .5)); rig.solve(pose, dt); rig.mesh.position.set(x - head[0] * 2.8 * d, m + 70 - head[1] * 2.8);
      const tx = W / 2 + d * W * .165, k = ease.outBack(clamp((t - .1) / .2), 1.4); t1.position.set(tx + d * lerp(380, 0, ease.out4(clamp((t - .08) / .28))) - d * 40 * t, m - 22); t1.alpha = clamp((t - .08) / .08) * (1 - cl); t1.rotation = -.045 * d; t1.scale.set(Math.min(1, room / (t1.width / t1.scale.x)) * lerp(1.15, 1, k)); t2.position.set(tx + d * 8 - d * 60 * t, m + 92); t2.rotation = -.045 * d; t2.alpha = clamp((t - .2) / .12) * (1 - cl);
    }, true);
  }
}

// ------------------------------------------------------------------ numeri: cifre gotiche disegnate una volta sola
const GLYPH = new Map<string, Texture>();
function glyph(ch: string) {
  let t = GLYPH.get(ch); if (t) return t; const c = document.createElement('canvas'); c.width = 76; c.height = 104; const g = c.getContext('2d')!; g.font = `600 92px "${GOTH}", serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = 13; g.strokeStyle = '#17151a'; g.strokeText(ch, 38, 78); g.fillStyle = '#fff'; g.fillText(ch, 38, 78); t = Texture.from(c); GLYPH.set(ch, t); return t;
}
export function digits(s: string, tint: number) { const c = new Container(), step = 40; [...s].forEach((ch, i) => { const q = new Sprite(glyph(ch)); q.anchor.set(.5); q.x = (i - (s.length - 1) / 2) * step; q.tint = tint; c.addChild(q); }); return c; }
export const mixTint = (a: number, b: number, t: number) => { const f = (s: number) => Math.round(lerp(a >> s & 255, b >> s & 255, t)) << s; return f(16) | f(8) | f(0); };
