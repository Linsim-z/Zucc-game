import { Container, Graphics, Texture } from 'pixi.js';
import { Actor, Cmd, Level, NO_CMD } from '../characters/actor';
import { KITS, needs } from '../characters/skills';
import { loadArt } from '../characters/skills/art';
import { Arena } from '../combat/arena';
import { Dummy } from '../combat/dummy';
import { Kit } from '../combat/kit';
import { VH, game } from '../engine/app';
import { characterTexture } from '../engine/assets';
import { clamp, damp } from '../engine/math';
import { HORIZON, Props } from '../fx/diorama';
import LAY from './gym.layout.json';
import { Room, loadRoom } from './gym.room';

/**
 * PROVINO: un personaggio recita l'attacco base e le sue abilità da solo, su due bersagli. Lo usa il monitor del menu di selezione.
 * È lo stesso motore della sala formazione, muto e senza tasti: qui sotto c'è il copione di ogni mossa.
 */
interface Take {
  d: number; T: number;                              // distanza dal primo bersaglio e durata della scena
  press?: [number, number][]; auto?: number;         // tasti: [secondi, abilità]; oppure "premila quando conviene" (a tempo, al rimbalzo…)
  foe?: number;                                      // quando il primo bersaglio tira la pallina di carta
  walk?: [number, number, number]; hp?: number;      // cammina: da, a, verso; Pazienza di partenza
  set?(k: Kit, run: (s: number) => void): void;      // prepara la regola del personaggio; run = lascia passare del tempo, a telecamera spenta
}
const hire = (n: number) => (k: Kit, run: (s: number) => void) => { for (let i = 0; i < n; i++) { k.press(0); run(.8); k.cds[0] = 0; } }, S0 = .35;
const TAKES: Record<string, [Take, Take, Take, Take]> = {
  tacmar: [{ d: 160, T: 2.2 }, { d: 330, T: 2.9, foe: .15, press: [[.42, 1], [.98, 0]] }, { d: 180, T: 3.2, press: [[S0, 2], [1.2, 0]] }, { d: 240, T: 6.2 }],
  sarluc: [{ d: 455, T: 2.1 }, { d: 700, T: 3, walk: [.1, 1.05, 1], press: [[1.25, 1]] }, { d: 330, T: 3.2, press: [[S0, 2], [1.35, 0]] }, { d: 330, T: 5.3 }],
  bardal: [{ d: 380, T: 3, auto: 0 }, { d: 300, T: 2.8, foe: .1, press: [[.36, 1]] }, { d: 240, T: 3.8, hp: 45 }, { d: 330, T: 6.2 }],
  madste: [{ d: 260, T: 2.2 }, { d: 330, T: 2.9 }, { d: 440, T: 4, foe: .25, press: [[.3, 2], [1.6, 1]] }, { d: 330, T: 6 }],
  capfra: [{ d: 330, T: 4, press: [[S0, 0], [1.1, 0]] }, { d: 380, T: 3, set: hire(2) }, { d: 330, T: 3.8, set: hire(1) }, { d: 300, T: 7 }],
  cicgiu: [{ d: 300, T: 3, foe: .1, press: [[.34, 0]], set: k => { k.m.calm = 3; } }, { d: 250, T: 3.2, set: k => { k.m.calm = 3; } }, { d: 380, T: 2.8 }, { d: 260, T: 5.6 }],
  linsim: [{ d: 330, T: 3.4, foe: .75, press: [[S0, 0], [1.9, 0]] }, { d: 330, T: 3 }, { d: 200, T: 3.6 }, { d: 330, T: 7 }],
  becale: [{ d: 150, T: 2.3 }, { d: 260, T: 2.4 }, { d: 270, T: 3, set: k => { k.m.tasso = 3; } }, { d: 300, T: 6.4 }],
  benmir: [{ d: 150, T: 3, auto: 0 }, { d: 300, T: 3, auto: 1 }, { d: 180, T: 4, auto: 2 }, { d: 260, T: 5.6 }],
  fraiva: [{ d: 320, T: 2.8 }, { d: 430, T: 2.8 }, { d: 160, T: 3.4 }, { d: 260, T: 5.8 }],
};
/** l'attacco base è lo stesso copione per tutti: tasto tenuto, due giri di tre mosse. Chi ha un proiettile parte da lontano */
export const BASIC = 4; const jabs = (far?: number): Take => far ? { d: Math.min(far * .72, 390), T: 3.2 } : { d: 128, T: 2.9 };
const G = LAY.ground, STEP = 1 / 120, EDGE = [420, 2700] as const, FOES = LAY.foes.slice(0, 2);
export const kitOf = (id: string) => KITS[id];

export async function makeReel(id: string): Promise<Reel> {
  const [tex, props] = await Promise.all([characterTexture(id), loadRoom(), loadArt('foe'), loadArt(id), ...needs(id).map(n => characterTexture(n))]); return new Reel(id, tex, props);
}

export class Reel {
  /** schermo in miniatura: dentro ha le stesse misure del gioco (larghezza game.W, altezza 1080) */
  readonly c = new Container(); private cam = new Container(); private icon = new Graphics(); readonly A: Arena; readonly me: Actor; readonly k: Kit; private lvl: Level; private room: Room; private i = 0; private t = 0; private n = 0; private shot = false; private acc = 0; private x = 0; private z = 1;
  constructor(readonly id: string, tex: Texture, props: Props) {
    const A = this.A = new Arena(G, [EDGE[0], EDGE[1]]); A.vol = 0; A.foesFight = false; this.me = new Actor(id, tex, A.fx); this.me.autoFlair = false; this.k = new Kit(this.me, A, KITS[id]); this.lvl = { left: EDGE[0], right: EDGE[1], solids: [{ x0: -500, x1: 4000, y0: G, y1: G + 300 }] };
    A.join(this.me, this.k, this.lvl); FOES.forEach((x, i) => A.addFoe(new Dummy(A, x, 'still', i + 1))); this.room = new Room(this.cam, props, null); this.room.d.plane(1).addChild(A.world); this.icon.position.set(0, 140); this.icon.scale.set(1.35); this.room.board.addChild(this.icon); this.c.addChild(this.cam, A.over);
  }
  get skill() { return this.i === BASIC ? this.k.def.basic : this.k.def.skills[this.i]; }
  private take(i = this.i) { return i === BASIC ? jabs(this.k.def.basic.far) : TAKES[this.id][i]; }
  /** a che punto è la scena, 0..1 */
  get q() { return clamp(this.t / this.take().T); }
  get done() { return this.t >= this.take().T; }
  /** vol = volume dei suoni: zero quando va da solo, poco quando l'ha chiesto chi gioca */
  play(i: number, vol = 0) {
    this.A.vol = 0; const { k, A, me } = this, s = this.take(i); this.i = i; k.hold = false; this.t = this.n = this.acc = 0; this.shot = false; k.stop(true); A.clear(); k.cds.fill(0); k.hp = s.hp ?? 100; k.def.init?.(k); for (const f of A.foes) f.reset(); me.vx = me.vy = 0; me.setPos(FOES[0] - s.d, G); me.face(1); this.icon.clear(); this.skill.icon(this.icon);
    s.set?.(k, t => { for (let u = 0; u < t; u += 1 / 60) this.sim(1 / 60, NO_CMD); k.stop(true); me.setPos(FOES[0] - s.d, G); }); for (const f of A.foes) f.reset(); if (s.auto !== undefined) k.cds.forEach((_, j) => { k.cds[j] = j === i ? 0 : 99; }); this.z = 1; this.x = this.aim(); this.sim(1 / 60, NO_CMD); A.vol = vol;
  }
  private aim() { const f = this.A.near(this.me.x, 900)[0]?.x ?? FOES[0]; return (this.me.x + clamp(f, this.me.x - 420, this.me.x + 420)) / 2 - game.W / 2; }
  private sim(dt: number, cmd: Cmd) { const { A, k, me } = this, s = A.rate(dt); this.acc += s; while (this.acc >= STEP) { this.acc -= STEP; me.step(STEP, k.step(STEP, cmd), this.lvl); A.step(STEP); } me.animate(s, this.acc / STEP); k.animate(dt); A.animate(dt, s); }
  /** w, h = misure del monitor */
  update(dt: number, w: number, h: number) {
    const s = this.take(), { A, k } = this, P = s.press ?? (s.auto === undefined && this.i !== BASIC ? [[S0, this.i] as [number, number]] : []); this.t += dt; if (this.i === BASIC) k.hold = this.t > S0 && this.t < s.T - .75; while (this.n < P.length && this.t >= P[this.n][0]) { const i = P[this.n++][1]; if (!k.def.skills[i].more?.(k)) k.cds[i] = 0; k.press(i); }
    if (s.auto !== undefined && this.t > S0 && !k.cast && k.def.plan?.(k) === s.auto) k.press(s.auto); if (s.foe !== undefined && !this.shot && this.t >= s.foe) { this.shot = true; const f = A.foes[0]; f.aim = -1; f.tilt.kick(-300); A.lob(f); }
    const v = s.walk && this.t > s.walk[0] && this.t < s.walk[1] ? s.walk[2] : 0; this.sim(dt, v ? { ...NO_CMD, x: v } : NO_CMD);
    // le super si vedono a schermo intero, le abilità da vicino
    const W = game.W, wide = this.i === 3, q = wide ? Math.max(w / W, h / VH) : .5, c = A.cam; this.c.scale.set(q); this.c.position.set((w - W * q) / 2, wide ? (h - VH * q) / 2 : h - (G + 66) * q);
    this.z = damp(this.z, c ? c.z : 1, 6, dt); const z = this.z; this.x = damp(this.x, c && c.x !== null ? c.x - W / z / 2 : this.aim() + (W - W / z) / 2, 6, dt); const top = VH * (1 - z); A.view = { x: this.x, y: -top / z, w: W / z, h: VH / z }; this.room.update(dt, this.x + W / z / 2, (top - HORIZON * (1 - z)) / z, W, z, null);
  }
  destroy() { this.k.stop(true); this.A.destroy(); this.me.destroy(); this.room.destroy(); this.c.destroy({ children: true }); }
}
