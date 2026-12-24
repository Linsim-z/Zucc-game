import { Container, Graphics } from 'pixi.js';
import { game } from '../engine/app';
import { clamp, damp, ease } from '../engine/math';
import { COL, GOTH, txt } from './ui';

/** BARRA DEL BOSS, in alto: un tratto per ogni parte che lo compone. Quando un tratto finisce si sbarra, come un partecipante che lascia la riunione. */
export class BossBar {
  readonly c = new Container(); private g = new Graphics(); private name = txt('', { font: GOTH, size: 58, color: COL.white, anchor: [.5, .5], shadow: .95 }); private q = 0; private on = false; private now: number[] = []; private lag: number[] = []; private out: number[] = []; private W = 1920;
  constructor(name: string, private parts: number[]) { this.name.text = name; this.name.y = -34; this.c.addChild(this.g, this.name); this.c.visible = false; }
  show() { this.on = true; this.now = []; this.lag = []; this.out = []; } hide() { this.on = false; } get shown() { return this.on; }
  layout(W: number) { this.W = W; this.c.scale.set(Math.min(game.ui, 1.2)); }
  /** life: quanto resta di ogni parte, da 0 a 1 */
  update(dt: number, life: number[]) {
    this.q = clamp(this.q + dt / .5 * (this.on ? 1 : -1)); this.c.visible = this.q > 0; if (!this.c.visible) return; const e = ease.out3(this.q), w = 760, n = life.length, gap = 12, sum = this.parts.reduce((a, b) => a + b, 0), g = this.g.clear(); this.c.position.set(this.W / 2, 92 * this.c.scale.y - (1 - e) * 170); this.c.alpha = e;
    let x = -w / 2; g.poly([-w / 2 - 22, 4, -w / 2 - 8, -10, w / 2 + 8, -12, w / 2 + 24, 6, w / 2 + 10, 24, -w / 2 - 10, 26]).fill({ color: COL.ink, alpha: .93 }).poly([-w / 2 - 22, 4, -w / 2 - 8, -10, w / 2 + 8, -12, w / 2 + 8, -9, -w / 2 - 7, -7, -w / 2 - 18, 5]).fill({ color: COL.gold, alpha: .9 });
    for (let i = 0; i < n; i++) {
      const L = (w - gap * (n - 1)) * this.parts[i] / sum, v = life[i]; this.now[i] = damp(this.now[i] ?? 0, v, this.on && this.out[i] === undefined && v >= 1 ? 5 : 18, dt); this.lag[i] = Math.max(this.now[i], (this.lag[i] ?? 0) - dt * .35); if (v <= 0) this.out[i] = (this.out[i] ?? 0) + dt;
      g.rect(x, 0, L, 14).fill(0x2a262d); if (this.lag[i] > this.now[i] + .004) g.rect(x, 0, L * this.lag[i], 14).fill(COL.white); if (this.now[i] > .004) g.rect(x, 0, L * this.now[i], 14).fill(0x9c3f36).rect(x, 0, L * this.now[i], 4.5).fill({ color: 0xe6a08a, alpha: .8 });
      const o = this.out[i]; if (o !== undefined) { const k = ease.out3(clamp(o / .3)); g.moveTo(x + 2, 13).lineTo(x + 2 + (L - 4) * k, 13 - 11 * k).stroke({ color: COL.stone, width: 3 }); } x += L + gap;
    }
  }
}
