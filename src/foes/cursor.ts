import { Container, Sprite } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import type { Cast } from '../combat/kit';
import { part } from './art';
import { Beast, clamp, damp, ease, smooth } from './beast';
import { canHold, loose, seize } from './hold';
import { Eye, Mouth } from './parts';

/**
 * TRASCINA E RILASCIA: un puntatore. Traccia un riquadro attorno a chi vuole; se lo trova ancora dentro diventa una mano, lo
 * solleva, lo porta in giro e lo lascia cadere. Se il riquadro resta vuoto prende il primo collega che ci è finito, e se non
 * c'è nemmeno quello resta lì con la clessidra, ad aspettare.
 */
type Look = 'arrow' | 'open' | 'shut' | 'glass';
const HALF = 150, TALL = 292;
export class Cursor extends Beast {
  protected override K = .42; private core = new Container(); private skins: Record<Look, Sprite> = { arrow: part('cu-arrow'), open: part('cu-open', 0, 0), shut: part('cu-shut', 0, 0), glass: part('cu-glass', 0, 0, .9) }; private face0 = new Container(); private eye = new Eye(29, 'blue', 0xb9aca0); private mouth = new Mouth(52, { up: 3, low: 2, fang: 13, lip: 5 }); private look: Look = 'arrow'; private pop = 1; private turnG = 0;
  private box = { x: 0, y: 0, on: false, q: 0, a: 0 }; private grab: Cast | null = null; private mate: import('../combat/foe').Foe | null = null; private missed = false; private goT = 0; private gx = 0; private gy = 250; private pecks = 0; private from = 0;
  constructor(A: Arena, home: number) {
    super(A, home, 58, { w: 32, h: 104 }); this.air = 250; this.y = A.G - 250; this.grounded = false; this.gx = home; this.byes = ['Rilasciato.', 'Annulla selezione.']; this.airV = 720; this.pivot = 60; this.face0.addChild(this.eye.c, this.mouth.c); this.core.addChild(...Object.values(this.skins), this.face0); this.c.addChild(this.core); this.quiet = true;
    this.moves = {
      seleziona: { far: 560, wind: 1.05, T: 1.7, rest: .4, after: 1.4, odds: 2, on: () => this.dragOn(), load: (_, q) => this.dragging(q), go: () => this.dropOn(), run: () => !!this.grab && this.A.kit.cast === this.grab || !!this.mate, end: () => { this.grab = null; this.mate = null; this.box.on = false; if (this.missed) { this.go('attende'); this.say('Attendere, prego.', 1.8); this.A.sfx('clock', .5, 1, this.x); } } },
      clic: { far: 330, wind: .5, T: .62, rest: .4, after: 1.1, on: () => { this.pecks = 0; this.from = this.prey.x; A.sfx('tick', .5, 1.5, this.x); }, load: (_, q) => { const p = this.prey; if (q < .75) this.from = p.x; this.airX = this.from + 96; this.air = Math.max(40, this.A.G - p.y + 60); this.ahead(true); }, go: () => {}, run: (dt, q) => { const n = q > .62 ? 2 : q > .2 ? 1 : 0; if (n < 1 && q < .2 || this.pecks === 1 && q > .4 && q < .62) this.from = damp(this.from, this.prey.x, 5, dt); const away = q > .3 && q < .5 || q > .8 ? 1 : 0; this.airX = this.from + 14 + 60 * away; this.air = 4 + 34 * away; this.airV = 1500; if (n > this.pecks) { this.pecks = n; this.click(); } }, end: () => { this.airV = 720; this.ahead(false); } },
    };
  }
  override frail(b: Blow) { return super.frail(b) * (this.mode === 'attende' ? 1.6 : 1); }
  private set(l: Look) { this.ahead(l === 'shut' || l === 'open'); if (l === this.look) return; this.look = l; this.pop = 0; }
  protected override interrupt() { if (this.mode === 'strike' || this.mode === 'wind') { loose(this.A, this.grab); if (this.mate) this.mate.held = false; this.grab = this.mate = null; this.box.on = false; } super.interrupt(); this.set('arrow'); }
  protected override gone_(d: number) { loose(this.A, this.grab); if (this.mate) this.mate.held = false; this.grab = this.mate = null; this.box.on = false; super.gone_(d); }

  // ---------------------------------------------------------------- il riquadro
  private dragOn() {
    const A = this.A, p = this.prey, b = this.box, [l, r] = A.bounds; b.x = clamp(p.x + clamp(A.me.vx * .18, -60, 60), l + HALF, r - HALF); b.y = A.G - TALL + 10; b.on = true; b.q = 0; b.a = 0; this.missed = false; this.set('arrow'); A.sfx('tick', .5, 1, this.x);
    A.paint(3.2, 'front', (g, _q, t) => { b.a = damp(b.a, b.on ? 1 : 0, b.on ? 16 : 12, .016); if (b.a < .02) return; const x0 = b.x - HALF, y0 = b.y, W = HALF * 2 * b.q, H = TALL * b.q, c = this.missed ? 0xb3a9a4 : 0x8fb8f0; g.rect(x0, y0, W, H).fill({ color: 0x6f93d8, alpha: .16 * b.a }); const per = [[x0, y0, 1, 0, W], [x0 + W, y0, 0, 1, H], [x0 + W, y0 + H, -1, 0, W], [x0, y0 + H, 0, -1, H]]; for (const [x, y, dx, dy, len] of per) for (let s = (t * 60) % 26 - 26; s < len; s += 26) { const a = Math.max(0, s), e = Math.min(len, s + 15); if (e > a) g.moveTo(x + dx * a, y + dy * a).lineTo(x + dx * e, y + dy * e); } g.stroke({ color: 0x17151a, width: 7, alpha: .7 * b.a }); for (const [x, y, dx, dy, len] of per) for (let s = (t * 60) % 26 - 26; s < len; s += 26) { const a = Math.max(0, s), e = Math.min(len, s + 15); if (e > a) g.moveTo(x + dx * a, y + dy * a).lineTo(x + dx * e, y + dy * e); } g.stroke({ color: c, width: 3.4, alpha: b.a }); if (b.q > .98) for (const [x, y] of [[x0, y0], [x0 + W, y0], [x0, y0 + H], [x0 + W, y0 + H]]) g.rect(x - 7, y - 7, 14, 14).fill({ color: 0x17151a, alpha: b.a }).rect(x - 4.5, y - 4.5, 9, 9).fill({ color: 0xf3eadc, alpha: b.a }); });
  }
  private dragging(q: number) { const b = this.box, k = smooth(clamp((q - .22) / .6)); b.q = k; this.air = null; this.glide = true; const tx = b.x - HALF + HALF * 2 * k, ty = b.y + TALL * k + 104 * (1 - 0) - 2; this.air = 250; const s = q < .22 ? 14 : 30; this.vx = (tx - this.x) * s; this.vy = (Math.min(this.A.G, ty) - this.y) * s; }
  private get inside() { const m = this.A.me, b = this.box; return Math.abs(m.x - b.x) < HALF - 6 && m.y > b.y + 20; }
  private dropOn() {
    const A = this.A, b = this.box; this.vx = this.vy = 0; b.q = 1; if (this.inside && canHold(A)) {
      const x0 = A.me.x, y0 = A.me.y, dir = x0 > (A.bounds[0] + A.bounds[1]) / 2 ? -1 : 1; this.set('shut'); A.sfx('snap', .7, .8, this.x); b.on = false;
      this.grab = seize(A, { T: 1.6, taps: 5, to: t => { const q = clamp(t / 1.35), x = x0 + dir * 190 * smooth(q), y = y0 - 300 * ease.out3(clamp(q * 1.7)) + 14 * Math.sin(t * 9); this.x = damp(this.x, x, 26, 1 / 120); this.y = damp(this.y, y - 164, 26, 1 / 120); this.vx = this.vy = 0; return [this.x - 6, this.y + 164]; }, out: () => { this.missed = true; A.me.vy = -420; A.me.grounded = false; A.word('Annulla!', A.me.x, A.me.y - 260, { size: 42 }); }, end: () => this.release() });
      if (this.grab) return;
    }
    const o = A.live.find(o => o !== this && !o.prop && !o.held && o.mass < 1.6 && Math.abs(o.x - b.x) < HALF && o.y > b.y); b.on = false; if (o) { this.mate = o; o.held = true; this.set('shut'); A.sfx('snap', .7, .8, this.x); const x0 = o.x, y0 = o.y; A.add(new Container(), 'back', (_, t) => { if (this.mate !== o) return false; const q = clamp(t / 1), y = y0 - 260 * ease.out3(clamp(q * 1.6)); o.x = x0; o.y = y; o.grounded = false; this.x = damp(this.x, x0, 20, 1 / 60); this.y = damp(this.y, y - o.h * .7, 20, 1 / 60); if (q >= 1) { o.held = false; this.mate = null; this.set('open'); A.hit(o, { dmg: 12, raw: true, kind: 'thud', dir: this.dir, kx: 40, ky: 900 }); this.missed = true; return false; } return true; }); return; }
    this.missed = true; A.sfx('no', .5, .9, this.x);
  }
  private release() { const A = this.A, m = A.me; this.set('open'); A.sfx('zip', .6, .8, this.x); m.vy = 1200; m.vx = 0; m.grounded = false; A.later(.02, () => { let done = false; A.add(new Container(), 'back', (_, t) => { if (done) return false; if (m.grounded || t > .8) { done = true; if (t < .8) { A.hurt(12, m.x - 10, undefined, { kx: 30, ky: 0 }); A.sfx('thud', .8, .8, m.x); A.fx.dust(m.x, m.y, -1, 5, 1); A.fx.dust(m.x, m.y, 1, 5, 1); A.shake(.3); } } return !done; }); }); }
  /** doppio clic: becca con la punta, e resta il segno */
  private click() { const A = this.A, x = this.x - 6, Y = this.y - 104; this.jolt('peck', -4.6, 420, 16); A.sfx('tick', .9, 1.1, x); A.sfx('clink', .3, 1.4, x); A.bite(x - 40, x + 40, Y - 60, Y + 50, 5, x - this.dir * 10, { kx: 120, ky: 120 }); A.paint(.3, 'front', (g, q) => { for (let i = 0; i < 7; i++) { const a = -3.5 + i * .42, r0 = 20 + 34 * ease.out3(q), r1 = r0 + 20 * (1 - q); g.moveTo(x + Math.cos(a) * r0, Y + Math.sin(a) * r0).lineTo(x + Math.cos(a) * r1, Y + Math.sin(a) * r1); } g.stroke({ color: 0xf3eadc, width: 5, alpha: 1 - q }); g.circle(x, Y, 14 + 30 * q).stroke({ color: 0x8fb8f0, width: 4, alpha: 1 - q }); }); }

  protected override extra(dt: number) {
    if (this.mode === 'attende') { this.set('glass'); this.glide = false; this.air = 64; this.airX = this.x; this.vx *= Math.exp(-4 * dt); if (this.mt > 2.7) { this.go('idle'); this.wait = .8; this.set('arrow'); this.A.sfx('ding', .4, 1.3, this.x); } return true; }
    if (this.mode === 'idle') { this.glide = false; if (this.look !== 'arrow' && this.mt > .2) this.set('arrow'); } if (this.mode === 'rest') this.glide = false; return false;
  }
  /** si muove come un mouse: uno scatto, una pausa, un altro scatto */
  protected roam(dt: number, d: number) { this.goT -= dt * this.pace; if (this.goT < 0) { this.goT = this.A.rnd(.55, 1.1); const s = Math.sign(d || 1); this.gx = this.prey.x - s * this.A.rnd(150, 290); this.gy = this.A.rnd(180, 330); this.A.sfx('tick', .12, 1.8, this.x); } this.airX = this.gx; this.air = this.gy; }
  protected override leave(dt: number) { const A = this.A; this.goT = this.mt; if (this.mt < .5) { this.y = Math.min(A.G, this.y + 90 * dt); return; } if (!this.sad) { this.sad = true; this.say(this.byes[this.n % 2], 1.4); this.set('open'); } const q = clamp((this.mt - .9) / .9); this.y -= 340 * q * dt; this.x += this.dir * 60 * dt; this.scale = 1 - .45 * q; this.view.alpha = 1 - smooth((q - .5) / .5); if (q >= 1) A.remove(this); }
  private sad = false;

  protected pose(dt: number) {
    const f = this.feel, t = this.t, l = this.look; this.pop = Math.min(1, this.pop + dt / .22); const P = ease.outBack(this.pop, 2.4), fast = Math.hypot(this.vx, this.vy) * .001, pk = this.s('peck', 0, 420, 16); for (const k in this.skins) this.skins[k as Look].visible = k === l; const wait = this.mode === 'attende'; this.turnG = wait ? this.turnG + dt : 0; const hg = this.turnG % 1.3, gl = wait ? Math.PI * ease.io3(clamp((hg - .75) / .5)) : 0;
    const lean = this.q('lean', clamp(this.vx / 2600, -.32, .32), 12); this.core.rotation = l === 'arrow' ? lean + (this.mode === 'wind' && this.atk === 'clic' ? .12 + .04 * Math.sin(t * 40) : 0) + (f === 'bye' ? .5 : 0) : l === 'glass' ? gl : lean * .7; this.core.position.set(l === 'arrow' ? -10 : 0, (l === 'arrow' ? -248 : l === 'glass' ? -130 : -60) + 5 * Math.sin(t * 2.6)); this.core.scale.set((.55 + .45 * P) * (1 - clamp(fast, 0, .16) * .5 + pk * .03), (.55 + .45 * P) * (1 + clamp(fast, 0, .16) * .5 + pk * .03));
    const F = this.face0, arrow = l === 'arrow', glass = l === 'glass'; F.visible = true; F.position.set(arrow ? 46 : glass ? 0 : 4, arrow ? 118 : glass ? -8 : 18); F.scale.set(arrow ? 1 : glass ? .8 : .9); this.eye.c.position.set(0, -12); this.mouth.c.position.set(4, 32); this.mouth.c.visible = !glass; this.skins.arrow.tint = 0xffffff;
    this.eye.update(dt, { look: wait ? [0, .2] : this.gaze, lid: f === 'wind' ? .32 : wait ? .55 : .2, slope: f === 'wind' || f === 'strike' ? .7 : wait ? -.4 : 0, pupil: f === 'strike' ? .7 : 1, mode: f === 'sleep' ? 'shut' : f === 'dizzy' ? 'swirl' : f === 'ouch' ? 'wince' : 'open' }); this.mouth.set(dt, f === 'strike' ? 20 : f === 'ouch' ? 18 : f === 'wind' ? 8 : 2, { smile: f === 'strike' ? .7 : f === 'bye' ? -.7 : .2 });
  }
}
