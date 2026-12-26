import { Container, Graphics } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import type { Cast } from '../combat/kit';
import { shapes } from '../fx/fx';
import { Strip, foes, part } from './art';
import { DEG, clamp, damp, ease, lerp, smooth } from './beast';
import { canHold, loose, seize } from './hold';
import { Box, P, Rope, Skin, see } from './parts';
import { FolkPose, Look, Mood, Person } from './person';

/**
 * SEI SU MUTO (alfa): striscia fuori dal monitor della sala riunioni. Toglie l'audio alla stanza e gli avvisi a chi attacca.
 * Il monitor la va a prendere e la porta dall'altra parte: mentre squilla lei è lì dentro, e un colpo la lascia incastrata a metà.
 */
const LOOK: Look = { id: 'sm', shoe: 'sm-foot', dims: [-250, 236, 204, 214, 50, 26] }, MK = .5, HIP = -250, LOW = -122, SAY = ['Vi sento.', 'Non riattaccare.', 'Resta in linea.', 'Ti vedo, ma non ti sento.'];

/** il monitor sul suo carrello: gira, rotola da solo, squilla */
class Telly {
  readonly c = new Container(); private box = new Box(356, 248, 68, { back: 'sm-mside', left: 'sm-mside', right: 'sm-mside', top: 'sm-mtop', front: 'sm-mon' }, { rim: 0 }); private base = part('sm-cart'); private snow = new Skin('sm-n0', 4, 3); private face = new Skin('sm-h1-numb', 4, 4); private ring = new Skin('sm-ring', 4, 3); private glow = part('sm-n0'); private lines = new Graphics(); private halo = new Graphics();
  x = 0; a = .5; tilt = 0; show: 'neve' | 'viso' | 'squilla' | 'nero' = 'neve'; private t = 0; private shake = 0; private last = 0; roll = 0;
  constructor() { this.glow.visible = false; this.c.addChild(this.halo, this.base, this.box.c, this.snow.mesh, this.face.mesh, this.ring.mesh, this.lines); this.c.scale.set(MK); }
  /** un punto dello schermo (dal centro, y in basso) rispetto ai piedi del carrello, in unità di gioco */
  at(x: number, y: number): P { const [X, Y] = see(x, 124 - y, 36, this.a), px = X * MK, py = (Y - 214) * MK, c = Math.cos(this.tilt), s = Math.sin(this.tilt); return [px * c - py * s, px * s + py * c]; }
  update(dt: number, G: number, want: number) {
    this.t += dt; const t = this.t, v = dt > 0 ? (this.x - this.last) / dt : 0; this.last = this.x; this.roll = damp(this.roll, clamp(v / 2600, -.12, .12), 9, dt); this.a = damp(this.a, want, 6, dt); const r = this.show === 'squilla' ? 1 : 0; this.shake = damp(this.shake, r * (Math.sin(t * 7) > -.3 ? 1 : 0), 14, dt); this.c.position.set(this.x + this.shake * 2.4 * Math.sin(t * 74), G); this.c.rotation = this.tilt - this.roll; this.base.scale.x = this.base.scale.y * lerp(1, .82, Math.abs(Math.sin(this.a)));
    this.box.set(this.a, undefined, 0, -214); const f = Math.floor(t * 15) % 3, on = this.show !== 'nero'; this.snow.swap('sm-n' + f); this.box.patch(this.snow, -159, -105, 159, 89, this.a, 0, -214, 1); this.snow.mesh.visible &&= on && this.show !== 'squilla'; this.snow.mesh.alpha = this.show === 'viso' ? .5 : .85; const j = Math.floor(t * 11) % 7 === 0 ? 10 : 0; this.box.patch(this.face, -74 + j, -102, 74 + j, 88, this.a, 0, -214, 2); this.face.mesh.visible &&= this.show === 'viso'; this.face.mesh.tint = 0xa9d4d8; this.box.patch(this.ring, -159, -105, 159, 89, this.a, 0, -214, 2); this.ring.mesh.visible &&= this.show === 'squilla';
    const g = this.lines.clear(), h = this.halo.clear(); if (on) { for (let i = 0; i < 12; i++) { const y = -100 + ((i * 17 + t * 40) % 190), [x0, y0] = see(-158, 124 - y, 37, this.a), [x1, y1] = see(158, 124 - y, 37, this.a); g.moveTo(x0, y0 - 214).lineTo(x1, y1 - 214).stroke({ color: 0x0b1014, width: 3, alpha: .3 }); } const k = this.show === 'squilla' ? .5 + .5 * Math.max(0, Math.sin(t * 7)) : .4, [cx, cy] = see(0, 134, 36, this.a); for (let i = 0; i < 4; i++) h.ellipse(cx, cy - 214, 230 + i * 56, 170 + i * 46).fill({ color: 0x9fd0d6, alpha: .05 * k }); if (r) for (let i = 0; i < 3; i++) { const q = (t * 1.1 + i / 3) % 1; h.ellipse(cx, cy - 214, 200 + 170 * q, 150 + 130 * q).stroke({ color: 0xdfeaea, width: 7 * (1 - q), alpha: .6 * (1 - q) }); } }
  }
}

export class Call extends Person {
  protected override K = .36; private tv = new Telly(); private clip_ = new Graphics(); private gown = new Strip('sm-gown', 10, true); private hair = new Container(); private locks: { s: Strip; r: Rope; at: P }[] = []; private set_ = false; private q_ = 0; private from = 0; private to = 0; private T1 = .2; private mutes = 0; private back = 9; private grab: Cast | null = null; private hitMe = false; private lash = 0; private sent = 0; private twist = 0; private twT = 1; private line = 0; private px_ = 0; private bell = 0; private wasIn = true;
  constructor(A: Arena, home: number) {
    super(A, home, 180, LOOK, { alfa: true, w: 66, h: 150, mass: 1.7 }); this.gait = { amp: 62, lift: 34, drag: 0, arms: 0 }; this.pivot = 30; this.wide = 1.5; this.byes = ['Scusate, ero su muto.', 'Chiudo io la chiamata.', 'Ci risentiamo tra sette giorni.']; this.f.c.addChildAt(this.gown.mesh, 4); this.view.addChild(this.clip_); this.clip_.visible = false; this.c.addChild(this.hair); this.line = this.n;
    ([[-48, -26], [2, -4], [52, -22]] as P[]).forEach((at, i) => { const s = new Strip('sm-l' + i, 9); this.hair.addChild(s.mesh); this.locks.push({ s, at, r: new Rope(9, 252, [0, -200], [0, 40]) }); }); const tv = this.tv; tv.x = this.px_ = home; this.go('dentro'); this.T1 = .5; let seen = false;
    A.add(tv.c, 'back', dt => { if (this.gone) return false; if (A.foes.includes(this)) seen = true; else if (seen) return false; const out = this.mode === 'out', d = Math.sign(A.me.x - tv.x) || 1; if (this.coming || out) tv.x = this.coming ? this.x : damp(tv.x, this.x + this.dir * 104, 8, dt); if (out) tv.show = 'nero'; tv.c.alpha = this.view.alpha; tv.tilt = damp(tv.tilt, this.mode === 'bloccata' ? this.dir * .2 : 0, 9, dt); tv.update(dt, A.G, (this.inside || out ? this.dir : d) * .5); return true; });
    this.moves = {
      muto: { far: 1200, can: () => A.muteT <= 0 && this.mutes <= 0, wind: .75, T: .3, rest: .2, after: .5, odds: 3, on: () => { this.say('Shhh.', 1); }, go: () => this.mute() },
      striscia: { near: 120, far: 620, wind: .6, T: .95, rest: .5, after: .9, odds: 1.3, on: () => { this.hitMe = false; A.sfx('creak', .8, .5, this.x); A.later(.2, () => A.sfx('snap', .4, .6, this.x)); }, go: () => A.sfx('whoosh', .8, .6, this.x), run: (dt, q) => this.scuttle(dt, q), end: () => { this.vx *= .3; } },
      capelli: { far: 380, wind: .55, T: .62, rest: .55, after: .8, odds: 1.1, on: () => { this.hitMe = false; A.sfx('inhale', .6, .7, this.x); }, go: () => A.sfx('whoosh', .9, 1.2, this.x), run: (_, q) => { this.lash = q < .4 ? ease.out3(q / .4) : 1 - ease.in2((q - .4) / .6); const far = 60 + 330 * this.lash, d = this.dir; if (!this.hitMe && q > .08 && q < .62 && A.bite(this.x + d * 40, this.x + d * far, A.G - 44, A.G + 6, 10, this.x, { kx: -260, ky: 260 })) { this.hitMe = true; A.sfx('snap', .8, 1.1, A.me.x); } }, end: () => { this.lash = 0; } },
      statico: { near: 200, far: 900, wind: .6, T: .9, rest: .4, after: .9, on: () => { this.sent = 0; A.sfx('buzz', .6, .6, this.x); }, run: (_, q) => { if (this.sent < 4 && q > .05 + this.sent * .22) this.noise(this.sent++); } },
    };
  }
  private get inside() { return this.mode === 'dentro' || this.mode === 'esce' || this.mode === 'entra' || this.mode === 'bloccata'; }
  override frail(b: Blow) { return super.frail(b) * (this.mode === 'bloccata' ? 1.6 : this.mode === 'dentro' ? .4 : 1); }
  override struck(n: number, dir: number, b: Blow) { const A = this.A, soft = !this.coming && (this.mode === 'dentro' && this.mt > this.T1 || this.mode === 'esce' && this.mt < .36); super.struck(n, dir, b); if (this.ko > 0 || this.out) return; if (A.muteT > 0) { A.muteT = Math.max(0, A.muteT - 1.5); if (!A.muteT) this.unmute(); } if (soft) this.jam(); }
  /** la chiamata cade mentre sta uscendo */
  private jam() { const A = this.A; this.go('bloccata'); this.dir = Math.sign(A.me.x - this.tv.x) || 1; this.yaw = this.dir; this.tv.show = 'neve'; this.vx = 0; A.sfx('zap', .9, .7, this.x); A.shake(.35); A.fx.sparks(this.tv.x, A.G - 170, 16, 0xbfe6ea, 1.2); A.word('CADUTA LA LINEA', this.tv.x, A.G - 300, { size: 46, color: 0xbfe0e4, ui: true, T: 1.1 }); this.say('…mi sentite?', 1.8); }
  /** «Sei su muto.»: niente suoni, niente avvisi. Ogni colpo a lei accorcia il silenzio */
  private mute() {
    const A = this.A, c = new Container(), s = part('sm-mic', 0, 0, .5), g = new Graphics(), k0 = s.scale.x, x0 = this.x, y0 = this.y - 150; c.addChild(g, s); A.sfx('no', .9, .8, this.x); A.muteT = 7; this.mutes = 15; A.duck(.12, 7); A.word('SEI SU MUTO', A.me.x, A.me.y - 300, { size: 50, color: 0xe0604a, ui: true, T: 1.2 });
    A.add(c, 'front', (_, t) => { const q = ease.out3(clamp(t * 2.4)), m = A.me; c.position.set(lerp(x0, m.x, q), lerp(y0, m.y - 246, q)); s.scale.set(k0 * (1 + .1 * Math.sin(t * 5)) * ease.outBack(clamp(t * 4))); g.clear(); const u = A.muteT / 7; if (u > 0) g.arc(0, 0, 28, -Math.PI / 2, -Math.PI / 2 + 6.283 * u).stroke({ color: 0xf0c469, width: 4.4, cap: 'round' }); c.alpha = A.muteT > 0 ? 1 : 0; return A.muteT > 0; });
  }
  private unmute() { const A = this.A; A.muteT = 0; A.duck(1, 0); A.sfx('blip', .8, 1.3, A.me.x); A.word('AUDIO RIATTIVATO', A.me.x, A.me.y - 280, { size: 36, color: 0x9fd68a, ui: true, T: .9 }); }
  /** corre a quattro zampe e afferra una caviglia */
  private scuttle(dt: number, q: number) {
    const A = this.A, d = this.dir, m = A.me; this.vx = damp(this.vx, d * 700 * (q < .8 ? 1 : .3) * (.55 + .9 * Math.max(0, Math.sin(this.t * 34))), 16, dt); const r = (m.x - this.x) * d; if (this.hitMe || r < -30 || r > 84 || m.y < A.G - 70) return; if (!canHold(A)) { if (!m.dashing && A.hurt(6, this.x)) this.hitMe = true; return; }
    this.hitMe = true; A.sfx('snap', .9, .5, m.x); const tv = this.tv, s = Math.sign(tv.x - this.x) || -d, x0 = this.x; let gone = 0;
    this.grab = seize(A, { T: 2.1, taps: 6, pose: 'stuck', to: (_, h) => { gone += 190 * h; const x = Math.abs(tv.x - x0) > gone ? x0 + s * gone : tv.x - s * 60; this.vx = 0; this.x = x; return [x + d * 62, A.G]; }, out: () => { this.fumble(); this.go('idle'); this.put('stun', 1.2); }, end: () => { this.fumble(); this.go('idle'); this.wait = 1; A.hurt(12, this.x, undefined, { kx: 640, ky: 380 }); A.sfx('zap', .8, .6, this.x); A.word('IN RIUNIONE', A.me.x, A.me.y - 250, { size: 44, color: 0xbfe0e4, ui: true, T: .9 }); } }); if (this.grab) { this.go('tiene'); this.say(SAY[this.line++ % SAY.length], 1.6); }
  }
  /** una fascia di neve elettronica: rallenta chi la prende */
  private noise(i: number) { const A = this.A, d = this.dir, c = new Container(), s = part('sm-n0', 0, 0, .3), low = i % 2 === 0, k = s.scale.x; c.addChild(s); A.sfx('buzz', .4, 1.2 + i * .1, this.x); A.shoot({ x: this.x + d * 90, y: A.G - (low ? 40 : 150), vx: d * 470, vy: 0, g: 0, r: 26, dmg: 6, life: 2, c, from: this, wild: this.has('drunk'), up: q => { const f = Math.floor(q.t * 15); s.texture = foes().tex('sm-n' + f % 3); s.scale.set(k * (1 + (f * 7 % 5) * .07), k * (.72 + (f * 3 % 4) * .1)); s.skew.x = ((f * 5) % 7 - 3) * .06; }, got: () => { A.weigh(this.tv, .6); A.later(1.3, () => A.weigh(this.tv)); }, blow: { kind: 'holo', kx: 130 } }); }
  protected override fumble() { loose(this.A, this.grab); this.grab = null; this.lash = 0; if (this.inside && !this.out) { this.x = clamp(this.tv.x + this.dir * 160, this.A.bounds[0] + 60, this.A.bounds[1] - 60); this.back = 8; } }
  protected override gone_(d: number) { this.A.weigh(this.tv); if (this.A.muteT > 0) this.unmute(); super.gone_(d); }

  protected override extra(dt: number, d: number) {
    const A = this.A, tv = this.tv, t = this.mt, [l, r] = A.bounds; this.mutes -= dt; const box = (w: number, h: number) => { this.w = w; this.h = h; };
    if (this.mode === 'tiene') { box(66, 150); if (!this.grab || t > 2.6) { this.fumble(); this.go('idle'); } return true; }
    if (this.mode === 'dentro') {
      box(150, 246); this.vx = 0; if (t < this.T1) { tv.show = 'viso'; tv.x = lerp(this.from || tv.x, this.to || tv.x, ease.io3(clamp(t / this.T1))); if (Math.floor(t * 9) !== Math.floor((t - dt) * 9) && this.to) A.sfx('squeak', .22, .6, tv.x); } else { if (tv.show !== 'squilla') { tv.show = 'squilla'; this.bell = 0; } this.bell -= dt; if (this.bell <= 0) { this.bell = .42; A.sfx('bell', .6, 1.7, tv.x); A.sfx('bell', .4, 2.1, tv.x); } } this.x = tv.x; this.dir = this.yaw = Math.sign(this.prey.x - tv.x) || 1; if (t > this.T1 + 1.05) { this.go('esce'); this.hitMe = false; tv.show = 'neve'; A.sfx('zap', .6, .6, this.x); A.sfx('groan', .9, .8, this.x); } return true;
    }
    if (this.mode === 'esce') { const q = clamp(t / .9); this.q_ = q; box(80, 200); this.x = clamp(tv.x + this.dir * lerp(-16, 176, ease.io3(q)), l + 40, r - 40); this.vx = 0; if (!this.hitMe && q > .24 && q < .8 && A.bite(this.x, this.x + this.dir * 128, A.G - 210, A.G, 13, tv.x, { kx: 420, ky: 240 })) this.hitMe = true; if (q >= 1) { this.go('idle'); this.wait = .5; this.back = 9 + A.rnd(0, 4); } return true; }
    if (this.mode === 'bloccata') { this.q_ = .4; box(110, 220); this.x = tv.x + this.dir * 44; this.vx = 0; if (t > 3) { this.go('esce'); this.mt = .4; this.hitMe = true; } return true; }
    if (this.mode === 'entra') { const q = clamp((t - .45) / .55); if (t < .45) { tv.x = damp(tv.x, this.from - this.dir * 176, 12, dt); this.vx = 0; this.q_ = 1; } else { this.q_ = 1 - q; this.x = lerp(this.from, tv.x, ease.io3(q)); } tv.show = 'neve'; if (q >= 1) { const p = this.prey, s = Math.sign(p.x - tv.x) || 1; this.from = tv.x; let to = p.x + s * 300; if (to < l + 120 || to > r - 120) to = p.x - s * 300; this.to = clamp(to, l + 110, r - 110); this.T1 = clamp(Math.abs(this.to - tv.x) / 620, .4, 1.3); this.go('dentro'); } return true; }
    box(66, 150); if (this.mode === 'idle') { this.back -= dt; if (this.back <= 0 && this.grounded && A.foesFight) { this.from = this.x; this.to = 0; this.go('entra'); A.sfx('wheels', .7, .9, tv.x); this.say(SAY[this.line++ % SAY.length], 1); return true; } } void d; return false;
  }
  protected roam(dt: number, d: number) { const a = Math.abs(d), s = Math.sign(d), v = a > 260 ? s * 190 : a < 130 ? -s * 90 : 0; this.vx = damp(this.vx, v * (.35 + 1.5 * Math.max(0, Math.sin(this.t * 13))), 14, dt); }

  /** dove sta il collo con questa posa, in unità del disegno */ private nape(p: FolkPose): P { const a = (p.lean + p.curl * .49) * DEG; return [p.hx + Math.sin(a) * 230, HIP + p.hy - Math.cos(a) * 230]; }
  /** a quattro zampe: mano e piede opposto insieme */
  private crawl(p: FolkPose, amp = 62, raise = 0) {
    const t = this.t, F = (u: number): P => { u -= Math.floor(u); if (u < .6) return [lerp(1, -1, u / .6), 0]; const q = (u - .6) / .4; return [lerp(-1, 1, smooth(q)), Math.sin(Math.PI * q)]; }, v = Math.abs(this.vx), k = clamp(v / 90); this.ph += v * (Math.sign(this.vx || this.dir) === this.dir ? 1 : -1) * this.dt / (amp * 2 / .6 * this.K); const [a, b] = F(this.ph), [c, e] = F(this.ph + .5), br = Math.sin(t * 1.9); this.plant = true;
    p.hx = -78; p.hy = HIP * -1 + LOW + 5 * br; p.lean = 73 - raise * 34 + 3 * br + 5 * a * k; p.curl = 12 - raise * 10; p.head = 16 + this.twist + 3 * br; const [, ny] = this.nape(p), fl = -12 - ny; p.nx = 34 + amp * a * k + (1 - k) * 22; p.ny = fl - 44 * b * k; p.nr = -66; p.fx = 66 + amp * c * k + (1 - k) * -30; p.fy = fl - 44 * e * k; p.fr = -66; p.ax = -118 + amp * c * k * .8; p.ay = -34 * e * k; p.bx = -84 + amp * a * k * .8; p.by = -34 * b * k; p.ar = 18; p.br = 18;
  }
  protected override stance(p: FolkPose) { p.hy = 92; p.ax = -56; p.bx = 52; }
  protected act(p: FolkPose, dt: number): [Mood, number] {
    const m = this.mode, a = this.atk, q = this.wq, t = this.t; this.twT -= dt; if (this.twT < 0) { this.twT = 1 + 1.8 * Math.random(); this.twist = [0, -34, 26, 0, -16][Math.floor(Math.random() * 5)]; if (this.twist && m === 'idle') this.A.sfx('snap', .16, .6, this.x); }
    if (m === 'esce' || m === 'entra' || m === 'bloccata' || m === 'dentro') {
      const e = m === 'dentro' ? 0 : this.q_, hang = m === 'bloccata' ? 1 : 0, w = Math.sin(t * 9) * hang, u = smooth((e - .32) / .5), hip = lerp(-452, LOW, u); this.crawl(p, 62, 0); p.hx = -78; p.hy = hip - HIP; p.lean = lerp(86, 73, u) + 52 * Math.sin(Math.PI * clamp((e - .08) / .7)) + 6 * w + 8 * hang; p.curl = 14; p.head = lerp(-24, 16, u) + 34 * hang + 8 * w; const [, ny] = this.nape(p), fl = -12 - ny, dn = smooth((e - .16) / .34); p.nx = lerp(118, 40, dn) + 16 * w; p.ny = Math.min(fl, lerp(-26, 190, dn)); p.fx = lerp(150, 78, dn) - 18 * w; p.fy = Math.min(fl, lerp(8, 196, dn)); p.nr = p.fr = lerp(-10, -60, dn); p.ax = -196; p.bx = -170; p.ay = hip - LOW + 14 * w; p.by = hip - LOW - 14 * w; return [hang ? 'ouch' : 'yell', 26];
    }
    if (m === 'wind') { if (a === 'muto') { this.crawl(p, 62, 1); const e = ease.out3(clamp(q * 1.6)); p.fx = lerp(66, 62, e); p.fy = lerp(200, -52, e); p.fr = lerp(-66, -40, e); p.head = -6; return ['flat', 16]; } if (a === 'striscia') { this.crawl(p); p.hx = -110 - 26 * q; p.hy += 34; p.lean = 84; p.head = -34 - 30 * q + 5 * Math.sin(t * 40); return ['yell', 18]; } if (a === 'capelli') { this.crawl(p, 62, .9 * ease.out2(q)); p.head = -58 * ease.out2(q); return ['yell', 18]; } this.crawl(p, 62, .5); p.head = -10 + 4 * Math.sin(t * 50); return ['yell', 18]; }
    if (m === 'strike' && a === 'capelli') { this.crawl(p, 62, .1); p.head = 60 * this.lash + 10; p.lean += 6 * this.lash; return ['yell', 34]; } if (m === 'strike' && a === 'statico') { this.crawl(p, 62, .5); p.head = -6 + 6 * Math.sin(t * 60); return ['yell', 30]; } if (m === 'strike' && a === 'muto') { this.crawl(p, 62, 1); p.fx = 120; p.fy = 10; p.fr = -50; p.head = -4; return ['flat', 20]; }
    this.crawl(p, m === 'strike' ? 84 : 62, m === 'idle' && Math.abs(this.vx) < 30 ? .3 : 0); if (m === 'tiene') { p.fx = 90; p.head = -20; return ['yell', 20]; } return [m === 'strike' ? 'yell' : 'numb', m === 'strike' ? 30 : 16];
  }
  protected override wear(dt: number) {
    const f = this.f, inn = this.inside && this.mode !== 'out', tv = this.tv, S = this.K * this.scale, F = this.feel; this.f.c.visible = this.hair.visible = this.mode !== 'dentro'; if (this.coming) this.f.c.visible = this.hair.visible = false;
    if (inn !== this.wasIn || !this.set_) { this.wasIn = inn; this.c.mask = inn ? this.clip_ : null; this.clip_.visible = inn; } if (inn) { const e = this.q_, th = lerp(56, -420, smooth((e - .5) / .3)), g = this.clip_.clear(), o = ([[-158, -104], [158, -104], [158, 88], [-158, 88]] as P[]).flatMap(([x, y]) => { const [X, Y] = tv.at(x, y); return [tv.x + X - this.x, this.A.G + Y - this.y]; }), cx = tv.x - this.x; g.poly(o).fill(0xffffff); if (this.dir > 0) g.rect(cx + th, -900, 1600, 960).fill(0xffffff); else g.rect(cx - th - 1600, -900, 1600, 960).fill(0xffffff); }
    // la gonna: parte dal bacino in linea con la schiena, poi cade, poi striscia
    const p = f.neck, hx = f.pose.hx, la = Math.atan2(p.x - hx, -(p.y - (HIP + f.pose.hy))), hy = HIP + f.pose.hy; let gx = hx + Math.sin(la) * 26, gy = hy - Math.cos(la) * 26, u0 = 0, first = true; this.gown.bend((u, o) => { const du = first ? 0 : u - u0; first = false; u0 = u; const th = lerp(la, .1 + .05 * Math.sin(this.t * 2 + u * .02), smooth((u - 10) / 150)); if (gy > -16) { gx -= du * .96; gy = Math.min(-6, gy + du * .1); o.a = 1.3; } else { gx -= Math.sin(th) * du; gy += Math.cos(th) * du; o.a = th; } o.x = gx; o.y = gy; }, 3);
    // le ciocche: pendono dalla testa, restano indietro, strisciano per terra
    const w = f.way, R = f.headC.rotation, cR = Math.cos(R), sR = Math.sin(R), hX = f.headC.x, hY = f.headC.y, moved = (this.x - this.px_) / S; this.px_ = this.x; const fl = Math.max(0, (this.A.G - this.y) / S) - 4; this.locks.forEach((k, i) => {
      const ax = (hX + k.at[0] * cR - k.at[1] * sR) * w, ay = hY + k.at[0] * sR + k.at[1] * cR; if (!this.set_ || Math.abs(moved) > 200) k.r = new Rope(9, 252, [ax, ay], [ax - w * 20, ay + 240]); else for (const q of k.r.p) q[0] -= moved * .55; if (dt > 0) k.r.step(Math.min(dt, .02), [ax, ay], null, fl, 7400); const P_ = k.r.p, L = this.lash, far = (60 + 330 * L) / S, d = this.dir;
      k.s.bend((u, o) => { const s = clamp(u / 262), n = s * 8, j = Math.min(7, Math.floor(n)), z = n - j, A0 = P_[j], B0 = P_[j + 1]; let x = lerp(A0[0], B0[0], z), y = lerp(A0[1], B0[1], z), a = Math.atan2(B0[1] - A0[1], B0[0] - A0[0]); if (L > .01) { const c1 = ax + d * 90, q = 1 - s, bx = q * q * ax + 2 * q * s * c1 + s * s * d * far, by = q * q * ay + 2 * q * s * (fl + 10) + s * s * (fl - 8 - i * 13) + Math.sin(s * 11 - this.t * 26 + i) * 12 * L * s, tx = 2 * q * (c1 - ax) + 2 * s * (d * far - c1), ty = 2 * q * (fl + 10 - ay) + 2 * s * (-18 - i * 13), m = smooth(L * 2.4); x = lerp(x, bx, m); y = lerp(y, by, m); a = lerp(a, Math.atan2(ty, tx), m); } o.x = x; o.y = y; o.a = a; });
    }); this.set_ = true; if (F === 'strike' && this.atk === 'striscia' && Math.random() < dt * 24) this.A.fx.emit({ tex: shapes().puff[0], x: this.x - this.dir * 50, y: this.A.G - 6, vx: -this.dir * 60, vy: -30, life: .5, s0: .2, s1: .5, tint: 0x1b1720, a0: .6, a1: 0 });
  }
}
