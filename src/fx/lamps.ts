import { Container, Graphics, Sprite } from 'pixi.js';
import { clamp, damp, noise1 } from '../engine/math';
import { cone, halo } from './ambient';
import { Diorama } from './diorama';

/** LAMPADE APPESE: il filo sale oltre il soffitto, la luce dondola con lui e chi salta vicino lo fa muovere. */
interface Lamp { c: Container; s: Sprite; k: Sprite; p: Sprite; w: Sprite; x: number; len: number; a: number; r: number; v: number; seed: number; bad: boolean }
export class Lamps {
  private all: Lamp[] = []; private t = 0;
  /** `list`: [x, altezza della lampadina]; `bad`: quale ha il contatto difettoso; `G`: altezza del pavimento */
  constructor(d: Diorama, list: number[][], private G: number, bad = -1, warm = 1) {
    const mid = d.plane(1); list.forEach(([x, y], i) => {
      const c = new Container(), len = 900 + y, k = cone(0, len + 2, 520, G - y + 6, 0xf6cf92, .34), s = halo(0, len + 4, 128, 0xffdc9c, .85), p = halo(x, G + 10, 290, 0xf6d69c, .34, .15), w = halo(x * .8, 544 + (y + 50 - 544) * .8, 360, 0xf0c081, .3 * warm); c.position.set(x, -900);
      c.addChild(new Graphics().rect(-1.4, 0, 2.8, len - 100).fill(0x141116).rect(.4, 0, .9, len - 100).fill({ color: 0x9a8d92, alpha: .5 }), d.props.sprite('lamp', 0, len - 108), k, s); d.plane(.8015, .8).addChild(w); mid.addChild(p, c); this.all.push({ c, s, k, p, w, x, len, a: 1, r: 0, v: 0, seed: i * 7.3, bad: i === bad });
    }); this.warm = warm;
  }
  private warm: number;
  update(dt: number, me?: { x: number; y: number; vx: number }) {
    this.t += dt; const t = this.t; for (const l of this.all) {
      const n = l.bad ? (noise1(t * 9, 3) > .1 && noise1(t * 1.3, 5) > -.35 ? 1 : .12) : .94 + .06 * noise1(t * 3, l.seed); l.a = damp(l.a, n, 30, dt); l.s.alpha = .85 * l.a; l.k.alpha = .34 * l.a; l.p.alpha = .34 * l.a; l.w.alpha = .3 * l.a * this.warm;
      if (me && me.y < this.G - 220 && Math.abs(me.x - l.x) < 90) l.v += me.vx * dt * .0004; l.v += (-7 * l.r - .55 * l.v) * dt; l.r += l.v * dt; l.c.rotation = l.r + .004 * noise1(t * .5, l.seed); l.p.x = l.x - Math.sin(l.c.rotation) * (l.len + 300);
    }
  }
  /** quanta luce arriva a chi sta in x, da 0 a 1 */
  at(x: number) { let w = 0; for (const l of this.all) w = Math.max(w, clamp(1 - Math.abs(x - l.x) / 260) * l.a); return w; }
}
