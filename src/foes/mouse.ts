import { Container, Graphics } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { part } from './art';
import { Beast, clamp, ease, lerp } from './beast';
import { Lathe, Legs, Rope, V3, hinge, pair, cable, see, spline } from './parts';

/**
 * IL MOUSE: un topo con la coda attaccata al pavimento. Morde due volte, veloce: è un doppio clic. Se lo si fa correre
 * oltre la lunghezza del cavo, il cavo se lo riprende e resta a pancia all'aria. A metà vita se lo strappa: senza fili è
 * più svelto, ma ogni tanto resta senza batteria.
 */
const LEN = 560;
export class Mouse extends Beast {
  protected override K = .5; private sh = new Lathe('ms-skin', 92, 82, 126, v => Math.sqrt(1 - Math.pow(1 - v, 2.5))); private ears = [part('ms-ear'), part('ms-ear')]; private eyes = pair(17, 17, 'red', 0xb9aea2); private nose = part('ms-nose', 0, 0, .86); private legs = new Legs({ hip: 48, h: 20, L: 38, four: 136, foot: .66, step: 34, lift: 18, split: true }); private far = new Container(); private near = new Container();
  private cord = new Graphics(); private rope: Rope; private port = part('ms-port', 0, 0, .5); private px: number; private wired = true; private loose = 0; private bat = 7; private n0 = 0; private led = new Graphics(); private ran = 0;
  constructor(A: Arena, home: number) {
    super(A, home, 46, { w: 58, h: 70, mass: .85 }); this.turn = 64; this.pivot = 20; this.px = home + 60; this.byes = ['Rimozione sicura.', 'Tappetino, arrivo.']; this.rope = new Rope(22, LEN, [home, A.G - 14], [this.px, A.G - 6]); this.far.addChild(this.ears[0]); this.near.addChild(this.ears[1], this.eyes[1].c, this.eyes[0].c, this.nose, this.led); this.c.addChild(this.legs.c, this.far, this.sh.c, this.near, this.legs.front); this.view.addChildAt(this.cord, 0); this.view.addChildAt(this.port, 0);
    this.moves = {
      clic: { far: 165, wind: .42, T: .56, rest: .55, after: .9, odds: 2, on: () => { this.n0 = 0; A.sfx('tick', .4, 1.6, this.x); }, run: (_, _q, t) => { if (this.n0 < 2 && t > .04 + this.n0 * .22) { this.n0++; this.vx = this.dir * 330; this.jolt('nip', 9); A.sfx('tick', .9, 1.1 + this.n0 * .2, this.x); A.sfx('snap', .4, 1.7, this.x); const x = this.x + this.dir * 62; if (A.bite(x - 46, x + 46, A.G - 84, A.G, 6, this.x, { kx: 110 })) A.word(this.n0 > 1 ? 'clic!' : 'clic', x, A.G - 180, { size: 34, color: 0xf3eadc, ui: true, T: .45 }); } } },
      scatto: { near: 150, far: 900, wind: .55, T: 1.05, rest: .4, after: 1, odds: 1.4, on: () => { A.sfx('squeak', .6, 1, this.x); this.ran = 0; }, go: () => { this.n0 = 0; A.sfx('whoosh', .6, 1.2, this.x); }, run: dt => { this.vx = this.dir * (this.wired ? 700 : 800); this.ran += dt; if (!this.n0 && A.bite(this.x - 50, this.x + 50, A.G - 66, A.G, 9, this.x - this.dir * 60, { kx: 260, ky: 320 })) this.n0 = 1; const [l, r] = A.bounds; return !(this.dir > 0 ? this.x > r - 70 : this.x < l + 70); }, end: () => { this.vx *= .2; } },
      destro: { near: 200, far: 900, wind: .55, T: .3, rest: .9, after: 1.4, go: () => { this.jolt('nip', -7); A.sfx('tick', .9, .7, this.x); this.menu(this.prey.x); } },
    };
  }
  override frail(b: Blow) { return super.frail(b) * (this.mode === 'ribalta' || this.mode === 'scarico' ? 1.6 : 1); }
  /** il menu si srotola sopra la testa di chi si comanda, e poi cade */
  private menu(x: number) {
    const A = this.A, c = new Container(), s = part('ms-menu', 0, 0, .62), g = new Graphics(), H = 166, y = A.G - 470; c.addChild(g, s); let hit = false; A.sfx('blip', .6, 1.3, x);
    A.add(c, 'front', (_, t) => { const o = ease.outBack(clamp(t / .28), 1.3), q = clamp((t - .62) / .2), z = clamp((t - 1.25) / .16), Y = lerp(y, A.G - H, q * q) - (q >= 1 ? 9 * Math.exp(-(t - .82) * 9) * Math.abs(Math.sin((t - .82) * 26)) : 0); if (t < .5) x += clamp(this.prey.x - x, -3.2, 3.2); s.position.set(x + (t > .5 && t < .62 ? Math.sin(t * 90) * 4 : 0), Y); s.scale.set(s.scale.x, Math.abs(s.scale.x) * Math.max(.02, o * (1 - z))); g.clear(); if (q < 1) g.ellipse(x, A.G + 6, 72 * (.4 + .6 * clamp(t / .6)), 9).fill({ color: 0xb0402f, alpha: .4 }); if (q >= 1 && !hit) { hit = true; A.sfx('clap', .9, .6, x); A.shake(.2); A.fx.dust(x - 50, A.G, -1, 4, .9); A.fx.dust(x + 50, A.G, 1, 4, .9); A.bite(x - 70, x + 70, A.G - 200, A.G, 11, x - this.dir * 20, { kx: 200 }); } return z < 1; });
  }
  override struck(n: number, dir: number, b: Blow) { super.struck(n, dir, b); if (this.wired && this.ko <= 0 && this.hp < this.max * .5) this.unplug(); }
  private unplug() { const A = this.A; this.wired = false; this.loose = 2.6; A.sfx('pop', .8, .9, this.x); A.sfx('zap', .6, 1.2, this.px); A.fx.sparks(this.px, A.G - 14, 12, 0x8fb8f0, 1); this.say('Ora sono senza fili.', 1.5); this.bat = 6; }
  protected override extra(dt: number, d: number) {
    const A = this.A, o = this.x - this.px; if (this.wired && this.grounded && this.mode !== 'ribalta' && Math.abs(o) > LEN - 26 && this.vx * o > 0 && Math.abs(this.vx) > 260) { this.go('ribalta'); this.vx = -Math.sign(o) * 330; this.vy = -430; this.grounded = false; A.sfx('spring', .9, .6, this.x); A.sfx('squeak', .9, 1.5, this.x); A.word('tac!', this.x, A.G - 150, { size: 46, color: 0xf0c469, ui: true, T: .6 }); }
    if (this.mode === 'ribalta') { if (this.grounded) this.walk(0, dt, 7); if (this.mt > .7 && this.mt - dt <= .7) this.say('Cavo troppo corto.', 1.3); if (this.mt > 2.2) { this.go('idle'); this.wait = .4; } return true; }
    if (!this.wired && this.mode === 'idle') { this.bat -= dt; if (this.bat < 0) { this.go('scarico'); this.say('Batteria scarica.', 1.5); A.sfx('rip', .3, .6, this.x); } } if (this.mode === 'scarico') { this.walk(0, dt); if (this.mt > 2.3) { this.bat = 6; this.go('idle'); A.sfx('ready', .5, 1.3, this.x); this.squash.kick(3); } return true; } void d; return false;
  }
  protected roam(dt: number, d: number) { const a = Math.abs(d); if (a > 520 || a < 90) this.stalk(dt, d, 210, 240, 90); else { const k = Math.sin(this.t * 1.7 + this.n); this.walk(Math.abs(k) < .35 ? 0 : k > 0 ? 170 : -170, dt, 6); } }
  protected override bow() { super.bow(); if (this.wired) { this.wired = false; this.loose = 1.2; } }
  protected override posture() { return 0; }

  protected pose(dt: number) {
    const A = this.A, f = this.feel, a = this.a, t = this.t, v = this.vx / this.K, w = this.wq, n = Math.sin(a) >= 0 ? 0 : 1, run = clamp(Math.abs(v) / 420), up = this.mode === 'ribalta', low = this.mode === 'scarico', charge = this.mode === 'wind' && this.atk === 'scatto', nip = this.s('nip', 0, 260, 14), flip = this.q('flip', up ? 1 : 0, up ? 9 : 7), Y = -(18 + 3 * Math.sin(t * 9) * run + (charge ? 3 * Math.sin(t * 50) * w : 0) - this.q('cr', this.mode === 'wind' ? 7 : low ? 14 : 0, 12)), pit = this.q('pi', charge ? -.08 : this.mode === 'wind' ? .14 : low ? -.06 : 0, 14) + nip * .016 + .03 * Math.sin(t * 18) * run;
    // a pancia all'aria: ruota attorno al suo centro, le zampette in alto che pedalano
    this.rock.rotation += flip * Math.PI * .96 * this.dir + (up ? .05 * Math.sin(t * 15) : 0); this.rock.position.y -= flip * 10; const mv = (p: V3) => { p.z += nip * 1.4 * (p.y / 92); hinge(p, 0, -40, pit); }; this.sh.set(a, mv, 0, Y);
    this.ears.forEach((e, i) => { const side = i ? n ? 1 : -1 : n ? -1 : 1, p: V3 = { x: side * 40, y: 84, z: 20 }; mv(p); const [x, y] = see(p.x, p.y, p.z, a); e.position.set(x, Y + y); e.rotation = -Math.sign(Math.sin(a) || 1) * (.25 + .5 * run + .5 * flip) + side * .24 * Math.cos(a) + this.s('ear' + i, clamp(-v / 2600, -.4, .4), 200, 7) + .05 * Math.sin(t * 5 + i); }); 
    this.eyes.forEach((e, i) => { const p: V3 = { x: i ? 31 : -31, y: 58, z: 92 }; mv(p); const [x, y, z] = see(p.x, p.y, p.z, a); e.c.visible = z > 4; e.c.position.set(x, Y + y); e.update(dt, { look: this.gaze, lid: low ? .72 : f === 'wind' || f === 'strike' ? .24 : .1, slope: f === 'wind' || f === 'strike' ? .9 : low ? -.7 : 0, pupil: this.wired ? 1 : 1.3, mode: f === 'sleep' ? 'shut' : up || f === 'dizzy' ? 'swirl' : f === 'ouch' ? 'wince' : 'open' }); }); const q: V3 = { x: 0, y: 26, z: 130 }; mv(q); const [nx, ny] = see(q.x, q.y, q.z, a); this.nose.position.set(nx, Y + ny + 1.6 * Math.sin(t * 13)); this.nose.scale.x = Math.abs(this.nose.scale.y) * lerp(1, .74, Math.abs(Math.sin(a)));
    this.led.clear(); if (!this.wired) { const p: V3 = { x: 0, y: 95, z: -20 }; mv(p); const [x, y] = see(p.x, p.y, p.z, a), on = low ? Math.sin(t * 9) > 0 : true; this.led.circle(x, Y + y, 9).fill(0x17151a).circle(x, Y + y, 6).fill(on ? low ? 0xe0503c : 0x8fd08a : 0x3a3036); }
    this.legs.update(dt, charge ? Math.sign(Math.sin(a)) * 900 : up ? 420 : v, a, { up: this.y < A.G - 6 && !up ? 8 : 0 });
    // il cavo: un capo al sedere, l'altro alla torretta nel pavimento
    const g = this.cord, [bx, by] = see(0, 26, -122, a), W = this.world(bx, Y + by), base = !this.wired && !up ? null : W; if (this.loose > 0) this.loose -= dt; const show = (this.wired || this.loose > 0) && !this.depth; g.clear(); this.port.visible = show; this.port.position.set(this.px - this.x, A.G - this.y + 1); this.port.alpha = this.wired ? 1 : clamp(this.loose * 2); if (show) { this.rope.step(Math.min(dt, 1 / 60), this.wired ? base ?? W : null, [this.px, A.G - 10], A.G + 3); g.alpha = this.wired ? 1 : clamp(this.loose * 2); cable(g, spline(this.rope.p.map(([x, y]) => [x - this.x, y - this.y]), 3), 4.6, 0x4a4250, 0xa99fae); }
  }
}
