import { Container, Texture } from 'pixi.js';
import { Actor, Cmd, Level, NO_CMD, Solid } from '../characters/actor';
import { loadArt } from '../characters/skills/art';
import { KITS, needs } from '../characters/skills';
import { Arena } from '../combat/arena';
import { Dummy } from '../combat/dummy';
import type { Foe } from '../combat/foe';
import { Kit } from '../combat/kit';
import { Scene, VH, game } from '../engine/app';
import { characterTexture } from '../engine/assets';
import type { Btn } from '../engine/input';
import { clamp, damp, ease } from '../engine/math';
import { HORIZON, Props } from '../fx/diorama';
import { Dials } from '../ui/dials';
import { Nudge } from '../ui/nudge';
import { Pause, PauseHint, Voice } from '../ui/pause';
import { Shelf } from '../ui/shelf';
import { COL, tip, txt } from '../ui/ui';
import LAY from './gym.layout.json';
import { Room, Sheet, loadRoom } from './gym.room';

/**
 * SALA FORMAZIONE: tre misirizzi, un proiettore e nessuna fretta. Qui si provano le abilità.
 * Con `foe` è una SFIDA: ci si arriva dal Registro («Affronta»), al posto dei misirizzi c'è quella creatura, che attacca sul serio.
 * Quando se ne va torna dopo un momento; chi finisce la Pazienza si prende una pausa caffè e ricomincia.
 */
const G = LAY.ground, WIDTH = LAY.width, STEP = 1 / 120, BTN: Btn[] = ['a1', 'a2', 'a3', 'ult'], EDGE = [110, WIDTH - 100] as const;
export interface GymOpts { id: string; /** creatura da affrontare (gli id del Registro) */ foe?: string; onSwitch: (id: string) => void; onHub: (id: string) => void; onGym: (id: string, foe?: string) => void }
/** chi si affronta: la scheda da proiettare e come farne arrivare uno */
interface Rival { sheet: Sheet; make: (A: Arena, x: number) => Foe[]; free: () => void }
async function rival(id: string): Promise<Rival | null> {
  const [{ FOES, sheetsOf }, { dropFoes, holdFoes }, { FAMILIES }] = await Promise.all([import('../foes'), import('../foes/art'), import('../ui/registry.text')]), all = FAMILIES.flatMap(f => f.list), no = all.findIndex(o => o.id === id), e = all[no]; if (!FOES[id] || !e) return null;
  const crowd = id === 'priority' ? ['numb'] : []; /* da sola si spegne: le serve qualcuno a cui mettere fretta */ await holdFoes('sala', sheetsOf([id, ...crowd])); const n = id === 'postits' ? 5 : 1; return { sheet: { name: e.name, kind: e.kind, alfa: !!e.alfa, no: no + 1, rows: [e.trick ?? e.hit, e.weak] }, free: () => dropFoes('sala'), make: (A, x) => [...Array.from({ length: n }, (_, i) => FOES[id](A, x + (i - (n - 1) / 2) * 120, i)), ...crowd.map((k, i) => FOES[k](A, x - 170 - i * 120, i))] };
}
export async function makeGym(o: GymOpts): Promise<Scene> {
  const [tex, props, foe] = await Promise.all([characterTexture(o.id), loadRoom(), o.foe ? rival(o.foe) : null, loadArt('foe'), loadArt(o.id), ...needs(o.id).map(n => characterTexture(n))]);
  return new Gym(o, tex, props, foe);
}
let visited = false;

class Gym implements Scene {
  readonly name = 'gym'; readonly kit = true; readonly root = new Container(); private cam = new Container(); private hud = new Container(); readonly A: Arena; readonly me: Actor; readonly k: Kit; private room: Room; private lvl: Level; private dials: Dials; private nudge: Nudge; private pause: Pause; private shelf = new Shelf(this.hud, foe => this.quit(id => this.o.onGym(id, foe))); private due = 0; private menu = new PauseHint(() => this.pause.toggle(true)); private door = new Container(); private pop = 0; private note = txt('', { size: 28, color: COL.pale, shadow: .9, anchor: [1, 1] });
  private acc = 0; private jumpP = false; private dashP = false; private W = 1920; private x = 0; private y = 0; private z = 1; private t = 0; private live = false;

  constructor(private o: GymOpts, tex: Texture, props: Props, private foe: Rival | null) {
    const A = this.A = new Arena(G, [EDGE[0], EDGE[1]]); this.me = new Actor(o.id, tex, A.fx); this.k = new Kit(this.me, A, KITS[o.id]);
    const top = (s: { x0: number; x1: number; y0: number }): Solid => ({ ...s, y1: s.y0 + 24, oneWay: true }); this.lvl = { left: EDGE[0], right: EDGE[1], solids: [{ x0: -500, x1: WIDTH + 500, y0: G, y1: G + 300 }, ...LAY.solids.map(top)] };
    A.join(this.me, this.k, this.lvl); if (foe) A.grace = .8; else LAY.foes.forEach((x, i) => A.addFoe(new Dummy(A, x, i === 1 ? 'fight' : 'still', i + 1))); this.me.setPos(900, G); this.me.onEvent = (e, p) => { const w = this.me.mv.par.weight; if (e === 'step') game.audio.play('step', .55 + w * .6, 0, 1 - w * .3); else if (e === 'land') { this.room.d.gust(this.me.x, 26 * p); game.audio.play('land', .35 + p * .6, 0, 1.15 - w * .45); } else game.audio.play(e as 'jump', .8, 0); };
    this.room = new Room(this.cam, props, this.k, !visited, foe?.sheet); this.room.d.plane(1).addChild(A.world); this.door.position.set(LAY.door.x, G - 500); this.door.eventMode = 'static'; this.door.cursor = 'pointer'; this.door.on('pointertap', () => this.leave()); this.cam.addChild(this.door); this.root.addChild(this.cam, A.over, this.hud); this.dials = new Dials(this.k); this.nudge = new Nudge(this.k);
    const quit = (f: (id: string) => void) => () => this.quit(f), voices: Voice[] = [{ label: () => 'Riprendi', act: () => this.pause.toggle(false) }, { label: () => 'Registro delle Presenze', act: () => { this.pause.toggle(false); this.shelf.open(); } }, ...(foe ? [{ label: () => 'Torna ai manichini', act: quit(id => o.onGym(id)) }] : []), { label: () => 'Cambia personaggio', act: quit(o.onSwitch) }, { label: () => "Torna nell'atrio", act: quit(o.onHub) }, { label: () => `Audio: ${game.audio.muted ? 'spento' : 'acceso'}`, act: () => { game.audio.unlock(); game.toggleMute(); } }, { label: () => 'Schermo intero', act: () => game.fullscreen() }]; this.pause = new Pause(voices);
    this.note.eventMode = 'static'; this.note.cursor = 'pointer'; this.note.on('pointertap', () => this.hurry()); this.hud.addChild(this.menu.c, this.dials.c, this.note, this.pause.c); this.device(); game.audio.setRoom('hub'); this.x = this.target();
  }
  destroy() { game.audio.setRoom('menu'); this.shelf.destroy(); this.k.stop(true); this.A.destroy(); this.foe?.free(); this.me.destroy(); this.root.destroy({ children: true }); }
  snapshot() { return { id: this.o.id, foe: this.o.foe }; }
  ready() { this.live = true; if (this.foe) this.duel(); else visited = true; }
  private quit(f: (id: string) => void) { this.pause.toggle(false); this.live = false; f(this.o.id); }
  /** arriva lei, dalla parte dove c'è più posto */
  private duel() { const A = this.A, x = this.me.x, d = x < WIDTH / 2 ? 1 : -1; for (const f of this.foe!.make(A, clamp(x + d * 760, 420, WIDTH - 420))) { A.addFoe(f); (f as Foe & { arrive?: () => void }).arrive?.(); } this.room.slides!.rival(true); this.due = 0; }
  /** quando se n'è andata, un momento per respirare e poi si ripete */
  private again(dt: number) { if (!this.foe || !this.live || this.A.foes.some(f => !f.prop)) return; if (!this.due) { this.A.sfx('chime', .9, .9); this.room.slides!.rival(false); } this.due += dt; if (this.due > 3.4) this.duel(); }
  get pad() { return this.live && !this.pause.on && !this.shelf.on; }
  private get near() { return this.live && !this.k.cast && this.me.grounded && this.me.y > G - 60 && Math.abs(this.me.x - LAY.door.x) < 110; }
  private leave() { if (!this.near) return; this.live = false; game.audio.play('pick'); this.o.onHub(this.o.id); }
  /** ricariche veloci, per provare e riprovare la stessa mossa */
  private hurry() { const k = this.k; k.quick = !k.quick; if (k.quick) for (let i = 0; i < 4; i++) k.cds[i] = Math.min(k.cds[i], .3); this.A.sfx('tick'); this.hint(); }
  private hint() { this.note.text = `${game.input.device === 'touch' ? 'Tocca qui' : game.input.device === 'pad' ? 'SELECT' : 'T'}: ricariche ${this.k.quick ? 'veloci' : 'normali'}`; }
  device() { this.shelf.device(); this.dials.device(); this.nudge.device(); this.room.slides!.device(); this.pause.build(); this.pause.layout(this.W); this.menu.build(); this.menu.layout(this.W); this.door.removeChildren().forEach(c => c.destroy({ children: true })); this.door.addChild(tip("Torna nell'atrio", game.input.device)); this.hint(); this.place(); }
  private place() { const t = game.input.device === 'touch'; this.note.anchor.set(1, t ? 0 : 1); this.note.position.set(this.W - (t ? 200 * game.ui : 40), t ? 40 : VH - 30); this.note.scale.set(game.ui); }
  layout(W: number) { this.W = W; this.shelf.layout(W); this.dials.layout(W); this.room.layout(W); this.pause.layout(W); this.menu.layout(W); this.place(); this.x = this.target(); }
  private target() { const m = this.me, w = this.W; return clamp(m.x + m.facing * 150 + m.vx * .12 - w / 2, 0, WIDTH - w); }

  update(dt: number) {
    const I = game.input, m = this.me, A = this.A, k = this.k; this.t += dt; this.pause.update(dt); if (this.pause.on) return; if (this.shelf.on) { this.shelf.update(dt); this.cam.visible = this.A.over.visible = !this.shelf.full; return; }
    if (this.live) { if (I.hit('pause')) { this.pause.toggle(true); I.eat(); return; } if (I.hit('opt')) this.hurry(); if (I.hit('use') && this.near) { I.eat(); this.leave(); return; } BTN.forEach((b, i) => { if (I.hit(b)) k.press(i); }); if (I.hit('hit')) k.press(4); k.hold = I.held('hit'); if (I.hit('jump')) this.jumpP = true; if (I.hit('dash')) this.dashP = true; }
    const cmd: Cmd = this.live ? { x: I.axis, down: I.held('down'), jump: I.held('jump'), jumpP: false, dashP: false } : NO_CMD, sim = A.rate(dt); this.acc += sim;
    while (this.acc >= STEP) { this.acc -= STEP; m.step(STEP, k.step(STEP, { ...cmd, jumpP: this.jumpP, dashP: this.dashP }), this.lvl); A.step(STEP); this.jumpP = this.dashP = false; }
    m.animate(sim, this.acc / STEP); k.animate(dt); A.animate(dt, sim); this.again(dt);
    // telecamera: segue chi si comanda, ma una super può chiederle di guardare altrove
    const c = A.cam; this.z = damp(this.z, c ? c.z : 1, 6, dt); const z = this.z, w = this.W / z, far = Math.max(0, WIDTH - w), tx = c && c.x !== null ? c.x - w / 2 : this.target() + (this.W - w) / 2; this.x = damp(this.x, clamp(tx, 0, far), c ? 7 : 5, dt); this.y = damp(this.y, c && c.y !== null ? c.y : clamp((430 - m.y) * .7, 0, 210), 5, dt);
    const px = Math.round(this.x * 4) / 4, top = this.y + VH * (1 - z); A.view = { x: px, y: -top / z, w, h: VH / z };
    this.room.update(dt, px + w / 2, (top - HORIZON * (1 - z)) / z, this.W, z, k, A.dealt, m); this.dials.update(dt); this.nudge.update(dt, this.live && !k.cast);
    const on = this.near; this.pop = clamp(this.pop + dt / .17 * (on ? 1 : -1.4)); this.door.visible = this.pop > 0; this.door.scale.set((on ? ease.outBack(this.pop, 1.6) : this.pop) * game.ui); this.door.alpha = clamp(this.pop * 2); this.door.position.set((LAY.door.x - px) * z, (G - 500) * z + top + Math.sin(this.t * 3) * 3);
  }
  /** per prove e misure */
  get info() { return { x: Math.round(this.me.x), y: Math.round(this.me.y), state: this.me.state, cast: this.k.cast?.i ?? -1, cds: this.k.cds.map(v => Math.round(v * 100) / 100), hp: this.k.hp, dealt: this.A.dealt, slide: this.room.slides!.index, near: this.near, nudge: this.nudge.c.visible, foes: this.A.foes.map(f => ({ x: Math.round(f.x), y: Math.round(f.y), hp: f.hp, st: [...f.st.keys()], ko: f.ko > 0, gone: f.gone })), shots: this.A.shots.length }; }
}
