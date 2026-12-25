import { Container, Graphics } from 'pixi.js';
import type { Cast, Kit, KitDef } from '../../combat/kit';
import type { Foe } from '../../combat/foe';
import type { Solid } from '../actor';
import { P2, band } from '../../fx/strokes';
import { VH, game } from '../../engine/app';
import { TAU, clamp, ease, lerp, rng, smooth } from '../../engine/math';
import { shapes } from '../../fx/fx';
import { GOTH, UI, txt } from '../../ui/ui';
import { foot } from '../clips';
import { jit } from '../moves';
import { bit, fling } from './basic';
import { BACK, IN, OUT, SNAP, anim, ready, win } from './anim';
import { piece } from './art';
import { A as Arc, CREAM, DIM, F, L } from './icons';

/**
 * MADSTE, la voce. Verbo: SOVRASTA. Chi incalza alza il volume: ogni abilità ravvicinata pesa di più.
 * Il suono si vede sempre: onde spezzate, parole che crescono, lettere di pietra. Il corpo trema e rincula a ogni urlo.
 */
const RED = 0xc05a4c, ROSE = 0xf0b8a4, CRE = 0xf3eadc, M0: [number, number] = [1125, 244], M1: [number, number] = [1190, 221];
const base = (p: any, c: any, w = 1) => { ready(p, c, w); p.head += 1.2 * jit(c, 23, 1); p.x += .5 * jit(c, 31, 2); };
/** da dove esce la voce e in che direzione (radianti) */
const mouth = (k: Cast) => { const a = k.pt('hF', M0), b = k.pt('hF', M1); return { x: b.x, y: b.y, a: Math.atan2(b.y - a.y, b.x - a.x) }; };
/** onda sonora: arco spigoloso di raggio r e apertura s attorno a una direzione */
function wave(g: Graphics, x: number, y: number, ang: number, r: number, s: number, w: number, col: number, al: number, seed = 0) { const p: P2[] = [], n = 14; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, j = (i % 2 ? 1 : -1) * w * .35 * Math.sin(seed + i); p.push({ x: x + Math.cos(ang + u * s) * (r + j), y: y + Math.sin(ang + u * s) * (r + j) }); } band(g, p, t => w * Math.sin(Math.pow(t, .8) * Math.PI) + .5, col, al); }

const prova = anim([
  [.045, { x: 5, tor: 5, head: 4, aN0: 74, aN1: 118, aN2: 128 }, OUT],
  [.085, { aN0: 60, aN1: 100 }], [.12, { aN0: 74, aN1: 118, x: 6 }, OUT],
  [.215, { x: -14, y: -6, tor: -15, hip: -6, head: -17, yaw: -20, aN0: -58, aN1: -92, aN2: -100, aF0: 14, aF1: 158, aF2: 172, sy: 1.05, sx: .96, fFx: 30, fNx: -40 }, OUT],
  [.262, { x: 16, y: 7, tor: 13, hip: 7, head: 10, yaw: 14, aN0: -104, aN1: -142, aN2: -150, aF0: 56, aF1: 158, aF2: 160, sy: .96, sx: 1.06, fFx: 56, fNx: -46, fNr: 24 }, SNAP],
  [.52, { x: 4, tor: 9 }],
  [.68, { x: null, y: null, tor: null, hip: null, head: null, yaw: null, aN0: null, aN1: null, aN2: null, aF0: null, aF1: null, aF2: null, sx: 1, sy: 1, fFx: null, fNx: null, fNr: null }],
]);
const pesanti = anim([
  [.2, { x: -12, y: 16, tor: 14, hip: 8, head: 16, yaw: -18, aN0: -40, aN1: -20, aN2: -10, aF0: 8, aF1: 120, aF2: 120, sy: .95, sx: 1.04, fFx: 34, fNx: -36 }, OUT],
  [.27, { x: 4, y: -10, tor: -17, hip: -8, head: -24, yaw: 6, aN0: -120, aN1: -150, aN2: -160, aF0: 74, aF1: 188, aF2: 206, sy: 1.08, sx: .95, fFx: 30, fNx: -30, fNr: 20 }, SNAP],
  [.5, { tor: -14, head: -20 }],
  [.6, { y: 14, tor: 10, head: 8, sy: .95, sx: 1.04, aF0: 40, aF1: 160, aF2: 160, aN0: -60, aN1: -70 }, IN],
  [.78, { x: null, y: null, tor: null, hip: null, head: null, yaw: null, aN0: null, aN1: null, aN2: null, aF0: null, aF1: null, aF2: null, sx: 1, sy: 1, fFx: null, fNx: null, fNr: null }],
]);
const zitti = anim([
  [.12, { y: 8, tor: 8, hip: 4, head: 8, yaw: -18, aN0: 20, aN1: 70, aN2: 80, aF0: 14, aF1: 100, aF2: 70 }, OUT],
  [.24, { y: -13, tor: -9, hip: -3, head: -13, yaw: 26, aN0: 104, aN1: 132, aN2: 150, aF0: 4, aF1: 40, aF2: 20, sy: 1.06, sx: .96, fNr: 24, fFr: 14, fNx: -14, fFx: 14 }, BACK],
  [.46, { aN0: 106, aN1: 136, aN2: 158 }],
  [.52, { y: 4, tor: 5, head: 5, aN0: 86, aN1: 92, aN2: 60, sy: .98, sx: 1.02, fNr: 0, fFr: 0 }, SNAP],
  [.66, { aN0: 84, aN1: 90 }],
  [.82, { y: null, tor: null, hip: null, head: null, yaw: null, aN0: null, aN1: null, aN2: null, aF0: null, aF1: null, aF2: null, sx: 1, sy: 1, fNx: null, fFx: null }],
]);
const eureka = anim([
  [.3, { x: -10, tor: -8, head: -10, yaw: -10, aN0: -30, aN1: -40, aF0: 20, aF1: 170, aF2: 180, fFx: 40, fNx: -44 }, OUT],
  [1.12, { x: -26, y: -8, tor: -24, hip: -14, head: -26, yaw: -26, aN0: -70, aN1: -110, aN2: -130, aF0: 0, aF1: 150, aF2: 186, sy: 1.12, sx: .97, fFx: 52, fFr: -26, fNx: -46 }],
  [1.2, { x: 22, y: 8, tor: 14, hip: 8, head: 8, yaw: 12, aN0: -96, aN1: -130, aN2: -140, aF0: 54, aF1: 158, aF2: 160, sy: .95, sx: 1.07, fFx: 66, fFr: 0, fNx: -56, fNr: 26 }, SNAP],
  [1.5, { x: 0, tor: 4, head: 0 }], [1.57, { x: 26, tor: 18, head: 12, yaw: 16, sx: 1.09 }, SNAP],
  [1.9, { x: -22, y: -4, tor: -16, head: -20, yaw: -20, sy: 1.08, sx: .96, aF0: 10, aF1: 152, aF2: 178 }, OUT],
  [2.0, { x: 38, y: 16, tor: 26, hip: 13, head: 17, yaw: 20, aN0: -130, aN1: -168, aN2: -176, aF0: 66, aF1: 150, aF2: 156, sy: .92, sx: 1.12, fFx: 84, fNx: -66, fNr: 34 }, SNAP],
  [2.75, { x: 30, tor: 24, head: 15 }],
  [3.1, { x: 6, y: 22, tor: 34, hip: 10, head: 24, yaw: -8, aN0: 40, aN1: 20, aN2: 0, aF0: 10, aF1: 50, aF2: 40, sy: .97, sx: 1.02, fFx: 38, fNx: -34, fNr: 0 }, OUT],
  [3.75, { y: 20, tor: 31 }],
  [4.05, { x: null, y: null, tor: null, hip: null, head: null, yaw: null, aN0: null, aN1: null, aN2: null, aF0: null, aF1: null, aF2: null, sx: 1, sy: 1, fFx: null, fNx: null }],
]);

/** urlo: onda che avanza portando con sé la parola */
function shout(k: Cast, i: number) {
  const A = k.A, m = mouth(k), d = k.dir, ang = d > 0 ? clamp(m.a, -.18, .1) : Math.PI - clamp(Math.PI - ((m.a + TAU) % TAU), -.1, .18), big = i === 2, t = txt(big ? 'PROVA!' : 'prova', { font: UI, bold: true, size: big ? 74 : 54, color: big ? CRE : ROSE, anchor: [.5, .5], shadow: .7 });
  A.sfx('shout', big ? 1 : .7, 1.05 + i * .06); A.shake(big ? .3 : .16); A.add(t, 'front', (_d, u) => { const q = u / .4; t.position.set(m.x + Math.cos(ang) * (60 + 330 * ease.out3(q)), m.y + Math.sin(ang) * (60 + 330 * q) - 8); t.scale.set(lerp(.35, 1.05, ease.out3(q)), lerp(.35, 1.35, ease.out3(q))); t.skew.x = -.2 * d; t.alpha = 1 - smooth((q - .6) / .4); return q < 1; });
  A.paint(.34, 'front', (g, q) => { for (let j = 0; j < 3; j++) { const u = clamp(q * 1.25 - j * .12); if (u <= 0 || u >= 1) continue; wave(g, m.x - Math.cos(ang) * 30, m.y - Math.sin(ang) * 30, ang, 40 + 400 * ease.out3(u), .3 + .12 * u, (big ? 15 : 10) * (1 - u), j ? RED : CRE, .85 * (1 - u), j * 2 + i); } });
  A.strike(k.front(450, 330, 20, 60), { dmg: 7, kind: 'voice', kx: big ? 380 : 150, ky: big ? -160 : 0, stun: .3, stop: big ? .06 : .03 }); for (const s of A.shots) if (!s.mine && (s.x - k.a.x) * d > -30 && Math.abs(s.x - k.a.x) < 470 && Math.abs(s.y - k.a.y + 110) < 190) { A.reflect(s, 1.3, 1.6); A.fx.sparks(s.x, s.y, 5, CRE, .6); }
}
const WORDS = ['URGENTE', 'ASAP', 'RIUNIONE', 'SCADENZA'];
/** le lettere escono dal megafono, diventano pietra e cadono una dopo l'altra; per quattro secondi ci si può salire sopra */
function stoneWord(k: Cast, cx: number) {
  const A = k.A, w = WORDS[(k.kit.m.word = (k.kit.m.word + 1) % WORDS.length)], m = mouth(k), step = 62, W = w.length * step, x0 = clamp(cx - W / 2, A.bounds[0] + 10, A.bounds[1] - W - 10), hit = new Set<Foe>(), S: Solid = { x0, x1: x0 + W, y0: A.G - 100, y1: A.G - 76, oneWay: true }; let on = false;
  [...w].forEach((ch, i) => { const s = piece('madste', 'l-' + ch), x = x0 + step * (i + .5), a = A.rnd(-.4, .4); let down = false; A.add(s, 'back', (dt, t) => {
    const f = i * .018, u = clamp((t - f) / .19), fall = t - f - .2 - i * .022, H = 400; if (fall < 0) { s.position.set(lerp(m.x, x, ease.out3(u)), lerp(m.y, A.G - H, ease.out3(u)) - 60 * Math.sin(u * Math.PI)); s.scale.set(lerp(.1, 1, ease.outBack(u)) / 1.7); s.rotation = a * (1 - u) * 5; s.alpha = clamp(u * 4); return; }
    const y = Math.min(0, -H + .5 * 9000 * fall * fall); s.position.set(x, A.G + y + 3); s.rotation = a * .14; if (y >= 0 && !down) { down = true; if (!on) { on = true; A.lvl.solids.push(S); } A.sfx('thud', .75, .62 + (i % 3) * .07); A.shake(.2); A.fx.dust(x, A.G, 0, 3, 1.1); for (const o of A.box(x - step * .7, x + step * .7, A.G - 260, A.G + 20)) if (!hit.has(o)) { hit.add(o); A.hit(o, { dmg: 24, kind: 'thud', dir: o.x > cx ? 1 : -1, kx: 90, stun: .8, stop: .08 }); } }
    const sq = down ? Math.exp(-(fall - .3) * 14) * Math.cos((fall - .3) * 40) * .1 : 0; s.scale.set((1 + sq) / 1.7, (1 - sq) / 1.7); const out = t - 4.6 - i * .05; if (out > 0) { if (on) { on = false; A.lvl.solids.splice(A.lvl.solids.indexOf(S), 1); } s.y += 900 * out * out; s.rotation = a * out * 5; s.alpha = 1 - clamp(out / .4); if (dt > 0 && out < .05) A.fx.dust(x, A.G - 40, 0, 2, .8); return out < .4; } return;
  }); });
}
/** vetro dello schermo che si crepa e cade a pezzi */
function shatter(k: Cast) {
  const A = k.A, W = game.W, R = rng(23), cx = W * .5 + k.dir * W * .14, cy = VH * .5, N = 15, rings = [0, .12, .3, .62, 1.3].map(r => r * Math.max(W, VH)), ang = Array.from({ length: N + 1 }, (_, i) => (i + (i % N ? (R() - .5) * .7 : 0)) / N * TAU), P = rings.map((r, j) => ang.map((a, i) => ({ x: cx + Math.cos(a) * r * (j ? .85 + R() * .3 : 0), y: cy + Math.sin(a) * r * (j ? .85 + R() * .3 : 0), i }))); for (const p of P) p[N] = { ...p[0] };
  const T: { p: number[]; x: number; y: number; d: number; v: number; r: number }[] = []; for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) { const q = [P[j][i], P[j + 1][i], P[j + 1][i + 1], P[j][i + 1]], x = q.reduce((s, o) => s + o.x, 0) / 4, y = q.reduce((s, o) => s + o.y, 0) / 4; T.push({ p: q.flatMap(o => [o.x - x, o.y - y]), x, y, d: j * .05 + R() * .3, v: (R() - .5) * 260, r: (R() - .5) * 2.4 }); }
  A.sfx('glass', 1, .8); A.paint(1.7, 'over', (g, _q, t) => { const open = smooth(t / .12); for (const s of T) { const u = t - .55 - s.d; if (u < 0) { const q = s.p.map((v, i) => v * lerp(1, .985, open) + (i % 2 ? s.y : s.x)); g.poly(q).fill({ color: 0xf3eadc, alpha: .05 }).stroke({ color: 0xf3eadc, width: 2.6, alpha: .75 * open }); } else if (u < .8) { const c = Math.cos(s.r * u * 2), e = Math.sin(s.r * u * 2), X = s.x + s.v * u, Y = s.y + 1900 * u * u, q: number[] = []; for (let i = 0; i < s.p.length; i += 2) q.push(X + s.p[i] * c - s.p[i + 1] * e, Y + (s.p[i] * e + s.p[i + 1] * c)); g.poly(q).fill({ color: 0xe8e0d6, alpha: .13 * (1 - u) }).stroke({ color: 0xf3eadc, width: 2.4, alpha: .7 * (1 - u) }); } } }, true);
}
const GAIN = [1, 1.2, 1.4];

// ================================================================== colpo semplice: ehi, oh, e il megafono in testa
const ehi = anim([[.05, { x: -8, tor: -10, hip: -4, head: -12, yaw: -14, aN0: -40, aN1: -60, aF0: 18, aF1: 158, aF2: 170, sy: 1.03 }, OUT], [.09, { x: 14, y: 5, tor: 12, hip: 6, head: 9, yaw: 12, aN0: -96, aN1: -132, aN2: -140, aF0: 54, aF1: 158, aF2: 160, sy: .97, sx: 1.05, fFx: 50, fNr: 18 }, SNAP], [.17, { x: 9 }], [.31, { x: null, y: null, tor: null, hip: null, head: null, yaw: null, aN0: null, aN1: null, aN2: null, aF0: null, aF1: null, aF2: null, sx: 1, sy: 1, fFx: null, fNr: null }]]);
const mazza = anim([[.1, { x: -12, y: -6, tor: -15, hip: -7, head: -10, yaw: -26, aF0: 148, aF1: 186, aF2: 204, aN0: 40, aN1: 90, sy: 1.06, fFx: 34, fNx: -38 }, OUT], [.16, { x: 26, y: 12, tor: 27, hip: 13, head: 8, yaw: 20, aF0: 72, aF1: 60, aF2: 48, aN0: -50, aN1: -40, sy: .94, sx: 1.05, fFx: 62, fNr: 30 }, SNAP], [.28, { y: 14, aF0: 58 }], [.52, { x: null, y: null, tor: null, hip: null, head: null, yaw: null, aN0: null, aN1: null, aF0: null, aF1: null, aF2: null, sx: 1, sy: 1, fFx: null, fNx: null, fNr: null }]]);
/** RICHIAMO: un fumetto a punte che parte dalla bocca e vola dritto, con le onde della voce che gli corrono dietro */
function call(k: Cast, say: string, dmg: number) {
  const A = k.A, d = k.dir, m = mouth(k), c = new Container(), t = txt(say, { font: UI, bold: true, size: 41, color: 0x7a2f2c, anchor: [.5, .5] }), far = 470, v = 1080, life = far / v; t.scale.x = d; t.position.set(1, -2); c.addChild(piece('madste', 'shout', .8), t); A.sfx('shout', .45, say === 'ehi!' ? 1.35 : 1.15);
  const pop = (x: number, y: number) => A.paint(.2, 'front', (g, q) => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .3, r = 30 + 58 * ease.out3(q), l = 24 * (1 - q); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r * .8).lineTo(x + Math.cos(a) * (r + l), y + Math.sin(a) * (r + l) * .8); } g.stroke({ color: CRE, width: 5 * (1 - q) + .5, alpha: 1 - q, cap: 'round' }); });
  const shot = fling(k, { c, from: { x: m.x + d * 40, y: m.y + 4 }, far, v, r: 32, dmg, kind: 'voice', kx: 130, hit: pop, up(q) { const z = lerp(.42, 1, ease.outBack(clamp(q.t / .13))) * (1 + .05 * Math.sin(q.t * 46)); c.scale.set(d * z, z); c.alpha = 1 - smooth((q.t - life * .8) / (life * .2)); } });
  if (!shot) return; const g = new Graphics(); A.add(g, 'back', (_d, u) => { g.clear(); if (shot.dead) return false; const D = Math.hypot(shot.x - m.x, shot.y - m.y), a = Math.atan2(shot.y - m.y, shot.x - m.x), o = 1 - smooth((u - life * .75) / (life * .25)); for (let j = 0; j < 3; j++) { const r = D - 44 - j * 25; if (r > 16) wave(g, m.x, m.y, a, r, Math.min(.5, 46 / r), 9 - j * 2, j % 2 ? CRE : RED, (.95 - .22 * j) * o, j + Math.floor(u * 14)); } return true; });
}
/** l'innesco del microfono: dopo la megafonata un fischio va avanti da solo e passa attraverso chi trova */
function howl(k: Cast, dmg: number, skip: Foe[]) {
  const A = k.A, d = k.dir, c = new Container(), g = new Graphics(), far = 330, v = 860, life = far / v; c.addChild(g); A.sfx('squeak', .3, .6);
  fling(k, { c, from: { x: k.a.x + d * 122, y: k.a.y - 104 }, far, v, r: 46, dmg, kind: 'voice', kx: 210, stop: .02, pierce: true, skip, up(q) { const u = q.t / life, r = 54 + 44 * u, o = 1 - smooth((u - .6) / .4); g.clear(); for (let j = 0; j < 4; j++) wave(g, -r - j * 21, 0, 0, r, .86 - j * .1, 13 - j * 2.4, j % 2 ? CRE : RED, (1 - .18 * j) * o, j + Math.floor(q.t * 18)); } });
}

export const MADSTE: KitDef = {
  id: 'madste', verb: 'sovrasta', accent: RED, line: 'si è sentito anche in cantina', rule: 'Crescendo', ruleText: 'Un’abilità entro quattro secondi dalla precedente alza il volume: +20%, poi +40%.',
  init(k) { k.m.vol = 0; k.m.vt = 0; k.m.show = 0; k.m.word = -1; k.m.hush = 0; },
  step(k, dt) { k.m.vt -= dt; if (k.m.vt <= 0 && k.m.vol > 0) k.m.vol = 0; k.m.show += (k.m.vol - k.m.show) * Math.min(1, dt * 10); if (k.m.hush > 0) k.m.hush -= dt; },
  cast(k) { if (k.m.vt > 0) k.m.vol = Math.min(2, k.m.vol + 1); k.m.vt = 4.6; },
  power(k, _f, b) { let p = GAIN[k.m.vol]; if (k.m.hush > 0 && b.kind !== 'paper') { p *= 1.8; k.wasCrit = true; endHush(k); } return p; },
  aura(g, k, t) { const v = k.m.show as number, a = k.a; if (v < .1) return; for (let i = 0; i < 3; i++) { const q = (t * 1.4 + i / 3) % 1, r = 60 + 90 * q; for (const s of [-1, 1]) wave(g, a.x, a.y - 118, s > 0 ? 0 : Math.PI, r, .5, 3 + 2 * v, v > 1.4 ? RED : 0x9c6a5e, .5 * clamp(v) * (1 - q), i); } },
  meter(g, k, t) { const v = k.m.show as number, n = 16; for (let i = 0; i < n; i++) { const on = (i + 1) / n <= .34 + v * .33, wob = on ? 4 * Math.abs(Math.sin(t * (7 + i * .7) + i)) : 0, h = 8 + i * 1.4 + wob; g.rect(i * 9.6, 40 - h, 6.4, h).fill({ color: on ? i > 12 ? RED : i > 8 ? 0xd98a4c : CREAM : 0x3f3942 }); } const a = -2.4 + 4.8 * (.22 + v * .39); g.circle(186, 24, 17).fill(0x2b2730).circle(186, 24, 17).stroke({ color: DIM, width: 3 }).moveTo(186 + Math.sin(a) * 5, 24 - Math.cos(a) * 5).lineTo(186 + Math.sin(a) * 15, 24 - Math.cos(a) * 15).stroke({ color: v > 1.4 ? RED : CREAM, width: 5, cap: 'round' }); if (k.m.vt > 0) Arc(g, 186, 24, 21, -90, -90 + 360 * clamp(k.m.vt / 4.6), 3, RED); },
  basic: {
    name: 'Ehi! Oh!', far: 470, text: 'Due richiami che volano dritti a destinazione. Poi una megafonata, con il fischio che va avanti da solo.',
    icon: g => { const P: [number, number][] = []; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, r = i % 2 ? .78 : 1; P.push([6 + Math.cos(a) * 32 * r, -2 + Math.sin(a) * 27 * r]); } F(g, [[-20, 6], [-41, 14], [-18, 15]]); F(g, P); F(g, [[2, -19], [11, -19], [9, 3], [4, 3]], RED); F(g, [[3, 7], [10, 7], [10, 14], [3, 14]], RED); },
    moves: [
      bit({ name: 'Ehi!', T: .31, next: .22, hit: .09, dmg: 0, reach: 140, step: 60, swing: ['inhale', .12, 2], clip(p, c) { base(p, c); ehi(p, c.t); p.e0 = win(c.t, .07, .24); }, fx: k => call(k, 'ehi!', 4) }),
      bit({ name: 'Oh!', T: .31, next: .22, hit: .09, dmg: 0, reach: 140, step: 60, swing: ['inhale', .12, 2.2], clip(p, c) { base(p, c); ehi(p, c.t); p.yaw -= 16 * win(c.t, .05, .26); p.e0 = win(c.t, .07, .24); }, fx: k => call(k, 'oh!', 4) }),
      bit({ name: 'Megafonata', T: .52, next: .45, hit: .155, dmg: 7, reach: 178, step: 60, kind: 'thud', kx: 280, ky: -120, stun: .4, stop: .07, swing: ['whoosh', .65, .85], clip(p, c) { base(p, c); mazza(p, c.t); p.armFz = 1; }, start: k => k.A.smear(() => k.pt('hF', M1), .12, { tint: RED, w: 27, wait: .1 }), fx: k => { k.A.shake(.14); howl(k, 6, k.front(178, 235, 36, 24)); } }),
    ],
  },
  skills: [
    {
      name: 'Prova, prova', cd: 5, T: .68, cancel: .52, aim: 460, grav: .25, text: 'Tre urli nel megafono: spingono via chi sta davanti e rispediscono indietro i proiettili.',
      icon: g => { F(g, [[-34, -7], [-18, -9], [4, -26], [4, 26], [-18, 9], [-34, 7]], RED); L(g, [[4, -26], [4, 26]], 5); for (const [r, w] of [[14, 5], [25, 4.4], [36, 3.6]]) Arc(g, 2, 0, r, -42, 42, w, CREAM); },
      start(k) { k.vx = 0; },
      clip(p, c) { base(p, c); prova(p, c.t); const t = c.t, s = win(t, .25, .56, .05); if (s > 0) { const b = Math.exp(-(((t - .262) % .1)) * 26) * s; p.x += 9 * b; p.head += 5 * b + 2.4 * s * Math.sin(t * 90); p.aF0 += 7 * b; p.sx += .03 * b; p.aN1 += 18 * Math.sin(t * 60) * s; p.aN2 += 26 * Math.sin(t * 60 - .8) * s; } p.e0 = s; },
      tick(k) { k.vx = k.t > .26 && k.t < .52 ? -k.dir * 60 : 0; if (!k.a.grounded && k.t < .52) k.vy = 0; else k.vy = null; },
      at: [[.045, k => k.A.sfx('tock', .8, 1.2)], [.12, k => k.A.sfx('tock', .9, 1.1)], [.262, k => shout(k, 0)], [.362, k => shout(k, 1)], [.462, k => shout(k, 2)]],
    },
    {
      name: 'Parole pesanti', cd: 9, T: .78, cancel: .6, aim: 620, grav: .25, text: 'Urla una parola che diventa pietra e cade addosso ai bersagli. Le lettere restano lì quattro secondi: ci si sale sopra.',
      icon: g => { F(g, [[-30, 26], [-24, -28], [-6, -28], [2, 26], [-11, 26], [-13, 12], [-18, 12], [-19, 26]], CREAM); F(g, [[-17, 2], [-14, -14], [-12, 2]], 0x17151a); F(g, [[8, 26], [8, -14], [28, -14], [28, -4], [19, -4], [19, 2], [27, 2], [27, 11], [19, 11], [19, 16], [29, 16], [29, 26]], RED); L(g, [[-36, 33], [36, 33]], 4, DIM); },
      start(k) { k.vx = 0; const f = k.A.near(k.a.x, 640, k.dir)[0]; k.d.x = f ? f.x : k.a.x + k.dir * 330; },
      clip(p, c) { base(p, c); pesanti(p, c.t); const s = win(c.t, .25, .52, .05); p.head += 3 * s * Math.sin(c.t * 84); p.x += 2 * s * Math.sin(c.t * 100); p.aN1 += 16 * s * Math.sin(c.t * 46); p.e0 = s; p.e1 = s; },
      at: [[.1, k => k.A.sfx('inhale', .7, 1.2)], [.265, k => { k.A.sfx('shout', 1, .8); k.A.shake(.3); stoneWord(k, k.d.x); const m = mouth(k); k.A.paint(.3, 'front', (g, q) => { for (let j = 0; j < 2; j++) wave(g, m.x, m.y, m.a, 30 + (150 + j * 60) * ease.out3(q), .42, 9 * (1 - q), j ? RED : CRE, .8 * (1 - q), j); }); }]],
    },
    {
      name: 'Silenzio in sala!', cd: 14, T: .82, cancel: .62, grav: .3, text: 'Ammutolisce tutti per due secondi e mezzo e fa cadere i proiettili. Il primo rumore dopo il silenzio colpisce quasi il doppio.',
      icon: g => { F(g, [[-28, -6], [-16, -7], [0, -20], [0, 20], [-16, 7], [-28, 6]], DIM); L(g, [[12, -12], [32, 12]], 7, RED); L(g, [[32, -12], [12, 12]], 7, RED); },
      start(k) { k.vx = 0; },
      clip(p, c) { base(p, c); const j = 1 - win(c.t, .2, .8, .1); p.head *= j; zitti(p, c.t); },
      at: [[.24, k => {
        const A = k.A, a = k.a; A.sfx('hush', 1); k.A.duck(.12, 2.5); k.kit.m.hush = 3; k.kit.m.veil = A.t; for (const f of A.near(a.x, 720)) f.put('mute', 2.5); A.word('Silenzio!', a.x, a.y - 280, { size: 66, color: 0xc9c2c4, rot: 0 });
        A.paint(.6, 'back', (g, q) => { const r = 60 + 900 * ease.out3(q); g.ellipse(a.x, a.y - 100, r, r * .72).stroke({ color: 0xc9c2c4, width: 26 * (1 - q), alpha: .5 * (1 - q) }); });
        const v = new Graphics(); A.add(v, 'over', (_d, t) => { const on = k.kit.m.hush > 0 ? 1 : 0; k.d.v = lerp(k.d.v ?? 0, on, .12); v.clear().rect(0, 0, game.W, VH).fill({ color: 0x5c6068, alpha: .3 * k.d.v }); return t < .5 || k.d.v > .02; }, true); k.d.v = 0;
        for (const s of A.shots) if (!s.mine) { (s.d as any).g = 2600; s.vx *= .05; s.vy = 0; s.dmg = 0; (s.d as any).bounce = 1; }
      }], [.52, k => k.A.sfx('tock', .3, .6)]],
    },
    {
      name: 'Eureka!', cd: 80, T: 4.05, cancel: 3.7, safe: [0, 4.1], grav: 0, text: 'Trattiene il fiato finché tutto gli viene addosso, poi tre sillabe: l’ultima incrina lo schermo.',
      icon: g => { for (const [r, w, c] of [[37, 5, RED], [27, 5, 0xd98a4c], [17, 5, CREAM]] as const) for (const s of [0, 180]) Arc(g, 0, 0, r, s - 52, s + 52, w, c); F(g, [[-5, -30], [6, -30], [3, 8], [-2, 8]], CREAM); F(g, [[-4, 16], [5, 16], [4, 26], [-3, 26]], CREAM); },
      start(k) { const A = k.A, a = k.a; k.vx = 0; const F = A.near(a.x, 1000), n = F.filter(f => (f.x - a.x) * k.dir > 0).length; if (F.length && n * 2 < F.length) { k.dir = -k.dir; a.look(k.dir); } k.d.F = F; A.dark(.5, 3.2, 0x1a1012); A.look(a.x + k.dir * 170, 1.16, 1.1); A.sfx('inhale', 1, .6); },
      clip(p, c) { base(p, c); const t = c.t; eureka(p, t); const load = smooth((t - .1) / 1) * (t < 1.13 ? 1 : 0), yell = t > 1.18 && t < 2.75 ? win(t, 1.18, 1.42, .05) + win(t, 1.55, 1.82, .05) + win(t, 1.98, 2.75, .06) : 0; p.x += 5 * load * jit(c, 60, 1); p.head += 6 * load * jit(c, 70, 2) + 4 * yell * Math.sin(t * 96); p.x += 3.4 * yell * Math.sin(t * 110); p.aN1 += 14 * yell * Math.sin(t * 50); p.aN2 += 24 * yell * Math.sin(t * 50 - .8); if (t > 3.05 && t < 3.8) { p.tor += 3 * Math.sin(t * 15); p.y += 2 * Math.sin(t * 15); } p.e0 = yell; if (t > 1.2 && t < 2.8) foot(p, 'N', p.fNx, 0, p.fNr); },
      tick(k) {
        const A = k.A, a = k.a, t = k.t, d = k.dir; k.vy = a.grounded ? 0 : 900; k.vx = t > 1.2 && t < 1.42 ? -d * 240 : t > 1.56 && t < 1.8 ? -d * 330 : t > 2 && t < 2.6 ? -d * 420 * (1 - (t - 2) / .6) : 0;
        if (t < 1.15) { const q = smooth(t / 1.1); for (const f of k.d.F as Foe[]) if (f.alive) { const tx = a.x + d * (190 + 75 * (k.d.F as Foe[]).indexOf(f)), v = clamp((tx - f.x) * 3.4, -620, 620) * q; if (!f.held) { f.vx = v; f.tilt.v += -Math.sign(v) * q * 26; } } k.d.g = (k.d.g ?? 0) - 1; if (k.d.g <= 0) { k.d.g = 2; const m = mouth(k), h = A.rnd(-1, 1), r = A.rnd(300, 760), x = m.x + d * r * Math.cos(h), y = m.y + r * Math.sin(h) * .8, D = Math.hypot(m.x - x, m.y - y); A.fx.emit({ tex: shapes().streak, x, y, vx: (m.x - x) / .34, vy: (m.y - y) / .34, life: .33, r: Math.atan2(m.y - y, m.x - x), s0: A.rnd(.3, .8) * D / 600, s1: .1, tint: A.rnd(0, 1) > .5 ? CRE : ROSE, a0: .5 * q, a1: .8 }); } for (const s of A.shots) if (!s.mine) { const m = mouth(k); s.vx += (m.x - s.x) * .4; s.vy += (m.y - s.y) * .4; } }
      },
      at: [
        [.42, k => k.A.word('eu…', k.a.x + k.dir * 90, k.a.y - 290, { size: 40, color: ROSE, T: .55 })], [.78, k => k.A.word('eu… re…', k.a.x + k.dir * 90, k.a.y - 310, { size: 54, color: ROSE, T: .5 })],
        ...([[1.2, 'EU', 20, 1], [1.57, 'RE', 30, 1.35], [2.0, 'KA!', 50, 2]] as const).map(([t, s, dmg, z], i): [number, (k: Cast) => void] => [t, k => {
          const A = k.A, m = mouth(k), d = k.dir, last = i === 2, c = new Container(), w = txt(s, { font: GOTH, size: 200 * z, color: last ? CRE : ROSE, anchor: [.5, .5], shadow: .8 }); c.addChild(w); A.sfx('shout', 1, .82 - i * .1); if (last) A.sfx('boom', 1, .8); A.shake(.4 + .25 * i); A.look(k.a.x + d * (200 + 60 * i), 1.1 - .06 * i, last ? 1.4 : .5);
          A.add(c, 'back', (_t, u) => { const q = u / (last ? 1.05 : .5); c.position.set(m.x + d * (190 + 250 * i * .5 + 260 * ease.out3(q)), m.y - 70 * z - 20 * q); c.scale.set(lerp(.2, 1, ease.outBack(clamp(u / .13), 2))); c.rotation = Math.sin(u * 70) * .03 * (1 - q); c.alpha = 1 - smooth((q - .6) / .4); return q < 1; });
          A.paint(last ? .75 : .45, 'front', (g, q) => { for (let j = 0; j < 4 + i; j++) { const u = clamp(q * 1.35 - j * .09); if (u <= 0 || u >= 1) continue; wave(g, m.x - d * 40, m.y, d > 0 ? 0 : Math.PI, 50 + (700 + 260 * i) * ease.out3(u), .46 + .16 * i, (20 + 8 * i) * (1 - u), j % 2 ? RED : CRE, .85 * (1 - u), j * 1.7 + i); } });
          k.d.main ??= A.near(k.a.x, 1050, d)[0] ?? null; for (const f of A.live) if (Math.abs(f.x - k.a.x) < 1050) { const near = (f.x - k.a.x) * d > -90; if (!near) continue; A.hit(f, { dmg: f === k.d.main ? dmg : dmg * .65, kind: 'voice', dir: d, kx: last ? 1300 : 60, ky: last ? -520 : 0, stun: last ? 1.6 : .6, stop: last ? .2 : .06, crit: last }); } for (const s2 of [...A.shots]) if (!s2.mine) A.popShot(s2);
          if (last) { A.flashScreen(CRE, .5); A.slow(.4, .5); shatter(k); A.rush(game.W / 2 - d * 300, VH * .56, .6, CRE, 34); }
        }]),
        [3.25, k => { k.A.word('…scusate', k.a.x + k.dir * 60, k.a.y - 236, { ui: true, size: 34, color: 0xb8aca2, rot: 0, T: .9 }); k.A.sfx('hic', .4, .7); k.A.fx.dust(k.a.x + k.dir * 60, k.a.y - 130, k.dir, 3, .5); }],
      ],
    },
  ],
  plan(k) { const a = k.a, F = k.A.near(a.x, 640), n = F.length; if (!n) return -1; if (k.ready(3)) return 3; if (k.ready(2) && k.ready(1)) return 2; if (k.ready(1)) return 1; if (k.ready(0) && k.A.near(a.x, 430, a.facing).length) return 0; return -1; },
};
/** il primo rumore rompe il silenzio */
function endHush(k: Kit) { k.m.hush = 0; k.A.duck(1, .1); k.A.sfx('drum', 1, .8); }
