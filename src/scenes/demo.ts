import { Container, Graphics, Rectangle, Sprite, Texture, TilingSprite } from 'pixi.js';
import { Actor, Cmd, NO_CMD } from '../characters/actor';
import type { Hero } from '../characters/roster';
import { characterTexture, loadTexture } from '../engine/assets';
import { clamp, damp } from '../engine/math';
import { Fx } from '../fx/fx';
import { COL, spr, txt } from '../ui/ui';
import LAY from './hub.layout.json';

/** Il monitor di sorveglianza del menu: il personaggio scelto prova i movimenti nell'atrio, poi le abilità in sala formazione (reel.ts). */
type Reel = import('./reel').Reel; let MOD: Promise<typeof import('./reel')> | null = null;
/** le abilità pesano più di tutto il menu: si caricano per conto loro, mentre si guarda il titolo */
export const reels = () => (MOD ??= import('./reel'));
type Beat = [number, Partial<Cmd> & { flair?: boolean }, string?];
const script = (h: Hero): Beat[] => [
  [0, { x: 1 }, 'Corsa'], [1.25, { x: 1, jump: true, jumpP: true }, 'Salto'], [1.7, { x: 1 }], [2.15, { x: 1 }, 'Corsa'], [2.7, { x: 1, jump: true, jumpP: true }, 'Salto'], [3.04, { x: 1, jump: true, jumpP: true }, `Doppio salto: ${h.djump}`], [3.5, { x: 1 }],
  [4.25, { x: 1, dashP: true }, `Scatto: ${h.dash}`], [4.75, { x: 1 }, 'Corsa'], [5.3, { x: -1 }, 'Frenata'], [5.6, { x: -1 }, 'Corsa'], [6.15, { x: -1, jump: true, jumpP: true }, 'Salto'], [6.5, { x: -1, dashP: true }, `Scatto in aria: ${h.dash}`], [7, { x: -1 }], [7.3, {}, 'Fermo'], [7.75, { down: true }, 'Giù'], [8.4, {}, 'Fermo'], [8.8, { flair: true }, 'Quando nessuno guarda'], [11.7, {}],
];
const END = 11.9, HALF = 5, X0 = 830, FLOOR = LAY.ground, SW = 504, SH = 252, Z = .5;
const lvl = { solids: [{ x0: -1e5, x1: 1e5, y0: FLOOR, y1: FLOOR + 400 }], left: -1e5, right: 1e5 };

export class Demo {
  /** che cosa si vede: -1 = i movimenti, 0..3 = le abilità e la super */ seg = -1; private reel: Reel | null = null; private box = new Container(); private want = -1; private rest = 0; private asked = false; private stay = 0; private second = false; onSeg: (i: number) => void = () => {};
  readonly c = new Container(); private screen = new Container(); private world = new Container(); private wall = new Container(); private mid = new Container(); private spot = new Container(); private noise: TilingSprite; private fx = new Fx();
  private actor: Actor | null = null; private hero: Hero | null = null; private beats: Beat[] = []; private i = 0; private t = 0; private acc = 0; private cmd: Cmd = { ...NO_CMD }; private camX = 0; private camY = 0; private snow = 1; private clock = 0;
  private label = txt('', { size: 25, bold: true, color: COL.white, anchor: [0, 1], shadow: .9 }); private cam = txt('CAM 03  ATRIO', { size: 21, color: COL.white, shadow: .9 }); private rec = new Graphics().circle(0, 0, 6).fill(COL.red); private cache = new Map<string, Actor>();
  constructor(frame: Texture) {
    this.screen.position.set(28, 24); const back = new Graphics().rect(0, 0, SW, SH).fill(0x8d8388), m = new Graphics().rect(0, 0, SW, SH).fill(0xffffff); this.world.scale.set(Z); this.world.addChild(this.wall, this.mid, this.spot);
    this.noise = new TilingSprite({ texture: snowTex(), width: SW, height: SH }); this.noise.tileScale.set(2); const lines = new TilingSprite({ texture: lineTex(), width: SW, height: SH }), shade = spr(shadeTex()); shade.width = SW; shade.height = SH; lines.alpha = .22;
    this.cam.position.set(14, 8); this.rec.position.set(SW - 22, 22); this.label.position.set(14, SH - 8); this.screen.addChild(back, this.world, this.box, this.noise, lines, shade, this.cam, this.rec, this.label, m); this.screen.mask = m; this.screen.boundsArea = new Rectangle(0, 0, SW, SH); this.c.addChild(this.screen, spr(frame, 1 / 1.5)); this.load();
  }
  private async load() {
    try { const [w0, w1, m0, m1] = await Promise.all(['wall-0', 'wall-1', 'mid-0', 'mid-1'].map(n => loadTexture(`./assets/hub/${n}.webp`))); if (this.dead) return; const a = 1 / LAY.layers.wall.scale, b = 1 / LAY.layers.mid.scale; for (const [i, t] of [w0, w1].entries()) { const s = spr(t, a); s.x = i * 2048 * a; this.wall.addChild(s); } for (const [i, t] of [m0, m1].entries()) { const s = spr(t, b); s.x = i * 2048 * b; this.mid.addChild(s); } this.loaded = true; } catch { this.loaded = false; }
  }
  private loaded = false; private dead = false;
  async show(h: Hero) {
    this.hero = h; this.snow = 1; this.reel?.destroy(); this.reel = null; this.asked = false; this.rest = this.stay = 0; this.want = -1; this.set(-1); const tex = await characterTexture(h.id); if (this.dead || this.hero !== h) return; let a = this.cache.get(h.id); if (!a) { a = new Actor(h.id, tex, this.fx); a.autoFlair = false; this.cache.set(h.id, a); } this.actor = a; this.beats = script(h); this.restart();
  }
  /** abilità da far vedere: se l'ha chiesta chi gioca si sente anche, e si ripete due volte */
  play(i: number, asked = true) { this.stay = asked ? 1 : 0; this.set(i); this.snow = 1; if (this.reel) { this.want = -1; this.reel.play(i, asked ? .4 : 0); this.label.text = this.reel.skill.name; } else { this.want = i; this.rest = 9; this.label.text = ''; } }
  private set(i: number) { this.seg = i; this.world.visible = i < 0; this.box.visible = i >= 0; this.cam.text = i < 0 ? 'CAM 03  ATRIO' : 'CAM 07  FORMAZIONE'; this.onSeg(i); }
  private async fetch(h: Hero) { this.asked = true; try { const r = await (await reels()).makeReel(h.id); if (this.dead || this.hero !== h || this.reel) return r.destroy(); this.reel = r; this.box.addChild(r.c); if (this.want >= 0) this.play(this.want); } catch (e) { console.warn('Le abilità non si sono caricate', e); if (this.want >= 0) { this.want = -1; this.set(-1); this.restart(); } } }
  /** a che punto è l'abilità che si sta vedendo */ get q() { return this.seg >= 0 && this.reel ? this.reel.q : 0; }
  /** second = riprende dalla seconda metà dei movimenti, quella dopo le abilità */
  private restart(second = false) { const a = this.actor!; this.second = second; this.i = second ? this.beats.findIndex(b => b[0] > HALF - .3) : 0; this.t = second ? this.beats[this.i][0] : -.35; this.cmd = { ...NO_CMD }; this.fx.clear(); a.vx = a.vy = 0; a.setPos(X0, FLOOR); a.face(1); this.camX = X0 + 40; this.camY = 0; this.snow = 1; this.spot.removeChildren(); this.spot.addChild(this.fx.back, a.view, this.fx.front); this.label.text = ''; }
  update(dt: number) {
    this.clock += dt; this.rec.visible = this.clock % 1.2 < .75; this.snow = Math.max(0, this.snow - dt * (this.snow > .5 ? 3 : 1.6)); const n = this.loaded ? this.snow : .55; this.noise.alpha = clamp(n * 1.3, 0, 1) + .035; this.noise.tilePosition.set(Math.random() * 256, Math.random() * 256);
    this.rest += dt; if (!this.asked && this.hero && this.rest > .35) this.fetch(this.hero);
    if (this.seg >= 0) { const r = this.reel; if (!r) { this.snow = 1; return; } r.update(dt, SW, SH); if (r.done) { if (this.stay > 0) { this.stay--; this.snow = .7; r.play(this.seg, .4); } else if (this.seg < 3) this.play(this.seg + 1, false); else { this.set(-1); this.restart(true); } } return; }
    const a = this.actor; if (!a) return; this.t += dt; if (!this.second && this.t > HALF && this.reel) return this.play(0, false);
    while (this.i < this.beats.length && this.t >= this.beats[this.i][0]) { const [, c, l] = this.beats[this.i++]; this.cmd = { ...NO_CMD, ...c }; if (c.flair) a.playFlair(); if (l !== undefined) this.label.text = l; }
    this.acc += dt; let first = true; while (this.acc >= 1 / 120) { this.acc -= 1 / 120; a.step(1 / 120, first ? this.cmd : { ...this.cmd, jumpP: false, dashP: false }, lvl); if (first) { this.cmd.jumpP = this.cmd.dashP = false; } first = false; }
    a.animate(dt, 1); this.fx.update(dt); if (this.t > END) this.restart();
    this.camX = damp(this.camX, a.x + a.facing * 70 + a.vx * .12, 5, dt); const air = FLOOR - a.y; this.camY = damp(this.camY, clamp(air - 90, 0, 330), 7, dt);
    const w = SW / Z, x = clamp(this.camX - w / 2, 0, 2600), y = FLOOR + 66 - SH / Z - this.camY; this.world.position.set(0, -y * Z); this.mid.x = -x; this.spot.x = -x; this.wall.x = -x * LAY.layers.wall.parallax;
  }
  destroy() { this.dead = true; this.reel?.destroy(); this.fx.clear(); for (const a of this.cache.values()) a.destroy(); this.c.destroy({ children: true }); }
}
const cv = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); return Texture.from(c); };
let S: Texture, L: Texture, V: Texture;
const snowTex = () => (S ??= cv(256, 256, g => { const d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = 50 + Math.random() * 150; d.data[i] = v; d.data[i + 1] = v * .96; d.data[i + 2] = v * .93; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }));
const lineTex = () => (L ??= cv(4, 4, g => { g.fillStyle = '#100f12'; g.fillRect(0, 0, 4, 2); }));
const shadeTex = () => (V ??= cv(128, 64, g => { g.scale(1, .5); const q = g.createRadialGradient(64, 60, 24, 64, 64, 92); q.addColorStop(0, 'rgba(16,15,18,0)'); q.addColorStop(1, 'rgba(16,15,18,.72)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
export { Sprite };
