import { Container, Sprite } from 'pixi.js';
import type { Arena } from '../combat/arena';
import type { Foe } from '../combat/foe';
import { DEG, TAU, clamp, damp, ease, lerp, smooth } from '../engine/math';
import { shapes } from '../fx/fx';
import { Strip, foes, hose, part } from './art';
import { Mob } from './mob';
import { Moth } from './postits';

/**
 * PRIORITÀ ALTA: non picchia. Sta dietro a tutti, suona la sirena e mette fretta: per qualche secondo chi le sta vicino
 * cammina più in fretta e attacca prima. Da sola non ha più nessuno a cui dirlo, e si spegne.
 */
const K = .3, HIP = -132, CRY = ['SUBITO!', 'È URGENTE!', 'PER IERI!', 'ENTRO OGGI!', 'PRIORITÀ UNO!'], CALM = ['…anche lunedì.', '…ok, con calma.', '…non era urgente.'];
let cry = 0;

export class Alert extends Mob {
  private c = new Container(); private rock = new Container(); private top = new Container(); private shell: Sprite; private lamp: Sprite; private flag: Sprite; private legN = new Strip('limbB', 6); private legF = new Strip('limbB', 6); private armN = new Strip('limbB', 6); private armF = new Strip('limbB', 6); private shoeN = part('shoe'); private shoeF = part('shoe'); private claw = part('clawB'); private fist = part('clawB'); private beams = [0, 1].map(() => { const s = new Sprite(shapes().glow); s.anchor.set(0, .5); s.tint = 0xff5a3c; s.blendMode = 'add'; return s; }); private kids: Sprite[] = [part('p2', 0, 0, .3), part('p3', 0, 0, .27)]; private kx: number[]; private shown = ''; private ph = 0; private lonely = 0; private low = 0; private lift = 0; private off = false;
  constructor(A: Arena, home: number, o: { dir?: number } = {}) {
    super(A, home, 36); this.w = 46; this.h = 158; this.dir = this.yaw = o.dir ?? -1; this.rest = 5.2; this.wait = 1.2; this.shell = part('alert2-grin'); this.lamp = part('siren'); this.flag = part('flagS', 0, 0, .8); this.kx = [home + 60, home + 110];
    this.top.addChild(this.armF.mesh, this.fist, ...this.beams, this.lamp, this.shell, this.flag, this.armN.mesh, this.claw); this.c.addChild(this.shoeF, this.legF.mesh, this.shoeN, this.legN.mesh, this.top); this.c.scale.set(K); this.rock.addChild(this.c, this.gear); this.body.addChild(this.rock); this.view.addChildAt(this.kids[0], 1); this.view.addChildAt(this.kids[1], 1);
  }
  /** gli altri ancora in piedi */ private get crew(): Foe[] { return this.A.foes.filter(f => f !== this && f.alive && !(f instanceof Alert)); }
  protected think(dt: number) {
    const A = this.A, p = this.prey, d = p.x - this.x, a = Math.abs(d), crew = this.crew, [l, r] = A.bounds; if (!A.foes.some(f => f !== this && f.ko <= 0 && !(f instanceof Alert))) this.lonely += dt; else this.lonely = 0; if (this.lonely > .9 && this.mode !== 'alone') { this.go('alone'); this.say('…c’è nessuno?', 1.3); }
    switch (this.mode) {
      case 'idle': {
        this.face(p.x); const big = crew.filter(f => !f.small), mid = big.length ? big.reduce((s, f) => s + f.x, 0) / big.length : (l + r) / 2, side = Math.sign(mid - p.x) || -this.dir, to = clamp(mid + side * 250, l + 70, r - 70), e = to - this.x, flee = a < 230, away = flee ? (this.x - l < 130 && d > 0 ? 1 : r - this.x < 130 && d < 0 ? -1 : -Math.sign(d)) : 0; this.walk(flee ? away * 250 : Math.abs(e) > 40 ? Math.sign(e) * 130 : 0, dt, 6); if (flee) this.dir = away;
        if (this.wait <= 0 && crew.length && !flee) { this.go('wind'); A.sfx('inhale', .4, 1.4, this.x); } break;
      }
      case 'wind': this.walk(0, dt); this.face(p.x); if (this.mt > .7) { this.go('strike'); this.cry(crew); } break;
      case 'strike': this.walk(0, dt); if (this.mt > 1) { this.go('idle'); this.wait = this.rest; } break;
      case 'alone': this.walk(0, dt); if (this.mt > 1.5) { this.off = true; this.hp = 0; this.fall(0); } break;
    }
  }
  override get striking() { return false; }
  private cry(crew: Foe[]) { const A = this.A; A.sfx('siren', .8, 1, this.x); A.word(CRY[cry++ % CRY.length], this.x, this.y - 270, { size: 62, color: 0xf0705a, ui: true, T: 1.15 }); A.shake(.2); for (let i = 0; i < 3; i++) A.later(i * .09, () => A.fx.ring(this.x, this.y - 120, 300 + i * 190, 0xe0683c, .5, .62)); for (const f of crew) { const m = f as Mob; if (m.hot !== undefined) { m.hot = 5; m.wait = Math.min(m.wait, .35); m.squeeze(2.4); if (m.mode === 'doze') m.wake(); } else if (f instanceof Moth) f.squeeze(1); } }
  protected override gone_() { this.A.sfx(this.off ? 'yawn' : 'rewind', .5, .7, this.x); }
  /** la sirena si spegne: respira, e va a mettersi in coda come tutte */
  protected leave(dt: number) { this.fly(dt); if (this.grounded) this.spin = damp(this.spin, Math.round(this.spin / 360) * 360, 14, dt); this.tilt.step(0, dt); this.vx *= Math.exp(-5 * dt); if (this.mt > .7 && !this.bye) { this.bye = true; this.say(CALM[this.n % 3], 1.8); } if (this.mt > 1.6) this.away(dt, 110, 1.8); this.yaw = damp(this.yaw, this.dir, 9, dt); } private bye = false;

  draw(dt: number, frozen: boolean) {
    const v = this.view; v.visible = !this.gone; if (this.gone) return; const dp = smooth(this.depth), out = this.mode === 'out', t = this.t; v.position.set(this.x, this.y - 26 * dp); this.shiver(frozen); const flat = this.has('flat') ? 1 : 0; this.low = damp(this.low, flat, flat ? 60 : 9, dt); const sq = clamp(this.squash.step(0, dt), -.35, .35), k = this.scale * (1 - .2 * dp), L = this.low; this.body.scale.set((1 - sq * .6) * lerp(1, 1.4, L) * k, (1 + sq) * lerp(1, .22, L) * k);
    const y = Math.abs(this.yaw), sd = this.yaw < 0 ? -1 : 1, fi = y > .7 ? 2 : y > .24 ? 1 : 0, cf = Math.cos(y * 38 * DEG); let mood = out ? (this.mt < .5 && !this.off ? 'ouch' : 'off') : this.mode === 'wind' || this.mode === 'strike' ? 'yell' : this.mode === 'alone' || Math.abs(this.vx) > 190 ? 'panic' : 'grin'; if (!out) { if (this.hurtT > .06 || this.has('stun') || this.has('hang') || this.has('open')) mood = 'ouch'; if (this.has('sleep') || this.has('mute')) mood = 'off'; }
    const n = `alert${fi}-${mood}`; if (n !== this.shown) { this.shown = n; const z = foes().size(n); this.shell.texture = foes().tex(n); this.shell.anchor.set(z.ax, z.ay); this.shell.scale.set(1 / z.s); for (const s of [this.shoeN, this.shoeF]) { const m = fi ? 'shoe' : 'shoeF', q = foes().size(m); s.texture = foes().tex(m); s.anchor.set(q.ax, q.ay); s.scale.set(1 / q.s); } }
    this.c.scale.set(K * sd, K); const loc = this.tilt.x * sd, hang = this.has('hang'); this.rock.pivot.set(0, hang ? -200 : -74); this.rock.position.set(0, hang ? -200 : -74); this.rock.rotation = this.tilt.x * DEG * (hang ? 1 : .35) + this.spin * DEG;
    // corpo che si gonfia prima di urlare e vibra mentre urla
    const w = this.mode === 'wind' ? smooth(this.mt / .7) : 0, s = this.mode === 'strike' ? Math.exp(-this.mt * 2.4) : 0, sp = Math.abs(this.vx), run = clamp(sp / 130), bob = Math.sin(t * 2.4) * 5; this.ph += this.vx * sd * dt / 58; this.lift = damp(this.lift, w, 14, dt); this.top.scale.set(1 + .1 * w - .08 * s, 1 - .12 * w + .2 * s * (.8 + .2 * Math.sin(t * 60))); const hy = HIP + bob - 9 * Math.abs(Math.sin(this.ph * TAU)) * run; this.top.position.set(0, hy); this.top.rotation = (loc * .4 + clamp(this.vx * sd / 260, -1, 1) * 9 + (out ? 0 : Math.sin(t * 3.1) * 1.6)) * DEG; if (this.has('split')) this.top.position.set(30 * Math.sin(t * 1.7), hy - 130); this.shell.position.set(0, 0);
    const an = this.mode === 'alone' || out ? 0 : t * (this.mode === 'idle' ? 5 : 13), lit = !out && !this.has('sleep') && !this.has('mute') && this.mode !== 'alone'; const lamp = lit ? 'siren' : 'sirenOff', z = foes().size(lamp); this.lamp.texture = foes().tex(lamp); this.lamp.anchor.set(z.ax, z.ay); this.lamp.scale.set(1 / z.s); this.lamp.position.set(0, -360); this.beams.forEach((b, i) => { const c = Math.cos(an + i * Math.PI), q = Math.abs(Math.sin(an + i * Math.PI)); b.visible = lit; b.position.set(-c * 60, -404); b.scale.set(c * (2.5 + 1.6 * w + 2.4 * s), .8 + .7 * q + .5 * w); b.alpha = (.34 + .3 * w + .4 * s) * (.4 + .6 * Math.abs(c)); });
    // gambe che corrono, braccio con la bandiera, artiglio che indica
    const step = (p: number): [number, number] => { p -= Math.floor(p); return p < .5 ? [lerp(54, -54, p * 2), 0] : [lerp(-54, 54, smooth(p * 2 - 1)), Math.sin((p - .5) * TAU) * 40]; }, leg = (S: Strip, sh: Sprite, x0: number, p: number) => { const [u, h] = this.grounded ? step(p) : [x0 * .4, 24], X = x0 + u * run * y, Y = -24 - h * run - (this.grounded ? 0 : h); hose(S, x0 * .8, hy + 6, X, Y, 124, 1, 0); sh.position.set(X, Y); sh.rotation = this.grounded ? 0 : .5; }; leg(this.legF, this.shoeF, 58 * cf, this.ph + .5); leg(this.legN, this.shoeN, -58 * cf, this.ph);
    const up = Math.max(this.lift, s), wave = Math.sin(t * (up > .3 ? 22 : 3.4)) * (up > .3 ? .24 : .1), nx = -122 * cf + 16, ny = -140, hx = lerp(-168, -150, up) + (out ? 10 : 0), h0 = out ? -20 : lerp(-168, -330, up) + bob; const af = hose(this.armN, nx, ny, hx, h0, 150, -1, .4); this.claw.position.set(hx, h0); this.claw.rotation = af; this.flag.position.set(hx + 8, h0 + 6); this.flag.rotation = (out ? 1.5 : -.12 + wave) * 1; this.flag.scale.x = Math.abs(this.flag.scale.y) * sd; this.flag.alpha = out ? 1 - smooth((this.mt - .5) * 2) : 1; const fx = 122 * cf - 12, gx = this.mode === 'strike' || w > .3 ? 250 : mood === 'panic' ? 150 + 20 * Math.sin(t * 24) : 170 + 14 * Math.sin(t * 2.6), gy = this.mode === 'strike' || w > .3 ? -190 : mood === 'panic' ? -240 : out ? -26 : -110; const ag = hose(this.armF, fx, ny, gx, gy, 150, .6, .8); this.fist.position.set(gx, gy); this.fist.rotation = ag;
    // le faccende P2 e P3 le corrono dietro
    this.kids.forEach((q, i) => { const to = this.x - this.dir * (74 + i * 44); this.kx[i] = damp(this.kx[i], to, 5 - i, dt); const mv = Math.abs(to - this.kx[i]); q.position.set(this.kx[i] - this.x, -Math.abs(Math.sin(t * 11 + i * 2)) * Math.min(20, mv * .5)); q.rotation = Math.sin(t * 9 + i) * .08 * clamp(mv / 20); q.visible = this.grounded && !this.held && !hang; q.alpha = 1 - dp; });
    this.c.tint = this.dye; this.cast(1 * k); this.mist(this.c); const g = this.marks, Y = -(this.h + 40) * this.scale; g.clear(); if (this.mode === 'wind') this.warn(g, Y, clamp(this.mt / .7)); else this.signs(g, Y);
  }
}
