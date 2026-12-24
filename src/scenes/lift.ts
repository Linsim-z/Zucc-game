import { Container, Graphics, Sprite } from 'pixi.js';
import { Actor, Cmd, NO_CMD } from '../characters/actor';
import { game } from '../engine/app';
import { clamp, ease, lerp, noise1, smooth } from '../engine/math';
import { Tweens } from '../engine/tween';
import { halo } from '../fx/ambient';
import type { Props } from '../fx/diorama';
import { COL } from '../ui/ui';

/** Che cosa deve saper fare una scena per far salire qualcuno: imporgli i comandi e portare l'ascensore davanti a lui */
export interface Rider { me: Actor; drive(f: (() => Cmd) | null): void; over(v: boolean): void }
const LAMPS = [-180, 180];

/**
 * ASCENSORE DI SCENA: porte, lancetta, luce che esce. È lo stesso in atrio e a ogni piano. Il fondo della cabina (`elevBack`)
 * sta nell'elenco della scena; qui ci sono le parti che si muovono, e i due gesti: salire a bordo (`board`) e scendere (`leave`).
 */
export class Lift {
  readonly c = new Container(); /** porte: 0 chiuse, 1 aperte */ q = 0; /** quanto trema mentre viaggia */ shake = 0; /** quanto è dentro chi è salito */ dim = 0;
  private l: Sprite; private r: Sprite; private needle = new Graphics(); private glow: Sprite; private tw = new Tweens(); private rider: Actor | null = null; private t = 0;
  /** `floor`: piano segnato dalla lancetta; `rise`: di quanto sale, in pixel, chi mette i piedi in cabina */
  constructor(P: Props, arch: number[], readonly x: number, readonly y: number, public floor = 0, private rise = 9) {
    const at = (n: string) => P.sprite(n, x, y), mask = new Graphics().poly(arch.map((v, i) => v + (i % 2 ? y : x))).fill(0xffffff), doors = new Container(); this.glow = halo(x, y - 190, 330, 0xffcf8a, .16); this.l = at('elevDoor'); this.r = at('elevDoor'); this.r.scale.x *= -1; doors.addChild(this.l, this.r); doors.mask = mask;
    this.needle.poly([-4.5, 0, 0, -56, 4.5, 0]).fill(COL.red).circle(0, 0, 7).fill(COL.ink); this.needle.position.set(x, y - 430); this.c.addChild(mask, doors, at('elevFrame'), this.needle, this.glow, ...LAMPS.map(v => halo(x + v, y - 102, 120, 0xffc777, .5)));
  }
  get inside() { return !!this.rider; }
  update(dt: number) {
    this.tw.update(dt); this.t += dt; const t = this.t, s = this.shake, m = this.rider; this.c.x = s * noise1(t * 22, 1) * 2.2; if (m) m.view.x += this.c.x; this.l.x = this.x - 121 * this.q; this.r.x = this.x + 121 * this.q; this.glow.alpha = .14 + .1 * this.q + .02 * noise1(t * 2, 9);
    this.needle.rotation = -Math.PI / 2 + (this.floor + .5) / 9 * Math.PI + .02 * Math.sin(t * 9) * (.3 + s);
  }
  async doors(to: number) { game.audio.play('doors', .8); const from = this.q; await this.tw.run(.62, q => { this.q = lerp(from, to, ease.io3(q)); }); if (!to) { game.audio.play('doorsEnd', .6); game.shake(.2); } }
  /** chi entra si allontana di un passo: un po' più piccolo, un po' più in alto, un po' più in ombra */
  private depth(m: Actor, q: number) { m.setScale(.68 * lerp(1, .93, q)); m.body.position.y = 0; m.view.pivot.y = this.rise * q; this.dim = q; }
  /** aspetta che succeda qualcosa, ma non più di T secondi */
  private async until(T: number, ok: () => boolean) { const end = game.T + T; while (game.T < end && !ok()) await game.wait(0); }

  /** si aprono le porte, chi si comanda entra, si richiudono */
  async board(r: Rider) {
    const m = r.me; r.drive(() => NO_CMD); game.audio.play('ding'); await game.wait(.35); await this.doors(1); r.drive(() => ({ ...NO_CMD, x: Math.abs(m.x - this.x) < 14 ? 0 : Math.sign(this.x - m.x) * .62 })); await this.until(4, () => Math.abs(m.x - this.x) <= 16); r.drive(() => NO_CMD); await game.wait(.2);
    this.rider = m; await this.tw.run(.4, q => this.depth(m, q)); r.over(true); await this.doors(0); await game.wait(.25);
  }
  /** già dentro, a porte chiuse: è così che si arriva a un piano */
  stow(r: Rider) { this.rider = r.me; r.me.setPos(this.x, r.me.y); this.depth(r.me, 1); r.over(true); r.drive(() => NO_CMD); }
  /** si aprono le porte e chi si comanda esce, due passi verso d */
  async leave(r: Rider, d = -1) {
    const m = r.me; await this.doors(1); r.over(false); m.face(d); await this.tw.run(.35, q => this.depth(m, 1 - q)); this.rider = null; m.view.pivot.y = 0; r.drive(() => ({ ...NO_CMD, x: d * .6 })); await game.wait(.55); r.drive(null); await this.doors(0);
  }
  /** viaggio: la cabina trema e la lancetta va da un piano all'altro; `veil` riceve quanto è buio */
  async travel(to: number, veil: (q: number) => void, T = 2) { const from = this.floor; game.audio.play('lift'); this.shake = 1; await Promise.all([this.tw.run(T, q => { this.floor = lerp(from, to, smooth(q)); }), this.tw.run(T * .85, q => veil(smooth(clamp(q * 1.6 - .5))))]); this.shake = 0; game.audio.play('ding', .9, 0, 1.12); }
}
