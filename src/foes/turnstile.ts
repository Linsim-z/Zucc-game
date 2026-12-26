import { Container, Sprite } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { part } from './art';
import { Beast, clamp, damp, ease, lerp } from './beast';
import { Box, Legs, Skin, V3, see } from './parts';

/**
 * IL TORNELLO (alfa): il buttafuori dell'ingresso. Con la luce rossa i colpi rimbalzano: «badge non valido». Dopo ogni attacco
 * però gli scappa il verde, e allora si passa: attraversarlo di corsa in quel momento lo fa girare a vuoto.
 */
const W = 200, H = 360, D = 180, LEG = 66, BAR = 186;
export class Turnstile extends Beast {
  protected override K = .44; private box = new Box(W, H, D, { back: 'tn-side', left: 'tn-side', right: 'tn-side', front: 'tn-front', top: 'tn-top' }, { rim: 0 }); private head = new Box(172, 116, 96, { front: 'tn-h0', left: 'tn-h1', right: 'tn-h1', back: 'tn-h2', top: 'tn-ht' }, { rim: 0 }); private led = new Skin('tn-f-stare'); private bars: Sprite[] = [0, 1, 2].map(() => part('tn-bar')); private legs = new Legs({ hip: 58, h: LEG, L: 86, foot: 1.35, step: 36 });
  private green = 0; private ang = .5; private om = 0; private bitT = 0; private sent = 0; private side = 0; private noT = 0; private flash_ = 0; private cage: { x0: number; x1: number } | null = null; private b0: number;
  constructor(A: Arena, home: number) {
    super(A, home, 176, { w: 62, h: 236, alfa: true, mass: 2.1 }); this.turn = 38; this.pivot = 70; this.b0 = this.bars[0].scale.x; this.byes = ['Fine turno.', 'Passate pure tutti.']; this.c.addChild(this.legs.c, this.head.c, this.led.mesh, this.box.c, ...this.bars);
    this.moves = {
      giro: { far: 430, wind: .7, T: 1.7, rest: .5, after: 1.3, odds: 1.6, on: () => A.sfx('wheels', .7, .7, this.x), load: dt => { this.om = damp(this.om, 9, 3, dt); }, go: () => { this.bitT = 0; }, run: dt => { this.om = damp(this.om, 24, 6, dt); this.face(this.prey.x); this.walk(this.dir * 330, dt, 5); this.bitT -= dt; if (Math.floor(this.ang / 2.09) !== Math.floor((this.ang + this.om * dt) / 2.09)) A.sfx('clink', .3, .7, this.x); if (this.bitT < 0 && A.bite(this.x - 112, this.x + 112, A.G - 190, A.G, 10, this.x, { kx: 640, ky: 300 })) { this.bitT = .5; A.sfx('ball', .8, .6, this.x); A.shake(.2); } for (const q of A.shots) if (q.mine && !q.dead && Math.abs(q.x - this.x) < 104 && q.y > this.y - 230) { q.mine = false; q.vx *= -1; q.dmg = Math.min(q.dmg, 8); q.t = 0; A.sfx('ball', .7, 1, q.x); } }, end: () => this.go_(2.6) },
      badge: { near: 210, far: 980, wind: .6, T: .75, rest: .4, after: 1.2, on: () => { this.sent = 0; A.sfx('blip', .5, .7, this.x); this.say('Badge, prego.', 1); }, run: (_, _q, t) => { if (this.sent < 4 && t > .05 + this.sent * .16) this.card(this.sent++); }, end: () => this.go_(2) },
      chiuso: { far: 620, wind: .8, T: .5, rest: .1, after: 0, odds: .8, can: () => !this.cage, on: () => { A.sfx('siren', .35, .8, this.x); this.say('Area riservata.', 1.1); }, go: () => this.lock(), end: () => { this.wait = 0; } },
    };
  }
  /** scatta il verde */ private go_(T: number) { this.green = T; this.A.sfx('ready', .6, 1.2, this.x); this.side = Math.sign(this.A.me.x - this.x); }
  override frail(b: Blow) { return super.frail(b) * (this.has('stun') ? 1.5 : this.green > 0 ? 1.15 : .3); }
  override struck(n: number, dir: number, b: Blow) {
    super.struck(n, dir, b); if (this.ko > 0 || this.green > 0 || this.has('stun') || b.quiet) return; this.flash_ = .5; if (this.noT > 0) return; this.noT = 1.3; const A = this.A, m = A.me, d = Math.sign(m.x - this.x) || 1; A.sfx('no', .7, .8, this.x); A.word('BADGE NON VALIDO', this.x, this.y - 282, { size: 34, color: 0xe0604a, ui: true, T: .8 }); this.om += 9 * d; if (Math.abs(m.x - this.x) < 170 && !m.doing) { m.vx = d * 430; A.sfx('ball', .5, .7, m.x); }
  }
  private card(i: number) { const A = this.A, [x, y] = this.world(Math.sin(this.a) * 90, -(LEG + H + 50)), p = this.prey, an = Math.atan2(p.y - 100 - y, p.x - x) + (i - 1.5) * .13, c = new Container(); c.addChild(part('tn-card', 0, 0, .66)); this.jolt('nod', 7); A.sfx('flip', .5, 1.4, x); A.shoot({ x, y, vx: Math.cos(an) * 660, vy: Math.sin(an) * 660, r: 15, dmg: 6, life: 2, spin: this.dir * 16, c, from: this, wild: this.has('drunk'), blow: { kind: 'cut', kx: 150 }, end: q => A.fx.sparks(q.x, q.y, 5, 0xe6dccb, .6) }); }
  /** due porte di vetro: per tre secondi si resta dentro, con lui */
  private lock() {
    const A = this.A, [l, r] = A.bounds, c = clamp((A.me.x + this.x) / 2, l + 330, r - 330), cg = (this.cage = { x0: c - 310, x1: c + 310 }), D_ = [part('tn-glass', 0, 0, .62), part('tn-glass', 0, 0, .62)], k = D_[0].scale.x, box = new Container(); box.addChild(...D_); A.sfx('chain', .7, 1, this.x); A.sfx('gate', .7, 1.2, this.x); let shut = false;
    A.add(box, 'front', (dt, t) => { const q = ease.outBack(clamp(t / .3), 1.1) * clamp((3.9 - t) / .3), m = A.me; D_.forEach((s, i) => { const x = i ? cg.x1 : cg.x0, near = clamp(1 - (Math.abs(m.x - x) - 34) / 20); s.position.set(x + near * Math.sin(t * 60) * 1.5, A.G + 4); s.scale.set(i ? -k : k, k * Math.max(.02, q)); }); if (q > .7 && dt > 0) { if (!shut) { shut = true; A.sfx('snap', .7, .6, c); } if (m.x < cg.x0 + 34) { m.x = cg.x0 + 34; m.vx = Math.max(0, m.vx); } if (m.x > cg.x1 - 34) { m.x = cg.x1 - 34; m.vx = Math.min(0, m.vx); } } if (t > 3.9 || !this.alive && t < 3.6 && this.cage !== cg) { if (this.cage === cg) this.cage = null; return false; } return true; });
  }
  protected override extra(dt: number, d: number) {
    const A = this.A; if (this.green > 0) { this.green -= dt; const s = Math.sign(d); if (A.me.dashing && this.side && s && s !== this.side && Math.abs(d) < 200) { this.green = 0; this.om = 34 * s; this.put('stun', 2.2); A.sfx('ding', .8, 1.3, this.x); A.word('PASSAGGIO CONSENTITO', this.x, this.y - 290, { size: 38, color: 0x9fd68a, ui: true, T: 1.1 }); this.side = 0; return true; } if (Math.abs(d) > 30) this.side = s; if (this.green <= 0) A.sfx('tick', .5, .6, this.x); } return false;
  }
  protected roam(dt: number, d: number) { this.stalk(dt, d, 74, 210, 0); }
  protected override gone_(d: number) { super.gone_(d); this.green = 9; this.om = 14; this.cage = null; }

  protected pose(dt: number) {
    const f = this.feel, a = this.a, t = this.t, v = this.vx / this.K, walk = clamp(Math.abs(v) / 120), giro = this.atk === 'giro' && (this.mode === 'wind' || this.mode === 'strike'); this.noT -= dt; this.flash_ -= dt; if (!giro) this.om = damp(this.om, f === 'dizzy' ? 5 * Math.sign(this.om || 1) : 0, f === 'dizzy' ? .7 : 2.2, dt); this.ang += this.om * dt; if (!giro && Math.abs(this.om) < .4) { const n = Math.round((this.ang - .52) / 2.094) * 2.094 + .52; this.ang = damp(this.ang, n, 5, dt); }
    const bob = Math.abs(Math.sin(this.legs.ph * 6.283)) * 9 * walk + 2.2 * Math.sin(t * 1.8), cr = this.q('cr', this.mode === 'wind' ? 18 : giro ? 8 : 0, 12), Y = -(LEG + bob - cr), lean = this.q('le', giro && this.mode === 'strike' ? .1 * this.dir : this.mode === 'wind' ? -.05 * this.dir : f === 'dizzy' ? .08 * Math.sin(t * 7) : clamp(v / 2600, -.05, .05), 12), mv = (p: V3) => { p.x = p.x * lerp(.82, 1.08, p.y / H) + lean * p.y * (p.y / H); }; this.box.set(a, mv, 0, Y); this.legs.update(dt, v, a, { y: -cr + bob * .5, up: this.y < this.A.G - 6 ? 16 : 0, wide: giro ? 1.35 : 1.1 });
    const top: V3 = { x: 0, y: H, z: 0 }; mv(top); const [hx, hy] = see(top.x, top.y, top.z, a), nod = this.s('nod', 0, 200, 9), ha = a * (f === 'dizzy' ? .2 : 1.12) + (f === 'dizzy' ? .5 * Math.sin(t * 6) : 0), hb = (p: V3) => { p.y += 9 + nod * .5; p.z += nod * .8 * (p.y / 116); p.x += lean * 40; }; this.head.set(ha, hb, hx, Y + hy); const grn = this.green > 0, nm = f === 'sleep' ? 'wait' : f === 'dizzy' ? 'oh' : this.flash_ > 0 ? 'x' : f === 'ouch' ? 'sad' : grn || f === 'bye' ? 'ok' : this.atk === 'badge' && this.mode === 'wind' ? 'wait' : 'stare'; this.led.swap('tn-f-' + nm); this.head.patch(this.led, -68, -47, 68, 47, ha, hx, Y + hy, 2, hb); this.led.mesh.alpha = Math.sin(t * 47) > .96 ? .5 : 1;
    // il treppiede gira davanti alla pancia: una sbarra passa sempre dal lato nostro
    const hub: V3 = { x: 0, y: H / 2 - 26, z: D / 2 + 12 }; mv(hub); const [bx, by] = see(hub.x, hub.y, hub.z, a), L = this.bars.map((s, i) => { const q = this.ang + i * 2.094, X = Math.cos(q), y = Math.sin(q), z = .34 * Math.sin(q + 1), [ex, ey, ez] = see(X * BAR, y * BAR, z * BAR, a), l = Math.hypot(ex, ey); s.position.set(bx, Y + by); s.rotation = Math.atan2(ey, ex); s.scale.x = this.b0 * clamp(l / 200, .16, 1.1); return { s, ez }; }); L.sort((p, q) => p.ez - q.ez).forEach(o => this.c.addChild(o.s));
  }
}
