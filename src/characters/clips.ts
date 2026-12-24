import { DEG, clamp, lerp, loopCurve, smooth, sstep, TAU } from '../engine/math';
import { Pose } from '../rig/pose';

/**
 * CLIP DI BASE — ogni animazione è una funzione che riempie una posa.
 * Le versioni "di carattere" dei singoli personaggi stanno in moves.ts e partono da queste.
 */
export interface Ctx {
  rest: Pose;      // posa della tavola
  H: number;       // altezza del bacino
  L: number;       // lunghezza gamba (profilo)
  t: number;       // secondi nello stato corrente
  T: number;       // orologio continuo (respiro, ondeggi)
  q: number;       // avanzamento 0..1 dello stato (se ha una durata)
  ph: number;      // fase della corsa 0..1: 0 = il piede vicino tocca terra
  v: number;       // velocità orizzontale / velocità massima
  u: number;       // aria: -1 = sale veloce, 0 = apice, +1 = cade veloce
  air?: boolean;   // non tocca terra
}
export type Clip = (p: Pose, c: Ctx) => void;

// ------------------------------------------------------------------ utilità
export const arm = (p: Pose, s: 'N' | 'F', a0: number, a1: number, a2 = a1, w = 1) => {
  const k = p as unknown as Record<string, number>;
  k['a' + s + '0'] = lerp(k['a' + s + '0'], a0, w); k['a' + s + '1'] = lerp(k['a' + s + '1'], a1, w); k['a' + s + '2'] = lerp(k['a' + s + '2'], a2, w);
};
export const armAdd = (p: Pose, s: 'N' | 'F', a0: number, a1: number, a2 = a1) => {
  const k = p as unknown as Record<string, number>; k['a' + s + '0'] += a0; k['a' + s + '1'] += a1; k['a' + s + '2'] += a2;
};
export const foot = (p: Pose, s: 'N' | 'F', x: number, y: number, r = 0, w = 1) => {
  const k = p as unknown as Record<string, number>;
  k['f' + s + 'x'] = lerp(k['f' + s + 'x'], x, w); k['f' + s + 'y'] = lerp(k['f' + s + 'y'], y, w); k['f' + s + 'r'] = lerp(k['f' + s + 'r'], r, w);
};
/** valore in funzione della fase di volo: salita, apice, caduta */
export const air3 = (u: number, rise: number, apex: number, fall: number) => u < 0 ? lerp(apex, rise, smooth(-u)) : lerp(apex, fall, smooth(u));
export const wave = (T: number, period: number, shift = 0) => Math.sin(T * TAU / period - shift);

// ------------------------------------------------------------------ gambe
// Corsa: 30% del ciclo a terra, poi calciata indietro, ginocchio alto e ricerca del terreno.
const RX = loopCurve([[0, .46], [.15, -.03], [.30, -.52], [.42, -.80], [.57, -.40], [.74, .26], [.89, .60]]);
const RY = loopCurve([[0, 0], [.15, 0], [.30, -.01], [.42, -.33], [.57, -.52], [.74, -.42], [.89, -.15]]);
const RR = loopCurve([[0, -14], [.06, 0], [.19, 2], [.30, 40], [.42, 80], [.57, 62], [.74, 12], [.89, -20]]);
// Camminata: 60% del ciclo a terra.
const WX = loopCurve([[0, .50], [.30, 0], [.60, -.50], [.74, -.26], [.88, .30]]);
const WY = loopCurve([[0, 0], [.30, 0], [.58, 0], [.70, -.17], [.82, -.13], [.93, -.05]]);
const WR = loopCurve([[0, -14], [.08, 0], [.42, 2], [.60, 30], [.72, 38], [.86, 4], [.95, -14]]);

export interface Gait {
  S: number;       // ampiezza del passo
  lift: number;    // quanto alza i piedi
  bob: number;     // molleggio verticale
  lean: number;    // inclinazione in avanti
  sink?: number;   // quanto corre "basso"
  sway?: number;   // oscillazione del busto
  nod?: number;    // oscillazione della testa
  head?: number;   // testa: inclinazione media
}
/** px (tavola) percorsi in un ciclo di passi: serve a non far scivolare i piedi */
export const cycleLength = (g: Gait, v: number) => { const w = sstep(.3, .72, v); return lerp(g.S * .66 / .6, g.S * .98 / .3, w); };

export const clear = (r: number) => r > 0 ? 25 * Math.sin(r * DEG) : 13 * Math.sin(-r * DEG); // perché punta e tacco non entrino nel pavimento

export function gaitLegs(p: Pose, c: Ctx, g: Gait) {
  p.legs = 'run';
  const w = sstep(.3, .72, c.v);
  for (const [s, o] of [['N', 0], ['F', .5]] as const) {
    const q = c.ph + o, r = lerp(WR(q), RR(q), w);
    const x = lerp(WX(q) * g.S * .66, RX(q) * g.S, w), y = lerp(WY(q) * g.lift * .8, RY(q) * g.lift, w);
    foot(p, s, x, Math.min(y, -clear(r), 0), r);
  }
}
export function gait(p: Pose, c: Ctx, g: Gait) {
  gaitLegs(p, c, g);
  const w = sstep(.3, .72, c.v), a = c.ph * TAU, b = a * 2;
  const run = Math.cos(b - 2 * TAU * .14), walk = Math.cos(b);
  p.y = (g.sink ?? 4) * w + lerp(2.4 * walk, g.bob * run, w);
  p.hip = lerp(1, g.lean * .35, w) + (g.sway ?? 2.4) * .5 * Math.sin(b);
  p.tor = lerp(2, g.lean * .65, w) + (g.sway ?? 2.4) * Math.cos(b - 2 * TAU * .06) * lerp(.4, 1, w);
  p.head = (g.head ?? 0) + lerp(0, g.lean * .3, w) + (g.nod ?? 2.6) * Math.cos(b - 2 * TAU * .24) * lerp(.4, 1, w);
  p.hy = 1.8 * Math.cos(b - 2 * TAU * .26) * w;
  p.tsy = 1 + .012 * Math.cos(b - 2 * TAU * .36) * w;
}
/** oscillazione delle braccia: s=+1 quando la gamba vicina è avanti */
export const swing = (c: Ctx, lag = .03) => Math.cos(TAU * (c.ph - lag));
export function runArms(p: Pose, c: Ctx, o: { c?: number; sw?: number; el?: number; ek?: number } = {}) {
  const s = swing(c), s2 = swing(c, .08), w = sstep(.2, .75, c.v), sw = (o.sw ?? 56) * lerp(.45, 1, w), el = (o.el ?? 90) * lerp(.35, 1, w), ek = (o.ek ?? 16) * w, k = o.c ?? 0;
  arm(p, 'N', k - sw * s, k - sw * s + el - ek * s2, k - sw * s + el - ek * s2 + 8);
  arm(p, 'F', k + sw * s, k + sw * s + el + ek * s2, k + sw * s + el + ek * s2 + 8);
}

// ------------------------------------------------------------------ clip generiche
export function breathe(p: Pose, c: Ctx, per = 3.4, amp = 1) {
  const a = wave(c.T, per), b = wave(c.T, per, .7), d = wave(c.T, per, 1.3);
  p.tsy = 1 + .013 * amp * a; p.tsx = 1 - .004 * amp * a; p.y += .9 * amp * (1 - a);
  p.tor += .7 * amp * a; p.head += 1.2 * amp * b; p.hy -= .7 * amp * b;
  armAdd(p, 'N', 1.3 * amp * b, 2 * amp * d, 2.6 * amp * d); armAdd(p, 'F', 1.3 * amp * b, 2 * amp * d, 2.6 * amp * d);
}
export const stance = (p: Pose, c: Ctx, w = 1) => { p.legs = 'run'; foot(p, 'N', -c.L * .2 * w, 0, 0); foot(p, 'F', c.L * .2 * w, 0, 0); };

export function airLegs(p: Pose, c: Ctx, k = 1) {
  p.legs = 'run'; const u = c.u;
  foot(p, 'N', air3(u, -48, -36, -34) * k, air3(u, -14, -46, -22), air3(u, 62, 54, 30));
  foot(p, 'F', air3(u, 30, 36, 30) * k, air3(u, -52, -40, -2), air3(u, 10, 14, -10));
}
export function airBody(p: Pose, c: Ctx) {
  const u = c.u;
  p.air = 1; p.sx = air3(u, .955, 1, .97); p.sy = air3(u, 1.06, 1, 1.035);
  p.hip = air3(u, 4, 2, -2); p.tor = air3(u, 7, 5, -3); p.head = air3(u, -11, -1, 11);
}
export const jump: Clip = (p, c) => {
  airLegs(p, c); airBody(p, c); const u = c.u;
  arm(p, 'N', air3(u, -46, -66, -112), air3(u, -8, -36, -128)); arm(p, 'F', air3(u, 104, 84, 122), air3(u, 150, 118, 140));
};
export const land: Clip = (p, c) => {
  const k = 1 - smooth(c.q); stance(p, c, 1 + .25 * k);
  p.y = 27 * k; p.hip = 6 * k; p.tor = 15 * k; p.head = 9 * k; p.hy = 3 * k;
  arm(p, 'N', lerp(c.rest.aN0, -48, k), lerp(c.rest.aN1, -12, k)); arm(p, 'F', lerp(c.rest.aF0, 58, k), lerp(c.rest.aF1, 84, k));
};
export const crouch: Clip = (p, c) => {
  stance(p, c, 1.2); const b = wave(c.T, 2.8);
  p.y = 31 + b; p.hip = 8; p.tor = 18 + b * .6; p.head = 2 - b; p.hy = 4;
  arm(p, 'N', -22, 34 + b * 2); arm(p, 'F', 34, 78 + b * 2);
};
export const skid: Clip = (p, c) => {
  p.legs = 'run'; const k = smooth(c.t / .07);
  p.x = -7 * k; p.y = 11 * k; p.hip = -7 * k; p.tor = -11 * k; p.head = 5 * k;
  foot(p, 'F', 48, 0, 0); foot(p, 'F', p.fFx, -3, -14, k); foot(p, 'N', -10, 0, 0);
  arm(p, 'N', 34, 82); arm(p, 'F', 92, 128);
};
export const dash: Clip = (p, c) => {
  p.legs = 'run'; p.air = 1; const k = Math.sin(clamp(c.q) * Math.PI);
  p.sx = 1 + .11 * k; p.sy = 1 - .07 * k; p.y = 6; p.hip = 14; p.tor = 24; p.head = 8;
  foot(p, 'N', -56, -16, 66); foot(p, 'F', 34, -26, 6);
  arm(p, 'N', -74, -58); arm(p, 'F', -40, -22);
};
/**
 * Giro su se stesso, vero: il corpo passa di fronte, di spalle e torna (turns < 0: prima di spalle).
 * a..b = quando gira, in frazione di q; open = quanto si aprono le braccia mentre va veloce.
 * Restituisce la velocità del giro, 0..1, per accordarci il resto della posa.
 */
export const twirl = (p: Pose, q: number, turns = 1, a = 0, b = .86, open = 26) => {
  const x = clamp((q - a) / (b - a)), k = Math.sin(Math.PI * Math.pow(x, .8)); p.yaw = -360 * turns * smooth(Math.pow(x, .8)); p.ab = open * k; return k;
};
/** capriola in avanti, raccolta a palla: si mette di profilo, rotola e si riapre */
export const flip = (p: Pose, c: Ctx, turns = 1, front = 1.45) => {
  p.legs = 'run'; const q = clamp(c.q), k = sstep(0, .22, q) * (1 - sstep(.68, 1, q)), e = 1 - Math.pow(1 - q, front);
  p.air = 1; p.rot = 360 * turns * e; p.yaw = 30 * k; p.sy = 1 - .1 * k; p.x = -26 * k; p.y = -14 * k; p.hip = 22 * k; p.tor = 40 * k; p.head = 52 * k; p.hx = -6 * k; p.hy = 8 * k;
  foot(p, 'N', lerp(-30, 2, k), lerp(-18, -62, k), lerp(30, 58, k)); foot(p, 'F', lerp(30, 20, k), lerp(-10, -60, k), lerp(-6, 46, k));
  arm(p, 'N', lerp(-60, 58, k), lerp(-40, 116, k)); arm(p, 'F', lerp(84, 74, k), lerp(118, 128, k));
};
