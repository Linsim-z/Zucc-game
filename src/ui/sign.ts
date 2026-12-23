import { Container, Graphics } from 'pixi.js';
import { clamp, ease } from '../engine/math';
import { COL, GOTH, txt } from './ui';

/** Cartello appeso a due catene: annuncia un piano che non c'è ancora. */
export class Sign {
  readonly c = new Container(); private t = -1; private T = 4; private q = 0; private shut = false;
  constructor(title: string, sub: string) {
    const w = 760, h = 330, top = 560, chain = new Graphics(), board = new Container(), g = new Graphics(), stripes = new Graphics(), mask = new Graphics();
    for (const x of [-250, 250]) for (let y = -40; y < top; y += 23) chain.ellipse(x, y, y / 23 % 2 < 1 ? 7 : 2.5, 13).stroke({ color: 0x8d7d6d, width: 4 });
    g.poly([-w / 2 + 8, 14, w / 2 + 12, 10, w / 2 + 8, h + 14, -w / 2 + 14, h + 18]).fill({ color: 0x060507, alpha: .5 }).poly([-w / 2, 3, w / 2, 0, w / 2 - 3, h, -w / 2 + 4, h + 3]).fill(0x2a2429).poly([-w / 2, 3, w / 2, 0, w / 2, 5, -w / 2, 8]).fill(COL.cream);
    mask.rect(-w / 2 + 14, 20, w - 28, 38).rect(-w / 2 + 14, h - 52, w - 28, 38).fill(0xffffff); for (const y of [20, h - 52]) for (let x = -w / 2 - 40; x < w / 2 + 40; x += 62) stripes.poly([x + 38, y, x + 69, y, x + 31, y + 38, x, y + 38]).fill(COL.gold); stripes.mask = mask;
    for (const x of [-250, 250]) g.circle(x, 11, 9).fill(0x8d7d6d); const a = txt(title, { font: GOTH, size: 132, color: COL.white, anchor: [.5, .5] }), b = txt(sub, { size: 38, italic: true, color: COL.cream, anchor: [.5, .5] }); a.y = 142; b.y = 236; b.scale.set(Math.min(1, (w - 70) / b.width)); board.y = top; board.addChild(g, mask, stripes, a, b); this.c.addChild(chain, board); this.c.visible = false;
  }
  show(T = 4) { this.t = 0; this.T = T; this.shut = false; } hide() { this.shut = true; } get on() { return this.t >= 0; }
  layout(W: number) { this.c.x = W / 2; }
  update(dt: number) {
    if (this.t < 0) return; this.t += dt; if (this.t > this.T) this.shut = true; this.q = clamp(this.q + dt / (this.shut ? .45 : .75) * (this.shut ? -1 : 1)); this.c.visible = this.q > 0; if (this.shut && this.q <= 0) { this.t = -1; return; }
    this.c.y = -930 + 780 * (this.shut ? ease.io3(this.q) : ease.outBack(this.q, 1.15)); this.c.rotation = .05 * Math.sin(this.t * 2.7 + .6) * Math.exp(-this.t * .55) + .004 * Math.sin(this.t * 1.3);
  }
}
