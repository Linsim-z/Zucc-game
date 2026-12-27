import { Container, Graphics } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { shapes } from '../fx/fx';
import { part } from './art';
import { clamp, damp, ease, lerp } from './beast';
import { FolkPose, Mood, Person } from './person';

/**
 * LE GEMELLE DEL TERZO PIANO: parlano insieme, si muovono insieme e vanno giù insieme. Se ne cade una sola, l'altra la
 * rialza dopo un po'. Girano la corda, si danno la mano di corsa (chi sta in mezzo, peggio per lui) e aprono l'ascensore.
 */
export class Twin extends Person {
  mate: Twin | null = null; downed = 0; /** in posa, una accanto all'altra (Registro) */ posing = false; private lead: boolean; private hitMe = false; private rope = 0; private turnN = 0; private slot = 0; private bump = false; private bent = 0;
  constructor(A: Arena, home: number, o?: Twin) {
    super(A, home, 46, { id: 'tw', face: 'numb' }); this.lead = !o; this.gait = { amp: 40, lift: 12, drag: .2, arms: .5 }; this.byes = ['Ci vediamo al terzo piano.', '…e sempre, e sempre.']; const b = part('tw-bow'); b.position.set(-30, -206); b.rotation = -.3; this.f.headC.addChild(b); if (o) { this.mate = o; this.dir = this.yaw = -o.dir; }
    this.moves = {
      corda: { far: 900, can: () => this.two, wind: 1.3, T: 2.3, rest: .5, after: 1.4, on: () => { this.both('Salta con noi.', 1.3); this.turnN = 0; this.rope = -1.2; }, go: () => this.skip(), run: () => this.two, end: () => { this.rope = 0; } },
      manina: { near: 40, far: 620, can: () => this.two && this.between, wind: .85, T: .85, rest: .5, after: 1.1, odds: 2, on: () => { this.both('Vieni a giocare con noi?', 1.2); this.bump = this.hitMe = false; }, go: () => A.sfx('whoosh', .7, 1, this.x), run: dt => this.rush(dt) },
      ascensore: { far: 1200, can: () => this.two, wind: 1.05, T: .5, rest: .7, after: 1.6, odds: .9, on: () => { this.both('È finito il caffè.', 1.3); A.sfx('doors', .8, .8, this.x); this.doors(); } },
    };
  }
  /** per prendere posto passano una davanti all'altra */ protected override crowd(dt: number) { const L = this.lead ? this : this.mate; if (L && L.striking) return; super.crowd(dt); }
  /** tutte e due in piedi e padrone di sé */ private get two() { const m = this.mate; return this.lead && !!m && m.alive && !m.downed && !m.busy && !this.downed; }
  private get between() { const m = this.mate!, x = this.A.me.x; return (x - this.x) * (x - m.x) < 0; }
  /** insieme, con la stessa voce */ private both(s: string, T: number) { this.say(s, T); this.A.later(.12, () => { if (this.mate?.alive) this.mate.say(s, T - .12); }); }
  override step(dt: number) { if (this.lead && !this.mate && this.ko <= 0 && !this.coming) { const [l, r] = this.A.bounds, o = new Twin(this.A, clamp(this.x + 104, l + 60, r - 60), this); if (Math.abs(o.x - this.x) < 60) o.x = this.x - 104; this.mate = o; this.A.addFoe(o); } super.step(dt); }
  protected override interrupt() { if (!this.lead && this.mate && (this.mate.atk === 'manina' || this.mate.atk === 'corda') && this.mate.striking) { this.mate.interrupt(); } super.interrupt(); }
  override frail(b: Blow) { return super.frail(b) * (this.downed ? .05 : 1); }
  /** da sola non basta: resta in ginocchio, e l'altra torna a prenderla */
  protected override fall(dir: number) {
    const m = this.mate; if (m && m.alive && !m.downed) { this.hp = 1; if (this.downed) return; this.downed = 5; this.go('giu'); this.st.clear(); this.held = false; this.A.sfx('clink', .5, .6, this.x); this.say('Non senza di lei.', 1.6); return; }
    super.fall(dir); if (m && m.downed) { m.downed = 0; m.hp = 0; m.fall(-dir); }
  }
  /** la corda gira fra le loro mani: a ogni giro passa raso terra */
  private skip() {
    const A = this.A, o = this.mate!, g = new Graphics(), hand = (t: Twin) => t.spot(t.f.tip.x, t.f.tip.y); let w = -Math.PI / 2, last = false; A.add(g, 'front', (dt, t) => { g.clear(); if (t > 2.25 || !this.two || this.mode !== 'strike') return false; w += dt * lerp(5.2, 7.4, clamp(t / 2)); const [x0, y0] = hand(this), [x1, y1] = hand(o), s = Math.sin(w), low = (A.G - 4) - (y0 + y1) / 2, pts: [number, number][] = []; for (let i = 0; i <= 26; i++) { const q = i / 26, h = Math.sin(q * Math.PI), e = Math.pow(h, .6); pts.push([lerp(x0, x1, q), Math.min(A.G - 3, lerp(y0, y1, q) + s * low * (s > 0 ? 1.14 : 1.5) * e)]); }
      const go = (c: number, wd: number, dy = 0) => { g.moveTo(pts[0][0], pts[0][1] + dy); for (const p of pts) g.lineTo(p[0], p[1] + dy); g.stroke({ color: c, width: wd, join: 'round', cap: 'round' }); }; const z = Math.cos(w) > 0 ? 1.25 : .85; go(0x0f0d12, 11 * z); go(0xc98f3a, 5.6 * z); go(0xffe2b0, 1.8 * z, -1.6);
      const down = s > .93; if (down && !last) { this.turnN++; A.sfx('snap', .5, 1.4, (x0 + x1) / 2); A.fx.dust((x0 + x1) / 2, A.G, 0, 3, .6); const a = Math.min(x0, x1) + 20, b = Math.max(x0, x1) - 20; if (A.bite(a, b, A.G - 30, A.G, 9, this.x, { kx: 160, ky: 330 })) A.word('Uno, due…', A.me.x, A.me.y - 262, { size: 38, color: 0xc7d8e4, ui: true, T: .7 }); } last = down; return true; });
  }
  /** di corsa, mano nella mano */
  private rush(dt: number) {
    const o = this.mate!, A = this.A; if (!o || o.downed || o.busy) return false; const d = o.x - this.x, s = Math.sign(d), v = 560 * ease.out3(clamp(this.mt / .2)); this.dir = s; o.dir = -s; if (Math.abs(d) > 84) { this.vx = damp(this.vx, s * v, 16, dt); o.vx = damp(o.vx, -s * v, 16, dt); } const m = A.me, a = Math.min(this.x, o.x), b = Math.max(this.x, o.x);
    if (!this.hitMe && Math.abs(d) < 190 && A.bite(a, b, A.G - 170, A.G, 14, this.x, { kx: 120, ky: 430 })) { this.hitMe = true; A.sfx('clap', 1, .7, m.x); A.word('PRESE LE MANI', m.x, m.y - 262, { size: 40, color: 0xc7d8e4, ui: true, T: .8 }); this.vx = -s * 220; o.vx = s * 220; return false; }
    if (Math.abs(d) <= 96) { this.vx = -s * 260; o.vx = s * 260; A.sfx('tock', 1, .6, (a + b) / 2); A.shake(.2); A.fx.ring((a + b) / 2, A.G - 170, 60, 0xf3eadc); this.both('Ahi.', 1); for (const t of [this, o]) { t.put('stun', 1.7); } return false; } return true;
  }
  /** le porte dell'ascensore si aprono e viene giù il caffè */
  private doors() {
    const A = this.A, d = Math.sign(A.me.x - this.x) || 1, [l, r] = A.bounds, x = clamp(this.x - d * 170, l + 100, r - 100), c = new Container(), k = .42, fr = part('tw-lift', 0, 0, k), dl = part('tw-door', 0, 0, k), dr = part('tw-door', 0, 0, k), g = new Graphics(), W = 82, G = A.G, w0 = dl.scale.x; dr.scale.x = -w0; c.position.set(x, G); c.addChild(fr, g, dl, dr); let done = false;
    A.add(c, 'back', (_, t) => {
      if (t > 3) return false; const a = ease.outBack(clamp(t / .35), 1.1) * clamp((3 - t) / .3), o = ease.io3(clamp((t - .75) / .4)) * clamp((3 - t) / .4), q = clamp((t - .7) / .25) * clamp((2.5 - t) / .7), p = [-W, 0]; c.scale.set(1, Math.max(.01, a)); dl.x = -W; dr.x = W; dl.scale.x = w0 * (1 - o * .86); dr.scale.x = -w0 * (1 - o * .86);
      g.clear(); for (let i = 0; i <= 10; i++) p.push(-W + W * .2 * i, -218 * q - 9 * Math.sin(i * 1.3 + t * 9) * q); p.push(W, 0); g.poly(p).fill(0x4a2718); for (let i = 0; i < 5; i++) g.ellipse(-W * .7 + i * W * .35, -204 * q + 9 * Math.sin(i * 2.6 + t * 9), 12, 5).fill({ color: 0xe6c49a, alpha: .7 * q });
      if (!done && t > .95 && !this.out && this.mode !== 'giu') { done = true; A.sfx('coffee', 1, .6, x); A.sfx('boom', .4, .6, x); this.flood(x, d); } return true; });
  }
  private flood(x: number, d: number) { const A = this.A; A.shake(.24); this.wave(x, d, 430, 1100, 10, (g, X, t, q) => { const h = 74 * (1 - .55 * q) * clamp(t * 5), w = 190; const top: number[] = []; for (let i = 0; i <= 14; i++) { const u = i / 14, e = Math.pow(Math.sin(Math.min(1, u * 1.15) * Math.PI * .5), .7) * (u > .86 ? 1 - (u - .86) / .14 * .55 : 1); top.push(X - d * w * (1 - u), -h * e - 6 * Math.sin(u * 14 + t * 13) * e); } g.poly([X - d * w, 6, ...top, X + d * 8, 6]).fill(0x4a2718).poly([X - d * w, 6, ...top, X + d * 8, 6]).stroke({ color: 0x0f0d12, width: 5, join: 'round' }); for (let i = 0; i < 7; i++) { const u = .3 + i * .1; g.ellipse(X - d * w * (1 - u), -h * .62 - 5 * Math.sin(u * 14 + t * 13), 11, 5).fill({ color: 0xe6c49a, alpha: .75 }); } if (Math.random() < .5) A.fx.emit({ tex: shapes().dot, x: X, y: A.G - h, vx: d * A.rnd(20, 160), vy: -A.rnd(80, 260), g: 900, life: .5, s0: .09, s1: .02, tint: 0x6b3a22 }); }, { w: 34, h: 62 }); }
  protected override extra(dt: number, d: number) {
    if (this.mode === 'giu') { this.walk(0, dt); this.downed -= dt; if (this.downed < 1.1 && this.mate) { const m = this.mate; m.dir = Math.sign(this.x - m.x) || 1; } if (this.downed <= 0) { this.downed = 0; if (this.mate?.alive) { this.hp = Math.round(this.max * .5); this.A.sfx('chime', .6, .7, this.x); this.say('Insieme.', 1.2); this.mate.say('Insieme.', 1.2); this.go('idle'); this.wait = 1; } else super.fall(1); } return true; }
    if (this.lead) return false; const m = this.mate; if (!m || !m.alive) return false; if (this.mode !== 'idle') this.go('idle');
    // l'altra: sta dove serve alla prima
    const A = this.A, k = m.mode, a = m.atk, [l, r] = A.bounds; if (k === 'strike' && a === 'manina') return true; let to = m.x + (this.x > m.x ? 1 : -1) * 104; if (a === 'corda' && (k === 'wind' || k === 'strike')) { const s = Math.sign(A.me.x - m.x) || 1; if (k === 'wind' || !m.slot) m.slot = m.x + s * clamp(Math.abs(A.me.x - m.x) * 2, 420, 620); to = m.slot; } else m.slot = 0; if (a === 'manina' && k === 'wind') to = this.x; else if (k === 'idle' && !m.posing && Math.abs(d) < 520) { const s = Math.sign(A.me.x - m.x) || 1; to = A.me.x + s * 210; } to = clamp(to, l + 50, r - 50); const e = to - this.x; const v = a === 'corda' && k !== 'idle' ? 620 : 330; this.walk(clamp(e * 5, -v, v) * (Math.abs(e) < 14 ? 0 : 1), dt, 8); if (k === 'idle' && Math.abs(e) > 60) this.dir = Math.sign(e); else this.face(a === 'corda' ? m.x : A.me.x); return true;
  }
  protected roam(dt: number, d: number) { if (this.posing) { this.walk(0, dt); return; } const s = this.mate?.downed ? this.mate.x - this.x : 0; if (s) { this.dir = Math.sign(s); this.walk(Math.abs(s) > 84 ? this.dir * 190 : 0, dt); return; } this.stalk(dt, d, 112, 220, 130); }
  protected act(p: FolkPose): [Mood, number] {
    const L = this.lead ? this : this.mate ?? this, m = L.mode, a = L.atk, t = this.t, on = m === 'wind' || m === 'strike'; p.head = 9 * Math.sin((L.t) * .9) * (this.lead ? 1 : -1);
    if (this.mode === 'giu') { this.bent = damp(this.bent, 1, 9, this.dt); p.hy = 104 * this.bent; p.lean = 16; p.curl = 34; p.head = 26 + 2 * Math.sin(t * 2); p.ax = -70; p.bx = 46; p.ar = 40; p.nx = -60; p.ny = 170; p.fx = 70; p.fy = 176; this.plant = true; return ['doze', 9]; } this.bent = damp(this.bent, 0, 8, this.dt);
    if (this.mate?.downed && Math.abs(this.mate.x - this.x) < 120) { p.lean = 24; p.fx = 160; p.fy = 110; p.head = 14; return ['numb', 10]; }
    if (a === 'corda' && on) { const w = m === 'strike' ? L.mt * 6.4 - 1.57 : -1.57 + .5 * Math.sin(t * 5); p.fx = 150 + 26 * Math.cos(w); p.fy = 40 + 46 * Math.sin(w); p.nx = -92; p.ny = 210; p.lean = -3; return [m === 'strike' ? 'yell' : 'numb', 30]; }
    if (a === 'manina' && on) { if (m === 'strike') { p.lean = 20; p.fx = 186; p.fy = 30; p.nx = 120; p.ny = 40; return ['yell', 30]; } p.fx = 168; p.fy = 40; p.nx = -90; p.ny = 206; p.head = 14 * (this.lead ? 1 : -1); return ['numb', 14]; }
    if (a === 'ascensore' && on) { p.nx = -150; p.ny = -20; p.fx = 150; p.fy = -20; p.head = -6; return ['yell', 12]; }
    p.nx = -96; p.fx = 100; p.ny = p.fy = 212; p.curl = 4; p.lean = 0; return ['numb', 10];
  }
}
