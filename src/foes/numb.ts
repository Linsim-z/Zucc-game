import { Container, Graphics } from 'pixi.js';
import type { Arena } from '../combat/arena';
import { DEG, clamp, damp, ease, lerp, noise1, smooth, track } from '../engine/math';
import { shapes } from '../fx/fx';
import { Folk, FOLK_K, REST, Look, Mood } from './folk';
import { part } from './art';
import { Mob } from './mob';

/**
 * L'ASSUEFATTO: dorme in piedi con il suo lavoro in braccio. Se gli passi vicino ti segue piano, alza la pila e te la
 * appoggia addosso. Colpito mentre la alza perde la tastiera, e per un attimo gli torna in mente casa.
 */
export const LOOKS: Look[] = [
  { id: 'tuft', load: 'files', memo: 'memo', badge: true }, { id: 'bald', load: 'tube', memo: 'memo3' }, { id: 'bob', load: 'carton', memo: 'memo2' },
];
const HOME = ['Ma che ore sono?', 'Io… andrei.', 'Ho lasciato il gas acceso.', 'È già dicembre?', 'Mi aspettano a cena.', 'Chi ha vinto il mondiale?', 'Il gatto. Ho un gatto.', 'Ci sentiamo lunedì.'], MUTTER = ['…inoltro…', '…in copia…', '…come da mail…', '…resto a disposizione…'];
let said = 0;
/** posa con il peso tenuto sulla pancia, e con il peso sopra la testa */
const CARRY = { ...REST, lean: 8, curl: 26, head: 15, hdx: 6, hdy: 6, lx: 52, ly: 176, lr: 3, nx: -80, fx: 100 }, UP = { lean: -9, curl: -8, head: -6, lx: 6, ly: -224, lr: -7, hy: 8 }, SLAM = { lean: 40, curl: 34, head: 26, lx: 186, ly: 196, lr: 17, hy: 26, hx: 18 };

export class Numb extends Mob {
  private f: Folk; private rock = new Container(); private ph = Math.random(); private look: Look; private drop0 = 0; private bagged = false; private depth = 0; private muttT = 3 + Math.random() * 5; private low = 0;
  constructor(A: Arena, home: number, o: { look?: number; doze?: boolean; dir?: number; hp?: number } = {}) {
    super(A, home, o.hp ?? 46); this.look = LOOKS[(o.look ?? this.n) % 3]; this.h = 190; this.w = 44; this.dir = this.yaw = o.dir ?? -1; this.rest = 1.5; if (o.doze !== false) this.mode = 'doze'; this.f = new Folk(this.look); this.f.yaw = this.yaw; this.f.set(CARRY); this.f.snap(); this.rock.addChild(this.f.c, this.gear); this.body.addChild(this.rock);
  }
  override wake() { if (this.mode !== 'doze') return; this.go('wake'); this.wait = Math.max(this.wait, .4); this.A.sfx('inhale', .35, .7, this.x); }
  protected override fumble() { this.spill(1); this.put('open', 1); this.say('!', .6, { size: 34 }); }

  protected think(dt: number) {
    const p = this.prey, d = p.x - this.x, a = Math.abs(d), A = this.A; this.muttT -= dt;
    switch (this.mode) {
      case 'doze': this.walk(0, dt); if (a < 540 && Math.abs(p.y - this.y) < 420) this.wake(); break;
      case 'wake': this.walk(0, dt); if (this.mt > .75) { this.go('idle'); this.face(p.x); } break;
      case 'idle': {
        this.face(p.x); const near = a < 118; if (near && this.wait <= 0 && Math.abs(p.y - this.y) < 170 && A.may(this)) { this.go('wind'); A.sfx('groan', .6, 1, this.x); break; }
        this.walk(near ? (a < 70 ? -this.dir * 26 : 0) : this.dir * 74, dt, 6); if (this.muttT < 0) { this.muttT = 7 + Math.random() * 7; if (a < 900) this.say(MUTTER[said++ % MUTTER.length], 1.6); } break;
      }
      case 'wind': { const T = .68 / this.pace; this.walk(this.dir * 14, dt); if (this.mt < T * .55) this.face(p.x); if (this.mt > T) { this.go('strike'); this.vx = this.dir * 230; A.sfx('whoosh', .5, .7, this.x); } break; }
      case 'strike': this.walk(0, dt, 5); if (this.mt > .1 && !this.hitOnce) { this.hitOnce = true; this.slam(); } if (this.mt > .16) { this.go('rest'); this.hitOnce = false; } break;
      case 'rest': this.walk(0, dt); if (this.mt > .95 / this.pace) { this.go('idle'); this.wait = this.rest; } break;
    }
  }
  private hitOnce = false;
  /** la pila arriva giù: fogli, polvere, e addosso a chi c'è */
  private slam() {
    const A = this.A, d = this.dir, x = this.x + d * 82; A.bite(this.x + d * 8, this.x + d * 150, this.y - 170, this.y + 4, 12, this.x, { kx: 330, ky: 160 }); A.sfx('thud', .9, .8, x); A.sfx('flip', .6, .9, x); A.shake(.22); A.fx.dust(x, this.y, d, 7, 1.1); this.papers(x, this.y - 30, 7, 1);
    const S = shapes(); A.fx.emit({ tex: S.ring, x, y: this.y - 8, s0: .12, s1: .9, sy: .26, life: .3, tint: 0xe9dfd0, a0: .7, a1: 0, hold: 0 });
  }
  /** fogli che si alzano e scendono a foglia morta */
  private papers(x: number, y: number, n: number, k: number) { for (let i = 0; i < n; i++) { const A = this.A, c = part('paper' + i % 3, 0, 0, .3 + A.rnd(0, .08)); let vx = A.rnd(-240, 240) * k, vy = A.rnd(-460, -190) * k, X = x + A.rnd(-34, 34), Y = y, r = A.rnd(-2, 2); const w = A.rnd(3, 6), ph = A.rnd(0, 6), T = A.rnd(1.1, 1.9); A.add(c, i % 2 ? 'front' : 'mid', (dt, t) => { vy = Math.min(150, vy + 900 * dt); vx *= Math.exp(-1.9 * dt); X += (vx + Math.sin(t * w + ph) * 70 * clamp(t * 1.6)) * dt; Y = Math.min(A.G - 3, Y + vy * dt); const on = Y >= A.G - 4; if (!on) r += Math.cos(t * w + ph) * 2.6 * dt; c.position.set(X, Y); c.rotation = r; c.scale.y = c.scale.x * (on ? .22 : .35 + .65 * Math.abs(Math.cos(t * w * .8 + ph))); c.alpha = clamp((T - t) / .3); return t < T; }); } }
  /** gli scappa la pila di mano */
  private spill(k: number) { const s = this.f.load; if (!s || !this.f.hold) return; const A = this.A, X = this.x + (this.f.neck.x + this.f.pose.lx) * FOLK_K * this.dir, Y = this.y + (this.f.neck.y + this.f.pose.ly) * FOLK_K, kb = part('keyboard', 0, 0, .3); let vx = this.lean * 120 + A.rnd(-60, 60), vy = -520 * k, x = X, y = Y - 20, a = 0; const va = A.rnd(-9, 9); A.sfx('clink', .5, .8, X); this.papers(X, Y - 20, 5, .9); A.add(kb, 'front', (dt, t) => { vy += 1900 * dt; x += vx * dt; y += vy * dt; if (y > A.G - 4 && vy > 0) { y = A.G - 4; vy *= -.32; vx *= .5; if (Math.abs(vy) > 60) A.sfx('tock', .3, 1.4, x); } a += va * dt * (y < A.G - 6 ? 1 : 0); kb.position.set(x, y); kb.rotation = a; kb.alpha = clamp((1.7 - t) / .3); return t < 1.7; }); }

  protected override gone_(dir: number) { this.spill(1.2); this.f.hold = false; this.drop0 = dir; this.vx = dir * 210; this.A.sfx('chime', .45, .9, this.x); }
  /** gli torna in mente casa: si raddrizza, il promemoria si stacca, prende la borsa e se ne va in fondo alla sala */
  protected leave(dt: number) {
    const t = this.mt, A = this.A; this.fly(dt); this.tilt.step(this.grounded ? 0 : this.lean * 14, dt); this.spin = this.grounded ? damp(this.spin, Math.round(this.spin / 360) * 360, 14, dt) : this.spin; if (t < 1.35) this.vx *= Math.exp(-5 * dt);
    if (t > .75 && !this.bagged) { this.bagged = true; this.fallMemo(); this.say(HOME[said++ % HOME.length], 2.2); A.sfx('ding', .3, 1.2, this.x); for (let i = 0; i < 10; i++) A.fx.emit({ tex: shapes().dot, x: this.x + A.rnd(-40, 40), y: this.y - A.rnd(20, 190), vx: 0, vy: -A.rnd(30, 90), life: A.rnd(.6, 1.2), s0: .05, s1: .02, tint: 0xffd9a0, add: true, a0: .9, a1: 0 }); }
    if (t > 1.35) { if (!this.depth) { const [l, r] = A.bounds; this.dir = this.x - l < r - this.x ? -1 : 1; if (Math.abs(A.me.x - this.x) < 260) this.dir = Math.sign(this.x - A.me.x) || 1; this.depth = .001; } this.depth = Math.min(1, this.depth + dt / 1.9); this.vx = 0; this.x += this.dir * 150 * dt * smooth(this.depth * 6) * (1 - .3 * this.depth); } this.yaw = damp(this.yaw, this.dir, 9, dt);
    if (this.depth >= 1) A.remove(this);
  }
  private fallMemo() { const m = this.f.memo; if (!m || !m.visible) return; m.visible = false; const A = this.A, c = part(this.look.memo!, 0, 0, FOLK_K); const x0 = this.x + this.dir * 8, y0 = this.y - 178; A.add(c, 'front', (_, t) => { const y = Math.min(A.G - 3, y0 + 110 * t * t + 30 * t); c.position.set(x0 + Math.sin(t * 5) * 22 * clamp(t * 2), y); c.rotation = Math.sin(t * 5 + 1) * .6; c.alpha = clamp((2.6 - t) / .5); return t < 2.6; }); }

  draw(dt: number, frozen: boolean) {
    const v = this.view, A = this.A, f = this.f; v.visible = !this.gone; if (this.gone) return; const dp = smooth(this.depth); v.position.set(this.x, this.y - 26 * dp); this.zAt(dp);
    const sq = clamp(this.squash.step(0, dt), -.35, .35), flat = this.has('flat') ? 1 : 0; this.low = damp(this.low, flat, flat ? 60 : 9, dt); const L = this.low, k = this.scale * (1 - .2 * dp); this.body.scale.set((1 - sq * .6) * lerp(1, 1.5, L) * k, (1 + sq) * lerp(1, .22, L) * k); if (frozen && this.flash > .2) this.body.position.set((Math.random() - .5) * 9, (Math.random() - .5) * 4); else this.body.position.set(0, 0);
    // inclinazione e giri
    const tl = clamp(this.tilt.x, -88, 88), loc = tl * (this.yaw < 0 ? -1 : 1), hang = this.has('hang'); if (hang) { this.rock.pivot.set(0, -200); this.rock.position.set(0, -200); this.rock.rotation = tl * DEG; } else { const s = this.spin * DEG; this.rock.pivot.set(0, -92); this.rock.position.set(0, -92 + (this.grounded ? 0 : 6)); this.rock.rotation = s + tl * DEG * .42; this.rock.y += (1 - Math.cos(tl * DEG * .42)) * -40; this.rock.x = Math.sin(tl * DEG * .42) * 92; }
    // posa
    const t = this.t, moving = clamp(Math.abs(this.vx) / 60), P = { ...CARRY }; let mood: Mood = 'numb', rate = 12, amp = 40; const br = Math.sin(t * 1.5 + this.n);
    P.head += br * 2 + noise1(t * .5, this.n) * 7; P.lr += Math.sin(t * 1.5) * 1.2; P.hx = noise1(t * .6, this.n + 4) * 5;
    if (this.mode === 'doze') { mood = 'doze'; P.head = 27 + br * 3; P.curl = 34; P.lean = 6 + br; P.hdy = 12; }
    else if (this.mode === 'wake') { const q = this.mt / .75; mood = q < .3 ? 'doze' : q < .6 ? 'numb' : 'flat'; P.head = track([[0, 27], [.35, -8, ease.outBack], [.7, 4], [1, 12]], q); P.curl = lerp(34, 10, smooth(q * 2)); P.hy = -6 * Math.sin(clamp(q * 2) * Math.PI); }
    else if (this.mode === 'wind') { const q = clamp(this.mt * this.pace / .68), e = ease.outBack(clamp(q / .7), 1.2); for (const c of Object.keys(UP) as (keyof typeof UP)[]) P[c] = lerp(CARRY[c], UP[c], e); P.lx += Math.sin(q * 40) * 3 * q; P.hy += 10 * smooth(q * 3) * (1 - smooth((q - .3) * 3)); mood = 'yell'; rate = 40; }
    else if (this.mode === 'strike') { const q = clamp(this.mt / .1), e = ease.in3(q); for (const c of Object.keys(SLAM) as (keyof typeof SLAM)[]) P[c] = lerp((UP as Record<string, number>)[c] ?? CARRY[c], SLAM[c], e); P.ax = 60; P.bx = -40; mood = 'yell'; rate = 90; }
    else if (this.mode === 'rest') { const q = smooth((this.mt * this.pace - .42) / .5); for (const c of Object.keys(SLAM) as (keyof typeof SLAM)[]) P[c] = lerp(SLAM[c], CARRY[c], q); P.head += br * 4; P.ax = 60 * (1 - q); P.bx = -40 * (1 - q); mood = 'numb'; rate = 20; }
    if (this.hurtT > 0 || this.has('stun') || this.has('open') || hang) mood = 'ouch'; if (this.hurtT > 0 && !hang) { P.lean -= 16 * loc / 30; P.head -= 14; }
    if (this.has('sleep')) { mood = 'doze'; P.head = 30; P.curl = 40; } if (this.has('mute')) mood = 'flat'; if (this.has('dance')) { const b = Math.sin(A.beatT * Math.PI); mood = 'awake'; P.ly = 60 + 70 * b; P.lr = 12 * b; P.hy = Math.abs(b) * 16; P.head = -10 * b; }
    if (this.has('stun') && this.grounded) { P.head = Math.sin(t * 7) * 16; P.curl = 6; } P.lean += loc * .55; P.head += clamp(this.neck.step(0, dt), -40, 40) * (this.yaw < 0 ? -1 : 1) * .5 - loc * .2;
    if (!this.grounded && !hang) { P.ax = -26; P.ay = -14; P.bx = 30; P.by = -40; P.ar = 24; P.br = 34; P.head -= 8; } if (hang) { P.nx = -60; P.ny = 200; P.fx = 60; P.fy = 200; P.ax = P.bx = 0; P.ay = -10 + br * 6; P.by = -18 - br * 6; P.ar = P.br = 40; }
    if (this.mode === 'out') { const q = this.mt; mood = q < .75 ? 'ouch' : 'awake'; const w = q > 1.35; P.lean = q < .75 ? -10 * loc / 30 : lerp(-6, 4, smooth((q - .75) * 3)); P.curl = q < .75 ? 24 : 2; P.head = q < .75 ? 14 : lerp(-12, 0, smooth((q - .9) * 2)); P.nx = -84; P.ny = 212; P.fx = 88; P.fy = 210; if (q > .75 && q < 1.5) { P.fx = 44 + 6 * Math.sin(q * 26); P.fy = 34; P.fr = -30; } if (w) { P.nx = -76 + 40 * Math.sin(this.ph * 6.283); P.fx = 86 - 40 * Math.sin(this.ph * 6.283); P.fy = 200; } if (w) f.give('bag'); rate = 14; }
    f.hold = this.mode !== 'out' && !hang; f.mood = mood; f.yaw = this.yaw; const walkv = this.mode === 'out' ? (this.depth ? 150 : 0) : Math.abs(this.vx); if (walkv > 8 && this.grounded && !this.busy) { amp = this.mode === 'out' ? 74 : 34; this.ph += walkv * (Math.sign(this.vx || this.dir) === this.dir || this.mode === 'out' ? 1 : -1) * dt / f.stride(amp); f.set(P); f.walk(this.ph, amp, this.mode === 'out' ? 30 : 15, this.mode === 'out' ? 0 : .8); f.pose.hy += (this.mode === 'out' ? 7 : 5) * Math.abs(Math.sin(this.ph * 6.283)); f.pose.lean += (this.mode === 'out' ? 1.5 : 3.4) * Math.sin(this.ph * 6.283) * moving; } else f.set(P);
    f.cut = damp(f.cut, this.has('split') ? 1 : 0, this.has('split') ? 14 : 10, dt); f.update(dt, rate); const tint = this.lit ? 0xffd9a0 : this.has('burn') ? 0xffb27a : this.hot > 0 ? 0xffd0c4 : 0xffffff; f.c.tint = tint; v.alpha = 1 - smooth((this.depth - .62) / .38); if (this.depth) f.c.tint = mixDark(this.depth);
    this.cast(.9 * k); if (this.depth) this.shadow.alpha *= 1 - this.depth; const g = this.marks, y = -224 * this.scale; g.clear(); if (this.mode === 'wind') this.warn(g, y - 46, clamp(this.mt * this.pace / .68), this.dir * 4); else { this.signs(g, y); if (this.mode === 'doze') this.zeds(g, y); } if (this.hot > 0) this.rushMarks(g, y);
  }
  /** chi se ne va cammina verso il fondo: passa dietro agli altri */ private back = false; private zAt(d: number) { if (d > .05 && !this.back) { this.back = true; this.view.parent?.setChildIndex(this.view, 0); } }
  private zeds(g: Graphics, y: number) { const T = this.t; for (let i = 0; i < 2; i++) { const q = (T * .32 + i * .5) % 1, k = 5 + 8 * q, x = this.dir * (24 + q * 26), yy = y - q * 40 + 14; g.moveTo(x - k, yy - k).lineTo(x + k, yy - k).lineTo(x - k, yy + k).lineTo(x + k, yy + k).stroke({ color: 0xdfd2c7, width: 3.2, alpha: .8 * (1 - q) }); } }
  protected rushMarks(g: Graphics, y: number) { const T = this.t; for (let i = 0; i < 3; i++) { const q = (T * 2.1 + i * .33) % 1, x = -30 + i * 30, yy = y + 40 - q * 34; g.poly([x - 5, yy, x, yy - 15, x + 5, yy, x, yy - 4]).fill({ color: 0xe0683c, alpha: .9 * (1 - q) }); } }
}
const mixDark = (q: number) => { const a = [255, 255, 255], b = [104, 122, 128]; return a.reduce((s, v, i) => s | Math.round(lerp(v, b[i], smooth(q))) << (16 - i * 8), 0); };
