import type { Kind } from '../../combat/arena';
import type { Cast, Skill } from '../../combat/kit';
import type { Sfx } from '../../engine/audio';
import type { Pose } from '../../rig/pose';
import type { Ctx } from '../clips';

/**
 * COLPO SEMPLICE: sempre pronto, senza ricarica. Ogni personaggio ha tre mosse che si concatenano ripremendo (o tenendo
 * premuto) il tasto; la terza è la più forte. Si interrompe in ogni istante con scatto, salto o un'abilità, e rimanda
 * indietro quello che arriva addosso. I numeri si pesano con `npm run balance`: circa dodici punti al secondo a testa.
 */
export interface Bit {
  name: string; T: number; next: number; hit: number; dmg: number;      // durata, da quando parte la mossa dopo, istante del colpo
  reach?: number; h?: number; back?: number; low?: number;               // riquadro davanti: lungo, alto, quanto prende anche dietro
  kind?: Kind; kx?: number; ky?: number; stun?: number; stop?: number;
  step?: number; swing?: [Sfx, number, number];                          // passo avanti (px/s) nel momento del colpo; suono del gesto
  clip(p: Pose, c: Ctx, k: Cast): void; start?(k: Cast): void; fx?(k: Cast): void; tick?(k: Cast, dt: number): void; at?: Skill['at'];
}
/** rimanda indietro i proiettili in arrivo nel riquadro del colpo */
export function parry(k: Cast, reach: number) {
  let n = 0; const A = k.A, a = k.a; for (const s of A.shots) if (!s.mine && !s.dead && (s.x - a.x) * k.dir > -50 && Math.abs(s.x - a.x) < reach + 26 && s.y > a.y - 270 && s.y < a.y + 20) { A.reflect(s, 1.25, 2); A.fx.sparks(s.x, s.y, 7, 0xffe2ae, .8); n++; }
  if (n) { A.sfx('clink', .7, 1.3); A.freeze(.05); } return n;
}
export function bit(o: Bit): Skill {
  const R = o.reach ?? 160;
  return {
    name: o.name, cd: 0, T: o.T, cancel: o.next, grav: .4, move: .3, blend: .05, text: '', icon() {}, clip: o.clip,
    start(k) { k.vx = null; const [s, v, p] = o.swing ?? ['whoosh', .4, 1.3]; k.A.sfx(s, v, p); k.d.near = k.A.near(k.a.x, 74, k.dir).length > 0; o.start?.(k); },
    tick(k, dt) { const a = k.a; k.vx = a.grounded && k.t > o.hit - .06 && k.t < o.hit + .03 && !k.d.near ? k.dir * (o.step ?? 330) : null; /* in caduta si resta a mezz'aria, in salita no */ k.vy = !a.grounded && a.vy > 40 && k.kit.air <= 3 && k.t < o.next ? 40 : null; o.tick?.(k, dt); },
    at: [[o.hit, k => { o.fx?.(k); if (!o.dmg) return; k.A.strike(k.front(R, o.h ?? 235, o.back ?? 36, o.low ?? 24), { dmg: o.dmg, kind: o.kind ?? 'punch', kx: o.kx ?? 110, ky: o.ky ?? 0, stun: o.stun ?? .16, stop: o.stop ?? .03 }); parry(k, R); }], ...(o.at ?? [])],
  };
}
