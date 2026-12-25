import { Container, Graphics } from 'pixi.js';
import type { Cast, Kit, KitDef } from '../../combat/kit';
import { mixTint } from '../../combat/arena';
import type { Foe } from '../../combat/foe';
import { VH, game } from '../../engine/app';
import { DEG, clamp, ease, lerp, rng, smooth } from '../../engine/math';
import { shapes } from '../../fx/fx';
import { P2, band, starburst } from '../../fx/strokes';
import { bit, sweep } from './basic';
import { BACK, OUT, Pz, SNAP, anim, morph, ready, win } from './anim';
import { A as Arc, CREAM, DIM, F, GOLD, INK, L } from './icons';

/**
 * BENMIR, danza e vento. Verbo: TRASCINA. Tutto va a tempo con la musica della sala: chi preme sul battere colpisce di più e
 * ricarica prima. I bersagli non vengono picchiati, vengono invitati a ballare; poi il kite li porta via.
 */
const SILVER = 0xc9c2c4, WINE = 0x8d3c3a, ROSE = 0xd08a86, AMB = 0xe0a04e, PALE = 0xf3eadc, FLOOR = [WINE, AMB, ROSE, PALE];
/** scarto dalla battuta più vicina, in battute: negativo = in anticipo */
const off = (b: number) => b - Math.round(b);
const onFloor = (k: Kit) => k.m.floor && Math.abs(k.a.x - k.m.floor.x) < k.m.floor.w + 30 && k.a.grounded;
const petals = (k: Kit, x: number, y: number, n: number, v = 260) => { for (let i = 0; i < n; i++) k.A.fx.emit({ tex: shapes().shard, x: x + k.A.rnd(-20, 20), y: y + k.A.rnd(-20, 20), vx: k.A.rnd(-1, 1) * v, vy: k.A.rnd(-1.1, .2) * v, g: 190, drag: 1.7, life: k.A.rnd(.6, 1.4), r: k.A.rnd(0, 6), vr: k.A.rnd(-7, 7), s0: k.A.rnd(.1, .24), s1: .05, tint: i % 3 ? WINE : ROSE, a0: .95 }); };

// ================================================================== le pose: nomi e numeri di una lezione di ballo
const S: Record<string, Pz> = {
  su: { yaw: -14, aF0: 138, aF1: 146, aF2: 150, aN0: -52, aN1: 38, aN2: 60, hip: 9, tor: -11, head: -6, fNx: -44, fNy: 0, fNr: 0, fFx: 40, fFy: 0, fFr: -6, x: 6, y: 0, sy: 1.02 },
  giu: { yaw: 10, aF0: 34, aF1: 28, aF2: 24, aN0: -70, aN1: -60, aN2: -60, hip: -8, tor: 10, head: 8, fNx: -48, fNy: 0, fNr: 0, fFx: 34, fFy: 0, fFr: 0, x: 0, y: 8, sy: .98 },
  gamba: { yaw: 34, aF0: 96, aF1: 102, aF2: 106, aN0: -104, aN1: -110, aN2: -112, tor: -20, hip: -12, head: 14, fNx: -6, fNy: 0, fNr: 24, fFx: 92, fFy: -86, fFr: -54, x: 0, y: -4, sy: 1 },
  due: { yaw: -10, aF0: 158, aF1: 172, aF2: 176, aN0: -40, aN1: 44, aN2: 70, tor: -6, head: -10, hip: 7, x: 4, y: -4, sy: 1.04, fNx: -30, fNy: 0, fNr: 0, fFx: 34, fFy: 0, fFr: -8 },
  scivola: { yaw: 6, aF0: 118, aF1: 128, aF2: 134, aN0: -112, aN1: -124, aN2: -130, tor: -22, hip: -16, head: 14, x: 10, y: 58, sy: 1, fNx: -62, fNy: -6, fNr: 70, fFx: 86, fFy: 0, fFr: -14 },
  inchino: { yaw: -2, aF0: 66, aF1: 40, aF2: 30, aN0: -96, aN1: -104, aN2: -108, tor: 40, hip: 16, head: 22, x: -6, y: 0, sy: 1, fNx: -46, fNy: 0, fNr: 0, fFx: 24, fFy: 0, fFr: 0 },
  salto: { yaw: 0, aF0: 150, aF1: 164, aF2: 172, aN0: -128, aN1: -146, aN2: -152, tor: -8, hip: 6, head: -12, x: 0, y: -84, sy: 1.06, fNx: -40, fNy: -58, fNr: 60, fFx: 34, fFy: -66, fFr: 16 },
};
const casque = anim([
  [.09, { yaw: 24, aF0: 104, aF1: 112, aF2: 116, aN0: -86, aN1: -78, tor: -9, hip: -4, head: -4, y: 4, fNx: -42, fFx: 30 }, OUT], [.17, { aF0: 72, aF1: 92, aF2: 96, aN0: 62, aN1: 90, aN2: 96, tor: 9, hip: 4, head: 3, y: -4, fNx: -20, fNy: 0, fNr: 20, fFx: 20, fFy: -8 }, SNAP], [.54, { tor: 6, y: -6 }],
  [.62, { yaw: 8, aF0: 74, aF1: 82, aF2: 84, aN0: 40, aN1: 72, aN2: 80, tor: 30, hip: 14, head: 16, x: 12, y: 16, fNx: -64, fNy: 0, fNr: 20, fFx: 52, fFy: 0, fFr: 0 }, BACK], [.82, { tor: 33, y: 18 }], [.89, { tor: 4, hip: 2, head: 0, y: 6, yaw: 26, aF0: 40, aF1: 52, aF2: 58, aN0: 20, aN1: 40 }, OUT],
  [.95, { yaw: 40, aF0: 116, aF1: 104, aF2: 100, aN0: 100, aN1: 98, aN2: 98, tor: 22, hip: 14, head: -6, x: 18, y: 8, fNx: -66, fNr: 38, fFx: 58 }, SNAP], [1.08, { tor: 19 }], [1.25, { yaw: null, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null, aN2: null, tor: null, hip: null, head: null, x: null, y: null, fNx: null, fNy: null, fNr: null, fFx: null, fFy: null, fFr: null }],
]);
const solo = anim([
  [.12, { aF0: 40, aF1: 60, aF2: 70, aN0: 40, aN1: 60, aN2: 66, tor: 10, hip: 6, head: 6, y: 13, sy: .95, fNx: -20, fNy: 0, fFx: 20, fFy: 0 }, OUT], [.22, { aF0: 96, aF1: 102, aF2: 106, aN0: -104, aN1: -110, aN2: -112, tor: -15, hip: -9, head: 11, y: -8, sy: 1.03, fNx: -4, fNr: 30, fFx: 96, fFy: -80, fFr: -50 }, SNAP], [.52, { y: -6 }],
  [.66, { aF0: 138, aF1: 146, aF2: 150, aN0: -52, aN1: 38, aN2: 60, tor: -9, hip: 7, head: -6, y: 5, sy: 1, fNx: -40, fNr: 0, fFx: 38, fFy: 0, fFr: 0 }, BACK], [.8, { tor: -10 }], [1, { aF0: null, aF1: null, aF2: null, aN0: null, aN1: null, aN2: null, tor: null, hip: null, head: null, y: null, fNx: null, fNy: null, fNr: null, fFx: null, fFy: null, fFr: null }],
]);
const strambata = anim([
  [.1, { y: 17, tor: 13, hip: 9, head: 9, aF0: 44, aF1: 60, aF2: 66, aN0: -84, aN1: -76, aN2: -74, sy: .94, fNx: -34, fFx: 32 }, OUT], [.18, { y: -10, tor: -13, hip: 25, head: -11, aF0: 158, aF1: 174, aF2: 178, aN0: -70, aN1: -50, aN2: -44, sy: 1.06, yaw: 12, fNx: 26, fNy: -30, fNr: -10, fFx: 76, fFy: -58, fFr: -30 }, SNAP],
  [.62, { tor: -9, hip: 20, fFx: 66 }], [.74, { tor: 6, hip: 4, head: 2, aF0: 134, aF1: 150, aF2: 160, aN0: -92, aN1: -96, aN2: -98, sy: 1, y: 0, fNx: -34, fNy: -14, fNr: 30, fFx: 40, fFy: -16, fFr: 0 }], [.98, { y: null, tor: null, hip: null, head: null, yaw: null, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null, aN2: null, fNx: null, fNy: null, fNr: null, fFx: null, fFy: null, fFr: null }],
]);
const tacco = anim([
  [.13, { yaw: -6, aF0: 128, aF1: 150, aF2: 160, aN0: -40, aN1: 40, aN2: 66, tor: -9, hip: -4, head: 6, y: -7, sy: 1.04, fNx: -14, fNr: 0, fFx: 34, fFy: -48, fFr: -34 }, OUT], [.2, { y: -10 }], [.25, { yaw: 4, aF0: 40, aF1: 30, aF2: 26, aN0: -84, aN1: -76, aN2: -74, tor: 12, hip: 8, head: 8, y: 12, sy: .95, fNx: -40, fNr: 16, fFx: 44, fFy: 0, fFr: 0 }, SNAP], [.4, { y: 9 }],
  [.7, { yaw: null, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null, aN2: null, tor: null, hip: null, head: null, y: null, sy: 1, fNx: null, fNr: null, fFx: null, fFy: null, fFr: null }],
]);

/** ultimo ballo: posa per posa sul battere, compresa una piroetta */
const SHOW = ['su', 'giu', 'gamba', 'due', 'scivola', 'inchino'], COUNT = ['un', 'due', 'tre', 'un', 'due', 'tre'];

// ================================================================== kite e vento
/** giro completo della vela davanti a BENMIR: si carica in alto dietro, si tuffa, passa a filo di pavimento e risale. Posto rispetto ai piedi */
function loop(t: number, d: number) { const q = clamp((t - .05) / .62), h = (-125 + 372 * ease.io3(clamp(q * .96 + .04 * q))) * DEG, r = 172 + 74 * Math.sin(q * Math.PI); return { x: d * (74 + 150 * Math.sin(q * Math.PI) + Math.cos(h) * r), y: Math.min(-74, -262 + Math.sin(h) * (r - 10)), s: 1 + 1.7 * Math.sin(Math.pow(q, .8) * Math.PI), q: smooth(t / .08) * (1 - smooth((t - .6) / .14)) }; }

// ================================================================== pista
interface Dance { x: number; w: number; t: number; T: number; y: number }
/** piastrelle luminose: due file in prospettiva, i colori cambiano a ogni battuta */
function tiles(g: Graphics, x: number, y: number, w: number, spread: number, b: number, a: number, rows = 2) {
  const n = Math.round(w / 40), i0 = Math.floor(b), f = b - i0; for (let r = 0; r < rows; r++) { const y0 = y + 5 + r * 27, y1 = y0 + 24 + r * 2, s0 = 1 + r * .075, s1 = 1 + (r + .9) * .075; for (let i = -n; i < n; i++) { const m = Math.abs(i + .5) / n; if (m > spread) continue; const u0 = i * 40 + 2, u1 = u0 + 36, h = ((i * 7 + r * 3 + i0 * 5) % 4 + 4) % 4, on = (i + r + i0) % 2 === 0, e = on ? .95 - .5 * f : .2, pop = clamp((spread - m) * n * .5); g.poly([x + u0 * s0, y0, x + u1 * s0, y0, x + u1 * s1, y1, x + u0 * s1, y1]).fill({ color: mixTint(FLOOR[h], 0x17151a, on ? .1 : .5), alpha: a * e * pop }); if (on) g.poly([x + u0 * s0, y0, x + u1 * s0, y0, x + u1 * s0, y0 + 4, x + u0 * s0, y0 + 4]).fill({ color: PALE, alpha: a * .5 * (1 - f) * pop }); } }
}
function beams(g: Graphics, x: number, y: number, w: number, t: number, a: number) { for (let i = 0; i < 3; i++) { const X = x + (i - 1) * w * .5 + 70 * Math.sin(t * 1.5 + i * 2.1), s = 84; g.poly([x + (i - 1) * 60 - 7, y - 1000, x + (i - 1) * 60 + 7, y - 1000, X + s, y, X - s, y]).fill({ color: FLOOR[(i + 1) % 4], alpha: .085 * a }); g.ellipse(X, y + 3, s, 11).fill({ color: FLOOR[(i + 1) % 4], alpha: .2 * a }); } }
function openFloor(k: Cast) {
  const A = k.A, K = k.kit, D: Dance = { x: k.a.x, w: 240, t: 0, T: 4.6, y: A.floor(k.a.x, k.a.y - 4, k.a.y + 9) }; K.m.floor = D; let b0 = Math.floor(A.beatT); A.sfx('drum', .9, 1); A.sfx('chime', .7, 1.3);
  A.paint(D.T, 'back', (g, _q, t) => { if (K.m.floor !== D) return; const a = smooth(t / .12) * (1 - smooth((t - D.T + .5) / .5)); beams(g, D.x, D.y, D.w, t, a); tiles(g, D.x, D.y, D.w, clamp(t / .28), A.beatT, a); });
  A.add(new Container(), 'back', (dt, t) => { if (K.m.floor !== D) return false; D.t = t; const F = A.box(D.x - D.w, D.x + D.w, A.G - 120, A.G + 20); for (const f of F) if (!f.held) { f.put('dance', .28); const e = D.x + clamp(f.x - D.x, -D.w + 40, D.w - 40); f.vx += (e - f.x) * 6 * dt; } const b = Math.floor(A.beatT); if (b !== b0) { b0 = b; for (const f of F) A.hit(f, { dmg: 3, kind: 'light', kx: 0, ky: 0, quiet: true, soft: true, raw: true }); A.sfx('clap', .5, 1 + .1 * (b % 3), D.x); } if (t >= D.T) { K.m.floor = null; return false; } });
}

// ================================================================== palla a specchi
function ball(g: Graphics, x: number, y: number, r: number, t: number, a = 1) {
  g.moveTo(x, y - r).lineTo(x, y - 1100).stroke({ color: 0x4a454c, width: 4, alpha: a }); g.circle(x, y, r).fill({ color: 0x2b2730, alpha: a }); const rows = 9, cols = 13, sp = t * 1.5;
  for (let i = 0; i < rows; i++) { const p0 = (-.5 + i / rows) * Math.PI, p1 = (-.5 + (i + .9) / rows) * Math.PI; for (let j = 0; j < cols; j++) { const u = (j + sp) % cols, h0 = (u / cols - .5) * Math.PI, h1 = Math.min(Math.PI / 2, h0 + .88 * Math.PI / cols), id = ((j * 31 + i * 17) % 11) / 11, X = (h: number, p: number) => x + Math.sin(h) * Math.cos(p) * r, li = clamp(.25 + .55 * Math.cos(h0 + .5) * Math.cos(p0 + .4) + .5 * Math.sin(t * 7 + id * 30) * id); g.poly([X(h0, p0), y + Math.sin(p0) * r, X(h1, p0), y + Math.sin(p0) * r, X(h1, p1), y + Math.sin(p1) * r, X(h0, p1), y + Math.sin(p1) * r]).fill({ color: mixTint(0x4a3f4c, id > .7 ? 0xffe2ae : PALE, li), alpha: a }); } }
}
function sparksOnWalls(g: Graphics, t: number, a: number) { const W = game.W; for (let i = 0; i < 44; i++) { const r = i % 4, u = ((i * .618 + t * (.05 + .012 * r)) % 1), h = (u - .5) * Math.PI, y = 90 + r * 190 + 60 * Math.sin(i * 5.3), x = W / 2 + Math.sin(h) * W * .56, c = Math.cos(h); g.ellipse(x, y, 7 + 15 * c, 11 + 5 * c).fill({ color: FLOOR[i % 4], alpha: a * .3 * (.5 + .5 * Math.sin(t * 3 + i * 2)) }); } }
const END = 2.42;

// ================================================================== attacco base: calcio, giravolta, calcio alto
const calcio = anim([[.055, { yaw: 14, y: 8, tor: 7, hip: 4, aF0: 60, aF1: 76, aN0: -30, aN1: -10, fNx: -14, fFx: 8, fFy: -34, fFr: 20 }, OUT], [.11, { yaw: 30, y: -3, tor: -15, hip: -9, head: 11, aF0: 98, aF1: 106, aF2: 110, aN0: -100, aN1: -108, aN2: -112, fNx: -4, fNr: 20, fFx: 98, fFy: -72, fFr: -48, sx: 1.03 }, SNAP], [.18, { fFx: 94 }], [.32, { yaw: null, y: null, tor: null, hip: null, head: null, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null, aN2: null, fNx: null, fNr: null, fFx: null, fFy: null, fFr: null, sx: 1 }]]);
const giro = anim([[.05, { y: 9, tor: 8, aF0: 74, aF1: 84, aN0: 50, aN1: 70, fNx: -10, fFx: 14 }, OUT], [.12, { y: -6, tor: -7, hip: 10, head: 5, aF0: 98, aF1: 104, aN0: -96, aN1: -100, fNx: 0, fNr: 28, fFx: 90, fFy: -58, fFr: -30 }, SNAP], [.24, { fFx: 84 }], [.4, { y: null, tor: null, hip: null, head: null, aF0: null, aF1: null, aN0: null, aN1: null, fNx: null, fNr: null, fFx: null, fFy: null, fFr: null }]]);
const alto = anim([[.1, { y: 17, tor: 13, hip: 9, head: 8, aF0: 44, aF1: 60, aF2: 66, aN0: -84, aN1: -76, sy: .94, fNx: -32, fFx: 26 }, OUT], [.165, { y: -12, tor: -24, hip: 17, head: 10, yaw: 22, aF0: 142, aF1: 158, aF2: 166, aN0: -96, aN1: -104, sy: 1.07, fNx: 6, fNr: 34, fFx: 74, fFy: -148, fFr: -78 }, SNAP], [.25, { fFy: -140 }], [.5, { y: null, tor: null, hip: null, head: null, yaw: null, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null, sy: 1, fNx: null, fNr: null, fFx: null, fFy: null, fFr: null }]]);
/** punta del piede che calcia, nel mondo */
const foot = (k: Cast) => { const q = k.a.toe(); return { x: k.a.view.x + q.x, y: k.a.view.y + q.y }; };
/** il segno del calcio è d'argento; sul battere, quando fa più male, è d'oro */
const hue = (k: Cast) => { const f = off(k.A.beatT + .1 * 92 / 60); return f > -.13 && f < .2 ? AMB : SILVER; };

export const BENMIR: KitDef = {
  id: 'benmir', verb: 'trascina', accent: SILVER, line: 'signori, la sala è nostra', rule: 'A tempo', ruleText: 'Premi un’abilità sul battere della musica: ricarica il 35% più corta e un quarto di danni in più. Sulla pista è più facile.',
  init(k) { k.m.on = false; k.m.onT = 0; k.m.floor = null; k.m.b = 0; },
  step(k, dt) { k.m.onT = Math.max(0, k.m.onT - dt); k.a.boost = onFloor(k) ? 1.2 : 1; },
  cast(k, i) { const f = off(k.pressB), w = onFloor(k) ? 1.9 : 1; k.m.on = i !== 3 && f > -.15 * w && f < .19 * w; if (!k.m.on) return; k.cds[i] *= .65; k.m.onT = .7; k.A.word('A tempo!', k.a.x, k.a.y - 274, { size: 50, color: 0xffe2ae, T: .75 }); k.A.sfx('clap', .8, 1.3); k.A.sfx('chime', .35, 1.6); k.A.paint(.4, 'back', (g, q) => { g.ellipse(k.a.x, k.A.floor(k.a.x, k.a.y - 4, 9e3) + 4, 40 + 130 * ease.out3(q), 9 + 20 * ease.out3(q)).stroke({ color: AMB, width: 9 * (1 - q) + 1, alpha: 1 - q }); }); },
  power(k) { if (k.cast?.i === 4) { const f = off(k.A.beatT); if (f < -.13 || f > .2) return 1; k.wasCrit = true; return 1.4; } if (!k.m.on || k.cast?.i === 3) return 1; k.wasCrit = true; return 1.25; },
  aura(g, k) { const a = k.a, b = k.A.beatT, f = b - Math.floor(b), y = k.A.floor(a.x, a.y - 4, 9e3) + 4, q = 1 - f; if (k.cast?.i === 3) return; g.ellipse(a.x, y, 44 + 74 * q, 8 + 13 * q).stroke({ color: SILVER, width: 2.6, alpha: .5 * (1 - q) + .08 }); g.ellipse(a.x, y, 44, 8).stroke({ color: f < .18 ? AMB : SILVER, width: f < .18 ? 6 : 2.6, alpha: f < .18 ? .95 - f * 3 : .35 }); },
  meter(g, k) { const b = k.A.beatT, f = b - Math.floor(b), x = 78, hot = clamp(1 - f * 4) + clamp((f - .85) * 6), w = onFloor(k) ? 1.9 : 1; g.rect(x - 70, 20.5, 140, 3).fill(DIM).rect(x - 10 * w, 16, 23 * w, 12).fill({ color: AMB, alpha: .28 }); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const u = (1 - f + i) * 36; if (u < 70) g.poly([x + s * u - 3, 10, x + s * u + 3, 10, x + s * u + 3, 34, x + s * u - 3, 34]).fill({ color: CREAM, alpha: 1 - u / 74 }); } g.circle(x, 22, 13 + 4 * hot).stroke({ color: hot > .1 || k.m.onT > 0 ? AMB : CREAM, width: 3.4 + 2 * hot }); if (k.m.onT > 0) g.circle(x, 22, 9).fill({ color: AMB, alpha: k.m.onT / .7 }); },
  basic: {
    name: 'Passo base', text: 'Calcio, giravolta che prende anche alle spalle, calcio alto. A tempo di musica, il 40% in più.',
    icon: g => { Arc(g, -28, 28, 66, -4, -24, 6, SILVER); Arc(g, -28, 28, 55, 2, -16, 3.4, WINE); F(g, [[-40, 22], [-27, 38], [-6, 26], [10, 4], [-1, -7], [-16, 6]], DIM); F(g, [[-1, -7], [10, 4], [15, -1], [4, -13]], CREAM); F(g, [[4, -13], [15, -1], [25, -6], [37, -22], [34, -29], [22, -23], [13, -24]]); F(g, [[15, -1], [25, -6], [37, -22], [40, -18], [28, 0], [18, 4]], GOLD); L(g, [[-36, -6], [-22, -14]], 3.4, SILVER); L(g, [[-26, -20], [-14, -27]], 3.4, SILVER); },
    moves: [
      bit({ name: 'Calcio', T: .32, next: .23, hit: .105, dmg: 4, reach: 182, kind: 'light', clip(p, c) { ready(p, c, 1); calcio(p, c.t); }, start: k => sweep(k, { wait: .065, x: 14, y: -96, r: 154, w: 46, a: [88, -30], tint: hue(k), core: PALE, seed: 5 }) }),
      bit({ name: 'Giravolta', T: .4, next: .3, hit: .15, dmg: 4, reach: 178, back: 140, kind: 'light', kx: 130, clip(p, c) { ready(p, c, 1); giro(p, c.t); p.yaw = -360 * ease.io3(clamp((c.t - .04) / .26)); }, start(k) { sweep(k, { wait: .06, T: .32, x: 4, y: -84, r: 162, w: 60, a: [-200, -20], flat: .3, layer: 'back', tint: hue(k), core: PALE, seed: 14 }); sweep(k, { wait: .1, T: .32, x: 4, y: -84, r: 162, w: 66, a: [-14, 176], flat: .3, tint: hue(k), core: PALE, seed: 15 }); } }),
      bit({ name: 'Calcio alto', T: .5, next: .43, hit: .16, dmg: 6, reach: 178, h: 290, kind: 'light', kx: 190, ky: -360, stun: .4, stop: .06, swing: ['whoosh', .6, 1], clip(p, c) { ready(p, c, 1); alto(p, c.t); }, start: k => sweep(k, { wait: .115, T: .32, x: 12, y: -112, r: 172, w: 66, a: [84, -98], tint: hue(k), core: PALE, seed: 11 }), fx: k => petals(k.kit, k.a.x + k.dir * 96, k.a.y - 190, 7) }),
    ],
  },
  skills: [
    {
      name: 'Casqué', cd: 6, T: 1.25, cancel: 1.02, grav: .5, aim: 230, safe: [.1, .9], text: 'Afferra il primo bersaglio, un giro di sala, casqué e lancio, anche all’indietro. Chi viene colpito dal volo cambia coppia. Se non c’è nessuno, una piroetta.',
      icon: g => { g.circle(-13, -23, 7.5).fill(CREAM); F(g, [[-20, -14], [-7, -15], [2, -2], [-4, 10], [-13, 33], [-20, 33], [-14, 8]], CREAM); L(g, [[-9, -8], [9, 2]], 5, CREAM); g.circle(28, 1, 7).fill(GOLD); F(g, [[-2, 6], [18, -2], [23, 6], [10, 16], [30, 30], [25, 34], [2, 20]], GOLD); },
      start(k) { const A = k.A, f = A.near(k.a.x, 210, k.dir).filter(f => !f.has('hang') && Math.abs(f.y - k.a.y) < 110)[0]; k.d.f = f; k.vx = 0; if (!f) { k.T = 1; return; } f.held = true; f.put('grab', 1.7); k.d.x0 = f.x; k.d.y0 = f.y; partner(k, f); },
      clip(p, c, k) { ready(p, c, 1); const t = c.t; if (k.d.f) { casque(p, t); const q = clamp((t - .16) / .4); if (t > .1 && t < .62) p.yaw = lerp(p.yaw, 50, win(t, .1, .16, .05)) + (t > .15 ? 50 - 360 * ease.io3(q) - p.yaw : 0); if (t >= .56 && t < .62) p.yaw = lerp(-310 + 360, p.yaw, smooth((t - .56) / .06)); } else { solo(p, t); p.yaw = -720 * ease.out3(clamp((t - .14) / .5)) + -14 * win(t, .6, 1, .12); } },
      at: [
        [.2, k => { if (!k.d.f) { const A = k.A, a = k.a; A.sfx('whoosh', .9, 1); A.smear(() => k.t < .54 ? foot(k) : null, .36, { w: 20, tint: SILVER, core: PALE, life: .16 }); A.paint(.42, 'front', (g, q, t) => { for (let j = 0; j < 3; j++) { const h = t * 19 + j * 2.1, P: P2[] = []; for (let i = 0; i <= 12; i++) { const v = h + i / 12 * 2.3; P.push({ x: a.x + Math.cos(v) * (128 + j * 14), y: a.y - 84 - j * 26 + Math.sin(v) * 30 }); } band(g, P, v => 10 * Math.sin(v * Math.PI), j ? SILVER : AMB, .8 * (1 - smooth((q - .6) / .4))); } }); } }],
        ...[.26, .44].map(t => [t, (k: Cast) => { if (!k.d.f) for (const f of k.A.circle(k.a.x, k.a.y - 90, 176)) k.A.hit(f, { dmg: 7, kind: 'light', x: k.a.x, kx: t > .3 ? 460 : 120, ky: t > .3 ? -260 : -60 }); }] as [number, (k: Cast) => void]),
        [.16, k => { if (k.d.f) { k.A.sfx('whoosh', .7, 1.1); k.A.sfx('snap', .5, 1.2); } }],
        [.62, k => { const f = k.d.f as Foe | undefined; if (!f?.alive) return; const A = k.A; A.word('Casqué!', k.a.x + k.dir * 60, k.a.y - 262, { size: 56, color: PALE, T: .8 }); A.hit(f, { dmg: 8, kind: 'light', dir: k.dir, kx: 0, ky: 0, stop: .07 }); petals(k.kit, f.x + k.dir * 60, f.y - 70, 20); A.sfx('drum', .5, 1.2); A.look(k.a.x + k.dir * 60, 1.05, .5); }],
        [.94, k => { const f = k.d.f as Foe | undefined; if (!f) return; const A = k.A, d = k.kit.ax || k.dir; if (d !== k.dir) k.a.look(d); k.d.off = true; f.held = false; f.drop('grab'); if (!f.alive) return; A.mid.addChild(f.view); f.x = k.a.x + d * 96; A.hit(f, { dmg: 18, kind: 'light', dir: d, kx: 1060, ky: -430, spin: 1.5, stun: .8, stop: .07 }); f.spinV = d * 620; A.sfx('whoosh', 1, .9); A.smear(() => f.alive && !f.grounded ? { x: f.cx, y: f.cy } : null, .4, { w: 30, tint: SILVER, core: PALE, life: .18 }); const seen = new Set<Foe>([f]);
          A.add(new Container(), 'back', (_dt, t) => { if (!f.alive || t > .8 || f.grounded && t > .1) return false; for (const o of A.box(f.x - 74, f.x + 74, f.y - 190, f.y)) if (!seen.has(o)) { seen.add(o); A.hit(o, { dmg: 9, kind: 'light', dir: d, kx: 560, ky: -300, stun: .6 }); f.vx *= .45; A.word('Cambio coppia!', o.x, o.y - 280, { size: 46, color: 0xffe2ae, T: .9 }); petals(k.kit, o.cx, o.cy, 12); } }); }],
      ],
      end(k) { const f = k.d.f as Foe | undefined; if (f && !k.d.off) { f.held = false; f.drop('grab'); if (f.view.parent !== k.A.mid) k.A.mid.addChild(f.view); } },
    },
    {
      name: 'Strambata', cd: 8, T: .98, cancel: .66, safe: [.12, .56], grav: .45, blend: .04, text: 'La vela passa radente e porta via tutti: BENMIR vola per quattrocento passi e chi trova sulla strada parte insieme.',
      icon: g => { const P: [number, number][] = [[-34, -6], [-26, -24], [-6, -34], [16, -31], [33, -17], [15, -21], [-6, -22], [-22, -13]]; F(g, P, CREAM); L(g, [[-30, -8], [-4, 26]], 2.4, GOLD); L(g, [[-4, -24], [-4, 26]], 2.4, GOLD); L(g, [[28, -18], [-4, 26]], 2.4, GOLD); Arc(g, 4, 20, 16, 20, 160, 4, GOLD); },
      start(k) { if (k.kit.ax) { k.dir = k.kit.ax; k.a.look(k.dir); } k.d.S = new Set<Foe>(); k.vx = 0; k.A.sfx('inhale', .4, 1.2); }, clip(p, c) { ready(p, c, 1); strambata(p, c.t); p.e0 = 1; p.e1 = win(c.t, .1, .6, .08); p.yaw += -360 * ease.io3(clamp((c.t - .26) / .32)); },
      tick(k, dt) { const t = k.t, a = k.a, A = k.A; k.vx = t < .12 ? 0 : t < .58 ? k.dir * 890 : null; a.sail = loop(t, k.dir); if (t > .12 && !k.d.up) { k.d.up = true; a.vy = -720; a.grounded = false; A.sfx('fwoosh', .9, .7); A.sfx('zip', .5, .7); for (const [m, w, tint] of [[1.32, 13, AMB], [1.1, 34, SILVER], [.86, 15, PALE]] as const) A.smear(() => { if (k.kit.cast !== k || k.t > .6) return null; const v = loop(k.t, k.dir), hx = k.dir * 40, hy = -190; return { x: a.x + hx + (v.x - hx) * m, y: a.y + Math.min(-14, hy + (v.y - hy) * m) }; }, .5, { w, tint, core: tint, life: .2, layer: 'back' }); } if (t > .12 && t < .56) { const v = a.sail; for (const f of new Set([...A.box(a.x - 70, a.x + 120, a.y - 220, a.y + 150), ...A.circle(a.x + v.x, a.y + v.y, 112)])) if (!k.d.S.has(f)) { k.d.S.add(f); A.hit(f, { dmg: 16, kind: 'light', dir: k.dir, kx: 700, ky: -720, stun: .5, stop: .05 }); } for (const f of k.d.S as Set<Foe>) if (f.alive && !f.held && !f.grounded) f.vx = lerp(f.vx, k.dir * 760, Math.min(1, dt * 9)); if (Math.floor(t * 30) !== k.d.p) { k.d.p = Math.floor(t * 30); A.fx.emit({ tex: shapes().streak, x: a.x - k.dir * A.rnd(20, 120), y: a.y - A.rnd(0, 210), vx: -k.dir * A.rnd(200, 520), vy: A.rnd(-40, 40), life: .28, s0: A.rnd(.3, .7), s1: .1, tint: PALE, a0: .5 }); } } },
      end(k) { k.a.sail = null; },
    },
    {
      name: 'Pista!', cd: 13, T: .7, cancel: .4, text: 'Un colpo di tacco e il pavimento si accende. Chi ci sta sopra balla e non può attaccare; a ogni battuta 3 danni. BENMIR ci corre più veloce.',
      icon: g => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const y0 = 4 + r * 10, y1 = y0 + 8, s0 = 14 + r * 2.2, s1 = 14 + (r + .8) * 2.2; F(g, [[(i - 2) * s0 + 1, y0], [(i - 1) * s0 - 1, y0], [(i - 1) * s1 - 1, y1], [(i - 2) * s1 + 1, y1]], (i + r) % 2 ? GOLD : 0x8d3c3a); } g.circle(0, -20, 12).fill(CREAM); L(g, [[-11, -20], [11, -20]], 2, INK); L(g, [[0, -31], [0, -9]], 2, INK); Arc(g, 0, -20, 6, 0, 360, 2, INK); L(g, [[0, -38], [0, -32]], 3, CREAM); },
      clip(p, c) { ready(p, c, 1); tacco(p, c.t); }, at: [[.22, k => { k.A.shake(.22); k.A.fx.dust(k.a.x + k.dir * 30, k.a.y, 0, 5, .8); openFloor(k); for (const f of k.A.box(k.a.x - 240, k.a.x + 240, k.A.G - 120, k.A.G + 20)) f.squeeze(2.4); }]],
    },
    {
      name: 'La febbre del venerdì sera', cd: 80, T: 3.6, cancel: 3.3, safe: [0, 3.7], grav: 0, text: 'Scende la palla a specchi e la sala balla: sei passi sul battere, un due tre, un due tre. Poi si stacca la palla.',
      icon: g => { g.circle(0, 4, 27).fill(CREAM); for (const y of [-12, 4, 20]) L(g, [[-26, y], [26, y]], 2.6, INK); Arc(g, 0, 4, 11, -90, 270, 2.6, INK); L(g, [[0, -23], [0, 31]], 2.6, INK); L(g, [[0, -38], [0, -24]], 4, GOLD); star(g, 24, -22, 11); },
      start(k) {
        const A = k.A, a = k.a, F = A.near(a.x, 1000); if (F.length && Math.sign(F[0].x - a.x || 1) !== k.dir) { k.dir = Math.sign(F[0].x - a.x) || 1; a.look(k.dir); } const G = F.filter(f => Math.abs(f.x - a.x) < 760), cx = G.length ? clamp(G.reduce((s, f) => s + f.x, 0) / G.length, a.x - 420, a.x + 420) : a.x + k.dir * 300; k.d.x = cx; k.d.i = -1; k.d.pt = 0; k.vx = 0; k.vy = 0; A.dark(.72, END + .4, 0x171118); A.look((a.x + cx) / 2, 1, 3.5); A.sfx('shout', .3, .6);
        let bx = 0, by = 0; A.paint(3.6, 'back', (g, _q, t) => { if (k.kit.cast !== k && t < END) return; const o = smooth(t / .3) * (1 - smooth((t - END - .1) / .4)); tiles(g, (a.x + cx) / 2, A.G, 520, clamp(t / .5), A.beatT * 2, o, 3); }); A.paint(END + .5, 'over', (g, _q, t) => { sparksOnWalls(g, t, smooth((t - .2) / .3) * (1 - smooth((t - END) / .3))); });
        A.paint(END, 'front', (g, _q, t) => { if (k.kit.cast !== k) return; bx = cx; const drop = ease.outBack(clamp((t - .1) / .4), 1.3), fall = clamp((t - END + .2) / .2); by = lerp(A.G - 1100, A.G - 620, drop) - 24 * win(t, END - .42, END - .2, .1) + (620 - 70) * ease.in3(fall); const o = smooth((t - .3) / .2) * (1 - fall); g.poly([bx - 9, by, bx + 9, by, a.x + 96, a.y, a.x - 96, a.y]).fill({ color: PALE, alpha: .1 * o }); ball(g, bx, by, 74, t); if (Math.floor(t * 20) % 5 === 0) g.star(bx - 26, by - 30, 4, 26, 5, t * 3).fill({ color: 0xfffaf0, alpha: .9 }); });
      },
      clip(p, c, k) { ready(p, c, 0); const i = k.d.i as number, u = k.t - k.d.pt; if (k.t > END - .24) { const w = k.t - END + .24; morph(p, S.inchino, w < .2 ? S.salto : S.su, w < .2 ? w : w - .2, w < .2 ? .16 : .09, w < .2 ? OUT : SNAP); if (w < .2) p.yaw -= 360 * smooth(w / .2); } else { morph(p, i > 0 ? S[SHOW[i - 1]] : S.due, S[SHOW[Math.max(0, i)]], i < 0 ? 0 : u, .15); if (i === 3) p.yaw -= 360 * ease.out3(clamp(u / .26)); p.y += 5 * win(u, .2, .34, .06); } const o = smooth((k.t - 3.05) / .45); if (o > 0) { const r = c.rest; for (const ch of ['aN0', 'aN1', 'aN2', 'aF0', 'aF1', 'aF2', 'fNx', 'fFx'] as const) p[ch] = lerp(p[ch], r[ch], o); for (const ch of ['tor', 'hip', 'head', 'x', 'y', 'yaw'] as const) p[ch] *= 1 - o; } p.e0 = 1 - win(k.t, .1, 3.2, .2); },
      tick(k) {
        const A = k.A, a = k.a, t = k.t, half = Math.floor(A.beatT * 2); k.vx = 0; for (const f of A.near(k.d.x, 520)) if (t < END) { f.put('dance', .3); if (t < END - .2) f.vx = clamp((k.d.x + clamp(f.x - k.d.x, -230, 230) - f.x) * 3, -400, 400); }
        if (k.d.h === undefined) k.d.h = half; if (t > .34 && t < END - .3 && half !== k.d.h && k.d.i < 5 && t - k.d.pt > .16) { k.d.h = half; const i = ++k.d.i; k.d.pt = t; A.sfx('clap', .8, 1 + .08 * (i % 3)); A.sfx('drum', i % 3 ? .5 : 1, 1); A.word(COUNT[i], a.x + (i % 2 ? -1 : 1) * 74, a.y - 292, { size: i % 3 === 2 ? 74 : 56, color: i % 3 === 2 ? 0xffe2ae : PALE, T: .42, rise: 22 }); A.shake(.12); A.paint(.32, 'back', (g, q) => { g.ellipse(a.x, A.G + 6, 60 + 460 * ease.out3(q), 10 + 42 * ease.out3(q)).stroke({ color: FLOOR[i % 4], width: 14 * (1 - q) + 1, alpha: 1 - q }); }); A.near(k.d.x, 520).forEach((f, j) => { A.hit(f, { dmg: j ? 5 : 9, kind: 'light', dir: i % 2 ? 1 : -1, kx: 0, ky: 0, stop: .015, soft: true }); f.squeeze(2.2); }); }
      },
      at: [[.1, k => k.A.sfx('chain', .7, 1.2)], [END - .24, k => { k.A.sfx('snap', 1, .7); k.A.sfx('whoosh', .8, .6); }],
        [END, k => { const A = k.A, x = k.d.x as number, y = A.G - 70; A.sfx('glass', 1, .8); A.sfx('boom', 1, 1.1); A.shake(1); A.flashScreen(PALE, .55, .28); A.slow(.35, .3); A.near(x, 520).forEach((f, j) => { f.drop('dance'); A.hit(f, { dmg: j ? 34 : 46, kind: 'glass', dir: Math.sign(f.x - x) || k.dir, kx: 640, ky: -480, stun: 1, stop: .17, crit: !j }); }); A.paint(.4, 'front', (g, q) => { g.position.set(x, y); starburst(g, 120 + 330 * ease.out3(q), 18, 9, AMB, .7 * (1 - q), .55); starburst(g, 80 + 200 * ease.out3(q), 14, 4, PALE, 1 - q, .5); }); const R = rng(4); for (let i = 0; i < 60; i++) { const h = -Math.PI * R(), v = 260 + 900 * R(); A.fx.emit({ tex: i % 2 ? shapes().square : shapes().shard, x: x + Math.cos(h) * 50, y: y + Math.sin(h) * 40, vx: Math.cos(h) * v, vy: Math.sin(h) * v, g: 1300, drag: .9, life: .5 + R(), r: R() * 6, vr: (R() - .5) * 24, s0: .1 + .3 * R(), s1: .04, tint: [PALE, 0xffe2ae, SILVER, ROSE][i % 4] }); } A.word('Venerdì!', x, A.G - 330, { size: 110, color: 0xffe2ae, T: 1.1 }); A.rush(game.W / 2, VH * .75, .45, PALE, 28); }]],
    },
  ],
  plan(k) { const a = k.a, F = k.A.near(a.x, 900); if (!F.length) return -1; const f = off(k.A.beatT), on = f > -.05 && f < .12, d = Math.abs(F[0].x - a.x); if (k.ready(3)) return 3; if (!on) return -1; if (k.ready(2) && d < 200) return 2; if (k.ready(0) && d < 200) return 0; if (k.ready(1) && d < 420) return 1; return -1; },
};
/** il bersaglio segue chi guida: gli gira intorno passando davanti e dietro, poi si abbandona all'indietro */
function partner(k: Cast, f: Foe) {
  const A = k.A, a = k.a; A.add(new Container(), 'back', dt => {
    const t = k.t; if (k.d.off || k.kit.cast !== k || !f.held) return false; const q = ease.io3(clamp((t - .16) / .4)), th = (90 - 360 * q) * DEG, R = lerp(112, 96, q), dip = ease.outBack(clamp((t - .56) / .12), 1.3) * (1 - smooth((t - .84) / .08)), up = smooth((t - .84) / .08), s = Math.sin(th), z = Math.cos(th), j = smooth((t - .04) / .12); const x = lerp(k.d.x0, a.x + k.dir * (s * R + 14 * dip), j), y = lerp(k.d.y0, a.y + z * 9 - 8 * Math.sin(q * Math.PI), j);
    f.x = x; f.y = y; f.tilt.v = 0; f.tilt.x = lerp(f.tilt.x, k.dir * (s * 13 * (1 - dip) + 76 * dip - 24 * up), Math.min(1, dt * 26)); f.scale = 1 + .05 * z * win(t, .14, .6, .06); const L = z > .12 && t < .6 ? A.front : A.mid; if (f.view.parent !== L) L.addChild(f.view);
  });
}
const star = (g: Graphics, x: number, y: number, r: number) => g.star(x, y, 4, r, r * .3).fill(GOLD);
