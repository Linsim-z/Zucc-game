import { Container, Sprite } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import type { Foe } from '../combat/foe';
import { shapes } from '../fx/fx';
import { UI, txt } from '../ui/ui';
import { foes, part } from './art';
import { Beast, clamp, damp, lerp, smooth } from './beast';
import { Mob } from './mob';
import { Mouth, pair } from './parts';

/**
 * PALLINO ROSSO: una notifica. Più la ignori più cresce: a 99+ è grossa come un'incudine e cade come un'incudine. Basta
 * toccarla: si sgonfia, torna a zero e ricomincia a contare. Se trova un collega gli si siede sull'angolo e gli mette fretta.
 */
export class Badge extends Beast {
  protected override K = .36; num = 1; private z = .7; private ball = part('bd-ball'); private horns: Sprite[] = []; private core = new Container(); private eyes = pair(17, 20, 'red', 0xa8453c); private mouth = new Mouth(38, { up: 3, low: 2, fang: 10, lip: 4 }); private label = txt('1', { size: 58, font: UI, bold: true, color: 0xfbf3e4, anchor: [.5, .5] }); private host: Foe | null = null; private side = 1; private ph = Math.random() * 6; private leak = 0; private seek = 2 + Math.random() * 2; private hitGround = false;
  constructor(A: Arena, home: number) {
    super(A, home, 30, { w: 26, h: 54 }); this.air = 210; this.y = A.G - 210; this.grounded = false; this.airX = home; this.byes = ['Segnato come letto.', 'Nessuna novità.']; this.rest = 1.2; for (let i = 0; i < 9; i++) { const s = part('bd-horn'); this.horns.push(s); this.core.addChild(s); } this.core.addChild(this.ball, this.eyes[0].c, this.eyes[1].c, this.mouth.c, this.label); this.c.addChild(this.core); this.num = 1 + (this.n % 3) * 4;
    this.moves = {
      tuffo: { far: 460, wind: .5, T: .75, rest: .35, after: 1.3, can: () => this.num < 99, on: () => A.sfx('ding', .4, 1.5, this.x), go: () => { const p = this.prey, dx = p.x + (this.has('lure') ? 0 : A.me.vx * .12) - this.x, dy = p.y - 96 - (this.y - 24), d = Math.hypot(dx, dy) || 1, v = 560 + this.num * 2.4; this.glide = true; this.bitten = false; this.vx = dx / d * v; this.vy = dy / d * v; A.sfx('whoosh', .3, 1.6, this.x); }, run: (dt, q) => { this.vx *= Math.exp(-1.2 * dt * q * 3); this.vy *= Math.exp(-1.2 * dt * q * 3); if (!this.bitten && this.touch(3 + this.num * .07)) { this.bitten = true; this.vx *= -.5; this.vy = -240; } return this.y < A.G - 6 || this.vy < 0; }, end: () => { this.glide = false; } },
      tonfo: { far: 9999, wind: 1, T: 1.2, rest: 1.5, after: 1.2, odds: 9, can: () => this.num >= 99, on: () => { A.sfx('siren', .3, 1.6, this.x); this.air = 430; }, load: () => { this.airX = this.prey.x; this.airV = 520; }, go: () => { this.glide = true; this.hitGround = false; this.vx = 0; this.vy = 200; this.airV = 260; A.sfx('fwoosh', .5, .6, this.x); }, run: dt => { if (this.hitGround) return false; this.vy += 4600 * dt; if (this.y >= A.G - 1) this.slam(); return true; }, end: () => { this.glide = false; this.air = 210; } },
    };
  }
  private bitten = false;
  private touch(dmg: number) { const r = 34 * this.z; return this.A.bite(this.x - r, this.x + r, this.y - r * 2, this.y, Math.round(dmg), this.x - Math.sign(this.vx) * 20, { kx: 160 + this.num * 2 }); }
  private slam() {
    const A = this.A; this.hitGround = true; this.vy = 0; A.shake(.4); A.sfx('boom', .8, .8, this.x); A.sfx('thud', .9, .6, this.x); this.squash.kick(-6); A.fx.dust(this.x, A.G, -1, 7, 1.2); A.fx.dust(this.x, A.G, 1, 7, 1.2); A.fx.ring(this.x, A.G - 8, 150, 0xe0683c); A.bite(this.x - 66, this.x + 66, A.G - 130, A.G + 4, 15, this.x, { kx: 420, ky: 380 });
    for (const s of [-1, 1]) this.wave(this.x + s * 50, s, 520, 270, 8, (g, _x, t, q) => { const a = 1 - q; for (let i = 0; i < 4; i++) { const X = -s * i * 20, H = (40 - i * 8) * a * (.8 + .2 * Math.sin(t * 40 + i)); g.poly([X - 13, 2, X + s * 5 - 5, -H, X + s * 5 + 6, -H * .8, X + 13, 2]).fill({ color: i % 2 ? 0x5b2320 : 0xa8342f, alpha: a }); } }, { h: 38 }); this.num = 0; this.leak = 0;
  }
  override struck(n: number, dir: number, b: Blow) {
    const was = this.num, h = this.host; this.host = null; super.struck(n, dir, b); if (this.ko > 0 || b.quiet) return; this.num = 0; if (h && h instanceof Mob) h.hot = Math.min(h.hot, .1); this.A.word('Letto.', this.x, this.y - 84, { size: 32, color: 0xf3eadc, ui: true, T: .7 }); if (was > 24) { this.leak = clamp(was / 99, .3, 1); this.glide = true; this.go('sgonfia'); this.A.sfx('zip', .6, 1.4, this.x); } else { this.glide = false; if (this.mode === 'posato') this.go('idle'); }
  }
  protected override interrupt() { super.interrupt(); if (this.mode !== 'sgonfia') this.glide = false; this.air = 210; this.airV = 260; this.host = null; }
  protected override extra(dt: number, d: number, a: number) {
    const A = this.A; if (this.mode !== 'sgonfia' && this.mode !== 'strike' && this.mode !== 'rest') this.num = Math.min(99, this.num + dt * this.pace * (this.mode === 'posato' ? 13 : 6.5));
    if (this.mode === 'sgonfia') { this.leak -= dt * 1.1; this.ph += dt * 13; const v = 620 * clamp(this.leak * 1.6, .1, 1); this.vx = damp(this.vx, Math.cos(this.ph) * v, 9, dt); this.vy = damp(this.vy, Math.sin(this.ph * .8) * v * .7 - (this.y - (A.G - 230)) * 2, 9, dt); if (A.rnd() > .2) A.fx.emit({ tex: shapes().puff[1], x: this.x, y: this.y - 20, vx: A.rnd(-60, 60), vy: A.rnd(-60, 60), life: .35, s0: .06, s1: .16, tint: 0xe6d9c6, a0: .5 }); if (this.leak <= 0) { this.glide = false; this.go('idle'); this.wait = 1; } return true; }
    if (this.mode === 'posato') { const o = this.host; if (!o || !o.alive || this.num >= 99) { this.host = null; this.glide = false; this.go('idle'); this.wait = .3; return true; } this.glide = true; const tx = o.x + this.side * o.w * .92, ty = o.y - o.h * o.scale + 22; this.vx = (tx - this.x) * 12; this.vy = (ty - this.y) * 12; if (o instanceof Mob) o.hot = Math.max(o.hot, .3); this.dir = this.side < 0 ? 1 : -1; return true; }
    if (this.mode === 'idle') { this.seek -= dt; if (this.seek < 0 && this.num < 60) { this.seek = 4 + A.rnd(0, 3); const L = A.live.filter(o => o !== this && !o.small && !o.prop && o instanceof Mob && !(o instanceof Badge) && Math.abs(o.x - this.x) < 520); if (L.length) { this.host = L[Math.floor(A.rnd(0, .999) * L.length)]; this.side = this.x < this.host.x ? -1 : 1; this.go('posato'); A.sfx('blip', .4, 1.3, this.x); return true; } } } void d; void a; return false;
  }
  /** gli gira attorno alla testa, come una vespa */
  protected roam(dt: number, d: number) { const p = this.prey; this.ph += dt * 1.1; this.airX = p.x - Math.sign(d || 1) * (200 + 40 * Math.sin(this.ph * 1.7)) + 60 * Math.sin(this.ph); this.air = 235 + 46 * Math.sin(this.ph * 2.3); this.airV = 260; }
  protected override leave(dt: number) { this.leak += dt; const q = clamp(this.leak / 1.2); this.ph += dt * 16; this.x += Math.cos(this.ph) * 420 * dt * (1 - q * .5); this.y = Math.min(this.A.G - 20, this.y + (Math.sin(this.ph * .7) * 260 - 160) * dt); this.scale = 1 - .75 * smooth(q); this.num = 0; if (this.mt > .3 && !this.said0) { this.said0 = true; this.say(this.byes[this.n % this.byes.length], 1.3); } this.view.alpha = 1 - smooth((q - .8) / .2); if (q >= 1) this.A.remove(this); }
  private said0 = false; protected override gone_() { this.leak = 0; this.vx = 0; this.A.sfx('zip', .6, 1.1, this.x); this.A.sfx('ding', .3, .7, this.x); }

  protected pose(dt: number) {
    const f = this.feel, a = this.a, s = Math.sin(a), t = this.t, big = clamp((this.num - 24) / 70); this.z = this.q('z', .62 + .98 * Math.pow(clamp(this.num / 99), .8), 7); const R = 76 * this.z, load = this.mode === 'wind', dive = this.mode === 'strike', fast = Math.hypot(this.vx, this.vy); this.w = 24 * this.z; this.h = 58 * this.z; this.pivot = R;
    const puf = 1 + (load ? .1 * Math.sin(t * 40) * this.wq + .14 * this.wq : .03 * Math.sin(t * 3)), st = dive || this.mode === 'sgonfia' ? clamp(fast / 2600, 0, .3) : 0, an = Math.atan2(this.vy, this.vx); this.core.position.set(0, -R); this.core.scale.set(this.z * puf); this.core.rotation = this.q('lean', dive ? 0 : clamp(this.vx / 900, -.35, .35), 9) + (this.mode === 'sgonfia' || f === 'bye' ? Math.sin(this.ph) * .7 : 0); this.ball.rotation = 0; const cx = Math.cos(an) ** 2; this.core.scale.x *= 1 + st * (cx * 1.6 - .6); this.core.scale.y *= 1 + st * ((1 - cx) * 1.6 - .6);
    this.horns.forEach((h, i) => { const u = i / 9 * 6.283 + t * .15, k = this.q('h' + i, clamp(big * 1.9 - (i % 3) * .3), 8); h.visible = k > .04; h.position.set(Math.cos(u) * 68, Math.sin(u) * 67); h.rotation = u + 1.571; h.scale.set(k * .5 * (1 + .1 * Math.sin(t * 9 + i)) / foes().size('bd-horn').s); });
    const X = s * 40, G = this.gaze; this.eyes.forEach((e, i) => { e.c.position.set(X + (i ? 23 : -23) * Math.cos(a), -28); e.c.scale.x = Math.cos(a); e.update(dt, { look: G, lid: load ? .3 : this.num > 70 ? .12 : .26, slope: load || dive ? .9 : .2 + big * .6, pupil: load ? .6 : 1, mode: f === 'sleep' ? 'shut' : f === 'dizzy' || this.mode === 'sgonfia' ? 'swirl' : f === 'ouch' ? 'wince' : 'open' }); });
    const show = this.num >= 99 ? '99+' : String(Math.floor(this.num)); if (show !== this.label.text) { this.label.text = show; this.jolt('pop', 5, 260, 14); } const pop = 1 + .06 * this.s('pop', 0, 260, 14), open = f === 'strike' || this.mode === 'sgonfia' || f === 'ouch'; this.label.visible = !open; this.label.position.set(X * .9, 24); this.label.scale.set(pop * (show.length > 2 ? .86 : 1) * lerp(1, Math.cos(a), .6), pop); this.mouth.c.visible = open; this.mouth.c.position.set(X, 22); this.mouth.set(dt, open ? (this.mode === 'sgonfia' ? 22 : 26) : 0, { smile: -.2, w: this.mode === 'sgonfia' ? .5 : 1 });
  }
}
