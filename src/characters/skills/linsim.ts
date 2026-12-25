import { Container, Graphics, MeshPlane, Sprite } from 'pixi.js';
import type { Cast, Kit, KitDef, Skill } from '../../combat/kit';
import type { Foe } from '../../combat/foe';
import { game } from '../../engine/app';
import { DEG, TAU, clamp, ease, lerp, smooth } from '../../engine/math';
import { shapes } from '../../fx/fx';
import { blaze, starburst } from '../../fx/strokes';
import type { Pose } from '../../rig/pose';
import { GOTH, UI, txt } from '../../ui/ui';
import { Ctx, armAdd, breathe, foot } from '../clips';
import { bit, echo, fling, wake } from './basic';
import { BACK, OUT, SNAP, anim, ready, win } from './anim';
import { piece, swap } from './art';
import { Double, snap, stick } from './doubles';
import { CREAM, DIM, F, GOLD as OR, INK, L, page as pageIcon, star } from './icons';

/**
 * LINSIM, illusionista. Verbo: INGANNA. Non colpisce quasi mai di persona: lascia qualcuno a raccontare al posto suo, apre il
 * pavimento, taglia in due i bersagli (e i budget), e quando ha tempo legge una favola intera. Chi guarda altrove paga di più.
 */
const GREEN = 0xc6cf9a, GOLD = 0xd9a85c, PAPER = 0xe6dac6, INKC = 0x17151a, FAR = 460;
const STORY = ['…e la riunione durò tre giorni.', '…poi il ticket parlò.', '…e nessuno lesse la mail.', '…vissero tutti in staging.', '…ma questa è un’altra release.']; let told = 0;
const base = (p: Pose, c: Ctx, w = 1) => { ready(p, c, w); p.armFz = -1; p.e0 = 1; };
const still = (p: Pose, c: Ctx) => { breathe(p, c, 4.4, 1); p.e0 = 1; };
/** distratto: sta guardando l'esca, oppure non ha ancora capito da dove è caduto */
const away = (k: Kit, f: Foe) => f.has('lure') || (k.m.look.get(f) ?? 0) > 0;
const distract = (k: Kit, f: Foe, s: number) => { k.m.look.set(f, Math.max(s, k.m.look.get(f) ?? 0)); };
const pages = (k: Kit, x: number, y: number, n: number, v = 420, tint = 0xcfc4b8) => { for (let i = 0; i < n; i++) { const h = k.A.rnd(0, TAU), u = k.A.rnd(.3, 1) * v; k.A.fx.emit({ tex: shapes().page, x: x + Math.cos(h) * 20, y: y + Math.sin(h) * 40, vx: Math.cos(h) * u, vy: Math.sin(h) * u - 120, g: 260, drag: 2.4, life: k.A.rnd(.5, 1.1), r: k.A.rnd(0, 6), vr: k.A.rnd(-10, 10), s0: k.A.rnd(.3, .56), s1: .12, tint: i % 3 ? tint : 0xf3eadc, hold: .5 }); } };

// ================================================================== controfigura
interface Dbl { D: Double; t: number; T: number; fuse: number; swapped: boolean; lab: Container; hit: number }
function leave(k: Cast) {
  const A = k.A, a = k.a, K = k.kit; burst(K, true); const D = new Double('linsim', a.x, a.y, a.facing, GREEN, .2), lab = txt(STORY[told++ % STORY.length], { font: UI, italic: true, size: 31, color: GREEN, anchor: [.5, 1], shadow: .85 }); const s: Dbl = { D, t: 0, T: 3.3, fuse: -1, swapped: false, lab, hit: 0 }; K.m.dbl = s;
  D.play((p, c) => { still(p, c); const t = c.t, g = Math.sin(t * 3.1), w = win(t, .1, 9, .3); p.yaw = -16 + 15 * Math.sin(t * 1.3); p.tor = 3 * g; p.head = 4 * Math.sin(t * 4.2) - 3; p.aF0 = lerp(p.aF0, 104 + 16 * g, w); p.aF1 = lerp(p.aF1, 146 + 20 * Math.sin(t * 3.1 - .5), w); p.aF2 = lerp(p.aF2, 168 + 30 * Math.sin(t * 3.1 - 1), w); p.armFz = -1; p.e3 = (t * .42) % 1; p.x += 3 * Math.sin(t * 2.1); if (s.hit > 0) { p.x += 9 * Math.sin(s.hit * 60) * s.hit * 4; p.sy = 1 - .3 * s.hit; } }, 99, .04);
  A.lure = { x: a.x, y: a.y, hurt: sh => { s.hit = .3; pages(K, sh.x, sh.y, 3, 240); } }; for (const f of A.near(a.x, 1000)) f.put('lure', s.T);
  A.add(D.view, 'mid', dt => { if (K.m.dbl !== s && s.fuse < 0) return false; s.t += dt; s.hit = Math.max(0, s.hit - dt); D.step(dt); D.view.alpha = .93 + .07 * Math.sin(s.t * 31); if (s.fuse > 0) { s.fuse = Math.max(0, s.fuse - dt); D.a.body.scale.y = D.a.k * (1 + .06 * Math.sin(s.fuse * 90)); } if (s.t > s.T && s.fuse < 0) s.fuse = .001; if (s.fuse >= 0 && s.fuse <= .001) { s.fuse = -2; blow(K, s); return false; } });
  A.add(lab, 'front', (_dt, t) => { if (s.fuse === -2 || D.view.destroyed) return false; lab.position.set(D.a.x, D.a.y - 272 - 5 * Math.sin(t * 2)); lab.alpha = smooth((t - .25) / .2) * (1 - smooth((t - 2.6) / .4)); });
}
function blow(K: Kit, s: Dbl) {
  const A = K.A, x = s.D.a.x, y = s.D.a.y - 100; if (K.m.dbl === s) K.m.dbl = null; if (A.lure) A.lure = null; A.sfx('flip', 1, .8); A.sfx('pop', .8, .7); pages(K, x, y, 26, 760); A.paint(.34, 'back', (g, q) => { g.position.set(x, y); starburst(g, 190 * ease.out3(q), 15, 7, GREEN, .5 * (1 - q), .7); g.circle(0, 0, 178 * ease.out3(q)).stroke({ color: PAPER, width: 9 * (1 - q) + 1, alpha: 1 - q }); });
  const H = A.circle(x, y, 175); for (const f of H) A.hit(f, { dmg: 23, kind: 'paper', x, kx: 420, ky: -240, stun: .5 }); for (const f of A.foes) f.drop('lure');
}
function burst(K: Kit, now = false) { const s = K.m.dbl as Dbl | null; if (!s) return; if (now) { s.fuse = -2; blow(K, s); s.D.view.visible = false; K.m.dbl = null; } }
/** scambio: chi si comanda torna dove aveva lasciato il cappotto, e il cappotto finisce dov'era lui. E scoppia. */
function swapPlaces(K: Kit) {
  const s = K.m.dbl as Dbl | null, a = K.a, A = K.A; if (!s || s.swapped || s.t < .3) return false; s.swapped = true; const p = { x: a.x, y: a.y }, q = { x: s.D.a.x, y: s.D.a.y }; for (const u of [p, q]) { pages(K, u.x, u.y - 100, 9, 360); A.paint(.26, 'back', (g, w) => { for (let i = 0; i < 6; i++) { const x = u.x + (i - 2.5) * 17, h = 230 * (1 - w); g.rect(x - 5 * (1 - w), u.y - h, 10 * (1 - w), h).fill({ color: i % 2 ? GREEN : PAPER, alpha: .7 * (1 - w) }); } }); }
  const gh = snap(a, GREEN, .8); A.add(gh, 'back', (_d, t) => { gh.alpha = 1 - t / .3; return t < .3; }); a.setPos(q.x, q.y); a.vx = a.vy = 0; s.D.at(p.x, p.y); s.D.a.setPos(p.x, p.y); s.fuse = .34; if (A.lure) { A.lure.x = p.x; A.lure.y = p.y; } A.sfx('zip', .9, 1.3); A.sfx('snap', .8, 1.2); K.safeT = Math.max(K.safeT, .25); return true;
}

// ================================================================== botola
const under = (k: Kit) => { const m = new Graphics().rect(-9e3, -9e3, 2.4e4, 9e3 + k.A.G + 3).fill(0xffffff); k.A.world.addChild(m); return m; };
/** due ante e un buco d'inchiostro; up = -1 nel soffitto */
function hatch(k: Kit, x: number, y: number, T: number, up = 1) {
  const c = new Container(), g = new Graphics(), l = piece('linsim', 'flap', 1.3), r = piece('linsim', 'flap', 1.3); l.position.set(-62, 0); r.position.set(62, 0); c.addChild(g, l, r); c.position.set(x, y); k.A.sfx('doors', .7, 1.7, x);
  k.A.add(c, 'back', (_d, t) => { const o = ease.outBack(clamp(t / .12), 1.8) * (1 - ease.in3(clamp((t - T) / .1))), w = 62 * smooth(t / .06); g.clear(); if (up > 0) g.poly([-w, -3, w, -3, w * 1.18, 24, -w * 1.18, 24]).fill(0x050405).poly([-w, -3, w, -3, w * .98, 3, -w * .98, 3]).fill(0x3a2a1c); else g.poly([-w * 1.1, -20, w * 1.1, -20, w, 4, -w, 4]).fill(0x050405).poly([-w * 1.16, -26, w * 1.16, -26, w * 1.1, -18, -w * 1.1, -18]).fill(0x6b4620); const a = (up > 0 ? -2.15 : 1.5) * o; l.rotation = a; r.rotation = -a; r.scale.x = -Math.abs(l.scale.x); return t < T + .1; });
  if (up > 0) k.A.fx.dust(x, y, 0, 5, .8);
}
/** il bersaglio sprofonda e ricade dal soffitto, possibilmente in testa a un altro */
function drop(k: Cast, f: Foe) {
  const A = k.A, K = k.kit, m = under(K), other = A.near(f.x, 620).filter(o => o !== f)[0], x1 = other ? other.x + 8 : f.x; let ph = 0, v = 0, t0 = 0; hatch(K, f.x, A.G, .5); f.held = true; f.put('grab', 1.6); f.view.mask = m; const free = () => { if (f.view.mask === m) f.view.mask = null; if (!m.destroyed) m.destroy(); f.held = false; f.gone = false; };
  A.add(new Container(), 'back', (dt, t) => {
    if (f.ko > 0) { free(); return false; }
    if (ph === 0) { if (t < .13) { f.tilt.v += 160 * Math.sin(t * 90); return; } v += 4200 * dt; f.y += v * dt; f.tilt.v += k.dir * 60 * dt; if (f.y > A.G + 250) { ph = 1; f.view.mask = null; m.destroy(); f.gone = true; f.x = x1; f.y = A.G - 850; f.vx = 0; t0 = t; hatch(K, x1, A.G - 800, .75, -1); A.sfx('whoosh', .5, 1.5, x1); A.paint(.62, 'back', (g, q) => { g.ellipse(x1, A.G + 6, 30 + 50 * q, 5 + 7 * q).fill({ color: 0x050405, alpha: .75 * q }); }); } }
    else if (ph === 1) { if (t - t0 > .3) { ph = 2; f.gone = false; f.held = false; f.grounded = false; f.vy = 1300; f.spin = 170; f.spinV = 0; } }
    else if (f.grounded) { const near = A.circle(x1, A.G - 40, 160).filter(o => o !== f); f.spin = 0; A.fx.dust(x1, A.G, -1, 8, 1.6); A.fx.dust(x1, A.G, 1, 8, 1.6); A.hit(f, { dmg: 31, kind: 'thud', dir: k.dir, kx: 90, ky: -330, stun: .9, stop: .11 }); distract(K, f, 2.6); for (const o of near) A.hit(o, { dmg: 18, kind: 'thud', x: x1, kx: 380, ky: -260, stun: .4 }); A.shake(.45); return false; } else f.spin = lerp(f.spin, 176, .1);
  });
}
/** senza nessuno a portata, nella botola ci va LINSIM e risale più avanti */
function self(k: Cast) {
  const A = k.A, a = k.a, K = k.kit, m = under(K), x0 = a.x, x1 = clamp(x0 + k.dir * 430, A.bounds[0] + 60, A.bounds[1] - 60); k.d.self = true; K.safeT = .85; hatch(K, x0, A.G, .3); a.view.mask = m; k.vx = 0; k.vy = 0; let v = 0, ph = 0, yy = 0; k.d.free = () => { if (a.view.mask === m) a.view.mask = null; if (!m.destroyed) m.destroy(); };
  A.add(new Container(), 'back', (dt, t) => { if (K.cast !== k) { k.d.free(); if (a.y > A.G) a.setPos(x1, A.G); return false; } if (ph === 0) { if (t < .1) return; v += 9000 * dt; yy = Math.min(260, yy + v * dt); a.setPos(x0, A.G + yy); if (yy >= 259) { ph = 1; hatch(K, x1, A.G, .34); a.setPos(x1, A.G + 250); k.vy = 0; k.d.t1 = t; } } else if (ph === 1) { a.setPos(x1, A.G + 250); if (t - k.d.t1 < .08) return; ph = 2; k.vy = null; a.setPos(x1, A.G - 4); a.vy = -760; a.grounded = false; a.vx = k.dir * 90; k.vx = null; pages(K, x1, A.G - 60, 10, 380); A.sfx('pop', .8, 1.2); for (const f of A.near(x0, 700)) { distract(K, f, 2.2); } } else if (t - k.d.t1 > .24) { k.d.free(); return false; } });
}

// ================================================================== taglio di budget
function box(k: Cast) {
  const A = k.A, a = k.a, dir = k.dir, f = A.near(a.x, 400, dir)[0], X = clamp(a.x + dir * 176, A.bounds[0] + 90, A.bounds[1] - 90), b = piece('linsim', 'boxB'), t = piece('linsim', 'boxT'); k.d.f = f; k.d.X = X; if (f) { f.held = true; f.put('grab', 1.5); }
  const c = new Container(); c.addChild(b, t); c.position.set(X, A.G); if (f) c.y = A.G; const cut = .84; A.sfx('whoosh', .5, 1.2);
  A.add(c, 'front', (dt, u) => {
    if (f) { if (u < .17) { f.x = lerp(f.x, X, clamp(dt * 26)); f.y = lerp(f.y, A.G, clamp(dt * 30)); } else if (u < cut) { f.x = X; f.y = A.G; f.tilt.v *= .8; } } const live = k.kit.cast === k || u > cut; if (!live && f) { f.held = false; f.drop('grab'); }
    const q = ease.in3(clamp(u / .15)), s = u > cut ? ease.out3(clamp((u - cut) / .2)) : 0, o = smooth((u - cut - .2) / .16), j = u > .36 && u < cut ? 1.6 * Math.sin(u * 70) : 0, b0 = u > .15 ? Math.exp(-(u - .15) * 18) * Math.sin((u - .15) * 60) * 7 : 0; b.position.set(j - dir * 10 * s, 170 * (1 - q) + b0); t.position.set(-j + dir * 62 * s, -76 - 460 * (1 - q) - 26 * s + b0); t.rotation = dir * .13 * s; b.alpha = t.alpha = clamp(u / .05) * (1 - o);
    if (u > .15 && !k.d.shut) { k.d.shut = true; A.sfx('thud', .8, .9, X); A.shake(.16); A.fx.dust(X, A.G, 0, 6, .9); } if (o > .4 && !k.d.pop) { k.d.pop = true; for (let i = 0; i < 16; i++) A.fx.emit({ tex: shapes().star, x: X + A.rnd(-60, 60), y: A.G - A.rnd(20, 170), vx: A.rnd(-260, 260), vy: A.rnd(-380, 40), g: 620, life: A.rnd(.4, .8), r: A.rnd(0, 6), vr: A.rnd(-9, 9), s0: A.rnd(.16, .36), s1: 0, tint: i % 2 ? GOLD : 0xb0503f }); } return live && u < cut + .4;
  });
  A.above(c, 4);
}
/** la lama: il manico sta nella mano, la punta nel taglio */
function saw(k: Cast) {
  const A = k.A, s = piece('linsim', 'saw'); A.add(s, 'front', (_d, u) => { const h = k.pt('hF', [420, 706]), t = u + .2; if (k.kit.cast !== k || t > 1.05) return false; const y = A.G - 78, d = k.dir, held = t < .84 ? 1 : 0, a = held ? Math.atan2(y + 3 - h.y, d * 190) : k.d.sa = lerp(k.d.sa ?? 0, -.95, .25); s.position.set(h.x, h.y); s.rotation = held ? (d > 0 ? a : Math.atan2(y + 3 - h.y, -190) + Math.PI) : a * d; if (held) k.d.sa = Math.atan2(y + 3 - h.y, 190); const q = ease.outBack(clamp(u / .12), 1.6); s.scale.set(d * q / 2 * .94, q / 2 * .94); s.alpha = 1 - smooth((t - .9) / .08); });
}

// ================================================================== c'era una volta
/** pagina incernierata a terra: 0 = sdraiata verso il fondo, 90 = in piedi, 180 = caduta verso chi guarda */
function leaf(k: number) {
  const s = piece('linsim', 'page'), W = 960 * k, H = 545 * k, m = new MeshPlane({ texture: s.texture, verticesX: 5, verticesY: 13 }), P = m.geometry.positions; s.destroy(); m.geometry.batchMode = 'no-batch';
  const set = (deg: number) => { const a = deg * DEG, S = Math.sin(a), C = Math.cos(a); for (let r = 0; r < 13; r++) { const v = 1 - r / 12 * 1.032, f = 1 / (1 + .44 * v * C), y = -H * v * (S * .98 + C * .17) * f; for (let i = 0; i < 5; i++) { const j = (r * 5 + i) * 2; P[j] = (i / 4 - .5) * W * f; P[j + 1] = y; } } m.geometry.getBuffer('aPosition').update(); }; set(0); return { m, set };
}
const SCENE = [.95, 1.5, 2.05, 2.6], HITS = [.28, .27, .3, .27], SLAM = 3.42;
const TALE = ['C’era una volta un ticket.', 'Un cavaliere lo prese in carico.', 'Un drago lo riaprì.', 'Una fata lo riassegnò.', 'E il re chiese un aggiornamento.'];
/** quattro gesti: li fa chi racconta, e nello stesso istante la figura della pagina */
const ACT = [
  anim([[.12, { aF0: 150, aF1: 200, aF2: 224, tor: -13, hip: -6, head: 4, yaw: -8, x: -10, y: 4 }, OUT], [.22, { tor: -15 }], [.28, { aF0: 72, aF1: 62, aF2: 54, tor: 20, hip: 10, head: 2, yaw: 24, x: 22, y: 6 }, SNAP], [.4, { tor: 17 }], [.56, { aF0: null, aF1: null, aF2: null, tor: null, hip: null, head: null, yaw: null, x: null, y: null }]]),
  anim([[.14, { tor: -17, hip: -7, head: -16, x: -14, aF0: 24, aF1: 96, aF2: 130, sy: 1.04 }, OUT], [.21, { tor: -18 }], [.27, { tor: 24, hip: 12, head: 14, x: 22, y: 8, aF0: 64, aF1: 84, aF2: 92, sy: .97, yaw: 22 }, SNAP], [.44, { tor: 21 }], [.56, { tor: null, hip: null, head: null, x: null, y: null, aF0: null, aF1: null, aF2: null, sy: 1, yaw: null }]]),
  anim([[.06, { y: 7, sy: .96, aF0: 60, aF1: 96, aF2: 120 }, OUT], [.24, { y: -22, sy: 1.04, aF0: 112, aF1: 128, aF2: 138, head: -6 }], [.3, { y: 0, sy: 1, aF0: 92, aF1: 96, aF2: 98, tor: 12, hip: 6, yaw: 8, head: 4 }, SNAP], [.44, { tor: 10 }], [.56, { y: null, aF0: null, aF1: null, aF2: null, tor: null, hip: null, yaw: null, head: null }]]),
  anim([[.13, { aF0: 132, aF1: 160, aF2: 172, tor: -9, hip: -4, head: -8, y: -4, sy: 1.03, yaw: -14 }, OUT], [.21, { aF2: 176 }], [.27, { aF0: 66, aF1: 56, aF2: 44, tor: 15, hip: 8, head: 10, y: 7, sy: .97, yaw: 6 }, SNAP], [.44, { tor: 12 }], [.56, { aF0: null, aF1: null, aF2: null, tor: null, hip: null, head: null, y: null, sy: 1, yaw: null }]]),
];
const perform = (i: number, p: Pose, t: number) => { ACT[i](p, t); if (i === 2 && t > .04 && t < .32) p.yaw = -360 * smooth((t - .04) / .26); };
const narr = anim([
  [.16, { aF0: 84, aF1: 122, aF2: 140, tor: -8, head: -5, y: 5, yaw: -18 }, OUT], [.3, { aF0: 134, aF1: 162, aF2: 176, tor: -6, head: -10, y: -6, sy: 1.04 }, BACK], [.7, { aF0: 112, aF1: 140, aF2: 156, tor: -2, y: 0, sy: 1, yaw: -10 }], [SLAM - .28, { aF0: 112, aF1: 140, aF2: 152, tor: 0, head: 0, yaw: -10 }],
  [SLAM - .13, { aF0: 158, aF1: 176, aF2: 184, tor: -14, head: -8, y: -10, sy: 1.05, yaw: -24 }, OUT], [SLAM - .02, { aF0: 66, aF1: 52, aF2: 40, tor: 24, hip: 14, head: 12, y: 14, sy: .94, yaw: 14 }, SNAP], [SLAM + .4, { tor: 20 }], [4.15, { aF0: null, aF1: null, aF2: null, tor: null, hip: null, head: null, y: null, sy: 1, yaw: null }],
]);
function tale(k: Cast) {
  const A = k.A, a = k.a, K = k.kit, F = A.near(a.x, 1200); let cx = a.x + k.dir * 480; if (F.length) { const G = F.filter(f => Math.abs(f.x - F[0].x) < 640), m = G.reduce((s, f) => s + f.x, 0) / G.length; if (Math.sign(m - a.x || 1) !== k.dir) { k.dir = Math.sign(m - a.x) || 1; a.look(k.dir); } cx = a.x + k.dir * clamp(Math.abs(m - a.x), 480, 680); } cx = clamp(cx, A.bounds[0] + 330, A.bounds[1] - 330); k.d.x = cx; A.look((a.x + cx * 1.6) / 2.6, 1, 4.2); A.dark(.74, SLAM + .1, 0x17120f);
  const Z = .86, pg = leaf(Z), c = new Container(), floor = new Graphics(), lab = txt('', { font: GOTH, bold: true, size: 52, color: 0x3a2a1c, anchor: [.5, .5] }); let said = -1, shut = false; c.position.set(cx, A.G + 3); c.addChild(floor, pg.m, lab); lab.position.set(0, -396); A.sfx('flip', 1, .6); A.sfx('drone', .5, 1.3);
  A.add(c, 'back', (_dt, t) => {
    if (K.cast !== k && t < SLAM || t > SLAM + .02) return false; const up = 90 * ease.outBack(clamp((t - .22) / .34), 1.9), fall = 90 + 78 * ease.in3(clamp((t - SLAM + .15) / .15)), on = clamp((t - .1) / .2); pg.set(t > SLAM - .15 ? fall : up); if (t > SLAM - .15 && !shut) { shut = true; A.front.addChild(c); lab.visible = false; A.sfx('whoosh', 1, .5); }
    floor.clear(); const w = 412 * on, d = 96 * on; floor.poly([-w, -3, w, -3, w * 1.2, d, -w * 1.2, d]).fill(0xcdbd9f).poly([-w, -3, w, -3, w * 1.02, 10, -w * 1.02, 10]).fill({ color: 0x8f7a5e, alpha: .8 }); for (let i = 0; i < 5; i++) { const y = 24 + i * 14, r = 1 + .2 * y / 96; if (y < d) for (const s of [-1, 1]) floor.moveTo(s * 60 * r, y).lineTo(s * (330 - (i * 67) % 90) * r, y).stroke({ color: 0x6b4e30, width: 3.4, alpha: .5 }); }
    let i = 0; while (i < 4 && t >= SCENE[i] - .06) i++; if (t > .42 && !shut) { const n0 = i ? SCENE[i - 1] - .06 : .42, n = Math.min(TALE[i].length, 1 + Math.floor((t - n0) * 95)); if (said !== i) { said = i; A.sfx('flip', .5, 1.3); } if (lab.text !== TALE[i].slice(0, n)) { lab.text = TALE[i].slice(0, n); if (n % 4 === 0) A.sfx('key', .2, .8); } lab.scale.set(1); }
  });
  k.d.cast = []; const at = [[-262, 1, 0], [262, -1, 0], [-236, 1, -54], [250, -1, 0]] as const;
  at.forEach(([dx, d, dy], i) => A.later(SCENE[i] - .3, () => { if (K.cast === k) k.d.cast.push(figure(k, i, cx + dx, A.G + dy, d)); }));
}
/** una figura della favola si alza dalla pagina, recita la sua parte e resta a guardare */
function figure(k: Cast, i: number, x: number, y: number, dir: number) {
  const A = k.A, K = k.kit, D = new Double('linsim', x, y, dir, 0xb79a6a, .14, .62), c = new Container(), T0 = .3, gear: [Sprite, () => void][] = []; const add = (n: string, up: (s: Sprite) => void, behind = false) => { const s = piece('linsim', n); if (behind) c.addChildAt(s, 0); else c.addChild(s); gear.push([s, () => up(s)]); }; c.addChild(D.view);
  if (i === 0) { add('sword', s => stick(D.a, s, 'hF', [417, 712], [430, 676], .56)); add('helm', s => stick(D.a, s, 'head', [462, 652], [462, 612], .5, true)); } if (i === 1) add('dragon', s => stick(D.a, s, 'head', [456, 656], [456, 616], .56, true)); if (i === 2) { add('wings', s => { stick(D.a, s, 'torso', [470, 742], [470, 702], .62, true); s.tint = 0xf0b45e; s.scale.x *= .78 + .2 * Math.sin(A.t * 13); }, true); add('wand', s => stick(D.a, s, 'hF', [417, 712], [430, 676], .5)); } if (i === 3) add('crown', s => stick(D.a, s, 'head', [470, 603], [470, 563], .56, true, -.05));
  D.play((p, q) => { base(p, q, 0); p.e0 = 0; p.aF0 = 58; p.aF1 = 82; p.aF2 = 92; p.yaw = 0; const t = q.t - T0; if (t > 0) perform(i, p, t); else { p.sy = 1 + .1 * Math.sin(clamp(q.t / .26) * Math.PI); } }, 9, 0); A.sfx('pop', .5, .9 + .12 * i, x);
  A.add(c, 'front', (dt, t) => { if (K.cast !== k || k.t > SLAM) return false; const q = ease.outBack(clamp(t / .24), 2.2), e = smooth((k.t - (i < 2 ? SCENE[i + 2] - .34 : SLAM - .24)) / .16), h = 230 * (1 - q) + 250 * e + (i === 2 ? 9 * Math.sin(t * 4.4) : 0); D.a.setPos(x, y + h); D.step(dt); for (const [, up] of gear) up(); return e < 1; }); A.above(c, 6); return D;
}
function targets(k: Cast) { return k.A.near(k.d.x, 430); }
/** colpo di scena: il bersaglio al centro paga di più, gli altri circa la metà */
function sting(k: Cast, dmg: number, rest: number, b: Partial<Parameters<Kit['A']['hit']>[1]>) { targets(k).forEach((f, i) => k.A.hit(f, { dmg: i ? rest : dmg, kx: 0, ky: 0, stun: 1, ...b })); }
/** finché la controfigura racconta, il tasto serve ancora: ci si può scambiare di posto */
const CAN_SWAP: Skill['more'] = k => !!k.m.dbl && !k.m.dbl.swapped && k.m.dbl.t > .3;

// ================================================================== pose
const slip = anim([
  [.07, { y: 9, tor: -10, hip: -7, head: 6, yaw: -34, sy: .95, sx: 1.03 }, OUT], [.12, { y: 6, x: 10, tor: 30, hip: 20, head: -10, yaw: 48, sy: .98, sx: 1.04, aF0: -58, aF1: -50, aF2: -44, fNx: -70, fNy: -14, fNr: 62, fFx: 44, fFy: -24, fFr: 6 }, SNAP], [.29, { tor: 27, fFx: 50 }],
  [.38, { y: 4, x: 0, tor: -6, hip: -4, head: 6, yaw: -20, aF0: 26, aF1: 60, aF2: 84, fNx: null, fNy: null, fNr: null, fFx: null, fFy: null, fFr: null }, OUT], [.55, { y: null, tor: null, hip: null, head: null, yaw: null, sy: 1, sx: 1, aF0: null, aF1: null, aF2: null }],
]);
const trap = anim([
  [.1, { aF0: 128, aF1: 160, aF2: 174, tor: -9, head: -7, y: -3, yaw: -16, sy: 1.03 }, OUT], [.18, { aF2: 178, tor: -10 }], [.23, { aF0: 58, aF1: 46, aF2: 30, tor: 16, hip: 8, head: 12, y: 6, yaw: 8, sy: .97 }, SNAP], [.42, { tor: 14 }], [.6, { aF0: 112, aF1: 146, aF2: 170, tor: -7, hip: 0, head: -14, y: -2, yaw: -14, sy: 1.02 }, BACK], [.76, { aF2: 174 }], [.98, { aF0: null, aF1: null, aF2: null, tor: null, hip: null, head: null, y: null, yaw: null, sy: 1 }],
]);
const sink = anim([[.08, { y: 6, aF0: 100, aF1: 130, aF2: 150, head: -8, yaw: -34 }, OUT], [.3, { aF0: 150, aF1: 168, aF2: 176, head: -14, sy: 1.05 }], [.46, { aF0: 40, aF1: 66, aF2: 84, head: 4, sy: .96, yaw: 0 }], [.56, { aF0: 118, aF1: 144, aF2: 158, head: -10, tor: -6, sy: 1.06, yaw: -24 }, BACK], [.98, { y: null, aF0: null, aF1: null, aF2: null, head: null, tor: null, sy: 1, yaw: null }]]);
const segare = anim([
  [.1, { aF0: 120, aF1: 150, aF2: 166, tor: -8, head: -4, yaw: -10 }, OUT], [.17, { aF0: 66, aF1: 60, aF2: 60, tor: 6, y: 5, yaw: 12 }, SNAP], [.32, { aF0: 40, aF1: 84, aF2: 92, tor: 10, hip: 8, head: 8, y: 13, yaw: 24 }, OUT], [.8, { aF0: 40, aF1: 84, aF2: 92, tor: 10, hip: 8, head: 8, y: 13, yaw: 24 }],
  [.86, { aF0: -10, aF1: 34, aF2: 62, tor: -8, hip: -4, head: 2, x: -16, y: 4, yaw: 2 }, SNAP], [1, { aF0: 122, aF1: 142, aF2: 150, tor: -9, head: -9, x: -8, y: -4, yaw: -24 }, BACK], [1.1, { tor: -8 }], [1.3, { aF0: null, aF1: null, aF2: null, tor: null, hip: null, head: null, x: null, y: null, yaw: null }],
]);

// ================================================================== colpo semplice: due pagine e il libro che si chiude
const pageA = anim([[.055, { yaw: -26, tor: -6, x: -5, aF0: 70, aF1: 152, aF2: 176 }, OUT], [.1, { yaw: 14, tor: 11, hip: 5, x: 12, aF0: 88, aF1: 82, aF2: 66, fFx: 46, fNr: 18 }, SNAP], [.17, { aF0: 80, aF1: 70 }], [.31, { yaw: null, tor: null, hip: null, x: null, aF0: null, aF1: null, aF2: null, fFx: null, fNr: null }]]);
const pageB = anim([[.055, { yaw: 24, tor: 8, x: 0, aF0: 34, aF1: 50, aF2: 40 }, OUT], [.1, { yaw: -20, tor: 2, hip: 4, x: 14, aF0: 106, aF1: 128, aF2: 150, fFx: 44, fNr: 18 }, SNAP], [.17, { aF0: 114, aF1: 138 }], [.32, { yaw: null, tor: null, hip: null, x: null, aF0: null, aF1: null, aF2: null, fFx: null, fNr: null }]]);
const shut = anim([[.1, { yaw: -24, tor: -13, head: -8, y: -8, aF0: 156, aF1: 176, aF2: 184, sy: 1.05 }, OUT], [.155, { yaw: 14, tor: 23, hip: 13, head: 11, x: 16, y: 12, aF0: 68, aF1: 54, aF2: 42, sy: .95, fFx: 54, fNr: 28 }, SNAP], [.28, { tor: 20 }], [.5, { yaw: null, tor: null, hip: null, head: null, x: null, y: null, aF0: null, aF1: null, aF2: null, sy: 1, fFx: null, fNr: null }]]);
const MANO: [number, number] = [430, 668];
const LEAF = .84;
/** PAGINA STRAPPATA: vola sbattendo (sei disegni che si rincorrono); se non prende nessuno perde velocità e si posa a terra */
function tear(k: Cast, dmg: number, o: { tilt?: number; skip?: Foe[]; ph?: number; from?: { x: number; y: number }; kx?: number; far?: number } = {}) {
  const m = o.from ?? k.pt('hF', MANO), ph = o.ph ?? 0, c = new Container(), s = piece('linsim', 'leaf0', LEAF); c.addChild(s); let n = -1;
  const shot = fling(k, {
    c, from: m, far: o.far ?? 560, v: 1180, r: 24, dmg, kind: 'paper', kx: o.kx ?? 90, tilt: o.tilt, skip: o.skip, hit: (x, y) => pages(k.kit, x, y, 3, 230), miss: q => settle(k, q.x, q.y, Math.sign(q.vx), ph),
    up(q) { const i = Math.floor(q.t * 18 + ph) % 6; if (i !== n) swap(s, 'linsim', 'leaf' + (n = i), LEAF); s.rotation = .17 * Math.sin(q.t * 15 + ph); s.y = 6 * Math.sin(q.t * 19 + ph); },
  });
  wake(k, shot, 10, 0xcfc4b8, { life: .12 }); echo(k, shot, () => { const g = piece('linsim', 'leaf' + Math.max(0, n), LEAF); g.scale.x *= k.dir; return g; }, { every: .055, life: .17, alpha: .32, first: .03 });
}
function settle(k: Cast, x: number, y: number, d: number, ph: number) { const A = k.A, s = piece('linsim', 'leaf0', LEAF), G = A.floor(x, y, 9e3), T = clamp((G - y) / 170, .45, 1.5); A.add(s, 'front', (_d, t) => { const q = clamp(t / T), sw = (1 - q) * Math.sin(t * 7 + ph); swap(s, 'linsim', 'leaf' + Math.floor(q < 1 ? t * 9 + ph : 0) % 6, LEAF); s.scale.y *= lerp(1, .3, ease.in3(q)); s.position.set(x + d * 90 * ease.out3(q) + 34 * sw, lerp(y, G - 10, q * q * .4 + q * .6)); s.rotation = .5 * sw; s.alpha = 1 - smooth((t - T - .35) / .45); return t < T + .8; }); }
/** il libro si apre davanti a LINSIM come una bocca e si chiude di scatto: tre disegni, uno sbuffo di polvere e tre pagine che scappano */
function clap(k: Cast) {
  const A = k.A, d = k.dir, a = k.a, s = piece('linsim', 'tome0', 1); let n = 0; A.add(s, 'front', (_d, t) => { const i = t < .045 ? 0 : t < .07 ? 1 : 2, o = smooth((t - .24) / .14); if (i !== n) { swap(s, 'linsim', 'tome' + i, 1); if ((n = i) === 2) A.fx.dust(a.x + d * 176, a.y - 96, d, 4, .7, 0xcfc4b8); } const z = lerp(.55, 1, ease.outBack(clamp(t / .05))) * (n === 2 ? 1 + .1 * Math.max(0, 1 - (t - .07) / .07) : 1); s.scale.set(d * z / 2, z / 2); s.position.set(a.x + d * (52 + 12 * clamp((t - .07) / .05) - 18 * o), a.y - 112 - 14 * o); s.rotation = d * (n === 2 ? .06 * Math.sin((t - .07) * 60) * Math.exp(-(t - .07) * 16) : -.05); s.alpha = 1 - o; return t < .39; });
}

export const LINSIM: KitDef = {
  id: 'linsim', verb: 'inganna', accent: GREEN, line: 'mettetevi comodi, è una storia breve', rule: 'Distrazione', ruleText: 'Chi guarda altrove (la controfigura, il soffitto, il libro) subisce il 30% in più.',
  init(k) { k.m.look = new Map<Foe, number>(); k.m.dbl = null; k.m.open = [0, 0, 0]; k.m.at = 0; },
  step(k, dt) { const L: Map<Foe, number> = k.m.look; for (const [f, v] of L) { if (v - dt <= 0 || f.ko > 0) L.delete(f); else L.set(f, v - dt); } },
  power(k, f) { if (k.cast?.i === 3 || !away(k, f)) return 1; k.wasCrit = true; return 1.3; },
  veil(g, k, t) { for (const f of k.A.live) if (away(k, f) && !(k.cast?.i === 3)) { const L = k.A.lure, d = L ? clamp((L.x - f.x) / 200, -1, 1) : Math.sin(t * 3.4), x = f.x, y = f.y - 246, o = (t * .8 + f.n) % 2.3 < .1 ? .15 : 1; g.moveTo(x - 21, y).quadraticCurveTo(x, y - 24 * o, x + 21, y).quadraticCurveTo(x, y + 24 * o, x - 21, y).fill(INKC).stroke({ color: GREEN, width: 3 }).circle(x + d * 7, y - (L ? 0 : 3 * o), 6 * o).fill(PAPER); } },
  meter(g, k, t) { const n = k.A.live.filter(f => away(k, f)).length, O: number[] = k.m.open, dt = clamp(t - k.m.at, 0, .05); k.m.at = t; for (let i = 0; i < 3; i++) { O[i] += ((i < n ? 1 : 0) - O[i]) * Math.min(1, dt * 12); const x = 30 + i * 60, o = O[i]; g.moveTo(x - 24, 22).quadraticCurveTo(x, 22 - 30 * o, x + 24, 22).quadraticCurveTo(x, 22 + 30 * o, x - 24, 22).stroke({ color: o > .1 ? GREEN : DIM, width: 3.4 }); if (o > .1) g.circle(x + 5 * Math.sin(t * 2 + i), 22, 8 * o).fill(PAPER).circle(x + 5 * Math.sin(t * 2 + i), 22, 3.6 * o).fill(INKC); else for (const u of [-13, 0, 13]) g.moveTo(x + u, 24).lineTo(x + u * 1.2, 31).stroke({ color: DIM, width: 2.6 }); } },
  basic: {
    name: 'Pagine', far: 560, text: 'Strappa e lancia una pagina alla volta. Poi chiude il libro di colpo, e ne volano via tre.',
    icon: g => { for (const [y, l] of [[-16, 14], [-1, 20], [14, 12]]) L(g, [[-40, y], [-40 + l, y - 1]], 4, GREEN); pageIcon(g, 8, 0, 38, 50, 13, CREAM); F(g, [[-6, -25], [3, -23], [1, -13], [-8, -15]], 0x8d3c3a); },
    moves: [
      bit({ name: 'Pagina', T: .31, next: .23, hit: .1, dmg: 0, reach: 130, step: 60, swing: ['flip', .4, 1.4], clip(p, c) { base(p, c); pageA(p, c.t); p.armFz = 1; }, fx: k => tear(k, 4) }),
      bit({ name: 'Voltapagina', T: .32, next: .23, hit: .1, dmg: 0, reach: 130, step: 60, swing: ['flip', .4, 1.6], clip(p, c) { base(p, c); pageB(p, c.t); p.armFz = 1; }, fx: k => tear(k, 4, { ph: 3 }) }),
      bit({ name: 'Fine capitolo', T: .5, next: .44, hit: .165, dmg: 6, reach: 178, step: 60, kind: 'paper', kx: 280, ky: -60, stun: .35, stop: .06, swing: ['whoosh', .5, 1], clip(p, c) { base(p, c); shut(p, c.t); p.armFz = 1; }, at: [[.09, clap]], fx(k) { const near = k.front(178, 235, 36, 24), x = k.a.x + k.dir * 104, y = k.a.y - 116; k.A.sfx('thud', .6, 1.3); for (const i of [-1, 1, 0]) tear(k, 3, { tilt: i * 13, skip: near, ph: i * 2 + 2, from: { x, y: y + i * 12 }, kx: 170 }); } }),
    ],
  },
  skills: [
    {
      name: 'Controfigura', cd: 8, T: .55, cancel: .32, grav: .1, safe: [0, .32], blend: .03, text: 'Lascia una controfigura a raccontare: tutti guardano lei. Ripremi per scambiarti di posto e farla scoppiare; altrimenti scoppia da sola.',
      icon: g => { for (const [x, c, o] of [[13, GREEN, .5], [-9, CREAM, 1]] as const) { g.circle(x, -16, 9.5).fill({ color: c, alpha: o }); g.poly([x - 9, -6, x + 10, -6, x + 16, 28, x - 15, 28]).fill({ color: c, alpha: o }); } F(g, [[-14, -6], [-4, -6], [-9, 14]], INK); L(g, [[2, -30], [24, -30], [24, -24]], 3, OR); L(g, [[4, 35], [-18, 35], [-18, 29]], 3, OR); },
      start(k) { if (k.kit.ax) { k.dir = k.kit.ax; k.a.look(k.dir); } leave(k); k.vx = 0; k.vy = 0; k.A.sfx('whoosh', .7, 1.4); }, clip(p, c) { base(p, c); slip(p, c.t); },
      tick(k, dt) { const t = k.t, on = t > .1 && t < .3; k.vx = on ? k.dir * 1320 : t < .36 ? k.dir * 160 : 0; k.vy = t < .32 ? 0 : null; k.a.view.alpha = lerp(1, .32, win(t, .04, .36, .06)); if (on) { k.d.g = (k.d.g ?? 0) - dt; if (k.d.g <= 0) { k.d.g = .035; k.A.fx.ghost(k.a, 0x4a4840, .5, .26); pages(k.kit, k.a.x, k.a.y - 90, 1, 120); } } },
      end(k) { k.a.view.alpha = 1; }, again: swapPlaces, more: CAN_SWAP,
    },
    {
      name: 'Botola', cd: 9, T: .98, cancel: .42, grav: .5, aim: FAR, text: 'Apre il pavimento sotto al bersaglio e lo fa ricadere dal soffitto, meglio se in testa a un altro. Se non c’è nessuno, ci si infila LINSIM.',
      icon: g => { F(g, [[-24, 2], [24, 2], [31, 17], [-31, 17]], INK); L(g, [[-24, 2], [24, 2], [31, 17], [-31, 17], [-24, 2]], 3, CREAM); F(g, [[-24, 2], [-35, -21], [-28, -24], [-17, 2]], OR); F(g, [[24, 2], [35, -21], [28, -24], [17, 2]], OR); F(g, [[-7, -34], [7, -34], [7, -18], [15, -18], [0, 0], [-15, -18], [-7, -18]], CREAM); },
      start(k) { const f = k.A.near(k.a.x, FAR, k.dir).filter(f => f.grounded)[0]; k.d.f = f; k.A.sfx('inhale', .3, 1.5); if (!f) { if (k.a.grounded) self(k); } },
      clip(p, c, k) { base(p, c); (k.d.self ? sink : trap)(p, c.t); p.e0 = 1 - win(c.t, .04, .74, .06); },
      at: [[.2, k => { const f = k.d.f as Foe | undefined; k.A.sfx('snap', .9, 1); if (f?.alive && f.grounded && !f.held) drop(k, f); else if (!k.d.self) k.A.sfx('no', .4, 1); }]], end(k) { k.d.free?.(); },
    },
    {
      name: 'Taglio di budget', cd: 12, T: 1.3, cancel: .98, grav: .6, aim: 420, text: 'Chiude il bersaglio nella cassa e lo sega a metà. Per tre secondi le due metà vanno ognuna per conto suo e prendono il 40% di danni in più.',
      icon: g => { F(g, [[-33, -27], [5, -27], [5, -3], [-33, -3]], 0xb0503f); F(g, [[-27, 7], [11, 7], [11, 31], [-27, 31]], 0xb0503f); star(g, -14, -15, 8, 5); star(g, -8, 19, 8, 5); const T: [number, number][] = [[36, -3], [-36, 0], [-36, 4]]; for (let i = 0; i < 9; i++) T.push([-33 + i * 8, i % 2 ? 4 : 9]); T.push([36, 5]); F(g, T, CREAM); },
      start: box, clip(p, c) { base(p, c, .9); segare(p, c.t); const t = c.t; if (t > .3 && t < .84) { const s = Math.sin((t - .3) / .18 * TAU - Math.PI / 2); p.x += 13 * s; p.tor += 5 * s; armAdd(p, 'F', 15 * s, 9 * s, 5 * s); p.head -= 3 * s; } p.e0 = win(t, .9, 1.3, .1); },
      at: [[.2, k => { saw(k); k.A.sfx('zip', .6, .8); }], ...[.36, .54, .72].map(t => [t, (k: Cast) => { const A = k.A, f = k.d.f as Foe | undefined, x = k.d.X, y = A.G - 76; A.sfx('saw', .8, .9 + t * .3, x); for (let i = 0; i < 8; i++) A.fx.emit({ tex: shapes().square, x: x - k.dir * 60, y, vx: -k.dir * A.rnd(40, 320), vy: A.rnd(-300, -40), g: 1100, life: A.rnd(.3, .6), r: A.rnd(0, 6), vr: A.rnd(-9, 9), s0: A.rnd(.1, .24), s1: 0, tint: i % 2 ? 0xe6c79a : 0xcfc4b8 }); if (f?.alive) A.hit(f, { dmg: 3, kind: 'cut', dir: k.dir, kx: 0, quiet: true }); }] as [number, (k: Cast) => void]),
        [.84, k => { const A = k.A, f = k.d.f as Foe | undefined, x = k.d.X; A.sfx('cut', 1, .8, x); A.paint(.2, 'front', (g, q) => { const w = 260 * ease.out3(q); g.poly([x - w, A.G - 77, x, A.G - 84 + 6 * q, x + w, A.G - 77, x, A.G - 70 - 6 * q]).fill({ color: 0xf3eadc, alpha: 1 - q }); }); if (f?.alive) { f.held = false; f.drop('grab'); A.hit(f, { dmg: 15, kind: 'cut', dir: k.dir, kx: 0, ky: 0, stop: .13, at: { x, y: A.G - 76 } }); f.put('split', 3.3); } for (const o of A.circle(x, A.G - 80, 130)) if (o !== f) A.hit(o, { dmg: 15, kind: 'cut', dir: k.dir, kx: 200 }); A.word('−50%', x + k.dir * 20, A.G - 310, { ui: true, size: 62, color: 0xe0806a, T: 1.1 }); A.shake(.3); }]],
      end(k) { const f = k.d.f as Foe | undefined; if (f && f.has('grab')) { f.held = false; f.drop('grab'); } },
    },
    {
      name: 'C’era una volta…', cd: 80, T: 4.3, cancel: 4, safe: [0, 4.4], grav: 1, text: 'Apre un libro grande come la stanza. Cavaliere, drago, fata e re recitano la storia del ticket addosso ai bersagli. Poi il libro si chiude.',
      icon: g => { pageIcon(g, -17, 4, 25, 38, -9, CREAM); pageIcon(g, 17, 4, 25, 38, 9, CREAM); star(g, 0, -27, 11, 5); },
      start(k) { k.vx = 0; tale(k); for (const f of k.A.near(k.d.x, 760)) f.put('stun', 1); },
      clip(p, c) { still(p, c); p.armFz = -1; const t = c.t; narr(p, t); let act = false; SCENE.forEach((s, i) => { const u = t - s; if (u > 0 && u < .55) { act = true; perform(i, p, u); } }); if (!act && t > .3 && t < SLAM - .3) { p.tor += 2 * Math.sin(t * 5); p.head += 3 * Math.sin(t * 5 - .8); } p.e3 = (t * .8) % 1; foot(p, 'N', p.fNx, 0); foot(p, 'F', p.fFx, 0); },
      tick(k) { if (k.t < SLAM) for (const f of k.A.near(k.d.x, 700)) { f.put('stun', .3); const to = clamp(f.x, k.d.x - 150, k.d.x + 150); if (Math.abs(to - f.x) > 2) f.vx = clamp((to - f.x) * 7, -1500, 1500); } },
      at: [
        [SCENE[0] + HITS[0], k => { const A = k.A, x = k.d.x; A.slash(x - 70, A.G - 118, 210, -1.5, 1.35, { w: 54, tint: PAPER, core: 0xfffaf0, T: .3, flat: .86 }); A.sfx('cut', .9, .9); sting(k, 12, 7, { kind: 'cut', dir: 1, kx: 60, stop: .06 }); }],
        [SCENE[1] + HITS[1], k => { const A = k.A, x = k.d.x, o = k.d.cast[1]?.a, sx = (o?.x ?? x + 260) - 60, sy = A.G - 152; A.sfx('fwoosh', 1, .8); A.paint(.42, 'front', (g, q, t) => { g.position.set(sx, sy); blaze(g, -1, 470 * ease.out3(clamp(q * 2.4)), 92, t * 26, 1 - smooth((q - .55) / .45)); }); for (let i = 0; i < 12; i++) A.fx.emit({ tex: shapes().tri, x: sx - A.rnd(60, 400), y: sy + A.rnd(-40, 60), vx: -A.rnd(60, 300), vy: -A.rnd(60, 420), g: 260, drag: 1.4, life: A.rnd(.3, .7), delay: i * .02, r: A.rnd(0, 6), vr: A.rnd(-8, 8), s0: A.rnd(.12, .3), s1: 0, tint: i % 2 ? 0xe0683c : 0xffc46b }); sting(k, 12, 7, { kind: 'fire', dir: -1, kx: 90, stop: .05 }); }],
        [SCENE[2] + HITS[2], k => { const A = k.A, o = k.d.cast[2]?.a; targets(k).forEach((f, i) => { const x0 = (o?.x ?? k.d.x - 200) + 80, y0 = A.G - 190; A.paint(.16, 'front', (g, q) => { const x = lerp(x0, f.cx, ease.in3(q)), y = lerp(y0, f.cy - 20, ease.in3(q)) - 60 * Math.sin(q * Math.PI); g.position.set(x, y); g.rotation = q * 7; g.star(0, 0, 5, 26, 11).fill(0xffe2ae).star(0, 0, 5, 14, 6).fill(0xfffaf0); }); A.later(.14, () => { A.hit(f, { dmg: i ? 7 : 12, kind: 'light', dir: 1, kx: 30, ky: 0, stun: 1, stop: .05 }); for (let j = 0; j < 7; j++) A.fx.emit({ tex: shapes().star, x: f.cx, y: f.cy, vx: A.rnd(-300, 300), vy: A.rnd(-420, 60), g: 500, life: A.rnd(.4, .8), vr: A.rnd(-8, 8), s0: A.rnd(.14, .34), s1: 0, tint: j % 2 ? 0xffe2ae : 0xf0c8d8 }); }); }); A.sfx('chime', 1, 1.2); }],
        [SCENE[3] + HITS[3], k => { const A = k.A, x = k.d.x, o = k.d.cast[3]?.a, bx = (o?.x ?? x + 250) - 20, by = A.G - 316, lab = txt('A che punto siamo?', { font: UI, bold: true, size: 34, color: 0x2b2730, anchor: [.5, .5] }), c = new Container(), g = new Graphics(), w = lab.width / 2 + 24; g.poly([-w, -30, w + 4, -33, w, 28, 26, 27, 8, 58, 0, 28, -w - 4, 30]).fill(0xfffaf0).stroke({ color: 0x2b2730, width: 4 }); c.addChild(g, lab); c.position.set(bx - 50, by); A.add(c, 'front', (_d, t) => { c.scale.set(ease.outBack(clamp(t / .14), 2.6)); return t < .5; }); A.sfx('gong', .7, 1.4); A.paint(.36, 'front', (q, u) => { for (let j = 0; j < 3; j++) { const v = clamp(u * 1.4 - j * .16); if (v > 0 && v < 1) q.arc(bx - 20, A.G - 170, 60 + 340 * v, 2.5, 3.8).stroke({ color: j ? GOLD : 0xfffaf0, width: 13 * (1 - v), alpha: 1 - v }); } }); sting(k, 12, 7, { kind: 'voice', dir: -1, kx: 60, stop: .06 }); A.shake(.2); }],
        [SLAM - .06, k => { for (const f of targets(k)) f.put('flat', 1.6); }],
        [SLAM, k => {
          const A = k.A, x = k.d.x as number, s = piece('linsim', 'cover', .88), c = new Container(); c.addChild(s); c.position.set(x, A.G + 6); A.sfx('boom', 1, .9); A.sfx('thud', 1, .6); A.shake(1); A.flashScreen(PAPER, .5, .26); A.slow(.4, .3); targets(k).forEach((f, i) => { A.hit(f, { dmg: i ? 38 : 52, kind: 'paper', dir: Math.sign(f.x - x) || 1, kx: 0, ky: 0, stop: .18, crit: !i }); f.put('flat', 1.5); });
          A.add(c, 'front', (_d, t) => { const b = Math.exp(-t * 11) * Math.cos(t * 40), o = smooth((t - .78) / .22); s.scale.set(.88 * (1 + .05 * b), .88 * (1 - .32 * b)); c.y = A.G + 6 - 30 * Math.max(0, Math.sin(clamp((t - .08) / .16) * Math.PI)) * .5; c.alpha = 1 - o; if (o > 0 && !k.d.fly) { k.d.fly = true; for (let i = 0; i < 5; i++) pages(k.kit, x + (i - 2) * 170, A.G - 60, 9, 620); A.sfx('flip', 1, 1); } return t < 1; });
          for (const d of [-1, 1]) { A.fx.dust(x + d * 430, A.G, d, 14, 2.2); A.fx.dust(x + d * 250, A.G + 60, d, 8, 1.6); } pages(k.kit, x, A.G - 50, 26, 900); A.word('Fine.', x, A.G - 190, { size: 130, color: 0xf3eadc, rot: -.04, T: 1.15, layer: 'front' }); A.rush(game.W / 2, 800, .4, PAPER, 26);
        }],
      ], end(k) { k.a.view.alpha = 1; },
    },
  ],
  plan(k) { const a = k.a, F = k.A.near(a.x, 900); if (!F.length) return -1; const d = Math.abs(F[0].x - a.x); if (k.ready(3)) return 3; const s = k.m.dbl as Dbl | null; if (s && !s.swapped && s.t > .5 && d < 160) { swapPlaces(k); return -1; } if (k.ready(0) && !s) return 0; if (k.ready(2) && d < 360) return 2; if (k.ready(1) && d < FAR) return 1; return -1; },
};
