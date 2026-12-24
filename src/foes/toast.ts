import { Container, Graphics, Sprite } from 'pixi.js';
import type { Arena } from '../combat/arena';
import { DEG, clamp, damp, ease, lerp, smooth } from '../engine/math';
import { shapes } from '../fx/fx';
import { UI, txt } from '../ui/ui';
import { foes, part } from './art';
import { Mob } from './mob';

/**
 * TOAST: un tostapane che spara avvisi ancora caldi. Abbassa la leva, ticchetta, e lancia due fette dove stai andando.
 * Le fette si rimandano indietro con il colpo semplice. Sta volentieri in alto; se cade continua da terra, a saltelli.
 */
const K = .37, NEWS = ['Inviato', 'Salvato', 'Letto alle 7:02', 'Nuovo accesso', 'Riavviare ora?', '1 di 1', 'Fatto!', 'Sei ancora lì?'];
let news = 0;

export class Toast extends Mob {
  private c = new Container(); private rock = new Container(); private shell: Sprite; private lever: Sprite; private glow: Sprite; private cord = new Graphics(); private shown = ''; private fired = 0; private hop = 1; private leverY = 0; private low = 0;
  constructor(A: Arena, home: number, o: { y?: number; dir?: number } = {}) {
    super(A, home, 26); this.w = 44; this.h = 74; this.y = o.y ?? A.G; this.dir = this.yaw = o.dir ?? -1; this.rest = 2.1; this.wait = .8 + (this.n % 3) * .5; this.shell = part('toast2-calm'); this.lever = part('lever'); this.glow = new Sprite(shapes().glow); this.glow.anchor.set(.5); this.glow.tint = 0xff9a3c; this.glow.blendMode = 'add';
    this.c.addChild(this.lever, this.shell); this.c.scale.set(K); this.rock.addChild(this.c, this.glow, this.gear); this.body.addChild(this.cord, this.rock);
  }
  protected override fumble() { this.leverY = 0; this.A.sfx('spring', .4, .7, this.x); }

  /** il ripiano su cui poggia: non salta mai di sotto da solo */
  private get shelf() { for (const s of this.A.lvl.solids) if (s.oneWay && this.x > s.x0 && this.x < s.x1 && Math.abs(s.y0 - this.y) < 4) return s; return null; }
  protected think(dt: number) {
    const p = this.prey, d = p.x - this.x, a = Math.abs(d), A = this.A;
    switch (this.mode) {
      case 'idle': {
        this.face(p.x); this.walk(0, dt, 5); this.hop -= dt * this.pace; if (this.wait <= 0 && a < 900 && a > 90 && this.grounded && A.may(this)) { this.go('wind'); A.sfx('snap', .5, .8, this.x); break; }
        if (this.hop < 0 && this.grounded && a < 1100) { const s = this.shelf, far = a < 300 ? -this.dir : a > 560 ? this.dir : (this.n + Math.floor(this.t)) % 2 ? 1 : -1; let to = this.x + far * 90; if (s) to = clamp(to, s.x0 + 46, s.x1 - 46); this.hop = .7 + (this.n % 3) * .12; this.vx = (to - this.x) * 2.7; this.vy = -300; this.grounded = false; this.squash.kick(2.4); A.sfx('tock', .3, 1.5, this.x); } break;
      }
      case 'wind': { const T = .95 / this.pace; this.walk(0, dt); if (this.mt < T * .7) this.face(p.x); const n = Math.floor(this.mt / T * 4); if (n !== this.tick) { this.tick = n; A.sfx('tick', .5, 1 + n * .14, this.x); } if (this.mt > T) { this.go('strike'); this.fired = 0; } break; }
      case 'strike': { const n = this.hot > 0 ? 3 : 2; this.walk(0, dt); if (this.fired < n && this.mt > this.fired * .26) { this.fire(this.fired++); } if (this.mt > n * .26 + .1) { this.go('idle'); this.wait = this.rest; } break; }
    }
  }
  private tick = 0;
  /** una fetta in aria, a parabola, dove chi si comanda sarà fra poco */
  private fire(i: number) {
    const A = this.A, p = this.prey, m = A.me, x = this.x, y = this.y - 78, T = clamp(Math.abs(p.x - x) / 640, .62, 1.12) + i * .06, g = 1650, tx = p.x + (this.has('lure') ? 0 : m.vx * .22) + (i ? A.rnd(-70, 70) : 0), c = new Container(), s = part('slice' + news % 3, 0, 0, .31), label = txt(NEWS[news++ % NEWS.length], { size: 25, font: UI, color: 0xf6ead2, anchor: [.5, .5] }), tag = new Container(), w = label.width / 2 + 14; c.addChild(s); this.squash.kick(-3.4); this.leverY = 0; A.sfx('toast', .6, 1 + i * .12, x); A.sfx('spring', .5, 1.2, x);
    for (let j = 0; j < 6; j++) A.fx.emit({ tex: shapes().dot, x: x + A.rnd(-16, 16), y, vx: A.rnd(-90, 90), vy: A.rnd(-320, -120), g: 900, life: A.rnd(.25, .5), s0: .05, s1: 0, tint: j % 2 ? 0xffc46b : 0xe0683c, add: true });
    const shot = A.shoot({ x, y, vx: (tx - x) / T, vy: (p.y - 96 - y - .5 * g * T * T) / T, g, r: 21, dmg: 8, life: 4, c, spin: this.dir * 6, from: this, wild: this.has('drunk'), blow: { kind: 'fire', kx: 240 }, end: q => this.crumbs(q.x, q.y) });
    tag.addChild(new Graphics().roundRect(-w, -17, w * 2, 34, 17).fill({ color: 0x241c22, alpha: .92 }).roundRect(-w, -17, w * 2, 34, 17).stroke({ color: 0xe0a45c, width: 2 }), label); A.add(tag, 'front', (_, t) => { if (shot.dead || shot.mine) return false; tag.position.set(shot.x, shot.y - 46); tag.scale.set(ease.outBack(clamp(t / .18))); return true; }); let puff = 0; A.add(new Container(), 'back', dt => { if (shot.dead) return false; puff -= dt; if (puff < 0) { puff = .05; A.fx.emit({ tex: shapes().puff[news % 3], x: shot.x, y: shot.y, vx: 0, vy: -40, life: .5, s0: .1, s1: .22, tint: 0xd8c3ae, a0: .4, a1: 0, back: true }); } return true; });
  }
  private crumbs(x: number, y: number) { const A = this.A; A.sfx('snap', .25, .7, x); for (let i = 0; i < 9; i++) A.fx.emit({ tex: shapes().shard, x, y, vx: A.rnd(-230, 230), vy: A.rnd(-330, -60), g: 1300, life: A.rnd(.3, .6), vr: A.rnd(-9, 9), s0: A.rnd(.05, .11), s1: .02, tint: i % 2 ? 0xc98f4e : 0x7d4a28 }); }

  protected override gone_(dir: number) { this.vx = dir * 150; this.vy = -260; this.grounded = false; this.leverY = 0; this.A.sfx('toast', .4, .6, this.x); this.A.fx.dust(this.x, this.y - 60, 0, 6, .9, 0x6a5f66); }
  /** la spina è staccata: chiude gli occhi e torna sul suo ripiano */
  protected leave(dt: number) { this.fly(dt); this.tilt.step(0, dt); if (this.grounded) this.spin = damp(this.spin, Math.round(this.spin / 360) * 360, 14, dt); if (this.mt > .9 && !this.bye) { this.bye = true; this.say(['…pronto.', '…spento.', '…a domani.'][this.n % 3], 1.5); } if (this.mt > 1.5) { this.away(dt, 70, 1.5); if (this.depth < .9) this.hopOut += dt * 7; } }
  private bye = false; private hopOut = 0;

  draw(dt: number, frozen: boolean) {
    const v = this.view; v.visible = !this.gone; if (this.gone) return; const dp = smooth(this.depth), out = this.mode === 'out', wind = this.mode === 'wind' ? clamp(this.mt * this.pace / .95) : 0; v.position.set(this.x, this.y - 26 * dp - (this.depth ? 12 * Math.abs(Math.sin(this.hopOut)) : 0)); this.shiver(frozen);
    const flat = this.has('flat') ? 1 : 0; this.low = damp(this.low, flat, flat ? 60 : 9, dt); const sq = clamp(this.squash.step(0, dt), -.4, .4) - .12 * smooth(wind * 1.4), k = this.scale * (1 - .2 * dp), L = this.low; this.body.scale.set((1 - sq * .8) * lerp(1, 1.4, L) * k, (1 + sq) * lerp(1, .25, L) * k);
    const y = Math.abs(this.yaw), sd = this.yaw < 0 ? -1 : 1, fi = y > .7 ? 2 : y > .24 ? 1 : 0; let mood = out ? (this.mt < .5 ? 'ouch' : 'off') : wind ? 'load' : this.mode === 'strike' ? 'fire' : 'calm'; if (!out) { if (this.hurtT > .06 || this.has('stun') || this.has('open') || this.has('hang')) mood = 'ouch'; if (this.has('sleep') || this.has('mute')) mood = 'off'; if (this.has('dance')) mood = Math.floor(this.A.beatT) % 2 ? 'fire' : 'calm'; }
    const n = `toast${fi}-${mood}`; if (n !== this.shown) { this.shown = n; const z = foes().size(n); this.shell.texture = foes().tex(n); this.shell.anchor.set(z.ax, z.ay); this.shell.scale.set(1 / z.s); } this.c.scale.set(K * sd, K); this.shell.tint = this.lever.tint = this.dye;
    this.leverY = damp(this.leverY, wind ? 1 : 0, wind ? 40 : 30, dt); this.lever.position.set(lerp(-150, -128, y), -128 + 74 * this.leverY); this.lever.rotation = Math.PI; const j = wind ? Math.sin(this.mt * 90) * 2.2 * wind : 0, hang = this.has('hang'); this.rock.pivot.set(0, hang ? -200 : -36); this.rock.position.set(j, hang ? -200 : -36); this.rock.rotation = this.tilt.x * DEG * (hang ? 1 : .6) + this.spin * DEG; if (hang) this.c.y = -96; else this.c.y = 0;
    const gl = wind ? smooth(wind) : this.mode === 'strike' ? 1 : 0; this.glow.visible = gl > .02; this.glow.position.set(0, -70); this.glow.scale.set(.62 + .22 * gl, .4 + .3 * gl); this.glow.alpha = .55 * gl * (.86 + .14 * Math.sin(this.t * 40));
    const g = this.cord; g.clear(); if (!hang && this.depth < .5) { const up = this.A.G - this.y, bx = -this.dir * 34, ex = -this.dir * (74 + 18 * Math.sin(this.t * .8)) + (out ? -this.dir * 30 * smooth(this.mt * 2) : 0), ey = Math.min(up, 92); g.moveTo(bx, -12).bezierCurveTo(bx - this.dir * 26, 6, ex + this.dir * 20, ey * .5, ex, ey - 4).stroke({ color: 0x17151a, width: 5, cap: 'round' }).rect(ex - 7, ey - 12, 14, 12).fill(0x2c2733).rect(ex - 5, ey - 1, 3, 6).rect(ex + 2, ey - 1, 3, 6).fill(0xcbbfd2); }
    this.cast(.62 * k); this.shadow.scale.x *= .9; this.mist(this.c); const m = this.marks, Y = -(this.h + 26) * this.scale; m.clear(); if (wind) this.warn(m, Y, wind); else this.signs(m, Y); if (this.hot > 0) this.rushMarks(m, Y);
  }
}
