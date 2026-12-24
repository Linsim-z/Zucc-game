import { Container, Graphics, Sprite } from 'pixi.js';
import type { Cast, Kit, KitDef } from '../../combat/kit';
import type { Foe } from '../../combat/foe';
import { TAU, clamp, ease, lerp, rng, smooth, track } from '../../engine/math';
import { shapes } from '../../fx/fx';
import { P2, band, curve, lightning, starburst } from '../../fx/strokes';
import { UI, txt } from '../../ui/ui';
import { foot } from '../clips';
import { IN, OUT, SNAP, anim, ready, win } from './anim';
import { piece } from './art';
import { A as Arc, CREAM, DIM, F, GOLD, INK, L } from './icons';

/**
 * FRAIVA, forza bruta. Verbo: SCARAVENTA. Le braccia restano conserte dall'inizio alla fine: per i bersagli qualunque basta la
 * corrente. Ogni colpo, dato o preso, carica la batteria; a cento per cento la prossima abilità vale una volta e mezza.
 */
const AMB = 0xffc46b, FIRE = 0xe0903c, PALE = 0xfff0cf, DARK = 0x2b2730, CREAMY = 0xe9dcc8, RED = 0xc05a4c, OKAY = 0xc6d58e;
const seedAt = (t: number, k = 24) => Math.floor(t * k) * 7 + 3;
const spark = (k: Kit, x: number, y: number, n: number, v = 1) => { k.A.fx.sparks(x, y, n, AMB, v); k.A.fx.emit({ tex: shapes().bolt, x, y, life: .14, r: k.A.rnd(-3, 3), s0: .5 * v, s1: .2, tint: PALE, hold: .7 }); };
const charge = (k: Kit, n: number) => { const was = k.m.b; k.m.b = Math.min(100, k.m.b + n); if (was < 100 && k.m.b >= 100) { k.A.sfx('zap', .6, 1.5); k.A.sfx('ready', .7, .8); } };
/** crepe nel pavimento, con la luce che ci passa sotto */
function cracks(k: Cast, x: number, R: number, T = 1.3) { const R0 = rng(Math.floor(x) + 5), C = Array.from({ length: 11 }, (_, i) => { const h = i / 11 * TAU + R0() * .5, p: P2[] = [{ x: 0, y: 0 }]; let r = 0; for (let j = 0; j < 4; j++) { r += R * (.18 + .16 * R0()); const v = h + (R0() - .5) * .5; p.push({ x: Math.cos(v) * r, y: Math.sin(v) * r * .16 + 7 }); } return p; }); k.A.paint(T, 'back', (g, q) => { g.position.set(x, k.A.G + 4); for (const p of C) { band(g, p, v => 7 * (1 - v), 0x100e12, 1 - smooth((q - .7) / .3)); band(g, p.map(v => ({ x: v.x, y: v.y + 2 })), v => 3 * (1 - v), AMB, .8 * (1 - smooth(q / .6))); } }); }

/** PROLUNGA: cavo vero, con nodi, peso e inerzia, fra la presa sulla schiena e la spina */
class Cable {
  private p: { x: number; y: number; ox: number; oy: number }[]; constructor(n: number, a: P2, private low: number) { this.p = Array.from({ length: n }, () => ({ x: a.x, y: a.y, ox: a.x, oy: a.y })); }
  step(dt: number, a: P2, b: P2, slack = 1.1) {
    const P = this.p, n = P.length - 1, L0 = Math.max(120, Math.hypot(b.x - a.x, b.y - a.y) * slack) / n, h = Math.min(dt, .02); for (const q of P) { const vx = (q.x - q.ox) * .93, vy = (q.y - q.oy) * .93; q.ox = q.x; q.oy = q.y; q.x += vx; q.y = Math.min(this.low, q.y + vy + 1500 * h * h); }
    for (let it = 0; it < 10; it++) { P[0].x = a.x; P[0].y = a.y; P[n].x = b.x; P[n].y = b.y; for (let i = 0; i < n; i++) { const u = P[i], v = P[i + 1], dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy) || 1, m = (d - L0) / d * .5; if (i > 0) { u.x += dx * m; u.y += dy * m; } if (i < n - 1) { v.x -= dx * m; v.y -= dy * m; } } } P[0].x = a.x; P[0].y = a.y; P[n].x = b.x; P[n].y = b.y;
  }
  get end() { const P = this.p, n = P.length; return Math.atan2(P[n - 1].y - P[n - 3].y, P[n - 1].x - P[n - 3].x); }
  draw(g: Graphics, pulse: number) { const q = curve(this.p, 3); band(g, q, () => 7, 0x100e12, 1); band(g, q, () => 5, DARK, 1); band(g, q.map(v => ({ x: v.x - 1, y: v.y - 2.4 })), () => 1.3, CREAMY, .7); if (pulse >= 0) for (let i = 0; i < 3; i++) { const u = (pulse * 3 + i / 3) % 1, v = q[Math.min(q.length - 1, Math.floor(u * q.length))]; g.circle(v.x, v.y, 9).fill({ color: FIRE, alpha: .5 }).circle(v.x, v.y, 5).fill(PALE); } }
}

/** braccio di corrente: dalla spalla vera a una mano dipinta */
const shoulder = (k: Cast, near: boolean) => k.pt('torso', near ? [1296, 694] : [1462, 706]);
function beam(g: Graphics, a: P2, b: P2, t: number, w = 24, al = 1) {
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 44 }, P = curve([a, { x: lerp(a.x, m.x, .6), y: lerp(a.y, m.y, .6) }, m, b], 5); band(g, P, v => w * (.5 + .5 * v), FIRE, .42 * al); band(g, P, v => w * .55 * (.5 + .5 * v), AMB, .55 * al); lightning(g, a, m, seedAt(t), 4, AMB, PALE, 20); lightning(g, m, b, seedAt(t) + 1, 5, AMB, PALE, 20);
}

const presa = anim([
  [.1, { tor: -14, hip: -8, head: 9, x: -14, y: 10, sy: .97, fNx: -44, fFx: 40 }, OUT], [.16, { tor: 13, hip: 10, head: -9, x: 24, y: 4, sy: 1, yaw: 8, fNx: -60, fNr: 24, fFx: 44 }, SNAP], [.28, { tor: 11, x: 20 }], [.37, { tor: -23, hip: -13, head: 12, x: -20, y: 15, yaw: -8, fNx: -52, fNr: 0, fFx: 52, fFr: -10 }, OUT], [.47, { tor: -26, y: 6, sy: 1.04, yaw: -24 }],
  [.56, { tor: 27, hip: 17, head: 10, x: 6, y: 19, sy: .93, yaw: -40, fNx: -58, fFx: 58, fFr: 0 }, SNAP], [.76, { tor: 23, y: 16, sy: .96 }], [1.12, { tor: null, hip: null, head: null, x: null, y: null, yaw: null, sy: 1, fNx: null, fNr: null, fFx: null, fFr: null }],
]);
const carica = anim([
  [.09, { tor: -10, hip: -7, head: 8, x: -18, y: 14, yaw: 12, sy: .95, fNx: -40, fFx: 44, fFy: -26, fFr: -14 }, OUT], [.15, { fFx: 30, fFy: 0, fFr: 0, tor: 8, x: -10 }, IN], [.2, { tor: 17, hip: 13, head: 8, x: 12, y: 8, yaw: 24, sy: 1 }, SNAP], [.72, { tor: 19, hip: 14 }], [.78, { tor: -12, hip: -6, head: -9, x: -10, y: 4, yaw: 6, sy: 1.03, fNx: -60, fNy: 0, fNr: 18, fFx: 64, fFy: 0, fFr: -14 }, SNAP], [.92, { tor: -8, y: 8 }],
  [1.14, { tor: null, hip: null, head: null, x: null, y: null, yaw: null, sy: 1, fNx: null, fNr: null, fFx: null, fFr: null }],
]);
const LZ = .54, lockY = (G: number) => G - 352;
const NUM = [.5, .72, .91, 1.07, 1.2, 1.31, 1.4, 1.48, 1.55, 1.62, 1.68, 1.74, 1.8, 1.86], KEYS = [2.3, 2.44, 2.58, 2.72], OPEN = 2.86, UP = 2.98, SLAM = 3.2;
const bruta = anim([
  [.12, { yaw: -30, tor: 3, head: 18 }, OUT], [.26, { tor: -3, head: -18 }], [.4, { yaw: 0, tor: -4, head: 0, y: 4, fNx: -48, fFx: 46 }, OUT], [1.9, { tor: -5 }], [2.08, { tor: -2, head: 14, yaw: 4 }, OUT], [2.22, { head: 9 }], [2.28, { tor: 6, head: 4, x: 8 }], [2.8, { tor: 5 }], [UP + .1, { tor: -21, hip: -12, head: -4, x: -14, y: -6, sy: 1.05, yaw: -10 }, OUT],
  [SLAM, { tor: 25, hip: 16, head: 10, x: 16, y: 20, sy: .92, yaw: -20, fNx: -62, fFx: 60 }, SNAP], [SLAM + .28, { tor: 20, y: 15, sy: .97 }], [3.95, { tor: null, hip: null, head: null, x: null, y: null, yaw: null, sy: 1, fNx: null, fFx: null }],
]);

/** catena tesa fra due punti: maglie di fronte e di taglio, alternate */
function chain(g: Graphics, a: P2, b: P2, q = 1) { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.floor(d / 21), h = Math.atan2(b.y - a.y, b.x - a.x), c = Math.cos(h), s = Math.sin(h); for (let i = 0; i < n * q; i++) { const x = lerp(a.x, b.x, (i + .5) / n), y = lerp(a.y, b.y, (i + .5) / n) + 9 * Math.sin((i + .5) / n * Math.PI), w = i % 2 ? 4.5 : 10, p: number[] = []; for (let j = 0; j < 12; j++) { const v = j / 12 * TAU, u = Math.cos(v) * 16, e = Math.sin(v) * w; p.push(x + u * c - e * s, y + u * s + e * c); } if (i % 2) g.poly(p).fill(0x5b5460); else g.poly(p).stroke({ color: 0x17151a, width: 10 }).poly(p).stroke({ color: 0x7a7280, width: 6 }).poly(p.slice(12, 20), false).stroke({ color: CREAMY, width: 2 }); } }

/** la super: lucchetto, pugni, 1234 */
function vault(k: Cast) {
  const A = k.A, K = k.kit, d = k.dir, cx = k.d.cx as number, y0 = lockY(A.G), Z = LZ, on = () => K.cast === k; const c = new Container(), arc = piece('fraiva', 'shackle', Z), body = piece('fraiva', 'lock', Z), lit = new Graphics(), num = txt('----', { font: UI, bold: true, size: 72, color: AMB, anchor: [.5, .5], spacing: 12 }), chains = new Graphics(); c.addChild(arc, body, lit, num); num.position.set(4, -141 * Z); num.scale.set(Z * 1.18); k.d.code = '----'; k.d.jolt = 0; let shown = '----', tint = AMB;
  A.add(chains, 'front', () => { if (!on() || k.t > SLAM) return false; const q = ease.out3(clamp((k.t - .1) / .24)), o = smooth((k.t - OPEN) / .12); chains.clear(); chains.alpha = 1 - o; const w2 = (k.d.w as number) + 90 - 40 * q; for (const u of [-1, 1]) chain(chains, { x: cx + u * 96, y: y0 + 128 }, { x: cx + u * w2, y: A.G - 112 }, clamp(q * 2 - 1)); chain(chains, { x: cx - w2, y: A.G - 116 }, { x: cx + w2, y: A.G - 116 }, q); chain(chains, { x: cx + w2, y: A.G - 56 }, { x: cx - w2, y: A.G - 56 }, q); chains.y = 140 * o; });
  A.add(c, 'front', dt => {
    if (!on()) return false; const t = k.t; if (t > SLAM) return false; const f = clamp((t - .24) / .14), j = k.d.jolt = Math.max(0, k.d.jolt - dt * 9), o = ease.outBack(clamp((t - OPEN) / .16)); c.position.set(cx + d * 9 * j * Math.sin(t * 90), y0 - 620 * (1 - ease.in2(f)) + (t < .5 ? -14 * Math.sin(clamp((t - .38) / .12) * Math.PI) : 0)); c.rotation = d * .05 * j * Math.sin(t * 47); c.visible = t > .24; arc.position.set(-130 * Z, (-262 - 30 * o) * Z); arc.rotation = -.42 * o; body.tint = 0xffffff;
    const code = k.d.code as string, tn = t > OPEN ? OKAY : t > 1.94 && t < KEYS[0] ? RED : AMB; if (code !== shown || tn !== tint) { shown = code; tint = tn; num.text = code; num.style.fill = tn; } num.alpha = t > 1.94 && t < KEYS[0] ? (Math.sin(t * 34) > 0 ? 1 : .25) : 1;
    lit.clear(); KEYS.forEach((v, i) => { if (t > v && t < v + .13) { const x = (-104 + (i % 3) * 104) * Z, y = (-20 + Math.floor(i / 3) * 78) * Z; lit.poly([x - 23, y - 16, x + 23, y - 16, x + 24, y + 15, x - 23, y + 16]).fill({ color: AMB, alpha: .75 }); } }); if (o > 0) for (let i = 0; i < 7; i++) { const h = -Math.PI / 2 + (i - 3) * .3 + .05 * Math.sin(t * 20 + i), r = 240 * o; lit.poly([0, -262 * Z, Math.cos(h - .06) * r, -262 * Z + Math.sin(h - .06) * r, Math.cos(h + .06) * r, -262 * Z + Math.sin(h + .06) * r]).fill({ color: AMB, alpha: .5 * o }); }
  });
  // due braccia di corrente
  const hands = [0, 1].map(i => { const g = new Graphics(), s = piece('fraiva', 'fist', .5), box = new Container(); box.addChild(g, s); A.add(box, 'front', () => { const t = k.t; if (!on()) return false; const a = smooth((t - .3) / .15) * (1 - smooth((t - SLAM - .24) / .2)); if (a <= 0) { box.visible = false; return t < SLAM + .5; } box.visible = true; box.alpha = a; const sh = shoulder(k, i === 0); g.clear();
      let h = { x: sh.x + d * (64 - 46 * i), y: sh.y - 96 - 18 * i + 7 * Math.sin(t * 5 + i * 2) }, an = d > 0 ? -.5 : Math.PI + .5, z = .5; const mine = NUM.filter((_, n) => n % 2 === i); let u = 0, tg = mine[0]; for (const m of mine) { const w = track([[m - .085, 0], [m, 1], [m + .045, 1], [m + .16, 0]], t); if (w > u) { u = w; tg = m; } } const n = NUM.indexOf(tg), R = rng(n + 4), aim = { x: cx - d * (104 - 50 * R()), y: y0 + (R() - .3) * 130 };
      if (t < 2) { const v = ease.in2(u); h = { x: lerp(h.x, aim.x, v), y: lerp(h.y, aim.y, v) }; an = lerp(d > 0 ? -.5 : Math.PI + .5, d > 0 ? 0 : Math.PI, u); }
      const wait = t > 2 && t < UP - .04; if (wait && i === 1) { box.alpha = a * (1 - smooth((t - 2) / .12)); } if (t > UP - .06) { const q = clamp((t - UP + .06) / .16), v = ease.in3(clamp((t - SLAM + .07) / .07)), top = { x: lerp(sh.x + d * 30, cx, .8) + (i ? 40 : -40) * (1 - v * .4), y: A.G - 800 }; h = { x: lerp(h.x, top.x, ease.out3(q)), y: lerp(lerp(h.y, top.y, ease.out3(q)), A.G - 70, v) }; an = Math.PI / 2 * (d > 0 ? 1 : 1); z = lerp(.5, .82, ease.out3(q)); }
      if (wait && i === 0) { s.visible = false; } else s.visible = true; s.rotation = an; s.scale.set(z / 2, d * z / 2); const L0 = 214 * z; s.position.set(h.x - Math.cos(an) * L0, h.y - Math.sin(an) * L0); if (s.visible) { beam(g, sh, { x: s.x - Math.cos(an) * 60 * z, y: s.y - Math.sin(an) * 60 * z }, t, 30 * z * 1.6, 1); if (u > .3 && t < 2) { const e = s.x, l = s.y; g.poly([e - d * 170, l - 6, e + d * 20, l - 40, e + d * 20, l + 40]).fill({ color: AMB, alpha: .3 * u }); } } }); return box; }); void hands;
  // l'indice, con calma
  const ig = new Graphics(), is = piece('fraiva', 'index', .5), ib = new Container(); ib.addChild(ig, is); A.add(ib, 'front', () => { const t = k.t; if (!on() || t > UP) return false; ib.visible = t > 2.08; if (!ib.visible) return; const n = KEYS.findIndex(v => t < v + .07), i = n < 0 ? 3 : n, prev = Math.max(0, i - 1), key = (j: number) => ({ x: cx + (-104 + (j % 3) * 104) * Z, y: y0 + (-20 + Math.floor(j / 3) * 78) * Z }), q = ease.io3(clamp((t - (i ? KEYS[prev] + .07 : 2.12)) / .09)), p0 = i ? key(prev) : { x: cx - d * 260, y: y0 - 60 }, p1 = key(i), tap = win(t, KEYS[i] - .03, KEYS[i] + .03, .035), x = lerp(p0.x, p1.x, q) - d * (26 - 26 * tap), y = lerp(p0.y, p1.y, q); ib.alpha = smooth((t - 2.08) / .1) * (1 - smooth((t - UP + .12) / .1)); const an = d > 0 ? .1 : Math.PI - .1; is.rotation = an; is.scale.set(.25, d * .25); is.position.set(x - Math.cos(an) * 118, y - Math.sin(an) * 118 + 20); ig.clear(); beam(ig, shoulder(k, true), { x: is.x - Math.cos(an) * 30, y: is.y }, t, 34); });
}

export const FRAIVA: KitDef = {
  id: 'fraiva', verb: 'scaraventa', accent: AMB, line: 'la password è sempre quella', rule: 'Batteria', ruleText: 'Ogni colpo dato o preso carica la batteria. A cento per cento la prossima abilità fa metà danno in più e stordisce.',
  init(k) { k.m.b = 0; k.m.v = 0; k.m.at = 0; k.m.full = false; },
  cast(k, i) { if (i === 3) { k.m.full = false; return; } k.m.full = k.m.b >= 100; if (!k.m.full) return; k.m.b = 0; k.A.word('Carica piena!', k.a.x, k.a.y - 348, { size: 56, color: PALE, T: .8 }); k.A.sfx('zap', 1, .8); spark(k, k.a.x, k.a.y - 130, 14, 1.4); k.A.paint(.35, 'back', (g, q) => { g.position.set(k.a.x, k.a.y - 110); starburst(g, 90 + 120 * ease.out3(q), 14, 5, AMB, .7 * (1 - q), .6); }); },
  power(k) { if (!k.m.full || k.cast?.i === 3) return 1; k.wasCrit = true; return 1.5; },
  landed(k, f, n) { if (k.cast?.i !== 3 && !k.m.full) charge(k, 4 + n * .72); if (k.m.full && k.cast?.i !== 3) f.put('stun', .6); },
  guard(k, dmg) { charge(k, 18); const v = k.cast?.i === 1 ? dmg * .4 : dmg; spark(k, k.a.x, k.a.y - 120, 6); return v; },
  aura(g, k, t) { if (k.m.b < 100) return; const a = k.a, s = seedAt(t, 13); for (let i = 0; i < 3; i++) { const R = rng(s + i * 31), h = R() * TAU, w = h + .7 + R(); const p = (v: number) => ({ x: a.x + Math.cos(v) * 88, y: a.y - 118 + Math.sin(v) * 108 }); if (R() < .75) lightning(g, p(h), p(w), s + i, 3.4, AMB, PALE, 18); } g.ellipse(a.x, k.A.floor(a.x, a.y - 4, 9e3) + 3, 92 + 8 * Math.sin(t * 9), 12).fill({ color: AMB, alpha: .16 }); },
  meter(g, k, t) { const dt = clamp(t - k.m.at, 0, .05); k.m.at = t; k.m.v += (k.m.b - k.m.v) * Math.min(1, dt * 10); const v = k.m.v / 100, full = k.m.b >= 100, on = full ? .75 + .25 * Math.sin(t * 12) : 1; g.roundRect(6, 6, 122, 32, 5).stroke({ color: full ? AMB : CREAM, width: 3.4 }).rect(130, 14, 7, 16).fill(full ? AMB : CREAM); for (let i = 0; i < 5; i++) { const q = clamp(v * 5 - i); g.rect(12 + i * 22.6, 12, 19.6, 20).fill({ color: DIM, alpha: .5 }); if (q > .02) g.rect(12 + i * 22.6, 12, 19.6 * q, 20).fill({ color: full ? PALE : AMB, alpha: on }); } if (full) g.poly([158, 4, 146, 25, 156, 25, 151, 42, 168, 19, 158, 19, 164, 4]).fill(AMB); },
  skills: [
    {
      name: 'Presa di corrente', cd: 6, T: 1.14, cancel: .8, grav: .6, aim: 420, text: 'La spina parte dalla schiena, si attacca al primo bersaglio e lo scaraventa dall’altra parte. Tieni premuto avanti per sbatterlo davanti.',
      icon: g => { F(g, [[-14, -16], [-6, -24], [18, -24], [24, -18], [24, 18], [18, 24], [-6, 24], [-14, 16]], CREAM); for (const y of [-13, 0, 13]) F(g, [[24, y - 2.6], [36, y - 2.6], [38, y], [36, y + 2.6], [24, y + 2.6]], GOLD); L(g, [[-14, 0], [-24, 2], [-28, 14], [-20, 26], [-32, 33]], 5, CREAM); F(g, [[8, -14], [-2, 2], [5, 2], [0, 15], [14, -3], [7, -3]], INK); },
      start(k) { const A = k.A, a = k.a, f = A.near(a.x, 390, k.dir).filter(f => Math.abs(f.y - a.y) < 190)[0]; k.d.f = f; k.vx = 0; k.d.s = -1; const c = new Container(), g = new Graphics(), s = piece('fraiva', 'plug', .5), sock = () => k.pt('torso', [1262, 806]); c.addChild(g, s); const cab = new Cable(17, sock(), A.G - 5); k.d.hit0 = f ? { x: f.cx - k.dir * 26, y: f.cy } : { x: a.x + k.dir * 330, y: a.y - 16 }; const p: P2 = { ...sock() }; k.d.p = p; A.sfx('chain', .3, 1.7); let gone = 0;
        A.add(c, 'front', dt => { const live = k.kit.cast === k, S = sock(); if (live) plugAt(k, S); else gone += dt; const q = live ? smooth((k.t - .86) / .24) : smooth(gone / .14); if (q >= 1) return false; const e = { x: lerp(p.x, S.x, q), y: lerp(p.y, S.y, q) }; cab.step(dt, S, e, lerp(1.08, .8, q)); g.clear(); cab.draw(g, k.d.on && live && k.t < .62 ? k.t * 3 : -1); s.position.set(e.x, e.y); const h = k.d.f && k.t > .14 && k.t < .8 ? k.d.h ?? cab.end : cab.end; s.rotation = h; s.scale.set(.25 * (1 - q * .5), .25 * (1 - q * .5) * (Math.cos(h) < 0 ? -1 : 1)); if (k.d.on && live && k.t < .6) { const F = k.d.f as Foe; for (let i = 0; i < 2; i++) { const R = rng(seedAt(k.t) + i * 9); lightning(g, { x: F.cx + (R() - .5) * 90, y: F.cy + (R() - .5) * 150 }, { x: F.cx + (R() - .5) * 90, y: F.cy + (R() - .5) * 150 }, seedAt(k.t) + i, 3.2, AMB, PALE, 16); } } });
      },
      clip(p, c) { ready(p, c, 0); presa(p, c.t); if (c.t > .17 && c.t < .3) p.x += 2 * Math.sin(c.t * 120); },
      tick(k) { const f = k.d.f as Foe | undefined; if (!f || !k.d.on || k.d.off) return; const p = k.d.p as P2, q = clamp((k.t - .32) / .24); f.vx = f.vy = 0; f.x = p.x + k.dir * 26 * (1 - q); f.y = p.y + 98; f.tilt.v = 0; f.tilt.x = k.t < .32 ? 5 * Math.sin(k.t * 110) : f.tilt.x * .8; f.spin = -k.dir * (k.d.s < 0 ? 172 : 60) * ease.in2(q) * (k.d.s > 0 ? 1 - ease.in2(clamp(q * 2 - 1)) * 2 : 1); if (Math.floor(k.t * 24) !== k.d.z) { k.d.z = Math.floor(k.t * 24); if (k.t < .56) spark(k.kit, f.cx + k.A.rnd(-34, 34), p.y + k.A.rnd(-60, 60), 1, .7); } },
      at: [
        [.1, k => k.A.sfx('whoosh', .7, 1.4)],
        [.16, k => { const A = k.A, f = k.d.f as Foe | undefined, q = k.d.hit0 as P2; if (!f || !f.alive) { spark(k.kit, q.x, q.y, 9); A.sfx('zap', .5, 1.3); for (const o of A.circle(q.x, q.y - 40, 92)) A.hit(o, { dmg: 8, kind: 'spark', dir: k.dir, kx: 120, ky: 0 }); return; } A.hit(f, { dmg: 8, kind: 'spark', dir: k.dir, kx: 0, ky: 0, at: q, stop: .07 }); if (!f.alive) return; f.drop('hang'); f.held = true; f.put('grab', 1.4); k.d.on = true; A.sfx('zap', 1, 1); A.sfx('snap', .5, .8); }],
        [.3, k => { k.d.s = k.kit.ax === k.dir ? 1 : -1; if (k.d.on) { k.A.sfx('whoosh', 1, .6); k.A.smear(() => k.t < .56 && k.kit.cast === k ? { x: k.d.p.x, y: k.d.p.y } : null, .4, { w: 26, tint: FIRE, core: PALE, life: .17, layer: 'mid' }); } }],
        [.56, k => {
          const A = k.A, f = k.d.f as Foe | undefined; if (!k.d.on || !f) return; k.d.off = true; f.held = false; f.drop('grab'); f.y = Math.min(f.y, A.G); f.x = clamp(f.x, A.bounds[0] + 60, A.bounds[1] - 60); const x = f.x, d = Math.sign(x - k.a.x) || k.dir; A.sfx('boom', .9, .9); A.sfx('zap', .8, .7); A.shake(.7); cracks(k, x, 150); for (const s of [-1, 1]) A.fx.dust(x + s * 40, A.G, s, 7, 1.5);
          if (f.alive) A.hit(f, { dmg: 24, kind: 'thud', dir: d, kx: 150, ky: -460, spin: 0, stun: .9, stop: .12, at: { x, y: A.G - 50 } }); A.paint(.42, 'front', (g, q, t) => { for (const s of [-1, 1]) lightning(g, { x: x + s * 20, y: A.G - 8 }, { x: x + s * (40 + 150 * ease.out3(q)), y: A.G - 10 }, seedAt(t) + s, 6 * (1 - q), AMB, PALE, 15); });
          A.box(x - 190, x + 190, A.G - 180, A.G + 10).filter(o => o !== f).forEach((o, i) => { A.paint(.22, 'front', (g, _q, t) => lightning(g, { x, y: A.G - 40 }, { x: o.cx, y: o.cy }, seedAt(t) + i, 5, AMB, PALE)); A.hit(o, { dmg: 10, kind: 'spark', x, kx: 260, ky: -220, stun: .4 }); });
        }],
      ],
      end(k) { const f = k.d.f as Foe | undefined; if (f && k.d.on && !k.d.off) { f.held = false; f.drop('grab'); } },
    },
    {
      name: 'Carica al 100%', cd: 8, T: 1.14, cancel: .9, grav: 1, text: 'Dall’uno al cento per cento in mezzo secondo di corsa: raccoglie chi trova e lo scarica tutto insieme. In corsa si prende meno della metà dei danni.',
      icon: g => { F(g, [[-36, 3], [-19, -20], [-6, -23], [-13, -9], [2, -9], [2, 15], [-13, 15], [-6, 29], [-19, 26]].map(([x, y]) => [-x - 2, y] as [number, number]), CREAM); for (const y of [-14, 3, 20]) L(g, [[-36, y], [-18 + (y === 3 ? 6 : 0), y]], 4.4, GOLD); g.circle(15, 3, 5).fill(INK); },
      start(k) { if (k.kit.ax) { k.dir = k.kit.ax; k.a.look(k.dir); } k.d.F = []; k.vx = 0; },
      clip(p, c) { ready(p, c, 0); const t = c.t, w = win(t, .18, .74, .05), h = (t - .18) * 29, s = Math.sin(h), z = Math.cos(h); carica(p, t); if (w > 0) { foot(p, 'N', 78 * s, -34 * Math.max(0, z), 46 * Math.max(0, -s) - 14 * Math.max(0, s), w); foot(p, 'F', -78 * s, -34 * Math.max(0, -z), 46 * Math.max(0, s) - 14 * Math.max(0, -s), w); p.y += (-9 * Math.abs(z) + 4) * w; p.x += 2.4 * Math.sin(t * 95) * w * clamp((t - .3) / .3); p.head += 3 * Math.sin(h * 2) * w; } },
      tick(k, dt) {
        const t = k.t, a = k.a, A = k.A, d = k.dir, F0 = k.d.F as Foe[]; k.vx = t < .1 ? -d * 40 : t < .19 ? 0 : t < .74 ? d * 1010 * smooth((t - .19) / .08) : t < .86 ? d * 260 : 0; if (t > .19 && t < .74) {
          for (const f of A.box(a.x - 20, a.x + d * 118, a.y - 200, a.y + 20)) if (!F0.includes(f)) { F0.push(f); f.held = true; f.put('grab', 1.2); A.sfx('squeak', .6, .8 + F0.length * .15); A.sfx('thud', .5, 1.2); f.squeeze(-3); spark(k.kit, f.cx, f.cy, 5); }
          F0.forEach((f, i) => { if (!f.alive) return; f.x = clamp(f.x + (a.x + d * (112 + i * 40) - f.x) * Math.min(1, dt * 40), A.bounds[0] + 50, A.bounds[1] - 50); f.y = Math.min(A.G, a.y); f.tilt.x = lerp(f.tilt.x, -d * (15 + 5 * i) + 4 * Math.sin(t * 60 + i), Math.min(1, dt * 24)); f.tilt.v = 0; }); const n = Math.floor(t * 46); if (n !== k.d.z) { k.d.z = n; if (n % 2) A.fx.dust(a.x - d * 40, a.y, -d, 2, 1); A.fx.emit({ tex: shapes().dot, x: a.x - d * A.rnd(10, 50), y: a.y - 3, vx: -d * A.rnd(60, 260), vy: -A.rnd(30, 240), g: 900, life: A.rnd(.2, .5), s0: .2, s1: .04, tint: n % 3 ? AMB : PALE }); }
        }
      },
      at: [
        [.1, k => { k.A.sfx('stamp', .5, .8); k.A.fx.dust(k.a.x - k.dir * 30, k.a.y, -k.dir, 5, 1); }],
        [.19, k => {
          const A = k.A, a = k.a, d = k.dir, x0 = a.x; A.sfx('fwoosh', .7, .6); A.sfx('zap', .6, .6); const t0 = txt('1%', { font: UI, bold: true, size: 58, color: PALE, anchor: [.5, .5], shadow: .9 }); let last = 1; A.add(t0, 'front', (_dt, t) => { const n = Math.max(1, Math.min(100, Math.round(1 + 99 * Math.pow(clamp(t / .54), 1.25)))); if (n !== last && (n === 100 || n - last > 2)) { last = n; t0.text = n + '%'; } t0.position.set(a.x, a.y - 288 - 44 * smooth((t - .5) / .08)); t0.scale.set(1 + .4 * win(t, .52, .74, .06) + .1 * n / 100); t0.alpha = 1 - smooth((t - .78) / .16); return t < .95 && (k.kit.cast === k || t > .54); });
          A.paint(.58, 'front', (g, _q, t) => { if (k.kit.cast !== k) return; const n = clamp(t / .54), x = a.x + d * 78, y = a.y - 108; for (let j = 0; j < 3; j++) { const r = 118 + j * 17 + 5 * Math.sin(t * 70 + j * 2), P: P2[] = []; for (let i = 0; i <= 14; i++) { const h = (i / 14 - .5) * 2.5; P.push({ x: x + d * (Math.cos(h) * r * .62 - 26 - j * 5), y: y + Math.sin(h) * r }); } band(g, P, v => (5 + 11 * n - j * 3) * Math.sin(v * Math.PI), [AMB, FIRE, PALE][j], (.35 + .6 * n) * smooth(t / .08)); } for (let i = 0; i < 1 + Math.floor(n * 3); i++) { const R = rng(seedAt(t) + i * 5), h = (R() - .5) * 2, u = (R() - .5) * 2; lightning(g, { x: x + d * Math.cos(h) * 66, y: y + Math.sin(h) * 118 }, { x: x + d * Math.cos(u) * 66, y: y + Math.sin(u) * 118 }, seedAt(t) + i, 3 + 2 * n, AMB, PALE, 20); } });
          // due strisce di fuoco sul pavimento, che si spengono da dietro
          A.paint(1.7, 'back', (g, q, t) => { const x1 = t < .56 ? a.x : k.d.x1 ?? a.x; k.d.x1 = x1; const n = Math.max(1, Math.floor(Math.abs(x1 - x0) / 26)); for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(x0, x1, u), o = clamp((u * .55 + .62 - q) * 5), h = (15 + 11 * Math.sin(i * 2.3 + t * 21)) * o; if (o > 0) g.poly([x - 13, A.G + 4, x - 4 + 4 * Math.sin(t * 17 + i), A.G + 2 - h, x + 13, A.G + 4]).fill({ color: i % 2 ? FIRE : AMB, alpha: .9 * o }); } });
        }],
        [.74, k => {
          const A = k.A, a = k.a, d = k.dir, F0 = k.d.F as Foe[], x = a.x + d * 120, y = a.y - 100; A.sfx('zap', 1, .7); A.sfx('boom', F0.length ? .8 : .4, 1.2); A.shake(F0.length ? .6 : .25); const H = new Set([...F0, ...A.box(a.x, a.x + d * 215, a.y - 210, a.y + 20)]); for (const f of H) { f.held = false; f.drop('grab'); if (f.alive) A.hit(f, { dmg: 24, kind: 'spark', dir: d, kx: 900, ky: -380, stun: .6, stop: .1 }); }
          A.paint(.34, 'front', (g, q, t) => { g.position.set(x, y); starburst(g, 70 + 120 * ease.out3(q), 15, 6, AMB, .85 * (1 - q), .5); starburst(g, 40 + 70 * ease.out3(q), 11, 8, PALE, 1 - q, .45); for (let i = 0; i < 4; i++) { const h = (i - 1.5) * .5 + (d > 0 ? 0 : Math.PI), r = 90 + 200 * ease.out3(q); lightning(g, { x: 0, y: 0 }, { x: Math.cos(h) * r, y: Math.sin(h) * r }, seedAt(t) + i, 6 * (1 - q), AMB, PALE); } });
        }],
      ],
      end(k) { for (const f of k.d.F as Foe[]) if (f.held) { f.held = false; f.drop('grab'); } },
    },
    {
      name: 'Messa a terra', cd: 11, T: 1.9, cancel: 1.55, grav: 0, move: .5, text: 'Un salto, poi giù di peso: la corrente corre sul pavimento da tutte e due le parti. Più in alto si parte, più fa male: da 22 a 44.',
      icon: g => { L(g, [[0, -34], [0, 2]], 5, CREAM); L(g, [[-28, 2], [28, 2]], 6, CREAM); L(g, [[-18, 14], [18, 14]], 6, GOLD); L(g, [[-8, 26], [8, 26]], 6, GOLD); F(g, [[14, -34], [4, -17], [12, -17], [7, -4], [22, -22], [14, -22], [20, -34]], GOLD); },
      start(k) { const a = k.a; k.d.up = a.grounded ? .24 : .1; k.vy = a.grounded ? -1120 : -420; a.grounded = false; k.d.y1 = a.y; k.A.fx.dust(a.x, a.y, 0, 5, .9); k.A.sfx('djump', .6, .7); },
      clip(p, c, k) {
        const t = c.t, U = k.d.up as number, h = k.d.h as number | undefined; ready(p, c, 0); p.legs = 'run'; const set = (o: Partial<Record<keyof typeof p, number>>, w = 1) => { for (const [n, v] of Object.entries(o)) { const q = p as unknown as Record<string, number>; q[n] = lerp(q[n], v as number, w); } };
        if (h === undefined) { const u = ease.out3(clamp(t / (U + .05))), v = smooth((t - U - .06) / .08); set({ tor: 14, hip: -12, head: 14, sy: 1.02, yaw: -14, fNx: -28, fNy: -58, fNr: 12, fFx: 36, fFy: -64, fFr: -10 }, u); set({ tor: -8, hip: 3, head: 13, yaw: -32, sy: 1.08, sx: .96, fNx: -46, fNy: -8, fNr: 20, fFx: 46, fFy: -8, fFr: -20 }, v); }
        else { const u = t - h, r = smooth((u - .3) / .34); set({ tor: 20 - 14 * smooth((u - .04) / .2), hip: 6, head: 16 - 20 * smooth((u - .06) / .2), y: 40 - 16 * smooth((u - .05) / .22), sy: .87 + .1 * smooth(u / .2), sx: 1.07 - .06 * smooth(u / .2), yaw: -30, fNx: -78, fFx: 78, fNy: 0, fFy: 0, fNr: 0, fFr: 0 }, 1 - r); }
      },
      tick(k) {
        const a = k.a, t = k.t, U = k.d.up as number, A = k.A; if (k.d.h !== undefined) { k.vx = 0; k.vy = 0; a.heavy = false; return; } k.d.y1 = Math.min(k.d.y1, a.y); if (t < U) k.vy = (k.vy ?? 0) * Math.exp(-5.5 / 120); else if (t < U + .09) k.vy = 0; else { if (!k.d.go) { k.d.go = a.heavy = true; A.sfx('whoosh', .9, .5); A.paint(.34, 'back', (g, q) => { const o = 1 - q; for (let i = 0; i < 5; i++) { const x = a.x + (i - 2) * 27, l = (150 + 90 * ((i * 7) % 5) / 4) * (1 - q * .4), y = a.y - 90 + 26 * Math.abs(i - 2); g.poly([x - 4.5, y, x + 4.5, y, x, y - l]).fill({ color: i % 2 ? AMB : PALE, alpha: .75 * o }); } }); } k.vy = 2500; }
        if (t > U + .1 && a.grounded || t > 1.2) {
          k.d.h = t; k.T = t + .66; k.vy = 0; const x = a.x, y = a.y, z = clamp((y - k.d.y1) / 520), dm = Math.round(22 + 22 * z), R = 300 + 170 * z; A.sfx('boom', 1, .8); A.sfx('zap', 1, .55); A.shake(.5 + .5 * z); A.slow(.4, .1); cracks(k, x, 170 + 90 * z, 1.6); for (const s of [-1, 1]) A.fx.dust(x + s * 60, y, s, 9, 1.8);
          // il segno di messa a terra: una linea e tre tacche
          A.paint(1, 'front', (g, q, u) => { const o = 1 - smooth((q - .55) / .45), Y = y + 26; g.rect(x - 4, y - 12, 8, 38).fill({ color: PALE, alpha: o }); [150, 96, 44].forEach((w, i) => { const s = ease.outBack(clamp((u - i * .045) / .1)); g.rect(x - w * s, Y + i * 17, w * 2 * s, 8.5).fill({ color: i ? AMB : PALE, alpha: o }); }); });
          A.paint(.55, 'front', (g, q, u) => { for (const s of [-1, 1]) { const r1 = Math.min(R, 1500 * u), r0 = Math.max(0, r1 - 230), o = 1 - smooth((q - .45) / .55); if (o <= 0) continue; lightning(g, { x: x + s * r0, y: y - 9 }, { x: x + s * r1, y: y - 11 }, seedAt(u) + s, 9 * o, AMB, PALE, 24); for (let i = 0; i < 2; i++) { const e = rng(seedAt(u) + i * 13 + s * 3), v = lerp(r0, r1, e()); lightning(g, { x: x + s * v, y: y - 6 }, { x: x + s * (v + 40 * (e() - .3)), y: y - 50 - 90 * e() }, seedAt(u) + i, 4 * o, AMB, PALE, 16); } } });
          for (const f of A.box(x - R, x + R, y - 190, y + 30)) A.later(Math.abs(f.x - x) / 1500, () => { if (!f.alive) return; const near = Math.abs(f.x - x) < 170; A.hit(f, { dmg: near ? dm : dm * .7, kind: 'spark', x, kx: near ? 300 : 160, ky: near ? -620 : -380, stun: .7, stop: near ? .11 : .04 }); });
        }
      },
    },
    {
      name: 'Forza bruta', cd: 70, T: 3.95, cancel: 3.7, safe: [0, 4.05], grav: 1, text: 'Un lucchetto gigante, quattro cifre, due pugni di corrente che le provano tutte. Poi FRAIVA si ricorda che la password è 1234.',
      icon: g => { Arc(g, 0, -10, 17, 180, 360, 7, CREAM); L(g, [[-17, -10], [-17, 2]], 7, CREAM); L(g, [[17, -10], [17, 2]], 7, CREAM); F(g, [[-27, 0], [27, 0], [27, 34], [-27, 34]], GOLD); for (let i = 0; i < 4; i++) g.circle(-15 + i * 10, 17, 3.3).fill(INK); },
      start(k) { const A = k.A, a = k.a, F0 = A.near(a.x, 1100); if (F0.length && Math.sign(F0[0].x - a.x || 1) !== k.dir) { k.dir = Math.sign(F0[0].x - a.x) || 1; a.look(k.dir); } const [l, r] = A.bounds; k.d.F = F0; k.d.cx = clamp(a.x + k.dir * 430, l + 200, r - 200); if (Math.abs(k.d.cx - a.x) < 300) { k.dir *= -1; a.look(k.dir); k.d.cx = clamp(a.x + k.dir * 430, l + 200, r - 200); } k.vx = 0; k.d.w = Math.min(98, 330 / Math.max(1, F0.length)) * (F0.length - 1) / 2; A.dark(.66, SLAM + .5, 0x1a130c); A.look((a.x + k.d.cx) / 2, 1.05, 3.7); for (const f of F0) { f.drop('hang'); f.held = true; f.put('grab', SLAM + .1); k.d[f.n] = [f.x, f.y]; } A.sfx('snap', .5, .6); vault(k); },
      clip(p, c) { ready(p, c, 0); const t = c.t; bruta(p, t); let j = 0; NUM.forEach((n, i) => { j += (i % 2 ? -1 : 1) * win(t, n - .02, n + .03, .05); }); p.tor += 3 * j; p.hip += 2 * j; p.x -= 5 * Math.abs(j); for (const v of KEYS) p.head += 4 * win(t, v - .02, v + .03, .04); },
      tick(k) { const t = k.t, cx = k.d.cx as number, F0 = k.d.F as Foe[], n = F0.length; k.vx = 0; if (t < SLAM) F0.forEach((f, i) => { if (!f.alive) return; const o = k.d[f.n] as [number, number], q = ease.io3(clamp((t - .08) / .3)), to = cx + (i - (n - 1) / 2) * Math.min(98, 330 / n); f.vx = f.vy = 0; f.x = lerp(o[0], to, q); f.y = lerp(o[1], k.A.G, q) - 40 * Math.sin(q * Math.PI); f.tilt.v = 0; f.tilt.x = lerp(f.tilt.x, (i - (n - 1) / 2) * 7 + 9 * (k.d.jolt ?? 0) * Math.sin(t * 60 + i), .3); }); },
      at: [
        [.1, k => k.A.sfx('chain', 1, .9)], [.38, k => { k.A.sfx('stamp', 1, .7); k.A.sfx('chain', .7, .7); k.A.shake(.5); for (const s of [-1, 1]) k.A.fx.dust(k.d.cx + s * 90, k.A.G, s, 6, 1.4); for (const f of k.d.F as Foe[]) f.squeeze(-3); k.d.code = '0000'; }],
        ...NUM.map((t, i) => [t, (k: Cast) => { const A = k.A, cx = k.d.cx as number, y = lockY(A.G), R = rng(i + 4), x1 = cx - k.dir * (104 - 50 * R()), y1 = y + (R() - .3) * 130; k.d.code = i < 5 ? '000' + i : String(Math.floor(1000 + 8999 * ((i * .618 + .13) % 1))); k.d.jolt = 1; A.sfx(i % 2 ? 'punch' : 'thud', .7, .9 + i * .035); if (i < 5) A.sfx('no', .35, 1.5); A.shake(.16); A.paint(.16, 'front', (g, q) => { g.position.set(x1, y1); starburst(g, 34 + 46 * ease.out3(q), 9, i + 2, PALE, 1 - q, .4); }); spark(k.kit, x1, y1, 4, .9); (k.d.F as Foe[]).forEach((f, j) => { if (f.alive) A.hit(f, { dmg: j ? 2 : 3, kind: 'spark', dir: i % 2 ? 1 : -1, kx: 0, ky: 0, stop: .012, soft: true, quiet: true, hush: true }); f.squeeze(-1.6); }); }] as [number, (k: Cast) => void]),
        [1.94, k => { k.A.sfx('no', .9, .7); k.d.code = 'NO'; }], [2.12, k => { k.d.code = ''; }], ...KEYS.map((t, i) => [t, (k: Cast) => { k.d.code = '1234'.slice(0, i + 1); k.A.sfx('blip', .9, 1 + i * .16); k.A.sfx('key', .6, 1); }] as [number, (k: Cast) => void]),
        [OPEN, k => { k.A.sfx('ding', 1, 1.2); k.A.sfx('chain', .8, 1.2); k.A.shake(.2); }], [UP, k => { k.A.sfx('inhale', .6, .8); k.A.sfx('whoosh', .6, .7); }],
        [SLAM, k => {
          const A = k.A, cx = k.d.cx as number; A.sfx('boom', 1, .7); A.sfx('zap', 1, .5); A.shake(1.1); A.flashScreen(AMB, .5, .24); A.slow(.3, .3); cracks(k, cx, 330, 2); (k.d.F as Foe[]).forEach((f, i) => { f.held = false; f.drop('grab'); if (f.alive) A.hit(f, { dmg: i ? 36 : 58, kind: 'spark', dir: Math.sign(f.x - cx) || k.dir, kx: 560, ky: -640, stun: 1.2, stop: .18, crit: !i }); }); for (const s of [-1, 1]) A.fx.dust(cx + s * 110, A.G, s, 12, 2.2);
          A.paint(.5, 'front', (g, q, t) => { g.position.set(cx, A.G - 60); starburst(g, 130 + 300 * ease.out3(q), 18, 7, AMB, .8 * (1 - q), .55); starburst(g, 80 + 170 * ease.out3(q), 13, 3, PALE, 1 - q, .5); for (const s of [-1, 1]) lightning(g, { x: 0, y: 50 }, { x: s * (120 + 480 * ease.out3(q)), y: 48 }, seedAt(t) + s, 11 * (1 - q), AMB, PALE, 26); }); A.word('Accesso consentito', cx, A.G - 560, { size: 84, color: PALE, T: 1.1 });
          // pezzi di lucchetto e maglie di catena che volano via
          const bits: [Sprite | Graphics, number, number, number][] = [[piece('fraiva', 'shackle', .5), -340, -900, 9], [piece('fraiva', 'lock', .42), 260, -760, -7]]; for (let i = 0; i < 9; i++) { const g = new Graphics(); chain(g, { x: -11, y: 0 }, { x: 11, y: 0 }); bits.push([g, A.rnd(-760, 760), -A.rnd(300, 1000), A.rnd(-16, 16)]); } for (const [o, vx, v0, w] of bits) { let x = cx, y = A.G - 260, vy = v0; o.position.set(x, y); A.add(o, 'front', (dt, t) => { vy += 2300 * dt; x += vx * dt; y += vy * dt; o.position.set(x, y); o.rotation += w * dt; o.alpha = 1 - smooth((t - .7) / .3); return t < 1; }); }
        }],
      ],
      end(k) { for (const f of k.d.F as Foe[]) if (f.held) { f.held = false; f.drop('grab'); } },
    },
  ],
  plan(k) { const a = k.a, F0 = k.A.near(a.x, 1000); if (!F0.length) return -1; const d = Math.abs(F0[0].x - a.x); if (k.ready(3)) return 3; if (k.ready(0) && d < 380) return 0; if (k.ready(2) && d < 260) return 2; if (k.ready(1) && d < 600) return 1; return -1; },
};
/** dov'è la spina: si alza come una coda, scatta, trascina il bersaglio in un arco sopra la testa */
function plugAt(k: Cast, S: P2) {
  const t = k.t, a = k.a, d = k.dir, p = k.d.p as P2, T0 = k.d.hit0 as P2, up = { x: a.x - d * 96, y: a.y - 262 }; if (t < .1) { const q = ease.out3(t / .1); p.x = lerp(S.x, up.x, q); p.y = lerp(S.y, up.y, q); return; } if (t < .16) { const q = ease.in2((t - .1) / .06); p.x = lerp(up.x, T0.x, q); p.y = lerp(up.y, T0.y, q); return; }
  if (!k.d.on || t < .32) { p.x = T0.x + (k.d.on ? k.A.rnd(-2, 2) : 0); p.y = T0.y; k.d.h = Math.atan2(T0.y - S.y, T0.x - S.x) * .4 + (d > 0 ? 0 : Math.PI * .6); if (d < 0) k.d.h = Math.PI - Math.atan2(T0.y - S.y, S.x - T0.x) * .4; return; }
  const C = { x: a.x, y: a.y - 130 }, r0 = Math.hypot(T0.x - C.x, T0.y - C.y), h0 = Math.atan2(C.y - T0.y, (T0.x - C.x) * d), q = clamp((t - .32) / .24), back = k.d.s < 0, h = back ? lerp(h0, Math.PI + .02, ease.in2(q)) : q < .5 ? lerp(h0, 1.75, ease.out3(q * 2)) : lerp(1.75, .02, ease.in2(q * 2 - 1)), r = lerp(r0, 265, smooth(q * 2)) + 70 * Math.sin(q * Math.PI);
  p.x = C.x + d * Math.cos(h) * r; p.y = Math.min(a.y - 98, C.y - Math.sin(h) * r * 1.12); k.d.h = Math.atan2(-Math.sin(h), d * Math.cos(h));
}
