import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { Actor, Cmd, Level, NO_CMD, Solid } from '../characters/actor';
import { hero } from '../characters/roster';
import { loadArt } from '../characters/skills/art';
import { KITS, needs } from '../characters/skills';
import { Arena } from '../combat/arena';
import { Foe } from '../combat/foe';
import { Kit } from '../combat/kit';
import { Scene, VH, game } from '../engine/app';
import { characterTexture } from '../engine/assets';
import type { Btn } from '../engine/input';
import { clamp, damp } from '../engine/math';
import { Pause, Voice } from '../ui/pause';
import { Dials } from '../ui/dials';
import { COL, txt } from '../ui/ui';

/** SALA FORMAZIONE: tre misirizzi, un proiettore e nessuna fretta. Qui si provano le abilità. */
const G = 880, WIDTH = 3200, STEP = 1 / 120, HOMES: [number, 'still' | 'fight'][] = [[1420, 'still'], [1700, 'fight'], [2080, 'still']];
export interface GymOpts { id: string; onSwitch: (id: string) => void; onHub: (id: string) => void }
export async function makeGym(o: GymOpts): Promise<Scene> { const [tex] = await Promise.all([characterTexture(o.id), loadArt('foe'), loadArt(o.id), ...needs(o.id).map(n => characterTexture(n))]); return new Gym(o, tex); }

const BTN: Btn[] = ['a1', 'a2', 'a3', 'ult'];
class Gym implements Scene {
  readonly name = 'gym'; readonly root = new Container(); private cam = new Container(); private room = new Container(); private hud = new Container();
  readonly A: Arena; readonly me: Actor; readonly k: Kit; readonly kit = true; private lvl: Level; private dials: Dials; private pause: Pause; private acc = 0; private jumpP = false; private dashP = false; private W = 1920; private x = 0; private y = 0; private z = 1; private live = false; private note = txt('', { size: 28, color: COL.pale, shadow: .9, anchor: [1, 1] });

  constructor(private o: GymOpts, tex: Texture) {
    this.A = new Arena(G, [90, WIDTH - 90]); const A = this.A; this.me = new Actor(o.id, tex, A.fx); this.k = new Kit(this.me, A, KITS[o.id]);
    const s = (x0: number, x1: number, y0: number, oneWay = false): Solid => ({ x0, x1, y0, y1: oneWay ? y0 + 24 : G + 300, oneWay }); this.lvl = { left: 90, right: WIDTH - 90, solids: [s(-500, WIDTH + 500, G), s(2560, 2960, 650, true), s(420, 760, 650, true)] };
    A.join(this.me, this.k, this.lvl); HOMES.forEach(([x, k], i) => A.addFoe(new Foe(A, x, k, i + 1))); this.me.setPos(900, G); this.me.onEvent = (e, p) => { const w = this.me.mv.par.weight; if (e === 'step') game.audio.play('step', .55 + w * .6, 0, 1 - w * .3); else if (e === 'land') game.audio.play('land', .35 + p * .6, 0, 1.15 - w * .45); else game.audio.play(e as 'jump', .8, 0); };
    this.paintRoom(); this.cam.addChild(this.room, A.world); this.root.addChild(this.cam, A.over, this.hud); this.dials = new Dials(this.k);
    const voices: Voice[] = [{ label: () => 'Riprendi', act: () => this.pause.toggle(false) }, { label: () => 'Cambia personaggio', act: () => { this.pause.toggle(false); this.live = false; this.o.onSwitch(this.o.id); } }, { label: () => "Torna nell'atrio", act: () => { this.pause.toggle(false); this.live = false; this.o.onHub(this.o.id); } }, { label: () => `Audio: ${game.audio.muted ? 'spento' : 'acceso'}`, act: () => { game.audio.unlock(); game.toggleMute(); } }, { label: () => 'Schermo intero', act: () => game.fullscreen() }]; this.pause = new Pause(voices);
    this.hud.addChild(this.dials.c, this.note, this.pause.c); this.device(); game.audio.setRoom('hub'); this.x = this.target();
  }
  private paintRoom() { const g = new Graphics().rect(-400, -900, WIDTH + 800, 1800).fill(0x2a262d).rect(-400, G, WIDTH + 800, 700).fill(0x17151a).rect(-400, G, WIDTH + 800, 5).fill(0xcfc4ba); for (const s of this.lvl.solids.slice(1)) g.rect(s.x0, s.y0, s.x1 - s.x0, 18).fill(0x47414a).rect(s.x0, s.y0, s.x1 - s.x0, 4).fill(0xdfd2c7); this.room.addChild(g); void Sprite; }
  destroy() { game.audio.setRoom('menu'); this.k.stop(true); this.A.destroy(); this.me.destroy(); this.root.destroy({ children: true }); }
  snapshot() { return { id: this.o.id }; }
  ready() { this.live = true; }
  get pad() { return this.live && !this.pause.on; }
  device() { this.dials.device(); this.pause.build(); this.pause.layout(this.W); this.hint(); }
  private hint() { this.note.text = game.input.device === 'touch' ? hero(this.o.id).name : `T  ricariche ${this.k.quick ? 'veloci' : 'normali'}`; }
  layout(W: number) { this.W = W; this.dials.layout(W); this.note.position.set(W - 40, VH - 30); this.note.scale.set(game.ui); this.pause.layout(W); this.x = this.target(); }
  private target() { const m = this.me, w = this.W; return clamp(m.x + m.facing * 150 + m.vx * .12 - w / 2, 0, WIDTH - w); }

  update(dt: number) {
    const I = game.input, m = this.me, A = this.A, k = this.k; this.pause.update(dt); if (this.pause.on) return; const free = this.live;
    if (free) { if (I.hit('pause')) { this.pause.toggle(true); I.eat(); return; } if (I.hit('opt')) { k.quick = !k.quick; if (k.quick) for (let i = 0; i < 4; i++) k.cds[i] = Math.min(k.cds[i], .3); A.sfx('tick'); this.hint(); } BTN.forEach((b, i) => { if (I.hit(b)) k.press(i); }); if (I.hit('jump')) this.jumpP = true; if (I.hit('dash')) this.dashP = true; }
    const cmd: Cmd = free ? { x: I.axis, down: I.held('down'), jump: I.held('jump'), jumpP: false, dashP: false } : NO_CMD, sim = A.rate(dt); this.acc += sim;
    while (this.acc >= STEP) { this.acc -= STEP; m.step(STEP, k.step(STEP, { ...cmd, jumpP: this.jumpP, dashP: this.dashP }), this.lvl); A.step(STEP); this.jumpP = this.dashP = false; }
    m.animate(sim, this.acc / STEP); k.animate(dt); A.animate(dt, sim);
    // telecamera: segue chi si comanda, ma una super può chiederle di guardare altrove
    const c = A.cam, tz = c ? c.z : 1; this.z = damp(this.z, tz, 6, dt); const w = this.W / this.z, tx = c && c.x !== null ? clamp(c.x - w / 2, 0, Math.max(0, WIDTH - w)) : clamp(this.target() + (this.W - w) / 2, 0, Math.max(0, WIDTH - w)); this.x = damp(this.x, tx, c ? 7 : 5, dt); this.y = damp(this.y, c && c.y !== null ? c.y : clamp((430 - m.y) * .7, 0, 210), 5, dt);
    const px = Math.round(this.x * 4) / 4, oy = VH - (VH - 200) * this.z - 200 * 1; this.cam.scale.set(this.z); this.cam.position.set(-px * this.z, this.y + (G + 200) * (1 - this.z) + oy * 0); A.view = { x: px, y: -this.cam.y / this.z, w, h: VH / this.z };
    this.dials.update(dt);
  }
  /** per prove e misure */
  get info() { return { x: Math.round(this.me.x), y: Math.round(this.me.y), state: this.me.state, cast: this.k.cast?.i ?? -1, cds: this.k.cds.map(v => Math.round(v * 100) / 100), hp: this.k.hp, dealt: this.A.dealt, foes: this.A.foes.map(f => ({ x: Math.round(f.x), y: Math.round(f.y), hp: f.hp, st: [...f.st.keys()], ko: f.ko > 0, gone: f.gone })), shots: this.A.shots.length }; }
}
