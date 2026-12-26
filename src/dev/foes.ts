import '../fonts.css';
import { Container, Graphics } from 'pixi.js';
import { Actor, Cmd, Level, NO_CMD } from '../characters/actor';
import { loadArt } from '../characters/skills/art';
import { KITS, needs } from '../characters/skills';
import { Arena } from '../combat/arena';
import { Kit } from '../combat/kit';
import type { Foe } from '../combat/foe';
import { Scene, VH, game } from '../engine/app';
import { characterTexture } from '../engine/assets';
import type { Btn } from '../engine/input';
import { clamp, damp } from '../engine/math';
import { holdFoes } from '../foes/art';
import { FOES, sheetsOf } from '../foes';
import { Meeting } from '../foes/meeting';

/**
 * Banco di prova dei nemici:  npm run dev  ->  /dev/foes.html?id=tacmar&foes=numb,numb  (&manual: il tempo avanza solo con tick)
 * Dalla console: `bench.A` è l'arena, `bench.me` chi si comanda, `bench.strip(foe, [tempi])` mette in fila i fotogrammi.
 */
const q = new URLSearchParams(location.search), G = 880, W0 = 2600, STEP = 1 / 120, BTN: Btn[] = ['a1', 'a2', 'a3', 'ult'];
class Bench implements Scene {
  readonly name = 'bench'; readonly root = new Container(); readonly pad = true; readonly A = new Arena(G, [100, W0 - 100]); readonly me: Actor; readonly k: Kit; private lvl: Level = { left: 100, right: W0 - 100, solids: [{ x0: -500, x1: W0 + 500, y0: G, y1: G + 300 }] }; private x = 0; private acc = 0; private jp = false; private dp = false; cmd: Partial<Cmd> = {}; W = 1920; z = 1;
  constructor(id: string, tex: import('pixi.js').Texture) {
    const A = this.A; A.grace = .8; this.me = new Actor(id, tex, A.fx); this.k = new Kit(this.me, A, KITS[id]); A.join(this.me, this.k, this.lvl); this.me.setPos(700, G); this.root.addChild(new Graphics().rect(-200, -200, W0 + 400, G + 200).fill(0x4d5a60).rect(-200, G, W0 + 400, 500).fill(0x2a2f33), A.world, A.over);
    (q.get('foes') ?? 'numb').split(',').forEach((n, i) => { if (n === 'meeting') { new Meeting(A, 1300).join(); return; } const f: Foe = FOES[n](A, 1150 + i * 260, i); A.addFoe(f); });
  }
  layout(W: number) { this.W = W; } destroy() {}
  update(dt: number) {
    const I = game.input, m = this.me, A = this.A, k = this.k; BTN.forEach((b, i) => { if (I.hit(b)) k.press(i); }); if (I.hit('hit')) k.press(4); k.hold = I.held('hit'); if (I.hit('jump')) this.jp = true; if (I.hit('dash')) this.dp = true;
    const c: Cmd = { ...NO_CMD, x: I.axis, down: I.held('down'), jump: I.held('jump'), ...this.cmd }, sim = A.rate(dt); this.acc += sim; while (this.acc >= STEP) { this.acc -= STEP; m.step(STEP, k.step(STEP, { ...c, jumpP: this.jp || !!this.cmd.jumpP, dashP: this.dp || !!this.cmd.dashP }), this.lvl); A.step(STEP); this.jp = this.dp = false; this.cmd.jumpP = this.cmd.dashP = false; }
    m.animate(sim, this.acc / STEP); k.animate(dt); A.animate(dt, sim); this.x = damp(this.x, clamp(m.x - this.W / 2, 0, W0 - this.W), 5, dt); A.view = { x: this.x, y: 0, w: this.W, h: VH }; this.root.x = -this.x; A.over.x = this.x;
  }
  get info() { return { hp: this.k.hp, x: Math.round(this.me.x), foes: this.A.foes.map(f => ({ m: (f as unknown as { mode: string }).mode, x: Math.round(f.x), y: Math.round(f.y), hp: f.hp })) }; }
}
await Promise.all(['600 20px "Barlow Condensed"', '700 20px "Barlow Condensed"', '600 20px "Grenze Gotisch"'].map(f => document.fonts.load(f)));
await game.init(document.getElementById('game')!, q); (window as unknown as { __game: typeof game }).__game = game; const id = q.get('id') ?? 'tacmar';
await game.go(async () => { const [tex] = await Promise.all([characterTexture(id), holdFoes('banco', sheetsOf((q.get('foes') ?? 'numb').split(','))), loadArt('foe'), loadArt(id), ...needs(id).map(n => characterTexture(n))]); const b = new Bench(id, tex); (window as unknown as { bench: Bench }).bench = b; return b; }, 'T', 'Banco');
