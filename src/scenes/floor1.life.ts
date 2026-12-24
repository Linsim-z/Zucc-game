import { Container, Graphics, Sprite, Text } from 'pixi.js';
import { game } from '../engine/app';
import { DEG, clamp, damp, ease, lerp, noise1, smooth } from '../engine/math';
import { cone, halo, leaflet } from '../fx/ambient';
import { Diorama, floorY } from '../fx/diorama';
import { Fx, shapes } from '../fx/fx';
import { UI } from '../ui/ui';
import GEN from './floor1.generated.json';
import LAY from './floor1.layout.json';
import { DESKS, PILLARS } from './floor1.set';

/**
 * VITA DELL'OPEN SPACE: quello che succede anche se nessuno tocca niente. Il rosone carica e non finisce mai, l'organo della posta
 * suona, qualcuno batte sui tasti, un neon ha il contatto difettoso, un braccio esce da uno schedario e saluta.
 */
const G = LAY.ground, WY = floorY(.8), NOTE = [0xecd68a, 0xe0a48c, 0xa9bd86, 0x9db9c9];
export interface Eye { C: number; W: number; me: { x: number; y: number; vx: number }; /** quanto è acceso lo scontro, da 0 a 1 */ heat: number }
interface Neon { s: Sprite; k: Sprite; p: Sprite; x: number; a: number; bad: number; seed: number }

export class Life {
  private t = Math.random() * 20; private petals: { s: Sprite; v: number; i: number }[] = []; private lap = 0; private stepT = 0; private folk: { s: Sprite; u: number; v: number; t: number }[] = []; private screens: { s: Sprite; seed: number; x: number }[] = []; private lips: { s: Sprite; v: number }[] = []; private beat = -1; private puffs: { s: Sprite; t: number; x: number; y: number }[] = [];
  private pill: Sprite; private pillQ = { t: 3, side: -1, on: false }; private hands: { L: Sprite; S: Sprite }[] = []; private tick = 0; private tickN = 0; private neon: Neon[] = []; private wave: Sprite[] = []; private naps: { s: Sprite; x: number }[] = []; private zz: { c: Text; t: number; x: number }[] = []; private plane = new Graphics(); private planeQ = { x: 0, y: 0, v: 0, wait: 6, k: 0 }; private steamT = 0; private paperT = 3; private noteT = 5; private copyT = 4; private beam: Sprite; private beam2: Sprite; private bulbs: { a: Sprite; b: Sprite; seed: number }[] = []; /** scossa alle luci: le porte si sono chiuse */ private jolt = 0; private buzzT = 0;

  constructor(private d: Diorama, private fx: Fx, mid: Container) {
    const P = d.props, put = (n: string, x: number, p: number, z: number, y: number, k = 1, r = 0) => { const s = P.sprite(n, x * p, y, k), q = P.size(n); d.plane(z, p).addChild(s); d.watch(s, x, p, Math.max(q.w, q.h, r) * k); return s; };
    // il rosone: dodici petali che si accendono a turno, come un'attesa
    for (const x of LAY.roses) for (let i = 0; i < 12; i++) { const s = put('petal', x, .24, .2401, floorY(.24) + GEN.rose.y, 1, 260); s.rotation = i * Math.PI / 6; s.alpha = 0; this.petals.push({ s, v: 0, i }); }
    // colleghi che attraversano la navata
    for (let i = 0; i < 5; i++) { const s = P.sprite('walker0', 0, floorY(.41)); d.plane(.405).addChild(s); this.folk.push({ s, u: (i - 2) * 460 + 900, v: (i % 2 ? 1 : -1) * (15 + i * 3), t: i * 1.3 }); }
    // schermi accesi negli stalli
    DESKS.forEach((x, i) => { if (i % 3 === 2) return; const s = halo(x * .68, floorY(.68) - 143, 118, 0xbfeee2, .34, .82); d.plane(.6801, .68).addChild(s); d.watch(s, x, .68, 130); this.screens.push({ s, seed: i * 3.1, x }); });
    // l'organo della posta: a ogni battuta si accende una canna e sbuffa
    for (let i = 0; i < 9; i++) { const s = put('puffLip', LAY.organ + (i - 4) * 46 / .74, .74, .7401, floorY(.74) - 299); s.alpha = 0; this.lips.push({ s, v: 0 }); } for (let i = 0; i < 6; i++) { const s = new Sprite(shapes().puff[i % 3]); s.anchor.set(.5); s.tint = 0xd4e2de; s.visible = false; d.plane(.7401, .74).addChild(s); this.puffs.push({ s, t: 9, x: 0, y: 0 }); }
    this.pill = P.sprite('capsule', -9999, 214); d.plane(.7402, .74).addChild(this.pill);
    // orologi e insegne sopra ai portali
    LAY.portals.forEach((x, i) => { const [cx, cy] = GEN.portal.clock, [lx, ly] = GEN.portal.label, at = (n: string, dx: number, y: number) => { const s = P.sprite(n, x * .8 + dx, WY + y); d.plane(.8).addChild(s); d.watch(s, x, .8, 200); return s; }; at('tag' + [0, 2, 4, 5][i], lx, ly); this.hands.push({ S: at('handS', cx, cy), L: at('handL', cx, cy) }); });
    // neon: tubo acceso, cono di luce, chiazza a terra
    LAY.neon.forEach((x, i) => { const s = put('neonOn', x, .92, .9201, 176, .92), k = cone(x * .92, 196, 760, 690, 0xcfeee2, .15), p = halo(x, G + 10, 400, 0xcfeee2, .22, .13); s.blendMode = 'add'; d.plane(.9202, .92).addChild(k); d.watch(k, x, .92, 420); mid.addChild(p); d.watch(p, x, 1, 420); this.neon.push({ s, k, p, x, a: 1, bad: i === 3 ? 1 : i === 7 ? .5 : 0, seed: i * 5.7 }); });
    // il braccio nello schedario, chi dorme in archivio
    for (const [x, k] of LAY.cabs) if (k === 0) { const s = P.sprite('signHand', x + 110, G - 154); mid.addChild(s); d.watch(s, x, 1, 220); this.wave.push(s); }
    for (const x of LAY.racks) { const s = P.sprite('filed', x, G); mid.addChild(s); d.watch(s, x, 1, 220); this.naps.push({ s, x }); for (let i = 0; i < 2; i++) { const c = new Text({ text: 'z', style: { fontFamily: UI, fontWeight: '600', fontSize: 30, fill: 0xe6e2ca } }); c.anchor.set(.5); mid.addChild(c); d.watch(c as unknown as Sprite, x, 1, 260); this.zz.push({ c, t: i / 2, x }); } }
    mid.addChild(halo(LAY.coffee - 14, G - 230, 150, 0xe8a052, .3));
    // candele a risparmio energetico sui pilastri: ci mettono un po' ad accendersi, e ogni tanto tremano
    for (const [x, k] of PILLARS) if (k === 1) { const y = floorY(.82) + GEN.bulb[1], a = halo(x * .82, y, 92, 0xffca86, .5, 1.1), b = halo(x * .82, y + 20, 300, 0xffb566, .17, 1.2); d.plane(.8201, .82).addChild(b, a); d.watch(a, x, .82, 110); d.watch(b, x, .82, 380); this.bulbs.push({ a, b, seed: x * .37 }); }
    // aeroplanino di carta
    this.plane.poly([40, 0, -30, -15, -17, -2]).fill(0xd9d2bf).poly([40, 0, -17, -2, -27, 10]).fill(0x9da39a).poly([40, 0, -17, -2, -21, 15]).fill(0xc4c0ae).moveTo(40, 0).lineTo(-30, -15).lineTo(-17, -2).lineTo(-27, 10).lineTo(40, 0).stroke({ color: 0x1b2226, width: 2.2 }); this.plane.visible = false; d.plane(.9701, .97).addChild(this.plane);
    // proiettore della sala riunioni
    const bx = LAY.rooms[4], X = (bx.l + bx.r) / 2; this.beam = halo(X * .8, WY - 470, 460, 0xdff2e4, .3, 1.1); this.beam2 = halo(X, G + 8, 900, 0xdff2e4, .16, .12); d.plane(.8003, .8).addChild(this.beam); d.watch(this.beam, X, .8, 520); mid.addChild(this.beam2); d.watch(this.beam2, X, 1, 900);
  }
  /** le porte si sono chiuse: le luci hanno un sussulto */
  shock() { this.jolt = .7; }
  /** luce dei neon in x, da 0 a 1 */
  at(x: number) { let w = 0; for (const n of this.neon) w = Math.max(w, clamp(1 - Math.abs(x - n.x) / 420) * n.a); return w; }

  update(dt: number, e: Eye) {
    this.t += dt; const t = this.t, d = this.d, { C, W } = e, P = d.props, near = (x: number, r: number) => clamp(1 - Math.abs(C - x) / r), pan = (x: number) => clamp((x - C) / W * 1.6, -1, 1), by = d.by, bt = Math.floor(game.audio.beatT ?? t * 92 / 60);
    // attesa: gira, arriva al 99%, ci ripensa
    this.stepT -= dt; if (this.stepT < 0) { this.lap++; const n = this.lap % 64; this.stepT = n === 60 ? 1.6 : n === 61 ? .5 : .2; for (const p of this.petals) { if (n === 60) p.v = 1; else if (n < 60 && n % 12 === p.i) p.v = 1; } } const full = this.lap % 64 === 60; for (const p of this.petals) { if (!full) p.v *= Math.exp(-1.9 * dt); if (p.s.visible) p.s.alpha = .78 * p.v; }
    for (const f of this.folk) { f.u += f.v * dt; f.t += dt; const o = f.u - C * .41, m = W * .5 + 90; if (o < -m) f.u += m * 2; if (o > m) f.u -= m * 2; const i = Math.floor(f.t * 2.6) % 2, n = `walker${i * 2 + (f.v > 0 ? 1 : 0)}`, q = P.size(n); f.s.texture = P.tex(n); f.s.anchor.set(q.ax, q.ay); f.s.x = f.u * .405 / .41; f.s.y = floorY(.41) - (i ? 1.6 : 0); }
    for (const s of this.screens) if (s.s.visible) s.s.alpha = .3 + .05 * noise1(t * 3, s.seed) - (noise1(t * .7, s.seed) > .72 ? .16 * Math.random() : 0);
    for (const b of this.bulbs) if (b.b.visible) { const v = (1 + .07 * noise1(t * 2.3, b.seed) + .05 * noise1(t * 9, b.seed)) * (1 - .8 * clamp(this.jolt)); b.a.alpha = .5 * v; b.b.alpha = .17 * v; }
    // chi batte sui tasti, chi si è addormentato (uno su quattro)
    for (let i = 0; i < DESKS.length; i++) { const b = by[`back${i}`]; if (!b?.visible) continue; const nap = (i * 3 + 1) % 4 === 1, busy = noise1(t * .3, i) > -.2; b.y = floorY(.685) + (nap ? 2.5 * Math.sin(t * 1.1 + i) : busy ? 1.6 * Math.sin(t * 15 + i * 2) : 0); b.rotation = nap ? .02 * Math.sin(t * .55 + i) : .012 * noise1(t * .8, i); }
    this.organ(dt, bt, near(LAY.organ, 1700)); this.post(dt, C, near(LAY.organ, 1700), pan(LAY.organ));
    // le 17:59: la lancetta prova a scattare e ci ripensa, tutte insieme
    this.tick += dt; const c = this.tick % 4, up = c < .12 ? c / .12 : c < .5 ? 1 + .12 * Math.sin(c * 70) * (.5 - c) : c < .8 ? 1 - ease.in3((c - .5) / .3) : .06 * Math.sin((c - .8) * 40) * Math.exp(-(c - .8) * 9); for (const h of this.hands) { h.L.rotation = (354 + 4.6 * up) * DEG; h.S.rotation = 179.5 * DEG; } const n = Math.floor(this.tick / 4); if (n !== this.tickN) { this.tickN = n; const k = Math.max(...LAY.portals.map(x => near(x, 1100))); if (k > 0) game.audio.play('clock', 1.4 * k); }
    this.lights(dt, t, near, pan);
    for (const [i, s] of this.wave.entries()) if (s.visible) { const w = noise1(t * .35, i + 2) > -.1 ? 1 : .15; s.rotation = w * .2 * Math.sin(t * 5.2) + .05 * Math.sin(t * 1.3); }
    for (const o of this.naps) if (o.s.visible) o.s.scale.y = (1 + .014 * Math.sin(t * 1.4 + o.x)) / P.size('filed').s; for (const z of this.zz) { if (!z.c.visible) continue; z.t = (z.t + dt * .26) % 1; const q = z.t; z.c.position.set(z.x + 96 + q * 40 + 8 * Math.sin(q * 9), G - 118 - q * 84); z.c.scale.set(.5 + q * .7); z.c.alpha = .62 * smooth(clamp(q * 5)) * smooth(clamp((1 - q) * 2.4)); }
    for (const [k, w] of [['crowd0', .8], ['crowd1', .67]] as const) { by[k].pivot.y = 6 * Math.sin(t * w); by[k].rotation = .012 * Math.sin(t * w * .63); }
    this.steamT -= dt; if (this.steamT <= 0) { this.steamT = .34; if (near(LAY.coffee, W)) this.fx.emit({ tex: shapes().puff[Math.floor(Math.random() * 3)], x: LAY.coffee - 14 + Math.random() * 8 - 4, y: G - 104, vx: Math.random() * 10 - 5, vy: -34, drag: .4, life: 1.5, r: Math.random() * 6, vr: .5, s0: .07, s1: .26, a0: .3, a1: 0, hold: .1, tint: 0xe6d6c4, back: true }); }
    // fogli che scendono dalla navata; un foglietto che si stacca dalla lavagna; la copiatrice che ne sputa uno
    this.paperT -= dt; if (this.paperT < 0) { this.paperT = 4 + Math.random() * 6; leaflet(this.fx, C + (Math.random() - .5) * W, 40 + Math.random() * 120, G - 4, { back: true }); }
    this.noteT -= dt; if (this.noteT < 0) { this.noteT = 3 + Math.random() * 5; if (near(LAY.kanban, 1300)) leaflet(this.fx, d.worldX(LAY.kanban - 400 / .86 + Math.random() * 190, .86), 420 + Math.random() * 190, G - 6, { tex: shapes().square, tint: NOTE[Math.floor(Math.random() * 4)], k: .72, T: 4.6, back: true }); }
    this.copyT -= dt; if (this.copyT < 0) { this.copyT = 7 + Math.random() * 7; for (const x of [2510, 11530]) if (near(x, W * .6)) { game.audio.play('flip', .3, pan(x), .8); leaflet(this.fx, d.worldX(x - 130, .955), G - 128, G - 10, { T: 3.4, back: true, k: .3 }); } }
    this.glide(dt, C, W); const k = .82 + .1 * noise1(t * 7, 1) + .08 * noise1(t * 19, 2); this.beam.alpha = .3 * k; this.beam2.alpha = .16 * k;
  }
  /** suona da solo, a tempo con il carillon */
  private organ(dt: number, bt: number, k: number) {
    if (bt !== this.beat) { this.beat = bt; if (k > 0) { const i = [4, 1, 6, 3, 7, 2, 5, 0, 8][Math.abs(bt * 5) % 9], l = this.lips[i]; l.v = 1; const p = this.puffs.reduce((a, b) => (b.t > a.t ? b : a)); p.t = 0; p.x = (LAY.organ * .74 + (i - 4) * 46); p.y = floorY(.74) - 306; } }
    for (const l of this.lips) { l.v = Math.max(0, l.v - dt * 1.7); l.s.alpha = .9 * l.v; } for (const p of this.puffs) { p.t += dt; const q = p.t / 1.5; p.s.visible = q < 1 && k > 0; if (p.s.visible) { p.s.position.set(p.x + 8 * Math.sin(q * 5 + p.x), p.y - 74 * ease.out2(q)); p.s.scale.set(.1 + .34 * q); p.s.alpha = .42 * (1 - q); p.s.rotation = q * 1.6 + p.x; } }
  }
  /** capsule della posta pneumatica: entrano da una parte dell'organo ed escono dall'altra */
  private post(dt: number, C: number, k: number, pan: number) {
    const o = this.pillQ; o.t -= dt; if (o.t > 0) return; if (!o.on) { o.on = true; if (k > 0) game.audio.play('zip', .22 * k, pan, .6); } const q = -o.t / 1.5, a = o.side * 1225, b = o.side * 330, u = o.side < 0 ? q : 1 - q; this.pill.x = (LAY.organ + (o.side < 0 ? lerp(a, b, u) : lerp(a, b, u))) * .74; this.pill.scale.x = 1 / this.d.props.size('capsule').s; this.pill.rotation = .04 * Math.sin(this.t * 40);
    if (q >= 1) { this.pill.x = -9999; o.on = false; if (o.side < 0) { o.side = 1; o.t = .5; this.lips.forEach(l => { l.v = Math.max(l.v, .7); }); } else { o.side = -1; o.t = 4 + Math.random() * 7; } } void C;
  }
  private lights(dt: number, t: number, near: (x: number, r: number) => number, pan: (x: number) => number) {
    this.jolt = Math.max(0, this.jolt - dt); const j = this.jolt > 0 ? (Math.sin(this.jolt * 60) > 0 ? .25 : .9) : 1; this.buzzT -= dt;
    for (const n of this.neon) {
      const on = n.bad ? (noise1(t * 11, n.seed) > lerp(-.7, .05, n.bad) && noise1(t * 1.1, n.seed + 4) > lerp(-.9, -.3, n.bad) ? 1 : .1) : .95 + .05 * noise1(t * 4, n.seed), was = n.a; n.a = damp(n.a, on * j, 34, dt); if (!n.s.visible && !n.p.visible) continue; n.s.alpha = n.a; n.k.alpha = .15 * n.a; n.p.alpha = .22 * n.a;
      if (n.bad === 1 && was < .5 && n.a >= .5 && this.buzzT < 0) { this.buzzT = .5; const k = near(n.x, 900); if (k > .1) game.audio.play('buzz', .1 * k, pan(n.x), 1.6); if (Math.random() < .35 && k > 0) for (let i = 0; i < 5; i++) this.fx.emit({ tex: shapes().dot, x: n.x + 150, y: 196, vx: (Math.random() - .5) * 120, vy: Math.random() * 30, g: 620, life: .6 + Math.random() * .3, s0: .07, s1: .02, tint: 0xffe2ae, add: true, a0: 1, a1: 0 }); }
    }
  }
  /** qualcuno, da qualche parte, si annoia */
  private glide(dt: number, C: number, W: number) {
    const p = this.planeQ; if (!p.v) { p.wait -= dt; if (p.wait < 0) { p.v = Math.random() < .5 ? -1 : 1; p.x = C - p.v * (W * .55 + 60); p.y = 250 + Math.random() * 150; p.k = Math.random() * 9; this.plane.visible = true; } return; }
    const a = this.t * .9 + p.k, vy = Math.cos(a) * 46 + 12; p.x += p.v * 270 * dt; p.y += vy * dt; this.plane.position.set(p.x * .97, p.y); this.plane.scale.set(p.v * .92, .92); this.plane.rotation = Math.atan2(vy, 270) * p.v + .03 * Math.sin(this.t * 7); if (Math.abs(p.x - C) > W * .62) { p.v = 0; p.wait = 11 + Math.random() * 16; this.plane.visible = false; }
  }
}
