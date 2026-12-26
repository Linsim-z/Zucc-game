import { Container, Graphics } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { foes, part } from './art';
import { Beast, clamp, damp, ease, lerp, smooth } from './beast';
import { Arms, Box, Eye, Legs, Skin, V3, see } from './parts';

/**
 * NON SONO UN ROBOT (alfa): sotto la scheda dei riquadri c'è un semaforo che conta «un, due, tre… stella!». Finché conta si
 * corre; quando si volta, chi si muove si prende il laser, colleghi compresi. A chi resta fermo crede: la scheda si apre, e
 * dentro non c'è nessun robot. C'è un criceto. Finché è aperta i colpi arrivano dove devono.
 */
const LEG = 74, W = 330, H = 430, D = 92, COUNT = ['Un…', 'Due…', 'Tre…'];
export class Captcha extends Beast {
  protected override K = .42; private box = new Box(W, H, D, { back: 'ca-back', left: 'ca-side', right: 'ca-side', top: 'ca-top', front: 'ca-in' }); private door = new Skin('ca-front', 2, 1); private doorB = new Skin('ca-back', 1, 1); private tiles: { k: Skin; on: boolean; q: number; r: number }[] = []; private box1 = new Skin('ca-no'); private wheel = part('ca-wheel'); private ham = part('ca-ham0', 0, 0, 1.15); private inn = new Container();
  private head = new Box(142, 192, 92, { front: 'ca-h0', left: 'ca-h1', right: 'ca-h1', back: 'ca-h2', top: 'ca-ht' }, { rim: 4 }); private lamps = [['red', 0x8a3a34, -146], ['amber', 0x8a6e3a, -88], ['green', 0x4d6f4c, -30]].map(([c, l]) => new Eye(25, c as string, l as number)); private hc = new Container(); private phi = 0; private phiV = 0; private on = -1; private legs = new Legs({ hip: 92, h: LEG, L: 96, foot: 1.35, step: 34 }); private arms = new Arms('k-limb3', 'k-palm', 230, 1.15); private back = new Container(); private fore = new Container(); private glow = new Graphics();
  private C = 2; private said = -1; private caught = false; private judged = false; private open = 0; private openT = 0; private spinW = 0; private ok = false; private sent = 0; private zapped = new Set<unknown>(); private bit = false; private regrow = 0;
  constructor(A: Arena, home: number) {
    super(A, home, 156, { w: 74, h: 292, alfa: true }); this.byes = ['Verifica scaduta.', 'Sei umano. Purtroppo.', 'Riprova più tardi.']; this.pivot = 80; for (let i = 0; i < 9; i++) this.tiles.push({ k: new Skin('ca-t' + i), on: true, q: 1, r: 0 }); this.inn.addChild(this.wheel, this.ham); this.hc.addChild(this.head.c, ...this.lamps.map(l => l.c));
    this.c.addChild(this.back, this.legs.c, this.hc, this.box.c, this.inn, this.door.mesh, ...this.tiles.map(t => t.k.mesh), this.box1.mesh, this.doorB.mesh, this.fore); this.view.addChild(this.glow);
    this.moves = {
      stella: { far: 9999, wind: .85, T: 9, rest: .45, after: 1.3, odds: 2.2, on: () => { this.ok = false; A.sfx('ding', .4, .8, this.x); this.say('Fermi tutti: si gioca.', 1.3); }, go: () => { this.C = 1.5 + A.rnd(0, 1.1); this.said = -1; this.caught = this.judged = false; this.zapped.clear(); }, run: (dt, _q, t) => this.game(dt, t), end: () => { this.on = -1; } },
      riquadri: { near: 150, far: 820, wind: .7, T: 1.15, rest: .5, after: 1.4, can: () => this.tiles.filter(o => o.on).length > 4, on: () => { A.sfx('peel', .5, 1.1, this.x); this.sent = 0; }, run: (_, _q, t) => { if (this.sent < 4 && t > this.sent * .2) { this.sent++; this.fling(); } } },
      spinta: { far: 175, wind: .5, T: .36, rest: .55, after: 1.2, odds: 1.6, go: () => { this.bit = false; this.vx = this.dir * 260; A.sfx('whoosh', .5, .7, this.x); }, run: (_, q) => { if (!this.bit && q > .25 && A.bite(this.x, this.x + this.dir * 178, this.y - 230, this.y, 11, this.x, { kx: 640, ky: 180 })) { this.bit = true; A.sfx('thud', .8, .7, this.x); A.shake(.25); } } },
    };
  }
  override frail(b: Blow) { return super.frail(b) * (this.openT > 0 ? 1.7 : .55); }
  protected override interrupt() { super.interrupt(); this.on = -1; }

  // ---------------------------------------------------------------- un, due, tre
  private game(dt: number, t: number) {
    const A = this.A, C = this.C, n = Math.min(2, Math.floor(t / C * 3)); if (t < C) { this.on = 2; if (n > this.said) { this.said = n; this.say(COUNT[n], C / 3 + .1, { size: 34 + n * 3 }); A.sfx('drum', .5, .8 + n * .12, this.x); } return; }
    const u = t - C; if (this.said < 3) { this.said = 3; this.on = 0; this.say('…STELLA!', 1, { size: 44, color: 0xa4483c }); A.sfx('bell', .8, .6, this.x); A.shake(.14); } if (u < .3) return; const m = A.me, move = Math.abs(m.vx) > 46 || !m.grounded || m.dashing || !!A.kit.cast; if (u < 1.35) {
      if (move && !this.caught) { this.caught = true; this.laser(m.x, m.y - 110, () => A.hurt(15, this.x, undefined, { kx: 380, ky: 260 })); } for (const o of A.live) if (o !== this && !o.prop && !o.small && Math.abs(o.vx) > 70 && !this.zapped.has(o)) { this.zapped.add(o); this.laser(o.x, o.cy, () => A.hit(o, { dmg: 9, raw: true, kind: 'spark', kx: 200, ky: -160, dir: Math.sign(o.x - this.x) || 1 })); } return;
    }
    if (!this.judged) { this.judged = true; this.on = -1; if (this.caught) { this.say('Non superato.', 1.2); A.sfx('no', .6, .9, this.x); return false; } this.ok = true; this.say('Verifica riuscita.', 1.6); A.sfx('chime', .7, 1.1, this.x); A.word('✓', m.x, m.y - 262, { size: 64, color: 0x8fbf7e, ui: true, T: 1 }); this.go('aperto'); this.openT = 4; }
    void dt; return !this.judged;
  }
  private laser(x: number, y: number, f: () => void) { const A = this.A, [ex, ey] = this.world(Math.sin(this.a) * 46, -(LEG + H + 146)); A.sfx('zap', .9, .7, this.x); A.shake(.3); f(); A.paint(.32, 'front', (g, q) => { const w = 1 - q, n = 6; for (const [k, c] of [[17, 0x7a1f1c], [9, 0xff6a4a], [3.4, 0xfff0d8]] as const) { g.moveTo(ex, ey); for (let i = 1; i <= n; i++) { const u = i / n, j = i < n ? Math.sin(i * 7 + this.t * 60) * 7 * w : 0; g.lineTo(lerp(ex, x, u) + j, lerp(ey, y, u) + j); } g.stroke({ color: c, width: k * w, alpha: .9 }); } g.circle(x, y, 40 * w).fill({ color: 0xff8a5a, alpha: .5 * w }).circle(ex, ey, 22 * w).fill({ color: 0xffb08a, alpha: .8 * w }); }); }

  // ---------------------------------------------------------------- i riquadri
  private fling() {
    const A = this.A, L = this.tiles.map((o, i) => ({ o, i })).filter(q => q.o.on); if (!L.length) return; const { o, i } = L[Math.floor(A.rnd(0, .999) * L.length)]; o.on = false; o.q = 0; this.regrow = 1.6; const [px, py] = this.tileAt(i, .5, .5), [x, y] = this.world(px, py), p = this.prey, T = clamp(Math.abs(p.x - x) / 620, .45, .95), g = 1100, c = new Container(); c.addChild(part('ca-t' + i, 0, 0, .42)); A.sfx('flip', .5, 1.1, x);
    A.shoot({ x, y, vx: (p.x + A.rnd(-50, 50) - x) / T, vy: (p.y - 100 - y - .5 * g * T * T) / T, g, r: 19, dmg: 7, life: 3, spin: this.dir * 8, c, from: this, wild: this.has('drunk'), blow: { kind: 'paper', kx: 200 }, end: q => A.fx.sparks(q.x, q.y, 6, 0xe6d9c6, .7) }); this.jolt('kick', -this.dir * 5);
  }
  /** centro (u, v = .5) o angolo di un riquadro, in unità del disegno */
  private tileAt(i: number, u: number, v: number): [number, number] { const x = -142 + (i % 3) * 97 + 90 * u, y = -112 + Math.floor(i / 3) * 87 + 80 * v, p: V3 = { x, y: H / 2 - y, z: D / 2 + 4 }; this.hinge(p); const [X, Y] = see(p.x, p.y, p.z, this.a); return [X, Y - LEG]; }
  /** la porta gira sul cardine di sinistra */
  private hinge(p: V3) { const q = this.open * 1.95; if (q < .002) return; const r = p.x + W / 2, z = p.z - D / 2; p.x = -W / 2 + r * Math.cos(q) - z * Math.sin(q); p.z = D / 2 + r * Math.sin(q) + z * Math.cos(q); }

  protected override extra(dt: number) {
    this.regrow -= dt; if (this.regrow < 0) { const o = this.tiles.find(q => !q.on); if (o) { o.on = true; this.regrow = .5; this.A.sfx('tick', .3, 1.3, this.x); } } if (this.openT > 0) this.openT -= dt;
    if (this.mode === 'aperto') { this.walk(0, dt); if (this.mt > .3 && this.mt - dt <= .3) this.say('…è un criceto.', 1.5); if (this.openT <= 0) { this.ok = false; this.go('idle'); this.wait = .8; this.A.sfx('snap', .6, .7, this.x); } return true; } return false;
  }
  protected roam(dt: number, d: number) { this.stalk(dt, d, 54, 300, 150); }
  protected override gone_(d: number) { super.gone_(d); this.openT = 9; this.on = -1; this.ok = true; this.A.sfx('squeak', .6, 1.2, this.x); }

  protected pose(dt: number) {
    const f = this.feel, a = this.a, t = this.t, v = this.vx / this.K, w = this.wq, bye = f === 'bye' || this.mode === 'out', walk = clamp(Math.abs(v) / 100), star = this.atk === 'stella', push = this.atk === 'spinta', counting = this.mode === 'strike' && star && this.mt < this.C, watch = this.mode === 'strike' && star && !counting;
    this.open = damp(this.open, this.openT > 0 || bye ? 1 : 0, this.openT > 0 ? 7 : 12, dt); const jig = this.open > .05 && this.open < .95 ? Math.sin(t * 40) * .01 : 0, bob = Math.abs(Math.sin(this.legs.ph * 6.283)) * 8 * walk + Math.sin(t * 1.9) * 2.4 + (counting ? 5 * Math.abs(Math.sin(this.mt / this.C * 9.42)) : 0), cr = this.q('cr', this.mode === 'wind' ? 22 : this.mode === 'strike' && push ? 10 : 0, 14), Y = -(LEG + bob - cr), lean = this.q('lean', (this.mode === 'wind' && push ? -.1 : this.mode === 'strike' && push ? .13 : 0) * this.dir + clamp(v / 2400, -.06, .06) + jig, 14);
    const bend = (p: V3) => { const u = p.y / H; p.x += Math.tan(lean) * p.y * u + this.s('kick', 0, 160, 9) * .4 * u; }, dm = (p: V3) => { this.hinge(p); bend(p); }; this.box.set(a, bend, 0, Y);
    this.box.patch(this.door, -W / 2, -H / 2, W / 2, H / 2, a, 0, Y, 1, dm); this.doorB.set((u, q, o) => { const p: V3 = { x: lerp(W / 2, -W / 2, u), y: H * (1 - q), z: D / 2 }; dm(p); const [x, y] = see(p.x, p.y, p.z, a); o[0] = x; o[1] = Y + y; }); const swung = Math.cos(this.open * 1.95 - a) < 0; this.doorB.mesh.visible = this.open > .05 && swung; this.door.mesh.visible = !swung;
    this.tiles.forEach((o, i) => { o.q = damp(o.q, o.on ? 1 : 0, o.on ? 9 : 40, dt); const x0 = -142 + (i % 3) * 97, y0 = -112 + Math.floor(i / 3) * 87, k = (1 - ease.outBack(clamp(o.q), 1.6)) * .5, sh = this.mode === 'wind' && this.atk === 'riquadri' ? Math.sin(t * 60 + i * 2) * 3 * w : 0, out = 4 + (this.mode === 'wind' && this.atk === 'riquadri' ? 14 * w * (.5 + .5 * Math.sin(i * 2.4)) : 0); this.box.patch(o.k, x0 + 90 * k + sh, y0 + 80 * k, x0 + 90 * (1 - k) + sh, y0 + 80 * (1 - k), a, 0, Y, out, dm); o.k.mesh.visible = o.k.mesh.visible && !swung && o.q > .04; });
    this.box1.swap(this.ok ? 'ca-ok' : 'ca-no'); this.box.patch(this.box1, -146, 162, -92, 214, a, 0, Y, 3, dm); this.box1.mesh.visible = this.box1.mesh.visible && !swung;
    // il criceto corre: quando la scheda si muove, e quando si spaventa
    this.inn.visible = this.open > .03; this.spinW = damp(this.spinW, f === 'ouch' ? 26 : f === 'sleep' ? 0 : bye ? 3 : 11, 5, dt); const p0: V3 = { x: -28, y: H * .47, z: D / 2 - 6 }; bend(p0); const [ix, iy] = see(p0.x, p0.y, p0.z, a); this.inn.position.set(ix, Y + iy); this.inn.scale.set(Math.cos(a) * 1.08, 1.08); this.wheel.rotation -= this.spinW * dt; this.ham.position.set(4, 62 - 3 * Math.abs(Math.sin(t * this.spinW))); this.ham.texture = foes().tex(Math.floor(t * this.spinW * 1.1) % 2 ? 'ca-ham1' : 'ca-ham0'); if (this.open > .5 && this.spinW > 14 && Math.random() < dt * 5) this.A.sfx('squeak', .2, 1.6, this.x);
    // il semaforo: conta voltato di spalle, poi si gira di scatto
    const tp = counting || this.mode === 'wind' && star && w > .45 ? Math.PI * (a < 0 ? -1 : 1) : a * .9; this.phiV += ((tp - this.phi) * (watch ? 520 : 90) - this.phiV * (watch ? 30 : 15)) * dt; this.phi += this.phiV * dt; const top: V3 = { x: 0, y: H, z: 0 }; bend(top); const [hx, hy] = see(top.x, top.y, top.z, a); this.hc.position.set(hx, Y + hy + 8 + this.s('hy', 0, 240, 10)); this.hc.rotation = lean + (f === 'dizzy' ? .16 * Math.sin(t * 6) : bye ? .12 * Math.sin(t * 2) : 0); this.head.set(this.phi);
    const lit = f === 'sleep' ? -1 : this.on >= 0 ? this.on : this.mode === 'wind' ? 1 : this.openT > 0 ? 2 : f === 'ouch' ? 0 : 1; this.lamps.forEach((l, i) => { const co = Math.cos(this.phi), y = -146 + i * 58; const [x, yy] = see(0, 0, 46, this.phi); l.c.visible = co > .12; l.c.position.set(x, y + yy); l.c.scale.set(co, 1); const on = i === lit; l.update(dt, { look: watch && i === 0 ? [clamp((this.A.me.x - this.x) / 200, -1, 1), .7] : this.gaze, lid: on ? (watch ? 0 : .22) : 1, pupil: watch ? .55 : 1, slope: watch ? .8 : 0, mode: on ? f === 'dizzy' ? 'swirl' : f === 'ouch' ? 'wince' : 'open' : 'shut', rate: 18 }); });
    const g = this.glow; g.clear(); if (lit >= 0 && Math.cos(this.phi) > .12) { const [x, y] = see(0, 0, 46, this.phi), X = (this.hc.x + x) * this.K, Yy = (this.hc.y + y - 146 + lit * 58) * this.K, c = [0xff5a3c, 0xffc46b, 0x9fd68a][lit], r = watch && lit === 0 ? 56 + 6 * Math.sin(t * 30) : 26; for (let i = 0; i < 4; i++) g.circle(X, Yy, r * (1 - i * .22)).fill({ color: c, alpha: .07 }); } g.scale.set(this.scale); g.visible = !this.depth;
    this.legs.update(dt, v, a, { y: -cr + bob * .5, up: this.y < this.A.G - 6 ? 18 : 0, wide: this.mode === 'wind' ? 1.25 : 1 }); const T = this.turn * Math.PI / 180, sh = { x: W / 2 + 4, y: 250, Y }, sw = Math.sin(this.legs.ph * 6.283) * 24 * walk;
    if (push && this.mode === 'wind') this.arms.update(dt, a, T, sh, { f: -70, o: 26, u: 40, r: 20 }, { f: -40, o: 26, u: 50, r: 20 }, 16); else if (push && this.mode === 'strike') this.arms.update(dt, a, T, sh, { f: 210, o: -20, u: 0, r: 0 }, { f: 190, o: -20, u: 24, r: 0 }, 46); else if (this.openT > 0 || bye) this.arms.update(dt, a, T, sh, { f: 40, o: 70, u: 70 + 9 * Math.sin(t * 8), r: 80 }, { f: 20, o: 70, u: 80 + 9 * Math.sin(t * 8 + 1), r: 80 }, 10);
    else if (star && (this.mode === 'wind' || counting)) this.arms.update(dt, a, T, sh, { f: 60, o: -60, u: 128, r: 100 }, { f: 40, o: -60, u: 128, r: 100 }, 10); else if (watch) this.arms.update(dt, a, T, sh, { f: 170, o: 0, u: 20, r: 0 }, { f: 10, o: 26, u: -150 }, 26); else this.arms.update(dt, a, T, sh, { f: 24 + sw, o: 34, u: -140 }, { f: 24 - sw, o: 34, u: -140 }, 10); this.sides(this.arms.L.c, this.arms.R.c, this.fore, this.back);
  }
}
