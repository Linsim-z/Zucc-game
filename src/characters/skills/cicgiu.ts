import { Container, Graphics, Sprite } from 'pixi.js';
import type { Cast, Kit, KitDef } from '../../combat/kit';
import type { Foe } from '../../combat/foe';
import { VH, game } from '../../engine/app';
import { DEG, TAU, clamp, ease, lerp, smooth } from '../../engine/math';
import { shapes } from '../../fx/fx';
import { band, enso, starburst } from '../../fx/strokes';
import { UI, txt } from '../../ui/ui';
import type { Ctx } from '../clips';
import { breathe, foot } from '../clips';
import { hover } from '../moves';
import type { Pose } from '../../rig/pose';
import { bit, echo, fling, wake } from './basic';
import { OUT, SNAP, anim, win } from './anim';
import { piece } from './art';
import { A as Arc, CREAM, DIM, F, INK, L } from './icons';

/**
 * CICGIU, tecniche zen. Verbo: RESTITUISCE. Le mani vere restano giunte: agiscono dieci mani di luce, che si aprono a
 * ventaglio, girano come una ruota, spingono. Movimenti lenti e tondi, poi un effetto che arriva IN RITARDO:
 * prima il tocco, poi il silenzio, poi il botto.
 */
const GOLD = 0xd9a85c, PALE = 0xfff0c0, GREEN = 0xc6d58e, N = 10;
const base = (p: Pose, c: Ctx, h = 13) => { breathe(p, c, 4.6, .8); hover(p, c, c.air ? 6 : h); p.e0 = 1; };

// ================================================================== le mani di luce
type Fig = 'chiuse' | 'ventaglio' | 'ruota' | 'spinta' | 'abbraccio' | 'cielo';
interface HandS { s: Sprite; x: number; y: number; r: number; k: number; a: number; vx: number; vy: number; vr: number }
interface Fan { c: Container; h: HandS[]; fig: Fig; t: number }
const TO: Record<Fig, (i: number, t: number, d: number) => [x: number, y: number, r: number, k: number, a: number]> = {
  chiuse: (i, _t, d) => [d * (4 + (i % 2) * 6), -112, 0, .12, 0],
  ventaglio: (i, t) => { const u = i / (N - 1), h = lerp(-172, -8, u) + 2.5 * Math.sin(t * 2 + i), R = 128 + (i % 2) * 20; return [Math.cos(h * DEG) * R, -128 + Math.sin(h * DEG) * R, (h + 90) * DEG, .8, .92]; },
  ruota: (i, t, d) => { const h = d * t * 6.4 + i / N * TAU, R = 112 + 7 * Math.sin(t * 9 + i * 2); return [Math.cos(h) * R, -112 + Math.sin(h) * R, h + (d > 0 ? Math.PI : 0) + .35 * d, .74, .9]; },
  spinta: (i, t, d) => [d * (34 + (i % 5) * 9 + 14 * Math.sin(t * 8 + i)), -112 + ((i % 3) - 1) * 12, d * 1.3, .4, .22],
  abbraccio: (i, t) => { const s = i % 2 ? 1 : -1, j = i >> 1, q = smooth((t - .16) / .22), x = lerp(150 + j * 34, 44 + j * 9, q); return [s * x, -48 - j * 36 + 6 * Math.sin(t * 6 + j), s * lerp(1.45, -.5, q), .85, .95]; },
  cielo: (i, t) => { const u = clamp(t / .5), h = i / N * TAU + t * 5, R = lerp(110, 16, u * u); return [Math.cos(h) * R, -210 - 330 * u * u + Math.sin(h) * R * .3, .3 * Math.sin(h), lerp(.8, .5, u), 1 - smooth((t - .4) / .2)]; },
};
function fan(k: Kit): Fan {
  if (k.m.fan && !k.m.fan.c.destroyed) return k.m.fan; const c = new Container(), h: HandS[] = Array.from({ length: N }, () => { const s = piece('cicgiu', 'hand'); s.alpha = 0; c.addChild(s); return { s, x: 0, y: -112, r: 0, k: .1, a: 0, vx: 0, vy: 0, vr: 0 }; }); k.a.behind.addChild(c); const F: Fan = { c, h, fig: 'chiuse', t: 0 }; k.m.fan = F; return F;
}
const pose = (k: Cast, f: Fig) => { const F = fan(k.kit); if (F.fig !== f) { F.fig = f; F.t = 0; } };
/** ogni mano insegue il suo posto con una molla un po' diversa: la figura si apre a onda, non tutta insieme */
function moveHands(k: Kit, dt: number) {
  const F = fan(k), d = k.a.facing; F.t += dt; const n = Math.max(1, Math.ceil(dt / .009)), h = dt / n;
  F.h.forEach((H, i) => { for (let j = 0; j < n; j++) { const [x, y, r, s, a] = TO[F.fig](i, F.t, d), K = F.fig === 'ruota' ? 900 : 300 + (i % 4) * 90, C = 2 * Math.sqrt(K) * .62; H.vx += ((x - H.x) * K - H.vx * C) * h; H.vy += ((y - H.y) * K - H.vy * C) * h; H.x += H.vx * h; H.y += H.vy * h; const e = ((r - H.r + Math.PI) % TAU + TAU) % TAU - Math.PI; H.vr += (e * K - H.vr * C) * h; H.r += H.vr * h; H.k += (s - H.k) * Math.min(1, h * 12); H.a += (a - H.a) * Math.min(1, h * (a ? 16 : 11)); } H.s.visible = H.a > .02; H.s.position.set(H.x, H.y); H.s.rotation = H.r; H.s.alpha = H.a * .9; const m = Math.cos(H.r) * (i < N / 2 ? -1 : 1); H.s.scale.set(H.k / 2 * (m < 0 ? -1 : 1) * (Math.abs(m) < .25 ? .9 : 1), H.k / 2); });
}

const once = anim([
  [.14, { x: -10, y: 4, tor: -5, hip: -3, head: 4, yaw: -30 }, OUT], [.34, { x: 8, y: 0, tor: 5, hip: 4, head: -3, yaw: 14 }], [.52, { x: -14, y: 6, tor: -9, hip: -6, head: 4, yaw: -26, sy: .97, sx: 1.03 }],
  [.6, { x: 26, y: 4, tor: 13, hip: 8, head: 4, yaw: 26, sy: 1.02, sx: 1 }, SNAP], [.84, { x: 24, tor: 11 }], [1.05, { x: null, y: null, tor: null, hip: null, head: null, yaw: null, sx: 1, sy: 1 }],
]);
const cinque = anim([
  [.1, { y: 14, x: -16, tor: -10, hip: -8, head: 8, yaw: -18, sy: .95, sx: 1.04 }, OUT], [.15, { y: -12, x: 0, tor: 16, hip: 24, head: -14, yaw: 40, sy: .98, sx: 1.05, fNx: -78, fNy: -30, fNr: 60, fFx: -52, fFy: -22, fFr: 54 }, SNAP],
  [.31, { hip: 26 }], [.4, { y: -4, x: 10, tor: -8, hip: -8, head: 9, yaw: -6, sy: 1.04, sx: .98, fNx: -22, fNy: -10, fNr: 10, fFx: 16, fFy: -10, fFr: 6 }, OUT], [.6, { tor: 0, hip: 0, x: 0, y: -13, head: 10, sy: 1, sx: 1 }], [.98, { head: 12 }], [1.12, { x: null, y: null, tor: null, hip: null, head: null, yaw: null, fNx: null, fNy: null, fNr: null, fFx: null, fFy: null, fFr: null }],
]);
const centra = anim([
  [.16, { y: -26, tor: -6, head: -9, yaw: -36, sy: 1.05, sx: .98 }, OUT], [.28, { y: -30 }], [.4, { y: 2, tor: 9, hip: 4, head: 12, yaw: -30, sy: .94, sx: 1.05 }, SNAP], [.62, { y: 0, tor: 8 }], [.95, { y: null, tor: null, hip: null, head: null, yaw: null, sx: 1, sy: 1 }],
]);
const DROP = 1.62;
const palmo = anim([
  [.2, { y: 6, tor: 6, head: 10, yaw: -34, sy: .97 }, OUT], [.95, { y: -92, tor: -5, head: -14, yaw: -40, sy: 1.05, sx: .98, fNx: -9, fNr: 46, fFx: 8, fFr: 40 }], [1.42, { y: -104, tor: -10, head: -20 }],
  [DROP - .03, { y: -78, tor: 17, hip: 6, head: 16, yaw: -22, sy: .94, sx: 1.05 }, SNAP], [2.15, { y: -70, tor: 13, head: 13 }], [2.7, { y: -8, tor: 4, head: 8, sy: 1, sx: 1, fNr: 10, fFr: 6 }], [3.1, { y: null, tor: null, hip: null, head: null, yaw: null, fNx: null, fNr: null, fFx: null, fFr: null }],
]);

/** i cinque punti, sul corpo del bersaglio */
const PTS: [number, number][] = [[-20, -158], [20, -138], [-24, -102], [22, -78], [-2, -44]], STAR = [0, 3, 2, 1, 4, 0];
const onFoe = (f: Foe, i: number) => { const r = clamp(f.tilt.x, -88, 88) * DEG, [x, y] = PTS[i], X = x, Y = y + 58; return { x: f.x + r * 46 + X * Math.cos(r) - Y * Math.sin(r), y: f.y - 58 + X * Math.sin(r) + Y * Math.cos(r) }; };
/** disegno di quaderno di programmazione: riquadri tratteggiati che si stringono */
function dashRect(g: Graphics, x: number, y: number, w: number, h: number, col: number, al: number, t: number) { const P: [number, number][] = [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]; for (let s = 0; s < 4; s++) { const [a, b] = [P[s], P[s + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.floor(d / 24)); for (let i = 0; i < n; i++) { const u = (i + ((t * 2) % 1)) / n, v = Math.min(1, u + .55 / n); if (u < 1) g.moveTo(lerp(a[0], b[0], u), lerp(a[1], b[1], u)).lineTo(lerp(a[0], b[0], v), lerp(a[1], b[1], v)); } } g.stroke({ color: col, width: 3.4, alpha: al }); }

// ================================================================== attacco base: palmo, palmo, soffio
const palm1 = anim([[.06, { x: -8, tor: -5, hip: -3, yaw: 26, head: 3 }, OUT], [.115, { x: 16, tor: 9, hip: 5, yaw: -26, head: -3, sx: 1.03 }, SNAP], [.34, { x: null, tor: null, hip: null, yaw: null, head: null, sx: 1 }]]);
const palm2 = anim([[.06, { x: -6, tor: -5, hip: -3, yaw: -44, head: 3 }, OUT], [.115, { x: 18, tor: 9, hip: 5, yaw: 24, head: -3, sx: 1.03 }, SNAP], [.34, { x: null, tor: null, hip: null, yaw: null, head: null, sx: 1 }]]);
const push2 = anim([[.13, { x: -16, y: 8, tor: -9, hip: -6, head: 6, yaw: -28, sy: .96, sx: 1.03 }, OUT], [.19, { x: 28, y: 0, tor: 13, hip: 8, head: 2, yaw: 8, sy: 1.02 }, SNAP], [.32, { x: 26 }], [.54, { x: null, y: null, tor: null, hip: null, head: null, yaw: null, sx: 1, sy: 1 }]]);
/** PALMO DI LUCE: si stacca dalla mano che spinge e va da solo. Quelli del Soffio sono più grandi e passano attraverso */
function light(k: Cast, dy: number, dmg: number, breath: boolean) {
  const A = k.A, d = k.dir, z = breath ? .98 : .74, make = () => piece('cicgiu', 'push', z), c = new Container(), far = breath ? 360 : 450, v = breath ? 940 : 1080, life = far / v, from = { x: k.a.x + d * 62, y: k.a.y + dy }; c.addChild(make());
  const ring = (x: number, y: number) => A.paint(.3, 'front', (g, q) => { g.position.set(x, y); enso(g, 20 + 44 * ease.out3(q), 1, 7 * (1 - q) + .6, GOLD, 1 - q, -1.9); });
  const shot = fling(k, { c, from, far, v, r: breath ? 32 : 25, dmg, kind: 'palm', kx: breath ? 380 : 90, ky: breath ? -60 : 0, stun: breath ? .35 : .14, stop: breath ? .045 : .025, pierce: breath, hit: (x, y) => { ring(x, y); if (breath) circle(k); }, up(q) { const w = lerp(.45, 1, ease.out3(clamp(q.t / .1))); c.scale.set(d * w, w); c.alpha = 1 - smooth((q.t - life * .72) / (life * .28)); } });
  wake(k, shot, breath ? 26 : 17, GOLD, { core: PALE, life: .13 }); echo(k, shot, () => { const g = make(); g.scale.x *= d; return g; }, { every: .06, life: .2, alpha: .28, first: .02 });
}
/** il Soffio che arriva a segno disegna un cerchio, uno per lancio: anche chi non sta mai fermo trova la quiete */
function circle(k: Cast) { const K = k.kit; if (k.d.calm) return; k.d.calm = true; K.m.calm = Math.min(3, Math.floor(K.m.calm) + 1); K.A.sfx('bell', .16, .8 + .15 * K.m.calm); }

export const CICGIU: KitDef = {
  id: 'cicgiu', verb: 'restituisce', accent: GOLD, line: 'vince su tutto, anche sul foglio di stile', rule: 'Quiete', ruleText: 'Stando fermi, o con il Soffio, si disegnano fino a tre cerchi: l’abilità successiva li spende e colpisce +15% per ciascuno.',
  init(k) { k.m.calm = 0; k.m.used = 0; k.m.show = 0; k.m.at = 0; },
  step(k, dt) { const still = !k.cast && k.a.grounded && Math.abs(k.a.vx) < 30, was = Math.floor(k.m.calm); if (still) k.m.calm = Math.min(3, k.m.calm + dt / .8); if (Math.floor(k.m.calm) > was) k.A.sfx('bell', .16, .8 + .15 * was); if (!k.cast) k.m.used = 0; },
  cast(k) { k.m.used = Math.floor(k.m.calm); k.m.calm = 0; },
  power: k => 1 + .15 * k.m.used,
  aura(g, k, t) {
    const dt = clamp(t - k.m.at, 0, .05); k.m.at = t; moveHands(k, dt); k.m.show += ((k.cast ? k.m.used : k.m.calm) - k.m.show) * Math.min(1, dt * (k.cast ? 20 : 8)); const a = k.a, v = k.m.show as number, h = a.at('head', [160, 640]); g.position.set(a.view.x + h.x, a.view.y + h.y); if (v < .05) return;
    for (let i = 0; i < 3; i++) { const q = clamp(v - i); if (q > .02) enso(g, 74 + i * 19, q, 6 - i, q >= 1 ? GOLD : 0x8d8450, (q >= 1 ? .85 : .55) * (k.cast ? 1 : .9), -2.2 + i * 1.9 + t * .25 * (i % 2 ? -1 : 1)); }
  },
  meter(g, k) { const v = k.m.show as number; for (let i = 0; i < 3; i++) { const q = clamp(v - i); Arc(g, 24 + i * 50, 22, 15, -70, 250, 3, DIM); if (q > .02) Arc(g, 24 + i * 50, 22, 15, -70, -70 + 320 * q, 6, q >= 1 ? GOLD : 0x8d8450); if (q >= 1) g.circle(24 + i * 50, 22, 4).fill(PALE); } },
  basic: {
    name: 'Palmo', far: 450, text: 'Palmi di luce che volano. Il terzo è il Soffio: attraversa i bersagli e disegna un cerchio.',
    icon: g => { F(g, [[-29, 34], [-33, 10], [-31, -4], [-3, -4], [1, 5], [7, -5], [13, -10], [18, -5], [11, 8], [2, 20], [-3, 34]], GOLD); for (const [x, y, a] of [[-29, -25, -3], [-21.5, -34, -1], [-13.5, -33, 1], [-6, -24, 3]] as const) F(g, [[x - 3 + a, y + 2], [x + a, y - 2], [x + 3 + a, y + 2], [x + 3, 0], [x - 3, 0]], GOLD); L(g, [[-26, 10], [-14, 14], [-5, 9]], 2.8, 0x7a4c1e); for (const [r, w, c] of [[31, 5, CREAM], [41, 3.8, GOLD], [50, 3, 0x8d8450]] as const) Arc(g, -12, -2, r, r === 31 ? -58 : -40, r === 31 ? -28 : 34, w, c); },
    moves: [
      bit({ name: 'Palmo', T: .34, next: .24, hit: .115, dmg: 0, reach: 130, step: 60, swing: ['whoosh', .28, 1.6], clip(p, c) { base(p, c, 16); palm1(p, c.t); }, fx: k => light(k, -92, 4, false) }),
      bit({ name: 'Palmo', T: .34, next: .24, hit: .115, dmg: 0, reach: 130, step: 60, swing: ['whoosh', .28, 1.8], clip(p, c) { base(p, c, 16); palm2(p, c.t); }, fx: k => light(k, -124, 4, false) }),
      bit({ name: 'Soffio', T: .54, next: .44, hit: .185, dmg: 0, reach: 150, step: 60, swing: ['inhale', .25, 1.7], clip(p, c) { base(p, c, 20); push2(p, c.t); }, fx: k => { light(k, -134, 4, true); light(k, -78, 4, true); } }),
    ],
  },
  skills: [
    {
      name: 'Quattro once', cd: 6, T: 1.05, cancel: .7, safe: [.03, .56], grav: .25, move: .15, aim: 260, text: 'Per mezzo secondo raccoglie i proiettili nella ruota e li rispedisce raddoppiati. Poi un tocco leggero, un attimo di silenzio, e il bersaglio vola via.',
      icon: g => { Arc(g, 0, 0, 27, 20, 320, 7, CREAM); F(g, [[27, 5], [38, -8], [19, -11]], CREAM); g.circle(0, 0, 9).fill(GOLD); },
      start(k) { k.d.n = 0; pose(k, 'ruota'); k.A.sfx('bell', .5, .7); k.A.paint(.56, 'back', (g, _q, t) => { g.position.set(k.a.x, k.a.y - 112); enso(g, 134, smooth(t / .3), 9, GOLD, .75 * (1 - smooth((t - .44) / .12)), -1.4 + t * 2.4 * k.dir); }); },
      clip(p, c) { base(p, c, 20); once(p, c.t); p.e3 = win(c.t, 0, .55, .1); p.head += 2 * Math.sin(c.t * 9); },
      dodge(k, x, s) {
        const A = k.A, a = k.a; if (!s) { k.d.n++; return; } if (s.dead) return; s.dead = true; k.d.n++; const c = piece('foe', 'ball', 1.1), from = s.d.from, dmg = s.dmg * 2; A.sfx('palm', .5, 1.4); const w = x < a.x ? 1 : -1, a0 = Math.atan2(s.y - (a.y - 112), s.x - a.x), r0 = Math.min(130, Math.hypot(s.x - a.x, s.y - a.y + 112)); let gone = false;
        A.add(c, 'front', (_d, t) => { const q = clamp(t / .3), h = a0 + w * q * TAU * .97, r = lerp(r0, 118, q); c.position.set(a.x + Math.cos(h) * r, a.y - 112 + Math.sin(h) * r * .92); c.rotation = t * 26; c.scale.set((1 + .5 * q) * 1.1 / 2); if (q >= 1 && !gone) { gone = true; const tx = from?.alive ? from.x : a.x - w * 700, ty = from?.alive ? from.y - 110 : c.y, d = Math.hypot(tx - c.x, ty - c.y) || 1; A.sfx('whoosh', .8, 1.3); A.shoot({ x: c.x, y: c.y, vx: (tx - c.x) / d * 1700, vy: (ty - c.y) / d * 1700, r: 26, mine: true, free: true, life: 1.6, dmg, c: piece('foe', 'ball', 1.7), spin: 30, blow: { kind: 'palm', kx: 420, ky: -220, stun: .7 } }); } return !gone; });
        A.smear(() => c.destroyed ? null : { x: c.x, y: c.y }, .34, { w: 18, tint: GOLD, core: PALE, life: .16 });
      },
      at: [[.5, k => pose(k, 'spinta')], [.56, k => {
        const A = k.A, a = k.a, d = k.dir, s = piece('cicgiu', 'push', 1), F = k.front(250, 240, 10, 30), n = k.d.n as number; A.add(s, 'front', (_t, t) => { const q = clamp(t / .09), o = smooth((t - .3) / .16); s.position.set(a.x + d * lerp(30, 150, ease.out3(q)) + d * 26 * o, a.y - 98); const S = lerp(.7, 1.9, ease.out3(q)) / 2 * (1 + .12 * Math.sin(clamp((t - .15) / .1) * Math.PI)); s.scale.set(S * d, S); s.alpha = clamp(t / .04) * (1 - o); return t < .46; }); A.sfx('tock', .5, 1.5); if (F.length) { A.haltFoes(.13); A.freeze(.03); } for (const f of F) { const x = f.cx - d * 40; A.paint(.14, 'front', (g, q) => { g.position.set(x, f.cy - 6); g.circle(0, 0, 5 + 30 * q).stroke({ color: PALE, width: 4 * (1 - q) + 1, alpha: 1 - q }); }); }
        A.later(.15, () => { A.sfx('boom', .5, 1.5); A.paint(.32, 'front', (g, q) => { const x = a.x + d * 175, y = a.y - 104; for (let j = 0; j < 3; j++) { const u = clamp(q * 1.3 - j * .13); if (u > 0 && u < 1) g.ellipse(x + d * 300 * ease.out3(u), y, 26 + 26 * u, 76 + 60 * u).stroke({ color: j ? GOLD : PALE, width: 12 * (1 - u), alpha: .9 * (1 - u) }); } }); for (const f of F) A.hit(f, { dmg: 17 + 6 * Math.min(2, n), kind: 'palm', dir: d, kx: 960, ky: -170, spin: .4, stun: .8, stop: .1, crit: n > 0 }); if (F.length) A.shake(.35); });
      }], [.8, k => pose(k, 'chiuse')]], end: k => pose(k, 'chiuse'),
    },
    {
      name: 'Cinque punti', cd: 9, T: 1.12, cancel: .5, safe: [.08, .36], grav: 0, aim: 460, text: 'Attraversa i bersagli in un soffio e lascia cinque segni. Un istante dopo si accendono: cinque colpi e un secondo di vuoto.',
      icon: g => { const P = [0, 1, 2, 3, 4].map(i => [Math.cos(-Math.PI / 2 + i * TAU / 5) * 28, Math.sin(-Math.PI / 2 + i * TAU / 5) * 28 + 2] as [number, number]); L(g, [P[0], P[2], P[4], P[1], P[3], P[0]], 3.4, GOLD); for (const [x, y] of P) g.circle(x, y, 6).fill(CREAM); },
      start(k) { const a = k.a, F = k.A.near(a.x, 500, k.dir).filter(f => (f.x - a.x) * k.dir > 0); k.d.hit = []; k.d.v = clamp(F.length ? Math.abs(F[F.length - 1].x - a.x) + 135 : 420, 330, 620) / .2; k.vx = 0; k.vy = 0; k.A.sfx('inhale', .3, 1.4); },
      clip(p, c) { base(p, c); cinque(p, c.t); p.e0 = c.t > .12 && c.t < .36 ? 0 : 1; },
      tick(k, dt) {
        const A = k.A, a = k.a, t = k.t, on = t > .12 && t < .325; k.vx = on ? k.dir * k.d.v : t < .42 ? k.dir * 100 : 0; k.vy = t < .4 ? 0 : null; if (on) { k.d.gt = (k.d.gt ?? 0) - dt; if (k.d.gt <= 0) { k.d.gt = .03; A.fx.ghost(a, GOLD, .55, .3); } for (const f of A.box(a.x - 60, a.x + 60, a.y - 230, a.y + 20)) if (!k.d.hit.includes(f)) { k.d.hit.push(f); mark(k, f, k.d.hit.length - 1); } }
      },
      at: [[.12, k => { const A = k.A, a = k.a, x0 = a.x, y = a.y - 104; A.sfx('whoosh', .9, .8); A.paint(.5, 'back', (g, _q, t) => { const x1 = a.x, p = []; if (t < .22) k.d.x1 = x1; for (let i = 0; i <= 14; i++) { const u = i / 14; p.push({ x: lerp(x0, k.d.x1, u), y: y + 16 * Math.sin(u * 5) }); } const o = 1 - smooth((t - .2) / .3); band(g, p, u => 52 * Math.pow(u, .7) * (1 - .3 * u) * o, INK, .75 * o); band(g, p, u => 24 * Math.pow(u, .8) * (1 - .3 * u) * o, GOLD, .8 * o); band(g, p.map(q => ({ x: q.x, y: q.y - 30 })), u => 7 * Math.sin(u * Math.PI) * o, PALE, .7 * o); }); }],
        [.52, k => { if (k.d.hit.length) k.A.word('Il ticket è già chiuso.', k.a.x, k.a.y - 262, { ui: true, size: 34, color: PALE, rot: 0, T: .95 }); }]],
    },
    {
      name: 'Centrare il div', cd: 12, T: .95, cancel: .6, grav: .2, text: 'margin: 0 auto. Richiama tutti quelli nel raggio di settecento passi esattamente al centro, uno sull’altro.',
      icon: g => { g.rect(-31, -25, 62, 50).stroke({ color: GOLD, width: 3.6 }).rect(-11, -10, 22, 20).fill(CREAM); L(g, [[-29, 0], [-16, 0]], 4, GREEN); L(g, [[16, 0], [29, 0]], 4, GREEN); L(g, [[0, -34], [0, -14]], 2.6, GOLD); L(g, [[0, 14], [0, 34]], 2.6, GOLD); },
      start(k) {
        const A = k.A, a = k.a, F = A.near(a.x, 720), ahead = F.filter(f => (f.x - a.x) * k.dir > 0).length; if (F.length && ahead * 2 < F.length && !k.kit.ax) { k.dir = -k.dir; a.look(k.dir); } k.vx = 0; pose(k, 'abbraccio'); const cx = k.d.cx = clamp(a.x + k.dir * 210, A.bounds[0] + 130, A.bounds[1] - 130); k.d.F = F; A.sfx('key', .6, 1);
        const lab = txt('margin: 0 auto;', { font: UI, bold: true, size: 38, color: GREEN, anchor: [.5, 1], shadow: .8 }), full = lab.text; let n = 0; lab.position.set(cx, a.y - 296); A.add(lab, 'front', (_d, t) => { const m = Math.min(full.length, Math.floor(t * 60)); if (m !== n) { n = m; lab.text = full.slice(0, Math.max(1, m)); if (m % 3 === 0) A.sfx('key', .25, 1.2); } lab.alpha = 1 - smooth((t - .85) / .2); return t < 1.05; });
        A.paint(1, 'back', (g, _q, t) => { const q = ease.io3(clamp((t - .14) / .26)), o = clamp(t / .1) * (1 - smooth((t - .7) / .3)); for (const [w0, w1, h0, h1, c] of [[1440, 270, 330, 262, GOLD], [1160, 210, 280, 232, GREEN], [860, 146, 240, 206, 0x9fb9c4]] as const) { const w = lerp(w0, w1, q), h = lerp(h0, h1, q); g.rect(cx - w / 2, a.y - h, w, h).fill({ color: c, alpha: .05 * o }); dashRect(g, cx - w / 2, a.y - h, w, h, c, .8 * o, t); } g.moveTo(cx, a.y - 290).lineTo(cx, a.y).stroke({ color: PALE, width: 2, alpha: .8 * o }); for (const s of [-1, 1]) { const x = cx + s * lerp(700, 120, q); band(g, [{ x, y: a.y - 116 }, { x: x + s * 46, y: a.y - 116 }], () => 3, GREEN, o); g.poly([x - s * 14, a.y - 116, x + s * 8, a.y - 128, x + s * 8, a.y - 104]).fill({ color: GREEN, alpha: o }); } });
      },
      clip(p, c) { base(p, c, 16); centra(p, c.t); p.e3 = win(c.t, .05, .6, .1); },
      tick(k) { const t = k.t, cx = k.d.cx as number; if (t > .15 && t < .4) for (const f of k.d.F as Foe[]) if (f.alive && !f.held) { const u = Math.max(.012, .4 - t); f.vx = clamp((cx - f.x) / u * .9, -3800, 3800); f.tilt.v += clamp((f.x - cx) * .05, -22, 22); } },
      at: [[.16, k => k.A.sfx('whoosh', .8, .7)], [.4, k => { const A = k.A, cx = k.d.cx, F = (k.d.F as Foe[]).filter(f => f.alive); A.sfx('snap', 1, .8); if (!F.length) return; F.forEach((f, i) => { f.x = cx + (i - (F.length - 1) / 2) * 12; f.vx = 0; }); A.strike(F, { dmg: 11, kind: 'palm', dir: k.dir, kx: 0, ky: 0, stun: 1.15, stop: .07 }); A.shake(.35); A.paint(.35, 'front', (g, q) => { g.position.set(cx, k.a.y - 104); enso(g, 60 + 110 * ease.out3(q), 1, 14 * (1 - q), PALE, 1 - q); }); A.word('Centrato.', cx, k.a.y - 350, { size: 50, color: PALE, rot: 0, T: .8 }); }], [.66, k => pose(k, 'chiuse')]], end: k => pose(k, 'chiuse'),
    },
    {
      name: 'Palmo !important', cd: 85, T: 3.1, cancel: 2.75, safe: [0, 3.2], grav: 0, text: 'Dieci mani diventano una sola, grande come la stanza. Scende dal cielo e ha sempre ragione: chi sta sotto resta piatto.',
      icon: g => { F(g, [[-14, 26], [-19, 6], [-24, -14], [-19, -17], [-13, -3], [-13, -28], [-7, -31], [-4, -5], [-1, -36], [5, -36], [6, -5], [12, -28], [18, -26], [15, 2], [28, -8], [31, -3], [17, 18], [13, 27]], GOLD); L(g, [[-9, 5], [2, 9], [11, 5]], 3, 0x7a4c1e); },
      start(k) { const A = k.A, a = k.a, F = A.near(a.x, 1100); k.vx = 0; k.vy = 0; if (F.length) { const d = Math.sign(F[0].x - a.x) || 1; if (d !== k.dir) { k.dir = d; a.look(d); } } let best = F[0]?.x ?? a.x + k.dir * 340, m = 0; for (const f of F) { const n = F.filter(o => Math.abs(o.x - f.x) < 330).length; if (n > m) { m = n; best = f.x; } } k.d.x = clamp(best, a.x - 900, a.x + 900); A.dark(.66, 2.7, 0x14100c); A.look((a.x + k.d.x) / 2, 1, 2.9); A.sfx('gong', 1, .8); pose(k, 'ventaglio'); },
      clip(p, c) { base(p, c); const t = c.t; palmo(p, t); p.head += 1.4 * Math.sin(t * 2.2); p.e3 = win(t, .1, 2.4, .3); const s = 2 * Math.sin(t * 3); foot(p, 'N', p.fNx, p.y - 1, p.fNr + s); foot(p, 'F', p.fFx, p.y + 1, p.fFr + s); },
      tick(k) { k.vx = 0; k.vy = k.a.grounded ? 0 : k.t > 2.2 ? 700 : 0; const t = k.t; if (t > .3 && t < DROP) for (const f of k.A.near(k.d.x, 420)) { f.put('stun', .25); if (!f.held) f.vx = clamp((k.d.x - f.x) * 1.4, -200, 200); } },
      at: [
        [.7, k => { pose(k, 'cielo'); k.A.sfx('whoosh', .6, .5); }],
        [.98, k => {
          const A = k.A, cx = k.d.x, s = piece('cicgiu', 'palm', 1), c = new Container(), lab = txt('!important', { font: UI, bold: true, size: 62, color: 0x7a2f22, anchor: [.5, .5] }); lab.position.set(-4, -176); lab.scale.set(.84); lab.rotation = -.05; c.addChild(s, lab); const TOP = A.G - 400; A.sfx('drone', .7, 1); A.above(c, 26);
          A.add(c, 'front', (_dt, _t) => {
            const t = k.t, q = smooth((t - .98) / .42), f = clamp((t - DROP + .13) / .13), hold = t - DROP, out = smooth((hold - .72) / .4); if (k.kit.cast !== k || hold > 1.15) return false; const y = lerp(TOP + 60 * (1 - q) - 70 * smooth((t - 1.34) / .13), A.G + 150, ease.in3(f)), b = hold > 0 ? Math.exp(-hold * 9) * Math.cos(hold * 34) * .1 : 0;
            c.position.set(cx + 12, y); const S = lerp(.5, .94, ease.out3(q)); c.scale.set(S * (1 + b * .8) * (f > 0 && f < 1 ? .94 : 1), S * (1 - b) * (f > 0 && f < 1 ? 1.12 : 1)); c.alpha = q * (1 - out); s.tint = 0xffffff; lab.alpha = smooth((t - 1.2) / .2);
          });
          A.paint(.7, 'back', (g, q) => { const w = 190 * smooth(q * 2), al = .22 * (1 - smooth((q - .8) / .2)); g.poly([cx - w * .8, A.G - 1000, cx + w * .8, A.G - 1000, cx + w * 1.5, A.G, cx - w * 1.5, A.G]).fill({ color: PALE, alpha: al }); g.ellipse(cx, A.G + 6, w * 1.5, 24).fill({ color: 0x0f0d11, alpha: .7 * q }); });
        }],
        [DROP, k => {
          const A = k.A, cx = k.d.x as number; A.sfx('boom', 1, .7); A.sfx('gong', 1, .55); A.shake(1); A.flashScreen(PALE, .6, .3); A.slow(.35, .35); const F = A.box(cx - 400, cx + 400, A.G - 700, A.G + 20).sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx)); F.forEach((f, i) => { A.hit(f, { dmg: i ? 66 : 100, kind: 'palm', dir: Math.sign(f.x - cx) || 1, kx: 0, ky: f.grounded ? 0 : 1400, stop: .2, crit: !i }); f.put('flat', 1.6); });
          const pr = piece('cicgiu', 'print', 1); pr.position.set(cx, A.G + 58); A.add(pr, 'back', (_d, t) => { pr.scale.set(lerp(.6, 1, ease.out5(clamp(t / .12)))); pr.alpha = 1 - smooth((t - 2.6) / .8); return t < 3.4; }); for (const d of [-1, 1]) A.fx.dust(cx + d * 150, A.G, d, 12, 2); A.fx.emit({ tex: shapes().ring, x: cx, y: A.G, s0: .3, s1: 5, life: .6, tint: PALE, a0: .9 }); A.paint(.5, 'front', (g, q) => { g.position.set(cx, A.G - 10); g.scale.set(1, .26); starburst(g, 260 + 520 * ease.out3(q), 22, 5, GOLD, .7 * (1 - q), .62); }); A.rush(game.W / 2, VH * .72, .5, PALE, 30);
          for (let i = 0; i < 34; i++) A.fx.emit({ tex: shapes().square, x: cx + A.rnd(-240, 240), y: A.G - A.rnd(0, 90), vx: A.rnd(-420, 420), vy: A.rnd(-900, -160), g: 900, drag: 1.2, life: A.rnd(.5, 1.2), r: A.rnd(0, 6), vr: A.rnd(-8, 8), s0: A.rnd(.2, .7), s1: 0, tint: i % 3 ? GOLD : PALE });
        }],
        [2.45, k => { pose(k, 'chiuse'); k.A.word('Respira.', k.a.x, k.a.y - 268, { size: 46, color: PALE, rot: 0, T: 1 }); k.A.sfx('bell', .7, .9); }],
      ], end: k => pose(k, 'chiuse'),
    },
  ],
  plan(k) { const a = k.a, F = k.A.near(a.x, 700), n = F.length; if (!n) return -1; if (k.ready(3)) return 3; if (k.ready(2) && n > 1) return 2; if (k.ready(1) && k.A.near(a.x, 420).length) return 1; if (k.ready(0) && k.A.near(a.x, 230).length) return 0; if (k.ready(2)) return 2; return -1; },
};
/** segni sul bersaglio: uno alla volta, poi le linee, poi il conto */
function mark(k: Cast, f: Foe, idx: number) {
  const A = k.A, T0 = .62 + idx * .08; let n = 0; A.sfx('tock', .5, 1.5 + idx * .1); f.put('stun', T0 + .2);
  A.add(new Container(), 'front', (_d, t) => { if (!f.alive) return false; while (n < 5 && t >= T0 + n * .055) { const i = n++, p = onFoe(f, i); A.hit(f, { dmg: 5, kind: 'light', dir: k.dir, kx: i === 4 ? 160 : 20, ky: i === 4 ? -320 : 0, at: p, stun: i === 4 ? 1 : .3, stop: i === 4 ? .09 : .02 }); if (i === 4) { A.shake(.3); A.sfx('gong', .5, 1.6); } } return n < 5; });
  A.paint(T0 + .3, 'front', (g, _q, t) => { const o = t > T0 ? 1 - smooth((t - T0) / .3) : 1; const q = smooth((t - .34) / .24); if (q > 0) { let left = q * 5; for (let i = 0; i < 5 && left > 0; i++) { const a = onFoe(f, STAR[i]), b = onFoe(f, STAR[i + 1]), u = Math.min(1, left); g.moveTo(a.x, a.y).lineTo(lerp(a.x, b.x, u), lerp(a.y, b.y, u)); left--; } g.stroke({ color: GOLD, width: 3.4, alpha: .9 * o }); } for (let i = 0; i < 5; i++) { const u = clamp((t - i * .035) / .1); if (!u) continue; const p = onFoe(f, i), r = 5 + 9 * (1 - u); g.circle(p.x, p.y, r + 5).fill({ color: GOLD, alpha: .35 * o }).circle(p.x, p.y, r).fill({ color: PALE, alpha: o }); } });
}
