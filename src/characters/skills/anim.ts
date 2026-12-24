import { clamp, ease, lerp, smooth } from '../../engine/math';
import type { Ch, Pose } from '../../rig/pose';
import { Ctx, airLegs, breathe, foot, stance } from '../clips';

/**
 * ANIMAZIONE PER POSE CHIAVE
 *
 * Un gesto è un elenco di pose: [secondi, { canale: valore }, come ci si arriva]. Un canale assente non cambia,
 * `null` torna alla posa di partenza. Ogni parte del corpo arriva con un piccolo ritardo suo (bacino, busto, spalla,
 * gomito, mano, testa): è l'azione sovrapposta che distingue un gesto vivo da un'interpolazione.
 */
export type Ease = (t: number) => number;
export type Pz = Partial<Record<Ch, number | null>>;
export type KeyPose = [t: number, z: Pz, e?: Ease];

/** partenza lenta e arrivo secco (il colpo), arrivo che frena, arrivo che supera e torna */
export const IN: Ease = ease.in3, OUT: Ease = ease.out3, SNAP: Ease = ease.out5, BACK: Ease = t => ease.outBack(t, 1.5), LIN: Ease = t => t, HIT: Ease = t => t < .6 ? .08 * smooth(t / .6) : lerp(.08, 1, ease.out3((t - .6) / .4));

const LAG: Partial<Record<Ch, number>> = { tor: .012, aN0: .016, aF0: .016, aN1: .03, aF1: .03, aN2: .046, aF2: .046, head: .026, hx: .02, hy: .02 };
type Track = { t: number; v: number | null; e: Ease }[];

export function anim(keys: KeyPose[], lag = 1) {
  const tr = new Map<Ch, Track>();
  for (const [t, z, e] of keys) for (const [c, v] of Object.entries(z) as [Ch, number | null][]) { if (!tr.has(c)) tr.set(c, [{ t: 0, v: null, e: smooth }]); const k = tr.get(c)!; if (t <= 0) k[0].v = v; else k.push({ t, v, e: e ?? smooth }); }
  const list = [...tr];
  return (p: Pose, t: number, w = 1) => {
    for (const [c, ks] of list) {
      const base = p[c], u = Math.max(0, t - (LAG[c] ?? 0) * lag); let i = ks.length - 1; while (i > 0 && u < ks[i].t) i--;
      const a = ks[i], b = ks[i + 1], va = a.v ?? base; let v = va;
      if (b) v = lerp(va, b.v ?? base, b.e(clamp((u - a.t) / (b.t - a.t))));
      p[c] = w === 1 ? v : lerp(base, v, w);
    }
  };
}

/** da una posa all'altra in T secondi, con gli stessi ritardi per parte del corpo: per i gesti il cui ritmo lo decide la musica */
export function morph(p: Pose, a: Pz, b: Pz, t: number, T = .12, e: Ease = BACK) { for (const c of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<Ch>) { const base = p[c]; p[c] = lerp(a[c] ?? base, b[c] ?? base, e(clamp((t - (LAG[c] ?? 0) * 1.4) / T))); } }

/** gambe di profilo pronte a muoversi: ferme e aperte a terra, raccolte se si è in aria */
export function legs(p: Pose, c: Ctx, w = 1) { if (c.air) airLegs(p, c, .8); else stance(p, c, w); }
/** base viva di quasi tutti i gesti: respiro e gambe pronte */
export function ready(p: Pose, c: Ctx, w = 1) { breathe(p, c, 3, .6); legs(p, c, w); if (c.air) p.air = 1; }
/** passi avanti in un affondo: q 0..1, d = quanto si allunga (px tavola) */
export function lunge(p: Pose, c: Ctx, q: number, d = 40) { if (c.air) return; foot(p, 'F', c.L * .2 + d * q, -10 * Math.sin(Math.PI * clamp(q)), -12 * Math.sin(Math.PI * clamp(q))); foot(p, 'N', -c.L * .2 - d * .5 * q, 0, 26 * q); }
/** finestra morbida: sale in a..a+r, scende in b-r..b */
export const win = (t: number, a: number, b: number, r = .06) => smooth((t - a) / r) * (1 - smooth((t - b + r) / r));
