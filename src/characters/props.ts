import { Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { ATLAS } from '../engine/assets';
import { Spring, TAU, clamp, damp, lerp, noise1, smooth, sstep } from '../engine/math';
import { shapes } from '../fx/fx';
import type { V2 } from '../rig/rig';
import type { Actor } from './actor';

/**
 * ACCESSORI ANIMATI — ologrammi, anelli, aquilone, pallina...
 * Forme e colori ricalcano quelli della tavola; le coordinate sono in pixel della tavola.
 * Le pose comunicano con gli accessori tramite i canali e0..e3 (vedi moves.ts).
 */
export interface Prop { trail?: number; ownDouble?: boolean; update(dt: number): void }

const ORANGE = 0xf39a3c, ORANGE_L = 0xffc877, TEAL = 0x7fc9c8, TEAL_L = 0xa6dedb, GREEN = 0xc6d58e, GREEN_L = 0xe0ebb4, YELLOW = 0xdbe07a, AMBER = 0xffc46b, CREAM = 0xe6dacd;

const glow = (tint: number, w: number, h: number, a: number) => { const s = new Sprite(shapes().glow); s.anchor.set(.5); s.tint = tint; s.width = w; s.height = h; s.alpha = a; s.blendMode = 'add'; return s; };
const poly = (g: Graphics, p: V2[]) => g.poly(p.flat(), true);
/** contenitore che segue un punto del corpo e si apre/chiude con una molla; quando il corpo si gira si spegne e si riaccende dall'altra parte */
class Holo {
  readonly c = new Container(); open = 0; private s = new Spring(0, 210, 17); private flick = 0;
  constructor(private a: Actor, readonly o: V2, layer: 'infront' | 'behind' = 'infront') { a[layer].addChild(this.c); this.c.visible = false; }
  /** disegna in coordinate tavola: l'origine è il punto o */
  P(x: number, y: number): V2 { return [this.a.rig.atlas.flip ? this.o[0] - x : x - this.o[0], y - this.o[1]]; }
  place(x: number, y: number, target: number, dt: number, rot = 0) {
    const v = clamp(this.s.step(target, dt), 0, 1.15); this.open = v; const k = this.a.k, d = this.a.rig.side, f = d < 0 ? -1 : 1, on = sstep(.1, .85, Math.abs(d));
    this.flick = noise1(this.a.ctx.T * 17, 3); this.c.visible = v * on > .03; this.c.position.set(x, y); this.c.rotation = rot * f;
    this.c.scale.set(k * f * lerp(.35, 1, v * on), k * v * lerp(.6, 1, on)); this.c.alpha = clamp(v * 1.2) * on * (.9 + .1 * this.flick);
  }
}
/** nel mondo, con una durata propria */
function timed(a: Actor, life: number, build: (c: Container) => ((q: number) => void) | void) {
  if (!a.fx) return; const c = new Container(); c.position.set(a.view.x, a.view.y); const up = build(c); a.fx.timed(c, life, q => { up?.(q); });
}

// ------------------------------------------------------------------ SARLUC
function sarluc(a: Actor): Prop {
  const h = new Holo(a, [532, 298]), P = (x: number, y: number) => h.P(x, y), frame = new Graphics(), net = new Graphics();
  h.c.addChild(glow(ORANGE, 190, 190, .3), frame, net); h.c.children[0].position.set(...P(550, 262));
  poly(frame, [P(509, 246), P(579, 219.4), P(584.4, 302.4), P(509, 300.6)]).fill({ color: ORANGE, alpha: .13 }).stroke({ color: ORANGE, width: 1.8, alpha: .95 });
  for (const [x0, y0, x1, y1] of [[525, 251, 544, 245], [523, 256, 528, 254], [566, 240, 577, 236.5], [545, 243, 550, 241]]) frame.moveTo(...P(x0, y0)).lineTo(...P(x1, y1)).stroke({ color: ORANGE, width: 1.6, alpha: .55 });
  for (const [x, y, r] of [[569, 232, 2.4], [579, 295, 2.6], [516, 264, 1.8], [516, 272, 1.2]]) frame.circle(...P(x, y), r).fill({ color: ORANGE_L, alpha: .75 });
  // le forme che costruisce: triangolo, quadrato, curva
  const sets: V2[][] = [[[556.4, 244.6], [573.6, 284], [533.2, 284]], [[538, 252], [570, 246], [572, 285], [534, 284]], [[530, 282], [545, 246], [562, 270], [576, 244]], [[556, 240], [576, 262], [556, 288], [534, 264]]];
  let cur = 0, mix = 1, prev = 0, wasFlair = 0;
  const box = new Graphics(); a.behind.addChild(box); let bv = 0;
  return {
    trail: ORANGE, ownDouble: true,
    update(dt) {
      const p = a.pose, m = a.at('hF', [532, 297]); h.place(m.x, m.y - 2, p.e0, dt, a.rig.boneAngle('hF') * .004);
      if (p.e3 > .02 && p.e3 < .98) { const n = p.e3 < .3 ? 0 : p.e3 < .52 ? 1 : p.e3 < .76 ? 2 : 3; if (n !== wasFlair) { prev = cur; cur = n; mix = 0; wasFlair = n; } } else if (wasFlair) { prev = cur; cur = 0; mix = 0; wasFlair = 0; }
      mix = Math.min(1, mix + dt * 3.6); const e = smooth(mix), A = sets[prev], B = sets[cur], n = Math.max(A.length, B.length), T = a.ctx.T; net.clear();
      if (h.c.visible) {
        const pts = Array.from({ length: n }, (_, i) => { const u = A[Math.min(i, A.length - 1)], v = B[Math.min(i, B.length - 1)]; return P(lerp(u[0], v[0], e) + noise1(T * .8, i) * 1.4, lerp(u[1], v[1], e) + noise1(T * .8, i + 9) * 1.4); });
        const curve = cur === 2; net.moveTo(...pts[0]);
        if (curve) net.bezierCurveTo(...pts[1], ...pts[2], ...pts[Math.min(3, n - 1)]); else { for (const q of pts.slice(1, B.length)) net.lineTo(...q); net.closePath(); }
        net.stroke({ color: ORANGE_L, width: 3, alpha: .95 }); for (const q of pts.slice(0, Math.max(B.length, 3))) net.circle(...q, 4.6).fill(0xffe2ae).circle(...q, 7).stroke({ color: ORANGE, width: 1.4, alpha: .6 });
      }
      // scatto: selezione rettangolare che lo trascina
      bv = damp(bv, p.e2, 26, dt); box.clear();
      if (bv > .04) {
        const f = a.facing, k = a.k, x0 = -118 * k * bv * f, x1 = 82 * k * f, y0 = -300 * k, y1 = -2; box.alpha = bv;
        box.rect(Math.min(x0, x1), y0, Math.abs(x1 - x0), y1 - y0).fill({ color: ORANGE, alpha: .1 }).stroke({ color: ORANGE, width: 2 });
        for (const x of [x0, x1]) for (const y of [y0, y1]) box.rect(x - 4, y - 4, 8, 8).fill(0xfff2dd).stroke({ color: ORANGE, width: 1.6 });
      }
      if (a.state === 'djump' && p.e1 > .8 && !fired) { fired = true; bezier(); } if (a.state !== 'djump') fired = false;
    },
  };
  var fired = false;
  function bezier() {                                   // la curva su cui si appoggia
    timed(a, .55, c => { const g = new Graphics(); c.addChild(g); return q => {
      const w = 74 * smooth(q * 5), s = 1 - sstep(.45, 1, q), d = 13 * Math.sin(Math.min(1, q * 3) * Math.PI); c.alpha = s; g.clear();
      g.moveTo(-w, 4).bezierCurveTo(-w * .4, 4 + d * 1.6, w * .4, 4 + d * 1.6, w, 4).stroke({ color: ORANGE_L, width: 4 });
      g.moveTo(-w, 4).lineTo(-w * .45, 26).moveTo(w, 4).lineTo(w * .45, 26).stroke({ color: ORANGE, width: 1.6, alpha: .8 });
      for (const x of [-w, w]) g.rect(x - 5, -1, 10, 10).fill(0xfff2dd).stroke({ color: ORANGE, width: 2 }); for (const x of [-w * .45, w * .45]) g.circle(x, 26, 4.5).fill(ORANGE);
    }; });
  }
}

// ------------------------------------------------------------------ CAPFRA
type Bust = (g: Graphics, x: number, y: number, s: number, f: number) => void;
const BUSTS: Bust[] = [
  (g, x, y, s, f) => { const q = (a: number, b: number): V2 => [x + a * s * f, y + b * s]; g.ellipse(...q(0, -34), 8.6 * s, 12.4 * s).fill(TEAL_L); poly(g, [q(-4, -26), q(4, -26), q(5, -18), q(13, -8), q(14, 4), q(-15, 4), q(-12, -8), q(-4, -17)]).fill(TEAL_L); g.moveTo(...q(7, -43)).quadraticCurveTo(...q(8, -54), ...q(13, -52)).stroke({ color: TEAL_L, width: 2 * s }); },
  (g, x, y, s, f) => { const q = (a: number, b: number): V2 => [x + a * s * f, y + b * s]; poly(g, [q(-16, -16), q(-15, -38), q(-7, -51), q(5, -52), q(15, -42), q(16, -28), q(17, -24), q(14, -21), q(12, -16), q(5, -15), q(5, -11), q(11, -4), q(12, 5), q(-13, 5), q(-11, -4), q(-4, -11), q(-7, -15)]).fill(TEAL_L); },
  (g, x, y, s, f) => { const q = (a: number, b: number): V2 => [x + a * s * f, y + b * s]; poly(g, [q(-13, -30), q(-16, -44), q(-9, -42), q(-8, -53), q(-1, -47), q(6, -54), q(8, -45), q(15, -46), q(12, -35), q(13, -26), q(7, -18), q(5, -13), q(14, -6), q(15, 5), q(-15, 5), q(-13, -6), q(-5, -13), q(-8, -19)]).fill(TEAL_L); },
  (g, x, y, s, f) => { const q = (a: number, b: number): V2 => [x + a * s * f, y + b * s]; poly(g, [q(-11, -20), q(-12, -44), q(-5, -51), q(8, -50), q(13, -42), q(20, -39), q(13, -36), q(13, -21), q(5, -16), q(6, -11), q(18, -5), q(20, 5), q(-20, 5), q(-18, -5), q(-6, -11), q(-6, -16)]).fill(TEAL_L); },
];
function capfra(a: Actor): Prop {
  const h = new Holo(a, [1455, 300]), P = (x: number, y: number) => h.P(x, y), g = new Graphics(), top = new Graphics(), busts = BUSTS.map(b => { const q = new Graphics(); b(q, 0, 0, 1, 1); return q; });
  h.c.addChild(glow(TEAL, 230, 210, .3), g, top, ...busts); h.c.children[0].position.set(...P(1470, 250));
  poly(g, [P(1431, 222.4), P(1515.4, 210.4), P(1500.6, 287.2), P(1420.6, 284.6)]).fill({ color: TEAL, alpha: .14 }).stroke({ color: TEAL_L, width: 2, alpha: .95 });
  poly(top, [P(1447, 202), P(1502, 190), P(1498.6, 209), P(1444.4, 215)]).fill({ color: TEAL, alpha: .08 }).stroke({ color: TEAL, width: 1.3, alpha: .8 }); top.moveTo(...P(1472, 199)).lineTo(...P(1471, 211)).stroke({ color: TEAL, width: 1, alpha: .7 });
  poly(top, [P(1453, 211), P(1455, 206), P(1463, 204), P(1463, 209)]).fill({ color: TEAL_L, alpha: .7 }); poly(top, [P(1481, 203), P(1484, 199), P(1490, 198), P(1491, 201)]).fill({ color: TEAL_L, alpha: .7 });
  let L = 0, R = 1, sw = 1, last = 0, fired = false;
  const slot = [P(1447, 277), P(1482, 279)];
  return {
    trail: TEAL, ownDouble: true,
    update(dt) {
      const p = a.pose, T = a.ctx.T, m = a.at('hF', [1455, 300]); h.place(m.x, m.y - 3 + Math.sin(T * 1.7) * 2.4, p.e0, dt);
      top.position.y = Math.sin(T * 1.7 - .8) * 2.4;
      const n = p.e3 > .02 && p.e3 < .72 ? 1 + Math.floor((p.e3 - .02) / .175) : 0; if (n !== last && n) { sw = 0; } if (sw < .5 && sw + dt * 4 >= .5) { L = (L + 1) % 4; R = (L + 1 + (n % 2)) % 4; } last = n; sw = Math.min(1, sw + dt * 4);
      const k = Math.abs(Math.cos(sw * Math.PI)); busts.forEach((b, i) => { b.visible = i === L || i === R; const s = slot[i === L ? 0 : 1]; b.position.set(s[0], s[1]); b.scale.set((i === L ? 1 : -1) * (i === L ? .9 : 1.05) * Math.max(.05, k), i === L ? .9 : 1.05); });
      const u = a.rig.uniforms.uFlash, e = a.state === 'dash' ? p.e2 : 0; u[0] = .5; u[1] = .79; u[2] = .78; u[3] = damp(u[3], e * .85, 30, dt);
      if (a.state === 'djump' && !fired) { fired = true; a.fx?.ghost(a, TEAL, .7, .5); a.fx?.ring(a.x, a.y - 4, 80, TEAL_L, .4); for (let i = 0; i < 6; i++) a.fx?.emit({ tex: shapes().square, x: a.x + a.fx.rnd() * 40, y: a.y - a.fx.rnd(0, 60), vy: a.fx.rnd(-60, 120), life: a.fx.rnd(.3, .6), s0: a.fx.rnd(.2, .5), s1: 0, tint: TEAL_L, add: true }); } if (a.state !== 'djump') fired = false;
    },
  };
}

// ------------------------------------------------------------------ CICGIU
function cicgiu(a: Actor): Prop {
  const back = new Graphics(), front = new Graphics(), tag = new Graphics(); a.behind.addChild(back); a.infront.addChild(front); let g0 = 0, spin = 0, pw = 0; let fired = false, dashed = false;
  tag.moveTo(-14, -16).lineTo(-31, 0).lineTo(-13, 13).stroke({ color: GREEN_L, width: 5.2 }).moveTo(7, -28).lineTo(-7, 20).stroke({ color: GREEN_L, width: 5.2 }).moveTo(16, -20).lineTo(33, -7).lineTo(15, 10).stroke({ color: GREEN_L, width: 5.2 });
  const tagC = new Container(); tagC.addChild(glow(GREEN, 150, 120, .28), tag); let th = .5, fc = a.facing;   // fc: verso ammorbidito, l'orbita non scatta quando ci si gira
  const ring = (cy: number, rx: number, ry: number, ph: number, tilt: number, w: number, al: number) => {
    const N = 40, k = a.k, f = fc;
    for (let i = 0; i < N; i++) {
      const t0 = i / N * TAU, t1 = (i + 1.12) / N * TAU, m = (t0 + t1) / 2, v = .5 + .5 * Math.cos(m * 1 - ph), g = Math.sin(m) < 0 ? back : front; if (v < .12) continue;
      const q = (t: number): V2 => [Math.cos(t) * rx * k, (cy + Math.sin(t) * ry + Math.cos(t) * tilt * f) * k]; g.moveTo(...q(t0)).lineTo(...q(t1)).stroke({ color: GREEN_L, width: w * k * (.4 + v), alpha: al * v });
    }
  };
  return {
    trail: GREEN, ownDouble: true,
    update(dt) {
      const p = a.pose, T = a.ctx.T; fc = damp(fc, a.facing, 8, dt); g0 = damp(g0, p.e0 * (a.state === 'dash' ? 0 : 1), 9, dt); pw = damp(pw, Math.max(p.e3, p.e1), 7, dt); spin += dt * (1.1 + 5 * pw); back.clear(); front.clear();
      const nk = a.at('torso', [160, 716]), dy = nk.y / a.k, lx = -a.vx / a.k * .03; back.position.x = front.position.x = nk.x + lx * a.k;
      if (g0 > .03) { const o = g0 * (1 + .16 * pw); ring(dy + 14 + Math.sin(T * 1.9) * 3, 140 * o, 27 * o, spin, 5, 3, .85 * g0); ring(dy + 20 + Math.sin(T * 1.9 - .5) * 3, 131 * o, 22 * o, spin - .5, 5, 2, .6 * g0); ring(dy + 68 + Math.sin(T * 1.9 - 1) * 4, 128 * o, 24 * o, -spin * .8 + 2, -4, 2.6, .6 * g0); if (pw > .2) ring(dy - 48, 100 * o, 18 * o, spin * 1.3 + 1, 3, 2.4, pw * .8); }
      th += dt * (pw > .2 ? 3 : 0); const home = .42 + .2 * Math.sin(T * .8); if (pw <= .2) th = damp(((th + Math.PI) % TAU) - Math.PI, home, 2.5, dt);
      const f = fc, c = Math.cos(th), s = Math.sin(th), layer = s < -.05 ? a.behind : a.infront; if (tagC.parent !== layer) layer.addChild(tagC);
      tagC.visible = g0 > .05; tagC.position.set(nk.x + (c * 108 * f + lx) * a.k, nk.y + (-14 + s * 24 + Math.sin(T * 2.3) * 4) * a.k); tagC.scale.set(a.k * g0 * lerp(.72, 1, (s + 1) / 2)); tagC.rotation = .12 * Math.sin(T * 1.3); tagC.alpha = g0 * lerp(.45, 1, sstep(-.6, .2, s));
      const F = a.fx; if (!F) return;
      if (a.state === 'djump' && !fired) { fired = true; F.ring(a.x, a.y - 8, 110, GREEN_L, .5); F.ring(a.x, a.y - 8, 64, GREEN, .4); } if (a.state !== 'djump') fired = false;
      if (a.state === 'dash' && !dashed) { dashed = true; for (let i = 0; i < 12; i++) F.emit({ tex: shapes().square, x: a.x + F.rnd() * 26, y: a.y - F.rnd(10, 230), vx: -a.facing * F.rnd(20, 160), life: F.rnd(.25, .6), s0: F.rnd(.15, .5), s1: 0, sx: F.rnd(.6, 2.4), tint: GREEN_L, add: true }); } if (a.state !== 'dash') dashed = false;
    },
  };
}

// ------------------------------------------------------------------ LINSIM
function linsim(a: Actor): Prop {
  const h = new Holo(a, [366, 766]), P = (x: number, y: number) => h.P(x, y), g = new Graphics(), ink = new Graphics(); h.c.addChild(glow(GREEN, 180, 190, .26), g, ink); let fired = false, em = 0, typed = 1;
  poly(g, [P(332.4, 739.4), P(392, 726.6), P(399.4, 789.4), P(338.2, 805.6)]).fill({ color: GREEN, alpha: .15 }).stroke({ color: GREEN_L, width: 2.2 });
  const L: [number, number, number, number][] = [[343, 748, 353, 746], [355, 745, 385, 739], [348, 756, 370, 751.5], [374, 751, 384, 749], [350, 766, 382, 759], [357, 776, 382, 770], [351, 789, 371, 784]];
  const page = (x: number, y: number, vx: number, vy: number, tint = 0xcfc4b8) => a.fx?.emit({ tex: shapes().page, x, y, vx, vy, g: 130, drag: 2.2, life: a.fx.rnd(.5, .95), r: a.fx.rnd(0, 6), vr: a.fx.rnd(-9, 9), s0: a.fx.rnd(.26, .44), s1: .1, tint, a0: .95, a1: 0, hold: .5, back: a.fx.rnd() > 0 });
  return {
    trail: 0x5a5458, ownDouble: true,
    update(dt) {
      const p = a.pose, T = a.ctx.T; typed = p.e3 > .02 && p.e3 < .98 ? (p.e3 < .3 ? 1 - p.e3 / .3 : sstep(.45, .95, p.e3)) : damp(typed, 1, 5, dt);
      h.place(a.rig.side * 97 * a.k + Math.sin(T * .9) * 3, (-148 + Math.sin(T * 1.5) * 5) * a.k, p.e0, dt, Math.sin(T * .7) * .03); ink.clear();
      let left = typed * L.length; for (const [x0, y0, x1, y1] of L) { const q = clamp(left--); if (q <= 0) break; ink.moveTo(...P(x0, y0)).lineTo(...P(lerp(x0, x1, q), lerp(y0, y1, q))).stroke({ color: GREEN_L, width: 3.6 }); }
      if (typed >= 1) { ink.moveTo(...P(349, 757)).lineTo(...P(350.5, 767)).stroke({ color: GREEN_L, width: 2 }); ink.moveTo(...P(350, 778)).lineTo(...P(351, 789)).stroke({ color: GREEN_L, width: 2 }); }
      const F = a.fx; if (!F) return;
      if (a.state === 'djump' && !fired) { fired = true; for (let i = 0; i < 7; i++) page(a.x + F.rnd() * 34, a.y - 6, F.rnd() * 260, F.rnd(-120, 60)); F.ring(a.x, a.y - 4, 70, 0xcfc4b8, .35); } if (a.state !== 'djump') fired = false;
      if (a.state === 'dash') { em -= dt; if (em <= 0) { em = .03; page(a.x - a.facing * 20, a.y - F.rnd(30, 190), -a.facing * F.rnd(40, 220), F.rnd(-140, 40)); } }
    },
  };
}

// ------------------------------------------------------------------ MADSTE
function madste(a: Actor): Prop {
  let em = 0, bolt = 2;
  return {
    trail: 0x9c5b4e, ownDouble: true,
    update(dt) {
      const F = a.fx, p = a.pose; if (!F) return; const A = a.at('hF', [1125, 244]), B = a.at('hF', [1190, 221]), dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, r = Math.atan2(uy, ux), x = a.view.x + B.x, y = a.view.y + B.y;
      const loud = a.state === 'djump' || a.state === 'dash' ? p.e1 : a.state === 'flair' ? p.e0 : 0;
      if (loud > .3) { em -= dt; if (em <= 0) { em = a.state === 'flair' ? .13 : .055; const v = 330; F.emit({ tex: shapes().arc, x: x + ux * 6, y: y + uy * 6, vx: ux * v + a.vx * .2, vy: uy * v, drag: 2.4, life: .42, r, s0: .16 * a.k * 1.6, s1: .85 * a.k * 1.4, tint: CREAM, a0: .95, a1: 0, hold: .15 }); if (F.rnd() > .2) F.emit({ tex: shapes().bolt, x: x + ux * 40 + F.rnd() * 30, y: y + uy * 40 + F.rnd() * 30, vx: ux * 160, vy: uy * 160, life: .2, r: F.rnd(-.6, .6), s0: F.rnd(.14, .3), s1: .1, tint: 0xf4ebe0, hold: .6 }); } }
      bolt -= dt; if (bolt <= 0 && a.state === 'idle') { bolt = 1.4 + F.rnd(0, 2.4); F.emit({ tex: shapes().bolt, x: x - ux * 14 * a.k, y: y - 66 * a.k, vy: -14, life: .5, r: .12 * a.facing, s0: .36 * a.k, s1: .3 * a.k, sx: a.facing, tint: CREAM, a0: 1, a1: 0, hold: .55 }); }
    },
  };
}

// ------------------------------------------------------------------ BARDAL
function bardal(a: Actor): Prop {
  const ball = new Graphics().circle(0, 0, 8).fill(YELLOW).moveTo(-6, -4).quadraticCurveTo(0, 0, -5, 6).stroke({ color: 0xf6f4d2, width: 1.6 }); a.infront.addChild(ball); let v = 0, last = 0, fired = false;
  return {
    trail: 0xd8a24a,
    update(dt) {
      const p = a.pose, k = a.k, q = (a.ctx.T / .62) % 1, h = q < .5 ? 1 - Math.pow(2 * q, 2) : 1 - Math.pow(2 * (1 - q), 2), r = a.at('hF', [851, 306]); v = damp(v, p.e0, p.e0 > .5 ? 7 : 16, dt); ball.visible = v > .04;
      const top = r.y + 58 * k; ball.position.set(r.x, lerp(-8 * k, top, h)); ball.scale.set(k * v, k * v * (q > .46 && q < .54 ? .72 : 1)); ball.rotation = a.ctx.T * 9;
      const F = a.fx; if (F && v > .8 && last < .5 && q >= .5) F.dust(a.view.x + r.x, a.view.y, 0, 1, .38); last = q;
      if (F && a.state === 'flair' && a.ctx.q > .4 && !fired) { fired = true; const m = a.at('hF', [851, 306]); F.emit({ tex: shapes().dot, x: a.view.x + m.x, y: a.view.y + m.y, vx: a.facing * 1500, vy: -190, g: 500, life: .7, s0: .55 * k, s1: .5 * k, tint: YELLOW, a1: .3 }); F.streaks(a.view.x + m.x, a.view.y + m.y, a.facing, 3, YELLOW, 16); } if (a.state !== 'flair') fired = false;
    },
  };
}

// ------------------------------------------------------------------ BECALE
function becale(a: Actor): Prop {
  let em = 0, hic = 2.5;
  return {
    trail: AMBER, ownDouble: true,
    update(dt) {
      const F = a.fx, p = a.pose; if (!F) return; const B = a.at('hF', [847, 688]), C = a.at('hF', [832, 780]), dx = B.x - C.x, dy = B.y - C.y, d = Math.hypot(dx, dy) || 1, x = a.view.x + B.x, y = a.view.y + B.y;
      if (a.state === 'djump' && p.e1 > .25) { em -= dt; while (em <= 0) { em += .012; const s = F.rnd(.18, .5); F.emit({ tex: F.rnd() > -.2 ? shapes().bubble : shapes().puff[1], x, y, vx: dx / d * 420 + F.rnd() * 110 + a.vx * .3, vy: dy / d * 420 + F.rnd() * 110, drag: 3, g: 240, life: F.rnd(.25, .55), s0: s * .8, s1: s * .3, tint: F.rnd() > 0 ? 0xf3e3c3 : AMBER, a0: .9 }); } }
      if (a.state === 'dash') { em -= dt; if (em <= 0) { em = .04; F.emit({ tex: shapes().bubble, x, y, vx: F.rnd() * 60, vy: F.rnd(-120, 0), g: 300, life: .5, s0: F.rnd(.15, .35), tint: AMBER }); } }
      hic -= dt; if (hic <= 0 && p.sip < .05 && (a.state === 'idle' || a.state === 'flair')) { hic = F.rnd(1.6, 3.6); const m = a.at('head', [798, 652]); for (let i = 0; i < 3; i++) F.emit({ tex: shapes().bubble, x: a.view.x + m.x, y: a.view.y + m.y, vx: a.facing * F.rnd(10, 40), vy: F.rnd(-70, -30), drag: .6, delay: i * .12, life: F.rnd(.8, 1.4), s0: F.rnd(.14, .3) * a.k * 1.4, s1: .1, tint: 0xe9dcc6, a0: .8 }); }
    },
  };
}

// ------------------------------------------------------------------ BENMIR
function benmir(a: Actor): Prop {
  const f = ATLAS.benmir.frames.kite, sc = ATLAS.benmir.scale, tex = new Texture({ source: a.texture.source, frame: new Rectangle(f.x, f.y, f.w, f.h) }), kite = new Container(), lines = new Graphics();
  const G: V2 = [1058, 914], c0: V2 = [1165, 598], side = [1, -1].map(m => { const s = new Sprite(tex); s.scale.set(m / sc, 1 / sc); s.position.set(m * (f.ox + G[0] - c0[0]), f.oy + G[1] - c0[1]); return s; }); kite.addChild(...side); a.behind.addChild(lines, kite);
  const X = new Spring(107, 34, 7), Y = new Spring(-316, 44, 9), R = new Spring(0, 60, 9); let first = true, fc = a.facing, was = 1, hx0 = 0, slip = 0;
  return {
    trail: 0xb9ada6, ownDouble: true,
    update(dt) {
      const k = a.k, T = a.ctx.T, p = a.pose; fc = damp(fc, a.facing, 9, dt); const v = a.vx / k;                      // coordinate non specchiate: il kite è nel vento, non sul corpo
      const tx = 96 * fc - v * .16 + 16 * Math.sin(T * .9), ty = -322 - 26 * p.e1 + Math.abs(v) * .012 - (a.vy / k) * .05 + 11 * Math.sin(T * 1.7); if (first) { X.set(tx); Y.set(ty); first = false; }
      X.step(tx, dt); Y.step(ty, dt); R.step(clamp((X.x - 30 * fc) * .0016 + X.v * .0006, -.6, .6), dt); if (p.e1 > .4) Y.kick(-dt * 900);
      // cambiando lato passa sopra la testa e si inclina: i due versi si danno il cambio, non si ribalta
      const w = sstep(-.45, .45, fc), bank = 1 - Math.abs(fc); side[0].alpha = clamp(w * 2); side[1].alpha = clamp(2 - w * 2); kite.setChildIndex(side[w > .5 ? 0 : 1], 1);
      kite.position.set(X.x * k, Y.x * k); kite.scale.set(k * (1 - .1 * bank), k * (1 - .06 * bank)); kite.rotation = R.x + .05 * Math.sin(T * 2.3) - .3 * bank * a.facing;
      // guidata da un'abilità: la vela resta sempre rivolta alla mano che la tiene
      const W = a.sail; if (W && W.q > 0) { X.x = lerp(X.x, W.x / k, W.q); Y.x = lerp(Y.x, W.y / k, W.q); X.v = Y.v = 0; const h = a.rig.handF(.6), dx = h[0] * a.body.scale.x - X.x * k, dy = h[1] * k - Y.x * k, z = k * lerp(1, W.s, W.q), to = Math.atan2(dy, dx) - (w > .5 ? 1.92 : 1.22); kite.position.set(X.x * k, Y.x * k); kite.scale.set(z); kite.rotation = lerp(kite.rotation, Math.atan2(Math.sin(to), Math.cos(to)), W.q); }
      const hand = a.rig.handF(.6), hy = hand[1] * k; let hx = hand[0] * a.body.scale.x; if (a.rig.facing !== was) { was = a.rig.facing; slip += hx0 - hx; } slip *= Math.exp(-14 * dt); hx0 = hx += slip;
      const at = (q: V2): V2 => { const lx = (q[0] - c0[0]) * kite.scale.x * lerp(-1, 1, w), ly = (q[1] - c0[1]) * kite.scale.y, c = Math.cos(kite.rotation), s = Math.sin(kite.rotation); return [kite.x + lx * c - ly * s, kite.y + lx * s + ly * c]; };
      const A = at([1133, 565]), B = at([1166, 590]), C = at([1177, 641]), jx = lerp(kite.x, hx, .42), jy = lerp(kite.y, hy, .42), sag = 5 * k + Math.abs(Math.sin(T * 1.7)) * 4 * k; lines.clear();
      for (const q of [A, B, C]) lines.moveTo(...q).lineTo(jx, jy); lines.stroke({ color: CREAM, width: 1.5 * Math.max(.7, k), alpha: .85 }); lines.moveTo(jx, jy).quadraticCurveTo((jx + hx) / 2 + sag, (jy + hy) / 2 + sag, hx, hy).stroke({ color: CREAM, width: 1.8 * Math.max(.7, k), alpha: .9 });
    },
  };
}

// ------------------------------------------------------------------ FRAIVA
function fraiva(a: Actor): Prop {
  let em = 0, z = 1.5, fired = false;
  const arc = (x: number, y: number, s = 1) => { const F = a.fx!; F.emit({ tex: shapes().bolt, x, y, life: .13, r: F.rnd(-3, 3), s0: F.rnd(.16, .34) * s, s1: .1, tint: 0xfff0cf, hold: .8 }); F.emit({ tex: shapes().glow, x, y, life: .16, s0: .7 * s, s1: .3, tint: AMBER, a0: .5, add: true }); };
  return {
    trail: AMBER, ownDouble: true,
    update(dt) {
      const F = a.fx, p = a.pose; if (!F) return; const m = a.at('torso', [1460, 760]);
      z -= dt; if (z <= 0) { z = a.state === 'flair' && p.e3 > .3 ? .07 : a.state === 'run' ? .5 : F.rnd(1.2, 3); arc(a.view.x + m.x + F.rnd() * 46 * a.k, a.view.y + m.y + F.rnd() * 36 * a.k, a.k * 1.5); }
      if (a.state === 'dash') { em -= dt; if (em <= 0) { em = .035; arc(a.x + a.facing * 74, a.y - F.rnd(50, 190), 1.1); F.emit({ tex: shapes().arc, x: a.x + a.facing * 30, y: a.y - 118, vx: a.vx * .8, life: .14, s0: .9, s1: 1.1, sx: a.facing, tint: AMBER, a0: .6, hold: 0, add: true }); } }
      if (a.state === 'djump' && !fired) { fired = true; F.ring(a.x, a.y, 120, AMBER, .38); F.ring(a.x, a.y, 74, 0xfff0cf, .28); F.sparks(a.x, a.y - 4, 8, AMBER, .8); } if (a.state !== 'djump') fired = false;
    },
  };
}

// ------------------------------------------------------------------ TACMAR
function tacmar(a: Actor): Prop {
  let hit = false;
  return {
    trail: 0xa8573d, ownDouble: true,
    update() {
      const F = a.fx; if (!F) return; const m = a.at('lF', [240, 372]), x = a.view.x + m.x, y = a.view.y + m.y;
      const go = (a.state === 'dash' && a.ctx.q > .2) || (a.state === 'djump' && a.ctx.q > .32) || (a.state === 'flair' && a.ctx.q > .9);
      if (go && !hit) { hit = true; if (a.state === 'dash') { F.emit({ tex: shapes().star, x: x + a.facing * 20, y, vx: a.vx * .7, life: .16, r: .3, s0: 1.3 * a.k, s1: .5, tint: CREAM, hold: .4 }); } else if (a.state === 'djump') { F.emit({ tex: shapes().star, x, y: y - 10, vy: -200, life: .2, s0: 1.1 * a.k, s1: .4, tint: CREAM, hold: .4 }); F.ring(a.x, a.y - 6, 74); } }
      if (a.state !== 'dash' && a.state !== 'djump' && a.state !== 'flair') hit = false;
    },
  };
}

const MAKERS: Record<string, (a: Actor) => Prop> = { sarluc, capfra, cicgiu, linsim, madste, bardal, becale, benmir, fraiva, tacmar };
export const makeProp = (a: Actor): Prop | null => MAKERS[a.id]?.(a) ?? null;
