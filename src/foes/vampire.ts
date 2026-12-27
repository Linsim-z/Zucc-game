import { Container, Sprite } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { Foe } from '../combat/foe';
import { part } from './art';
import { DEG, clamp, damp, ease, lerp, smooth } from './beast';
import { Skin } from './parts';
import { FolkPose, Mood, Person } from './person';

/**
 * HAI DUE MINUTI? (alfa): non può entrare se non lo si invita. Manda un invito che ti segue: toccarlo vale «Accetta», e
 * arriva a mordere il tempo di ricarica delle abilità; colpirlo vale «Rifiuta», e ci resta malissimo. Chiuso nel mantello
 * quasi non sente i colpi, e se lo si incalza si disfa in un volo di appuntamenti.
 */
export class Vampire extends Person {
  private cape = [new Skin('vp-cape0', 6, 9), new Skin('vp-cape0', 6, 9)]; private lining = false; private open = 0; private col = part('vp-col0'); private colN = 0; private fangs = part('vp-fang'); private card: Invite | null = null; private hitMe = false; private shot = 0; private strain = 0; private gone1 = 0; private inviteT = 0;
  constructor(A: Arena, home: number) {
    super(A, home, 270, { id: 'vp', face: 'flat' }, { alfa: true, h: 206, w: 46 }); this.scale = 1.12; this.gait = { amp: 34, lift: 6, drag: .6, arms: .1 }; this.byes = ['Erano due ore. Pardon.', 'Ti riscrivo lunedì.', 'Sposto l’invito.']; const f = this.f; f.upC.addChildAt(this.col, f.upC.getChildIndex(f.headC)); f.headC.addChild(this.fangs); for (const c of this.cape) f.c.addChild(c.mesh);
    this.moves = {
      invito: { far: 1300, can: () => !this.card && this.inviteT <= 0, wind: .8, T: .4, rest: .3, after: 1.4, odds: 2.6, on: () => { this.say('Hai due minuti?', 1.5); A.sfx('chime', .5, .6, this.x); }, go: () => { const [x, y] = this.spot(230, -430); this.card = new Invite(A, this, x, y); A.addFoe(this.card); this.inviteT = 9; A.sfx('ding', .7, .8, x); } },
      appuntamenti: { near: 200, far: 1050, wind: .7, T: 1, rest: .7, after: 1, on: () => { this.shot = 0; A.sfx('flap', .6, .7, this.x); }, run: (_, q) => { if (this.shot < 5 && q > .05 + this.shot * .17) this.bat(this.shot++); } },
      mantello: { far: 230, wind: .55, T: .42, rest: .75, after: 1, odds: 1.6, on: () => { this.hitMe = false; A.sfx('whoosh', .5, .6, this.x); }, go: () => { this.vx = this.dir * 520; A.sfx('whoosh', .9, .7, this.x); }, run: (dt, q) => { this.vx *= Math.exp(-6 * dt); if (!this.hitMe && q > .3 && A.bite(this.x - this.dir * 20, this.x + this.dir * 136, this.y - 200, this.y, 13, this.x, { kx: 440, ky: 200 })) { this.hitMe = true; A.sfx('snap', .7, .7, this.x); } } },
    };
  }
  private get shut() { return this.open < .35 && !this.busy; }
  override frail(b: Blow) { return super.frail(b) * (this.has('stun') && this.st.size ? 1.5 : this.shut ? .4 : 1.1); }
  override get alive() { return super.alive && !this.gone1; }
  override struck(n: number, dir: number, b: Blow) { super.struck(n, dir, b); if (this.ko > 0 || this.has('stun')) return; this.strain += n; if (this.shut) this.A.sfx('flap', .5, .8, this.x); if (this.strain > 34 && this.mode !== 'wind' && this.mode !== 'strike') { this.strain = 0; this.scatter(); } }
  private bat(i: number) {
    const A = this.A, d = this.dir, c = new Container(), a = part('vp-bat0', 0, 0, .36), b = part('vp-bat1', 0, 0, .36), y0 = this.y - 120 - (i % 3) * 44, ph = i * 1.3; c.addChild(a, b); A.sfx('flap', .4, 1.2 + i * .08, this.x);
    A.shoot({ x: this.x + d * 40, y: y0, vx: d * (430 + (i % 2) * 90), vy: 0, r: 17, dmg: 5, life: 3, c, free: true, from: this, blow: { kind: 'paper', kx: 140 }, up: s => { s.y = Math.min(A.G - 30, y0 + Math.sin(s.t * 5 + ph) * 62 + s.t * 16); const w = Math.sin(s.t * 26 + i) > 0; a.visible = w; b.visible = !w; c.rotation = Math.cos(s.t * 5 + ph) * .22 * d; } });
  }
  /** un volo di appuntamenti da un punto all'altro; alla fine c'è lui */
  private flock(x0: number, x1: number, T: number, n = 11) { const A = this.A; A.sfx('flap', .9, .9, x0); for (let i = 0; i < n; i++) { const c = new Container(), a = part('vp-bat0', 0, 0, .3 + .12 * (i % 3) / 2), b = part('vp-bat1', 0, 0, .3 + .12 * (i % 3) / 2); c.addChild(a, b); const o = A.rnd(-34, 34), h = A.rnd(30, 200), up = A.rnd(40, 170), w = A.rnd(0, 6), D = T * A.rnd(.8, 1.05); A.add(c, 'front', (_, t) => { const q = clamp(t / D), e = smooth(q); c.position.set(lerp(x0 + o, x1 - o, e) + Math.sin(t * 9 + w) * 26, A.G - h - Math.sin(q * Math.PI) * up); const f = Math.sin(t * 30 + w) > 0; a.visible = f; b.visible = !f; c.scale.set(q < .15 ? q / .15 : q > .85 ? (1 - q) / .15 : 1); return q < 1; }); } }
  private scatter() { const p = this.A.me, [l, r] = this.A.bounds, s = Math.sign(p.x - this.x) || 1; let to = p.x + s * 330; if (to < l + 70 || to > r - 70) to = p.x - s * 360; this.move_(clamp(to, l + 70, r - 70), .55, () => { this.wait = Math.min(this.wait, .3); }); }
  private move_(to: number, T: number, then: () => void) { const A = this.A; this.flock(this.x, to, T); this.gone1 = 1; this.vx = 0; this.go('volo'); A.later(T, () => { if (this.out) { this.gone1 = 0; return; } this.x = to; this.dir = this.yaw = Math.sign(A.me.x - to) || 1; this.gone1 = 0; this.go('idle'); then(); }); }
  /** «Accetta»: arriva e morde */ accepted(late = false) { this.card = null; const A = this.A, p = A.me; if (this.out || this.busy) return; this.say(late ? 'Lo prendo per un sì.' : 'Grazie!', 1); const s = -p.facing, [l, r] = A.bounds; this.move_(clamp(p.x + s * 96, l + 50, r - 50), .42, () => { this.go('morso'); this.ahead(true); A.sfx('inhale', .6, .6, this.x); }); }
  /** «Rifiuta»: niente ingresso */ declined() { this.card = null; this.quit(); if (this.out) return; if (this.gone1) return; this.go('idle'); this.put('stun', 2.5); this.A.sfx('peel', .6, .6, this.x); this.A.later(.5, () => { if (this.has('stun')) this.say('Ah. Va bene. Ti riscrivo lunedì.', 1.9); }); }
    protected override gone_(d: number) { this.ahead(false); this.card?.close(); this.card = null; super.gone_(d); }
  protected override extra(dt: number) {
    this.inviteT -= dt; this.strain = Math.max(0, this.strain - dt * 9); if (this.mode === 'volo') { this.vx = 0; if (this.mt > 1.5) { this.gone1 = 0; this.go('idle'); } return true; }
    if (this.mode !== 'morso') return false; const A = this.A, p = A.me; this.walk(0, dt); this.dir = Math.sign(p.x - this.x) || 1; if (this.mt > .3 && this.mt - dt <= .3 && A.bite(this.x - 40, this.x + this.dir * 150, this.y - 200, this.y, 12, this.x, { kx: 160 })) { const k = A.kit; for (let i = 0; i < 4; i++) k.cds[i] = Math.min(k.full[i] || 0, k.cds[i] + 2.5); const h = Math.min(18, this.max - this.hp); this.hp += h; if (h > 0) A.number(h, this.x, this.y - 240, false, 0x9ac08a, '+'); A.word('DUE MINUTI IN MENO', p.x, p.y - 268, { size: 40, color: 0xd0705c, ui: true, T: 1.1 }); A.sfx('snap', .9, .6, p.x); A.sfx('drip', .6, .7, p.x); }
    if (this.mt > 1.15) { this.ahead(false); this.go('idle'); this.wait = 1.1; } return true;
  }
  protected roam(dt: number, d: number) { this.stalk(dt, d, 92, 300, 170); }

  protected act(p: FolkPose): [Mood, number] {
    const m = this.mode, q = this.wq, a = this.atk, t = this.t; p.curl = 2; p.lean = 0;
    if (m === 'morso') { const u = this.mt, e = u < .3 ? -smooth(u / .3) : 1 - smooth((u - .6) / .4); p.lean = e < 0 ? 14 * e : 34 * e; p.head = e < 0 ? 16 * e : 18 * e; p.hx = e * 34; p.nx = -150; p.ny = 10; p.fx = 176; p.fy = 10; return ['yell', 30]; }
    if (a === 'invito' && (m === 'wind' || m === 'strike')) { const e = ease.outBack(m === 'strike' ? 1 : q); p.fx = lerp(60, 184, e); p.fy = lerp(200, 40, e); p.fr = -14; p.nx = -60; p.ny = 160; p.lean = 9 * e; p.head = 6; return ['yell', 14]; }
    if (a === 'appuntamenti' && (m === 'wind' || m === 'strike')) { const e = ease.outBack(m === 'strike' ? 1 : q), w = m === 'strike' ? 12 * Math.sin(t * 22) : 0; p.nx = lerp(-92, -170, e); p.fx = lerp(96, 170, e); p.ny = lerp(200, -90, e) + w; p.fy = lerp(200, -90, e) - w; p.head = -10 * e; return ['yell', 18]; }
    if (a === 'mantello' && m === 'wind') { const e = ease.outBack(q); p.nx = lerp(-92, -186, e); p.fx = lerp(96, 186, e); p.ny = p.fy = lerp(200, -40, e); p.lean = -10 * e; p.hy = 10 * e; return ['yell', 20]; }
    if (a === 'mantello' && m === 'strike') { p.nx = 60; p.ny = 70; p.fx = 90; p.fy = 60; p.lean = 26; p.bx = 60; p.ax = -60; this.plant = true; return ['yell', 40]; }
    p.nx = -30; p.ny = 120; p.fx = 40; p.fy = 116; p.head = -4 + 3 * Math.sin(t * .9); return ['flat', 10];
  }
  protected override wear(dt: number) {
    const f = this.f, t = this.t, y = Math.abs(this.yaw), m = this.mode, F = this.feel, big = m === 'morso' || (this.atk === 'mantello' || this.atk === 'appuntamenti') && (m === 'wind' || m === 'strike' && this.atk === 'appuntamenti') || F === 'dizzy' || F === 'ouch' || this.has('hang') || m === 'out', half = m === 'rest' || this.atk === 'invito' && (m === 'wind' || m === 'strike'); this.c.alpha = this.gone1 ? 0 : 1; this.open = damp(this.open, big ? 1 : half ? .55 : 0, m === 'strike' ? 26 : 12, dt);
    const o = smooth(this.open), n = f.neck, a = y * 34 * DEG, ca = Math.cos(a), sa = Math.sin(a), ln = this.open > .5; if (ln !== this.lining) { this.lining = ln; for (const c of this.cape) { c.swap(ln ? 'vp-cape1' : 'vp-cape0'); if (ln) f.c.addChildAt(c.mesh, 0); else f.c.addChild(c.mesh); } }
    const vx = clamp(this.vx * f.way / 500, -1, 1), tip = [f.near, f.tip]; this.cape.forEach((c, i) => { const s = i ? 1 : -1, h = tip[i]; c.set((u, v, P) => {
      // chiuso: un cono attorno al corpo; aperto: teso fra il collo e la mano
      const ph = lerp(2, 128, u) * DEG, R = lerp(50, 150, Math.pow(v, .8)), wv = Math.sin(t * 2.2 + u * 3 + v * 4 + i) * 7 * v, cx = s * R * Math.sin(ph) + wv, cz = R * Math.cos(ph), X0 = cx * ca + cz * sa * .6 - vx * 60 * v * v, Y0 = lerp(-6, 462, v) + (v > .97 ? 0 : 0) + cz * .06; const tx = h.x - n.x, ty = h.y - n.y, ox = lerp(s * 26, tx * 1.04, Math.pow(u, .8)) * lerp(1, 1 + .22 * u, v) + s * 34 * v * (1 - u) - vx * 70 * v * v + wv * 1.4, oy = lerp(-4, 450, v) * lerp(1, .78, u) + lerp(0, ty * .82, u) * (1 - v * .72) + 16 * Math.sin(u * Math.PI) * (1 - v); P[0] = n.x + lerp(X0, ox, o); P[1] = n.y + lerp(Y0, oy, o); }); });
    const cn = y > .4 ? 1 : 0; if (cn !== this.colN) { this.colN = cn; const s = part('vp-col' + cn); this.col.texture = s.texture; this.col.anchor.copyFrom(s.anchor); this.col.scale.copyFrom(s.scale); s.destroy(); } this.col.position.set(n.x, n.y + 6); this.col.rotation = n.a * .6; const yl = f.mood === 'yell'; this.fangs.position.set(lerp(0, 27, y), yl ? -66 : -52); this.fangs.visible = f.mood !== 'doze';
  }
}

/** l'invito: ti viene dietro piano. Toccarlo è un sì, colpirlo è un no */
class Invite extends Foe {
  private s: Sprite; private life = 0; private end = 0; private c = new Container();
  constructor(A: Arena, private boss: Vampire, x: number, y: number) { super(A, x, 1e6); this.y = y; this.small = this.prop = true; this.grounded = false; this.w = 56; this.h = 84; this.s = part('vp-inv', 0, -42, .5); this.c.addChild(this.s); this.body.addChild(this.c); }
  protected fall() { this.hp = this.max; }
  override struck() { if (this.end) return; this.flash = 1; this.A.sfx('stamp', .8, 1.1, this.x); this.A.word('RIFIUTATO', this.x, this.y - 120, { size: 46, color: 0xc7bcc4, ui: true, T: .9 }); this.close(); this.boss.declined(); }
  close() { if (!this.end) { this.end = .001; this.ko = 99; } }
  step(dt: number) {
    if (this.end) { this.end += dt; if (this.end > .35) this.A.remove(this); return; } this.clocks(dt); const A = this.A, p = A.me, tx = p.x, ty = p.y - 70 + Math.sin(this.life * 3) * 16; this.life += dt; const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy) || 1, v = clamp(90 + this.life * 46, 0, 330) * (this.life < .5 ? this.life * 2 : 1); this.vx = damp(this.vx, dx / d * v, 3, dt); this.vy = damp(this.vy, dy / d * v, 3, dt); this.x += this.vx * dt; this.y = Math.min(A.G - 4, this.y + this.vy * dt);
    if (this.life > .55 && !p.dashing && Math.abs(dx) < 62 && this.y > p.y - 210 && this.y - 84 < p.y) { A.sfx('ding', .8, 1.2, this.x); A.word('ACCETTATO', this.x, this.y - 120, { size: 46, color: 0x9ac08a, ui: true, T: .9 }); this.close(); this.boss.accepted(); return; } if (this.life > 6.5) { this.close(); this.boss.accepted(true); }
  }
  draw(dt: number) { const v = this.view; v.visible = !this.gone; v.position.set(this.x, this.y); void dt; const q = this.end ? 1 - clamp(this.end / .3) : ease.outBack(clamp(this.life / .3)); this.c.scale.set(Math.max(.01, q)); this.c.rotation = clamp(this.vx / 900, -.22, .22) + .05 * Math.sin(this.life * 4) + this.end * 3; this.c.tint = this.lit ? 0xffd9a0 : 0xffffff; this.cast(.8); this.marks.clear(); }
  override bar() {}
}
