import { Container, Sprite } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { foes, part } from './art';
import { Beast, clamp, ease, lerp, smooth } from './beast';
import { Arms, Legs, Mouth, Slab, pair } from './parts';

/**
 * CINQUE STELLE: recensisce chi incontra. Lancia tante stelle quante ne ha accese; ogni colpo che prende gliene spegne una,
 * e quando resta a zero si siede e ci rimane male. Poi le stelle si riaccendono, una alla volta.
 */
const VOTI = ['Troppo salto, poca grinta.', 'Ambiente rumoroso.', 'Mi aspettavo di più.', 'Personale scortese.', 'Ci tornerò, purtroppo.', 'Due stelle per il coraggio.', 'Parcheggio scomodo.']; let voto = 0;
export class Stars extends Beast {
  shine = 5; private back = new Container(); private fore = new Container(); private hub = new Container(); private bodyS = new Slab('st-body', 60, 0x5a3d22); private mug = new Container(); private eyes = pair(30, 38, 'green', 0xb98a3c); private mono = part('st-mono', 0, 0, 1); private tache = part('st-tache', 0, 0, .95); private mouth = new Mouth(62, { up: 4, low: 3, fang: 14, lip: 5 }); private legs = new Legs({ hip: 44, h: 78, L: 96, foot: .95, step: 38 }); private arms = new Arms('k-limb2', 'k-claw', 150, .8); private pad = part('st-pad', 0, 0, .95); private crown: { on: Sprite; off: Sprite; k: number }[] = []; private relit = 0; private sent = 0; private sadT = 0;
  constructor(A: Arena, home: number) {
    super(A, home, 62, { w: 50, h: 152 }); this.byes = ['Zero stelle.', 'Lo scriverò.', 'Recensione rimossa.']; for (const e of this.eyes) this.mug.addChild(e.c); this.mug.addChild(this.mono, this.mouth.c, this.tache); this.hub.addChild(this.bodyS.c, this.mug); this.c.addChild(this.back, this.legs.c, this.hub, this.fore); for (let i = 0; i < 5; i++) { const off = part('st-dim', 0, 0, .8), on = part('st-lit', 0, 0, .8); this.c.addChild(off, on); this.crown.push({ on, off, k: 1 }); } this.fore.addChild(this.pad);
    this.moves = {
      recensione: { near: 110, far: 720, wind: .8, T: 1, rest: .8, after: 1.7, can: () => this.shine > 0, on: () => { this.say(VOTI[voto++ % VOTI.length], 1.5); A.sfx('key', .5, 1.2, this.x); }, go: () => { this.sent = 0; this.quota = this.shine; }, run: (_, _q, t) => { if (this.sent < this.quota && t > this.sent * .11) this.hurl(this.sent++); return this.sent < this.quota || t < this.quota * .11 + .25; } },
      cartella: { far: 118, wind: .42, T: .26, rest: .5, after: 1.2, go: () => { this.smack = false; this.vx = this.dir * 200; A.sfx('whoosh', .4, 1.2, this.x); }, run: (_, q) => { if (!this.smack && q > .3 && A.bite(this.x, this.x + this.dir * 118, this.y - 170, this.y, 8, this.x)) { this.smack = true; A.sfx('clap', .6, .9, this.x); } } },
    };
  }
  private quota = 0; private smack = false;
  override frail(b: Blow) { return super.frail(b) * (this.mode === 'giù' ? 1.55 : 1); }
  override struck(n: number, dir: number, b: Blow) { super.struck(n, dir, b); if (this.ko > 0 || b.quiet || this.mode === 'giù') return; if (this.shine > 0) { this.shine--; this.relit = 2.4; const i = this.shine, [x, y] = this.world(...this.spot(i)); this.burst(x, y, 1, ['st-dim'], [], .3); this.A.sfx('glass', .4, 1.4 - i * .1, x); this.A.word('−1', x, y - 20, { size: 30, color: 0xe8b34c, ui: true, T: .6 }); } if (!this.shine) { this.go('giù'); this.sadT = 3.2; this.vx = 0; this.say('…zero?', 1.4); this.A.sfx('no', .6, .8, this.x); } }
  private spot(i: number): [number, number] { const s = i - 2, r = this.mode === 'wind' ? 1.12 : 1; return [s * 62 * Math.cos(this.a) * r + Math.sin(this.a) * 20, -(404 - s * s * 11) * r - 6 * Math.sin(this.t * 2.4 + i)]; }
  /** una stella alla volta, a ventaglio: rimbalza una volta sui muri */
  private hurl(i: number) {
    const A = this.A, p = this.prey, k = this.shine - 1; if (k < 0) return; this.shine--; this.relit = 1.1; const [x, y] = this.world(...this.spot(k)), n = this.quota, sp = (i - (n - 1) / 2) * .13, an = Math.atan2(p.y - 100 - y, p.x + (this.has('lure') ? 0 : A.me.vx * .16) - x) + sp, c = new Container(), s = part('st-lit', 0, 0, .27); c.addChild(s); A.sfx('chime', .35, .9 + i * .14, x); A.sfx('whoosh', .2, 1.5, x); this.jolt('arm', 9);
    A.shoot({ x, y, vx: Math.cos(an) * 610, vy: Math.sin(an) * 610, r: 13, dmg: 6, life: 2.2, bounce: 1, spin: this.dir * 13, c, from: this, wild: this.has('drunk'), blow: { kind: 'light', kx: 180 }, end: q => A.fx.sparks(q.x, q.y, 5, 0xffd98a, .6) }); A.smear(() => c.destroyed ? null : { x: c.x, y: c.y }, 2.2, { w: 9, tint: 0xe8b34c, life: .09 });
  }
  protected override extra(dt: number) {
    if (this.mode === 'giù') { this.walk(0, dt); this.sadT -= dt; if (this.sadT < 0) { this.shine = 1; this.relit = .4; this.go('idle'); this.wait = 1.4; this.A.sfx('chime', .5, 1.2, this.x); this.squash.kick(2.4); } return true; }
    if (this.shine < 5 && this.mode !== 'strike') { this.relit -= dt * this.pace; if (this.relit < 0) { this.shine++; this.relit = .75; const [x, y] = this.world(...this.spot(this.shine - 1)); this.A.sfx('tick', .4, 1.2 + this.shine * .1, x); this.A.fx.sparks(x, y, 4, 0xffd98a, .4); } } return false;
  }
  protected roam(dt: number, d: number) { this.stalk(dt, d, 70, 330, 220); }

  protected pose(dt: number) {
    const f = this.feel, a = this.a, t = this.t, v = this.vx / this.K, w = this.wq, s = this.sq, sad = this.q('sad', this.mode === 'giù' || f === 'bye' ? 1 : 0, 9), hit = f === 'ouch', smack = this.atk === 'cartella', walk = clamp(Math.abs(v) / 120), dr = this.dir;
    const bob = Math.abs(Math.sin(this.legs.ph * 6.283)) * 9 * walk + Math.sin(t * 2) * 3, sit = 62 * sad, Y = -(78 + 128) - bob + sit; this.hub.position.set(this.q('hx', smack && this.mode === 'strike' ? dr * 30 : 0, 20), Y); this.hub.rotation = this.q('rot', (this.mode === 'wind' ? -.13 * w : this.mode === 'strike' ? (smack ? .2 : .06 * Math.sin(t * 40)) : 0) * dr + clamp(v / 1500, -.09, .09) + sad * .1 * dr, 16); this.bodyS.set(a);
    this.mug.position.set(Math.sin(a) * 56, 6); this.mug.scale.x = lerp(1, Math.cos(a), .8); const g = this.gaze; this.eyes.forEach((e, i) => { e.c.position.set((i ? 34 : -36), -26); e.update(dt, { look: sad > .5 ? [0, .9] : g, lid: sad > .5 ? .5 : i ? .16 : .42, slope: sad > .5 ? -.9 : f === 'wind' || f === 'strike' ? .8 : .25, mode: f === 'sleep' ? 'shut' : f === 'dizzy' ? 'swirl' : hit ? 'wince' : 'open' }); }); this.mono.position.set(34, -26); this.mono.rotation = this.s('mono', clamp(-v / 1400, -.2, .2), 120, 5); this.mono.y = -26 + 60 * smooth(sad * 2 - 1);
    this.tache.position.set(0, 26); this.tache.rotation = .05 * Math.sin(t * 9) * (this.mode === 'wind' ? 1 : .2); this.mouth.c.position.set(0, 48); this.mouth.set(dt, this.mode === 'wind' ? 14 + 8 * Math.abs(Math.sin(t * 16)) : this.mode === 'strike' ? 26 : hit ? 18 : sad > .5 ? 6 : 2, { smile: sad > .5 ? -1 : this.mode === 'strike' ? .6 : -.25 });
    this.legs.update(dt, v, a, { y: bob * .5 - sit * .9, up: this.y < this.A.G - 6 ? 16 : 0, wide: 1 + sad * .9 }); const T = this.turn * Math.PI / 180, sh = { x: 96, y: 0, Y: Y + 6 }, sw = Math.sin(this.legs.ph * 6.283) * 20 * walk, arm = this.s('arm', 0, 200, 14);
    if (this.mode === 'wind' && smack) this.arms.update(dt, a, T, sh, { f: -60, o: 20, u: 120, r: 120 }, { f: 40, o: 20, u: 20 }, 20); else if (this.mode === 'strike' && smack) this.arms.update(dt, a, T, sh, { f: lerp(-40, 150, ease.out3(s * 3)), o: 0, u: lerp(120, -20, ease.out3(s * 3)), r: -20 }, { f: -30, o: 20, u: -40 }, 60);
    else if (this.mode === 'wind') this.arms.update(dt, a, T, sh, { f: 70, o: 30, u: -58, r: 20 }, { f: 30, o: 14, u: 130 + 12 * Math.sin(t * 20), r: 80 }, 18); else if (this.mode === 'strike') this.arms.update(dt, a, T, sh, { f: 70, o: 30, u: -58, r: 20 }, { f: 110 + arm * 4, o: 0, u: 40 - arm * 4, r: 10 }, 30);
    else if (sad > .5) this.arms.update(dt, a, T, sh, { f: 20, o: -10, u: 46, r: 100 }, { f: 40, o: -10, u: 46, r: 100 }, 9); else this.arms.update(dt, a, T, sh, { f: 74, o: 26, u: -64 + 4 * Math.sin(t * 3), r: 10 }, { f: 20 - sw, o: 26, u: -80 }, 12);
    this.sides(this.arms.L.c, this.arms.R.c, this.fore, this.back); this.fore.setChildIndex(this.pad, this.fore.children.length - 1); const [px, py] = this.arms.near; this.pad.position.set(px + dr * 12, py + 4); this.pad.rotation = this.q('pad', (smack && this.mode === 'strike' ? 1.1 : smack && this.mode === 'wind' ? -.7 : .1) * dr, 22); this.pad.visible = sad < .5;
    this.crown.forEach((c, i) => { const [x, y] = this.spot(i), on = i < this.shine; c.k = lerp(c.k, on ? 1 : 0, 1 - Math.exp(-(on ? 16 : 30) * dt)); const r = this.mode === 'wind' && !smack ? .12 * Math.sin(t * 22 + i) : .08 * Math.sin(t * 1.6 + i), dy = sad * 40; for (const q of [c.on, c.off]) { q.position.set(x, y + dy); q.rotation = r; } const z = .8 * (.6 + .4 * ease.outBack(clamp(c.k), 2.2)) / foes().size('st-lit').s; c.on.visible = c.k > .05; c.on.alpha = clamp(c.k * 1.4); c.on.scale.set(z); c.off.visible = c.k < .98; }); 
  }
}
