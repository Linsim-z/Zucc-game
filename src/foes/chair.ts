import { Container, Graphics, Sprite } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { DEG, clamp, damp, ease, lerp, smooth, track } from '../engine/math';
import { shapes } from '../fx/fx';
import { foes, part } from './art';
import { Mob } from './mob';

/**
 * SEDIA GIREVOLE: gira su se stessa (sedici disegni, uno per lato), prende la rincorsa e carica a bocca aperta. Alla fine
 * si impenna e ricade di schiena: è il momento buono, perché la leva resta scoperta. Se la colpisci lì, si siede lei.
 */
const K = .3, SEAT = 154, PUFF = 'psss';

export class Chair extends Mob {
  private rock = new Container(); private c = new Container(); private top: Sprite; private shown = ''; /** da che parte guarda la seduta, in gradi: 0 verso di noi, 90 a destra */ rot: number; private rotV = 0; private run = 0; private bit = false; private rear = 0; private sink = 0; private low = 0; private dust = 0; private hintT = 0;
  constructor(A: Arena, home: number, o: { dir?: number } = {}) {
    super(A, home, 62); this.w = 56; this.h = 170; this.mass = 1.7; this.poise = 16; this.dir = this.yaw = o.dir ?? -1; this.rest = 1.5; this.rot = this.dir * 60; this.top = part('chair-3', 0, -SEAT); this.c.scale.set(K); this.c.addChild(part('chair-base'), this.top); this.rock.addChild(this.c, this.gear); this.body.addChild(this.rock);
  }
  override frail(b: Blow) { return super.frail(b) * (this.mode === 'down' ? 1.6 : 1); }
  override struck(n: number, dir: number, b: Blow) { super.struck(n, dir, b); this.rotV += dir * (90 + n * 9); if (this.mode === 'down' && this.ko <= 0) this.A.sfx('clink', .5, .7, this.x); }
  protected override interrupt() { if (this.mode === 'down') return; super.interrupt(); }

  protected think(dt: number) {
    const p = this.prey, d = p.x - this.x, a = Math.abs(d), A = this.A, [l, r] = A.bounds; let want: number | null = this.dir * 62;
    switch (this.mode) {
      case 'idle': {
        this.face(p.x); const room = this.dir > 0 ? this.x - l : r - this.x, to = a < 300 && room > 130 ? -this.dir * 150 : a > 470 ? this.dir * 170 : Math.sin(this.t * 1.1 + this.n) * 70; this.walk(to, dt, 2.6); want = this.dir * 62 + Math.sin(this.t * 1.7) * 24;
        if (this.wait <= 0 && a < 760 && Math.abs(p.y - this.y) < 220 && A.may(this)) { this.go('wind'); this.rotV = -this.dir * 900; A.sfx('creak', .8, .8, this.x); A.sfx('growl', .5, 1, this.x); } break;
      }
      case 'wind': { const T = .78 / this.pace; this.walk(-this.dir * 62, dt, 4); if (this.mt < T * .5) { this.face(p.x); want = null; } if (this.mt > T) { this.go('strike'); this.run = 0; this.bit = false; A.sfx('wheels', .9, 1, this.x); A.sfx('growl', .6, 1.3, this.x); } break; }
      case 'strike': {
        const v = 930 * (this.pace > 1.2 ? 1.12 : 1), q = Math.min(1, this.mt / .12); this.vx = this.dir * v * q; this.run += Math.abs(this.vx) * dt; this.dust -= dt; if (this.dust < 0) { this.dust = .05; A.fx.dust(this.x - this.dir * 50, this.y, -this.dir, 2, .8); if (Math.random() < .3) A.sfx('wheels', .3, 1.2, this.x); }
        if (!this.bit && A.bite(this.x - this.dir * 10, this.x + this.dir * 84, this.y - 150, this.y, 15, this.x, { kx: 520, ky: 330 })) { this.bit = true; A.sfx('snap', .8, .6, this.x); this.end(.35); break; } const wall = this.dir > 0 ? r - this.x : this.x - l; if (wall < this.w + 26) { A.shake(.35); A.sfx('thud', .9, .7, this.x); this.vx = -this.dir * 240; this.end(1); } else if (this.run > 820 || this.dir * d < -190) this.end(.7); break;
      }
      case 'rear': want = this.dir * 62; this.walk(0, dt, 4); if (this.mt > .42) { this.go('down'); A.sfx('thud', 1, .6, this.x); A.shake(.3); A.fx.dust(this.x - this.dir * 60, this.y, 0, 8, 1.2); this.squash.kick(-3); this.hintT = 0; } break;
      case 'down': want = null; this.walk(0, dt, 5); this.hintT += dt; if (this.mt > 1.75 / this.pace) { this.go('up'); A.sfx('creak', .5, 1.2, this.x); } break;
      case 'up': this.walk(0, dt, 5); if (this.mt > .4) { this.go('idle'); this.wait = this.rest; } break;
    }
    if (want !== null) { const e = ((want - this.rot + 180) % 360 + 360) % 360 - 180; this.rotV += e * 60 * dt; this.rotV *= Math.exp(-9 * dt); } else this.rotV *= Math.exp(-(this.mode === 'wind' ? .6 : 2.4) * dt);
  }
  private end(vk: number) { this.vx = this.dir * 300 * vk; this.go('rear'); this.A.sfx('creak', .7, 1.3, this.x); this.A.sfx('squeak', .4, .6, this.x); }

  /** qualcuno ha tirato la leva: il pistone scende, gli occhi si chiudono, ed è di nuovo una sedia */
  protected override gone_() { this.A.sfx('hush', .7, .7, this.x); this.rotV += this.lean * 500; for (let i = 0; i < 9; i++) this.A.fx.emit({ tex: shapes().puff[i % 3], x: this.x, y: this.y - 40, vx: this.A.rnd(-170, 170), vy: this.A.rnd(-50, 20), drag: 3, life: this.A.rnd(.5, .9), s0: .12, s1: .3, tint: 0xd8d0c8, a0: .6, a1: 0 }); }
  protected leave(dt: number) { this.fly(dt); if (this.grounded) this.spin = damp(this.spin, Math.round(this.spin / 360) * 360, 14, dt); this.tilt.step(0, dt); this.rear = damp(this.rear, 0, 7, dt); this.sink = damp(this.sink, 1, 5, dt); this.vx *= Math.exp(-3 * dt); this.rotV *= Math.exp(-1.1 * dt); if (Math.abs(this.rotV) < 40) this.rotV = 40 * (Math.sign(this.rotV) || 1); if (this.mt > .8 && !this.said) { this.said = true; this.say(['Prego, si accomodi.', 'Ergonomica, lo giuro.', PUFF + '…'][this.n % 3], 1.7); } if (this.mt > 1.5) this.away(dt, 120, 1.8); }
  private said = false;
  protected override posture() { return 0; }

  override step(dt: number) { super.step(dt); if (!this.gone) this.rot += this.rotV * dt; const m = this.mode, busy = this.busy && !this.out; if (busy) this.rotV *= Math.exp(-1.6 * dt); this.rear = m === 'rear' ? lerp(0, 34, ease.outBack(clamp(this.mt / .3), 1.1)) + 62 * ease.in3(clamp((this.mt - .28) / .14)) : m === 'down' ? 96 + 3 * Math.sin(this.mt * 26) * Math.exp(-this.mt * 5) : m === 'up' ? lerp(96, 0, ease.outBack(clamp(this.mt / .38), 1.6)) : m === 'wind' ? track([[0, 0], [.42, 0], [.62, 23, ease.out3], [.78, 26]], this.mt * this.pace) : m === 'strike' ? damp(this.rear, -7, 16, dt) : m === 'out' ? this.rear : damp(this.rear, 0, 12, dt); if (this.has('dance')) this.rotV = 420 * Math.sign(Math.sin(this.A.beatT * Math.PI / 2) || 1); }

  draw(dt: number, frozen: boolean) {
    const v = this.view; v.visible = !this.gone; if (this.gone) return; const dp = smooth(this.depth), out = this.mode === 'out'; v.position.set(this.x, this.y - 26 * dp); this.shiver(frozen); const flat = this.has('flat') ? 1 : 0; this.low = damp(this.low, flat, flat ? 60 : 9, dt); const sq = clamp(this.squash.step(0, dt), -.3, .3), k = this.scale * (1 - .2 * dp), L = this.low; this.body.scale.set((1 - sq * .6) * lerp(1, 1.3, L) * k, (1 + sq) * lerp(1, .25, L) * k);
    const open = !out && (this.mode === 'strike' || this.mode === 'wind' && this.mt * this.pace > .46 || this.has('stun') || this.hurtT > .1), i = ((Math.round(this.rot / 22.5) % 16) + 16) % 16, n = out ? (foes().d.f['chairC-' + i] ? 'chairC-' + i : `chairC-${i < 8 ? Math.min(6, 2 * Math.round(i / 2)) : Math.max(10, 2 * Math.round(i / 2))}`).replace('C-16', 'C-0') : open && foes().d.f['chairO-' + i] ? 'chairO-' + i : 'chair-' + i;
    if (n !== this.shown) { this.shown = n; const z = foes().size(n); this.top.texture = foes().tex(n); this.top.anchor.set(z.ax, z.ay); this.top.scale.set(1 / z.s); } this.top.y = -SEAT + 62 * this.sink; this.top.x = this.has('split') ? 60 * Math.sin(this.t * 1.7) : 0; if (this.has('split')) this.top.y -= 110;
    // si impenna sulle ruote di dietro e ricade di schiena
    const back = -this.dir, w = 172 * K, a = this.rear * DEG * back, hang = this.has('hang'); if (hang) { this.rock.pivot.set(0, -190); this.rock.position.set(0, -190); this.rock.rotation = this.tilt.x * DEG; } else { const pv = this.rear > 0 ? back * w * smooth(this.rear / 20) : 0; this.rock.pivot.set(pv, -4); this.rock.position.set(pv - back * w * .55 * smooth((this.rear - 40) / 50), -4 + 9 * smooth((this.rear - 50) / 40)); this.rock.rotation = a + this.tilt.x * DEG * .3 + this.spin * DEG; if (Math.abs(this.spin % 360) > 1) { this.rock.pivot.set(0, -84); this.rock.position.set(0, -84); } }
    if (this.mode === 'wind') this.rock.x += Math.sin(this.mt * 80) * 2; this.c.tint = this.dye; this.cast(1.05 * k); if (this.rear > 40) this.shadow.scale.x *= 1.25; this.mist(this.c); const g = this.marks, y = -204 * this.scale; g.clear(); if (this.mode === 'wind') this.warn(g, y - 8, clamp(this.mt * this.pace / .78), this.dir * 6); else if (this.mode === 'down' && !out) this.hint(g); else this.signs(g, y); if (this.hot > 0) this.rushMarks(g, y);
  }
  /** freccia sulla leva: adesso */
  private hint(g: Graphics) { const b = Math.abs(Math.sin(this.hintT * 7)) * 9, y = -96 - b, X = -this.dir * 34, a = clamp(this.hintT * 5), arrow = (p: number[]) => p.map((v, i) => i % 2 ? y + v : X + v); g.poly(arrow([-15, -24, 15, -24, 15, -10, 25, -10, 0, 14, -25, -10, -15, -10])).fill({ color: 0x17151a, alpha: a * .9 }).poly(arrow([-10, -19, 10, -19, 10, -5, 15, -5, 0, 8, -15, -5, -10, -5])).fill({ color: 0xe0503c, alpha: a }); }
}
