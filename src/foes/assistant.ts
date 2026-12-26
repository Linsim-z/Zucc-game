import { Container, Graphics, Sprite } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { Foe } from '../combat/foe';
import { shapes } from '../fx/fx';
import { txt } from '../ui/ui';
import { part } from './art';
import { Beast, DEG, clamp, damp, ease, lerp, smooth } from './beast';
import { Box, P, Rope, Skin, V3, cable, see } from './parts';

/**
 * ASSISTENTE VOCALE (alfa): una lastra nera con un occhio rosso. Esegue ordini che nessuno ha dato, e agli altri risponde
 * «non posso permettertelo»: un lucchetto blocca un'abilità. Ma è attaccata alla corrente: basta staccare la spina.
 */
const W = 220, H = 528, D = 128, LEN = 820, SONG = ['Giro…', 'giro…', '…tondo…'];
export class Assistant extends Beast {
  protected override K = .47; private box = new Box(W, H, D, { back: 'as-back', left: 'as-side', right: 'as-side', front: 'as-front', top: 'as-top' }, { rim: 3 }); private lens = new Skin('as-lens', 2, 2); private pupil = new Skin('as-pupil'); private lids = [new Skin('as-lid0', 2, 1), new Skin('as-lid1', 2, 1)]; private halo = new Graphics();
  private plug: Plug | null = null; private rope: Rope | null = null; private ph = 0; private side = 1; private lost = 0; private shot = 0; private power = 1; private voice = 0; private tune = 0;
  constructor(A: Arena, home: number) {
    super(A, home, 182, { alfa: true, w: 58, h: 250, mass: 2.2 }); this.turn = 40; this.pivot = 0; this.byes = ['Mi dispiace. A domani.', 'Ricordati di dirmi ciao.']; this.c.addChild(this.box.c, this.lens.mesh, this.pupil.mesh, this.lids[0].mesh, this.lids[1].mesh, this.halo);
    this.moves = {
      nega: { far: 1200, can: () => !A.kit.locks.some(l => l > 0), wind: .95, T: .35, rest: .4, after: 1.2, odds: 2.2, on: () => { this.speak('Mi dispiace, non posso permettertelo.', 1.7); }, go: () => this.lock() },
      timer: { far: 1200, wind: .7, T: .3, rest: .4, after: 1.4, odds: 1.2, on: () => this.speak('Timer impostato: tre secondi.', 1.3), go: () => { const [x, y] = this.eye_(); A.addFoe(new Egg(A, this, x, y, clamp((A.me.x - x) * 1.1, -620, 620))); A.sfx('spring', .6, 1.3, x); } },
      carrello: { far: 1400, wind: .7, T: 1.5, rest: .4, after: 1, on: () => { this.shot = 0; this.speak('Aggiunto al carrello.', 1.3); }, run: (_, _q, t) => { if (this.shot < 4 && t > this.shot * .34) this.deliver(this.shot++); } },
      clima: { far: 760, wind: .75, T: 1.5, rest: .5, after: 1.1, on: () => { this.shot = 0; this.speak('Temperatura: nove gradi.', 1.3); A.sfx('inhale', .6, .6, this.x); }, go: () => A.sfx('whoosh', .8, .5, this.x), run: (dt, _q, t) => this.freeze(dt, t) },
    };
  }
  private speak(s: string, T: number) { this.voice = T; this.A.sfx('blip', .5, .7, this.x); this.say(s, T); }
  private eye_(): P { return this.world(Math.sin(this.a) * D * .5, -(H / 2 + 112)); }
  override frail(b: Blow) { return super.frail(b) * (this.mode === 'spenta' ? 1.6 : .85); }

  // ---------------------------------------------------------------- la spina
  private wire_() {
    const A = this.A, [l, r] = A.bounds, x = clamp(this.x + (this.x > (l + r) / 2 ? 170 : -170), l + 60, r - 60); this.plug = new Plug(A, this, x); A.addFoe(this.plug); const rope = (this.rope = new Rope(18, LEN, [this.x, A.G - 26], [x, A.G - 20])), c = new Container(), g = new Graphics(), s = part('as-socket', 0, 0, .85); s.position.set(x, A.G); c.addChild(s, g); const pl = this.plug;
    A.add(c, 'back', dt => { if (this.gone) return false; rope.step(Math.min(dt, .033), [this.x, this.y - 24], [pl.x + pl.cx_, pl.y + pl.cy_], A.G - 4); g.clear(); cable(g, rope.p, 8, 0x322b38, 0x9a8fa6, 1.6); if (Math.random() < dt * (pl.off ? 0 : .8)) A.fx.sparks(pl.x, pl.y - 18, 3, 0xffd27a, .5); return true; });
  }
  /** staccata: si spegne cantando, e per qualche secondo non risponde più */
  unplug() { if (this.out || this.mode === 'spenta') return; const A = this.A; this.fumble(); this.go('spenta'); this.tune = 0; this.voice = 0; for (let i = 0; i < 4; i++) A.kit.locks[i] = 0; A.sfx('zap', .9, .6, this.x); A.sfx('drone', .8, .5, this.x); A.word('SPINA STACCATA', this.x, this.y - 300, { size: 44, color: 0xf0c469, ui: true, T: 1.1 }); A.shake(.2); }
  private lock() {
    const A = this.A, [x, y] = this.eye_(), c = new Container(), s = part('as-lock', 0, 0, .62); c.addChild(s); A.sfx('chain', .7, 1.2, x);
    A.shoot({ x, y, vx: this.dir * 300, vy: -80, r: 24, dmg: 4, life: 3.4, c, from: this, free: true, blow: { kind: 'thud', kx: 60 }, up: (q, dt) => { const m = A.me, dx = m.x - q.x, dy = m.y - 100 - q.y, d = Math.hypot(dx, dy) || 1, v = 470; if (q.t < 2.4) { q.vx = damp(q.vx, dx / d * v, 2.6, dt); q.vy = damp(q.vy, dy / d * v, 2.6, dt); } s.rotation = .3 * Math.sin(q.t * 9); }, hit: () => { const k = A.kit, L = [0, 1, 2].sort((a, b) => k.cds[a] - k.cds[b]), i = L[0]; k.locks[i] = 7; A.sfx('snap', .9, .8, A.me.x); A.word('ABILITÀ BLOCCATA', A.me.x, A.me.y - 280, { size: 40, color: 0xe0604a, ui: true, T: 1.2 }); } });
  }
  /** pacchi dal soffitto, dove si trova chi li non li ha ordinati */
  private deliver(i: number) {
    const A = this.A, [l, r] = A.bounds, x = clamp(A.me.x + (i ? [0, 150, -150, 0][i] : 0) + A.me.vx * .25, l + 50, r - 50), c = new Container(), g = new Graphics(), s = part('as-box', 0, 0, .7); c.addChild(g, s); let hit = false, down = false; const T = .62; A.sfx('blip', .4, 1.6, x);
    A.add(c, 'front', (_, t) => { const q = clamp(t / T), y = lerp(-760, 0, q * q); c.position.set(x, A.G); g.clear(); if (q < 1) { g.ellipse(0, 4, 62 * (.4 + .6 * q), 12 * (.4 + .6 * q)).fill({ color: 0x0f0d12, alpha: .2 + .4 * q }).ellipse(0, 4, 66, 13).stroke({ color: 0xd8432b, width: 3.4, alpha: .4 + .5 * q }); } s.y = y; s.rotation = (1 - q) * .5 * (i % 2 ? 1 : -1); s.visible = t > .1; if (q >= 1 && !down) { down = true; A.sfx('thud', .9, .7, x); A.shake(.14); A.fx.dust(x, A.G, 0, 7, 1.1, 0xb08a5c); } if (q > .8 && t < T + .1 && !hit && A.bite(x - 56, x + 56, A.G - 130, A.G, 10, x + (i % 2 ? 20 : -20), { kx: 260, ky: 160 })) hit = true; const w = clamp((t - T) / .3); s.scale.set(s.scale.x, Math.abs(s.scale.x) * (1 - .22 * Math.sin(w * 3.14) * (1 - w))); s.alpha = clamp((2.6 - t) / .3); return t < 2.6; });
  }
  /** la guerra del termostato: vento gelido che spinge, e fiocchi */
  private freeze(dt: number, t: number) {
    const A = this.A, m = A.me, d = this.dir, near = (m.x - this.x) * d; if (near > 0 && near < 760 && !m.dashing) { m.x += d * 170 * dt * (1 - near / 900); } if (Math.random() < dt * 40) A.fx.emit({ tex: shapes().shard, x: this.x + d * A.rnd(60, 500), y: A.G - A.rnd(20, 230), vx: d * A.rnd(700, 1000), vy: A.rnd(-30, 30), life: .4, r: 0, s0: .05, s1: .02, sx: 6, tint: 0xcfe2ea, a0: .5, a1: 0 });
    if (this.shot < 5 && t > .1 + this.shot * .26) { const i = this.shot++, c = new Container(), s = part('as-flake', 0, 0, .72), y = A.G - [60, 170, 100, 210, 60][i]; c.addChild(s); A.sfx('clink', .35, 1.7 + i * .1, this.x); A.shoot({ x: this.x + d * 60, y, vx: d * 520, vy: 0, r: 18, dmg: 5, life: 2, c, spin: 7, from: this, blow: { kind: 'glass', kx: 140 }, up: q => { q.y = y + 16 * Math.sin(q.t * 7 + i); }, hit: () => { A.weigh(this, .6); A.later(1.3, () => A.weigh(this)); } }); }
  }
  override struck(n: number, dir: number, b: Blow) { super.struck(n, dir, b); if (this.ko > 0) return; const k = this.hp < this.max / 3 ? 2 : this.hp < this.max * 2 / 3 ? 1 : 0; if (k > this.lost) { this.lost = k; const A = this.A; A.sfx('peel', .8, .8, this.x); this.burst(this.x, this.y - 190, 1, ['as-mem' + (k - 1)], undefined, .9, .7); this.burst(this.x, this.y - 190, 7, null, [0xb9c4c6, 0xe0604a]); if (this.mode !== 'spenta') this.speak(k === 1 ? 'Ho perso la pazienza.' : 'La mia memoria… se ne va…', 1.8); } }
  protected override gone_(d: number) { this.plug?.close(); this.A.weigh(this); for (let i = 0; i < 4; i++) this.A.kit.locks[i] = 0; super.gone_(d); }
  protected override extra(dt: number) {
    if (!this.plug && !this.out) this.wire_(); if (this.mode !== 'spenta') return false; this.walk(0, dt); const i = Math.floor(this.mt / .95); if (i > this.tune && this.tune < 3) { this.say(SONG[this.tune], .9); this.A.sfx('bell', .3, .9 - .2 * this.tune, this.x); this.tune++; } if (this.mt > 3.7) { this.plug?.back(); if (this.mt > 4.1) { this.go('idle'); this.wait = .8; this.speak('Dove eravamo rimasti?', 1.2); } } return true;
  }
  protected roam(dt: number, d: number) { const px = this.plug?.x ?? this.x, far = Math.abs(this.x - px) > LEN - 90 && Math.sign(this.x - px) === Math.sign(d); if (far) this.walk(0, dt); else this.stalk(dt, d, 76, 380, 240); }

  protected pose(dt: number) {
    // cammina come un armadio spostato in due: un angolo per volta
    const f = this.feel, t = this.t, a = this.a, off = this.mode === 'spenta', v = Math.abs(this.vx) / this.K; this.ph += v * dt / 150; this.power = damp(this.power, off || f === 'sleep' ? 0 : 1, off ? 2.4 : 6, dt); this.voice -= dt; const go = clamp(v / 90), r = (Math.sin(this.ph * 3.14159) * 5.5 * go + this.q('le', off ? 7 : this.mode === 'wind' ? -3 * this.dir : f === 'strike' ? 4 * this.dir : 0, 6) + (f === 'dizzy' ? 6 * Math.sin(t * 5) : f === 'dance' ? 8 * Math.sin(t * 9) : 0) + this.s('hit', 0, 210, 9)) * DEG, talk = this.voice > 0 ? 1 : 0;
    if (Math.sign(r || 1) !== this.side) { this.side = Math.sign(r || 1); if (go > .5) { this.A.sfx('tock', .16, .5, this.x); } } const c = Math.cos(r), s = Math.sin(r), px = this.side * W / 2, br = 1 + .006 * Math.sin(t * 2), up = this.y < this.A.G - 4 ? 0 : 0, mv = (p: V3) => { const x = p.x - px, y = p.y * br; p.x = px + x * c + y * s; p.y = y * c - x * s; }; this.box.set(a, mv, 0, up);
    const lk = this.gaze, L = 62 * (1 + .03 * talk * Math.sin(t * 30)), ey = -112, ex = 0; this.box.patch(this.lens, ex - L, ey - L, ex + L, ey + L, a, 0, up, 2, mv); const gx = this.q('gx', lk[0] * 24, 10), gy = this.q('gy', lk[1] * 20, 10), pr = 30 * (f === 'wind' ? 1.35 + .1 * Math.sin(t * 40) : 1) * lerp(.4, 1, this.power); this.box.patch(this.pupil, ex + gx - pr, ey + gy - pr, ex + gx + pr, ey + gy + pr, a, 0, up, 4, mv); const lum = lerp(.22, 1, this.power) * (off && this.mt < 1.4 ? .6 + .4 * Math.sin(t * 31) : 1), G = Math.round(255 * lum), B = Math.round(255 * lum); this.lens.mesh.tint = (Math.round(255 * lerp(.35, 1, lum)) << 16) | (G << 8) | B; this.pupil.mesh.alpha = lum * lum;
    const bl = Math.sin(t * 1.3 + this.n) > .985 ? 1 : 0, sh = this.q('sh', f === 'ouch' ? .9 : f === 'sleep' ? 1 : off ? .62 : f === 'dizzy' ? .5 : f === 'wind' ? .2 : f === 'bye' ? .45 : bl, 22); [[-L - 6, lerp(-L - 4, 1, sh)], [lerp(L + 4, -1, sh), L + 6]].forEach(([y0, y1], i) => { const k = this.lids[i]; this.box.patch(k, -L - 5, ey + y0, L + 5, ey + y1, a, 0, up, 6, mv); if (sh < .03) k.mesh.visible = false; });
    // l'anello di luce sul coperchio: gira quando ascolta, pulsa quando parla
    const h = this.halo; h.clear(); if (this.power > .06) { const n = 28, pts: P[] = [], o: V3 = { x: 0, y: 0, z: 0 }; for (let i = 0; i <= n; i++) { const q = i / n * 6.2832; o.x = Math.cos(q) * 70; o.y = H + 3; o.z = Math.sin(q) * 40; mv(o); const [X, Y] = see(o.x, o.y, o.z, a); pts.push([X, Y + up]); } const col = f === 'wind' || f === 'strike' ? 0xff5a3a : 0x9fd0d8, w = 5 + 4 * talk * Math.abs(Math.sin(t * 17)); h.moveTo(...pts[0]); for (const q of pts.slice(1)) h.lineTo(...q); h.stroke({ color: col, width: w + 7, alpha: .25 * this.power }); h.moveTo(...pts[0]); for (const q of pts.slice(1)) h.lineTo(...q); h.stroke({ color: col, width: w, alpha: .95 * this.power }); const k = Math.floor((t * 1.1 % 1) * n), q = pts[k]; h.circle(q[0], q[1], 7).fill({ color: 0xfff3dc, alpha: this.power }); }
  }
  protected override get mouthY() { return this.y - 262 * this.scale; }
}

/** la spina: un colpo e si stacca */
class Plug extends Foe {
  off = false; /** dove si attacca il cavo */ cx_ = 13; cy_ = -63; private s: Sprite; private x0: number; private end = 0; private r = 0; private ret = -1; private rx = 0; private ry = 0;
  constructor(A: Arena, private boss: Assistant, x: number) { super(A, x, 1e6); this.x0 = x; this.small = this.prop = true; this.w = 46; this.h = 62; this.s = part('as-plug', 0, 0, .7); this.body.addChild(this.s); this.y = A.G; }
  protected fall() { this.hp = this.max; }
  override struck(_n: number, dir: number) { if (this.end || this.off) return; this.flash = 1; this.off = true; this.ret = -1; this.vx = dir * 330; this.vy = -380; this.grounded = false; this.A.sfx('snap', .9, 1.2, this.x); this.A.fx.sparks(this.x, this.y - 20, 14, 0xffd27a, 1.2); this.boss.unplug(); }
  /** torna da sola nella presa */ back() { if (this.off && this.ret < 0) { this.ret = 0; this.rx = this.x; this.ry = this.y; } }
  close() { if (!this.end) { this.end = .001; this.ko = 99; } }
  step(dt: number) { const A = this.A; if (this.end) { this.end += dt; if (this.end > .5) A.remove(this); return; } this.clocks(dt); if (!this.off) { this.x = this.x0; this.y = A.G; return; } if (this.ret >= 0) { this.ret = Math.min(1, this.ret + dt / .36); const q = smooth(this.ret); this.x = lerp(this.rx, this.x0, q); this.y = lerp(this.ry, A.G, q) - 70 * Math.sin(q * 3.14); if (this.ret >= 1) { this.off = false; this.vx = this.vy = 0; A.sfx('snap', .7, .9, this.x); A.fx.sparks(this.x, A.G - 18, 8, 0xffd27a, .8); } return; } this.vy += 2000 * dt; this.x += this.vx * dt; this.y += this.vy * dt; if (this.y > A.G) { this.y = A.G; this.vy *= -.35; } this.vx *= Math.exp(-2.4 * dt); }
  draw(dt: number) { const v = this.view; v.visible = !this.gone; v.position.set(this.x, this.y); this.r = damp(this.r, this.off ? .12 + this.vx * .002 : 2.18, 14, dt); this.cx_ = damp(this.cx_, this.off ? 0 : 13, 14, dt); this.cy_ = damp(this.cy_, this.off ? -14 : -63, 14, dt); this.s.position.set(this.cx_, this.cy_); this.s.rotation = this.r; this.s.tint = this.lit ? 0xffd9a0 : 0xffffff; this.s.alpha = this.end ? 1 - clamp(this.end / .4) : 1; this.shadow.visible = false; this.marks.clear(); if (!this.off && !this.end) { const p = .5 + .5 * Math.sin(this.t * 4); this.marks.circle(0, -34, 46 + 5 * p).stroke({ color: 0xf0c469, width: 3, alpha: .25 + .3 * p }); } }
  override bar() {}
}

/** il timer: tre secondi, poi suona. Se lo si colpisce, vola via e suona addosso a qualcun altro */
class Egg extends Foe {
  private s: Sprite; private c = new Container(); private n_ = txt('3', { size: 40, bold: true, color: 0xf3eadc, anchor: [.5, 1], shadow: 1 }); private hand = new Graphics(); private life = 0; private mine = false; private r = 0; private end = 0;
  constructor(A: Arena, private boss: Assistant, x: number, y: number, vx: number) { super(A, x, 1e6); this.y = y; this.vx = vx; this.vy = -260; this.grounded = false; this.small = this.prop = true; this.w = 38; this.h = 70; this.s = part('as-egg', 0, -30, .6); this.c.addChild(this.s, this.hand); this.body.addChild(this.c); this.view.addChild(this.n_); }
  protected fall() { this.hp = this.max; }
  override struck(n: number, dir: number) { if (this.end) return; this.flash = 1; this.mine = true; this.vx = dir * (420 + Math.min(20, n) * 12); this.vy = -330; this.grounded = false; this.A.sfx('ball', .7, 1.3, this.x); }
  private ring() { const A = this.A; this.end = .001; this.ko = 99; A.sfx('bell', .9, 1.4, this.x); A.sfx('boom', .6, 1.2, this.x); A.shake(.3); A.fx.ring(this.x, this.y - 30, 160, 0xf6d9a0, .4, .8); A.word('DRIIIN', this.x, this.y - 120, { size: 54, color: 0xf0c469, ui: true, T: .8 }); if (Math.hypot(A.me.x - this.x, (A.me.y - 90 - this.y) * .8) < 158) A.hurt(13, this.x, undefined, { kx: 420, ky: 240 }); if (this.mine) for (const f of A.live) if (f !== this && Math.abs(f.x - this.x) < 170 && f.y > this.y - 200) A.hit(f, { dmg: f === this.boss ? 24 : 14, kind: 'spark', dir: Math.sign(f.x - this.x) || 1, stun: f === this.boss ? .8 : .5 }); }
  step(dt: number) { const A = this.A, [l, r] = A.bounds; if (this.end) { this.end += dt; if (this.end > .3) A.remove(this); return; } this.clocks(dt); const was = Math.ceil(3 - this.life); this.life += dt; const now = Math.ceil(3 - this.life); if (now !== was && now > 0) A.sfx('tick', .7, 1 + (3 - now) * .2, this.x); this.vy += 1700 * dt; this.x = clamp(this.x + this.vx * dt, l + 40, r - 40); this.y += this.vy * dt; if (this.y > A.G) { this.y = A.G; this.vy = this.vy > 160 ? -this.vy * .42 : 0; this.grounded = this.vy === 0; this.vx *= .72; } if (this.grounded) this.vx *= Math.exp(-4 * dt); this.r += this.vx * dt / 34; if (this.life >= 3) this.ring(); }
  draw() { const v = this.view, q = clamp(this.life / 3), k = 1 + .09 * q * Math.sin(this.life * lerp(14, 46, q)); v.visible = !this.gone; v.position.set(this.x, this.y); this.c.pivot.set(0, -30); this.c.position.set(0, -30); this.c.rotation = this.r + .08 * q * Math.sin(this.life * 50); this.c.scale.set(this.end ? 1 + this.end * 5 : k); this.c.alpha = this.end ? 1 - clamp(this.end / .22) : 1; this.s.tint = this.lit ? 0xffd9a0 : 0xffffff; const a = -Math.PI / 2 + 6.283 * q; this.hand.clear().moveTo(0, -25).lineTo(Math.cos(a) * 17, -25 + Math.sin(a) * 17).stroke({ color: 0x8e2f2a, width: 5, cap: 'round' }); this.n_.text = this.end ? '' : String(Math.max(1, Math.ceil(3 - this.life))); this.n_.position.set(0, -78); this.cast(.8); this.marks.clear(); }
  override bar() {}
}
