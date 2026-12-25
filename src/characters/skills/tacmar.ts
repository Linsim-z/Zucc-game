import { Container, Graphics } from 'pixi.js';
import type { Cast, KitDef } from '../../combat/kit';
import type { Foe } from '../../combat/foe';
import { Spring, TAU, clamp, ease } from '../../engine/math';
import { shapes } from '../../fx/fx';
import { arm, foot } from '../clips';
import { guard } from '../moves';
import { bit, poke, sweep } from './basic';
import { BACK, IN, OUT, SNAP, anim, ready, win } from './anim';
import { piece } from './art';
import { A as Arc, CREAM, DIM, F, GOLD, L, O, glove, star, tip } from './icons';

/**
 * TACMAR, pugile. Verbo: INCALZA. Vicino ai bersagli le ricariche corrono: chi sta addosso colpisce di più, ma si espone.
 * I pugni nascono dai piedi: il bacino gira davvero (yaw), la spalla segue, il guantone arriva per ultimo e più veloce.
 */
const RED = 0xc8694a, GF: [number, number] = [240, 374], GN: [number, number] = [122, 372];
const base = (p: any, c: any, w = 1) => { ready(p, c, w); guard(p); p.tor += 5; p.head += 3; };

const combo = anim([
  [.055, { x: -8, y: 6, tor: -3, yaw: 14, aF0: 18, aF1: 148, aF2: 158 }, OUT],
  [.1, { x: 14, y: 3, tor: 12, hip: 5, yaw: -5, aF0: 90, aF1: 91, aF2: 92, sx: 1.05, sy: .98, fFx: 52, fNx: -22, fNr: 14 }, SNAP],
  [.15, { x: 16, aF0: 92, aF1: 95 }],
  [.205, { x: 6, tor: 3, yaw: -36, aF0: 42, aF1: 156, aF2: 164, aN0: -44, aN1: 104, aN2: 122, sx: 1, sy: 1 }, OUT],
  [.255, { x: 32, y: 7, tor: 21, hip: 9, yaw: 54, aN0: 87, aN1: 89, aN2: 91, head: 0, sx: 1.09, sy: .965, fNx: -40, fNr: 46 }, SNAP],
  [.33, { x: 34, aN0: 90, aN1: 95, aN2: 98 }],
  [.455, { x: 6, y: 25, tor: -4, hip: -5, yaw: 66, aN0: 2, aN1: 148, aN2: 158, aF0: -66, aF1: -6, aF2: 4, head: 8, sx: .98, sy: .95, fFx: 44, fNx: -34, fNr: 20 }, OUT],
  [.515, { x: 40, y: 2, tor: 15, hip: 8, yaw: -2, aF0: 98, aF1: 84, aF2: 80, head: -6, sx: 1.1, sy: .97, fFx: 58, fFr: -8, fNr: 40 }, SNAP],
  [.6, { x: 36, yaw: -40, aF0: 116, aF1: 96, aF2: 90, tor: 8 }],
  [.8, { x: null, y: null, tor: null, hip: null, yaw: null, aN0: null, aN1: null, aN2: null, aF0: null, aF1: null, aF2: null, head: null, sx: 1, sy: 1, fFx: null, fNx: null, fNr: null, fFr: null }],
]);
/** variante dopo una schivata al pelo: il gancio diventa un montante che porta in aria tutti e due */
const upper = anim([
  [.46, { x: 2, y: 46, tor: 26, hip: 14, yaw: 58, aF0: -40, aF1: 30, aF2: 40, aN0: 30, aN1: 158, head: 12, sy: .92, sx: 1.05 }, OUT],
  [.535, { x: 22, y: -6, tor: -12, hip: -4, yaw: -40, aF0: 158, aF1: 168, aF2: 172, aN0: -34, aN1: 20, head: -20, sy: 1.12, sx: .93, fNx: -14, fFx: 16, fNy: -6, fNr: 50, fFr: 34 }, SNAP],
  [.95, { yaw: -400, aF0: 172, aF1: 178 }, OUT],
  [1.14, { x: null, y: null, tor: null, hip: null, yaw: -360, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null, head: null, sx: 1, sy: 1, fNx: null, fFx: null, fNy: null, fNr: null, fFr: null }],
]);
const weave = anim([
  [.07, { x: -14, y: 32, tor: 20, hip: 10, head: -8, yaw: -44, aN0: 22, aN1: 158, aF0: 60, aF1: 166, fFx: 46, fNx: -34 }, OUT],
  [.19, { x: 6, y: 60, tor: 46, hip: 20, head: 12, yaw: -6 }],
  [.31, { x: 26, y: 34, tor: 24, hip: 10, head: 2, yaw: 46 }],
  [.5, { x: null, y: null, tor: null, hip: null, head: null, yaw: null, aN0: null, aN1: null, aF0: null, aF1: null, fFx: null, fNx: null }],
]);
const bagCall = anim([
  [.1, { yaw: -30, tor: 8, head: 8, aN0: 66, aN1: 112, aN2: 112, aF0: 62, aF1: 116, aF2: 118, y: 6 }, IN],
  [.14, { sx: 1.04, sy: .97 }], [.2, { sx: 1, sy: 1 }],
  [.27, { yaw: 2, tor: -12, hip: -4, head: -18, y: -4, aF0: 158, aF1: 178, aF2: 182, aN0: -26, aN1: 74, aN2: 90, sy: 1.05, sx: .97 }, BACK],
  [.345, { tor: -14 }],
  [.41, { yaw: 24, tor: 28, hip: 12, head: 14, y: 26, x: 12, aF0: 62, aF1: 84, aF2: 88, aN0: -52, aN1: 20, sy: .95, sx: 1.04, fFx: 50 }, IN],
  [.68, { yaw: null, tor: null, hip: null, head: null, x: null, y: null, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null, aN2: null, sx: 1, sy: 1, fFx: null }],
]);
const lastHook = anim([
  [2.1, { x: -30, y: 34, tor: -14, hip: -12, yaw: -84, head: 6, aN0: -104, aN1: -78, aN2: -70, aF0: 74, aF1: 112, aF2: 118, sx: 1.02, sy: .94, fFx: 62, fNx: -58, fNr: 12 }, OUT],
  [2.34, { x: -36, y: 38, yaw: -92, aN0: -112, aN1: -88 }],
  [2.42, { x: 58, y: 4, tor: 28, hip: 14, yaw: 72, head: 4, aN0: 96, aN1: 82, aN2: 78, aF0: -30, aF1: 40, aF2: 60, sx: 1.14, sy: .95, fFx: 74, fNx: -50, fNr: 58 }, SNAP],
  [2.66, { x: 62, yaw: 96, aN0: 124, aN1: 100, tor: 22 }],
  [3.02, { x: 0, y: 0, tor: -6, hip: 0, yaw: 320, head: -14, aN0: 160, aN1: 172, aN2: 176, aF0: 158, aF1: 172, aF2: 176, sx: 1, sy: 1, fFx: null, fNx: null, fNr: null }],
  [3.9, { yaw: 320, head: -12, aN0: 162, aF0: 160 }],
  [4.25, { yaw: 360, head: null, tor: null, aN0: null, aN1: null, aN2: null, aF0: null, aF1: null, aF2: null }],
]);

/** catena che scende dal soffitto e tiene appeso il bersaglio finché dura; il sacco che oscilla urta gli altri */
function chain(k: Cast, f: Foe) {
  const A = k.A, c = new Container(), links: Container[] = [], hook = piece('tacmar', 'hook'), strap = piece('tacmar', 'strap'); for (let i = 0; i < 46; i++) { const l = piece('tacmar', i % 2 ? 'side' : 'link'); l.y = -i * 21; links.push(l); c.addChild(l); } c.addChild(hook); let drop = 1, up = 0, last = 0; const on = () => f.has('hang'); strap.position.set(0, -104); strap.visible = false; f.gear.addChild(strap); A.sfx('chain', 1);
  A.add(c, 'back', (dt, t) => {
    if (up > 0 || (t > .3 && !on())) { up += dt; c.y -= (400 + up * 2600) * dt; if (!strap.destroyed) strap.destroy(); return up < .6; } drop = Math.max(0, 1 - t / .12); const top = f.y - 206, sway = Math.sin(t * 9) * 3 * Math.exp(-t); c.position.set(f.x + sway, top - 700 * drop); hook.position.set(0, -6); c.rotation = -f.tilt.x * .0012; strap.visible = on();
    if (!on()) return; const r = f.tilt.x * Math.PI / 180, bx = f.x - Math.sin(r) * 170; if (Math.abs(f.tilt.v) > 120 && t - last > .42) for (const o of A.live) if (o !== f && !o.has('hang') && Math.abs(o.x - bx) < 104) { last = t; A.hit(o, { dmg: 8, dir: Math.sign(-f.tilt.v) || 1, kx: 420, ky: -260, kind: 'thud', stop: .03 }); }
  });
}
/** ring che sale dal pavimento: due paletti davanti, due in fondo, tre corde che si piegano */
function ring(k: Cast, cx: number, T: number) {
  const A = k.A, G = A.G, c = new Container(), g = new Graphics(), W = 372, posts = [[-W, 0, 1], [W, 0, 1], [-W * .72, -20, .8], [W * .72, -20, .8]].map(([x, y, s]) => { const p = piece('tacmar', 'post', s); p.position.set(cx + x, G + y); if (s < 1) p.tint = 0x8d8386; return { p, x, y, s }; }), bend = new Spring(0, 260, 9), bell = piece('tacmar', 'bell', 1); c.addChild(posts[2].p, posts[3].p, g, posts[0].p, posts[1].p, bell); A.above(c); let side = 1;
  A.add(c, 'back', (dt, t) => {
    const e = ease.outBack(clamp(t / .34), 1.3) * (1 - ease.in3(clamp((t - T + .3) / .3))); posts.forEach(({ p, y }) => { p.y = G + y + 330 * (1 - e); }); bell.position.set(cx - k.dir * (W + 74), G - 240 - 700 * (1 - ease.outBounce(clamp(t / .4))) - 700 * ease.in3(clamp((t - T + .3) / .3))); bell.rotation = .12 * Math.sin(t * 40) * Math.exp(-((t % 2.9) * 3)); const b = bend.step(0, dt);
    g.clear().poly([cx - W - 30, G + 3, cx - W * .72, G - 20, cx + W * .72, G - 20, cx + W + 30, G + 3]).fill({ color: 0xcfc4ba, alpha: .3 * e }); if (e > .05) for (const [h, col] of [[92, 0xdfd2c7], [152, 0xa4483c], [212, 0xdfd2c7]] as const) { const P = (i: number) => [cx + posts[i].x, G + posts[i].y - h * e * posts[i].s + 330 * (1 - e) * 0] as const, [a, d, f, q] = [P(0), P(2), P(3), P(1)], push = b * (h / 212); g.moveTo(a[0], a[1]).lineTo(d[0], d[1]); g.quadraticCurveTo(cx, d[1] + 5, f[0], f[1]).stroke({ color: 0x17151a, width: 8, alpha: .8 }); const s = side > 0 ? [f, q] : [d, a]; g.moveTo(a[0], a[1]).lineTo(d[0], d[1]); g.quadraticCurveTo(cx, d[1] + 5, f[0], f[1]).stroke({ color: col, width: 4.4, alpha: .8 }); for (const [u, v] of [[a, d], [f, q]]) { const on = u === s[0] ? push : 0; g.moveTo(u[0], u[1]).quadraticCurveTo((u[0] + v[0]) / 2 + on, (u[1] + v[1]) / 2, v[0], v[1]).stroke({ color: 0x17151a, width: 9 }); g.moveTo(u[0], u[1]).quadraticCurveTo((u[0] + v[0]) / 2 + on, (u[1] + v[1]) / 2, v[0], v[1]).stroke({ color: col, width: 5.4 }); } }
    return t < T;
  });
  return { hit(d: number, v: number) { side = d; bend.kick(d * v); } };
}

// ================================================================== colpo semplice: jab, diretto, montante corto
const jab = anim([[.045, { x: -7, tor: -3, yaw: 13, aF0: 18, aF1: 150, aF2: 160 }, OUT], [.085, { x: 17, y: 3, tor: 12, hip: 5, yaw: -6, aF0: 90, aF1: 91, aF2: 92, sx: 1.05, sy: .98, fFx: 52, fNr: 14 }, SNAP], [.14, { x: 16, aF1: 95 }], [.27, { x: null, y: null, tor: null, hip: null, yaw: null, aF0: null, aF1: null, aF2: null, sx: 1, sy: 1, fFx: null, fNr: null }]]);
const cross = anim([[.05, { x: 0, tor: 1, yaw: -38, aN0: -46, aN1: 104, aN2: 122, aF0: 40, aF1: 156 }, OUT], [.1, { x: 31, y: 7, tor: 21, hip: 9, yaw: 54, aN0: 87, aN1: 89, aN2: 91, sx: 1.09, sy: .965, fNx: -40, fNr: 46 }, SNAP], [.17, { x: 30, aN1: 95 }], [.33, { x: null, y: null, tor: null, hip: null, yaw: null, aN0: null, aN1: null, aN2: null, aF0: null, aF1: null, sx: 1, sy: 1, fNx: null, fNr: null }]]);
const short = anim([[.1, { x: 2, y: 32, tor: 18, hip: 9, yaw: 56, aF0: -46, aF1: 26, aF2: 38, aN0: 28, aN1: 154, head: 9, sx: 1.04, sy: .94 }, OUT], [.16, { x: 28, y: -5, tor: -7, hip: -2, yaw: -30, aF0: 146, aF1: 158, aF2: 164, aN0: -26, aN1: 40, head: -14, sx: .95, sy: 1.09, fNx: -20, fFx: 24, fNr: 46, fFr: 20 }, SNAP], [.25, { y: -3, aF0: 154 }], [.48, { x: null, y: null, tor: null, hip: null, yaw: null, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null, head: null, sx: 1, sy: 1, fNx: null, fFx: null, fNr: null, fFr: null }]]);

export const TACMAR: KitDef = {
  id: 'tacmar', verb: 'incalza', accent: RED, line: 'e il verbale lo scrive il gong', rule: 'Pressione', ruleText: 'Con un bersaglio a portata di guantone le ricariche corrono del 30% in più.',
  init(k) { k.m.near = 0; k.m.counter = 0; },
  step(k, dt) { const on = k.A.near(k.a.x, 290).length > 0; k.m.near = clamp(k.m.near + (on ? dt * 4 : -dt * 1.6)); k.m.counter = Math.max(0, k.m.counter - dt); },
  rate: k => 1 + .3 * k.m.near,
  meter(g, k, t) { const n = k.m.near; for (let i = 0; i < 6; i++) { const on = n * 6 > i, h = 10 + i * 3.4; g.poly([i * 30, 30, i * 30 + 6, 30 - h, i * 30 + 26, 30 - h, i * 30 + 20, 30]).fill({ color: on ? RED : 0x3a343c, alpha: on ? .75 + .25 * Math.sin(t * 9 + i) : 1 }); } if (k.m.counter > 0) glove(g, 200, 18, .8, 1, GOLD); },
  basic: {
    name: 'Pugni chiusi', text: 'Jab, diretto e montante corto: il terzo pugno solleva da terra chi lo prende.',
    icon: g => { L(g, [[-39, -10], [-28, -10]], 4, RED); L(g, [[-40, 3], [-27, 3]], 4, RED); glove(g, -1, 0, 1.12, 1); Arc(g, -4, 0, 35, -44, 44, 5, GOLD); Arc(g, -4, 0, 43, -24, 24, 3.4, RED); },
    moves: [
      bit({ name: 'Jab', T: .27, next: .19, hit: .085, dmg: 4, reach: 164, clip(p, c) { base(p, c, 1.1); jab(p, c.t); }, start: k => poke(k, { wait: .045, T: .25, x: 46, y: -92, len: 150, w: 46, tint: RED, seed: 5 }) }),
      bit({ name: 'Diretto', T: .33, next: .22, hit: .1, dmg: 5, reach: 178, swing: ['whoosh', .5, 1.1], clip(p, c) { base(p, c, 1.1); cross(p, c.t); }, start: k => poke(k, { wait: .06, T: .27, x: 44, y: -77, len: 172, w: 58, tint: RED, seed: 12 }) }),
      bit({ name: 'Montante corto', T: .48, next: .4, hit: .15, dmg: 6, reach: 172, h: 280, kx: 260, ky: -330, stun: .4, stop: .06, swing: ['whoosh', .65, .9], clip(p, c) { base(p, c, 1.1); short(p, c.t); p.armFz = 1; }, start: k => sweep(k, { wait: .105, T: .32, x: 26, y: -118, r: 150, w: 62, a: [74, -84], tint: RED, seed: 3 }) }),
    ],
  },
  skills: [
    {
      name: 'Uno-due', cd: 4, T: .8, cancel: .56, aim: 260, grav: .3, text: 'Jab, diretto e gancio, un passo avanti a colpo. Dopo una schivata al pelo il gancio diventa un montante.',
      icon: g => { glove(g, 8, 8, 1.15, 1); glove(g, -14, -16, .8, 1, DIM); L(g, [[-40, 14], [-24, 14]], 4, RED); L(g, [[-38, 4], [-28, 4]], 4, RED); },
      start(k) { k.d.up = k.kit.m.counter > 0; if (k.d.up) { k.T = 1.14; k.kit.m.counter = 0; } k.vx = 0; k.A.smear(() => k.pt('lF', GF), .08, { tint: RED, w: 17, wait: .055 }); k.A.smear(() => k.pt('lN', GN), .1, { tint: RED, w: 22, wait: .2 }); k.A.smear(() => k.pt('lF', GF), k.d.up ? .3 : .14, { tint: k.d.up ? GOLD : RED, w: 26, wait: .45 }); },
      clip(p, c, k) { base(p, c, 1.1); if (k.d.up) { combo(p, Math.min(c.t, .335)); upper(p, c.t); if (c.t > .5) p.armFz = 1; } else combo(p, c.t); if (c.t > .4) p.armFz = 1; },
      tick(k) { const t = k.t, d = k.dir; if (k.d.up && t > .5) { k.vx = d * 90; k.vy = t < .66 ? -900 * (1 - (t - .5) / .26) : null; k.grav = .8; return; } k.vx = d * (t > .06 && t < .12 ? 460 : t > .21 && t < .28 ? 560 : t > .46 && t < .54 ? 500 : 0); k.vy = !k.a.grounded && k.a.vy > 60 ? 60 : null; },
      at: [
        [.03, k => k.A.sfx('whoosh', .5, 1.4)],
        [.095, k => { k.A.strike(k.front(150), { dmg: 6, kx: 60, stun: .25, stop: .03 }); }], [.2, k => k.A.sfx('whoosh', .7, 1.15)],
        [.25, k => { k.A.strike(k.front(165), { dmg: 10, kx: 90, stun: .35, stop: .045 }); }], [.44, k => k.A.sfx('whoosh', .9, .85)],
        [.51, k => {
          if (k.d.up) { k.A.slash(k.a.x + k.dir * 30, k.a.y - 120, 120, k.dir > 0 ? 1.4 : Math.PI - 1.4, k.dir > 0 ? -1.7 : Math.PI + 1.7, { tint: GOLD, w: 34, T: .34 }); k.A.strike(k.front(170, 260), { dmg: 32, kx: 40, ky: -980, stun: 1, stop: .13, crit: true }); k.A.word('Montante!', k.a.x, k.a.y - 290, { size: 58, color: 0xffd27a }); return; }
          k.A.slash(k.a.x + k.dir * 58, k.a.y - 128, 88, k.dir > 0 ? 2.7 : .44, k.dir > 0 ? -.5 : Math.PI + .5, { tint: RED, w: 30, flat: .42 }); k.A.strike(k.front(175), { dmg: 17, kx: 430, ky: -240, stun: .5, stop: .1 });
        }],
      ],
    },
    {
      name: 'Schivata', cd: 6, T: .5, cancel: .36, safe: [.03, .42], text: 'Passa sotto al colpo e sbuca alle spalle del bersaglio. Se qualcosa la sfiora, il tempo rallenta e Uno-due torna subito pronto.',
      icon: g => { O(g, 20, -20, 8, 0, RED); Arc(g, -2, -8, 26, 150, 20, 7); tip(g, 24, -4, -65, 14); L(g, [[36, -30], [44, -36]], 3, RED); },
      start(k) { if (k.kit.ax) { k.dir = k.kit.ax; k.a.look(k.dir); } const f = k.A.near(k.a.x, 330, k.dir)[0]; k.d.v = clamp((f ? Math.abs(f.x - k.a.x) + 100 : 215) - 37, 120, 390) / .1974; k.d.x0 = k.a.x; k.A.sfx('whoosh', .7, .8); },
      clip(p, c) { base(p, c, 1.2); weave(p, c.t); },
      tick(k) { const t = k.t; k.vx = k.dir * (t > .05 && t < .36 ? k.d.v * Math.sin(Math.PI * clamp((t - .05) / .31)) + 120 : 0); k.d.g = (k.d.g ?? 0) - 1 / 120; if (k.d.g <= 0 && t < .4) { k.d.g = .05; k.A.fx.ghost(k.a, 0x7a3a38, .32, .2, .8); } },
      dodge(k) { if (k.d.done) return; k.d.done = true; const A = k.A; A.slow(.28, .5); A.sfx('chime', .9, 1.2); A.word('Al pelo!', k.a.x, k.a.y - 250, { size: 56, color: 0xffd27a }); k.kit.cds[0] = 0; k.kit.readyT[0] = 1; k.kit.m.counter = 3; A.fx.emit({ tex: shapes().ring, x: k.a.x, y: k.a.y - 130, s0: .2, s1: 1.5, life: .4, tint: GOLD, a0: .8, a1: 0, hold: 0 }); },
      end(k) { const f = k.A.near(k.a.x, 300)[0]; if (f && !k.kit.ax && (f.x - k.d.x0) * k.dir > 0 && (f.x - k.a.x) * k.dir < 0) k.a.look(-k.dir); },
    },
    {
      name: 'Sacco', cd: 12, T: .68, cancel: .5, aim: 520, grav: .3, text: 'Una catena cala dal soffitto e trasforma il bersaglio in un sacco: +40% dai pugni, e chi gli sta vicino se lo prende in faccia.',
      icon: g => { L(g, [[0, -40], [0, -22]], 5, DIM); O(g, 0, -20, 5, 3, DIM); F(g, [[-14, -14], [14, -14], [17, 24], [10, 34], [-10, 34], [-17, 24]], RED); L(g, [[-15, -4], [15, -4]], 4); L(g, [[-16, 12], [16, 12]], 3); },
      clip(p, c) { base(p, c, 1.1); bagCall(p, c.t); if (c.t < .24) p.armFz = 1; },
      start(k) { k.vx = 0; const f = k.A.near(k.a.x, 560, k.dir)[0] ?? k.A.near(k.a.x, 420)[0]; k.d.f = f; },
      at: [
        [.1, k => { const a = k.pt('lF', GF); k.A.sfx('clink', .8, .5); k.A.fx.sparks(a.x, a.y, 7, 0xffd9a0, .7); }],
        [.28, k => { const f = k.d.f as Foe | undefined; if (f?.alive) { f.put('grab', .14); chain(k, f); } else { k.A.sfx('chain', .5); k.A.word('Manca il sacco', k.a.x, k.a.y - 250, { size: 40, ui: true }); k.kit.cds[2] = 2; } }],
        [.4, k => { const f = k.d.f as Foe | undefined; if (!f?.alive) return; f.put('hang', 3.6); k.A.hit(f, { dmg: 10, kx: 60, kind: 'thud', stop: .07 }); f.tilt.kick(-k.dir * 160); }],
      ],
    },
    {
      name: 'Dodicesimo round', cd: 75, T: 4.25, cancel: 4.05, safe: [0, 4.3], text: 'Sale un ring attorno a tutti: raffica, un gancio al rallentatore e il conto fino a dieci.',
      icon: g => { star(g, 0, 0, 38, 10, RED, .72); O(g, 0, 0, 22, 0, GOLD); O(g, 0, 0, 22, 3, CREAM); L(g, [[0, -10], [0, 2], [8, 8]], 4, 0x4a3018); },
      start(k) { const a = k.a, A = k.A, cx = k.d.cx = clamp(a.x + k.dir * 130, A.bounds[0] + 420, A.bounds[1] - 420); k.vx = 0; k.d.ring = ring(k, cx, 4.2); A.dark(.5, 4); A.look(cx, 1.12, 4.1); A.sfx('bell', 1); const F = A.near(a.x, 760); k.d.main = F.find(f => (f.x - a.x) * k.dir > -40) ?? F[0]; k.d.rest = F.filter(f => f !== k.d.main); for (const f of F) { f.put('grab', 2.42); f.held = true; } },
      tick(k) {
        const A = k.A, a = k.a, t = k.t, m = k.d.main as Foe | undefined, cx = k.d.cx as number; k.vx = clamp((cx - k.dir * 100 - a.x) * 9, -900, 900) * (t < 2.4 ? 1 : 0); if (t < 2.41) { if (m?.held) { const w = 1 - Math.exp(-.09), sh = t > .5 && t < 2 ? Math.sin(t * 60) * 5 : 0; m.x += (cx + k.dir * 34 - m.x) * w + sh * .3; m.y += (A.G - m.y) * w; m.vx = m.vy = 0; } (k.d.rest as Foe[]).forEach((f, i) => { f.x += (cx + k.dir * (178 + i * 72) - f.x) * .08; f.y += (A.G - f.y) * .08; f.vx = f.vy = 0; }); }
        else if (m && !k.d.rope && (m.x - cx) * k.dir > 330) { k.d.rope = true; k.d.ring.hit(k.dir, 1500); m.vx = -k.dir * 420; m.vy = -260; A.sfx('drum', 1, .7); A.shake(.4); }
      },
      clip(p, c) {
        base(p, c, 1.2); const t = c.t; if (t < .5) { p.y += 5 * Math.abs(Math.sin(t * 13)); arm(p, 'N', 58, 124, 126, win(t, .16, .4)); arm(p, 'F', 60, 122, 124, win(t, .16, .4)); return; }
        if (t < 1.96) { // raffica: spalle che girano a ogni colpo, altezze sempre diverse
          const u = Math.pow((t - .5) / 1.46, 1.12) * 16, n = Math.floor(u), f = u - n, s = n % 2 ? 'N' : 'F', e = Math.sin(Math.PI * Math.pow(f, .55)), h = [0, -20, 16, 6, -10, 24, -26, 10][n % 8]; p.yaw = (s === 'N' ? 50 : -30) * e; p.x = 8 + 16 * e; p.y = 8 + (h < 0 ? 10 : 0) * e; p.tor = 11 + 8 * e; p.sx = 1 + .05 * e; arm(p, s, 88 + h, 90 + h * 1.1, 92 + h * 1.1, e); arm(p, s === 'N' ? 'F' : 'N', s === 'N' ? 30 : -30, 150, 158, .6 * e); p.head += Math.sin(u * Math.PI) * 3; foot(p, 'F', 46, 0); foot(p, 'N', -34, 0, 20 + 14 * e); if (s === 'F') p.armFz = 1; return;
        }
        lastHook(p, t); if (t > 2.9) p.y += -7 * Math.abs(Math.sin((t - 3) * 8)) * win(t, 3.1, 4.1, .2);
      },
      at: [
        ...Array.from({ length: 16 }, (_, i): [number, (k: Cast) => void] => [.5 + 1.46 * Math.pow((i + .42) / 16, 1 / 1.12), k => { const m = k.d.main as Foe | undefined; k.A.sfx('whoosh', .35, 1.3 + i * .03); k.A.fx.ghost(k.a, 0xb0604a, .3, .12, .55); if (i === 0) { k.A.smear(() => k.pt('lF', GF), 1.5, { tint: RED, w: 21, life: .07 }); k.A.smear(() => k.pt('lN', GN), 1.5, { tint: RED, w: 21, life: .07 }); } if (m?.alive) k.A.hit(m, { dmg: 2.8, stop: .012, kx: 0, at: { x: m.x - k.dir * 24 + k.A.rnd(-14, 14), y: m.y - 110 + [0, -40, 30, 10, -20, 44, -50, 20][i % 8] } }); (k.d.rest as Foe[]).forEach(f => { if (i % 4 === 1) k.A.hit(f, { dmg: 3, quiet: true }); }); }]),
        [1.98, k => { k.A.dark(.84, 1); k.A.look(k.d.cx + k.dir * 10, 1.42, .95); k.A.slow(.5, .42); k.A.sfx('inhale', .8, .8); k.A.paint(.4, 'front', (g, q) => { const a = k.pt('lN', GN); for (let i = 0; i < 9; i++) { const h = i / 9 * TAU + q * 2, r = 130 * (1 - q) + 8; g.moveTo(a.x + Math.cos(h) * r, a.y + Math.sin(h) * r).lineTo(a.x + Math.cos(h) * (r + 34), a.y + Math.sin(h) * (r + 34)).stroke({ color: 0xffc877, width: 5 * q + 1, alpha: q }); } }); }],
        [2.4, k => {
          const A = k.A, m = k.d.main as Foe | undefined; A.smear(() => k.pt('lN', GN), .2, { tint: 0xffa860, w: 34, life: .16 }); A.sfx('boom', .9, 1.2); A.flashScreen(0xffe9c8, .42); A.rush(game_x(k), 520, .4); A.shake(.75); A.slash(k.a.x + k.dir * 60, k.a.y - 130, 150, k.dir > 0 ? 2.9 : .24, k.dir > 0 ? -.4 : Math.PI + .4, { tint: 0xffa860, w: 52, flat: .5, T: .4 });
          if (m) { m.held = false; m.drop('grab'); A.hit(m, { dmg: 55, kx: 1050, ky: -330, stun: 2, stop: .24, crit: true }); if (m.ko > 0) m.ko = 2.3; } for (const f of k.d.rest as Foe[]) { f.held = false; f.drop('grab'); A.hit(f, { dmg: 50, kx: 260, ky: -420, stun: 1, quiet: true }); }
        }],
        ...Array.from({ length: 10 }, (_, i): [number, (k: Cast) => void] => [2.95 + i * .072, k => { k.A.word(String(i + 1), k.d.cx, k.A.G - 520, { size: 240, color: i === 9 ? 0xffd27a : 0xcfc4ba, T: i === 9 ? .15 : .075, layer: 'back', rise: 0, rot: 0 }); k.A.sfx('tick', .9, 1 + i * .05); }]),
        [3.76, k => { k.A.word('K.O.!', k.d.cx, k.A.G - 520, { size: 200, color: 0xffd27a, T: .9, rise: 10 }); k.A.sfx('bell', 1); k.A.sfx('crowd', .8); k.A.shake(.3); }],
      ],
      end(k) { for (const f of [k.d.main, ...(k.d.rest ?? [])] as Foe[]) if (f) { f.held = false; f.drop('grab'); } },
    },
  ],
  plan(k) { const n = k.A.near(k.a.x, 200, k.a.facing).length; if (k.ready(3)) return 3; if (k.ready(2)) return 2; if (k.ready(0) && n) return 0; return -1; },
};
/** posizione del personaggio sullo schermo, per le linee cinetiche */
const game_x = (k: Cast) => k.a.x + k.dir * 90 - k.A.view.x; 
