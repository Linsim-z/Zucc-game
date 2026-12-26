import { Container, Graphics } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { shapes } from '../fx/fx';
import { UI, txt } from '../ui/ui';
import { part } from './art';
import { Beast, clamp, damp, ease, lerp, smooth } from './beast';
import { Arms, Eye, Slab } from './parts';

/**
 * CERCA: una lente che salta sul suo manico. Scrive quello che cerca, preme invio, e concentra la luce in un punto che segue
 * chi trova: scotta. Il raggio non guarda in faccia nessuno, quindi conviene farlo passare sui colleghi. Se non trova niente
 * si incanta sulla pagina vuota.
 */
const ASK = ['chi ha finito il caffè', 'uscita più vicina', 'ferie arretrate', 'un posto tranquillo', 'perché lunedì', 'la mail di ieri', 'sala riunioni libera']; let ask = 0;
const LENS = 340;
export class Search extends Beast {
  private pole = new Container(); private lens = new Container(); private ring = new Slab('sr-lens', 40, 0x24345c, 4); private eye = new Eye(106, 'amber', 0x7f91b6); private glass = part('sr-glass'); private stick = part('sr-handle', 0, -204); private foot = part('k-shoe', 0, -14, 1.15); private field = new Container(); private pill = part('sr-field'); private arms = new Arms('k-limb1', 'k-claw', 104, .8); private back = new Container(); private fore = new Container(); private label = txt('', { size: 44, font: UI, bold: true, color: 0x3b4a6b, anchor: [0, .5] }); private said = ''; private hopT = .3;
  private q0 = ''; spot = 0; private hits = 0; private others = 0; private tick = 0; private found = true; private bend = 0; private hot0 = 0; private dropped = false;
  constructor(A: Arena, home: number) {
    super(A, home, 60, { w: 42, h: 176 }); this.byes = ['Nessun altro risultato.', 'Forse cercavi l’uscita.', 'Cronologia cancellata.']; this.pivot = 0; this.lens.addChild(this.eye.c, this.glass, this.ring.c); this.lens.y = -LENS; this.field.addChild(this.pill, this.label); this.label.position.set(-104, 2); this.pole.addChild(this.back, this.stick, this.lens, this.field, this.fore, this.foot); this.c.addChild(this.pole);
    this.moves = {
      raggio: { near: 90, far: 620, wind: 1.05, T: 2.7, rest: 1.9, after: 1.2, odds: 2, on: () => { this.q0 = ASK[ask++ % ASK.length]; A.sfx('tick', .4, 1.2, this.x); }, load: (_, q) => { const n = Math.floor(q * 1.25 * this.q0.length); if (this.q0.slice(0, n) !== this.said.replace('|', '') && n <= this.q0.length) { if (n % 2) A.sfx('key', .25, 1.5, this.x); this.write(this.q0.slice(0, n) + '|'); } }, go: () => this.burnOn(), run: dt => this.burnRun(dt), end: () => { const none = !this.hits && !this.others; this.found = !none; this.write(this.hits ? '1 risultato' : this.others ? this.others + (this.others > 1 ? ' risultati' : ' risultato') : '0 risultati'); if (none) { A.sfx('no', .5, .9, this.x); this.say('…niente?', 1.2); } else A.sfx('ding', .3, 1.4, this.x); } },
      tonfo: { near: 60, far: 300, wind: .45, T: 1.4, rest: .5, after: 1, go: () => { this.dropped = false; const d = this.prey.x - this.x; this.vy = -880; this.vx = clamp(d / .76, -420, 420); this.grounded = false; A.sfx('spring', .6, .9, this.x); A.fx.dust(this.x, this.y, 0, 4, .9); }, run: (_, _q, t) => { if (!this.grounded || t < .1) return true; if (!this.dropped) { this.dropped = true; this.vx = 0; A.shake(.2); A.sfx('thud', .8, .9, this.x); A.fx.ring(this.x, this.y - 6, 96); A.fx.dust(this.x, this.y, -1, 4, 1); A.fx.dust(this.x, this.y, 1, 4, 1); A.bite(this.x - 74, this.x + 74, this.y - 60, this.y + 4, 9, this.x, { kx: 340, ky: 320 }); } return false; } },
    };
  }
  override frail(b: Blow) { return super.frail(b) * (this.lost ? 1.5 : 1); }
  private get lost() { return this.mode === 'rest' && this.atk === 'raggio' && !this.found; }
  private write(s: string) { if (s === this.said) return; this.said = s; let k = s; this.label.text = k; while (this.label.width > 236 && k.length > 3) { k = k.slice(1); this.label.text = '…' + k; } }
  /** invio: la luce passa dalla lente e si stringe in un punto */
  private burnOn() {
    const A = this.A; this.write(this.q0); this.hits = this.others = 0; this.tick = 0; this.spot = this.x + this.dir * 96; A.sfx('fwoosh', .7, 1.2, this.x); let sc = 0; const g = new Graphics();
    A.add(g, 'front', (dt, t) => { if (this.mode !== 'strike' || this.atk !== 'raggio' || this.ko > 0) return false; g.clear(); const [lx, ly] = this.world(Math.sin(this.pole.rotation) * LENS, -Math.cos(this.pole.rotation) * LENS), k = ease.out3(clamp(t * 5)), G = A.G, X = lerp(lx + this.dir * 40, this.spot, k), Y = lerp(ly, G - 2, k), r = 118 * this.K * this.scale, a = Math.atan2(Y - ly, X - lx), nx = -Math.sin(a) * r, ny = Math.cos(a) * r, fl = .85 + .15 * Math.sin(t * 50); g.poly([lx + nx, ly + ny, lx - nx, ly - ny, X - 12, Y, X + 12, Y]).fill({ color: 0xffc66e, alpha: .2 * fl }).poly([lx + nx * .5, ly + ny * .5, lx - nx * .5, ly - ny * .5, X - 6, Y, X + 6, Y]).fill({ color: 0xffe9b8, alpha: .3 * fl }); if (k > .98) g.ellipse(X, G, 46 * fl, 9).fill({ color: 0xff8a3c, alpha: .5 }).ellipse(X, G, 24 * fl, 5).fill({ color: 0xffe9b8, alpha: .95 }); sc -= dt; if (sc < 0 && k > .98) { sc = .07; const x = X; A.paint(1.5, 'back', (h, q) => { h.ellipse(x, G + 1, 26, 5).fill({ color: 0x1a0f0c, alpha: .7 * (1 - q) }); if (q < .5) h.ellipse(x, G, 16 * (1 - q), 3).fill({ color: 0xff7a34, alpha: .8 - q * 1.6 }); }); A.fx.emit({ tex: shapes().puff[0], x, y: G - 6, vx: A.rnd(-20, 20), vy: -90, g: -40, life: .5, s0: .1, s1: .3, tint: 0x4a3a34, a0: .5 }); A.fx.sparks(x, G - 4, 1, 0xffb25a, .5); } return true; });
  }
  private burnRun(dt: number) {
    const A = this.A, p = this.prey, v = 250 * this.pace, d = p.x - this.spot; if (this.mt > .22) this.spot += clamp(d * 4, -v, v) * dt; this.dir = this.spot > this.x ? 1 : -1; this.tick -= dt; if (this.mt < .22 || this.tick > 0) return;
    if (A.bite(this.spot - 32, this.spot + 32, A.G - 70, A.G + 4, 6, this.spot - Math.sign(d || 1) * 8, { kx: 90 })) { this.hits++; this.tick = .45; A.sfx('fwoosh', .4, 1.7, this.spot); }
    for (const o of A.live) if (o !== this && !o.prop && Math.abs(o.x - this.spot) < o.w * .8 + 16 && o.y > A.G - 40) { A.hit(o, { dmg: 5, raw: true, kind: 'fire', dir: this.dir, kx: 60 }); o.put('burn', 1.2); this.tick = .4; if (this.others++ === 0) this.say('Forse cercavi: lui?', 1.3); }
  }
  protected override fumble() { this.write(''); }
  protected override bow() { super.bow(); this.write('esci'); }
  /** si muove a balzi, come su una molla */
  protected roam(dt: number, d: number, a: number) { if (this.said && this.mode === 'idle' && this.mt > .4) this.write(''); this.hopT -= dt * this.pace; if (!this.grounded) return; this.vx *= Math.exp(-14 * dt); if (this.hopT > 0) return; const s = a > 330 ? Math.sign(d) : a < 190 ? -Math.sign(d) : A2(this.A); this.hopT = .62; this.vy = -430; this.vx = s * 205 * this.pace; this.grounded = false; this.A.sfx('spring', .16, 1.5, this.x); }

  protected pose(dt: number) {
    const f = this.feel, a = this.a, t = this.t, dr = this.dir, w = this.wq, beam = this.mode === 'strike' && this.atk === 'raggio', stomp = this.mode === 'strike' && this.atk === 'tonfo', lost = this.lost || f === 'dizzy'; if (this.mode === 'out' && this.depth) { this.hot0 += dt; }
    const anti = this.mode === 'idle' && this.grounded ? smooth(1 - this.hopT / .14) : 0, crouch = this.mode === 'wind' && this.atk === 'tonfo' ? w : 0, st = this.q('st', this.grounded || this.ko > 0 ? -.05 * anti - .13 * crouch : clamp(-this.vy / 5200, -.08, .12), 26); this.pole.scale.set(1 - st * .7, 1 + st); const skip = this.depth ? Math.abs(Math.sin(this.t * 7)) * 34 : 0; this.pole.y = -skip;
    const to = beam ? clamp((this.spot - this.x) / 900, -.34, .34) : lost ? .16 * Math.sin(t * 3) : this.mode === 'wind' ? -.1 * dr * smooth(w * 2) : clamp(this.vx / 1500, -.2, .2); this.bend = damp(this.bend, to, 9, dt); this.pole.rotation = this.bend + this.s('sway', 0, 90, 6) * .01; this.lens.rotation = -this.bend * .3 + (this.mode === 'wind' && this.atk === 'raggio' ? .02 * Math.sin(t * 40) * w : 0);
    const c = Math.cos(a), s = Math.sin(a); this.ring.set(a); this.glass.position.set(s * 10, 0); this.glass.scale.x = Math.abs(this.glass.scale.y) * c; this.eye.c.position.set(s * 14, 0); this.eye.c.scale.set(c, 1); this.eye.update(dt, { look: beam ? [clamp((this.spot - this.x) / 300, -1, 1), .75] : lost ? [Math.sin(t * 2), .3] : this.gaze, lid: this.mode === 'wind' ? lerp(.2, .42, w) : beam ? .3 : f === 'bye' ? .6 : .14, low: beam ? .24 : 0, slope: f === 'wind' || f === 'strike' ? .6 : 0, pupil: beam ? .5 : this.mode === 'wind' ? .7 : 1.05, mode: f === 'sleep' ? 'shut' : lost ? 'swirl' : f === 'ouch' ? 'wince' : 'open' }); this.eye.c.tint = beam ? 0xffe2b0 : 0xffffff;
    const F = Math.abs(s) < .25; this.foot.scale.x = Math.abs(this.foot.scale.y) * (dr * (F ? .7 : 1)); this.foot.rotation = this.grounded ? 0 : dr * .35;
    const fw = this.s('fw', clamp(-this.vx / 1400, -.2, .2) - this.bend * .7, 120, 7), fy = -132 + this.s('fy', this.grounded ? 0 : clamp(this.vy / 60, -9, 9), 160, 8) - (this.mode === 'wind' && this.atk === 'raggio' ? 10 * smooth(w * 3) : 0) - (stomp ? 30 : 0); this.field.position.set(s * 26, fy); this.field.rotation = fw; this.field.scale.set(lerp(.98, .9, Math.abs(s)) * .92, .92);
    const ex = 146 * .92, L = this.arms, co = Math.cos(fw), si = Math.sin(fw); for (const [m, sd] of [[L.L, -1], [L.R, 1]] as const) { m.set(sd * 104, -LENS + 96, s * 26 + sd * ex * co, fy + 20 + sd * ex * si, sd, .1, sd < 0 ? -.4 : Math.PI + .4); if (m.e) m.e.scale.y = Math.abs(m.e.scale.y) * (sd > 0 ? -1 : 1); if (m.c.parent !== this.fore) this.fore.addChild(m.c); }
  }
}
const A2 = (A: Arena) => A.rnd() > 0 ? 1 : -1;
