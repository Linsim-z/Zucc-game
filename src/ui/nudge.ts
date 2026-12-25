import { Container } from 'pixi.js';
import type { Kit } from '../combat/kit';
import { game } from '../engine/app';
import { clamp, damp, ease } from '../engine/math';
import { tip } from './ui';

/**
 * SUGGERIMENTO DELL'ATTACCO: sopra al bersaglio più vicino galleggia «Colpisci» con il suo tasto, finché chi gioca non ha
 * fatto tre mosse. Poi non torna più, in nessuna scena, fino a quando si riapre il gioco.
 */
let known = 0; const ENOUGH = 3, FAR = 620;
export class Nudge {
  readonly c = new Container(); private pop = 0; private t = 0; private seen: number; private dev = '';
  constructor(private k: Kit) { this.seen = k.bashes; k.A.world.addChild(this.c); this.c.visible = false; }
  get on() { return known < ENOUGH; }
  device() { this.dev = game.input.device; this.c.removeChildren().forEach(c => c.destroy({ children: true })); this.c.addChild(tip('Colpisci', game.input.device, 'hit')); }
  /** `free` = chi si comanda può colpire adesso */
  update(dt: number, free: boolean) {
    const k = this.k; this.t += dt; known += k.bashes - this.seen; this.seen = k.bashes; if (!this.on && this.pop <= 0) return; if (this.dev !== game.input.device) this.device();
    const f = this.on && free ? k.A.near(k.a.x, FAR)[0] : undefined; this.pop = clamp(this.pop + dt / .2 * (f ? 1 : -1.6)); this.c.visible = this.pop > 0; if (!this.c.visible) return;
    if (f) { const x = f.x, y = f.y - f.h * f.scale - 40; if (this.pop < .2) this.c.position.set(x, y); this.c.x = damp(this.c.x, x, 12, dt); this.c.y = damp(this.c.y, y, 12, dt); this.c.pivot.y = Math.sin(this.t * 3.4) * 5; }
    this.c.scale.set(ease.outBack(this.pop, 1.6) * game.ui); this.c.alpha = clamp(this.pop * 2);
  }
}
