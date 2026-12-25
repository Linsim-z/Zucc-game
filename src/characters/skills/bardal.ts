import { Container, Graphics } from 'pixi.js';
import type { Shot } from '../../combat/arena';
import type { Cast, Kit, KitDef, Skill } from '../../combat/kit';
import type { Foe } from '../../combat/foe';
import { Cloth, P2, band, curve } from '../../fx/strokes';
import { TAU, clamp, ease, lerp, smooth } from '../../engine/math';
import { shapes } from '../../fx/fx';
import { UI, txt } from '../../ui/ui';
import { arm, foot } from '../clips';
import { bit, echo, fling, wake } from './basic';
import { BACK, IN, OUT, SNAP, anim, ready } from './anim';
import { piece } from './art';
import { CREAM, DIM, F, L, O, WINE, star, zed } from './icons';

/**
 * BARDAL, padel con un'anima spagnola. Verbo: PALLEGGIA. Lo scambio è il combattimento: ogni palla a segno vale un punto,
 * e chi la riprende al volo la rimanda più forte. Quindici, treinta, cuarenta: il quarto colpo vale il gioco.
 */
const YEL = 0xdbe07a, YL = 0xf6f4d2, GRN = 0x5f6f34, GOLD = 0xffc46b, RK: [number, number] = [851, 306];
const base = (p: any, c: any, w = 1) => { ready(p, c, w); p.y += 5; p.tor += 5; arm(p, 'F', 34, 74, 146); arm(p, 'N', 30, 92, 96); };
const INKB = 0x17151a, SAY = ['quince', 'treinta', 'cuarenta', '¡Juego!'];

const vibora = anim([
  [.1, { yaw: -13, x: -12, y: 9, tor: -13, hip: -5, head: -14, aN0: 118, aN1: 142, aN2: 146, aF0: 168, aF1: 232, aF2: 262, fFx: 38, fNx: -36 }, OUT],
  [.165, { yaw: -14, tor: -16, aF0: 176, aF1: 250, aF2: 284 }],
  [.215, { yaw: 24, x: 20, y: -10, tor: 13, hip: 5, head: 4, aN0: 34, aN1: 96, aN2: 104, aF0: 146, aF1: 132, aF2: 112, sy: 1.07, sx: .96, fNr: 44, fNx: -30, fFx: 40 }, SNAP],
  [.32, { yaw: 48, x: 30, y: 14, tor: 26, aF0: 62, aF1: 50, aF2: 74, sy: .97, sx: 1.03, fNx: -52 }, OUT],
  [.55, { yaw: null, x: null, y: null, tor: null, hip: null, head: null, aN0: null, aN1: null, aN2: null, aF0: null, aF1: null, aF2: null, sx: 1, sy: 1, fNr: null, fNx: null, fFx: null }],
]);
const volea = anim([
  [.02, { yaw: 44, tor: -4, x: -6, aF0: -46, aF1: -20, aF2: 24, aN0: 60, aN1: 100 }],
  [.075, { yaw: -12, x: 24, tor: 12, hip: 6, aF0: 92, aF1: 98, aF2: 116, aN0: 8, aN1: 70, fFx: 60, fNr: 30, sx: 1.05 }, SNAP],
  [.17, { yaw: -34, aF0: 126, aF1: 156, aF2: 186, x: 26 }, OUT],
  [.36, { yaw: null, tor: null, hip: null, x: null, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null, fFx: null, fNr: null, sx: 1 }],
]);
const ole = anim([
  [.07, { yaw: 30, y: -8, tor: -9, hip: 4, head: -10, aN0: 84, aN1: 92, aN2: 94, aF0: 138, aF1: 168, aF2: 178, fFx: 16, fNx: -12, fNr: 10, sy: 1.04 }, SNAP],
  [.17, { yaw: 20, tor: -12, aN0: 92, aN1: 98, head: -14 }],
  [.5, { yaw: -340, tor: -10, y: -10, aN0: 104, aN1: 112, aN2: 116, aF0: 150, aF1: 182, aF2: 192, head: -12, fFx: 10, fNx: -8, fNr: 26, fFr: 20 }, t => ease.io3(t)],
  [.62, { yaw: -360, tor: -13, y: -4, aN0: 62, aN1: 68, aN2: 70, aF0: 156, aF1: 190, aF2: 202, head: -18, fFx: 30, fNx: -20 }, BACK],
  [.82, { yaw: -360, tor: null, y: null, hip: null, head: null, aN0: null, aN1: null, aN2: null, aF0: null, aF1: null, aF2: null, fFx: null, fNx: null, fNr: null, fFr: null, sy: 1 }],
]);

/** i quattro colpi dello scambio: preparazione e impatto */
const STROKE: [any, any][] = [
  [{ yaw: 48, x: -14, y: 10, tor: -6, aF0: -70, aF1: -86, aF2: -104, aN0: 74, aN1: 104, fFx: 40, fNx: -40, head: -2 }, { yaw: -10, x: 22, y: 6, tor: 14, aF0: 88, aF1: 96, aF2: 118, aN0: 0, aN1: 60, fFx: 60, fNx: -44, fNr: 34 }],               // diritto
  [{ yaw: -40, x: -8, y: 14, tor: 6, aF0: 8, aF1: 112, aF2: 186, aN0: 46, aN1: 116, fFx: 34, fNx: -38, head: 4 }, { yaw: 26, x: 24, y: 8, tor: 8, aF0: 96, aF1: 88, aF2: 74, aN0: -40, aN1: -20, fFx: 62, fNx: -46, fNr: 36 }],               // rovescio
  [{ yaw: -24, x: -10, y: -4, tor: -14, aF0: 164, aF1: 222, aF2: 256, aN0: 116, aN1: 140, fFx: 30, fNx: -30, head: -16 }, { yaw: 28, x: 18, y: -26, tor: 14, aF0: 138, aF1: 118, aF2: 96, aN0: 30, aN1: 90, fFx: 34, fFy: -20, fNx: -26, fNy: -26, fNr: 60, air: 1 }],   // volée alta
  [{ yaw: -196, x: 4, y: 18, tor: 26, aF0: 70, aF1: 60, aF2: 40, aN0: 50, aN1: 80, fFx: 54, fNx: -50, head: 10 }, { yaw: -204, x: -4, y: 8, tor: 50, hip: 14, aF0: 6, aF1: -34, aF2: -74, aN0: 80, aN1: 96, fFx: 66, fNx: -60, head: 34 }],     // gran willy, di spalle fra le gambe
];
const KEYS = ['yaw', 'x', 'y', 'tor', 'hip', 'head', 'aN0', 'aN1', 'aF0', 'aF1', 'aF2', 'fFx', 'fFy', 'fNx', 'fNy', 'fNr'];
const mixTo = (p: any, z: any, w: number, b: any) => { for (const n of KEYS) p[n] = lerp(p[n], z[n] ?? b[n], w); };

/** la palla dello scambio: corpo di vipera, testa di gomma */
interface Rally { s: Shot; n: number; mode: 'out' | 'back' | 'lost'; to: Foe | null; last: Foe | null; v: number; dmg: number; trail: P2[]; gold?: boolean }
const ballArt = (gold = false) => { const g = new Graphics(); g.circle(0, 0, 13).fill(0x17151a).circle(0, 0, 11).fill(gold ? GOLD : YEL).moveTo(-9, -5).quadraticCurveTo(0, 1, -7, 8).moveTo(9, -5).quadraticCurveTo(0, 0, 8, 7).stroke({ color: YL, width: 2.4 }).circle(-3, -4, 3).fill({ color: 0xffffff, alpha: .5 }); return g; };
function drawSnake(g: Graphics, tr: P2[], t: number, gold: boolean, k = 1) {
  if (tr.length < 4) return; const n = tr.length, q = curve(tr.map((p, i) => { const u = i / (n - 1), a = tr[Math.max(0, i - 1)], b = tr[Math.min(n - 1, i + 1)], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, w = Math.sin(i * .85 - t * 26) * 11 * (1 - u) * smooth(u * 5); return { x: p.x - (b.y - a.y) / d * w, y: p.y + (b.x - a.x) / d * w }; }), 3);
  band(g, q, u => 11 * k * Math.pow(u, .6), 0x17151a, .5 * k); band(g, q, u => 8.5 * k * Math.pow(u, .6), gold ? 0xa8702c : GRN, .95 * k); band(g, q, u => 3.6 * k * Math.pow(u, .7), gold ? GOLD : YEL, .95 * k);
  for (let i = 6; i < q.length - 6; i += 7) { const p = q[i], s = 5 * i / q.length * k; g.poly([p.x - s, p.y, p.x, p.y - s, p.x + s, p.y, p.x, p.y + s]).fill({ color: 0x17151a, alpha: .7 * k }); }
}
function serve(k: Kit, x: number, y: number, dir: number, dmg: number, v: number, n: number) {
  const A = k.A, r: Rally = { s: null as any, n, mode: 'out', to: null, last: null, v, dmg, trail: [] }, c = ballArt(); const pick = () => { const F = A.near(r.s ? r.s.x : x, 820).filter(f => f !== r.last && Math.abs(f.x - k.a.x) < 1100); return F.find(f => r.last || (f.x - k.a.x) * dir > -40) ?? null; };
  r.s = A.shoot({ x, y, vx: dir * v, vy: 60, r: 13, dmg: 0, c, spin: 22 * dir, life: 4, mine: true, free: true, pierce: true, hit: () => false,
    up(s, dt) {
      r.trail.push({ x: s.x, y: s.y }); if (r.trail.length > 26) r.trail.shift(); if (r.mode === 'lost') { s.vy += 1700 * dt; if (s.y > A.G - 12 && s.vy > 0) { s.y = A.G - 12; s.vy *= -.6; } return; }
      const a = k.a, T: P2 = r.mode === 'out' ? (r.to?.alive ? { x: r.to.cx, y: r.to.cy - 16 } : { x: s.x + Math.sign(s.vx) * 400, y: A.G - 60 }) : { x: a.x + a.facing * 46, y: a.y - 132 }; if (r.mode === 'out' && !r.to?.alive) { r.to = pick(); if (!r.to && s.t > .45) { r.mode = 'back'; s.vy = -420; } }
      const dx = T.x - s.x, dy = T.y - s.y, d = Math.hypot(dx, dy) || 1, sp = r.mode === 'out' ? r.v : r.v * .74, turn = 1 - Math.exp(-(r.mode === 'out' ? 16 : 5 + s.t * 5) * dt); s.vx = lerp(s.vx, dx / d * sp, turn); s.vy = lerp(s.vy, dy / d * sp, turn);
      if (r.mode === 'out' && r.to && d < 52) { const f = r.to; r.last = f; r.n++; A.hit(f, { dmg: r.dmg + 1.5 * (r.n - 1), kind: 'ball', dir: Math.sign(s.vx) || 1, kx: 170, stun: .3, at: { x: s.x, y: s.y }, stop: .045 }); r.to = r.n % 3 && k.m.go !== r ? pick() : null; if (k.m.go === r) { k.m.go = null; r.mode = 'lost'; s.vx *= -.3; s.vy = -520; s.t = 3.4; if (k.m.ball === r) k.m.ball = null; A.sfx('crowd', .5); return; } if (!r.to) { r.mode = 'back'; s.vx *= -.55; s.vy = -560; s.t = 0; } }
      if (r.mode === 'back' && k.m.vol > 0 && d < 175) { k.m.vol = 0; k.act(VOLEA, 0); return; } if (r.mode === 'back' && d < 30) { r.mode = 'lost'; s.vx = -a.facing * 260; s.vy = -300; s.t = 3.2; if (k.m.ball === r) k.m.ball = null; }
    }, end() { if (k.m.ball === r) k.m.ball = null; } });
  const g = new Graphics(); let fade = 1; A.add(g, 'back', (dt, t) => { g.clear(); if (r.s.dead || r.mode === 'lost') fade -= dt * 5; if (fade <= 0) return false; drawSnake(g, r.trail, t, k.m.pts === 3, fade); if (r.mode === 'back' && !r.s.dead) { const d = Math.hypot(r.s.x - k.a.x, r.s.y - k.a.y + 132), q = clamp((d - 30) / 420); if (q < 1) { const near = d < 175; g.circle(k.a.x + k.a.facing * 40, k.a.y - 128, 40 + 110 * q).stroke({ color: near ? YL : YEL, width: near ? 6 : 3, alpha: near ? .95 : .55 * (1 - q) }); } } return; });
  k.m.ball = r; return r;
}
/** volée: si riprende la palla che torna e la si rimanda, un po' più forte */
const VOLEA: Skill = {
  name: 'Volée', cd: 0, T: .36, cancel: .2, text: '', icon: () => {}, grav: .3, move: .4,
  start(k) { const r = k.kit.m.ball as Rally | null; if (!r) return; k.d.r = r; const f = k.A.near(k.a.x, 820)[0]; if (f) { k.dir = Math.sign(f.x - k.a.x) || k.dir; k.a.look(k.dir); } k.A.smear(() => k.pt('hF', RK), .14, { tint: YEL, w: 24 }); k.A.sfx('whoosh', .6, 1.2); },
  clip(p, c) { base(p, c); volea(p, c.t); p.armFz = 1; },
  tick(k) { const r = k.d.r as Rally | undefined; if (r && !k.d.go) { const h = k.pt('hF', RK), w = clamp(k.t / .075); r.s.x = lerp(r.s.x, h.x, w); r.s.y = lerp(r.s.y, h.y, w); r.s.vx = r.s.vy = 0; } },
  at: [[.075, k => { const r = k.d.r as Rally | undefined; k.d.go = true; if (!r || r.s.dead) return; r.mode = 'out'; r.to = null; r.last = null; r.v = Math.min(1900, r.v * 1.12); r.dmg *= 1.08; r.s.t = 0; r.s.vx = k.dir * r.v; r.s.vy = 0; r.trail = []; if (k.kit.m.pts === 3) k.kit.m.go = r; k.A.sfx('ball', 1, 1.05 + r.n * .04); k.A.impact(r.s.x, r.s.y, 'ball', .25, k.dir); k.A.freeze(.04); }]],
};

/** il campo della super: vetri, lampioni e tabellone */
function court(k: Cast, cx: number, T: number) {
  const A = k.A, G = A.G, back = new Container(), W = 470, g = new Graphics(), items = [-1, 1].flatMap(s => [0, 1].map(i => { const q = piece('bardal', 'glass', i ? .92 : 1); q.position.set(cx + s * (W + (i ? 88 : 0)), G + (i ? -16 : 0)); if (i) q.tint = 0xa8a0a4; return { q, y: q.y, d: i * .05 }; })), posts = [-1, 1].map(s => { const q = piece('bardal', 'net', 1.05); q.position.set(cx + s * 236, G - 14); q.tint = 0xb8b0b2; return q; }), board = piece('bardal', 'board', 1.1), t1 = txt('40 – 40', { font: UI, bold: true, size: 50, color: YL, anchor: [.5, .5] }), t2 = txt('Punto de oro', { size: 34, color: GOLD, anchor: [.5, .5] }), bc = new Container(); bc.addChild(board, t1, t2); t1.position.set(0, 48); t2.position.set(0, 92);
  back.addChild(g, ...posts, ...items.map(i => i.q).reverse()); A.above(back); let crack = 0;
  A.add(back, 'back', (dt, t) => { const up = (d: number) => ease.outBack(clamp((t - d) / .3), 1.1) * (1 - ease.in3(clamp((t - T + .28) / .28))); items.forEach(i => { i.q.y = i.y + 480 * (1 - up(i.d)); }); posts.forEach(q => { q.y = G - 14 + 340 * (1 - up(.08)); }); crack = k.d.crack ? Math.min(1, crack + dt * 6) : 0; const e = up(.05); g.clear().poly([cx - W - 70, G + 3, cx - W - 150, G - 26, cx + W + 150, G - 26, cx + W + 70, G + 3]).fill({ color: 0x5b7a62, alpha: .5 * e }); g.moveTo(cx - 236, G - 14).lineTo(cx + 236, G - 14).stroke({ color: YL, width: 3, alpha: .6 * e }); for (let i = 0; i < 12; i++) { const x = cx - 236 + i * 43; g.moveTo(x, G - 14).lineTo(x, G - 14 - 62 * e); } g.moveTo(cx - 236, G - 76 * e).lineTo(cx + 236, G - 76 * e).stroke({ color: 0x9c9189, width: 2, alpha: .35 * e }); return t < T; });
  A.add(bc, 'back', (_d, t) => { const e = ease.outBounce(clamp(t / .5)) * (1 - ease.in3(clamp((t - T + .3) / .3))); bc.position.set(cx, G - 700 - 500 * (1 - e)); t2.text = k.d.crack ? '¡Juego!' : 'Punto de oro'; t1.text = k.d.crack ? 'Oro' : '40 – 40'; t1.alpha = k.d.crack || Math.sin(t * 9) > -.5 ? 1 : .35; return t < T; });
  A.paint(T, 'front', (h, _q, t) => { if (!crack) return; const al = crack * (1 - clamp((t - T + .3) / .3)), p = k.d.crack as P2; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2, r = (60 + 60 * ((i * 7) % 5) / 5) * crack; let x = p.x, y = p.y; h.moveTo(x, y); for (let j = 1; j < 4; j++) { x = p.x + Math.cos(a + (j % 2 ? .16 : -.12)) * r * j / 3; y = p.y + Math.sin(a + (j % 2 ? .16 : -.12)) * r * j / 3; h.lineTo(x, y); } } h.stroke({ color: 0xf0f4ea, width: 3, alpha: .8 * al }); });
}
const RALLY = 8, beat = (i: number) => .62 + 1.72 * (1 - Math.pow(1 - i / RALLY, 1.35));       // istanti dei colpi: sempre più fitti

// ================================================================== colpo semplice: dritto, rovescio, schiacciata
const dritto = anim([[.075, { yaw: 42, tor: -4, x: -7, aF0: -46, aF1: -18, aF2: 22, aN0: 60, aN1: 100 }, OUT], [.13, { yaw: -10, x: 20, tor: 12, hip: 6, aF0: 90, aF1: 96, aF2: 112, aN0: 8, aN1: 70, fFx: 56, fNr: 30, sx: 1.05 }, SNAP], [.2, { yaw: -32, aF0: 124, aF1: 154, aF2: 184 }, OUT], [.38, { yaw: null, tor: null, hip: null, x: null, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null, fFx: null, fNr: null, sx: 1 }]]);
const rovescio = anim([[.065, { yaw: -38, tor: 2, x: -2, aF0: 124, aF1: 166, aF2: 206, aN0: 50, aN1: 96 }, OUT], [.125, { yaw: 28, x: 24, tor: 13, hip: 6, aF0: 84, aF1: 80, aF2: 76, aN0: -40, aN1: -10, fFx: 58, fNr: 28, sx: 1.05 }, SNAP], [.2, { yaw: 44, aF0: 26, aF1: 4, aF2: -8, aN0: -60 }, OUT], [.4, { yaw: null, tor: null, hip: null, x: null, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null, fFx: null, fNr: null, sx: 1 }]]);
const schiaccia = anim([[.1, { yaw: -13, x: -10, y: 6, tor: -13, hip: -5, head: -14, aN0: 118, aN1: 142, aN2: 146, aF0: 170, aF1: 238, aF2: 268, fFx: 36, fNx: -34 }, OUT], [.165, { yaw: 26, x: 22, y: -14, tor: 15, hip: 6, head: 5, aN0: 34, aN1: 96, aF0: 132, aF1: 112, aF2: 96, sy: 1.08, sx: .96, fNr: 46, fFx: 42 }, SNAP], [.26, { yaw: 48, x: 30, y: 15, tor: 28, aF0: 52, aF1: 40, aF2: 60, sy: .95, sx: 1.04, fNx: -50 }, OUT], [.54, { yaw: null, x: null, y: null, tor: null, hip: null, head: null, aN0: null, aN1: null, aN2: null, aF0: null, aF1: null, aF2: null, sx: 1, sy: 1, fNr: null, fNx: null, fFx: null }]]);
/** PALLA DEL PALLEGGIO: parte dalle corde, può rimbalzare una volta; dopo il primo a segno carambola su chi gli sta accanto (metà
 * danno, e vale un punto anche quello), altrimenti torna indietro saltellando */
function drive(k: Cast, dmg: number, o: { v: number; w: number; kx: number; ky?: number; stun?: number; stop?: number; g?: number; lift?: number }) {
  const A = k.A, m = k.pt('hF', RK), last = k.kit.m.pts === 3, look = () => { const b = piece('bardal', 'ball', 1); if (last) b.tint = GOLD; return b; }, c = new Container(), st = new Container(), b = look(); st.addChild(b); c.addChild(st); A.sfx('ball', .55, o.v > 1500 ? .85 : 1.15);
  const shot = fling(k, {
    c, from: m, far: 640, v: o.v, r: 18, g: o.g ?? 420, lift: o.lift ?? 80, bounce: 1, dmg, kind: 'ball', kx: o.kx, ky: o.ky, stun: o.stun, stop: o.stop, hit: (x, y, f) => { if (!carom(k, look(), x, y, f, dmg * .5)) rebound(k, look(), x, y, -k.dir * 270, -470); }, miss: q => rebound(k, look(), q.x, q.y, Math.sign(q.vx) * 360, -160),
    up(q, dt) { b.rotation += 16 * dt; const z = 1 - clamp(q.t / .16); st.scale.set(1.16 + .5 * z, .92 - .24 * z); c.rotation = Math.atan2(q.vy, Math.abs(q.vx)) * Math.sign(q.vx); c.scale.x = Math.sign(q.vx); },
  });
  wake(k, shot, o.w, last ? GOLD : YEL, { core: YL, life: .13 }); echo(k, shot, look, { every: .045, life: .13, alpha: .3, first: .02 });
}
function carom(k: Cast, b: Container, x: number, y: number, f: Foe, dmg: number) {
  const A = k.A, o = A.live.filter(o => o !== f && Math.abs(o.x - f.x) < 300 && Math.abs(o.cy - y) < 220).sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x))[0]; if (!o) return false; const X = o.x - x, T = clamp(Math.abs(X) / 900, .1, .3), g = 1900;
  const s = A.shoot({ x, y, vx: X / T, vy: (o.cy - y - .5 * g * T * T) / T, g, r: 18, life: T + .12, mine: true, dmg, c: b, spin: 14, blow: { kind: 'ball', kx: 60, stun: .14, stop: .02, basic: true }, hit: (_s, q) => q === f ? false : void rebound(k, piece('bardal', 'ball', 1), o.x, o.cy, -Math.sign(X) * 220, -430) }); wake(k, s, 12, YEL, { core: YL, life: .1 }); return true;
}
function rebound(k: Cast, b: Container, x: number, y: number, vx: number, vy: number) { const A = k.A; let n = 0; A.add(b, 'front', (dt, t) => { vy += 1900 * dt; x += vx * dt; y += vy * dt; const g = A.floor(x, y - vy * dt, y + 16) - 16; if (y > g && vy > 0) { y = g; vy *= -.58; vx *= .72; if (n++ < 2) A.sfx('tock', .3 / n, 1.15, x); } b.position.set(x, y); b.rotation += vx * dt * .05; b.alpha = 1 - smooth((t - .5) / .4); return t < .9; }); }
const racket = (k: Cast, T: number, wait: number, w = 22) => k.A.smear(() => k.pt('hF', RK), T, { tint: YEL, w, wait });

export const BARDAL: KitDef = {
  id: 'bardal', verb: 'palleggia', accent: YEL, line: 'silenzio, per favore: punto partita', rule: 'Quince, treinta, cuarenta', ruleText: 'Ogni palla a segno è un punto: dopo il 40 il colpo successivo vale doppio, ed è ¡Juego!',
  init(k) { k.m.pts = 0; k.m.pt = 0; k.m.vol = 0; k.m.ball = null; k.m.go = null; },
  step(k, dt) { k.m.vol -= dt; if (k.m.pts > 0) { k.m.pt -= dt; if (k.m.pt <= 0) k.m.pts = 0; } if (k.m.ball?.s.dead) k.m.ball = null; },
  power(k, _f, b) { if (b.kind === 'ball' && k.m.pts === 3 && k.cast?.i !== 3) { k.wasCrit = true; return 2; } return 1; },
  landed(k, f, _n, b) { if (b.kind !== 'ball' || k.cast?.i === 3) return; const i = k.m.pts as number; k.m.pts = (i + 1) % 4; k.m.pt = 8;
    // con l'attacco base il punteggio corre sul tabellone, senza annunci: si sente solo il gioco vinto
    if (b.basic) { if (i === 3) k.A.word(SAY[3], f.x, f.y - 292, { size: 52, color: GOLD, T: .6 }); return; }
    k.A.word(SAY[i], f.x, f.y - 292, { size: i === 3 ? 72 : 44, color: i === 3 ? GOLD : YEL, ui: i < 3, T: .6 }); if (i === 3) { k.A.sfx('crowd', .6); k.A.shake(.3); k.cut(1, 2); } },
  meter(g, k, t) { for (let i = 0; i < 4; i++) { const on = k.m.pts > i, x = 20 + i * 48, last = i === 3; g.circle(x, 22, 17).fill(0x17151a).circle(x, 22, 15).fill(on ? YEL : last ? 0x4a3c26 : 0x3a363c); if (on) g.moveTo(x - 11, 14).quadraticCurveTo(x, 22, x - 9, 32).stroke({ color: YL, width: 2.6 }); if (last) { const a = k.m.pts === 3 ? .7 + .3 * Math.sin(t * 10) : .35; g.circle(x, 22, 17).stroke({ color: GOLD, width: 3.4, alpha: a }).star(x, 22, 5, 9, 4).fill({ color: GOLD, alpha: a }); } } },
  basic: {
    name: 'Palleggio', far: 640, text: 'Dritto, rovescio e schiacciata. La palla carambola su chi sta accanto, e ogni palla a segno è un punto.',
    icon: g => { for (const [y, l] of [[-9, 17], [3, 24], [15, 15]]) L(g, [[-39, y], [-39 + l, y]], 4.4, YEL); O(g, 13, 1, 22, 0, INKB); O(g, 13, 1, 19, 0, YEL); g.moveTo(0, -12).quadraticCurveTo(15, -2, 3, 17).stroke({ color: YL, width: 4 }).moveTo(27, -11).quadraticCurveTo(17, 0, 30, 9).stroke({ color: YL, width: 4 }); },
    moves: [
      bit({ name: 'Dritto', T: .38, next: .25, hit: .125, dmg: 0, reach: 140, step: 60, clip(p, c) { base(p, c); dritto(p, c.t); p.armFz = c.t > .09 ? 1 : 0; }, start: k => racket(k, .12, .075), fx: k => drive(k, 4, { v: 1250, w: 17, kx: 110 }) }),
      bit({ name: 'Rovescio', T: .4, next: .26, hit: .12, dmg: 0, reach: 140, step: 60, clip(p, c) { base(p, c); rovescio(p, c.t); p.armFz = 1; }, start: k => racket(k, .13, .065), fx: k => drive(k, 4, { v: 1250, w: 17, kx: 110 }) }),
      bit({ name: 'Schiacciata', T: .54, next: .46, hit: .16, dmg: 0, reach: 150, step: 60, swing: ['whoosh', .7, .95], clip(p, c) { base(p, c); schiaccia(p, c.t); p.armFz = c.t < .12 ? -1 : 1; }, start: k => racket(k, .16, .1, 27), fx: k => drive(k, 6, { v: 1750, w: 25, kx: 300, ky: 90, stun: .35, stop: .06, g: 200, lift: 20 }) }),
    ],
  },
  skills: [
    {
      name: 'Víbora', cd: 5, T: .55, cancel: .32, aim: 700, grav: .25, move: .25, text: 'Palla tagliata che morde e rimbalza da un bersaglio all’altro. Quando torna, ripremi: la volée la rimanda più forte.',
      icon: g => { g.moveTo(-34, 20).bezierCurveTo(-24, -6, -10, 34, 4, 10).bezierCurveTo(10, 0, 8, -6, 16, -10).stroke({ color: YEL, width: 7, cap: 'round' }); O(g, 20, -16, 13, 0, CREAM); L(g, [[11, -22], [20, -15], [15, -5]], 3, 0x5f6f34); },
      again(k) { const r = k.m.ball as Rally | null; if (!r || r.mode !== 'back') return false; k.m.vol = .3; return true; }, more(k) { return k.m.ball?.mode === 'back'; },
      start(k) { k.vx = 0; const A = k.A; const b = ballArt(k.kit.m.pts === 3), x0 = k.a.x + k.dir * 34, y0 = k.a.y - 120; A.add(b, 'front', (_d, t) => { const q = clamp(t / .2); b.position.set(x0 + k.dir * 34 * q, y0 - 150 * Math.sin(q * Math.PI * .62)); b.rotation = t * 9; return t < .205; }); A.smear(() => k.pt('hF', RK), .2, { tint: YEL, w: 26, wait: .165 }); },
      clip(p, c) { base(p, c); vibora(p, c.t); p.armFz = c.t < .175 ? -1 : c.t < .5 ? 1 : 0; },
      tick(k) { k.vx = k.t > .16 && k.t < .24 ? k.dir * 260 : null; if (!k.a.grounded && k.t < .24) k.vy = -30; else k.vy = null; },
      at: [[.13, k => k.A.sfx('whoosh', .8, 1)], [.205, k => { const x = k.a.x + k.dir * 70, y = k.a.y - 238; k.A.impact(x, y, 'ball', .32, k.dir); k.A.sfx('ball', 1, .95); k.A.freeze(.035); serve(k.kit, x, y, k.dir, 8, 1250, 0); }]],
    },
    {
      name: '¡Olé!', cd: 8, T: .82, cancel: .56, safe: [.04, .6], grav: .4, text: 'Un passo da torero: il bersaglio carica l’asciugamano, passa oltre e inciampa. I proiettili finiscono addosso a chi sta dietro.',
      icon: g => { F(g, [[-24, -28], [10, -32], [30, -26], [24, 2], [32, 26], [12, 18], [-2, 32], [-18, 20], [-28, 28], [-22, 0]], WINE); L(g, [[-22, 12], [28, 10]], 5, YEL); L(g, [[-30, -30], [34, -32]], 5); },
      start(k) {
        k.vx = 0; const A = k.A, a = k.a, f = A.near(a.x, 330, k.dir).find(o => !o.has('flat')) ?? A.near(a.x, 230)[0]; if (f && (f.x - a.x) * k.dir < 0) { k.dir = -k.dir; a.look(k.dir); } k.d.f = f; const C = new Cloth(104, 150, 7, 6), g = new Graphics(); A.sfx('flip', .9, .7);
        A.add(g, 'front', (dt, t) => { if (t < .075) return; if (dt > 0) { const h = k.pt('hN', NH), e = k.pt('lN', NE), dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) || 1, s = t < .22 ? 1 : lerp(1, .42, clamp((t - .22) / .3)); C.step(dt, { x: h.x - dx / d * 8, y: h.y - dy / d * 8 }, { x: h.x + k.dir * 96 * s * (t < .22 ? 1 : Math.cos(clamp((t - .22) / .3) * TAU)), y: h.y + 6 }, t > .2 && t < .5 ? -k.dir * 4200 : 0, 3600); } g.clear(); const al = 1 - smooth((t - .7) / .12); C.draw(g, 0xb04a3c, 0x5a2424, 0xf3c0a0, YEL, al); return t < .82; });
      },
      clip(p, c) { base(p, c); ole(p, c.t); p.armFz = 0; },
      at: [
        [.08, k => { k.A.sfx('stamp', .8, 1.3); k.A.fx.dust(k.a.x, k.a.y, 0, 4, .7); }],
        [.15, k => {
          const f = k.d.f as Foe | undefined, A = k.A, a = k.a; if (!f?.alive) return; const x0 = f.x, y0 = f.y, x1 = clamp(a.x - k.dir * 165, A.bounds[0] + 60, A.bounds[1] - 60); f.put('grab', .4); f.held = true; f.tilt.kick(-k.dir * 420); A.sfx('squeak', .6, 1.3);
          A.add(new Container(), 'front', (_d, t) => { const q = clamp(t / .3); f.x = lerp(x0, x1, ease.io3(q)); f.y = lerp(y0, A.G, q) - 26 * Math.sin(q * Math.PI); if (q >= 1 || !f.alive) { f.held = false; f.drop('grab'); if (f.alive) { f.put('open', 3); A.hit(f, { dmg: 10, kind: 'thud', dir: -k.dir, kx: 260, stun: 1, stop: .05 }); f.tilt.kick(-k.dir * 300); } return false; } return; });
        }],
        [.44, k => { k.A.word('¡Olé!', k.a.x, k.a.y - 270, { size: 76, color: 0xf0a07a }); k.A.sfx('crowd', .55, 1.1); k.A.sfx('clap', .7); }],
      ],
      dodge(k, _x, s) { if (!s || s.mine) return; const A = k.A, f = A.live.filter(o => (o.x - s.x) * Math.sign(s.vx) > 40).sort((p, q) => Math.abs(p.x - s.x) - Math.abs(q.x - s.x))[0]; s.mine = true; s.t = 0; s.dmg = 14; (s.d as any).g = 0; (s.d as any).blow = { kind: 'ball', kx: 220 }; const v = 1100, tx = f ? f.x - s.x : Math.sign(s.vx) * 500, ty = f ? f.y - 100 - s.y : -40, d = Math.hypot(tx, ty) || 1; s.vx = tx / d * v; s.vy = ty / d * v; A.sfx('whoosh', .7, 1.4); },
    },
    {
      name: 'Siesta', cd: 14, T: 1.75, cancel: .34, grav: 1, text: 'Monta l’amaca e recupera Pazienza. Le Z che escono dal cappello addormentano chi è vicino: il primo colpo su chi dorme fa molto più male.',
      icon: g => { g.moveTo(-36, -6).quadraticCurveTo(0, 40, 36, -6).stroke({ color: CREAM, width: 8, cap: 'round' }); L(g, [[-24, 8], [24, 8]], 4, DIM); zed(g, 8, -20, 9, YEL, 5); zed(g, 26, -31, 5, YEL, 3.4); },
      start(k) {
        k.vx = 0; const A = k.A, a = k.a, d = k.dir, h = piece('bardal', 'hammock', 1.12), pl = [-1, 1].map(s => { const q = piece('bardal', 'net', .78); q.position.set(s * 180, 0); return q; }), hat = piece('bardal', 'hat', .8), c = new Container(), hc = new Container(), x = a.x, y = a.y; c.addChild(...pl); c.position.set(x, y); A.above(c); hc.addChild(h, hat); hc.position.set(x, y); hat.visible = false; const out = () => (k.d.end ? clamp((A.t - k.d.end) / .22) : 0);
        A.add(c, 'back', () => { const e = ease.outBack(clamp(k.t / .16), 1.4) * (1 - ease.in3(out())); pl.forEach(q => { q.y = 270 * (1 - e); }); return out() < 1; });
        A.add(hc, 'front', (_d, t) => { const o = out(), e = ease.outBack(clamp((t - .05) / .18), 1.3) * (1 - ease.in3(o)), s = k.d.end ? 0 : Math.sin((t - .3) * 3.6) * 7 * clamp((t - .3) * 3); h.position.set(s * 1.4, -132 + 5 * Math.abs(Math.sin(t * 3.6))); h.scale.y = Math.abs(h.scale.x) * e; h.alpha = clamp(e); const q = a.at('head', [788, 200]); hat.visible = t > .28; hat.position.set(q.x + (a.view.x - x), q.y + (a.view.y - y) - 260 * (1 - ease.outBounce(clamp((t - .28) / .28))) - 200 * o); hat.rotation = -d * (1.25 - .25 * clamp((t - .28) / .28)) + o * 4 * d; hat.alpha = 1 - o; return o < 1; });
      },
      end(k) { k.d.end = k.A.t; },
      clip(p, c, k) {
        base(p, c); const t = c.t, q = ease.io3(clamp(t / .24)), o = smooth((t - 1.55) / .2), w = q * (1 - o), s = Math.sin((t - .3) * 3.6) * 5 * clamp((t - .3) * 3); p.air = w > .1 ? 1 : p.air; p.rot = (-84 + s) * w; p.y = lerp(p.y, -54, w) - 70 * Math.sin(Math.PI * clamp(t / .24)) - 40 * Math.sin(Math.PI * clamp((t - 1.55) / .2)); p.x = lerp(p.x, 12, w); p.yaw = -12 * w; p.tor = lerp(p.tor, 16, w); p.head = lerp(p.head, 14, w) + Math.sin(t * 3.6) * 2 * w; arm(p, 'F', 24, 96, 150, w); arm(p, 'N', -58 - s, -76 - s * 2, -80, w); foot(p, 'F', 18, -8, -10, w); foot(p, 'N', -4, 0, 14, w); void k;
      },
      at: [
        ...[.5, .8, 1.1, 1.4].map((t): [number, (k: Cast) => void] => [t, k => k.kit.heal(4)]),
        ...[.42, .7, .98].map((t, i): [number, (k: Cast) => void] => [t, k => {   // una Z che cerca un bersaglio sveglio
          const A = k.A, a = k.a, g = new Graphics(), F = A.near(a.x, 640).filter(f => !f.has('sleep')), f = F.find(o => !((o as any).zz > A.t)) ?? F[0], x0 = a.x - k.dir * 60, y0 = a.y - 190; zed(g, 0, 0, 15, YEL, 7); if (f) (f as any).zz = A.t + 1; A.sfx('hush', .3, 1.3 + i * .15);
          A.add(g, 'front', (_d, u) => { const q = clamp(u / .75), tx = f ? f.x : x0 + (i - 1) * 90, ty = f ? f.y - 210 : y0 - 160; g.position.set(lerp(x0, tx, smooth(q)) + Math.sin(u * 9) * 12, lerp(y0, ty, q) - 150 * Math.sin(q * Math.PI)); g.rotation = Math.sin(u * 7) * .3; g.scale.set(.5 + .8 * q); g.alpha = 1 - smooth((q - .85) / .15); if (q >= 1) { if (f?.alive) { f.put('sleep', 2.6); A.sfx('chime', .4, .7); } return false; } return; });
        }]),
      ],
    },
    {
      name: 'Punto de oro', cd: 80, T: 4.3, cancel: 4.1, safe: [0, 4.4], grav: 0, text: 'Si gioca il punto decisivo: otto colpi sempre più veloci, poi lo smash «por tres» che esce dal campo.',
      icon: g => { star(g, 0, 0, 38, 12, 0x8a5a2c, .8); O(g, 0, 0, 22, 0, GOLD); L(g, [[-15, -15], [-3, 0], [-13, 16]], 4, YL); L(g, [[15, -15], [3, 0], [13, 16]], 4, YL); },
      start(k) {
        const A = k.A, a = k.a, F = A.near(a.x, 860), m = F.find(f => (f.x - a.x) * k.dir > -40) ?? F[0], cx = clamp(m ? (m.x + a.x) / 2 : a.x + k.dir * 200, A.bounds[0] + 520, A.bounds[1] - 520); if (m && (m.x - a.x) * k.dir < 0) { k.dir = -k.dir; a.look(k.dir); } k.vx = 0; k.d.cx = cx; k.d.m = m; k.d.rest = F.filter(f => f !== m); k.d.n = 0; A.dark(.55, 4.1, 0x10140f); A.look(cx, 1.08, 4.2); court(k, cx, 4.2); A.sfx('crowd', .5); if (m) { m.put('grab', 3.2); m.held = true; } for (const f of k.d.rest as Foe[]) f.put('grab', 3);
        const ball = ballArt(true), tr: P2[] = [], g = new Graphics(); k.d.ball = ball; A.add(g, 'back', (dt, t) => { g.clear(); if (dt > 0 && ball.visible) { tr.push({ x: ball.x, y: ball.y }); if (tr.length > 15) tr.shift(); } if (ball.visible) band(g, curve(tr, 3), u => 13 * Math.pow(u, .7), GOLD, .5), band(g, curve(tr.slice(5), 3), u => 6 * Math.pow(u, .7), YL, .9); return t < 4.1; });
        A.add(ball, 'front', (_d, t) => { const p = goldBall(k, t); ball.visible = !!p; if (p) { ball.position.set(p.x, p.y); ball.rotation = t * 20; ball.scale.set(1.25); } return t < 4.1; });
      },
      clip(p, c) {
        base(p, c); const t = c.t, b: any = {}; for (const n of KEYS) b[n] = (p as any)[n]; if (t < .3) return;
        if (t < 2.4) { let i = 0; while (i < RALLY && t >= beat(i)) i++; const i1 = Math.min(i, RALLY - 1), t0 = i ? beat(i - 1) : .3, t1 = beat(i1), u = i < RALLY ? clamp((t - t0) / (t1 - t0)) : 0, S = STROKE[ORDER[i1]], P = STROKE[ORDER[Math.max(0, i - 1)]]; if (i > 0) mixTo(p, P[1], 1 - smooth(u / .4), b); mixTo(p, S[0], smooth((u - .05) / .5) * (i < RALLY ? 1 : 0), b); const s = i < RALLY ? ease.in3(clamp((u - .66) / .34)) : 0; mixTo(p, S[1], s, b); if (i > 0 && u < .25) mixTo(p, P[1], 1 - u / .25, b); p.armFz = ORDER[i1] === 2 && u > .1 && u < .72 ? -1 : 1; p.sx = 1 + .05 * s; if (S[1].air && s > .4) p.air = 1; return; }
        porTres(p, t); p.armFz = t > 2.94 && t < 3.3 ? 1 : t > 2.45 && t < 2.94 ? -1 : 0; if (t > 2.55 && t < 3.25) p.air = 1;
      },
      tick(k) {
        const A = k.A, a = k.a, t = k.t, cx = k.d.cx as number, m = k.d.m as Foe | undefined; k.vx = clamp((cx - k.dir * 210 - a.x) * 10, -1000, 1000); if (t < 2.5) k.vy = a.y < A.G - 2 ? 700 : 0; else if (t < 2.78) k.vy = -1050 * (1 - (t - 2.5) / .3); else if (t < 3.0) { k.vy = -20; } else k.vy = a.grounded ? 0 : 1500;
        if (t > 2.5 && t < 3) k.vx = k.dir * 260; if (m?.held) { m.x += (cx + k.dir * 190 - m.x) * .1; m.y += (A.G - m.y) * .12; m.vx = m.vy = 0; }
      },
      at: [
        ...Array.from({ length: RALLY }, (_, i): [number, (k: Cast) => void] => [beat(i), k => { const A = k.A, h = k.pt('hF', RK); k.d.hit = { x: h.x, y: h.y }; A.sfx('ball', .8, .95 + i * .05); A.impact(h.x, h.y, 'ball', .2, k.dir); A.smear(() => k.pt('hF', RK), .1, { tint: GOLD, w: 22 }); if (i === 3) A.word('¡Gran willy!', k.a.x, k.a.y - 270, { size: 50, color: YEL }); }]),
        ...Array.from({ length: RALLY }, (_, i): [number, (k: Cast) => void] => [beat(i) + .055, k => { const m = k.d.m as Foe | undefined; if (m?.alive) k.A.hit(m, { dmg: 7, kind: 'ball', kx: 0, stop: .02 }); if (i % 2) for (const f of k.d.rest as Foe[]) if (Math.abs(f.x - k.d.cx) < 560) k.A.hit(f, { dmg: 6, kind: 'ball', kx: 30, quiet: true }); }]),
        [2.5, k => { k.A.sfx('jump', 1, .8); k.a.kick(3); k.A.fx.dust(k.a.x, k.a.y, 0, 7, 1.3); k.A.dark(.8, .9, 0x10140f); k.A.look(k.d.cx - k.dir * 60, 1.3, 1, null); }],
        [2.78, k => { k.A.slow(.35, .3); k.A.sfx('inhale', .7, 1.1); }],
        [2.985, k => {
          const A = k.A, h = k.pt('hF', RK); k.d.smash = { x: h.x, y: h.y }; A.sfx('ball', 1, .7); A.sfx('boom', .7, 1.4); A.impact(h.x, h.y, 'ball', 1, k.dir); A.flashScreen(YL, .35); A.smear(() => k.pt('hF', RK), .16, { tint: GOLD, w: 40, life: .15 });
        }],
        [3.05, k => { const A = k.A, m = k.d.m as Foe | undefined; if (m) { m.held = false; m.drop('grab'); A.hit(m, { dmg: 45, kind: 'ball', dir: k.dir, kx: 620, ky: -520, stun: 1.4, stop: .2, crit: true }); } for (const f of k.d.rest as Foe[]) { f.drop('grab'); if (Math.abs(f.x - k.d.cx) < 560) A.hit(f, { dmg: 40, kind: 'ball', kx: 260, ky: -380, stun: 1, quiet: true }); } A.shake(.7); }],
        [3.2, k => { k.d.crack = { x: k.d.cx + k.dir * 470, y: k.A.G - 280 }; k.A.sfx('glass', 1); k.A.sfx('crowd', 1); k.A.word('¡Por tres!', k.d.cx, k.A.G - 520, { size: 150, color: GOLD, T: 1.1 }); for (let i = 0; i < 16; i++) k.A.fx.emit({ tex: shapes().shard, x: k.d.crack.x, y: k.d.crack.y, vx: k.A.rnd(-300, 300), vy: k.A.rnd(-500, 60), g: 1300, life: k.A.rnd(.5, 1), r: i, vr: k.A.rnd(-9, 9), s0: k.A.rnd(.1, .26), s1: .04, tint: 0xe8f0ea }); }],
      ],
      end(k) { const m = k.d.m as Foe | undefined; if (m) { m.held = false; m.drop('grab'); } for (const f of (k.d.rest ?? []) as Foe[]) f.drop('grab'); },
    },
  ],
  plan(k) { const a = k.a, n = k.A.near(a.x, 700).length; if (!n) return -1; const r = k.m.ball as Rally | null; if (r?.mode === 'back' && Math.hypot(r.s.x - a.x, r.s.y - a.y + 132) < 170) return 0; if (k.ready(3)) return 3; if (k.ready(0) && !r) return 0; if (k.ready(1) && !r && k.A.near(a.x, 300).length) return 1; if (k.ready(2) && !r && k.hp < 80) return 2; return -1; },
};
/** ordine dei colpi nello scambio */
const ORDER = [0, 1, 0, 3, 2, 1, 0, 2];
const NH: [number, number] = [687, 372], NE: [number, number] = [684, 342];
/** la palla d'oro: racchetta → bersaglio → vetro → racchetta, a ogni giro più in fretta */
function goldBall(k: Cast, t: number): P2 | null {
  const A = k.A, a = k.a, d = k.dir, cx = k.d.cx as number, T: P2 = { x: cx + d * 176, y: A.G - 112 }, W: P2 = { x: cx + d * 462, y: A.G - 250 }, R: P2 = { x: a.x + d * 66, y: a.y - 120 }; const bez = (p: P2, q: P2, h: number, u: number): P2 => ({ x: lerp(p.x, q.x, u), y: lerp(p.y, q.y, u) - h * Math.sin(u * Math.PI) });
  if (t < beat(0)) { const u = clamp((t - .2) / (beat(0) - .2)); return bez({ x: cx, y: A.G - 640 }, R, 0, ease.in2(u)); }
  let i = 0; while (i < RALLY && t >= beat(i)) i++; if (i < RALLY) { const t0 = beat(i - 1), t1 = beat(i), h = (k.d.hit as P2) ?? R, u = t - t0, D = t1 - t0, a1 = .055, a2 = Math.min(.14, D * .45); return u < a1 ? bez(h, T, 0, u / a1) : u < a2 ? bez(T, W, 10, (u - a1) / (a2 - a1)) : bez(W, R, 130 - i * 10, (u - a2) / (D - a2)); }
  if (t < 2.985) { const h = (k.d.hit as P2) ?? R, u = t - beat(RALLY - 1); if (u < .055) return bez(h, T, 0, u / .055); const v = clamp((u - .055) / (2.985 - beat(RALLY - 1) - .055)); return bez(T, { x: a.x + d * 74, y: a.y - 236 }, 320, v); }
  if (t < 3.05) return bez(k.d.smash ?? R, T, 0, (t - 2.985) / .065); if (t < 3.2) return bez(T, { x: W.x, y: W.y - 30 }, 0, (t - 3.05) / .15); const u = (t - 3.2) / .7; return u < 1 ? { x: lerp(W.x, W.x - d * 900, u), y: W.y - 30 - 1500 * u + 500 * u * u } : null;
}
const porTres = anim([
  [2.4, { yaw: -20, y: 40, tor: 18, hip: 8, aF0: -40, aF1: -60, aF2: -80, aN0: 40, aN1: 80, sy: .92, sx: 1.05, fFx: 34, fNx: -34 }],
  [2.56, { yaw: -28, y: 0, tor: -10, hip: -8, head: -16, aN0: 128, aN1: 150, aN2: 152, aF0: 150, aF1: 210, aF2: 240, sy: 1.1, sx: .95, fFx: 22, fFy: -20, fNx: -20, fNy: -30, fNr: 60, fFr: 40 }, OUT],
  [2.9, { yaw: -40, tor: -24, hip: -14, head: -18, rot: -10, aN0: 136, aN1: 156, aF0: 186, aF1: 262, aF2: 300, fFx: 30, fFy: -44, fNx: -40, fNy: -64, fNr: 100, sy: 1.04, sx: .98 }],
  [2.98, { yaw: 30, tor: 30, hip: 16, head: 6, rot: 12, aN0: 20, aN1: 70, aN2: 80, aF0: 134, aF1: 112, aF2: 92, sy: 1.08, sx: .95, fFy: -20, fNx: -30, fNr: 60 }, SNAP],
  [3.1, { yaw: 54, tor: 40, rot: 16, aF0: 62, aF1: 40, aF2: 60 }, OUT],
  [3.3, { yaw: 40, y: 34, tor: 24, rot: 0, hip: 8, head: -4, aF0: 66, aF1: 70, aF2: 104, fFx: 50, fFy: 0, fFr: 0, fNx: -46, fNy: 0, fNr: 24, sx: 1.04, sy: .95 }, IN],
  [3.6, { yaw: -26, y: -6, tor: -12, head: -16, aN0: 10, aN1: 60, aF0: 150, aF1: 172, aF2: 180, fFx: 24, fNx: -18, sx: 1, sy: 1 }, BACK],
  [4.08, { yaw: -26, aF0: 154, aF1: 176, tor: -13 }],
  [4.3, { yaw: null, y: null, tor: null, hip: null, head: null, aN0: null, aN1: null, aN2: null, aF0: null, aF1: null, aF2: null, fFx: null, fNx: null, fNr: null }],
]);

