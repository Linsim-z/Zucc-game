import { Container, Graphics } from 'pixi.js';
import type { Blow, Kind, LayerName, Shot } from '../../combat/arena';
import type { Cast, Skill } from '../../combat/kit';
import type { Foe } from '../../combat/foe';
import type { Sfx } from '../../engine/audio';
import { clamp } from '../../engine/math';
import { Brush, P2, brushArc, brushLine } from '../../fx/strokes';
import type { Pose } from '../../rig/pose';
import type { Ctx } from '../clips';

/**
 * ATTACCO BASE: sempre pronto, senza ricarica. Ogni personaggio ha tre mosse che si concatenano ripremendo (o tenendo
 * premuto) il tasto; la terza è la più forte. Si interrompe in ogni istante con scatto, salto o un'abilità, e rimanda
 * indietro quello che arriva addosso.
 *
 * Ci sono due modi di farlo, e ognuno ne ha uno solo:
 *   da vicino    un FENDENTE: `sweep` (un arco) o `poke` (un affondo), segni di pennello con il colore del personaggio;
 *   da lontano   un PICCOLO PROIETTILE: `fling`. Fa meno danno, perché si resta al sicuro.
 * I numeri si pesano con `npm run balance -- colpo` e `npm run balance -- piano`.
 */
export interface Basic {
  /** come lo legge chi gioca: nome e una frase, nel menu e in sala formazione */ name: string; text: string;
  /** fin dove arriva il proiettile; se manca si combatte da vicino */ far?: number;
  /** disegno del quadrante, dentro un cerchio di raggio 40 */ icon(g: Graphics): void;
  moves: Skill[];
}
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
    start(k) { k.vx = null; const [s, v, p] = o.swing ?? ['whoosh', .4, 1.3]; k.A.sfx(s, v, p); /* il passo avanti serve ad arrivare: chi è già davanti a qualcuno, o a un oggetto dell'atrio, resta lì */ k.d.near = k.A.near(k.a.x, 74, k.dir).length > 0 || k.A.live.some(f => f.prop && Math.abs(f.x - k.a.x) < f.w * .8 + 20); o.start?.(k); },
    tick(k, dt) { const a = k.a; k.vx = a.grounded && k.t > o.hit - .06 && k.t < o.hit + .03 && !k.d.near ? k.dir * (o.step ?? 330) : null; /* in caduta si resta a mezz'aria, in salita no */ k.vy = !a.grounded && a.vy > 40 && k.kit.air <= 3 && k.t < o.next ? 40 : null; o.tick?.(k, dt); },
    at: [[o.hit, k => { o.fx?.(k); if (!o.dmg) { parry(k, R); return; } k.A.strike(k.front(R, o.h ?? 235, o.back ?? 36, o.low ?? 24), { dmg: o.dmg, kind: o.kind ?? 'punch', kx: o.kx ?? 110, ky: o.ky ?? 0, stun: o.stun ?? .16, stop: o.stop ?? .03, basic: true }); parry(k, R); }], ...(o.at ?? [])],
  };
}

// ------------------------------------------------------------------ da vicino: i segni del fendente
const RAD = Math.PI / 180;
interface Mark extends Brush { wait: number; T?: number; x?: number; y?: number; rot?: number; layer?: LayerName }
/** il segno segue chi lo fa; se il gesto si interrompe prima che cominci, non si vede */
function mark(k: Cast, o: Mark, draw: (g: Graphics, q: number) => void) {
  const A = k.A, m = k.a, d = k.dir, T = o.T ?? .27, g = new Graphics();
  return A.add(g, o.layer ?? 'front', (_dt, t) => { const q = (t - o.wait) / T; g.clear(); if (q <= 0) return k.kit.cast === k; if (q >= 1) return false; g.position.set(m.x + d * (o.x ?? 16), m.y + (o.y ?? -108)); g.scale.x = d; g.rotation = (o.rot ?? 0) * RAD * d; draw(g, q); return true; });
}
/** FENDENTE ad arco: `a` = da che angolo a che angolo, in gradi, per chi guarda a destra (0 davanti, −90 in alto, 90 a terra) */
export const sweep = (k: Cast, o: Mark & { r: number; a: [number, number]; flat?: number }) => mark(k, o, (g, q) => brushArc(g, o.r, o.a[0] * RAD, o.a[1] * RAD, q, o));
/** AFFONDO dritto davanti, lungo `len` */
export const poke = (k: Cast, o: Mark & { len: number; bend?: number; shock?: number }) => mark(k, o, (g, q) => brushLine(g, o.len, q, o));

// ------------------------------------------------------------------ da lontano: il piccolo proiettile
export interface Fling {
  /** disegno del proiettile, con l'origine al centro e la punta verso +x */ c: Container;
  from: P2; far: number; dmg: number; kind: Kind; v?: number; r?: number;                    // da dove parte, fin dove arriva, danno, velocità, raggio
  lift?: number; g?: number; spin?: number; bounce?: number; pierce?: boolean; tilt?: number;   // spinta in su, peso, giro; gradi in più rispetto alla mira
  kx?: number; ky?: number; stun?: number; stop?: number;
  /** chi il gesto ha già colpito da solo: il proiettile gli passa accanto */ skip?: Foe[];
  up?(s: Shot, dt: number): void;
  /** ha preso qualcuno */ hit?(x: number, y: number, f: Foe): void;
  /** è arrivato in fondo senza prendere nessuno */ miss?(s: Shot): void;
}
/** due proiettili che si incontrano: quello in arrivo cade, il nostro prosegue */
function knock(k: Cast, s: Shot) { const A = k.A; for (const q of A.shots) if (!q.mine && !q.dead && Math.hypot(q.x - s.x, q.y - s.y) < q.d.r + s.d.r + 12) { A.popShot(q, 0xffe2ae); A.sfx('clink', .5, 1.5, q.x); } }
/** immagini residue: ogni `every` secondi il proiettile lascia dietro una copia di sé che svanisce */
export function echo(k: Cast, s: Shot | null, make: () => Container, o: { every: number; life: number; alpha: number; first?: number }) {
  if (!s) return; let w = o.every - (o.first ?? 0); const A = k.A; A.add(new Container(), 'back', dt => { if (s.dead) return false; for (w += dt; w >= o.every; w -= o.every) { const c = make(); c.position.set(s.x, s.y); c.rotation = s.d.c.rotation; A.add(c, 'back', (_d, t) => { c.alpha = o.alpha * (1 - t / o.life); return t < o.life; }); } return true; });
}
/** scia attaccata al proiettile finché vola */
export function wake(k: Cast, s: Shot | null, w: number, tint: number, o: { core?: number; life?: number; dy?: number } = {}) { if (s) k.A.smear(() => s.dead ? null : { x: s.x - s.vx * .008, y: s.y + (o.dy ?? 0) }, s.d.life ?? 1, { w, tint, core: o.core, life: o.life ?? .1, layer: 'back' }); }
/**
 * Lancia un piccolo proiettile. Due gentilezze per chi gioca: la mira si alza o si abbassa da sola (di poco) verso chi sta
 * davanti, e chi è già addosso, più vicino della mano che lancia, viene colpito lo stesso.
 */
export function fling(k: Cast, o: Fling): Shot | null {
  const A = k.A, a = k.a, d = k.dir, v = o.v ?? 1250, r = o.r ?? 22, blow: Partial<Blow> = { kind: o.kind, kx: o.kx ?? 90, ky: o.ky ?? 0, stun: o.stun ?? .14, stop: o.stop ?? .025, basic: true }, skip = new Set(o.skip ?? []);
  // la mira: solo se passare dritti vorrebbe dire mancarlo, e mai più di 26 gradi (dall'alto in basso fino a 50, se chi lancia è in aria). Gli oggetti della stanza contano solo se davanti non c'è nessuno
  const ahead = A.live.filter(f => !skip.has(f) && (f.x - o.from.x) * d > 0 && Math.abs(f.x - o.from.x) < o.far + 60).map(f => { const n = Math.abs(f.x - o.from.x), y = clamp(o.from.y, Math.min(f.y - f.h * f.scale + 26, f.y - 20), f.y - 20); return { f, n, q: Math.atan2(y - o.from.y, n) }; }).filter(f => f.q > -.46 && f.q < (a.grounded ? .46 : .9)).sort((p, q) => p.n - q.n);
  const near = A.box(a.x - d * 34, o.from.x + d * 6, o.from.y - 90, o.from.y + 70).filter(f => !skip.has(f)), real = [...near, ...ahead.map(v => v.f)].some(f => !f.prop); if (real) for (const f of A.live) if (f.prop) skip.add(f);
  const close = near.filter(f => !skip.has(f)).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x)), F = ahead.filter(v => !skip.has(v.f));
  for (const f of o.pierce ? A.first(close) : close.slice(0, 1)) { const x = f.prop ? o.from.x + d * 26 : f.x - d * 16, y = clamp(o.from.y, f.y - f.h * f.scale + 20, f.y - 16); skip.add(f); A.hit(f, { dmg: o.dmg, dir: d, ...blow, at: { x, y } }); o.hit?.(x, y, f); }
  if (close.length && !o.pierce) { o.c.destroy({ children: true }); return null; }
  const ang = (F[0]?.q ?? 0) + (o.tilt ?? 0) * RAD;
  o.c.scale.x *= d; o.c.rotation = ang * d; let landed = false;
  const s: Shot = A.shoot({ x: o.from.x, y: o.from.y, vx: d * v * Math.cos(ang), vy: v * Math.sin(ang) - (o.lift ?? 0), g: o.g, r, life: o.far / v, mine: true, pierce: o.pierce, bounce: o.bounce, spin: o.spin ? o.spin * d : undefined, dmg: o.dmg, c: o.c, blow, up: (q, dt) => { knock(k, q); o.up?.(q, dt); }, hit: (q, f) => { if (skip.has(f)) return false; landed = true; o.hit?.(q.x, q.y, f); }, end: q => { if (!landed) o.miss?.(q); } });
  return s;
}
