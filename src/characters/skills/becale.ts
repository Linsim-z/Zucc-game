import { Container, Graphics } from 'pixi.js';
import type { Cast, Kit, KitDef } from '../../combat/kit';
import type { Foe } from '../../combat/foe';
import { DEG, TAU, clamp, ease, lerp, smooth, track } from '../../engine/math';
import { shapes } from '../../fx/fx';
import { P2, band, blaze, starburst } from '../../fx/strokes';
import { UI, txt } from '../../ui/ui';
import { armAdd, foot } from '../clips';
import { gulp } from '../moves';
import { bit, poke, sweep } from './basic';
import { OUT, SNAP, anim, ready, win } from './anim';
import { piece } from './art';
import { stick } from './doubles';
import { A as Arc, CREAM, DIM, F, GOLD, INK, L } from './icons';

/**
 * BECALE, dopolavoro. Verbo: BARCOLLA. Una mano è sempre in tasca: fa tutto la bottiglia. Ogni sorso alza il tasso, il tasso alza i
 * danni e anche il pavimento; poi, quando ne ha abbastanza, sputa fuoco. Il conto, naturalmente, è alla romana.
 */
const AMBER = 0xe0a04e, DARK = 0x8a4a1c, PALE = 0xffe2ae, NECK: [number, number] = [847, 688], MOUTH: [number, number] = [798, 652];
const neck = (k: Cast) => k.pt('hF', NECK), mouth = (k: Cast) => k.pt('head', MOUTH);
const sip = (t: number, k = 1) => track([[0, .05], [.13 * k, .25], [.2 * k, .34], [.42 * k, .68], [.5 * k, .8], [.6 * k, .92], [.68 * k, 1]], t);
const bubbles = (k: Kit, x: number, y: number, n: number, v = 180, tint = AMBER) => { for (let i = 0; i < n; i++) k.A.fx.emit({ tex: shapes().bubble, x: x + k.A.rnd(-14, 14), y: y + k.A.rnd(-14, 14), vx: k.A.rnd(-1, 1) * v, vy: k.A.rnd(-1.1, .5) * v, drag: 2.4, g: -60, life: k.A.rnd(.4, 1), s0: k.A.rnd(.14, .4), s1: .08, tint: i % 3 ? tint : PALE, a0: .9 }); };
const spill = (k: Kit, x: number, y: number, n: number, v = 260) => { for (let i = 0; i < n; i++) k.A.fx.emit({ tex: i % 3 ? shapes().dot : shapes().shard, x, y, vx: k.A.rnd(-1, 1) * v, vy: k.A.rnd(-1.3, .2) * v, g: 1300, life: k.A.rnd(.3, .7), s0: k.A.rnd(.08, .22), s1: .04, tint: i % 2 ? AMBER : PALE }); };
const raise = (k: Kit) => { k.m.tasso = Math.min(3, k.m.tasso + 1); k.m.tassoT = 8; k.m.pop = 1; };

const hic = anim([[.6, { y: 9, tor: 7, hip: 3, head: 9, sy: .96 }, OUT], [.65, { y: -17, tor: -13, hip: -5, head: -17, sy: 1.08, sx: .96, x: -8 }, SNAP], [.72, { y: -10 }], [.8, { y: 5, tor: 6, head: 7, sy: .97, sx: 1.02, x: 0 }], [.95, { y: null, tor: null, hip: null, head: null, sy: 1, sx: 1, x: null }]]);
/** inciampa, gira come una trottola con la bottiglia larga, si ferma e il mondo continua a girare */
const top = anim([
  [.09, { tor: -20, hip: -12, head: 12, x: -12, y: 4, aF0: 118, aF1: 146, aF2: 158, aN0: -70, aN1: -60, fNx: -16, fNy: 0, fNr: 0, fFx: 52, fFy: -34, fFr: -28 }, OUT],
  [.17, { tor: 9, hip: 6, head: -4, x: 0, y: -8, aF0: 86, aF1: 90, aF2: 92, aN0: -98, aN1: -92, fNx: -2, fNy: 0, fNr: 36, fFx: 24, fFy: -40, fFr: 26 }, SNAP], [.58, { tor: 7, y: -4 }],
  [.68, { tor: -15, hip: -7, head: 9, aF0: 104, aF1: 124, aF2: 132, aN0: -50, aN1: -40, fNx: -34, fNr: 0, fFx: 40, fFy: 0, fFr: 0, y: 7 }, OUT], [.8, { tor: 13, hip: 7, head: -11, aF0: 70, aF1: 104, aF2: 142 }], [.98, { tor: null, hip: null, head: null, x: null, y: null, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null, fNx: null, fNy: null, fNr: null, fFx: null, fFy: null, fFr: null }],
]);
const spit = anim([
  [.46, { tor: -9, head: -10, y: 2 }, OUT], [.56, { tor: -19, hip: -9, head: -16, x: -14, y: -4, sy: 1.05, yaw: 0, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null }, OUT], [.62, { tor: 21, hip: 11, head: 11, x: 20, y: 9, sy: .96, yaw: 9, aF0: -16, aF1: 26, aF2: 100, aN0: -66, aN1: -74 }, SNAP], [.98, { tor: 18, x: 16 }],
  [1.2, { tor: null, hip: null, head: null, x: null, y: null, sy: 1, yaw: null, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null }],
]);
const FALL = 3.36;
const treat = anim([
  [.14, { y: 11, tor: 7, head: 6, aF0: 60, aF1: 92, aF2: 130, sy: .95 }, OUT], [.26, { y: -13, tor: -9, head: -13, aF0: 122, aF1: 143, aF2: 152, sy: 1.06, aN0: -44, aN1: -44, yaw: -10 }, SNAP], [.4, { y: 0, sy: 1 }], [.92, { tor: -6, aF0: 112, aF1: 134, aF2: 146 }],
  [1.02, { tor: -12, head: -6, x: -8 }, OUT], [1.12, { tor: 14, hip: 7, head: 4, x: 16, aF0: 94, aF1: 104, aF2: 118, y: 5 }, SNAP], [1.32, { tor: -11, head: -8, x: -8, y: -4, aF0: 112, aF1: 134, aF2: 146 }, OUT], [1.5, { tor: 16, hip: 8, head: 4, x: 18, aF0: 92, aF1: 100, aF2: 114, y: 6 }, SNAP],
  [1.8, { tor: -4, hip: 0, head: -8, x: 0, y: 0, aF0: 70, aF1: 104, aF2: 150 }], [2.5, { tor: 3, head: -12 }], [2.72, { head: 9, tor: 6, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null }], [FALL, { tor: 11, head: 5 }], [FALL + .05, { y: -22, tor: -9, head: -9, sy: 1.08 }, SNAP], [FALL + .2, { y: 7, tor: 5, head: 5, sy: .96 }], [4.2, { y: null, tor: null, hip: null, head: null, x: null, yaw: null, sy: 1 }],
]);

/** bicchiere vivo: il liquido resta orizzontale e sciaborda */
function glass(k = 1) { const c = new Container(), q = new Graphics(), s = piece('becale', 'glass', k); c.addChild(q, s); let lv = 0; return { c, fill(to: number, t: number) { lv = to; q.clear(); if (lv <= .02) return; const h = lerp(-26, -106, lv) * k, w = lerp(29, 39, lv) * k, sl = 5 * Math.sin(t * 7) * k - c.rotation * 15 * k; q.poly([-28.5 * k, -22 * k, 28.5 * k, -22 * k, w, h + sl, -w, h - sl]).fill({ color: AMBER, alpha: .92 }).poly([-w, h - sl, w, h + sl, w * .95, h + sl + 9 * k, -w * .95, h - sl + 9 * k]).fill({ color: PALE, alpha: .9 }).poly([-27 * k, -23 * k, -12 * k, -23 * k, -w * .4, h, -w * .9, h]).fill({ color: DARK, alpha: .3 }); } }; }

/** il giro per tutti: un bicchiere a testa, due brindisi, poi lo scontrino */
function round(k: Cast) {
  const A = k.A, K = k.kit, F = k.d.F as Foe[]; const G = F.map((f, i) => { const g = glass(.68), side = Math.sign(k.a.x - f.x) || -k.dir, t0 = .28 + i * .06; A.add(g.c, 'front', () => { const t = k.t; if (K.cast !== k && t < 2.6 || f.ko > 0 || t > 2.7) return false; const drop = ease.outBounce(clamp((t - t0) / .28)), up = win(t, .84, 1, .06) + win(t, 1.98, 2.5, .12), cl = Math.max(0, 1 - Math.abs(t - 1.13) / .1) + Math.max(0, 1 - Math.abs(t - 1.51) / .1), full = t < 1.9 ? smooth((t - .66 - i * .05) / .3) : 1 - smooth((t - 2) / .4); g.c.position.set(f.cx + side * lerp(48 + 26 * cl, 22, up), f.y - lerp(66, 122, up) - 34 * cl - 360 * (1 - drop)); g.c.rotation = -side * (1.05 * win(t, 1.98, 2.5, .12) - .3 * cl); g.fill(full, t + i); g.c.alpha = clamp((t - t0 + .05) / .08) * (1 - smooth((t - 2.5) / .18)); }); return g; });
  F.forEach((_f, i) => { const g = G[i]; A.paint(1, 'front', (q, _u, t) => { const u = clamp((t - .46 - i * .05) / .42), h = ease.out2(clamp(u * 1.7)), b = clamp(u * 1.9 - .8); if (h <= b) return; const p0 = neck(k), p1 = { x: g.c.x, y: g.c.y - 30 }, P: P2[] = []; for (let j = 0; j <= 14; j++) { const v = lerp(b, h, j / 14); P.push({ x: lerp(p0.x, p1.x, v), y: lerp(p0.y, p1.y, v) - 230 * Math.sin(v * Math.PI) * (1 - v * .3) }); } band(q, P, v => 5 + 9 * Math.sin(v * Math.PI), DARK, .9); band(q, P, v => 3 + 6 * Math.sin(v * Math.PI), AMBER, 1); band(q, P.map(v => ({ x: v.x, y: v.y - 2 })), v => 2 * Math.sin(v * Math.PI), PALE, .9); }); });
}
function toast(k: Cast, n: number) {
  const A = k.A, F = (k.d.F as Foe[]).filter(f => f.alive), p = neck(k); A.sfx('clink', 1, 1 + .12 * n); A.sfx('ding', .5, 1.4 + .2 * n); spill(k.kit, p.x, p.y, 9); F.forEach((f, i) => { const s = Math.sign(k.a.x - f.x) || -k.dir, x = f.cx + s * 76, y = f.y - 104; A.paint(.2, 'front', (g, q) => { g.position.set(x, y); starburst(g, 30 + 60 * ease.out3(q), 8, 4 + i, PALE, 1 - q, .4); }); spill(k.kit, x, y, 8, 300); A.hit(f, { dmg: 10, kind: 'glass', dir: -s, kx: 40, ky: 0, stun: 1.2, at: { x, y }, stop: .05 }); f.put('drunk', 6); }); if (!F.length) return; const x = F.reduce((s, f) => s + f.x, 0) / F.length; A.word(n ? 'Salute!' : 'Cin cin!', x, A.G - 300, { size: 62, color: PALE, T: .5 });
}
/** lo scontrino si srotola dall'alto; i numeri che stampa sono i danni veri */
function receipt(k: Cast) {
  const A = k.A, K = k.kit, F = (k.d.F as Foe[]).filter(f => f.alive), n = Math.max(1, F.length), each = [80, 64, 55, 48][Math.min(n, 4) - 1], tot = each * n, cx = F.length ? F.reduce((s, f) => s + f.x, 0) / F.length : k.a.x + k.dir * 420; k.d.each = each; k.d.cx = cx;
  const W = 336, c = new Container(), paper = new Graphics(), text = new Container(), logo = piece('becale', 'logo', .92), roll = new Graphics(); logo.position.set(0, 50); text.addChild(logo); const Y0 = Math.max(A.view.y - 10, A.G - 960), R: [string, string, number, boolean?][] = [[`${n} × amaro della casa`, `${n * 20}`, 136], ['ghiaccio (a parte)', '3', 177], ['coperto', '12', 218], ['scoperto', `${tot - n * 20 - 15}`, 259], ['TOTALE', `${tot}`, 326, true], [`alla romana, ÷ ${n}`, `${each}`, 376, true]];
  const rows = R.map(([a, b, y, big]) => { const o = big ? { size: 38, bold: true, color: 0x2b2730 } : { size: 31, color: 0x4a4048 }, l = txt(a, { font: UI, ...o, anchor: [0, .5] }), r = txt(b, { font: UI, ...o, anchor: [1, .5] }), room = W - 92 - r.width; l.scale.set(Math.min(1, room / l.width)); l.position.set(-W / 2 + 26, y); r.position.set(W / 2 - 26, y); text.addChild(l, r); return { l, r, y }; }); const rules = [104, 292].map(y => { const g = new Graphics(); for (let x = -W / 2 + 26; x < W / 2 - 30; x += 16) g.rect(x, y, 9, 3); g.fill(0x6b5a48); text.addChild(g); return { g, y }; }); c.addChild(paper, text, roll); c.position.set(cx, Y0); const LEN = 432; let line = 0;
  A.add(c, 'front', () => {
    const t = k.t; if (K.cast !== k && t < FALL) return false; if (t > FALL + .04) return false; const q = clamp((t - 1.86) / .98), len = LEN * (q < 1 ? q + .02 * Math.sin(q * 40) : 1), f = clamp((t - FALL + .16) / .16), sw = 5 * Math.sin(t * 5) * (1 - f); for (const r of rows) { const on = len > r.y + 22; r.l.visible = r.r.visible = on; } logo.visible = len > 96; for (const r of rules) r.g.visible = len > r.y + 6; const m = rows.filter(r => r.l.visible).length; if (m > line) { line = m; A.sfx(line > 4 ? 'ding' : 'key', line > 4 ? .8 : .7, line > 4 ? 1.1 : .9); }
    paper.clear(); const w = W / 2, B: number[] = []; for (let i = 0; i <= 14; i++) B.push(w - i * W / 14 + sw, len + (i % 2 ? 9 : 0)); paper.poly([-w, -30, w, -30, ...B]).fill(0xefe4d0).poly([-w, -30, -w + 22, -30, -w + 22 + sw, len, -w + sw, len]).fill({ color: 0xfffaf0, alpha: .7 }).poly([w - 20, -30, w, -30, w + sw, len, w - 20 + sw, len]).fill({ color: 0xa8957a, alpha: .5 }); roll.clear(); if (q < 1) roll.poly([-w - 5 + sw, len - 6, w + 5 + sw, len - 6, w + 5 + sw, len + 24, -w - 5 + sw, len + 24]).fill(0xcdbd9f).rect(-w - 5 + sw, len - 6, W + 10, 8).fill(0xfffaf0).rect(-w - 5 + sw, len + 17, W + 10, 7).fill(0x8f7a5e); c.position.y = Y0 + (A.G - Y0 - LEN + 60) * ease.in3(f) - 26 * win(t, FALL - .3, FALL - .1, .08); c.scale.set(1 + .1 * f, 1);
  });
}
const NOTE = (g: Graphics, x: number, y: number, a: number) => g.ellipse(x, y, 7, 5).fill({ color: PALE, alpha: a }).rect(x + 4.6, y - 25, 2.8, 25).fill({ color: PALE, alpha: a }).poly([x + 4.6, y - 25, x + 16, y - 19, x + 15, y - 11, x + 4.6, y - 17]).fill({ color: PALE, alpha: a });

// ================================================================== colpo semplice: bottiglia, bottiglia, testata
const botta = anim([[.075, { yaw: -22, tor: -13, hip: -5, head: 6, x: -10, aF0: 142, aF1: 176, aF2: 196, aN0: -30 }, OUT], [.13, { yaw: 18, tor: 18, hip: 8, head: -5, x: 20, y: 6, aF0: 72, aF1: 62, aF2: 50, aN0: -64, sx: 1.04, fFx: 56, fNr: 24 }, SNAP], [.21, { aF0: 52, aF1: 38, tor: 22 }], [.39, { yaw: null, tor: null, hip: null, head: null, x: null, y: null, aF0: null, aF1: null, aF2: null, aN0: null, sx: 1, fFx: null, fNr: null }]]);
const rovina = anim([[.075, { yaw: 40, tor: 10, hip: 4, x: -2, aF0: -24, aF1: 2, aF2: 10, aN0: 30 }, OUT], [.135, { yaw: -30, tor: 5, hip: 7, head: -6, x: 24, aF0: 102, aF1: 110, aF2: 122, aN0: -56, aN1: -50, sx: 1.04, fFx: 58, fNr: 26 }, SNAP], [.22, { yaw: -46, aF0: 126, aF1: 140, aF2: 156, tor: -4 }], [.41, { yaw: null, tor: null, hip: null, head: null, x: null, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null, sx: 1, fFx: null, fNr: null }]]);
const testata = anim([[.13, { tor: -23, hip: -11, head: -20, x: -20, y: 5, aF0: -30, aF1: 14, aN0: 44, aN1: 60, fFx: 24, fFy: -24, fFr: -16, fNx: -40 }, OUT], [.2, { tor: 40, hip: 22, head: 24, x: 38, y: 9, aF0: -58, aF1: -40, aN0: -78, aN1: -70, sx: 1.07, sy: .96, fFx: 72, fFy: 0, fFr: 0, fNx: -56, fNr: 44 }, SNAP], [.32, { tor: 32, x: 34 }], [.46, { tor: -12, hip: -6, head: -10, x: 4, aF0: 20, aN0: 26, fFx: 30, fNx: -20, fNr: 0 }, OUT], [.62, { tor: null, hip: null, head: null, x: null, y: null, aF0: null, aF1: null, aN0: null, aN1: null, sx: 1, sy: 1, fFx: null, fFy: null, fFr: null, fNx: null, fNr: null }]]);

export const BECALE: KitDef = {
  id: 'becale', verb: 'barcolla', accent: AMBER, line: 'le diciotto sono uno stato d’animo', rule: 'Tasso', ruleText: 'Ogni sorso alza il tasso, fino a tre tacche: +15% di danni l’una, e si barcolla di più. Dopo otto secondi scende.',
  init(k) {
    k.m.tasso = 0; k.m.tassoT = 0; k.m.pop = 0; k.m.sway = 0; k.m.lv = [0, 0, 0]; k.m.at = 0; k.m.em = 0;
    k.a.tweak = (p, c, on) => { const v = k.m.sway * (on ? .35 : 1); if (v < .01) return; const a = Math.sin(c.T * 2.3), b = Math.sin(c.T * 1.47 + 1); p.x += 6 * v * a; p.tor += 5.5 * v * b; p.hip += 3.5 * v * a; p.head -= 7 * v * Math.sin(c.T * 2.3 - .9); armAdd(p, 'N', -5 * v * b, -6 * v * b); };
  },
  step(k, dt) { k.m.sway += (k.m.tasso * .62 - k.m.sway) * Math.min(1, dt * 4); k.m.pop = Math.max(0, k.m.pop - dt * 3); if (k.m.tasso > 0 && k.cast?.i !== 3) { k.m.tassoT -= dt; if (k.m.tassoT <= 0) { k.m.tasso--; k.m.tassoT = 4; } k.m.em -= dt; if (k.m.em <= 0) { k.m.em = .75 / k.m.tasso; const h = k.a.at('head', [740, 580]); k.A.fx.emit({ tex: shapes().bubble, x: k.a.view.x + h.x + k.A.rnd(-34, 34), y: k.a.view.y + h.y, vx: k.A.rnd(-20, 20), vy: -70, drag: .5, life: 1.1, s0: k.A.rnd(.12, .3), s1: .05, tint: AMBER, a0: .8 }); } } },
  power: k => 1 + .15 * (k.cast?.d.L ?? k.m.tasso),
  meter(g, k, t) { const V: number[] = k.m.lv, dt = clamp(t - k.m.at, 0, .05); k.m.at = t; for (let i = 0; i < 3; i++) { V[i] += ((i < k.m.tasso ? (i === k.m.tasso - 1 ? .35 + .65 * clamp(k.m.tassoT / 4) : 1) : 0) - V[i]) * Math.min(1, dt * 9); const x = 24 + i * 50, v = V[i], h = 38 - 27 * v, w = 12 + 5 * v, s = 2.6 * Math.sin(t * 5 + i) * Math.min(1, v * 3); if (v > .03) g.poly([x - 12, 38, x + 12, 38, x + w, h + s, x - w, h - s]).fill(AMBER).poly([x - w, h - s, x + w, h + s, x + w, h + s + 4, x - w, h - s + 4]).fill(PALE); g.moveTo(x - 18, 5).lineTo(x - 13, 41).lineTo(x + 13, 41).lineTo(x + 18, 5).stroke({ color: i < k.m.tasso ? CREAM : DIM, width: 3.2 }); } },
  basic: {
    name: 'Bottigliata', text: 'Dritto, rovescio e una testata che stordisce. La bottiglia, inspiegabilmente, resta intera.',
    icon: g => { Arc(g, -8, 10, 38, -118, 18, 7, AMBER); Arc(g, -8, 10, 28, -96, 4, 3.4, DARK); const c = Math.cos(.72), n = Math.sin(.72), P = (u: number, v: number): [number, number] => [-9 + u * c - v * n, 11 + u * n + v * c]; F(g, [P(-6, -34), P(6, -34), P(6, -18), P(13, -5), P(13, 25), P(-13, 25), P(-13, -5), P(-6, -18)], CREAM); F(g, [P(-9, 0), P(9, 0), P(9, 21), P(-9, 21)], AMBER); },
    moves: [
      bit({ name: 'Bottigliata', T: .39, next: .25, hit: .125, dmg: 4, reach: 176, kind: 'glass', clip(p, c) { ready(p, c, .5); botta(p, c.t); p.armFz = 1; }, start: k => sweep(k, { wait: .08, x: 16, y: -106, r: 150, w: 58, a: [-122, 64], tint: AMBER, core: PALE, seed: 8 }), fx: k => { const n = neck(k); bubbles(k.kit, n.x, n.y, 3, 170); } }),
      bit({ name: 'Rovescione', T: .41, next: .26, hit: .13, dmg: 4, reach: 180, kind: 'glass', clip(p, c) { ready(p, c, .5); rovina(p, c.t); p.armFz = 1; }, start: k => sweep(k, { wait: .085, x: 16, y: -106, r: 154, w: 58, a: [80, -96], tint: AMBER, core: PALE, seed: 21 }), fx: k => { const n = neck(k); bubbles(k.kit, n.x, n.y, 3, 170); } }),
      bit({ name: 'Testata', T: .62, next: .47, hit: .195, dmg: 8, reach: 168, kind: 'thud', kx: 330, ky: -90, stun: .45, stop: .08, step: 380, swing: ['squeak', .3, .9], clip(p, c) { ready(p, c, .5); testata(p, c.t); }, start(k) { sweep(k, { wait: .145, T: .32, x: 48, y: -58, r: 158, w: 66, a: [-158, -12], layer: 'back', tint: AMBER, core: PALE, seed: 6 }); poke(k, { wait: .17, T: .3, x: 172, y: -130, len: 48, w: 5, tint: AMBER, core: PALE, shock: 96, seed: 2 }); }, fx: k => { const h = k.pt('head', MOUTH); k.A.shake(.16); k.A.paint(.45, 'front', (g, q) => { for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + q * 5; g.star(h.x + k.dir * 24 + Math.cos(a) * 46, h.y - 48 + Math.sin(a) * 14, 5, 10 * (1 - q) + 2, 4, a).fill({ color: GOLD, alpha: 1 - q }); } }); } }),
    ],
  },
  skills: [
    {
      name: 'Un goccio', cd: 5, T: .95, cancel: .72, grav: .35, text: 'Un sorso rapido: cura 6 e alza il tasso di una tacca. Il singhiozzo che segue spinge via tutto quello che c’è intorno.',
      icon: g => { F(g, [[-7, -36], [7, -36], [7, -20], [17, -4], [17, 34], [-17, 34], [-17, -4], [-7, -20]], CREAM); F(g, [[-12, 2], [12, 2], [12, 29], [-12, 29]], AMBER); L(g, [[-6, 10], [6, 10], [-5, 22], [7, 22]], 4, INK); g.circle(27, -22, 5).stroke({ color: GOLD, width: 3 }).circle(33, -8, 3.4).stroke({ color: GOLD, width: 2.6 }); },
      clip(p, c) { ready(p, c, .5); gulp(p, c, sip(c.t)); hic(p, c.t); },
      at: [[.16, k => k.A.sfx('inhale', .3, 1.5)], [.24, k => { k.A.sfx('squeak', .3, .7); bubbles(k.kit, mouth(k).x, mouth(k).y, 4, 60); }], [.42, k => { k.kit.heal(6); raise(k.kit); }],
        [.64, k => { const A = k.A, a = k.a, x = a.x + k.dir * 12, y = a.y - 104, m = mouth(k); A.sfx('hic', 1, 1); A.word('Hic!', a.x + k.dir * 54, a.y - 262, { size: 62, color: PALE, rot: .12 * k.dir }); bubbles(k.kit, m.x, m.y, 16, 420); A.paint(.36, 'front', (g, q, t) => { for (let j = 0; j < 3; j++) { const u = clamp(q * 1.35 - j * .15); if (u <= 0 || u >= 1) continue; const r = 40 + 118 * ease.out3(u), P: number[] = []; for (let i = 0; i < 40; i++) { const h = i / 40 * TAU, w = r * (1 + .05 * Math.sin(h * 7 + t * 30 + j)); P.push(x + Math.cos(h) * w, y + Math.sin(h) * w * .94); } g.poly(P).stroke({ color: j ? AMBER : PALE, width: 11 * (1 - u) + 1, alpha: 1 - u }); } }); for (const f of A.circle(x, y, 142)) A.hit(f, { dmg: 14, kind: 'glass', x: a.x, kx: 520, ky: -180, stun: .4 }); }]],
    },
    {
      name: 'Passo falso', cd: 7, T: .98, cancel: .7, safe: [.05, .66], grav: .25, text: 'Inciampa e gira come una trottola, con la bottiglia larga: attraversa tutto senza farsi niente. Tre bersagli in un giro? Strike.',
      icon: g => { Arc(g, 0, 4, 26, 200, 480, 5, CREAM); F(g, [[26, -8], [36, 8], [17, 8]], CREAM); g.ellipse(0, 22, 19, 5).fill(GOLD); F(g, [[-9, -28], [9, -28], [13, -4], [3, 20], [-3, 20], [-13, -4]], GOLD); },
      start(k) { if (k.kit.ax) { k.dir = k.kit.ax; k.a.look(k.dir); } k.d.all = new Set<Foe>(); k.d.n = 0; k.vx = 0; k.A.sfx('squeak', .5, 1.2); },
      clip(p, c) { ready(p, c, 0); top(p, c.t); const t = c.t, q = clamp((t - .12) / .5), e = 1 - Math.pow(1 - q, 1.5); p.yaw = -1080 * e; const w = win(t, .12, .66, .12); p.rot = 9 * w * Math.sin(t * 19); p.x += 10 * w * Math.cos(t * 19); if (t > .64) { const d = Math.exp(-(t - .64) * 4); p.tor += 9 * d * Math.sin((t - .64) * 17); p.head -= 14 * d * Math.sin((t - .64) * 17 - .8); p.x += 9 * d * Math.sin((t - .64) * 17); } },
      tick(k) { const t = k.t; k.vx = t < .12 ? -k.dir * 60 : t < .66 ? k.dir * 1010 * (1 - .55 * smooth((t - .3) / .36)) : t < .8 ? k.dir * 80 : 0; },
      at: [[.13, k => { const A = k.A, a = k.a; A.sfx('whoosh', .8, .8); A.smear(() => k.t < .62 ? neck(k) : null, .5, { w: 18, tint: AMBER, core: PALE, life: .16 }); A.paint(.52, 'front', (g, q, t) => { const o = win(q, 0, 1, .2); for (let j = 0; j < 4; j++) { const y = a.y - 26 - j * 44, r = 62 + j * 9 + 10 * Math.sin(t * 20 + j), h = -t * 23 + j * 1.7, P: P2[] = []; for (let i = 0; i <= 12; i++) { const v = h + i / 12 * 2.6; P.push({ x: a.x + Math.cos(v) * r, y: y + Math.sin(v) * r * .24 }); } band(g, P, v => 6 * Math.sin(v * Math.PI), j % 2 ? AMBER : CREAM, .7 * o); } }); }],
        ...[.2, .34, .48, .6].map((t, i) => [t, (k: Cast) => { const A = k.A, a = k.a, H = A.circle(a.x, a.y - 92, 112), n = neck(k); spill(k.kit, n.x, n.y, 5); if (i < 3) A.sfx('whoosh', .5, 1.1 + i * .12); for (const f of H) { const c = (k.d[f.n] ?? 0) + 1; k.d[f.n] = c; if (c > 3) continue; k.d.all.add(f); const up = c === 1; A.hit(f, { dmg: up ? 10 : 4, kind: 'glass', x: a.x - k.dir * 40, kx: up ? 330 : 60, ky: up ? -620 : -120, stun: .5, stop: up ? .06 : .02 }); } }] as [number, (k: Cast) => void]),
        [.64, k => { const n = k.d.all.size, A = k.A; if (n > 1) { A.word(n > 2 ? 'Strike!' : 'Spare!', k.a.x, k.a.y - 270, { size: n > 2 ? 84 : 58, color: PALE, T: 1 }); A.sfx(n > 2 ? 'crowd' : 'ding', .8); if (n > 2) k.kit.cut(1, 3.5); } A.sfx('hic', .4, .8); }]],
    },
    {
      name: 'Flambé', cd: 11, T: 1.22, cancel: 1, grav: .3, aim: 420, text: 'Tiene un sorso in bocca, accende il fiammifero e soffia. Spende tutto il tasso: ogni tacca aggiunge danno e un po’ di gittata.',
      icon: g => { F(g, [[-33, 6], [-14, -9], [-8, -30], [3, -13], [14, -34], [19, -13], [34, -20], [27, 6], [35, 22], [12, 26], [-14, 18]], 0xe0683c); F(g, [[-26, 7], [-6, -3], [0, -15], [7, -3], [15, -15], [18, 3], [24, 14], [6, 17], [-10, 13]], GOLD); F(g, [[-18, 7], [0, 3], [10, 3], [12, 10], [-2, 12]], CREAM); },
      start(k) { k.d.L = k.kit.m.tasso; k.d.R = 330 + 34 * k.d.L; },
      clip(p, c) { ready(p, c, .85); if (c.t < .52) gulp(p, c, sip(c.t, .74)); spit(p, c.t); if (c.t > .62 && c.t < 1) { p.x -= 2.5 * Math.sin(c.t * 70); p.head += 1.5 * Math.sin(c.t * 60); } },
      at: [[.2, k => k.A.sfx('inhale', .5, 1)],
        [.48, k => { const A = k.A, s = piece('becale', 'match', 1), g = new Graphics(), c = new Container(); c.addChild(s, g); A.sfx('zip', .3, 1.8); A.add(c, 'front', (_d, t) => { stick(k.a, s, 'head', [792, 655], [832, 652], ease.outBack(clamp(t / .06)) / 2); if (k.kit.cast !== k || k.t > .96) return false; g.clear(); if (t > .05) { const h = s.rotation, x = s.x + Math.cos(h) * 80, y = s.y + Math.sin(h) * 80; g.poly([x - 5, y, x - 3, y - 13 - 4 * Math.sin(t * 50), x + 1, y - 20 - 5 * Math.sin(t * 43), x + 5, y - 8, x + 5, y]).fill(0xe0683c).poly([x - 2.5, y, x, y - 11, x + 3, y]).fill(PALE); } }); }],
        [.54, k => { const m = mouth(k); k.A.sfx('fwoosh', .3, 2); k.A.fx.sparks(m.x + k.dir * 34, m.y, 8, PALE, .5); }],
        [.62, k => {
          const A = k.A, a = k.a, d = k.dir, R = k.d.R as number, Lv = k.d.L as number; k.kit.m.tasso = 0; A.sfx('fwoosh', 1, .8); A.shake(.3); A.paint(.44, 'front', (g, q, t) => { const m = mouth(k); g.position.set(m.x + d * 30, m.y); g.rotation = d * .13; blaze(g, d, (R - 20) * ease.out3(clamp(t / .13)) * (1 + .04 * Math.sin(t * 50)), 78 + 13 * Lv, t * 30, 1 - smooth((q - .72) / .28), [0x8d3c3a, 0xe0683c, 0xffc46b, 0xfff0c0]); });
          for (let i = 0; i < 30; i++) A.fx.emit({ tex: i % 3 ? shapes().tri : shapes().puff[i % 3], x: a.x + d * A.rnd(110, R), y: a.y - A.rnd(20, 190), vx: d * A.rnd(80, 460), vy: -A.rnd(60, 420), g: -120, drag: 1.6, life: A.rnd(.3, .9), delay: A.rnd(0, .3), r: A.rnd(0, 6), vr: A.rnd(-6, 6), s0: A.rnd(.12, .4), s1: .05, tint: [0xe0683c, 0xffc46b, 0x5a4a44][i % 3], a0: i % 3 ? 1 : .5 });
          const x0 = a.x + d * 96, x1 = a.x + d * R, S = Array.from({ length: 11 }, (_, i) => ({ x: lerp(x0, x1, (i + .5 * A.rnd(-1, 1) * .6) / 10), h: A.rnd(28, 62), p: A.rnd(0, 6) })); let tk = .55; A.add(new Container(), 'back', (_dt, t) => { if (t > tk && tk < 2.2) { tk += .55; for (const f of A.box(x0, x1, A.G - 60, A.G + 10)) if (f.grounded) A.hit(f, { dmg: 2, kind: 'fire', kx: 0, quiet: true, soft: true }); } return t < 2.3; });
          A.paint(2.3, 'front', (g, q, t) => { const o = smooth(t / .2) * (1 - smooth((q - .8) / .2)); for (const s of S) { const h = s.h * o * (.75 + .25 * Math.sin(t * 13 + s.p)), w = 13 + s.h * .16, l = 7 * Math.sin(t * 9 + s.p); g.poly([s.x - w, A.G + 3, s.x - w * .6, A.G - h * .5, s.x + l, A.G - h, s.x + w * .5, A.G - h * .46, s.x + w, A.G + 3]).fill({ color: 0xe0683c, alpha: .92 * o }).poly([s.x - w * .5, A.G + 3, s.x + l * .6, A.G - h * .55, s.x + w * .5, A.G + 3]).fill({ color: 0xffc46b, alpha: o }); } });
        }],
        ...[.66, .75, .84, .93].map(t => [t, (k: Cast) => { const A = k.A, a = k.a, H = A.box(a.x + k.dir * 20, a.x + k.dir * k.d.R, a.y - 240, a.y + 20); for (const f of H) { A.hit(f, { dmg: (14 + 7 * k.d.L) / 4, kind: 'fire', dir: k.dir, kx: 130, ky: 0, stop: .02 }); f.put('burn', 2.2); } }] as [number, (k: Cast) => void])],
    },
    {
      name: 'Offro io!', cd: 75, T: 4.2, cancel: 3.9, safe: [0, 4.3], grav: 1, text: 'Un giro per tutti: due brindisi e i bersagli barcollano per sei secondi. Poi arriva lo scontrino, il totale si divide alla romana e BECALE non c’era.',
      icon: g => { for (const [x, r] of [[-15, -.2], [15, .2]] as const) { const c = Math.cos(r), n = Math.sin(r), P = (u: number, v: number): [number, number] => [x + u * c - v * n, 6 + u * n + v * c]; F(g, [P(-14, -20), P(14, -20), P(10, 20), P(-10, 20)], CREAM); F(g, [P(-12, -8), P(12, -8), P(9, 17), P(-9, 17)], AMBER); } L(g, [[0, -36], [0, -24]], 4, GOLD); L(g, [[-13, -33], [-8, -23]], 4, GOLD); L(g, [[13, -33], [8, -23]], 4, GOLD); },
      start(k) { const A = k.A, a = k.a, F = A.near(a.x, 1150); if (F.length && Math.sign(F[0].x - a.x || 1) !== k.dir) { k.dir = Math.sign(F[0].x - a.x) || 1; a.look(k.dir); } k.d.L = 0; k.d.F = F; k.vx = 0; const cx = F.length ? F.reduce((s, f) => s + f.x, 0) / F.length : a.x + k.dir * 420; k.d.cx = cx; A.dark(.6, 3.6, 0x1c120a); A.look((a.x + cx) / 2, 1, 4); round(k); },
      clip(p, c) {
        ready(p, c, .3); treat(p, c.t); const t = c.t; p.tor += 2 * Math.sin(t * 2.6); if (t > 2.74 && t < FALL) { const h = (t - 2.74) * 11, s = Math.sin(h), z = win(t, 2.74, FALL, .08); p.legs = 'run'; foot(p, 'N', 22 * s, -20 * Math.max(0, Math.cos(h)), 24, z); foot(p, 'F', -22 * s, -20 * Math.max(0, -Math.cos(h)), 24, z); p.y -= 5 * z + 3 * Math.abs(s); p.head += 9 * Math.sin((t - 2.74) * 7); }
      },
      tick(k) { const t = k.t; k.vx = t > 2.8 && t < FALL ? -k.dir * 190 : 0; if (t > .3 && t < FALL) for (const f of k.d.F as Foe[]) if (f.alive) { const d = f.x - k.d.cx, to = k.d.cx + clamp(d, -190, 190); f.vx = clamp((to - f.x) * 5, -900, 900); } },
      at: [
        [.2, k => { const A = k.A, n = neck(k), c = piece('becale', 'cork', .8); A.sfx('pop', 1, 1.2); A.word('Offro io!', k.a.x, k.a.y - 290, { size: 78, color: PALE, T: 1 }); let vy = -900, x = n.x, y = n.y - 20; A.add(c, 'front', (dt, t) => { vy += 1700 * dt; x += k.dir * 130 * dt; y += vy * dt; c.position.set(x, y); c.rotation = t * 17; return t < 1.1; }); spill(k.kit, n.x, n.y - 10, 22, 480); bubbles(k.kit, n.x, n.y - 10, 14, 340); }],
        [.5, k => k.A.sfx('coffee', .7, 1.2)], [.9, k => { raise(k.kit); for (const f of k.d.F as Foe[]) f.put('drunk', 6); }], [1.11, k => toast(k, 0)], [1.49, k => toast(k, 1)], [1.8, k => { receipt(k); k.A.sfx('flip', .7, .8); }], [2.04, k => { for (const f of k.d.F as Foe[]) if (f.alive) f.tilt.kick(Math.sign(f.x - k.a.x) * 150); k.A.sfx('inhale', .4, 1.4); }],
        [2.74, k => { const a = k.a; a.look(-k.dir); k.A.sfx('chime', .3, 1.6); k.A.paint(1.1, 'front', (g, _q, t) => { for (let i = 0; i < 3; i++) { const u = (t - i * .26) / .8; if (u > 0 && u < 1) NOTE(g, a.x - k.dir * (34 + 26 * Math.sin(u * 6 + i)), a.y - 226 - 74 * u, Math.sin(u * Math.PI)); } }); }],
        [FALL, k => {
          const A = k.A, cx = k.d.cx as number, F = (k.d.F as Foe[]).filter(f => f.alive); A.sfx('boom', .9, 1); A.sfx('stamp', 1, .8); A.shake(.85); A.slow(.4, .25); A.flashScreen(PALE, .4, .2); F.forEach((f, i) => A.hit(f, { dmg: k.d.each, kind: 'paper', dir: Math.sign(f.x - cx) || 1, kx: 420, ky: -360, stun: 1.2, stop: .16, crit: !i })); for (const d of [-1, 1]) A.fx.dust(cx + d * 120, A.G, d, 10, 1.8);
          for (let i = 0; i < 26; i++) A.fx.emit({ tex: shapes().page, x: cx + A.rnd(-150, 150), y: A.G - A.rnd(10, 330), vx: A.rnd(-520, 520), vy: A.rnd(-560, 60), g: 420, drag: 1.8, life: A.rnd(.6, 1.3), r: A.rnd(0, 6), vr: A.rnd(-9, 9), s0: A.rnd(.3, .62), s1: .1, tint: i % 3 ? 0xefe4d0 : 0xfffaf0, hold: .5 });
          const c = new Container(), g = new Graphics(), t = txt('PAGATO', { font: UI, bold: true, size: 92, color: 0xc05a4c, anchor: [.5, .5] }); g.rect(-t.width / 2 - 22, -56, t.width + 44, 112).stroke({ color: 0xc05a4c, width: 8 }); c.addChild(g, t); c.position.set(cx, A.G - 250); c.rotation = -12 * DEG; A.add(c, 'front', (_d, u) => { c.scale.set(lerp(2.2, 1, ease.out5(clamp(u / .1)))); c.alpha = clamp(u / .04) * (1 - smooth((u - .7) / .3)); return u < 1; });
        }],
        [3.86, k => k.a.look(k.dir)],
      ],
    },
  ],
  plan(k) { const a = k.a, F = k.A.near(a.x, 900); if (!F.length) return -1; const d = Math.abs(F[0].x - a.x); if (k.ready(3)) return 3; if (k.ready(2) && d < 330 && (k.m.tasso >= 2 || !k.ready(0))) return 2; if (k.ready(0) && (d < 150 || k.m.tasso < 3 && d > 400)) return 0; if (k.ready(1) && d < 420) return 1; if (k.ready(0) && d < 180) return 0; return -1; },
};
