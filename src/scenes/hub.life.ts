import { Container, Graphics, Sprite, Text } from 'pixi.js';
import { game } from '../engine/app';
import { clamp, damp, ease, lerp, noise1, smooth } from '../engine/math';
import { Rain, halo, leaflet } from '../fx/ambient';
import { Diorama, Pane, floorY, shaftOf } from '../fx/diorama';
import { Fx, shapes } from '../fx/fx';
import { UI } from '../ui/ui';
import LAY from './hub.layout.json';
import { FAR, PANES } from './hub.set';

/**
 * VITA DELL'ATRIO: quello che succede anche se nessuno tocca niente. Ascensori lontani, colleghi sui ponti,
 * capsule nei tubi, il pendolo, una goccia, un piccione con la posta, un topo con il filo.
 */
const G = LAY.ground, WY = floorY(.8);
interface Eye { C: number; W: number; me: { x: number; y: number; vx: number; ground: boolean }; bolt: number }
const PERCH: [number, number][] = [[2286, G - 334], [2980, G - 305], [3300, G - 129], [4214, G - 369], [1838, G - 139]];

export class Life {
  private t = Math.random() * 20; private panes: Pane[] = []; private rains: Rain[] = []; private glass: { s: Sprite; a: number; k: number }[] = []; private tick = 0; private tickN = 0;
  private cabs: { s: Sprite; x: number; y: number; to: number; wait: number }[] = []; private folk: { s: Sprite; k: string; x: number; y: number; a: number; b: number; v: number; t: number }[] = []; private clerks: { s: Sprite; g: Sprite; t: number; on: boolean }[] = [];
  private pills: { s: Sprite; t: number; v: number }[] = []; private head: Sprite; private zz: { c: Text; t: number }[] = []; private bird: Sprite; private birdQ = { at: 0, x: 0, y: 0, tx: 0, ty: 0, t: 0, fly: false, hop: 0, f: 1 }; private mouse: Sprite; private ratQ = { x: 0, v: 0, wait: 6 }; private drop = new Graphics(); private dropT = 0; private print = 6; /** sobbalzo di chi dorme: 1 = appena svegliato di colpo */ private fright = 0; private din = false; private moths: { s: Sprite; k: number }[] = [];

  constructor(private d: Diorama, private fx: Fx, mid: Container) {
    const P = d.props;
    // finestre: cielo, pioggia, luce che cade di sbieco
    for (const x of PANES) { const p = new Pane(P, x, .8, WY - 404, 300, 264), r = new Rain(300, 264, .62), c = d.plane(.79, .8); r.c.position.set(x * .8 - 150, WY - 404); r.c.alpha = .9; c.addChild(p.sky, r.c); this.panes.push(p); this.rains.push(r); d.watch(p.sky as unknown as Sprite, x, .8, 160); d.watch(r.c as unknown as Sprite, x, .8, 160); const h = halo(x * .8, WY - 262, 300, 0xcfd8ea, .22, 1); d.plane(.81, .8).addChild(h); this.glass.push({ s: h, a: .22, k: .5 }); for (const o of [-70, 70]) { const s = shaftOf(x * .8 + o, WY - 330, 200, 560, -.62, 0xcfd8ea, .3); d.plane(.9, .8).addChild(s); this.glass.push({ s, a: .3, k: .5 }); } }
    // ascensori lontani e colleghi in transito
    for (const [i, o] of FAR.filter(v => v.n === 'lift' && v.y! > 700).entries()) { const s = P.sprite('cabin', o.x * .42, 700 - i * 130, .92), c = d.plane(.421, .42); c.addChild(s); d.watch(s, o.x, .42, 60); this.cabs.push({ s, x: o.x, y: s.y, to: s.y, wait: 1 + i * 1.7 }); }
    for (const [i, o] of FAR.filter(v => v.n === 'bridge').entries()) for (const j of [0, 1]) { const k = 'ABC'[(i + j) % 3], s = P.sprite(`walk${k}0`, 0, o.y! - 4, .66), a = o.x * .4 - 300, b = o.x * .4 + 300; d.plane(.399, .4).addChild(s); this.folk.push({ s, k, x: lerp(a, b, Math.random()), y: o.y! - 4, a, b, v: (j ? 1 : -1) * (17 + Math.random() * 8), t: Math.random() * 4 }); }
    for (const o of FAR) if (/^stall[012]$/.test(o.n)) { const g = halo(o.x * .28, o.y! - 60, 74, 0xffd996, .5), s = P.sprite('clerk0', o.x * .28 + (o.f ? 4 : -4), o.y! - 23, .62), c = d.plane(.281, .28); if (o.f) s.scale.x *= -1; c.addChild(g, s); this.clerks.push({ s, g, t: Math.random() * 3, on: Math.random() < .8 }); }
    for (let i = 0; i < 2; i++) { const s = P.sprite('capsule', -999, 168, 1); d.plane(.829, .83).addChild(s); this.pills.push({ s, t: 2 + i * 5, v: i ? 1 : -1 }); }
    // l'assopito in attesa: corpo sulla panca, testa che ciondola
    const y = floorY(.945), b = P.sprite('sleeper', 4376 * .945, y - 2, .95); this.head = P.sprite('sleeperHead', 4376 * .945 + 5, y - 146, .95); const bench = d.plane(.945); bench.addChild(b, this.head); d.watch(b, 4376, .945, 100); d.watch(this.head, 4376, .945, 100); for (let i = 0; i < 3; i++) { const c = new Text({ text: 'z', style: { fontFamily: UI, fontWeight: '600', fontSize: 30, fill: 0xe6d9ca } }); c.anchor.set(.5); bench.addChild(c); this.zz.push({ c, t: i / 3 }); }
    this.bird = P.sprite('pigeon0', ...PERCH[0]); this.mouse = P.sprite('mouse0', 0, floorY(.97)); d.plane(.97).addChild(this.mouse); this.mouse.visible = false; mid.addChild(this.bird); this.birdQ.x = PERCH[0][0]; this.birdQ.y = PERCH[0][1];
    this.drop.poly([0, -12, 3.4, 0, 2.2, 3, 0, 4, -2.2, 3, -3.4, 0]).fill(0xcfe0e6); d.plane(1.049, 1.05).addChild(this.drop); for (let i = 0; i < 4; i++) { const s = new Sprite(shapes().dot); s.anchor.set(.5); s.tint = 0xf0e0c0; s.scale.set(.09, .05); mid.addChild(s); this.moths.push({ s, k: i * 7.7 }); }
  }
  /** qualcuno ha tirato un colpo in x: il piccione se ne va e, se è abbastanza vicino, chi dorme sobbalza. Vero se si è svegliato adesso */
  noise(x: number) { if (Math.abs(x - this.birdQ.x) < 420) this.din = true; if (Math.abs(x - 4376) > 430) return false; const was = this.fright; this.fright = 1; return was < .05; }
  update(dt: number, e: Eye) {
    this.t += dt; const t = this.t, d = this.d, { C, W, me } = e, P = d.props, near = (x: number, r: number) => clamp(1 - Math.abs(C - x) / r), by = d.by;
    for (const p of this.panes) p.update(C, W); for (const r of this.rains) if (r.c.visible) r.update(dt); this.glass.forEach((g, i) => { g.s.alpha = g.a * (1 + .12 * noise1(t * .4, i)) + e.bolt * g.k; });
    // l'orologio prova a scattare alle 18:00, e ogni volta ci ripensa
    this.tick += dt; const c = this.tick % 4, up = c < .12 ? c / .12 : c < .5 ? 1 + .12 * Math.sin(c * 70) * (.5 - c) : c < .8 ? 1 - ease.in3((c - .5) / .3) : .06 * Math.sin((c - .8) * 40) * Math.exp(-(c - .8) * 9); by.handM.rotation = (354 + 4.6 * up) * Math.PI / 180; by.handH.rotation = 179.5 * Math.PI / 180; by.pendulum.rotation = .15 * Math.sin(t * Math.PI / 2); const n = Math.floor(this.tick / 4); if (n !== this.tickN) { this.tickN = n; const k = near(2050, 1600); if (k) game.audio.play('clock', 1.6 * k); }
    for (const l of this.cabs) { if (Math.abs(l.to - l.y) < 2) { l.wait -= dt; if (l.wait < 0) { l.to = 190 + Math.floor(Math.random() * 6) * 104; l.wait = 1.6 + Math.random() * 4; } } else l.y += Math.sign(l.to - l.y) * Math.min(Math.abs(l.to - l.y), 74 * dt); l.s.y = l.y; }
    for (const f of this.folk) { f.x += f.v * dt; f.t += dt; if (f.x < f.a || f.x > f.b) f.v *= -1; const i = Math.floor(f.t * 3.4) % 4, z = P.size('walkA0'); f.s.texture = P.tex(`walk${f.k}${i}`); const q = P.size(`walk${f.k}${i}`); f.s.anchor.set(q.ax, q.ay); f.s.position.set(f.x, f.y + (i % 2 ? -1.4 : 0)); f.s.scale.x = Math.sign(f.v) * .66 / z.s; }
    for (const k of this.clerks) { k.t -= dt; if (k.t < 0) { k.t = .16 + Math.random() * .34; if (Math.random() < .012) k.on = !k.on; const i = Math.random() < .5 ? 0 : 1, q = P.size(`clerk${i}`); k.s.texture = P.tex(`clerk${i}`); k.s.anchor.set(q.ax, q.ay); } k.g.alpha = damp(k.g.alpha, k.on ? .5 : .04, 9, dt); k.s.alpha = damp(k.s.alpha, k.on ? 1 : .25, 9, dt); }
    for (const p of this.pills) { p.t -= dt; if (p.t < 0) { const q = -p.t / 3.4, a = C - W * .8, b = C + W * .8; p.s.x = lerp(p.v > 0 ? a : b, p.v > 0 ? b : a, q) * .83; p.s.scale.x = p.v / P.size('capsule').s; p.s.rotation = .03 * Math.sin(t * 40); if (q >= 1) { p.t = 5 + Math.random() * 9; p.s.x = -9999; } } }
    // chi dorme respira, e ogni tanto quasi si sveglia
    const jolt = Math.max(0, Math.sin(t * .41) - .985) * 40; this.fright = Math.max(0, this.fright - dt * .55); const wake = smooth(clamp(this.fright * 1.8)); this.head.rotation = .42 + .07 * Math.sin(t * 1.35) - jolt * .5 - wake * (.4 - .05 * Math.sin(t * 40) * this.fright); this.head.y = floorY(.945) - 146 + 2.6 * Math.sin(t * 1.35); for (const z of this.zz) { z.t = (z.t + dt * .24) % 1; const q = z.t; z.c.position.set(4376 * .945 + 34 + q * 46 + 9 * Math.sin(q * 9), floorY(.945) - 186 - q * 92); z.c.scale.set(.5 + q * .75); z.c.alpha = .62 * (1 - wake) * smooth(clamp(q * 5)) * smooth(clamp((1 - q) * 2.4)); z.c.rotation = .2 * Math.sin(q * 7); }
    for (const [k, w] of [['worker', 1.1], ['crowd', .8]] as const) { by[k].pivot.y = 5 * Math.sin(t * w); by[k].rotation = .01 * Math.sin(t * w * .63); }
    for (let i = 0; i < 8; i++) { const f = by[`fan${i}`]; if (f?.visible) f.rotation += dt * [.9, .5, 1.3, 0, .7, 1.1, .35, .8][i]; }
    this.pigeon(dt, me); this.rat(dt, me, C, W);
    // la perdita: goccia, secchio, ticket aperto
    this.dropT += dt; const fall = 1.05, q = (this.dropT % 2.6) / fall, yb = floorY(1.05) - 42; this.drop.visible = q < 1; this.drop.position.set(2508 * 1.05, lerp(-60, yb, q * q)); this.drop.scale.y = 1 + q * 1.3; if (q >= 1 && this.dropT > fall) { this.dropT = fall + (this.dropT % 2.6) - 2.6; const k = near(2508, 900); if (k > 0) { game.audio.play('drip', .7 * k, clamp((2508 - C) / W, -1, 1)); const X = d.worldX(2508, 1.05); for (const v of [-1, 1]) this.fx.emit({ tex: shapes().dot, x: X, y: yb, vx: v * (20 + Math.random() * 30), vy: -90 - Math.random() * 40, g: 520, life: .34, s0: .07, s1: .03, a0: .8, a1: .2, hold: .2, tint: 0xcfe0e6 }); } }
    // la stampante gargolla ne sputa una
    this.print -= dt; if (this.print < 0) { this.print = 8 + Math.random() * 8; if (by.gargoyle.visible) this.leaflet(d.worldX(1652, .84), 330); } by.gargoyle.y = 262 + (this.print < .7 ? Math.sin(t * 60) * 1.2 : 0);
    this.moths.forEach(m => { const a = t * 1.9 + m.k, x = 1040 + (m.k > 12 ? 1190 : 0); m.s.position.set(x + Math.sin(a * 1.3) * 46 + 16 * noise1(t * 3, m.k), 344 + Math.cos(a * 1.7) * 26 + 12 * noise1(t * 3.4, m.k + 3)); m.s.scale.y = .03 + .05 * Math.abs(Math.sin(t * 21 + m.k)); m.s.alpha = .75; });
  }
  /** un foglio che scende dondolando */
  leaflet(x: number, y0: number) { leaflet(this.fx, x, y0, G - 4, { back: true }); }
  /** consegna la posta, ma non a chi gli corre incontro */
  private pigeon(dt: number, me: Eye['me']) {
    const b = this.birdQ, P = this.d.props, set = (n: string) => { const q = P.size(n); this.bird.texture = P.tex(n); this.bird.anchor.set(q.ax, q.ay); this.bird.scale.set(b.f / q.s, 1 / q.s); };
    if (!b.fly && (this.din || Math.hypot(me.x - b.x, (me.y - 90 - b.y) * .8) < 190)) { this.din = false; let i = b.at; while (i === b.at || Math.abs(PERCH[i][0] - me.x) < 420) { i = Math.floor(Math.random() * PERCH.length); if (i !== b.at && Math.random() < .2) break; } b.at = i; b.fly = true; b.t = 0; b.tx = PERCH[i][0]; b.ty = PERCH[i][1]; b.f = Math.sign(b.tx - b.x) || 1; this.bird.parent!.addChild(this.bird); game.audio.play('flap', .5); for (let k = 0; k < 5; k++) this.fx.emit({ tex: shapes().dot, x: b.x, y: b.y - 20, vx: (Math.random() - .5) * 160, vy: -60 - Math.random() * 60, g: 90, drag: 2, life: 1.3, vr: 3, s0: .11, s1: .07, a0: .8, a1: 0, hold: .3, tint: 0xb9b4c4 }); }
    if (b.fly) { const L = Math.hypot(b.tx - b.x, b.ty - b.y), T = clamp(L / 620, .9, 3.4); b.t += dt / T; const q = clamp(b.t), u = ease.io3(q); this.bird.position.set(lerp(b.x, b.tx, u), lerp(b.y, b.ty, u) - Math.sin(q * Math.PI) * 190 - 8 * Math.abs(Math.sin(this.t * 13))); set(Math.floor(this.t * 13) % 2 ? 'pigeon2' : 'pigeon3'); this.bird.rotation = -.18 * Math.cos(q * Math.PI) * b.f; if (q >= 1) { b.fly = false; b.x = b.tx; b.y = b.ty; } }
    else { b.hop -= dt; if (b.hop < 0) { b.hop = .4 + Math.random() * 2; if (Math.random() < .25) b.f *= -1; } set(Math.sin(this.t * 1.7) > .55 && Math.sin(this.t * 9) > -.2 ? 'pigeon1' : 'pigeon0'); this.bird.position.set(b.x, b.y); this.bird.rotation = 0; }
  }
  /** il mouse è scappato: attraversa di corsa quando pensa di non essere visto */
  private rat(dt: number, me: Eye['me'], C: number, W: number) {
    const r = this.ratQ, P = this.d.props; if (!r.v) { r.wait -= dt; if (r.wait < 0) { r.v = (Math.random() < .5 ? -1 : 1) * 330; r.x = C - Math.sign(r.v) * (W * .56 + 60); this.mouse.visible = true; } return; } const d = r.x - me.x, scare = Math.abs(d) < 230 && Math.sign(-d) === Math.sign(r.v) ? 1 : 0; if (scare) { r.v *= -1; game.audio.play('squeak', .35, clamp(d / 600, -1, 1)); } r.x += r.v * dt * (Math.sin(this.t * 1.3) > -.6 ? 1 : .15);
    const n = `mouse${Math.floor(this.t * 14) % 2}`, q = P.size(n); this.mouse.texture = P.tex(n); this.mouse.anchor.set(q.ax, q.ay); this.mouse.scale.set(Math.sign(r.v) / q.s, 1 / q.s); this.mouse.x = r.x * .97; if (Math.abs(r.x - C) > W * .7) { r.v = 0; r.wait = 9 + Math.random() * 12; this.mouse.visible = false; }
  }
}
