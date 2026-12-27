import { Container, Graphics } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { Foe } from '../combat/foe';
import { clamp, damp, ease, lerp, smooth } from '../engine/math';
import { game } from '../engine/app';
import { UI, txt } from '../ui/ui';

/**
 * CHI ABITA I PIANI. Quello che un nemico aggiunge al bersaglio comune (combat/foe.ts): decide, si volta, attacca a turno
 * e quando non ce la fa più se ne va. Nessuno muore: `out` è l'uscita di scena, e mentre dura non è più un bersaglio.
 *
 * `mode` e `mt` (da quanto dura) sono la macchina a stati; ogni creatura scrive `think` (che cosa fa quando è padrona di
 * sé), `leave` (come se ne va) e `draw`.
 */
export abstract class Mob extends Foe {
  mode = 'idle'; mt = 0; /** da che parte guarda, e la stessa cosa in modo graduale (−1..1): passa sempre di fronte */ dir = -1; yaw = -1;
  /** fretta: 1 = normale. La Priorità Alta la alza a chi le sta vicino */ pace = 1; hot = 0;
  /** colpi sotto questa soglia non interrompono quello che sta facendo */ poise = 0;
  /** secondi prima di poter riattaccare */ wait: number; protected rest = 1.6;
  constructor(A: Arena, home: number, max: number) { super(A, home, max); this.wait = .5 + (this.n % 4) * .35; }
  protected go(m: string) { this.mode = m; this.mt = 0; }
  get out() { return this.ko > 0; }
  override get striking() { return this.alive && (this.mode === 'wind' || this.mode === 'strike'); }
  /** colpito mentre preparava l'attacco: lo perde */
  protected override interrupt() { if (this.mode === 'wind' || this.mode === 'strike') { this.fumble(); this.go('idle'); this.wait = Math.max(this.wait, .9); } }
  protected fumble() {}
  override bar(g: Graphics) { if (this.ko <= 0) super.bar(g); }
  override struck(n: number, dir: number, b: Blow) { if (this.mode === 'doze') this.wake(); super.struck(n, dir, b); if (this.ko <= 0 && n >= this.poise && !b.quiet) this.interrupt(); }
  /** si accorge di chi arriva */ wake() { this.go('idle'); }
  protected fall(dir: number) { this.hp = 0; this.ko = 99; this.lean = dir; this.st.clear(); this.held = false; for (const c of this.gear.removeChildren()) c.destroy({ children: true }); this.A.kos++; this.go('out'); this.gone_(dir); }
  /** l'istante in cui cede */ protected gone_(_dir: number) {}
  protected abstract leave(dt: number): void;
  /** torna al suo posto, in fondo alla sala: passa dietro agli altri, si allontana e sbiadisce nella foschia */
  protected depth = 0; protected away(dt: number, v = 150, T = 1.9) {
    const A = this.A; if (!this.depth) { const [l, r] = A.bounds; this.dir = this.x - l < r - this.x ? -1 : 1; if (Math.abs(A.me.x - this.x) < 260) this.dir = Math.sign(this.x - A.me.x) || 1; this.depth = .001; this.view.parent?.setChildIndex(this.view, 0); }
    this.depth = Math.min(1, this.depth + dt / T); this.vx = 0; this.x += this.dir * v * dt * smooth(this.depth * 6) * (1 - .3 * this.depth); if (this.depth >= 1) A.remove(this);
  }
  /** il contrario: esce dalla foschia in fondo alla sala e viene avanti, un passo alla volta, fino ad arrivare in `x` */
  arrive(dir = Math.sign(this.A.me.x - this.x) || -1) { this.coming = true; this.depth = 1; this.dir = this.yaw = dir; this.x -= dir * 118; if (this.mode === 'doze') this.go('idle'); this.view.parent?.setChildIndex(this.view, 0); return this; }
  private approach(dt: number) { this.clocks(dt); this.mt += dt; this.depth = Math.max(0, this.depth - dt / 1.2); this.vx = this.dir * 108; this.x += this.vx * dt * (1 - .2 * this.depth); if (!this.depth) { this.coming = false; this.wait = Math.max(this.wait, .45); } }
  /** colore e trasparenza di chi si allontana; restituisce quanto è rimpicciolito */
  protected mist(c: Container) { const q = smooth(this.depth); this.view.alpha = 1 - smooth((this.depth - .62) / .38); if (this.depth) { c.tint = [255, 255, 255].reduce((s, v, i) => s | Math.round(lerp(v, [104, 122, 128][i], q)) << (16 - i * 8), 0); this.shadow.alpha *= 1 - this.depth; } return 1 - .2 * q; }
  /** freccette rosse che salgono: qualcuno gli ha messo fretta */
  protected rushMarks(g: Graphics, y: number) { const T = this.t; for (let i = 0; i < 3; i++) { const q = (T * 2.1 + i * .33) % 1, x = -30 + i * 30, yy = y + 40 - q * 34; g.poly([x - 5, yy, x, yy - 15, x + 5, yy, x, yy - 4]).fill({ color: 0xe0683c, alpha: .9 * (1 - q) }); } }
  /** colore del corpo: lampo del colpo, bruciatura, fretta */
  protected get dye() { return this.lit ? 0xffd9a0 : this.has('burn') ? 0xffb27a : this.hot > 0 ? 0xffd0c4 : 0xffffff; }
  /** scossa del corpo durante il fermo immagine */
  protected shiver(frozen: boolean) { if (frozen && this.flash > .2) this.body.position.set((Math.random() - .5) * 9, (Math.random() - .5) * 4); else this.body.position.set(0, 0); }
  protected abstract think(dt: number): void;
  /** inclinazione che si dà da solo, in gradi */ protected posture() { return 0; }

  step(dt: number) {
    if (this.coming) { this.approach(dt); return; } if (this.hot > 0) this.hot -= dt; this.pace = damp(this.pace, this.hot > 0 ? 1.45 : 1, 5, dt); this.clocks(dt); this.mt += dt; if (this.ko > 0) { this.ko = 99; this.leave(dt); return; } if (this.gone) return;
    this.wait -= dt * this.pace; this.fly(dt); if (!this.busy && this.hurtT <= .12) this.think(dt); else if (this.grounded && !this.held) this.vx = damp(this.vx, 0, 3, dt); this.crowd(dt);
    this.yaw = damp(this.yaw, this.dir, 13, dt); if (Math.abs(this.yaw - this.dir) < .02) this.yaw = this.dir; this.tilt.step(this.sway(dt) + (this.busy ? 0 : this.posture()), dt);
  }
  /** non stanno mai uno dentro l'altro */
  protected crowd(dt: number) { if (this.small || !this.grounded || this.held) return; for (const o of this.A.foes) if (o !== this && o.alive && !o.small && o.grounded && Math.abs(o.y - this.y) < 40) { const d = this.x - o.x, m = (this.w + o.w) * .86, a = Math.abs(d); if (a < m) this.x += (Math.sign(d) || (this.n > o.n ? 1 : -1)) * (m - a) * Math.min(1, dt * 3); } }
  /** dove sta chi si comanda (o chi l'ha ingannato), e quanto dista */
  protected get prey() { return this.A.target(this); }
  /** gira verso x */ protected face(x: number) { const d = x - this.x; if (Math.abs(d) > 24) this.dir = d > 0 ? 1 : -1; }
  /** cammina a velocità v (con segno) */ protected walk(v: number, dt: number, k = 9) { if (this.grounded) this.vx = damp(this.vx, v * this.pace, k, dt); }

  // ------------------------------------------------------------ voce
  private talk: { c: Container; t: number; T: number; /** chi ha cominciato prima */ n: number; x: number; y: number; w: number; h: number } | null = null; private static turns = 0;
  /** poche parole sopra la testa. Se lì sta già parlando qualcun altro, il fumetto si mette sopra al suo */
  say(s: string, T = 1.7, o: { size?: number; color?: number } = {}) {
    if (this.talk) { this.talk.t = 99; } const c = new Container(), t = txt(s, { size: (o.size ?? 27) * clamp(game.ui, 1, 1.25), font: UI, color: o.color ?? 0x2b2429, anchor: [.5, .5] }), w = t.width / 2 + 17, h = t.height / 2 + 9, g = new Graphics(); g.poly([-w, -h + 3, w - 5, -h, w, h - 4, 12, h, 2, h + 15, -8, h, -w + 4, h - 1]).fill(this.A.bubble).poly([-w, -h + 3, w - 5, -h, w, h - 4, 12, h, 2, h + 15, -8, h, -w + 4, h - 1]).stroke({ color: 0x17151a, width: 3 }); c.addChild(g, t); const me = { c, t: 0, T, n: ++Mob.turns, x: 0, y: 0, w, h }; let y = 0; this.talk = me;
    this.A.add(c, 'front', (dt, u) => { me.t = Math.max(me.t, u); if (me.t >= T || c.destroyed) return false; const p = u < .16 ? ease.outBack(u / .16, 2.4) : 1; c.scale.set(p); c.alpha = clamp((T - me.t) / .22) * this.view.alpha; const v = this.A.view, X = clamp(this.mouthX, v.x + w + 20, v.x + v.w - w - 20), m = this.A.me; let to = this.mouthY - h - 20;
      const over = (x: number, top: number, low: number, half: number) => { if (Math.abs(x - X) < half + w + 6 && to + h + 15 > top && to - h < low) to = top - h - 15; }; if (this.A.kit.cast?.i === 5) over(m.x, m.y - 300, m.y - 220, 78); // «Liberati!» deve restare leggibile
      const near = this.A.foes.flatMap(f => f instanceof Mob && f.talk && f.talk.n < me.n && f.talk.t < f.talk.T ? [f.talk] : []).sort((a, b) => b.y - a.y); for (const q of near) over(q.x, q.y - q.h, q.y + q.h, q.w);
      y = u ? damp(y, to, 16, dt) : to; me.x = X; me.y = y; c.position.set(X, y); return true; });
  }
  /** smette di parlare */ protected quit() { const q = this.talk; if (q) q.t = Math.max(q.t, q.T - .15); }
  /** da dove escono le parole */ protected get mouthX() { return this.x; } protected get mouthY() { return this.y - this.h * this.scale - 14; }
}
