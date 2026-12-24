import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { clamp, ease, lerp } from '../engine/math';
import { COL, txt } from './ui';

/** Gradi della lancetta per ogni piano: i numeri stanno sul quadrante ogni 22 gradi (tools/art/kit/frames.mjs). La sala formazione è un ammezzato, fra T e 1 */
const FLOORS = ['T', '1', '2', '3', '4', '5', '?'], degrees = (l: string) => (l === 'F' ? .5 : Math.max(0, FLOORS.indexOf(l))) * 22 - 66;

/** Le porte dell'ascensore: si chiudono fra una scena e l'altra. */
export class Doors {
  readonly c = new Container(); private l: Sprite; private r: Sprite; private dial = new Container(); private hand = new Graphics(); private label = txt('', { size: 46, bold: true, color: COL.ink, anchor: [.5, .5], spacing: 2 });
  private q = 0; private goal = 0; private resolve: (() => void) | null = null; private t = 0; private W = 1920; private from = 0; private T = .5;
  onSlam: () => void = () => {};
  constructor(door: Texture, dial: Texture) {
    this.l = new Sprite(door); this.l.anchor.set(1, 0); this.r = new Sprite(door); this.r.anchor.set(1, 0); this.r.scale.x = -1; const d = new Sprite(dial); d.anchor.set(.5, .784); d.scale.set(1 / 1.5); this.hand.poly([-7, 0, 0, -132, 7, 0]).fill(COL.red).circle(0, 0, 13).fill(COL.ink); this.label.position.set(0, -52);
    const plate = new Graphics().poly([-150, 22, 150, 22, 142, 74, -142, 74]).fill(0x3b302e).stroke({ color: 0xe8c99a, width: 2, alpha: .6 }); this.cap = txt('', { size: 30, color: 0xe8c99a, anchor: [.5, .5], spacing: 1 }); this.cap.position.set(0, 47); this.dial.addChild(plate, d, this.label, this.hand, this.cap); this.c.addChild(this.l, this.r, this.dial); this.c.visible = false;
  }
  private cap;
  layout(W: number) { this.W = W; this.dial.position.set(W / 2, 470); }
  get shut() { return this.q >= 1; }
  private move(to: number, T: number) { this.goal = to; this.from = this.q; this.t = 0; this.T = T; this.c.visible = true; return new Promise<void>(ok => { this.resolve = ok; }); }
  /** la lancetta scende da qualche piano più in alto e si ferma, dopo un paio di oscillazioni, su quello giusto */
  close(label: string, cap: string) { this.label.text = label; this.cap.text = cap; this.to = degrees(label); this.a = this.to + 74; this.av = 0; this.hold = 0; return this.move(1, .52); }
  open() { return this.move(0, .78); }
  jump(q: number) { this.q = this.goal = this.from = q; this.c.visible = q > 0; this.place(); }
  fail(msg: string) { this.label.text = '!'; this.cap.text = msg; this.to = degrees('?'); }
  update(dt: number) {
    if (!this.c.visible) return; this.t += dt; const u = clamp(this.t / this.T); const e = this.goal ? (u < .8 ? ease.in2(u / .8) : 1 - .012 * Math.sin((u - .8) / .2 * Math.PI)) : ease.io3(u); const was = this.q; this.q = lerp(this.from, this.goal, e);
    if (this.goal && was < .995 && u >= .8 && !this.slammed) { this.slammed = true; this.onSlam(); } if (u >= 1) { this.q = this.goal; this.slammed = false; if (this.goal === 0) this.c.visible = false; const f = this.resolve; this.resolve = null; f?.(); }
    // se il caricamento va per le lunghe la lancetta fa avanti e indietro: qualcosa si muove sempre
    if (this.q > .9) { this.hold += dt; const w = this.goal ? Math.max(0, this.hold - 1.6) : 0, to = this.to + 22 * (1 - Math.cos(w * 1.3)); this.av += ((to - this.a) * 90 - this.av * 8) * dt; this.a += this.av * dt; }
    this.place();
  }
  private slammed = false; private a = -66; private av = 0; private to = -66; private hold = 0;
  private place() { const h = this.W / 2; this.l.x = lerp(0, h + 1, this.q); this.r.x = lerp(this.W, h - 1, this.q); this.dial.alpha = clamp((this.q - .9) * 12); this.dial.scale.set(lerp(1.12, 1, this.dial.alpha)); this.hand.rotation = (this.a + .7 * Math.sin(this.hold * 31)) * Math.PI / 180; }
}
