import { Container, Sprite } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { Foe } from '../combat/foe';
import { foes, part } from './art';
import { Beast, clamp, damp, ease, lerp, noise1, smooth } from './beast';
import { Box, INK, Legs, Mouth, Neck, P, ink, pair, see } from './parts';

/**
 * LE SCHEDE (alfa): una finestra con tre colli. Attacca una testa per volta, quella attiva: la viola fa partire un video da
 * sola, l'arancione sputa finestrelle (toccale e si chiudono; se le lasci stare si moltiplicano), la terza carica e morde.
 * Ogni terzo di vita se ne chiude una. Poi, una volta sola, si ricorda di «riapri scheda chiusa».
 */
const LEG = 62, W = 412, H = 296, D = 88, HOLE = [-130, 0, 130], TINT = [0x8d7fa0, 0xc98f58, 0x6f9aa6]; let pops = 0;
interface Head { c: Container; box: Sprite; eyes: ReturnType<typeof pair>; mouth: Mouth; neck: Neck; x: number; y: number; vx: number; vy: number; r: number; shut: number; dead: boolean; open: number }
export class Tabs extends Beast {
  protected override K = .4; private box = new Box(W, H, D, { back: 'tb-back', left: 'tb-side', right: 'tb-side', top: 'tb-top', front: 'tb-front' }); private L: Head[] = []; private legs = new Legs({ hip: 148, h: LEG, L: 84, four: 52, foot: 1.2, step: 30, lift: 20 }); private act = 0; private next = 0; private sent = 0; private bit = false; private to: P = [0, 0]; private from: P = [0, 0]; private reopened = false; private closeT = 0; private necks = new Container(); private tops = new Container();
  constructor(A: Arena, home: number) {
    super(A, home, 168, { w: 88, h: 226, alfa: true }); this.byes = ['Chiudi le altre schede.', 'Sessione terminata.']; this.pivot = 90;
    for (let i = 0; i < 3; i++) { const c = new Container(), box = part('tb-h' + i), eyes = pair(21, 24, ['violet', 'amber', 'blue'][i], TINT[i]), mouth = new Mouth(86, { up: 5, low: 4, fang: 19, lip: 6, tongue: i === 1 }), neck = new Neck('tb-n' + i, 330); c.addChild(box, eyes[0].c, eyes[1].c, mouth.c); this.necks.addChild(neck.s.mesh); this.tops.addChild(c); this.L.push({ c, box, eyes, mouth, neck, x: HOLE[i], y: -LEG - H - 100, vx: 0, vy: 0, r: 0, shut: 0, dead: false, open: 0 }); }
    this.c.addChild(this.legs.c, this.box.c, this.necks, this.tops);
    this.moves = {
      video: { near: 0, far: 760, wind: .7, T: 1.35, rest: .7, after: 1.1, can: () => this.next === 0, on: () => this.wake0(0), go: () => { this.sent = 0; }, run: (_, _q, t) => { if (this.sent < 3 && t > this.sent * .38) { this.sent++; this.blare(); } } },
      popup: { near: 90, far: 900, wind: .65, T: 1, rest: .7, after: 1.3, can: () => this.next === 1, on: () => this.wake0(1), go: () => { this.sent = 0; }, run: (_, _q, t) => { if (this.sent < 3 && t > this.sent * .26) { this.sent++; this.spit(); } } },
      morso: { near: 0, far: 520, wind: .75, T: .52, rest: 1.35, after: 1, can: () => this.next === 2, on: () => { this.wake0(2); this.say('Caricamento…', .9); }, load: (_, q) => { if (q < .8) this.to = [clamp((this.prey.x - this.x) / this.K, -640, 640), -58]; }, go: () => { this.bit = false; const h = this.L[2]; this.from = [h.x, h.y]; A.sfx('growl', .6, .8, this.x); A.sfx('whoosh', .6, .7, this.x); }, run: (_, q) => { const h = this.L[2]; if (!this.bit && q > .4) { const [x, y] = this.world(h.x, h.y); if (A.bite(x - 46, x + 46, y - 50, y + 46, 13, x - this.dir * 40, { kx: 380, ky: 260 })) { this.bit = true; A.sfx('snap', .9, .6, x); } } if (q > .62 && this.sent < 9) { this.sent = 9; A.sfx('thud', .8, .8, this.x + this.dir * 120); const [x] = this.world(h.x, h.y); A.fx.dust(x, A.G, this.dir, 5, 1); A.shake(.2); } }, end: () => { this.sent = 0; } },
    };
  }
  private wake0(i: number) { this.act = i; this.A.sfx('tick', .6, .8 + i * .2, this.x); this.A.sfx('flip', .3, 1.3, this.x); }
  private pick() { const L = this.L.map((h, i) => ({ h, i })).filter(o => !o.h.dead && (o.i !== this.next || this.L.filter(q => !q.dead).length === 1)); if (L.length) this.next = L[Math.floor(this.A.rnd(0, .999) * L.length)].i; }
  override frail(b: Blow) { return super.frail(b) * (this.mode === 'rest' && this.atk === 'morso' ? 1.6 : .9); }
  override struck(n: number, dir: number, b: Blow) {
    super.struck(n, dir, b); if (this.ko > 0) return; const live = this.L.filter(h => !h.dead).length, want = this.hp > this.max * 2 / 3 ? 3 : this.hp > this.max / 3 ? 2 : 1; if (this.reopened ? live > want && this.hp < this.max * .3 : live > want) this.shutTab();
  }
  private shutTab() { const A = this.A, L = this.L, i = L[this.act].dead ? L.findIndex(h => !h.dead) : this.act, h = L[i]; if (i < 0) return; h.dead = true; this.closeT = 6.5; const [x, y] = this.world(h.x, h.y); A.sfx('pop', .8, .7, x); A.sfx('flip', .7, .7, x); A.word('×', x, y - 30, { size: 90, color: 0xc9584a, ui: true, T: .8 }); this.burst(x, y, 9, null, [TINT[i], 0xe6d9c6], 1.3); if (this.mode !== 'riapre') { this.go('idle'); this.wait = 1.1; } this.pick(); this.act = this.next; }
  protected override extra(dt: number) {
    const A = this.A; if (this.L.some(h => h.dead) && !this.reopened && this.mode === 'idle') { this.closeT -= dt; if (this.closeT < 0) { this.reopened = true; const i = this.L.findIndex(h => h.dead); this.L[i].dead = false; this.L[i].y = -LEG - H; this.act = this.next = i; this.say('Riapri scheda chiusa.', 1.6); A.sfx('rewind', .6, 1.2, this.x); this.squash.kick(3); this.go('riapre'); return true; } }
    if (this.mode === 'riapre') { this.walk(0, dt); if (this.mt > .8) { this.go('idle'); this.wait = .5; } return true; } if (this.mode === 'idle' && this.L[this.next].dead) this.pick(); return false;
  }
  protected override choose(d: number, a: number) { const k = super.choose(d, a); if (!k) this.pick(); return k; }
  protected roam(dt: number, d: number) { this.stalk(dt, d, 50, 330, 170); }
  protected override go(m: string) { if (m === 'idle' && this.mode === 'rest') this.pick(); super.go(m); }

  // ---------------------------------------------------------------- i tre mestieri
  /** onda di suono: si salta o ci si scatta attraverso */
  private blare() {
    const A = this.A, h = this.L[0], [x, y] = this.world(h.x + this.dir * 70, h.y + 20), d = this.dir; let X = x, hit = false; A.sfx('drum', .7, .7 + this.sent * .1, x); A.sfx('shout', .3, .6, x); h.open = 60; h.vx -= d * 900; const n = this.sent;
    A.paint(1.5, 'front', (g, q, t) => { X = x + d * 540 * t; const Y = lerp(y, A.G - 84, clamp(t * 3)), r = 30 + 92 * clamp(t * 1.6), a = 1 - smooth((q - .72) / .28); for (let i = 0; i < 3; i++) { const R = r * (1 - i * .24), P0: P[] = Array.from({ length: 13 }, (_, j) => { const u = (j / 12 - .5) * 2.1; return [X - d * i * 15 + d * (Math.cos(u) - 1) * R * .8, Y + Math.sin(u) * R + Math.sin(j * 1.7 + t * 40) * 2.5]; }); ink(g, P0, u => (15 - i * 3) * Math.sin(u * Math.PI) + 2, INK, a * .9, n); ink(g, P0, u => (8 - i * 2) * Math.sin(u * Math.PI) + .6, [0xe6cdf6, 0xb79ad0, 0x8d7fa0][i], a, n); } if (!hit && q < .85 && A.bite(X - 20, X + 20, Y - r * .72, Y + r * .72, 8, X - d * 30, { kx: 260 })) hit = true; });
  }
  private spit() { const A = this.A, h = this.L[1], [x, y] = this.world(h.x + this.dir * 60, h.y + 20); h.open = 62; h.vx -= this.dir * 700; A.sfx('pop', .6, .8 + this.sent * .12, x); const f = new Popup(A, x, y, this.sent - 1); const T = .7, tx = clamp(A.me.x + A.rnd(-170, 170), A.bounds[0] + 60, A.bounds[1] - 60); f.vx = (tx - x) / T; f.vy = -460; A.addFoe(f); }

  protected override leave(dt: number) { super.leave(dt); this.L.forEach((h, i) => { if (this.mt > .3 + i * .28) h.dead = true; }); }

  protected pose(dt: number) {
    const f = this.feel, a = this.a, t = this.t, v = this.vx / this.K, w = this.wq, s = this.sq, d = this.dir, walk = clamp(Math.abs(v) / 90), bite = this.atk === 'morso', bob = Math.abs(Math.sin(this.legs.ph * 6.283 * 2)) * 6 * walk + 3 * Math.sin(t * 1.8), cr = this.q('cr', this.mode === 'wind' ? 14 : 0, 12), Y = -(LEG + bob - cr), lean = this.q('lean', (this.mode === 'wind' ? -.05 : this.mode === 'strike' && bite ? .1 : 0) * d + clamp(v / 2600, -.05, .05), 12); this.box.set(a, p => { p.x += p.y * lean; }, 0, Y); this.legs.update(dt, v, a, { y: -cr + bob, up: this.y < this.A.G - 6 ? 14 : 0, wide: 1.08 });
    this.L.forEach((h, i) => {
      const [bx, by] = see(HOLE[i] + H * lean, H, 0, a), hx = bx, hy = Y + by, act = i === this.act && !h.dead, sleepy = !act && this.mode !== 'idle'; let tx: number, ty: number, k = 60, c = 11, tr = 0;
      if (h.dead) { tx = hx; ty = hy + 30; k = 70; c = 13; } else if (act && (this.mode === 'wind' || this.mode === 'strike')) {
        if (bite && this.mode === 'strike') { const q = ease.out3(clamp(s * 1.9)); tx = lerp(this.from[0], this.to[0], q); ty = lerp(this.from[1], this.to[1], q * q) - 60 * Math.sin(q * Math.PI); h.x = tx; h.y = ty; h.vx = h.vy = 0; k = 0; tr = d * .5; } else if (bite) { tx = hx - d * 130 * w; ty = hy - 190 - 40 * w; k = 120; tr = -d * .3; } else { tx = hx + d * (120 - 60 * (this.mode === 'wind' ? w : 0)); ty = hy - 130 + (this.mode === 'wind' ? -40 * w : 0); k = 130; tr = d * (this.mode === 'wind' ? -.25 : .12); }
      } else if (act && this.mode === 'rest' && bite) { tx = this.to[0]; ty = this.to[1] + 6 * Math.sin(t * 9); k = this.mt > 1 ? 40 : 200; c = 18; tr = d * .16; } else { const u = t * (1.1 + i * .13) + i * 2.1; tx = hx + (i - 1) * 74 * Math.cos(a) + d * (act ? 60 : 14) + 24 * Math.sin(u); ty = hy - (act ? 158 : 118 + i % 2 * 26) + 13 * Math.sin(u * 1.7) + (sleepy ? 16 : 0) + (f === 'ouch' ? 40 : 0) + (this.depth ? 30 : 0); tr = .08 * Math.sin(u) + (f === 'ouch' ? .4 * d : 0); }
      if (k) { h.vx += ((tx - h.x) * k - h.vx * c) * dt; h.vy += ((ty - h.y) * k - h.vy * c) * dt; h.x += h.vx * dt; h.y += h.vy * dt; } h.r = damp(h.r, tr + clamp(h.vx / 3600, -.3, .3), 12, dt); h.shut = damp(h.shut, h.dead ? 1 : 0, h.dead ? 6 : 9, dt); const z = 1 - .9 * smooth(h.shut), gone = h.shut > .97; h.neck.s.mesh.visible = h.c.visible = !gone; if (gone) return;
      const len = Math.hypot(h.x - hx, h.y - hy), up = clamp(len * .5, 40, 190); h.neck.set([hx, hy + 10], [hx + noise1(t * .7, i) * 14, hy - up], [h.x - d * clamp(len * .28, 14, 120) * (bite && act ? 1 : .5), h.y + 60 + (act ? 0 : 20)], [h.x, h.y + 46 * z]);
      h.c.position.set(h.x, h.y); h.c.rotation = h.r; h.c.scale.set(z); const sm = Math.sin(a) * 26; const on = act || this.mode === 'idle' && !h.dead; h.box.texture = foes().tex('tb-h' + (on ? i : 3)); h.neck.s.mesh.tint = on ? 0xffffff : 0x8f8890; h.open = damp(h.open, 0, 5, dt); const T = act && this.mode === 'rest' && bite, spin = act && bite && this.mode === 'wind';
      h.eyes.forEach((e, j) => { e.c.position.set(sm + (j ? 30 : -32), -8); e.update(dt, { look: act ? this.gaze : [.2 * d, .5], lid: act ? (f === 'wind' ? .32 : .16) : .62, slope: act && (f === 'wind' || f === 'strike') ? .8 : -.2, mode: f === 'sleep' || h.dead ? 'shut' : f === 'dizzy' || T || spin ? 'swirl' : f === 'ouch' ? 'wince' : 'open' }); }); h.mouth.c.position.set(sm, 30); h.mouth.set(dt, h.open + (act && this.mode === 'strike' && bite ? 50 * (1 - smooth((s - .5) / .2)) + 8 : act && f === 'wind' ? 16 * w : f === 'ouch' ? 22 : T ? 14 : 2), { smile: act && f !== 'ouch' && !T ? .4 : -.3 });
    });
    // chi attacca passa davanti agli altri
    if (this.tops.children.length && this.tops.children[this.tops.children.length - 1] !== this.L[this.act].c) { this.tops.addChild(this.L[this.act].c); this.necks.addChild(this.L[this.act].neck.s.mesh); }
  }
}

/** FINESTRELLA: saltella verso chi si comanda. Un colpo e si chiude; dopo un po', se nessuno l'ha chiusa, ne apre un'altra */
export class Popup extends Foe {
  private c = new Container(); private s: Sprite; private mode: 'giù' | 'su' = 'su'; private hopT = .4; private life = 0; private twin: boolean; private q = 0; private bye = 0;
  constructor(A: Arena, x: number, y: number, i: number, twin = true) { super(A, x, 3); pops++; this.y = y; this.grounded = false; this.small = true; this.w = 32; this.h = 52; this.twin = twin; this.s = part('tb-p' + i % 3, 0, -58, 1); this.c.addChild(this.s); this.c.scale.set(.44); this.body.addChild(this.c, this.gear); }
  private close(sound = true) { if (this.bye) return; this.bye = .001; this.ko = 99; this.held = false; this.st.clear(); pops = Math.max(0, pops - 1); if (sound) { this.A.sfx('blip', .6, 1.5, this.x); this.A.fx.ring(this.x, this.y - 26, 40, 0xf3eadc); } }
  protected fall() { this.hp = 0; this.close(); }
  step(dt: number) {
    if (this.bye) { this.t += dt; this.bye += dt; if (this.bye > .22) this.A.remove(this); return; } this.clocks(dt); const A = this.A; this.fly(dt); if (this.busy) return; this.life += dt; if (!this.grounded) { if (A.bite(this.x - 24, this.x + 24, this.y - 46, this.y, 4, this.x - Math.sign(this.vx) * 10, { kx: 120 })) this.close(); return; }
    this.vx *= Math.exp(-12 * dt); this.hopT -= dt; if (this.hopT < 0) { this.hopT = .75; const d = Math.sign(A.target(this).x - this.x) || 1; this.vx = d * 190; this.vy = -430; this.grounded = false; A.sfx('spring', .14, 1.9, this.x); }
    if (this.twin && this.life > 3.6) { this.twin = false; if (pops < 6) { const f = new Popup(A, this.x, this.y - 10, Math.floor(A.rnd(0, 2.99)), false); f.vy = -420; f.vx = A.rnd(-160, 160); A.addFoe(f); A.sfx('pop', .5, 1.4, this.x); } } if (this.life > 8) this.close(false);
  }
  draw(dt: number) { const v = this.view; v.visible = !this.gone; v.position.set(this.x, this.y); this.q = Math.min(1, this.q + dt / .22); const st = this.grounded ? -.1 * clamp(1 - this.hopT * 6) : clamp(-this.vy / 3000, -.12, .16), k = ease.outBack(this.q, 2) * (this.bye ? Math.max(.01, 1 - this.bye / .2) : 1); this.c.scale.set(.44 * k * (1 - st), .44 * (this.bye ? .15 : 1) * k * (1 + st)); this.body.rotation = (this.tilt.x + this.spin) * .0175 + clamp(this.vx / 1400, -.16, .16); this.c.tint = this.lit ? 0xffd9a0 : 0xffffff; this.cast(.55); this.marks.clear(); this.signs(this.marks, -70); }
}
