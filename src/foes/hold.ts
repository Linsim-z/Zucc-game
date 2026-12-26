import { Container, Graphics } from 'pixi.js';
import { foot } from '../characters/clips';
import type { Arena } from '../combat/arena';
import type { Cast, Skill } from '../combat/kit';
import { game } from '../engine/app';
import { clamp, ease } from '../engine/math';
import { UI, txt } from '../ui/ui';
import type { P } from './parts';

/**
 * PRESA: qualcuno tiene chi si comanda. Ci si libera premendo tasti a ripetizione (i pallini sopra la testa dicono quanti ne
 * mancano). `to` dice dove lo porta; `out` = si è liberato, `end` = il tempo è finito.
 */
export interface Hold { T: number; taps?: number; pose?: 'dangle' | 'stuck' | 'bow'; to?(t: number, dt: number): P; out?(): void; end?(): void }
export const canHold = (A: Arena) => !A.me.dashing && A.graceT <= 0 && A.kit.hp > 0 && A.kit.cast?.i !== 3 && A.kit.cast?.i !== 5;
export function seize(A: Arena, o: Hold): Cast | null {
  if (!canHold(A)) return null; const need = o.taps ?? 5, pose = o.pose ?? 'dangle'; let n = 0, done = false;
  const s: Skill = {
    name: 'Presa', cd: 0, T: o.T, cancel: 99, text: '', icon: () => {}, blend: .08, grav: o.to ? 0 : 1, start: k => { k.d.n0 = k.kit.taps; },
    tick: (k, dt) => { n = k.kit.taps - k.d.n0; if (o.to && dt > 0) { const [x, y] = o.to(k.t, dt); k.vx = clamp((x - k.a.x) * 16, -1100, 1100); k.vy = clamp((y - k.a.y) * 16, -1100, 1100); } if (n >= need && !done) { done = true; k.kit.stop(true); A.sfx('pop', .7, 1.1, k.a.x); o.out?.(); } },
    end: (_, cut) => { if (!done && !cut) { done = true; o.end?.(); } },
    clip: (p, c, k) => {
      const w = Math.sin(k.t * 19), v = Math.sin(k.t * 13 + 1), L = c.L; p.legs = 'run';
      if (pose === 'stuck') { p.hip = 4 * w; p.tor = 8 * v; p.head = -6 * w; foot(p, 'F', -20, 0, 0); foot(p, 'N', 20, 0, 0); p.aN0 = 40 + 20 * w; p.aN1 = 60; p.aF0 = -30 - 20 * v; p.aF1 = 50; }
      else if (pose === 'bow') { p.y = -14; p.hip = 20; p.tor = 34 + 3 * w; p.head = 24; foot(p, 'F', -26, 0, 0); foot(p, 'N', 22, 0, 0); p.aN0 = -12 + 8 * w; p.aN1 = 20; p.aF0 = -4 - 8 * w; p.aF1 = 16; }
      else { p.y = L * .04; p.hip = 6 * v; p.tor = -8 + 5 * w; p.head = 10 * v; foot(p, 'F', -24 + 16 * w, -26 - 14 * v, 34); foot(p, 'N', 22 - 16 * w, -14 + 14 * v, 40); p.aN0 = 128 + 26 * w; p.aN1 = 30; p.aF0 = 150 - 26 * v; p.aF1 = 24; }
    },
  };
  const k = A.kit.act(s, 5); if (!k) return null; const g = new Graphics(), t0 = txt('Liberati!', { size: 27 * clamp(game.ui, 1, 1.25), font: UI, bold: true, color: 0xf3eadc, anchor: [.5, 1], shadow: .9 }), c = new Container(); c.addChild(g, t0); t0.y = -16;
  A.add(c, 'front', (_, t) => { if (A.kit.cast !== k) return false; const q = ease.outBack(clamp(t * 6)), m = A.me; c.position.set(m.x, m.y - 236); c.scale.set(q * (1 + .05 * Math.sin(t * 20))); g.clear(); for (let i = 0; i < need; i++) { const x = (i - (need - 1) / 2) * 22; g.circle(x, 0, 8).fill({ color: 0x17151a, alpha: .85 }); g.circle(x, 0, 5.4).fill(i < n ? 0xf1c860 : 0x5b545d); } return true; });
  return k;
}
/** lascia andare chi si sta tenendo, senza conseguenze */
export const loose = (A: Arena, k: Cast | null) => { if (k && A.kit.cast === k) A.kit.stop(true); };
