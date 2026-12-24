import { Container } from 'pixi.js';
import { game } from '../engine/app';
import { clamp, ease } from '../engine/math';
import { tip } from './ui';

/** Una cosa con cui si può interagire: dove sta, da quanto vicino, che cosa succede. `low`: quota minima dei piedi (chi salta sopra a un mobile non parla con chi sta sotto) */
export interface Spot { id: string; label: string; x: number; r: number; y: number; low: number; use(): void; /** falso = per ora niente */ on?(): boolean }
interface Row { s: Spot; pop: number; c: Container; key: Container }

/** CARTELLINI «tasto + azione»: spunta solo quello più vicino. Il contenitore va mosso insieme alla telecamera. */
export class Spots {
  readonly c = new Container(); near: Spot | null = null; private rows: Row[] = []; private t = 0; private free = false;
  add(s: Spot) { const c = new Container(), key = new Container(); c.position.set(s.x, s.y); c.addChild(key); c.visible = false; c.eventMode = 'static'; c.cursor = 'pointer'; c.on('pointertap', () => { if (this.near === s && this.free) s.use(); }); this.rows.push({ s, pop: 0, c, key }); return s; }
  device() { for (const r of this.rows) { r.key.removeChildren().forEach(c => c.destroy({ children: true })); r.key.addChild(tip(r.s.label, game.input.device)); this.c.addChild(r.c); } }
  update(dt: number, me: { x: number; y: number; grounded: boolean }, free: boolean) {
    this.t += dt; this.free = free; let best: Row | null = null, bd = 1e9; if (free && me.grounded) for (const r of this.rows) { const s = r.s, d = Math.abs(me.x - s.x); if (d < s.r && me.y >= s.low && d / s.r < bd && (s.on?.() ?? true)) { best = r; bd = d / s.r; } } this.near = best?.s ?? null;
    for (const r of this.rows) { r.pop = clamp(r.pop + dt / .17 * (r === best ? 1 : -1.4)); r.c.visible = r.pop > 0; if (!r.c.visible) continue; const e = r === best ? ease.outBack(r.pop, 1.6) : r.pop; r.c.scale.set(e * game.ui); r.c.alpha = clamp(r.pop * 2); r.c.position.set(r.s.x, r.s.y + Math.sin(this.t * 3) * 3); }
  }
}
