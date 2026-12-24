import { clamp, lerp, smooth, sstep, TAU, track } from '../engine/math';
import type { Pose } from '../rig/pose';
import { Clip, Ctx, Gait, air3, airBody, airLegs, arm, armAdd, breathe, crouch, dash, flip, foot, gait, jump, land, runArms, skid, stance, swing, twirl, wave } from './clips';

/**
 * COME SI MUOVE OGNI PERSONAGGIO
 * Qui stanno sia i numeri "di gioco" (velocità, salto, scatto) sia le animazioni di carattere.
 * Per ritoccare un movimento basta cambiare gli angoli: convenzioni in src/rig/pose.ts.
 * Per far girare qualcuno su se stesso c'è twirl() in clips.ts; il cambio di direzione è automatico.
 */
export interface Params {
  speed: number;      // px/s
  accel: number;      // px/s²
  jump: number;       // altezza del salto in px
  grav: number;       // px/s²
  fall: number;       // velocità massima di caduta
  dash: number;       // px/s durante lo scatto
  dashT: number;      // durata dello scatto
  djT: number;        // durata dell'animazione del doppio salto
  weight: number;     // 0..1 quanto fa tremare il pavimento
}
export interface MoveSet {
  par: Params; gait: Gait;
  idle: Clip; run: Clip; air: Clip; djump: Clip; dash: Clip; land: Clip; crouch: Clip; skid: Clip;
  /** gesto caratteristico: ogni tanto da fermo e alla conferma nel menu */
  flair: Clip; flairT: number;
}
const P = (o: Partial<Params> = {}): Params => ({ speed: 470, accel: 4600, jump: 225, grav: 2700, fall: 1250, dash: 1180, dashT: .2, djT: .42, weight: .3, ...o });
const make = (par: Params, g: Gait, o: Partial<MoveSet>): MoveSet => ({
  par, gait: g, idle: (p, c) => breathe(p, c), run: (p, c) => { gait(p, c, g); runArms(p, c); },
  air: jump, djump: (p, c) => flip(p, c), dash, land, crouch, skid, flair: (p, c) => breathe(p, c), flairT: 2, ...o,
});
/** finestra morbida: 0 -> 1 -> 0 fra a e b, con rampe di durata r (in frazione di q) */
const win = (q: number, a: number, b: number, r = .12) => sstep(a, a + r, q) * (1 - sstep(b - r, b, q));
const TWO = TAU * 2;

// ============================================================ TACMAR — pugile: guardia alta, pesi sulle punte
export const guard = (p: Pose, w = 1, n = 0, f = 0) => { arm(p, 'N', -10 + n, 150 + n * .4, 156, w); arm(p, 'F', 40 + f, 158 + f * .4, 164, w); };
const tacmarGait: Gait = { S: 98, lift: 92, bob: 6.5, lean: 17, sway: 3.2, head: 2 };
const tacmar = make(P({ speed: 490, jump: 220, dash: 1260, dashT: .19, weight: .4 }), tacmarGait, {
  idle: (p, c) => { breathe(p, c, 3, 1.5); p.head += 1.5; },
  run: (p, c) => { gait(p, c, tacmarGait); const s = swing(c); guard(p, 1, -26 * s, 26 * s); armAdd(p, 'N', 0, -14 * s); armAdd(p, 'F', 0, 14 * s); },
  air: (p, c) => { airLegs(p, c); airBody(p, c); guard(p); armAdd(p, 'N', air3(c.u, -14, -8, -44), air3(c.u, -10, 0, -26)); armAdd(p, 'F', air3(c.u, 34, 6, 28), air3(c.u, 26, 0, 12)); },
  djump: (p, c) => {                                       // montante in avvitamento
    const q = c.q, k = win(q, 0, 1, .3), up = track([[0, -.35], [.14, -.6], [.42, 1.05], [.7, 1], [1, .5]], q);
    airLegs(p, c); p.air = 1; p.hip = -8 * k; p.tor = lerp(18, -20, smooth(q * 3)) * k; p.head = -14 * k; p.sy = 1 + .1 * k; p.sx = 1 - .07 * k;
    guard(p, 1); arm(p, 'F', lerp(20, 146, up), lerp(96, 166, up), lerp(96, 168, up), 1);
    foot(p, 'N', -26, -6, 58, k); foot(p, 'F', 26, -56, 16, k); const v = twirl(p, q, 1, .1, .84, 0); p.tor *= 1 - .7 * v; p.hip *= 1 - .7 * v;   // più gira, più sta dritto
  },
  dash: (p, c) => {                                        // affondo di pugno
    const q = c.q, o = track([[0, 0], [.22, 1], [.72, 1], [1, .5]], q);
    dash(p, c); p.tor = 26; p.hip = 12; p.head = 2; guard(p); arm(p, 'F', 110, 116, 116, o); foot(p, 'F', 46, -14, -4); p.armFz = 1;
  },
  crouch: (p, c) => { crouch(p, c); guard(p, 1, 6, 4); },
  land: (p, c) => { land(p, c); guard(p, 1 - smooth(c.q) * .9, 0, 0); },
  skid: (p, c) => { skid(p, c); guard(p, 1, -18, 10); },
  flairT: 2.5,
  flair: (p, c) => {                                       // sinistro, sinistro, destro
    const q = c.q, w = win(q, 0, 1, .14), t = c.t, hop = Math.abs(Math.sin(t * 9)) * w;
    stance(p, c, 1.15); p.y = lerp(0, 7, w) - 7 * hop; foot(p, 'N', -c.L * .2, -5 * hop, 8 * hop); foot(p, 'F', c.L * .24, -5 * hop, 6 * hop);
    guard(p, w, 5 * Math.sin(t * 9), -5 * Math.sin(t * 9)); p.tor = 8 * w; p.head = 5 * w;
    const jab = (a: number, l = .1) => { const d = (q - a) / l; return d < 0 || d > 1 ? 0 : Math.pow(Math.sin(Math.pow(d, .55) * Math.PI), 1.2); };
    const j = jab(.24) + jab(.37), x = jab(.55, .17);
    arm(p, 'F', 92, 98, 98, clamp(j)); p.tor += 7 * j - 2; p.x += 7 * j;
    arm(p, 'N', 88, 94, 94, clamp(x)); p.tor += 17 * x; p.hip += 8 * x; p.x += 14 * x; p.head += 4 * x; if (j > .02) p.armFz = 1;
  },
});

// ============================================================ SARLUC — composto, una mano in tasca e una sull'ologramma
const sarlucGait: Gait = { S: 100, lift: 74, bob: 4, lean: 11, sway: 1.8, nod: 1.8, head: -2 };
export const palm = (p: Pose, a = 0, b = 0) => arm(p, 'F', 34 + a, 116 + b, 122 + b);
const sarluc = make(P({ speed: 475, jump: 225, dash: 1220 }), sarlucGait, {
  idle: (p, c) => { breathe(p, c, 3.8, .9); armAdd(p, 'F', 3 * wave(c.T, 3.8), 5 * wave(c.T, 3.8, .6), 7 * wave(c.T, 3.8, 1)); p.e0 = 1; },
  run: (p, c) => { gait(p, c, sarlucGait); const s = swing(c); armAdd(p, 'N', -5 * s, 0); arm(p, 'F', -14 + 26 * s, 50 + 24 * s, 66 + 20 * s); },
  air: (p, c) => { airLegs(p, c, .95); airBody(p, c); armAdd(p, 'N', -4, 0); arm(p, 'F', air3(c.u, 60, 70, 112), air3(c.u, 128, 112, 142)); },
  djump: (p, c) => {                                       // si appoggia su una curva di Bézier
    const k = win(c.q, 0, 1, .25); airLegs(p, { ...c, u: -.8 }); p.air = 1; p.tor = 8 * k; p.head = -12 * k; p.sy = 1 + .09 * k; p.sx = 1 - .06 * k;
    foot(p, 'N', -14, 0, 24, k); foot(p, 'F', 28, -50, 14, k); arm(p, 'F', lerp(30, 118, smooth(c.q * 2.4)), lerp(60, 158, smooth(c.q * 2.4))); twirl(p, c.q, 1, .04, .88, 0); p.e1 = 1 - c.q;
  },
  dash: (p, c) => { dash(p, c); p.tor = 17; p.hip = 9; p.head = 2; arm(p, 'N', c.rest.aN0 - 6, c.rest.aN1); arm(p, 'F', 92, 100); foot(p, 'N', -58, -10, 58); foot(p, 'F', 42, -14, -4); p.e2 = 1; },
  crouch: (p, c) => { crouch(p, c); arm(p, 'N', c.rest.aN0 + 8, c.rest.aN1 + 10); palm(p, 14); p.e0 = .8; },
  land: (p, c) => { const n0 = c.rest.aN0, n1 = c.rest.aN1; land(p, c); arm(p, 'N', n0 - 6 * (1 - c.q), n1); },
  skid: (p, c) => { skid(p, c); arm(p, 'N', c.rest.aN0 + 6, c.rest.aN1 + 6); arm(p, 'F', 80, 118); },
  flairT: 2.9,
  flair: (p, c) => {                                       // sposta i nodi con due dita
    breathe(p, c, 3.8, .9); const w = win(c.q, 0, 1, .16), a = Math.sin(c.q * TAU * 1.5);
    armAdd(p, 'F', (16 + 16 * a) * w, (6 + 20 * a) * w, (10 + 26 * a) * w); p.tor += 3 * w; p.head += (5 - 4 * a) * w; p.x += 2 * w; p.e0 = 1; p.e3 = c.q;
  },
});

// ============================================================ BARDAL — padel: rimbalza sulle punte, racchetta sempre pronta
const bardalGait: Gait = { S: 104, lift: 96, bob: 7, lean: 15, sway: 3, head: -1 };
const bardal = make(P({ speed: 505, jump: 235, dash: 1220 }), bardalGait, {
  idle: (p, c) => {                                        // palleggia con la pallina
    breathe(p, c, 2.6, 1.1); const b = c.T / .62 * TAU, hit = Math.pow(Math.max(0, Math.cos(b)), 3);
    p.y += 1.6 * hit; armAdd(p, 'F', -3 + 6 * hit, -7 * hit, -13 * hit + 3); p.head += 3 + 1.4 * Math.cos(b - .8); p.e0 = 1;
  },
  run: (p, c) => { gait(p, c, bardalGait); runArms(p, c, { sw: 58, el: 86 }); const s = swing(c), s2 = swing(c, .1); arm(p, 'F', -6 + 34 * s, 70 + 30 * s, 146 + 22 * s2); },
  air: (p, c) => { airLegs(p, c, 1.08); airBody(p, c); arm(p, 'N', air3(c.u, -50, 58, 40), air3(c.u, 10, 128, 96)); arm(p, 'F', air3(c.u, 60, -50, -96), air3(c.u, 110, -26, -112), air3(c.u, 140, 20, -90)); },
  djump: (p, c) => {                                       // smash in avvitamento
    const q = c.q, k = win(q, 0, 1, .22), s = track([[0, 60], [.26, 176], [.52, 188], [.74, 66], [1, 40]], q); airLegs(p, { ...c, u: -.5 }); p.air = 1;
    p.rot = 24 * k; p.tor = track([[0, 0], [.35, -16], [.72, 20], [1, 0]], q); p.head = -6 * k; p.sy = 1 + .06 * k; p.sx = 1 - .04 * k; twirl(p, q, 1, .06, .82, 0);
    foot(p, 'N', -24, -34, 70, k); foot(p, 'F', 18, -50, 34, k); arm(p, 'N', lerp(40, 118, k), lerp(70, 140, k)); arm(p, 'F', s, s + 20, s + 50); p.armFz = q > .72 ? 1 : 0;
  },
  dash: (p, c) => {                                        // scivolata
    dash(p, c); p.y = 34; p.tor = -22; p.hip = -16; p.head = 10; p.sy = 1; p.sx = 1.04;
    foot(p, 'F', 66, -4, -12); foot(p, 'N', 14, 0, 0); arm(p, 'N', -58, -30); arm(p, 'F', 62, 84, 96); p.armFz = 1;
  },
  crouch: (p, c) => { crouch(p, c); p.y += 3; arm(p, 'N', 36, 96); arm(p, 'F', 34, 74, 150); },
  land: (p, c) => { land(p, c); const k = 1 - c.q; arm(p, 'F', lerp(c.rest.aF0, 48, k), lerp(c.rest.aF1, 74, k), lerp(c.rest.aF2, 156, k)); },
  skid: (p, c) => { skid(p, c); arm(p, 'F', 70, 104, 158); },
  flairT: 1.9,
  flair: (p, c) => {                                       // rovescio a vuoto
    const q = c.q, w = win(q, 0, 1, .16); stance(p, c, 1.2); const s = track([[0, 0], [.32, -1], [.5, 1], [.72, 1], [1, 0]], q);
    p.y = 9 * w; p.x = 9 * s * w; p.tor = (6 + 16 * s) * w; p.hip = 6 * s * w; p.head = (2 - 8 * s) * w;
    arm(p, 'F', s < 0 ? lerp(c.rest.aF0, -80, -s) : lerp(c.rest.aF0, 112, s), s < 0 ? lerp(c.rest.aF1, -34, -s) : lerp(c.rest.aF1, 124, s), s < 0 ? lerp(c.rest.aF2, 20, -s) : lerp(c.rest.aF2, 118, s));
    arm(p, 'N', lerp(c.rest.aN0, s < 0 ? 54 : -56, Math.abs(s)), lerp(c.rest.aN1, s < 0 ? 96 : -10, Math.abs(s))); if (s > .1) p.armFz = 1;
  },
});

// ============================================================ MADSTE — scienziato: tutto trema, tutto è urgente
const madsteGait: Gait = { S: 96, lift: 84, bob: 7.5, lean: -4, sway: 5, nod: 5, head: -6 };
export const jit = (c: Ctx, f: number, s: number) => Math.sin(c.T * f + s) * .6 + Math.sin(c.T * f * 1.73 + s * 2.1) * .4;
export const mega = (p: Pose, c: Ctx, a = 0, b = 0) => arm(p, 'F', c.rest.aF0 + a, c.rest.aF1 + b, c.rest.aF2 + b);
const madste = make(P({ speed: 485, jump: 230, dash: 1200 }), madsteGait, {
  idle: (p, c) => { breathe(p, c, 1.7, 1.5); p.head += 1.3 * jit(c, 23, 1); p.x += .5 * jit(c, 31, 2); armAdd(p, 'N', 3 * jit(c, 9, 0), 7 * jit(c, 13, 3), 12 * jit(c, 17, 5)); armAdd(p, 'F', 1.5 * jit(c, 14, 4), 2.5 * jit(c, 19, 2)); },
  run: (p, c) => { gait(p, c, madsteGait); const s = swing(c); arm(p, 'N', -118 + 24 * s, -146 + 30 * s, -150 + 52 * swing(c, .12)); mega(p, c, 8 + 9 * s, 4 + 10 * s); },
  air: (p, c) => { airLegs(p, c, 1.15); airBody(p, c); p.legs = 'run'; const f = Math.sin(c.T * 26) * 14; foot(p, 'N', p.fNx - f, p.fNy, p.fNr); foot(p, 'F', p.fFx + f, p.fFy, p.fFr); arm(p, 'N', air3(c.u, -30, -110, -150) + f, air3(c.u, 10, -120, -170) + f * 1.6); mega(p, c, air3(c.u, 0, 16, 34), air3(c.u, -6, 10, 22)); },
  djump: (p, c) => {                                       // urlo verso il basso: lo spinge in su
    const k = win(c.q, 0, 1, .22); airLegs(p, c, 1.2); p.air = 1; p.tor = -14 * k; p.hip = -8 * k; p.head = 18 * k; p.sy = 1 + .1 * k; p.sx = 1 - .06 * k;
    foot(p, 'N', -34, -34, 60, k); foot(p, 'F', 34, -40, -10, k); mega(p, c, -22 * k, -122 * k); arm(p, 'N', -150, -164 + 14 * Math.sin(c.t * 40)); p.armFz = 1; p.e1 = k;
  },
  dash: (p, c) => {                                        // contraccolpo del megafono puntato all'indietro
    dash(p, c); p.tor = -10; p.hip = -14; p.head = 8; mega(p, c, -96, -250); arm(p, 'N', -108, -142 + 12 * Math.sin(c.t * 60)); foot(p, 'N', 28, -20, -18); foot(p, 'F', 56, -34, -24); p.e1 = 1;
  },
  land: (p, c) => { land(p, c); mega(p, c, 6 * (1 - c.q), -14 * (1 - c.q)); p.head += 5 * Math.sin(c.t * 40) * (1 - c.q); },
  crouch: (p, c) => { crouch(p, c); mega(p, c, 6, -4); arm(p, 'N', 14, 60 + 6 * jit(c, 17, 1)); p.head += 2 * jit(c, 25, 1); },
  skid: (p, c) => { skid(p, c); mega(p, c, 10, 6); arm(p, 'N', -120, -150 + 20 * Math.sin(c.t * 50)); },
  flairT: 2.2,
  flair: (p, c) => {                                       // proclama
    const w = win(c.q, .02, .98, .14), s = win(c.q, .26, .86, .08), tr = Math.sin(c.t * 46) * s; breathe(p, c, 1.7, 1.5 * (1 - w));
    p.tor += lerp(-8, 9, s) * w; p.head += lerp(-12, 7, s) * w + 1.6 * tr; p.y += 5 * s; p.x += 5 * s + tr; p.sy = 1 + .03 * s;
    armAdd(p, 'F', lerp(-8, 14, s) * w, lerp(6, -8, s) * w); arm(p, 'N', -96, -140 + 16 * Math.sin(c.t * 22), -150 + 30 * Math.sin(c.t * 22 - .8), w); p.e0 = s;
  },
});

// ============================================================ CAPFRA — passo lungo, il cappotto arriva sempre dopo
const capfraGait: Gait = { S: 112, lift: 78, bob: 4.5, lean: 10, sway: 1.8, nod: 1.6, head: -3 };
const capfra = make(P({ speed: 480, jump: 230, dash: 1240, dashT: .2 }), capfraGait, {
  idle: (p, c) => { breathe(p, c, 4.2, 1); armAdd(p, 'F', 3 * wave(c.T, 4.2), 5 * wave(c.T, 4.2, .6), 8 * wave(c.T, 4.2, 1)); p.e0 = 1; },
  run: (p, c) => { gait(p, c, capfraGait); const s = swing(c); armAdd(p, 'N', -5 * s, -3 * s); arm(p, 'F', -30 + 26 * s, 10 + 28 * s, 38 + 24 * s); },
  air: (p, c) => { airLegs(p, c, 1.05); airBody(p, c); armAdd(p, 'N', air3(c.u, 4, -8, -18), air3(c.u, 2, -6, -12)); arm(p, 'F', air3(c.u, 72, 88, 116), air3(c.u, 112, 104, 126)); },
  djump: (p, c) => {                                       // un avatar le fa da gradino
    const k = win(c.q, 0, 1, .25); airLegs(p, { ...c, u: -.7 }); p.air = 1; p.tor = 6 * k; p.head = -10 * k; p.sy = 1 + .09 * k; p.sx = 1 - .06 * k; p.rot = 0;
    foot(p, 'N', -6, 2, 20, k); foot(p, 'F', 30, -46, 24, k); armAdd(p, 'N', -14 * k, -8 * k); arm(p, 'F', 118, 132); twirl(p, c.q, 1, .04, .9, 0); p.e1 = 1 - c.q;
  },
  dash: (p, c) => { dash(p, c); p.tor = 20; p.hip = 10; p.head = 0; arm(p, 'N', c.rest.aN0 - 16, c.rest.aN1 - 10); arm(p, 'F', 84, 92); foot(p, 'N', -64, -8, 52); foot(p, 'F', 50, -16, 4); p.e2 = Math.sin(c.q * Math.PI); },
  crouch: (p, c) => { crouch(p, c); p.tor = 12; arm(p, 'N', c.rest.aN0 + 8, c.rest.aN1 + 14); arm(p, 'F', 46, 92); p.e0 = .8; },
  flairT: 2.8,
  flair: (p, c) => {                                       // scorre gli avatar e butta indietro i capelli
    breathe(p, c, 4.2, 1); const q = c.q, w = win(q, 0, .72, .14), a = Math.sin(sstep(.08, .62, q) * TAU * 1.5), f = win(q, .6, 1, .16);
    armAdd(p, 'F', (12 + 14 * a) * w, (8 + 20 * a) * w, (12 + 26 * a) * w); p.head += (5 - 3 * a) * w - 13 * f; p.tor += 3 * w - 5 * f; p.e0 = 1; p.e3 = q;
  },
});

// ============================================================ CICGIU — non corre: si sposta. Levita sopra le regole
export const hover = (p: Pose, c: Ctx, h = 15) => { p.legs = 'run'; p.y = -h + 4 * wave(c.T, 2.6); const s = 2.4 * wave(c.T, 2.6, 1); foot(p, 'N', -20, p.y - 1, 24 + s); foot(p, 'F', 18, p.y + 1, 18 + s); };
const cicgiuGait: Gait = { S: 90, lift: 0, bob: 0, lean: 12 };
const cicgiu = make(P({ speed: 455, accel: 2900, jump: 240, grav: 2300, fall: 900, dash: 1500, dashT: .17, weight: .05 }), cicgiuGait, {
  idle: (p, c) => { breathe(p, c, 4.6, .8); hover(p, c, 13); p.head += 1.4 * wave(c.T, 5.2); p.tor += .8 * wave(c.T, 5.2, .8); p.e0 = 1; },
  run: (p, c) => { hover(p, c, 20); const v = sstep(0, .8, c.v); p.hip = 11 * v; p.tor = 7 * v + wave(c.T, 1.6); p.head = -3 * v; foot(p, 'N', -34 * v - 10, p.y - 12 * v, 30 + 26 * v); foot(p, 'F', -16 * v + 8, p.y - 7 * v, 22 + 24 * v); p.e0 = 1; },
  air: (p, c) => { p.legs = 'run'; airBody(p, c); p.y = 0; foot(p, 'N', -20, air3(c.u, 0, -8, -4), air3(c.u, 58, 30, 14)); foot(p, 'F', 14, air3(c.u, -4, -14, -2), air3(c.u, 50, 26, 6)); p.e0 = 1; },
  djump: (p, c) => { p.legs = 'run'; const k = win(c.q, 0, 1, .25); p.air = 1; p.sy = 1 + .1 * k; p.sx = 1 - .07 * k; p.head = -12 * k; p.tor = -3 * k; foot(p, 'N', -14, -14 * k, 48); foot(p, 'F', 12, -20 * k, 44); twirl(p, c.q, 1, .04, .92); p.e0 = 1; p.e1 = k; },
  dash: (p, c) => { p.legs = 'run'; const k = Math.sin(clamp(c.q) * Math.PI); p.air = 1; twirl(p, c.q, 1, 0, 1); p.sx = 1 - .3 * k; p.sy = 1 + .16 * k; p.y = -16; p.hip = 6; foot(p, 'N', -18, -20, 40); foot(p, 'F', 14, -20, 36); p.e2 = k; },
  land: (p, c) => { const k = 1 - smooth(c.q); hover(p, c, 12); p.y += 14 * k; foot(p, 'N', -20, Math.min(0, p.y), 10); foot(p, 'F', 18, Math.min(0, p.y), 6); p.tor = 5 * k; p.head = 7 * k; p.e0 = 1; },
  crouch: (p, c) => { p.legs = 'run'; p.y = 16 + wave(c.T, 3); p.head = 8; p.tor = 4; foot(p, 'N', -26, 0, 0); foot(p, 'F', 24, 0, 0); p.sx = 1.03; p.sy = .97; p.e0 = .7; },
  skid: (p, c) => { hover(p, c, 18); p.hip = -9; p.tor = -7; p.head = 4; foot(p, 'N', 10, p.y - 4, -8); foot(p, 'F', 30, p.y - 8, -14); p.e0 = 1; },
  flairT: 3.2,
  flair: (p, c) => { const w = win(c.q, 0, 1, .2); breathe(p, c, 4.6, .8); hover(p, c, 13 + 17 * w); p.head -= 9 * w; p.sy = 1 + .02 * w; p.e0 = 1; p.e3 = w; },
});

// ============================================================ LINSIM — corre con la testa altrove
const linsimGait: Gait = { S: 102, lift: 82, bob: 5, lean: 16, sway: 2.2, nod: 2.2, head: 7 };
const linsim = make(P({ speed: 480, jump: 232, dash: 1240 }), linsimGait, {
  idle: (p, c) => { breathe(p, c, 4.4, 1.1); const tap = Math.pow(Math.max(0, wave(c.T, .9)), 6) * sstep(.2, .6, wave(c.T, 7.3)); armAdd(p, 'F', 0, 0, 5 * tap); p.head += 1.2; p.e0 = 1; },
  run: (p, c) => { gait(p, c, linsimGait); const s = swing(c); armAdd(p, 'N', -6 * s, -3 * s); arm(p, 'F', -20 + 34 * s, 34 + 36 * s, 44 + 36 * s); p.armFz = -1; },
  air: (p, c) => { airLegs(p, c); airBody(p, c); p.head += 5; armAdd(p, 'N', air3(c.u, 4, -8, -18), 0); arm(p, 'F', air3(c.u, 52, 74, 112), air3(c.u, 104, 104, 132)); p.armFz = -1; },
  djump: (p, c) => {                                       // volta pagina, letteralmente
    const k = win(c.q, 0, 1, .25); airLegs(p, { ...c, u: -.7 }); p.air = 1; p.tor = 9 * k; p.head = -8 * k; p.sy = 1 + .09 * k; p.sx = 1 - .06 * k;
    foot(p, 'N', -10, 0, 26, k); foot(p, 'F', 28, -48, 18, k); const s = smooth(c.q * 2.2); arm(p, 'F', lerp(10, 124, s), lerp(40, 146, s)); twirl(p, c.q, -1, .02, .9, 0); p.armFz = -1; p.e1 = 1 - c.q;
  },
  dash: (p, c) => { dash(p, c); p.tor = 24; p.hip = 12; p.head = 12; arm(p, 'N', c.rest.aN0 - 8, c.rest.aN1 - 6); arm(p, 'F', -70, -54); p.armFz = -1; foot(p, 'N', -62, -12, 60); foot(p, 'F', 40, -22, 4); p.e2 = Math.sin(c.q * Math.PI); },
  land: (p, c) => { const f = [c.rest.aF0, c.rest.aF1]; land(p, c); arm(p, 'N', c.rest.aN0 - 8 * (1 - c.q), c.rest.aN1); arm(p, 'F', lerp(24, 62, 1 - c.q), lerp(58, 92, 1 - c.q)); void f; p.armFz = -1; },
  crouch: (p, c) => { crouch(p, c); p.head = 12; arm(p, 'N', c.rest.aN0 + 8, c.rest.aN1 + 8); arm(p, 'F', 40, 96); p.armFz = -1; },
  skid: (p, c) => { skid(p, c); arm(p, 'N', c.rest.aN0 + 8, c.rest.aN1); arm(p, 'F', 84, 118); p.armFz = -1; },
  flairT: 3.2,
  flair: (p, c) => {                                       // sospiro
    breathe(p, c, 4.4, .6); const i = track([[0, 0], [.3, 1], [.42, 1], [.62, -.9], [1, 0]], c.q); p.tsy += .03 * i; p.y -= 2.2 * i; p.tor -= 3 * i; p.head += -6 * i + 3 * Math.sin(sstep(.6, 1, c.q) * TAU); p.hy -= 3 * i; armAdd(p, 'N', -2 * i, 0); p.e0 = 1; p.e3 = c.q;
  },
});

// ============================================================ BECALE — dopo le 18: il pavimento si muove, lui no
const becaleGait: Gait = { S: 92, lift: 70, bob: 7, lean: 9, sway: 5, nod: 6, head: -4 };
export const drunk = (c: Ctx) => wave(c.T, 2.7) * .7 + wave(c.T, 1.63, 1) * .3;
/** un sorso, q da 0 a 1: su, labbra, testa indietro, tre sorsi, giù. Il braccio che arriva al viso è un disegno apposta (canale sip) */
export const gulp = (p: Pose, c: Ctx, q: number) => {
  const up = sstep(.05, .25, q) * (1 - sstep(.72, .9, q)), sip = sstep(.1, .27, q) * (1 - sstep(.7, .82, q)), tilt = win(q, .25, .74, .1), g = tilt * Math.sin(clamp((q - .34) / .34) * 3 * TAU);
  p.tor += 4 * win(q, 0, .2, .08) - 8 * tilt; p.head += 6 * win(q, 0, .24, .1) - (20 + 1.5 * g) * tilt + 5 * win(q, .78, 1, .1); p.x += 3 * tilt; p.hip -= 2 * tilt; p.hy -= 1.4 * g;
  arm(p, 'F', lerp(c.rest.aF0, 96, up), lerp(c.rest.aF1, 150, up), track([[0, c.rest.aF2], [.12, 172], [.26, 240], [.36, 276], [.66, 283], [.73, 236], [.8, 186], [.88, 166], [1, c.rest.aF2]], q) + 2.5 * g); armAdd(p, 'N', -9 * tilt, -13 * tilt); p.sip = sip; p.e3 = tilt;
};
const becale = make(P({ speed: 455, accel: 3600, jump: 222, dash: 1160, dashT: .26, djT: .4 }), becaleGait, {
  idle: (p, c) => { breathe(p, c, 3.6, 1.2); const a = wave(c.T, 3.1), b = wave(c.T, 3.1, .9); p.x += 5 * a; p.hip += 2.2 * a; p.tor -= 3.2 * b; p.head += 4 * wave(c.T, 3.1, 1.5); armAdd(p, 'F', 4 * b, 5 * b, 7 * wave(c.T, 3.1, 1.8)); armAdd(p, 'N', -4 * b, -5 * b); },
  run: (p, c) => { gait(p, c, becaleGait); const s = swing(c), d = drunk(c); p.tor += 6 * d; p.head -= 7 * d; p.x += 5 * d; arm(p, 'N', -34 - 40 * s, -20 - 46 * s); armAdd(p, 'F', 10 + 12 * s + 8 * d, 10 * s + 6 * d, 12 * swing(c, .12) + 10 * d); },
  air: (p, c) => { airLegs(p, c, 1.1); airBody(p, c); p.tor += 6 * drunk(c); arm(p, 'N', air3(c.u, -30, -80, -124), air3(c.u, -10, -80, -140)); armAdd(p, 'F', air3(c.u, 6, 22, 40), air3(c.u, -4, 16, 34), air3(c.u, -8, 10, 26)); },
  djump: (p, c) => {                                       // la bottiglia fa da razzo
    const k = win(c.q, 0, 1, .22); airLegs(p, c, 1.1); p.air = 1; p.tor = -10 * k; p.head = 14 * k; p.sy = 1 + .1 * k; p.sx = 1 - .06 * k; p.rot = -10 * k + 7 * Math.sin(c.q * TAU) * k;
    foot(p, 'N', -30, -30, 56, k); foot(p, 'F', 32, -42, 0, k); arm(p, 'F', lerp(c.rest.aF0, 74, k), lerp(c.rest.aF1, 92, k), lerp(c.rest.aF2, -6, k)); arm(p, 'N', -120, -140); p.e1 = k;
  },
  dash: (p, c) => {                                        // capitombolo (la bottiglia non si rovescia)
    const k = Math.sin(clamp(c.q) * Math.PI); flip(p, c, 1, 1.15); const r = p.rot * Math.PI / 180, up = 66 * k; p.x -= Math.sin(r) * up; p.y -= Math.cos(r) * up; armAdd(p, 'F', 20 * k, 40 * k, 50 * k);
  },
  crouch: (p, c) => { crouch(p, c); p.tor += 4 * drunk(c); arm(p, 'N', -10, 30); arm(p, 'F', c.rest.aF0 + 14, c.rest.aF1 + 10, c.rest.aF2 + 8); },
  land: (p, c) => { land(p, c); const k = 1 - c.q; arm(p, 'F', c.rest.aF0 + 20 * k, c.rest.aF1 + 14 * k, c.rest.aF2 + 18 * k); p.tor += 8 * Math.sin(c.t * 22) * k; },
  skid: (p, c) => { skid(p, c); arm(p, 'N', -80, -60); arm(p, 'F', c.rest.aF0 + 30, c.rest.aF1 + 20, c.rest.aF2 + 24); },
  flairT: 3.4,
  flair: (p, c) => { breathe(p, c, 3.6, .7 * (1 - sstep(.05, .25, c.q) * (1 - sstep(.72, .9, c.q)))); gulp(p, c, c.q); },
});

// ============================================================ BENMIR — balla. Anche quando corre
const benmirGait: Gait = { S: 112, lift: 104, bob: 8, lean: 13, sway: 2.6, nod: 2.4, head: -4 };
const benmir = make(P({ speed: 500, jump: 246, grav: 2350, fall: 980, dash: 1220, dashT: .24, djT: .46 }), benmirGait, {
  idle: (p, c) => {                                        // sente una musica che noi no
    breathe(p, c, 3.2, .9); const b = c.T * TAU / 1.9, a = Math.sin(b), d = Math.sin(b - .9);
    p.x += 5 * a; p.hip += 3.2 * a; p.tor -= 4.4 * d; p.head += 3.2 * Math.sin(b - 1.5); p.y += 2.2 * Math.abs(a); foot(p, 'F', c.rest.fFx, 0, -7 * Math.max(0, Math.sin(b * 2)));
    armAdd(p, 'N', -7 * d, -10 * d); armAdd(p, 'F', 6 * d, 11 * d); p.e0 = 1;
  },
  run: (p, c) => { gait(p, c, benmirGait); const s = swing(c); arm(p, 'N', -26 - 40 * s, 0 - 46 * s, 6 - 48 * s); arm(p, 'F', 26 + 22 * s, 112 + 16 * s, 126 + 16 * s); p.e0 = 1; },
  air: (p, c) => { airLegs(p, c, 1.25); airBody(p, c); arm(p, 'N', air3(c.u, -58, -82, -108), air3(c.u, -40, -84, -122)); arm(p, 'F', air3(c.u, 128, 134, 150), air3(c.u, 160, 160, 170)); p.e0 = 1; },
  djump: (p, c) => {                                       // il kite prende vento
    const k = win(c.q, 0, 1, .25); p.legs = 'run'; p.air = 1; twirl(p, c.q, 1, 0, .92, 0); p.sx = 1 - .05 * k; p.sy = 1 + .1 * k; p.tor = -5 * k; p.head = -12 * k;
    foot(p, 'N', -10, 2, 58); foot(p, 'F', 10, -46, 34); arm(p, 'N', -58, -30); arm(p, 'F', 160, 178); p.e0 = 1; p.e1 = k;
  },
  dash: (p, c) => {                                        // piroetta
    const k = Math.sin(clamp(c.q) * Math.PI); p.legs = 'run'; p.air = 1; twirl(p, c.q, 1, 0, 1, 74); p.y = 2; p.tor = 8; p.hip = 6; p.head = 0;
    foot(p, 'N', -8, -4, 46); foot(p, 'F', 6 + 40 * k, -20 - 26 * k, 14); arm(p, 'N', 96, 104); arm(p, 'F', 84, 92); p.e0 = 1; p.e2 = k;
  },
  crouch: (p, c) => { crouch(p, c); arm(p, 'N', -50, -10); arm(p, 'F', 70, 112); p.e0 = 1; },
  skid: (p, c) => { skid(p, c); arm(p, 'N', -66, -40); arm(p, 'F', 118, 140); p.e0 = 1; },
  land: (p, c) => { land(p, c); const k = 1 - c.q; arm(p, 'N', lerp(c.rest.aN0, -86, k), lerp(c.rest.aN1, -74, k)); arm(p, 'F', lerp(c.rest.aF0, 90, k), lerp(c.rest.aF1, 104, k)); p.e0 = 1; },
  flairT: 2.3,
  flair: (p, c) => {                                       // doppio giro e posa
    const q = c.q, w = win(q, 0, 1, .16); stance(p, c, lerp(1, .3, win(q, .08, .66, .12))); twirl(p, q, 2, .12, .62, 78);
    const s = win(q, .1, .66, .1), f = win(q, .56, 1, .12); p.y = 10 * win(q, 0, .2, .08) - 6 * s + 7 * f; p.tor = -7 * f; p.head = -9 * f - 4 * s; p.hip = 5 * f;
    foot(p, 'N', p.fNx, -4 * s, 40 * s); foot(p, 'F', lerp(p.fFx, 12, s), -40 * s, 24 * s); foot(p, 'F', c.L * .5, 0, -10, f);
    arm(p, 'N', lerp(lerp(c.rest.aN0, -96, s), -74, f), lerp(lerp(c.rest.aN1, -84, s), -58, f), undefined, w); arm(p, 'F', lerp(lerp(c.rest.aF0, 98, s), 148, f), lerp(lerp(c.rest.aF1, 104, s), 168, f), undefined, w); p.e0 = 1;
  },
});

// ============================================================ FRAIVA — braccia conserte, sempre. Il pavimento collabora
const fraivaGait: Gait = { S: 88, lift: 72, bob: 8, lean: 9, sway: 3.4, nod: 2.2, head: 1, sink: 6 };
const fraiva = make(P({ speed: 420, accel: 3400, jump: 205, grav: 3000, fall: 1450, dash: 1240, dashT: .22, weight: 1 }), fraivaGait, {
  idle: (p, c) => { breathe(p, c, 3.8, 1.7); const on = sstep(.1, .5, wave(c.T, 6.1)); foot(p, 'F', c.rest.fFx, 0, -9 * on * Math.pow(Math.max(0, Math.sin(c.T * 11)), .6)); p.head += 1.5 * wave(c.T, 7); },
  run: (p, c) => { gait(p, c, fraivaGait); p.tor += 2 * swing(c); },
  air: (p, c) => { airLegs(p, c, .95); airBody(p, c); p.tor *= .6; p.head *= .6; },
  djump: (p, c) => { const k = win(c.q, 0, 1, .22); airLegs(p, c); p.air = 1; p.tor = -7 * k; p.head = -9 * k; p.sy = 1 + .1 * k; p.sx = 1 - .07 * k; foot(p, 'N', -30, lerp(-30, 0, smooth(c.q * 4)), 0, k); foot(p, 'F', 30, lerp(-44, 0, smooth(c.q * 4)), 0, k); p.e1 = k; },
  dash: (p, c) => { dash(p, c); p.tor = 22; p.hip = 14; p.head = 12; foot(p, 'N', -60, -6, 52); foot(p, 'F', 32, -20, 0); p.e2 = Math.sin(c.q * Math.PI); },
  land: (p, c) => { land(p, c); p.y *= .85; p.tor *= .7; },
  crouch: (p, c) => { crouch(p, c); p.tor = 9; p.head = 9; },
  flairT: 2.3,
  flair: (p, c) => {                                       // scrocchia il collo, la luce trema
    breathe(p, c, 3.8, 1); const q = c.q, a = win(q, .08, .42, .1), b = win(q, .46, .8, .08); p.head += -15 * a + 17 * b; p.hx += -4 * a + 4 * b; p.hy += 3 * (a + b); p.tsy += .035 * win(q, .7, 1, .12); p.tsx += .02 * win(q, .7, 1, .12); p.e3 = b;
  },
});

export const MOVES: Record<string, MoveSet> = { tacmar, sarluc, bardal, madste, capfra, cicgiu, linsim, becale, benmir, fraiva };
void TWO; void stance;
