import { Container, Graphics, Sprite } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { part } from './art';
import { Beast, clamp, damp, smooth } from './beast';
import type { P } from './parts';

/**
 * FOGLIO DI CALCOLO: sedici celle in formazione che marciano a scatti, scendono di una riga a ogni bordo e sparano errori. Come
 * in una vecchia sala giochi: meno ne restano, più corrono. Ogni tanto si ordinano dalla A alla Z, cioè vi cadono in testa
 * una dopo l'altra; poi tornano in fila a piedi, e lì si possono prendere.
 */
interface Cell { c: Container; box: Sprite; eyes: Record<string, Sprite>; legs: Sprite[]; i: number; row: number; col: number; x: number; y: number; vy: number; on: boolean; mad: number; rate: number; down: number; r: number }
const DX = 160, DY = 97, NOTE = [1, .89, .79, .75];
export class Cells extends Beast {
  protected override K = .42; private L: Cell[] = []; private stepT = .5; private beatN = 0; private side = 1; private fx = 0; private fy = 0; private shots: Cell[] = []; private order: Cell[] = []; private fallN = 0; private cx0 = 0; private low0 = 0; private aimG = new Graphics();
  constructor(A: Arena, home: number) {
    super(A, home, 104, { w: 122, h: 158 }); this.air = 285; this.y = A.G - 285; this.grounded = false; this.byes = ['Totale: zero.', 'Salvato senza modifiche.']; this.side = this.n % 2 ? 1 : -1; this.fx = home; this.fy = 285; this.view.addChildAt(this.aimG, 1);
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) { const i = this.L.length, c = new Container(), box = part(row ? 'cl-' + ((row - 1) * 4 + col) : 'cl-h' + col), eyes: Record<string, Sprite> = {}; const legs = [part('cl-l0', 0, row ? 42 : 28), part('cl-l1', 0, row ? 42 : 28)]; c.addChild(...legs, box); for (const k of ['open', 'shut', 'mad', 'ouch']) { eyes[k] = part('cl-e-' + k, 0, row ? -14 : -2, row ? .92 : .5); eyes[k].visible = false; if (row) c.addChild(eyes[k]); } this.c.addChild(c); const [x, y] = this.slot(row, col); this.L.push({ c, box, eyes, legs, i, row, col, x: x * this.K, y: y * this.K, vy: 0, on: true, mad: 0, rate: 30 - i * 1.1, down: 0, r: 0 }); }
    this.moves = {
      errore: { far: 9999, wind: .55, T: .5, rest: .25, after: 1.15, odds: 3, on: () => { const p = this.prey, L = this.bottoms().sort((a, b) => Math.abs(this.x + a.x - p.x) - Math.abs(this.x + b.x - p.x)); this.shots = L.slice(0, this.alive0 < 7 ? 3 : 2); for (const c of this.shots) c.mad = 1.1; A.sfx('blip', .4, .6, this.x); }, go: () => this.shots.forEach((c, i) => A.later(i * .16, () => { if (this.ko <= 0 && c.on) this.err(c, i); })) },
      ordina: { far: 700, wind: 1.05, T: 3.2, rest: 1.7, after: 1.5, can: () => this.alive0 > 4, on: () => this.sortUp(), go: () => { this.fallN = 0; }, run: (_, _q, t) => this.sortRun(t), end: () => { this.gather(); } },
    };
  }
  private get alive0() { return this.L.filter(c => c.on).length; }
  private slot(row: number, col: number): P { return [(col - 1.5) * DX, -(350 - row * DY) + (row ? 0 : 12)]; }
  private bottoms() { return [0, 1, 2, 3].map(k => this.L.filter(c => c.on && c.col === k && c.row).pop()).filter((c): c is Cell => !!c); }
  override struck(n: number, dir: number, b: Blow) {
    super.struck(n, dir, b); const keep = Math.max(this.ko > 0 ? 0 : 1, Math.ceil(clamp(this.hp / this.max) * 16)), me = this.A.me; let L = this.L.filter(c => c.on); while (L.length > keep) { const near = (c: Cell) => Math.abs(this.x + c.x - me.x) + (3 - c.row) * 60 + (c.row ? 0 : 500), o = L.reduce((p, q) => near(q) < near(p) ? q : p); this.pop(o, dir); L = L.filter(c => c !== o); } for (const c of L) c.mad = Math.max(c.mad, .01);
  }
  /** una cella salta via, con le gambe all'aria */
  private pop(c: Cell, dir: number) { c.on = false; c.c.visible = false; const A = this.A, s = new Container(), k = this.K * this.scale; s.addChild(part(c.row ? 'cl-' + ((c.row - 1) * 4 + c.col) : 'cl-h' + c.col)); if (c.row) s.addChild(part('cl-e-ouch', 0, -14, .92)); s.addChild(part('cl-l0', 0, c.row ? 42 : 28)); let x = this.x + c.x, y = this.y + c.y, vx = dir * A.rnd(160, 380), vy = A.rnd(-520, -260), r = 0; const w = dir * A.rnd(5, 11); A.sfx('pop', .35, A.rnd(.9, 1.4), x); s.scale.set(k); A.add(s, 'front', (dt, t) => { vy += 1700 * dt; x += vx * dt; y += vy * dt; r += w * dt; if (y > A.G - 14 && vy > 0) { y = A.G - 14; vy *= -.4; vx *= .6; } s.position.set(x, y); s.rotation = r; s.alpha = clamp((1.1 - t) / .3); return t < 1.1; }); }
  private err(c: Cell, i: number) { const A = this.A, x = this.x + c.x, y = this.y + c.y + 20, s = new Container(); s.addChild(part('cl-x' + (this.n + i + this.beatN) % 3, 0, 0, .5)); A.sfx('buzz', .3, 1.4, x); c.mad = .3; A.shoot({ x, y, vx: clamp((this.prey.x - x) * .8, -130, 130), vy: 330, g: 260, r: 16, dmg: 7, life: 3, c: s, from: this, wild: this.has('drunk'), blow: { kind: 'spark', kx: 120 }, end: q => A.fx.sparks(q.x, q.y, 6, 0xe0683c, .7), up: q => { s.rotation = .12 * Math.sin(q.t * 30); } }); }

  // ---------------------------------------------------------------- dalla A alla Z
  private sortUp() { const A = this.A; this.order = this.L.filter(c => c.on).sort((a, b) => a.col - b.col || a.row - b.row); this.cx0 = this.prey.x; this.say('Ordina dalla A alla Z.', 1.2); A.sfx('flip', .5, 1.4, this.x); this.low0 = 0; this.order.forEach((c, i) => { c.mad = 3; c.vy = 0; c.down = 0; c.rate = 9 - (i % 4); }); }
  private homeOf(i: number): P { const n = this.order.length, [l, r] = this.A.bounds; return [clamp(this.cx0 + (i - (n - 1) / 2) * 67, l + 40, r - 40) - this.x, this.A.G - 470 - this.y]; }
  private sortRun(t: number) {
    const n = this.order.length; while (this.fallN < n && t > this.fallN * .115) { const c = this.order[this.fallN++]; c.down = 1; c.vy = 160; }
    return this.order.some(c => c.on && c.down < 2) || t < n * .115 + .2 ? undefined : false;
  }
  /** tornano in fila sul pavimento, a piedi */
  private gather() { this.low0 = 1; const live = this.order.filter(c => c.on), mid = live.length ? live.reduce((s, c) => s + c.x, 0) / live.length : 0; for (const c of this.L) c.x -= mid; this.x += mid; this.fx = this.x; this.fy = 26; this.air = 26; const dy = this.y - (this.A.G - 26); for (const c of this.L) c.y += dy; this.y = this.A.G - 26; for (const c of this.L) { c.down = 0; c.mad = 0; c.rate = 7; } }

  protected override extra() { if (this.mode === 'idle' && this.low0 && this.mt > .05) { this.low0 = 0; this.fy = 285; for (const c of this.L) c.rate = 30 - c.i * 1.1; this.A.sfx('flip', .4, 1.1, this.x); } return false; }
  /** a scatti, avanti e indietro sopra chi si comanda: un passo di lato, e a ogni svolta una riga più in basso. Da lontano ha il passo lungo */
  protected roam(dt: number) {
    const A = this.A, n = this.alive0, [l, r] = A.bounds, T = .1 + .028 * n, X = this.prey.x; this.stepT -= dt * this.pace; this.air = damp(this.air!, this.fy, 5, dt); if (this.stepT > 0) return; this.stepT = T; this.beatN++; A.sfx('tock', .22, NOTE[this.beatN % 4] * .6, this.x); this.fx += this.side * (Math.abs(X - this.fx) > 420 ? 66 : 38); if (this.fx > Math.min(r - this.w - 8, X + 210) && this.side > 0 || this.fx < Math.max(l + this.w + 8, X - 210) && this.side < 0) { this.side *= -1; this.fy = this.fy < 150 ? 285 : this.fy - 40; }
  }
  protected override free() { if ((this.mode === 'strike' || this.mode === 'wind') && this.atk === 'ordina') { this.airX = this.cx0; this.airV = 1100; } else { this.airX = this.fx; this.airV = 700; } }
  protected override leave(dt: number) { const A = this.A; if (this.mt < .02) this.view.parent?.setChildIndex(this.view, 0); for (const c of this.L) { if (!c.on) continue; c.vy += 1800 * dt; c.y += c.vy * dt; const g = A.G - this.y - 15; if (c.y > g) { c.y = g; c.vy = 0; } } if (this.mt > .7 && !this.byeD) { this.byeD = true; this.say(this.byes[this.n % 2], 1.6); } if (this.mt > 1.1) { const q = clamp((this.mt - 1.1) / 1.4); for (const c of this.L) c.x += (c.col < 2 ? -1 : 1) * 150 * dt; this.view.alpha = 1 - smooth((q - .6) / .4); if (q >= 1) A.remove(this); } }
  private byeD = false; protected override gone_(dir: number) { this.vx = 0; this.glide = false; const L = this.L.filter(c => !c.on).slice(-5); for (const c of L) { c.on = true; c.c.visible = true; c.vy = -300 - 40 * c.i; } void dir; this.A.sfx('no', .4, .7, this.x); }

  protected pose(dt: number) {
    const f = this.feel, t = this.t, sortW = this.mode === 'wind' && this.atk === 'ordina', sortS = this.mode === 'strike' && this.atk === 'ordina', tired = this.mode === 'rest' && this.atk === 'ordina', g = this.aimG, A = this.A; g.clear(); this.h = tired ? 178 : 158; this.quiet = sortW;
    for (const c of this.L) {
      if (!c.on) continue; const [sx, sy] = this.slot(c.row, c.col), j = this.order.indexOf(c); let tx = sx * this.K, ty = sy * this.K; if (this.ko <= 0) {
        if ((sortW || sortS) && j >= 0) { const [hx, hy] = this.homeOf(j); if (c.down === 0) { const q = sortW ? smooth(clamp(this.mt * 1.5 - j * .03)) : 1; tx = tx + (hx - tx) * q; ty = ty + (hy - ty) * q; c.x = damp(c.x, tx, 12, dt); c.y = damp(c.y, ty, 12, dt); if (sortW && this.mt > .45 || sortS) { const X = c.x, G = A.G - this.y; g.moveTo(X, c.y + 22).lineTo(X, G).stroke({ color: 0xe0683c, width: 2, alpha: .28 }).ellipse(X, G, 26, 5).fill({ color: 0xe0683c, alpha: .3 }); } } else if (c.down === 1) { c.vy += 5200 * dt; c.y += c.vy * dt; const G = A.G - this.y - 15; if (dt > 0 && A.bite(this.x + c.x - 27, this.x + c.x + 27, this.y + c.y - 22, this.y + c.y + 20, 8, this.x + c.x, { kx: 150 })) c.vy *= .6; if (c.y >= G) { c.y = G; c.down = 2; c.vy = 0; c.r = A.rnd(-.2, .2); A.sfx('land', .3, A.rnd(1.1, 1.6), this.x + c.x); A.fx.dust(this.x + c.x, A.G, 0, 2, .7); } } }
        else { c.x = damp(c.x, tx, c.rate, dt); c.y = damp(c.y, ty, c.rate, dt); }
      }
      if (c.mad > 0) c.mad -= dt; const walk = this.mode === 'idle' || this.mode === 'rest' && this.mt < .7 || this.ko > 0, k = walk ? Math.floor(this.mode === 'idle' ? this.beatN + c.row : t * 12) % 2 : c.down === 1 ? Math.floor(t * 24) % 2 : 0, e = f === 'ouch' ? 'ouch' : f === 'sleep' || f === 'dizzy' || tired && this.mt > .5 || c.down === 2 && !tired ? 'shut' : c.mad > .02 ? 'mad' : 'open', jig = c.mad > .3 && this.mode === 'wind' && !sortW ? Math.sin(t * 60 + c.i) * 5 : 0; c.r = damp(c.r, 0, 8, dt); c.c.position.set((c.x / this.K) + jig, c.y / this.K + (k ? -4 : 0) + (tired ? 5 * Math.sin(t * 5 + c.i) : 0)); c.c.rotation = c.r + (f === 'dance' ? .2 * Math.sin(t * 9 + c.i) : 0) + (c.down === 1 ? .1 * Math.sin(t * 30) : 0); c.c.scale.set(1, c.down === 1 ? 1.12 : 1); c.legs[0].visible = !k; c.legs[1].visible = !!k; for (const n in c.eyes) c.eyes[n].visible = n === e; if (c.row) { const G = this.gaze; c.eyes.open.x = G[0] * 5; } c.box.tint = c.mad > .3 && !sortW && !sortS && Math.floor(t * 14) % 2 ? 0xffb09a : 0xffffff;
    }
    this.c.position.set(0, 0);
  }
}
