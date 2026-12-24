import { Container, Graphics } from 'pixi.js';
import type { Cast, Kit, KitDef } from '../../combat/kit';
import type { Foe } from '../../combat/foe';
import { P2, band } from '../../fx/strokes';
import { VH, game } from '../../engine/app';
import { clamp, ease, lerp, smooth } from '../../engine/math';
import { COL, UI, txt } from '../../ui/ui';
import { arm, foot } from '../clips';
import { palm } from '../moves';
import { bit } from './basic';
import { OUT, SNAP, anim, ready, win } from './anim';
import { group, piece } from './art';
import { snap } from './doubles';
import { A as Arc, CREAM, DIM, F, L, page, tip } from './icons';

/**
 * SARLUC, precisione. Verbo: MISURA. Ogni colpo ha un punto esatto in cui vale più del doppio, e un errore si annulla.
 * Movimenti brevi, senza sprechi: la mano arriva, si ferma di colpo e tiene la posa. Il disegno attorno fa il resto.
 */
const OR = 0xf39a3c, ORL = 0xffd7a0, REACH = 460, S0 = 372, S1 = 492;
const base = (p: any, c: any, w = 1) => { ready(p, c, w); palm(p); p.e0 = 1; };
/** maniglie quadrate di una selezione */
const handle = (g: Graphics, x: number, y: number, s = 5, a = 1) => g.rect(x - s, y - s, s * 2, s * 2).fill({ color: 0xf3eadc, alpha: a }).rect(x - s, y - s, s * 2, s * 2).stroke({ color: OR, width: 2.4, alpha: a });
const frame = (g: Graphics, x0: number, y0: number, x1: number, y1: number, a = 1, w = 2.6) => { g.rect(x0, y0, x1 - x0, y1 - y0).stroke({ color: OR, width: w, alpha: a }); for (const x of [x0, (x0 + x1) / 2, x1]) for (const y of [y0, (y0 + y1) / 2, y1]) if (x !== (x0 + x1) / 2 || y !== (y0 + y1) / 2) handle(g, x, y, 4.5, a); };
const dashed = (g: Graphics, a: P2, b: P2, off: number, col = OR, w = 2.6, al = 1, d = 12) => { const n = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / (n || 1), uy = (b.y - a.y) / (n || 1); for (let s = -(off % (d * 2)); s < n; s += d * 2) { const u = Math.max(0, s), v = Math.min(n, s + d); if (v > u) g.moveTo(a.x + ux * u, a.y + uy * u).lineTo(a.x + ux * v, a.y + uy * v); } g.stroke({ color: col, width: w, alpha: al }); };

const thrust = anim([
  [.095, { yaw: -34, x: -14, y: 9, tor: -7, hip: -6, head: 5, aF0: -34, aF1: 58, aF2: 96, sx: .98, fFx: 30, fNx: -44 }, OUT],
  [.14, { yaw: 6, x: 44, y: 13, tor: 15, hip: 9, head: -7, aF0: 100, aF1: 108, aF2: 100, sx: 1.07, sy: .97, fFx: 82, fFr: 0, fNx: -56, fNr: 34 }, SNAP],
  [.32, { x: 48, tor: 16, aF1: 109, yaw: 10 }],
  [.52, { yaw: null, x: null, y: null, tor: null, hip: null, head: null, aF0: null, aF1: null, aF2: null, sx: 1, sy: 1, fFx: null, fFr: null, fNx: null, fNr: null }],
]);
const undo = anim([
  [.05, { yaw: -40, tor: 12, y: 12, aF0: 66, aF1: 74, aF2: 40, head: 12 }, OUT],
  [.1, { tor: 15, y: 16, aF0: 58, aF1: 62, aF2: 26 }],
  [.16, { yaw: -60, tor: -20, hip: -10, x: -10, y: -8, head: -16, aF0: 128, aF1: 150, aF2: 164, fFx: 34, fFy: -30, fFr: -20, fNx: -16, fNy: -46, fNr: 40, rot: -10 }, OUT],
  [.44, { yaw: -300, tor: -16, rot: -14 }, t => t],
  [.52, { yaw: -360, rot: 0, tor: 8, y: 20, x: 0, hip: 0, head: 4, aF0: 60, aF1: 100, aF2: 110, fFx: 40, fFy: 0, fFr: 0, fNx: -34, fNy: 0, fNr: 10 }, OUT],
  [.7, { tor: null, y: null, head: null, aF0: null, aF1: null, aF2: null, fFx: null, fNx: null, fNr: null }],
]);
const marquee = anim([
  [.09, { yaw: -30, tor: 8, y: 8, aF0: 8, aF1: 52, aF2: 80, head: 9 }, OUT],
  [.3, { yaw: 22, tor: -9, y: -3, x: 10, aF0: 132, aF1: 142, aF2: 150, head: -13, sy: 1.03, sx: .98 }, t => ease.io3(t)],
  [.38, { aF0: 136, aF1: 146 }],
  [.43, { yaw: 6, tor: 7, y: 6, x: 4, aF0: 70, aF1: 96, aF2: 44, head: 4, sy: .97, sx: 1.03 }, SNAP],
  [.66, { yaw: null, tor: null, y: null, x: null, aF0: null, aF1: null, aF2: null, head: null, sy: 1, sx: 1 }],
]);
/** le sette versioni: pose sempre diverse attorno al bersaglio [spostamento x, y, verso, posa] */
const VERS: [number, number, number, any, string][] = [
  [-165, 0, 1, { yaw: 6, x: 20, y: 14, tor: 15, hip: 9, head: -7, aF0: 100, aF1: 108, aF2: 100, fFx: 84, fNx: -58, fNr: 34 }, 'Finale'],
  [150, -150, -1, { yaw: 14, rot: 12, tor: 16, y: -6, aF0: 60, aF1: 74, aF2: 80, fFx: 30, fFy: -70, fFr: 10, fNx: -40, fNy: -54, fNr: 64, head: -10 }, 'Finale_v2'],
  [-60, -270, 1, { yaw: 8, rot: 30, tor: 22, aF0: 30, aF1: 40, aF2: 44, fFx: 24, fFy: -56, fFr: 0, fNx: -30, fNy: -70, fNr: 80, head: 6 }, 'Finale_DEF'],
  [185, 0, -1, { yaw: 20, y: 46, tor: 28, hip: 14, aF0: 72, aF1: 86, aF2: 90, fFx: 92, fFr: 0, fNx: -44, fNr: 40, head: -8 }, 'Finale_DEF_v2'],
  [40, -330, -1, { yaw: -200, rot: -8, tor: -6, aF0: 70, aF1: 40, aF2: 36, fFx: 16, fFy: -40, fFr: 20, fNx: -20, fNy: -76, fNr: 70, head: -14 }, 'Finale_DEF_ok'],
  [-190, -130, 1, { yaw: 10, rot: -14, tor: 10, aF0: 104, aF1: 100, aF2: 98, fFx: 40, fFy: -44, fFr: -14, fNx: -46, fNy: -34, fNr: 58, head: -4 }, 'Finale_DEF_ok_2'],
  [-250, 0, 1, { yaw: -18, tor: -4, head: -6, aF0: 60, aF1: 122, aF2: 130 }, 'Finale_DEF_v7'],
];

/** storia degli ultimi tre secondi: posizioni, pazienza e nome delle azioni */
interface H { x: number; y: number; f: number; hp: number; t: number }
function track(k: Kit, dt: number) {
  const m = k.m, a = k.a; m.ht -= dt; if (m.ht <= 0 && k.cast?.i !== 1) { m.ht = .05; m.hist.push({ x: a.x, y: a.y, f: a.facing, hp: k.hp, t: k.A.t } as H); while (m.hist.length > 61) m.hist.shift(); }
  const s = a.state === 'dash' ? 'Scatto' : a.state === 'djump' ? 'Doppio salto' : a.state === 'air' && a.vy < 0 ? 'Salto' : a.state === 'run' ? 'Corsa' : ''; if (s && s !== m.last) m.acts.push([k.A.t, s]); m.last = s; while (m.acts.length > 8) m.acts.shift();
}

// ================================================================== colpo semplice: due tratti e una sottolineatura
const NIB: [number, number] = [566, 288];
const strokeDn = anim([[.055, { yaw: -32, x: -8, tor: -10, head: 4, aF0: 146, aF1: 172, aF2: 184 }, OUT], [.105, { yaw: 12, x: 20, y: 5, tor: 15, hip: 7, head: -4, aF0: 66, aF1: 58, aF2: 50, sx: 1.04, fFx: 54, fNr: 22 }, SNAP], [.17, { aF0: 50, aF1: 40, aF2: 34 }], [.31, { yaw: null, x: null, y: null, tor: null, hip: null, head: null, aF0: null, aF1: null, aF2: null, sx: 1, fFx: null, fNr: null }]]);
const strokeUp = anim([[.05, { yaw: 24, x: 4, y: 9, tor: 18, aF0: 26, aF1: 20, aF2: 16 }, OUT], [.105, { yaw: -22, x: 24, y: -3, tor: -4, hip: 4, head: -6, aF0: 122, aF1: 142, aF2: 156, sy: 1.03, fFx: 48, fNr: 26 }, SNAP], [.18, { aF0: 134, aF1: 156, aF2: 170 }], [.32, { yaw: null, x: null, y: null, tor: null, hip: null, head: null, aF0: null, aF1: null, aF2: null, sy: 1, fFx: null, fNr: null }]]);
const underline = anim([[.09, { yaw: -34, x: -14, y: 9, tor: -7, hip: -6, head: 5, aF0: -34, aF1: 58, aF2: 96, sx: .98, fFx: 30, fNx: -44 }, OUT], [.14, { yaw: 6, x: 42, y: 12, tor: 15, hip: 9, head: -7, aF0: 100, aF1: 107, aF2: 100, sx: 1.07, sy: .97, fFx: 80, fNx: -54, fNr: 34 }, SNAP], [.27, { x: 44 }], [.5, { yaw: null, x: null, y: null, tor: null, hip: null, head: null, aF0: null, aF1: null, aF2: null, sx: 1, sy: 1, fFx: null, fNx: null, fNr: null }]]);
/** tratto di penna che resta un attimo sul foglio */
const nib = (k: Cast, T: number, wait: number, w = 15) => k.A.smear(() => k.pt('hF', NIB), T, { tint: OR, core: 0xf3eadc, w, wait, life: .17 });

export const SARLUC: KitDef = {
  id: 'sarluc', verb: 'misura', accent: OR, line: 'questa volta è quella buona', rule: 'Al pixel', ruleText: 'Alla distanza esatta segnata a terra ogni colpo vale più del doppio.',
  init(k) { k.m.hist = []; k.m.acts = []; k.m.ht = 0; k.m.hurtT = -9; k.m.lock = 0; },
  step(k, dt) { track(k, dt); const a = k.a, on = k.A.live.some(f => { const d = (f.x - a.x) * a.facing; return d > S0 && d < S1 && Math.abs(f.y - a.y) < 60; }); k.m.lock = clamp(k.m.lock + (on ? dt : -dt) * 9); },
  cast(k, i) { k.m.acts.push([k.A.t, SARLUC.skills[i].name]); },
  guard(k) { k.m.hurtT = k.A.t; k.m.acts.push([k.A.t, 'Colpo subito']); return undefined; },
  landed(k, f, n, b) {
    if (!f.has('link') || b.raw) return; const A = k.A, L = A.live.filter(o => o !== f && o.has('link'));
    if (L.length) for (const o of L) A.hit(o, { dmg: n * .7, dir: b.dir, kx: 40, kind: 'cut', raw: true, stop: .02 }); else { let t = 0; A.add(new Container(), 'front', dt => { t += dt; if (t > .16) { if (f.alive) A.hit(f, { dmg: n * .5, kx: 20, kind: 'cut', raw: true, stop: .02 }); return false; } return; }); }
  },
  // il punto esatto, segnato a terra: si accende quando dentro c'è qualcuno
  aura(g, k, t) {
    const a = k.a, l = k.m.lock as number, r = clamp(1 - k.cds[0] * 3); if (k.cast?.i === 3) return; const x0 = a.x + a.facing * S0, x1 = a.x + a.facing * S1, y = k.A.floor((x0 + x1) / 2, a.y - 40, a.y + 60) + 3, al = r * lerp(.42, 1, l), h = 9 + 5 * l + 2 * l * Math.sin(t * 12);
    if (al < .02) return; for (const [x, s] of [[x0, 1], [x1, -1]]) g.moveTo(x + s * a.facing * 14, y - h).lineTo(x, y - h).lineTo(x, y + h).lineTo(x + s * a.facing * 14, y + h).stroke({ color: l > .5 ? ORL : OR, width: 3 + l, alpha: al });
    const m = (x0 + x1) / 2; g.moveTo(m - 9, y).lineTo(m + 9, y).moveTo(m, y - 9).lineTo(m, y + 9).stroke({ color: OR, width: 2.6, alpha: al });
  },
  meter(g, k) { const l = k.m.lock as number; g.moveTo(0, 22).lineTo(208, 22).stroke({ color: 0x4a434d, width: 3 }); for (let i = 0; i <= 16; i++) { const on = i >= 12 && i <= 15; g.rect(i * 13 - 1.2, on ? 8 : i % 4 ? 16 : 11, 2.6, on ? 28 : i % 4 ? 12 : 22).fill({ color: on ? OR : 0x91888a, alpha: on ? .5 + .5 * l : .7 }); } const f = k.A.near(k.a.x, 560, k.a.facing)[0]; if (f) { const x = clamp(Math.abs(f.x - k.a.x) / 560) * 208 * .97; g.poly([x, 20, x - 8, 4, x + 8, 4]).fill(l > .5 ? ORL : 0xe6dacd); } },
  basic: [
    bit({ name: 'Tratto', T: .31, next: .21, hit: .1, dmg: 3, reach: 176, kind: 'cut', swing: ['zip', .3, 1.7], clip(p, c) { base(p, c); strokeDn(p, c.t); }, start: k => nib(k, .12, .05), fx: k => k.A.slash(k.a.x + k.dir * 52, k.a.y - 112, 98, k.dir > 0 ? -1.5 : Math.PI + 1.5, k.dir > 0 ? .8 : Math.PI - .8, { tint: OR, w: 15, T: .2 }) }),
    bit({ name: 'Contro tratto', T: .32, next: .21, hit: .1, dmg: 3, reach: 176, kind: 'cut', swing: ['zip', .3, 1.9], clip(p, c) { base(p, c); strokeUp(p, c.t); }, start: k => nib(k, .12, .045), fx: k => k.A.slash(k.a.x + k.dir * 52, k.a.y - 112, 98, k.dir > 0 ? .9 : Math.PI - .9, k.dir > 0 ? -1.5 : Math.PI + 1.5, { tint: OR, w: 15, T: .2 }) }),
    bit({ name: 'Sottolineatura', T: .5, next: .42, hit: .135, dmg: 5, reach: 244, kind: 'cut', kx: 260, stop: .055, swing: ['zip', .45, 1.3], clip(p, c) { base(p, c); underline(p, c.t); }, start: k => nib(k, .1, .09, 12), fx(k) { const A = k.A, a = k.a, d = k.dir, y = a.y - 96; A.paint(.24, 'front', (g, q) => { const x0 = a.x + d * lerp(20, 200, ease.in3(q)), x1 = a.x + d * (252 + 26 * ease.out3(q)), w = 13 * (1 - q), P = [{ x: x0, y }, { x: (x0 + x1) / 2, y }, { x: x1, y }]; band(g, P, t => w * Math.sin(Math.pow(t, 1.5) * Math.PI) + .4, OR, .9); band(g, P, t => w * .4 * Math.sin(Math.pow(t, 1.5) * Math.PI), 0xf3eadc, 1); g.moveTo(a.x + d * 40, y + 46).lineTo(x1, y + 46).stroke({ color: OR, width: 3 * (1 - q), alpha: .8 }); }); } }),
  ],
  skills: [
    {
      name: 'Pixel perfect', cd: 4, T: .52, cancel: .33, aim: 520, grav: .15, text: 'Un tratto lungo e sottile. Chi si trova nel riquadro segnato a terra prende un colpo «Al pixel».',
      icon: g => { L(g, [[-36, 16], [8, 0]], 5); F(g, [[2, -7], [30, -10], [10, 10]], CREAM); L(g, [[14, -26], [14, -34], [36, -34], [36, -12], [30, -12]], 4, 0xf39a3c); L(g, [[14, -26], [14, -34], [36, -34]], 4, 0xf39a3c); },
      start(k) { k.vx = 0; k.A.sfx('zip', .5, 1.4); const A = k.A, a = k.a, y = a.y - 98, d = k.dir; k.d.y = y; A.paint(.46, 'front', (g, _q, t) => {   // squadra, guida e quota
        const x = a.x + d * 40, L = lerp(0, REACH - 40, ease.out4(clamp(t / .1))), al = 1 - smooth((t - .3) / .16); g.moveTo(x, y).lineTo(x + d * L, y).stroke({ color: OR, width: 2, alpha: .8 * al }); for (let i = 0; i < L; i += 23) g.rect(x + d * i - .8, y - (i % 92 ? 6 : 12), 1.8, i % 92 ? 6 : 12).fill({ color: ORL, alpha: .8 * al }); g.moveTo(x + d * L, y - 150).lineTo(x + d * L, y + 118).stroke({ color: OR, width: 1.6, alpha: .5 * al }); });
        const q = txt('460', { font: UI, bold: true, size: 26, color: ORL, anchor: [.5, 1], shadow: .8 }); A.add(q, 'front', (_dt, t) => { q.text = String(Math.round(REACH * ease.out4(clamp(t / .13)))); q.position.set(a.x + d * 230, y - 14); q.alpha = 1 - smooth((t - .3) / .16); return t < .46; });
      },
      clip(p, c, k) { base(p, c); thrust(p, c.t); p.e0 = 1 - win(k.t, .0, .5, .03); },
      tick(k) { k.vx = k.t > .09 && k.t < .15 ? k.dir * 520 : 0; if (!k.a.grounded) k.vy = 0; },
      at: [[.105, k => {
        const A = k.A, a = k.a, d = k.dir, y = k.d.y; A.sfx('cut', .8, 1.25); A.shake(.12);
        A.paint(.26, 'front', (g, q) => { const x0 = a.x + d * lerp(30, REACH * .92, ease.in3(q)), x1 = a.x + d * (REACH + 40 * ease.out3(q)), w = 15 * (1 - q); band(g, [{ x: x0, y }, { x: lerp(x0, x1, .5), y }, { x: x1, y }], t => w * Math.sin(Math.pow(t, 1.5) * Math.PI) + .4, OR, .9); band(g, [{ x: x0, y }, { x: lerp(x0, x1, .55), y }, { x: x1, y }], t => w * .42 * Math.sin(Math.pow(t, 1.5) * Math.PI), 0xf3eadc, 1); });
        A.paint(.34, 'front', (g, q) => { const m = a.x + d * (S0 + S1) / 2, r = lerp(96, 62, ease.outBack(clamp(q * 2.4))), al = 1 - smooth((q - .5) / .5); for (const sx of [-1, 1]) for (const sy of [-1, 1]) g.moveTo(m + sx * r, y + sy * (r - 24)).lineTo(m + sx * r, y + sy * r).lineTo(m + sx * (r - 24), y + sy * r).stroke({ color: OR, width: 5, alpha: al }); });
        let best = 0; A.strike(A.box(a.x, a.x + d * REACH, a.y - 210, a.y + 10), f => { const u = (f.x - a.x) * d, hit = u > S0 && u < S1; best = Math.max(best, hit ? 1 : 0); return { dmg: hit ? 38 : 16, kind: 'cut', dir: d, kx: hit ? 260 : 60, stun: hit ? .6 : .2, stop: hit ? .13 : .04, crit: hit, at: { x: f.cx - d * 18, y } }; });
        if (best) { A.word('Al pixel!', a.x + d * 432, y - 170, { size: 52, color: ORL, rot: 0 }); A.sfx('chime', .8, 1.5); }
      }]],
    },
    {
      name: 'Ctrl+Z', cd: 8, T: .7, cancel: .54, safe: [0, .6], grav: 0, text: 'Torna dov’era tre secondi fa, con la Pazienza di allora, e taglia chi incontra. Subito dopo un colpo si ricarica molto prima.',
      icon: g => { Arc(g, 2, 4, 24, -200, 60, 7); tip(g, -21, 12, 115, 15); L(g, [[-6, 0], [8, 0], [-6, 14], [8, 14]], 4, 0xf39a3c); },
      start(k) {
        const m = k.kit.m, h = (m.hist as H[]).slice(), A = k.A, a = k.a; k.vx = k.vy = 0; k.d.path = h.length > 2 ? h.reverse() : [{ x: a.x, y: a.y, f: a.facing, hp: k.kit.hp, t: 0 }, { x: a.x, y: a.y, f: a.facing, hp: k.kit.hp, t: 0 }]; k.d.seen = new Set<Foe>(); k.d.late = A.t - m.hurtT < .4; k.d.f0 = a.facing;
        const c = piece('sarluc', 'ctrl', .8), z = piece('sarluc', 'zeta', .8), keys = group(c, z), x = a.x, y = a.y - 292; keys.position.set(x, y); c.x = -44; z.x = 42; A.add(keys, 'front', (_d, t) => { c.y = 14 * smooth((t - .02) / .04) * (1 - smooth((t - .2) / .1)); z.y = 14 * smooth((t - .07) / .04) * (1 - smooth((t - .2) / .1)); keys.scale.set(ease.outBack(clamp(t / .09), 1.5)); keys.alpha = 1 - smooth((t - .5) / .2); return t < .7; });
        const P = k.d.path as H[]; A.paint(.75, 'back', (g, q) => { const n = Math.max(2, Math.round(P.length * clamp(q * 3))); let on = false; for (let i = 0; i < n; i++) { const p = P[Math.min(i, P.length - 1)]; on ? g.lineTo(p.x, p.y - 100) : g.moveTo(p.x, p.y - 100); on = true; } g.stroke({ color: OR, width: 3, alpha: .8 * (1 - q) }); for (let i = 0; i < n; i += 12) { const p = P[Math.min(i, P.length - 1)]; handle(g, p.x, p.y - 100, 6, 1 - q); } });
        // cronologia: le ultime azioni si barrano una dopo l'altra
        const acts = (m.acts as [number, string][]).filter(q => A.t - q[0] < 3.2 && q[1] !== 'Ctrl+Z').slice(-4).reverse(), box = new Container(), bg = new Graphics(), rows = acts.map((q, i) => { const s = txt(q[1], { font: UI, size: 28, color: COL.cream, shadow: .7 }); s.position.set(16, 12 + i * 38); return s; }); if (rows.length) { const w = Math.max(...rows.map(r => r.width)) + 36, H = rows.length * 38 + 20, strike = new Graphics(); bg.poly([0, 0, w, -4, w - 3, H, 4, H - 3]).fill({ color: 0x17151a, alpha: .88 }).poly([0, 0, w, -4, w, -1, 0, 4]).fill(OR); box.addChild(bg, ...rows, strike); box.position.set(x + 84, y - 60); A.add(box, 'front', (_d, t) => { strike.clear(); rows.forEach((r, i) => { const u = clamp((t - .12 - i * .08) / .07); if (u > 0) strike.moveTo(12, r.y + 18).lineTo(12 + (r.width + 8) * u, r.y + 16).stroke({ color: OR, width: 4 }); r.alpha = 1 - .5 * u; }); box.alpha = clamp(t / .06) * (1 - smooth((t - .85) / .25)); return t < 1.1; }, true); }
      },
      clip(p, c) { base(p, c); undo(p, c.t); p.e0 = 0; },
      tick(k) {
        const P = k.d.path as H[], t = k.t, a = k.a, A = k.A; k.vx = k.vy = 0; if (t < .12) return; const q = clamp((t - .12) / .36), u = (q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(u)), w = u - i, x = lerp(P[i].x, P[i + 1].x, w), y = lerp(P[i].y, P[i + 1].y, w); if (!k.d.on) { k.d.on = true; A.sfx('rewind', 1); }
        if (q < 1) { a.x = x; a.y = y; a.grounded = y >= A.floor(x, y - 2, y + 2) - 1; k.d.g = (k.d.g ?? 0) - 1; if (k.d.g <= 0) { k.d.g = 5; A.fx.ghost(a, OR, .55, .26, .75); } for (const f of A.circle(x, y - 100, 70)) if (!k.d.seen.has(f)) { k.d.seen.add(f); A.hit(f, { dmg: 12, kind: 'cut', dir: -k.dir, kx: 120, stun: .4, stop: .02 }); } }
        else if (!k.d.done) { k.d.done = true; const h = P[P.length - 1]; a.look(k.kit.ax || h.f); if (h.hp > k.kit.hp + 1) k.kit.heal(h.hp - k.kit.hp); if (k.d.late) { k.kit.cds[1] *= .4; A.word('Appena in tempo', a.x, a.y - 250, { size: 50, color: ORL }); } A.fx.dust(a.x, a.y, 0, 5, .8); a.kick(-2.2); k.kit.m.hist = []; }
      },
    },
    {
      name: 'Componente', cd: 12, T: .66, cancel: .5, aim: 640, grav: .2, text: 'Seleziona fino a tre bersagli, li allinea e li collega: per cinque secondi il 70% di ogni colpo arriva anche agli altri.',
      icon: g => { const d = (x: number, y: number, s: number, c: number) => F(g, [[x, y - s], [x + s, y], [x, y + s], [x - s, y]], c); d(0, -17, 13, 0xf39a3c); d(-17, 0, 13, CREAM); d(17, 0, 13, CREAM); d(0, 17, 13, CREAM); },
      start(k) {
        k.vx = 0; const A = k.A, a = k.a, d = k.dir, F = A.near(a.x, 680, d).slice(0, 3); k.d.F = F; const far = F.length ? Math.max(...F.map(f => Math.abs(f.x - a.x))) + 90 : 420, top = Math.max(236, ...F.map(f => A.G - f.y + f.h + 30)), X0 = a.x + d * 70, y0 = a.y + 10; k.d.far = far; k.d.top = top;
        const cur = piece('sarluc', 'cursor', 1); A.add(cur, 'front', (_t, t) => { const q = ease.io3(clamp((t - .09) / .22)); cur.position.set(X0 + d * (far - 70) * q, y0 - (top + 10) * q); if (t > .31) cur.position.y += 18 * smooth((t - .31) / .1); cur.alpha = 1 - smooth((t - .5) / .15); return t < .66; });
        A.paint(.39, 'front', (g, _q, t) => { const q = ease.io3(clamp((t - .09) / .22)), x = X0 + d * (far - 70) * q, y = y0 - (top + 10) * q, al = 1 - smooth((t - .33) / .06); if (q <= 0) return; const [l, r] = d > 0 ? [X0, x] : [x, X0]; g.rect(l, y, r - l, y0 - y).fill({ color: OR, alpha: .1 * al }); const o = t * 90; dashed(g, { x: l, y }, { x: r, y }, o, OR, 3, al); dashed(g, { x: r, y }, { x: r, y: y0 }, o, OR, 3, al); dashed(g, { x: r, y: y0 }, { x: l, y: y0 }, o, OR, 3, al); dashed(g, { x: l, y: y0 }, { x: l, y }, o, OR, 3, al); }); A.sfx('zip', .4, .9);
      },
      clip(p, c) { base(p, c); marquee(p, c.t); p.e0 = 1 - win(c.t, .05, .6, .06); },
      at: [[.4, k => {
        const A = k.A, F = (k.d.F as Foe[]).filter(f => f.alive), n = F.length; if (!n) { A.word('Nessun elemento selezionato', k.a.x + k.dir * 240, k.a.y - 270, { ui: true, size: 34, color: ORL, rot: 0 }); k.kit.cds[2] = Math.min(k.kit.cds[2], 2); A.sfx('no', .6); return; }
        const xs = F.map(f => f.x).sort((a, b) => a - b), mid = xs.reduce((a, b) => a + b, 0) / n, gap = n > 1 ? clamp((xs[n - 1] - xs[0]) / (n - 1), 150, 190) : 0; F.sort((a, b) => a.x - b.x); const H = Math.max(...F.map(f => f.h)); A.sfx('clink', 1, 1.3); A.freeze(.07);
        F.forEach((f, i) => { const x0 = f.x, y0 = f.y, x1 = clamp(mid + (i - (n - 1) / 2) * gap, A.bounds[0] + 60, A.bounds[1] - 60); f.put('grab', .8); f.put('link', 5.2); f.held = true; f.tilt.set(0); f.vx = f.vy = 0; A.hit(f, { dmg: 8, kind: 'cut', kx: 0, quiet: true, raw: true }); A.add(new Container(), 'front', (_dt, t) => { const q = ease.outBack(clamp(t / .22), 1.2); f.x = lerp(x0, x1, q); f.y = lerp(y0, A.G, ease.out3(clamp(t / .22))); f.tilt.x *= .8; if (t > .78 || !f.alive) { f.held = false; f.grounded = f.y >= A.G - 1; return false; } return; }); });
        // guide, riquadri e legami
        A.paint(.8, 'back', (g, q) => { const al = 1 - smooth((q - .55) / .45); g.moveTo(F[0].x - 160, A.G - 1).lineTo(F[n - 1].x + 160, A.G - 1).moveTo(F[0].x - 160, A.G - H - 4).lineTo(F[n - 1].x + 160, A.G - H - 4).stroke({ color: 0xc05a4c, width: 2.4, alpha: al }); });
        const g = new Graphics(); A.add(g, 'front', (_dt, t) => { g.clear(); const L = F.filter(f => f.alive && f.has('link')); if (!L.length && t > .2) return false; for (const f of L) { const b = 1 - smooth((t - .7) / .2), y = f.cy - 6; if (b > 0) frame(g, f.x - f.w - 12, f.y - f.h - 8, f.x + f.w + 12, f.y + 4, b); const s = 11 * (1 + .12 * Math.sin(t * 7)) * Math.min(1, f.left('link') * 3); g.poly([f.cx, y - s, f.cx + s, y, f.cx, y + s, f.cx - s, y]).fill(OR).poly([f.cx, y - s * .4, f.cx + s * .4, y, f.cx, y + s * .4, f.cx - s * .4, y]).fill(0xf3eadc); } for (let i = 1; i < L.length; i++) dashed(g, { x: L[i - 1].cx + 16, y: L[i - 1].cy - 6 }, { x: L[i].cx - 16, y: L[i].cy - 6 }, t * 46, OR, 3, .9); return; });
        const s = txt(n > 1 ? `Componente · ${n} istanze` : 'Componente · 1 istanza', { font: UI, bold: true, size: 28, color: ORL, shadow: .8, anchor: [.5, 1] }); A.add(s, 'front', (_d, t) => { s.position.set(mid, A.G - H - 34); s.alpha = clamp(t / .1) * (1 - smooth((t - 1.1) / .3)); return t < 1.4; });
      }]],
    },
    {
      name: 'Finale_DEF_v7', cd: 75, T: 3.4, cancel: 3.2, safe: [0, 3.4], grav: 0, text: 'Il tempo si ferma, si salvano sette versioni della stessa mossa e si esportano tutte insieme.',
      icon: g => { page(g, -8, 6, 40, 50, -10, DIM); page(g, 0, 2, 40, 50, -3, 0xb8aca2); page(g, 8, -2, 40, 50, 5); L(g, [[20, 26], [34, 26]], 7, 0xf39a3c); L(g, [[27, 19], [27, 33]], 7, 0xf39a3c); },
      start(k) {
        const A = k.A, a = k.a, F = A.near(a.x, 900), m = F.find(f => (f.x - a.x) * k.dir > -40) ?? F[0]; k.d.main = m; k.d.cx = clamp(m ? m.x : a.x + k.dir * 260, A.bounds[0] + 330, A.bounds[1] - 330); k.d.x0 = a.x; k.d.y0 = a.y; k.d.side = k.dir; k.d.shots = []; A.haltFoes(3.05); A.dark(.8, 2.75, 0x1a1512); A.look(k.d.cx, 1.1, 3.1); A.sfx('hush', .7); if (m) { m.y = Math.max(m.y, A.G - 40); m.vx = m.vy = 0; }
        const cx = k.d.cx as number, x0 = cx - 400, x1 = cx + 400, y0 = A.G - 600, y1 = A.G + 26, tab = txt('Finale', { font: UI, bold: true, size: 34, color: ORL, anchor: [0, 1], shadow: .8 }), c = new Container(), g = new Graphics(); c.addChild(g, tab); tab.position.set(x0 + 4, y0 - 10); k.d.tab = tab;
        A.add(c, 'back', (_d, t) => { const q = ease.out4(clamp(t / .3)), al = 1 - smooth((t - 2.75) / .25); g.clear(); for (let x = x0; x <= x1 + 1; x += 40) g.moveTo(x, y1).lineTo(x, lerp(y1, y0, q)); for (let y = y0; y <= y1 + 1; y += 40) g.moveTo(x0, y).lineTo(lerp(x0, x1, q), y); g.stroke({ color: OR, width: 1.2, alpha: .22 * al }); frame(g, lerp(cx, x0, q), lerp(A.G - 280, y0, q), lerp(cx, x1, q), lerp(A.G - 280, y1, q), al, 3); tab.alpha = al * q; return t < 3; });
      },
      clip(p, c, k) {
        base(p, c); const i = k.d.i as number | undefined, t = c.t; if (i === undefined) { thrust(p, Math.min(t * .6, .09)); return; }
        if (i < 7) { p.e0 = i === 6 ? 1 : 0; const z = VERS[i][3]; for (const n in z) (p as any)[n] = z[n]; p.air = VERS[i][1] < 0 ? 1 : 0; if (i < 6) { const u = clamp((t - k.d.ti) / .08); p.sx *= lerp(1.12, 1, u); p.sy *= lerp(.92, 1, u); } }
        if (t > 1.7) { const q = win(t, 2.42, 3.3, .1); arm(p, 'F', 88, 96, 60, q); p.tor += 8 * q; p.yaw = lerp(-18, 20, q); p.x += 14 * q; foot(p, 'F', 60, 0, 0, q); if (t > 1.72 && t < 2.42) { p.aF1 += 6 * Math.sin(t * 9); p.head += 4; } }
      },
      tick(k) { k.vx = k.vy = 0; },
      at: [
        ...VERS.map(([dx, dy, dir], i): [number, (k: Cast) => void] => [.2 + 1.5 * (1 - Math.pow(1 - i / 7, 1.35)), k => {
          const A = k.A, a = k.a, s = k.d.side as number, x = clamp(k.d.cx + dx * s, A.bounds[0] + 40, A.bounds[1] - 40), y = A.G + dy, from = { x: a.x, y: a.y - 105 }; if (i > 0) freezeVersion(k, i - 1); a.x = x; a.y = y; a.grounded = dy === 0; a.face(dir * s); k.d.i = i; k.d.ti = k.t; (k.d.tab as any).text = VERS[i][4]; A.sfx('key', .8, 1 + i * .06); A.sfx('whoosh', .35, 1.5); A.paint(.3, 'back', (g, q) => dashed(g, from, { x, y: y - 105 }, q * 40, OR, 3, 1 - q, 9));
        }]),
        [1.72, k => {   // esportazione: arriva al 99% e ci pensa su
          const A = k.A, c = new Container(), g = new Graphics(), s = txt('Esporta', { font: UI, bold: true, size: 40, color: COL.cream, anchor: [0, .5], shadow: .6 }), n = txt('0%', { font: UI, bold: true, size: 40, color: ORL, anchor: [1, .5], shadow: .6 }), W = 640; c.addChild(g, s, n); c.position.set(k.d.cx - W / 2, A.G + 104); s.position.set(0, -30); n.position.set(W, -30);
          A.add(c, 'front', (_d, t) => { const q = t < .34 ? .99 * ease.io3(t / .34) : t < .64 ? .99 : 1; g.clear().poly([-8, -8, W + 10, -10, W + 7, 28, -10, 30]).fill({ color: 0x17151a, alpha: .9 }).rect(0, 0, W * q, 18).fill(OR).rect(0, 0, W * q, 5).fill({ color: ORL, alpha: .8 }); n.text = Math.round(q * 100) + '%'; c.alpha = clamp(t / .08) * (1 - smooth((t - .74) / .14)); return t < .9; }); A.sfx('zip', .6, .7);
        }],
        [2.4, k => { const A = k.A; A.sfx('readyBig', .8, 1.2); A.rush(game.W / 2, VH * .55, .5, ORL, 30); for (const [i, s] of (k.d.shots as [number, Container][]).entries()) { const [n, c] = s, x0 = c.x, y0 = c.y, tx = k.d.cx as number, ty = A.G - 104, ex = tx + (tx - x0) * 1.5, ey = lerp(y0, A.G - (y0 < A.G - 60 ? 0 : 60), .8), w = i * .045; A.add(new Container(), 'front', (_d, t) => { const q = clamp((t - w) / .13); if (q > 0) { c.position.set(lerp(x0, ex, ease.in2(q)), lerp(y0, ey, ease.in2(q))); c.alpha = .95 * (1 - smooth((q - .5) / .5)); } return q < 1; }); A.add(new Graphics(), 'front', () => false); k.d['w' + i] = [w + 2.4 + .06, { x: x0, y: y0 - 105 }, { x: tx, y: ty }, { x: ex, y: ey - 105 }, n]; } const a = k.a, m = k.d.main as Foe | undefined; k.d.w6 = [0, { x: a.x, y: a.y - 118 }, null, { x: (m?.x ?? a.x) + (Math.sign((m?.x ?? a.x + 1) - a.x) || 1) * 420, y: A.G - 128 }]; }],
        ...Array.from({ length: 7 }, (_, i): [number, (k: Cast) => void] => [2.46 + i * .05, k => {
          const A = k.A, w = k.d['w' + i], m = k.d.main as Foe | undefined; if (!w) return; const [, p0, , p1] = w as [number, P2, P2, P2]; A.paint(.34, 'front', (g, q) => { const a = { x: lerp(p0.x, p1.x, ease.in3(q)), y: lerp(p0.y, p1.y, ease.in3(q)) }, W = 14 * (1 - q); band(g, [a, { x: (a.x + p1.x) / 2, y: (a.y + p1.y) / 2 }, p1], t => W * Math.sin(t * Math.PI) + .5, OR, .95); band(g, [a, { x: (a.x + p1.x) / 2, y: (a.y + p1.y) / 2 }, p1], t => W * .4 * Math.sin(t * Math.PI), 0xf3eadc, 1); });
          for (const f of A.live) { if (f !== m && Math.abs(f.x - k.d.cx) > 420) continue; const last = i === 6; if (f === m || i % 2 === 0) A.hit(f, { dmg: f === m ? 14.3 : 16, kind: 'cut', dir: last ? k.d.side : i % 2 ? -1 : 1, kx: last ? 420 : 10, ky: last ? -420 : 0, stun: 1.2, stop: last ? .2 : .025, crit: last && f === m, quiet: f !== m }); } A.sfx('cut', .8, .9 + i * .08);
        }]),
        [2.8, k => { k.A.word('Finale_DEF_v7', k.d.cx, k.A.G - 420, { size: 84, color: ORL, rot: 0, T: 1 }); k.A.sfx('chime', 1, 1.4); k.A.shake(.5); }],
      ],
    },
  ],
  plan(k) { const a = k.a, F = k.A.near(a.x, 700), n = F.length; if (!n) return -1; if (k.ready(3)) return 3; if (k.ready(2)) return 2; if (k.ready(0)) return 0; if (k.ready(1) && k.hp < 70) return 1; return -1; },
};
/** salva la versione i: resta la sagoma con il suo nome */
function freezeVersion(k: Cast, i: number) {
  const A = k.A, c = snap(k.a, OR, .62), t = txt(VERS[i][4], { font: UI, size: 26, color: ORL, anchor: [.5, 1], shadow: .8 }); t.position.set(0, -248); c.addChild(t); A.add(c, 'back', (_d, u) => { t.alpha = 1 - smooth((k.t - 2.35) / .1); if (k.t < 2.4) c.alpha = .8 + .1 * Math.sin(u * 5 + i); return k.t < 2.95; }); (k.d.shots as any[]).push([i, c]);
}
