import { Graphics } from 'pixi.js';
import type { Actor, Cmd, Doing } from '../characters/actor';
import type { Ctx } from '../characters/clips';
import { hero } from '../characters/roster';
import { clamp, damp } from '../engine/math';
import type { Pose } from '../rig/pose';
import type { BoneName, V2 } from '../rig/rig';
import type { Basic } from '../characters/skills/basic';
import type { Arena, Blow, Shot } from './arena';
import type { Foe } from './foe';

/**
 * KIT: tre abilità e una super, ciascuna con la sua ricarica, più la regola propria del personaggio.
 * Un'abilità è fatta di dati (nome, ricarica, durata), di una posa in funzione del tempo e di eventi.
 */
export interface Skill {
  name: string; cd: number; T: number;               // nome, ricarica e durata del gesto in secondi
  text: string;                                      // che cosa fa, in una frase
  icon(g: Graphics): void;                           // disegno del quadrante, dentro un cerchio di raggio 40
  clip(p: Pose, c: Ctx, k: Cast): void;              // posa; c.t = secondi, c.q = 0..1
  cancel?: number;                                   // da quando si può interrompere con scatto, salto o un'altra abilità
  move?: number; grav?: number;                      // quanto ci si muove e quanto si pesa durante il gesto
  safe?: [number, number]; blend?: number;           // finestra in cui nulla fa male; passaggio dalla posa precedente
  at?: [number, (k: Cast) => void][];                // eventi: [secondi, cosa succede], in qualsiasi ordine
  start?(k: Cast): void; tick?(k: Cast, dt: number): void; end?(k: Cast, cut: boolean): void;
  again?(k: Kit): boolean;                           // ripremuta durante la ricarica: vero se ha fatto qualcosa
  aim?: number;                                      // si gira da solo verso un bersaglio entro questa distanza, se davanti non c'è nessuno
  dodge?(k: Cast, x: number, s?: Shot): void;        // qualcosa è arrivato durante la finestra "safe"
  more?(k: Kit): boolean;                            // c'è qualcosa da fare ripremendo? (il quadrante lampeggia)
}
export interface KitDef {
  id: string; verb: string; rule: string; ruleText: string; accent: number; line: string;   // line: frase della super nell'entrata in scena
  skills: [Skill, Skill, Skill, Skill];
  /** attacco base: mosse che si concatenano, senza ricarica (vedi characters/skills/basic.ts) */ basic: Basic;
  meter(g: Graphics, k: Kit, t: number): void;       // indicatore della regola, in un riquadro 220 x 44
  /** segni della regola nel mondo (a terra o attorno a chi si comanda), dietro ai personaggi; e quelli davanti */
  aura?(g: Graphics, k: Kit, t: number): void; veil?(g: Graphics, k: Kit, t: number): void;
  init?(k: Kit): void; step?(k: Kit, dt: number): void; cast?(k: Kit, i: number): void;
  power?(k: Kit, f: Foe, b: Blow): number;           // moltiplicatore del danno
  landed?(k: Kit, f: Foe, n: number, b: Blow): void;
  rate?(k: Kit, i: number): number;                  // velocità delle ricariche
  guard?(k: Kit, dmg: number, x: number, s?: Shot): number | undefined;
  /** passo di simulazione per le misure: quale abilità userebbe chi gioca bene (-1 = nessuna) */
  plan?(k: Kit): number;
}

/** Un'abilità in corso. È anche il "gesto" che governa il corpo (Doing). */
export class Cast implements Doing {
  t = 0; T: number; move: number; grav: number; vx: number | null = null; vy: number | null = null; readonly blend?: number; dir: number; private n = 0; private readonly ev: [number, (k: Cast) => void][];
  /** memoria libera dell'abilità */
  readonly d: Record<string, any> = {};
  constructor(readonly s: Skill, readonly i: number, readonly kit: Kit) { this.T = s.T; this.move = s.move ?? 0; this.grav = s.grav ?? 1; this.blend = s.blend; this.dir = kit.a.facing; this.ev = [...(s.at ?? [])].sort((a, b) => a[0] - b[0]); }
  get a() { return this.kit.a; } get A() { return this.kit.A; } get q() { return clamp(this.t / this.T); }
  clip(p: Pose, c: Ctx) { this.s.clip(p, c, this); }
  /** punto del disegno (coordinate della tavola) attaccato a un osso, nel mondo */
  pt(bone: BoneName, v: V2) { const q = this.a.at(bone, v); return { x: this.a.view.x + q.x, y: this.a.view.y + q.y }; }
  /** bersagli in un riquadro davanti: da -back a reach, alto h */
  front(reach: number, h = 230, back = 30, low = 20) { const a = this.a; return this.A.box(a.x - this.dir * back, a.x + this.dir * reach, a.y - h, a.y + low); }
  get safe() { const w = this.s.safe; return !!w && this.t >= w[0] && this.t <= w[1]; }
  step(dt: number) { this.t += dt; const e = this.ev; while (this.n < e.length && this.t >= e[this.n][0]) e[this.n++][1](this); this.s.tick?.(this, dt); }
}

export class Kit {
  readonly cds = [0, 0, 0, 0]; readonly full = [1, 1, 1, 1]; /** abilità sotto lucchetto: per quanti secondi ancora */ readonly locks = [0, 0, 0, 0]; cast: Cast | null = null; hp = 100; flash = 0; wasCrit = false; eats = false;
  /** memoria della regola e delle abilità */
  readonly m: Record<string, any> = {};
  /** attacco base: a che mossa siamo, per quanto si può ancora concatenare, quante in aria; `hold` = tasto tenuto */ chain = 0; private chainT = 0; air = 0; hold = false; bashes = 0;
  /** prova libera: ricariche quasi istantanee */
  quick = false; ax = 0; private want = -1; private wantT = 0; private holdDash = 0; private holdJump = 0; safeT = 0; uses = [0, 0, 0, 0]; readyT = [0, 0, 0, 0]; pressT = [0, 0, 0, 0]; readonly accent: number; private aura = new Graphics(); private front = new Graphics();
  constructor(readonly a: Actor, readonly A: Arena, readonly def: KitDef) { this.accent = def.accent; A.world.addChildAt(this.aura, 3); A.world.addChildAt(this.front, A.world.children.length - 2); def.init?.(this); def.skills.forEach((s, i) => { this.full[i] = s.cd; }); }

  ready(i: number) { return this.cds[i] <= 0 && this.locks[i] <= 0; }
  /** mosse dell'attacco base già concatenate: 0 = si ricomincia dalla prima */
  get combo() { return this.cast?.i === 4 || this.chainT > 0 ? this.chain : 0; }
  /** 1 = pronta */
  charge(i: number) { return 1 - clamp(this.cds[i] / this.full[i]); }
  cut(i: number, s: number) { this.cds[i] = Math.max(0, this.cds[i] - s); }
  heal(n: number) { const v = Math.min(n, 100 - this.hp); this.hp += v; this.A.number(Math.round(n), this.a.x, this.a.y - 236, false, 0xa6c48e, '+'); this.A.sfx('chime', .5, 1.2); }
  tired() { if (this.A.defeat) { this.A.defeat(); return; } this.hp = 100; this.A.word('Pausa caffè!', this.a.x, this.a.y - 280, { size: 54 }); }
  guard(dmg: number, x: number, s?: Shot) { const c = this.cast; if (c?.safe) { c.s.dodge?.(c, x, s); return 0; } if (this.safeT > 0) return 0; const v = this.def.guard?.(this, dmg, x, s); return v ?? dmg; }
  power(f: Foe, b: Blow) { return this.def.power?.(this, f, b) ?? 1; }
  landed(f: Foe, n: number, b: Blow) { if (b.basic) this.cut(3, Math.min(.5, n * .015)); else if (this.cast?.i !== 3) this.cut(3, Math.min(1.5, n * .03)); this.def.landed?.(this, f, n, b); }

  /** quante volte si è premuto qualcosa: serve a divincolarsi */ taps = 0;
  /** battuta (con la virgola) dell'ultima pressione: serve a chi deve andare a tempo */
  pressB = 0;
  /** 0..2 le abilità, 3 la super, 4 l'attacco base */
  press(i: number) { this.taps++; if (i < 4) { this.pressB = this.A.beatT; this.pressT[i] = 1; } this.want = i; this.wantT = i < 4 ? .22 : .3; }
  private bash() {
    const B = this.def.basic.moves, far = Math.max(240, this.def.basic.far ?? 0), a = this.a, i = this.chainT > 0 ? this.chain % B.length : 0; if (this.ax) a.look(this.ax); else { const f = this.A.near(a.x, far)[0]; if (f && !this.A.near(a.x, far, a.facing).length) a.look(f.x - a.x); }
    this.air++; this.bashes++; const c = this.act(B[i], 4); this.chain = i + 1; this.chainT = c.T + .3;
  }
  start(i: number) {
    const s = this.def.skills[i]; this.stop(true); this.uses[i]++; this.full[i] = s.cd; this.cds[i] = this.quick ? Math.min(s.cd, i === 3 ? 1.6 : .5) : s.cd; this.def.cast?.(this, i);
    if (s.aim && !this.ax) { const a = this.a, f = this.A.near(a.x, s.aim)[0]; if (f && !this.A.near(a.x, s.aim, a.facing).length) a.look(f.x - a.x); }
    const c = this.cast = new Cast(s, i, this); this.a.begin(c); if (i === 3) this.A.cutIn(s.name, this.accent, this.def.line); s.start?.(c); return c;
  }
  /** gesto fuori elenco (una volée, un colpo di ritorno): si anima come un'abilità ma non ha una ricarica sua */
  act(s: Skill, i: number) { this.stop(true); const c = this.cast = new Cast(s, i, this); this.a.begin(c); s.start?.(c); return c; }
  stop(cut: boolean) { const c = this.cast; if (!c) return; this.cast = null; this.a.heavy = false; if (this.a.doing === c) this.a.doing = null; c.s.end?.(c, cut); }

  /** un passo di fisica: restituisce i comandi che restano al personaggio */
  step(dt: number, cmd: Cmd): Cmd {
    const c = this.cast; this.ax = Math.abs(cmd.x) > .2 ? Math.sign(cmd.x) : 0; for (let i = 0; i < 4; i++) { this.locks[i] = Math.max(0, this.locks[i] - dt); const was = this.cds[i]; if (was > 0) { this.cds[i] = Math.max(0, was - dt * (this.def.rate?.(this, i) ?? 1)); if (this.cds[i] <= 0) { this.readyT[i] = 1; this.A.sfx(i === 3 ? 'readyBig' : 'ready', i === 3 ? .8 : .35); } } }
    this.safeT -= dt; this.flash = Math.max(0, this.flash - dt * 5); this.def.step?.(this, dt); this.wantT -= dt; if (cmd.dashP) { this.holdDash = .16; this.taps++; } if (cmd.jumpP) { this.holdJump = .16; this.taps++; } this.holdDash -= dt; this.holdJump -= dt;
    const free = !c || c.t >= (c.s.cancel ?? c.T * .62), soft = free || c?.i === 4; this.chainT -= dt; if (this.a.grounded) this.air = 0; if (this.hold && this.want < 0) { this.want = 4; this.wantT = .02; }
    if (this.want === 4 && this.wantT > 0) { if (free) { this.want = -1; this.bash(); return { ...cmd, dashP: false, jumpP: false }; } }
    else if (this.want >= 0 && this.wantT > 0) { const i = this.want, s = this.def.skills[i]; if (this.ready(i)) { if (soft) { this.want = -1; this.start(i); return { ...cmd, dashP: false, jumpP: false }; } } else if (s.again && s.again(this)) this.want = -1; else if (free) { this.want = -1; this.A.sfx('no', .4, 1.3); this.pressT[i] = -1; } } else this.want = -1;
    if (c && this.cast === c) {
      if (soft && c.i !== 3 && (this.holdDash > 0 || this.holdJump > 0)) { const o = { ...cmd, dashP: this.holdDash > 0, jumpP: this.holdJump > 0 }; this.holdDash = this.holdJump = 0; this.stop(true); return o; }
      c.step(dt); if (c.t >= c.T && this.cast === c) this.stop(false); return { ...cmd, dashP: false, jumpP: false };
    }
    this.holdDash = this.holdJump = 0; return cmd;
  }
  animate(dt: number) {
    const t = this.A.t; if (this.def.aura) { this.aura.clear(); this.def.aura(this.aura, this, t); } if (this.def.veil) { this.front.clear(); this.def.veil(this.front, this, t); }
    const u = this.a.rig.uniforms.uFlash; if (this.flash > 0 || this.m.wasFlash) { u[0] = .75; u[1] = .3; u[2] = .25; u[3] = this.flash * .55; this.m.wasFlash = this.flash > 0; }
    for (let i = 0; i < 4; i++) { this.readyT[i] = Math.max(0, this.readyT[i] - dt * 1.6); this.pressT[i] = damp(this.pressT[i], 0, 9, dt); }
  }
}
export const heroName = (id: string) => hero(id).name;
