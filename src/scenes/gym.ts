import { Container, Texture } from 'pixi.js';
import { Actor, Cmd, Level, NO_CMD, Solid } from '../characters/actor';
import { loadArt } from '../characters/skills/art';
import { KITS, needs } from '../characters/skills';
import { Arena } from '../combat/arena';
import { Foe } from '../combat/foe';
import { Kit } from '../combat/kit';
import { Scene, VH, game } from '../engine/app';
import { characterTexture, loadTexture } from '../engine/assets';
import type { Btn } from '../engine/input';
import { clamp, damp, ease } from '../engine/math';
import { Dials } from '../ui/dials';
import { Pause, PauseHint, Voice } from '../ui/pause';
import { Card } from '../ui/talk';
import { COL, tip, txt } from '../ui/ui';
import LAY from './gym.layout.json';
import { MIDS, Room, WALLS } from './gym.room';

/** SALA FORMAZIONE: tre misirizzi, un proiettore e nessuna fretta. Qui si provano le abilità. */
const G = LAY.ground, WIDTH = LAY.width, STEP = 1 / 120, BTN: Btn[] = ['a1', 'a2', 'a3', 'ult'], EDGE = [110, WIDTH - 100] as const;
export interface GymOpts { id: string; onSwitch: (id: string) => void; onHub: (id: string) => void }
export async function makeGym(o: GymOpts): Promise<Scene> {
  const room = Promise.all([...WALLS, ...MIDS].map(async n => [n, await loadTexture(`./assets/gym/${n}.webp`)] as const)); const [tex, rt] = await Promise.all([characterTexture(o.id), room, loadArt('foe'), loadArt(o.id), ...needs(o.id).map(n => characterTexture(n))]);
  return new Gym(o, tex, Object.fromEntries(rt as (readonly [string, Texture])[]));
}
let visited = false;

class Gym implements Scene {
  readonly name = 'gym'; readonly kit = true; readonly root = new Container(); private cam = new Container(); private hud = new Container(); readonly A: Arena; readonly me: Actor; readonly k: Kit; private room: Room; private lvl: Level; private dials: Dials; private pause: Pause; private card = new Card(); private menu = new PauseHint(() => this.pause.toggle(true)); private door = new Container(); private pop = 0; private note = txt('', { size: 28, color: COL.pale, shadow: .9, anchor: [1, 1] });
  private acc = 0; private jumpP = false; private dashP = false; private W = 1920; private x = 0; private y = 0; private z = 1; private t = 0; private live = false;

  constructor(private o: GymOpts, tex: Texture, room: Record<string, Texture>) {
    const A = this.A = new Arena(G, [EDGE[0], EDGE[1]]); this.me = new Actor(o.id, tex, A.fx); this.k = new Kit(this.me, A, KITS[o.id]);
    const top = (s: { x0: number; x1: number; y0: number }): Solid => ({ ...s, y1: s.y0 + 24, oneWay: true }); this.lvl = { left: EDGE[0], right: EDGE[1], solids: [{ x0: -500, x1: WIDTH + 500, y0: G, y1: G + 300 }, ...LAY.solids.map(top)] };
    A.join(this.me, this.k, this.lvl); LAY.foes.forEach((x, i) => A.addFoe(new Foe(A, x, i === 1 ? 'fight' : 'still', i + 1))); this.me.setPos(900, G); this.me.onEvent = (e, p) => { const w = this.me.mv.par.weight; if (e === 'step') game.audio.play('step', .55 + w * .6, 0, 1 - w * .3); else if (e === 'land') game.audio.play('land', .35 + p * .6, 0, 1.15 - w * .45); else game.audio.play(e as 'jump', .8, 0); };
    this.room = new Room(room, this.k); this.door.position.set(LAY.door.x, G - 500); this.door.eventMode = 'static'; this.door.cursor = 'pointer'; this.door.on('pointertap', () => this.leave()); this.cam.addChild(this.room.c, A.world, this.door); this.root.addChild(this.cam, A.over, this.hud); this.dials = new Dials(this.k);
    const quit = (f: (id: string) => void) => () => { this.pause.toggle(false); this.live = false; f(o.id); }, voices: Voice[] = [{ label: () => 'Riprendi', act: () => this.pause.toggle(false) }, { label: () => 'Cambia personaggio', act: quit(o.onSwitch) }, { label: () => "Torna nell'atrio", act: quit(o.onHub) }, { label: () => `Audio: ${game.audio.muted ? 'spento' : 'acceso'}`, act: () => { game.audio.unlock(); game.toggleMute(); } }, { label: () => 'Schermo intero', act: () => game.fullscreen() }]; this.pause = new Pause(voices);
    this.note.eventMode = 'static'; this.note.cursor = 'pointer'; this.note.on('pointertap', () => this.hurry()); this.hud.addChild(this.card.c, this.menu.c, this.dials.c, this.note, this.pause.c); this.device(); game.audio.setRoom('hub'); this.x = this.target();
  }
  destroy() { game.audio.setRoom('menu'); this.k.stop(true); this.A.destroy(); this.me.destroy(); this.root.destroy({ children: true }); }
  snapshot() { return { id: this.o.id }; }
  ready() { this.live = true; if (!visited) { visited = true; this.card.show('Sala formazione', 'Tre bersagli, nessun voto finale.', 2.8); } }
  get pad() { return this.live && !this.pause.on; }
  private get near() { return this.live && !this.k.cast && this.me.grounded && this.me.y > G - 60 && Math.abs(this.me.x - LAY.door.x) < 110; }
  private leave() { if (!this.near) return; this.live = false; game.audio.play('pick'); this.o.onHub(this.o.id); }
  /** ricariche veloci, per provare e riprovare la stessa mossa */
  private hurry() { const k = this.k; k.quick = !k.quick; if (k.quick) for (let i = 0; i < 4; i++) k.cds[i] = Math.min(k.cds[i], .3); this.A.sfx('tick'); this.hint(); }
  private hint() { this.note.text = `${game.input.device === 'touch' ? 'Tocca qui' : game.input.device === 'pad' ? 'SELECT' : 'T'}: ricariche ${this.k.quick ? 'veloci' : 'normali'}`; }
  device() { this.dials.device(); this.room.slides.device(); this.pause.build(); this.pause.layout(this.W); this.menu.build(); this.menu.layout(this.W); this.door.removeChildren().forEach(c => c.destroy({ children: true })); this.door.addChild(tip("Torna nell'atrio", game.input.device)); this.hint(); this.place(); }
  private place() { const t = game.input.device === 'touch'; this.note.anchor.set(1, t ? 0 : 1); this.note.position.set(this.W - (t ? 200 * game.ui : 40), t ? 40 : VH - 30); this.note.scale.set(game.ui); }
  layout(W: number) { this.W = W; this.dials.layout(W); this.room.layout(W); this.card.c.position.set(W / 2, 360); this.pause.layout(W); this.menu.layout(W); this.place(); this.x = this.target(); }
  private target() { const m = this.me, w = this.W; return clamp(m.x + m.facing * 150 + m.vx * .12 - w / 2, 0, WIDTH - w); }

  update(dt: number) {
    const I = game.input, m = this.me, A = this.A, k = this.k; this.t += dt; this.pause.update(dt); if (this.pause.on) return;
    if (this.live) { if (I.hit('pause')) { this.pause.toggle(true); I.eat(); return; } if (I.hit('opt')) this.hurry(); if (I.hit('use') && this.near) { I.eat(); this.leave(); return; } BTN.forEach((b, i) => { if (I.hit(b)) k.press(i); }); if (I.hit('jump')) this.jumpP = true; if (I.hit('dash')) this.dashP = true; }
    const cmd: Cmd = this.live ? { x: I.axis, down: I.held('down'), jump: I.held('jump'), jumpP: false, dashP: false } : NO_CMD, sim = A.rate(dt); this.acc += sim;
    while (this.acc >= STEP) { this.acc -= STEP; m.step(STEP, k.step(STEP, { ...cmd, jumpP: this.jumpP, dashP: this.dashP }), this.lvl); A.step(STEP); this.jumpP = this.dashP = false; }
    m.animate(sim, this.acc / STEP); k.animate(dt); A.animate(dt, sim);
    // telecamera: segue chi si comanda, ma una super può chiederle di guardare altrove
    const c = A.cam; this.z = damp(this.z, c ? c.z : 1, 6, dt); const z = this.z, w = this.W / z, far = Math.max(0, WIDTH - w), tx = c && c.x !== null ? c.x - w / 2 : this.target() + (this.W - w) / 2; this.x = damp(this.x, clamp(tx, 0, far), c ? 7 : 5, dt); this.y = damp(this.y, c && c.y !== null ? c.y : clamp((430 - m.y) * .7, 0, 210), 5, dt);
    const px = Math.round(this.x * 4) / 4; this.cam.scale.set(z); this.cam.position.set(-px * z, this.y + VH * (1 - z)); A.view = { x: px, y: -this.cam.y / z, w, h: VH / z };
    this.room.update(dt, px, k, A.dealt); this.dials.update(dt); this.card.update(dt);
    const on = this.near; this.pop = clamp(this.pop + dt / .17 * (on ? 1 : -1.4)); this.door.visible = this.pop > 0; this.door.scale.set((on ? ease.outBack(this.pop, 1.6) : this.pop) * game.ui); this.door.alpha = clamp(this.pop * 2); this.door.y = G - 500 + Math.sin(this.t * 3) * 3;
  }
  /** per prove e misure */
  get info() { return { x: Math.round(this.me.x), y: Math.round(this.me.y), state: this.me.state, cast: this.k.cast?.i ?? -1, cds: this.k.cds.map(v => Math.round(v * 100) / 100), hp: this.k.hp, dealt: this.A.dealt, slide: this.room.slides.index, near: this.near, foes: this.A.foes.map(f => ({ x: Math.round(f.x), y: Math.round(f.y), hp: f.hp, st: [...f.st.keys()], ko: f.ko > 0, gone: f.gone })), shots: this.A.shots.length }; }
}
