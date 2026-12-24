import { Container, Graphics, Sprite, Text, Texture } from 'pixi.js';
import { game } from '../engine/app';
import { clamp, damp, ease, lerp, rng } from '../engine/math';
import type { Voice } from './pause';
import { COL, GOTH, HAND, txt } from './ui';

/**
 * CARTELLINO DI PRESENZA: la scheda che chiude un piano, o una giornata andata storta. Sale dal basso, si compila una riga
 * alla volta, prende un timbro. Accanto, che cosa si può fare adesso.
 */
export interface SlipText { over: string; title: string; sub: string; rows: [string, string][]; note: string; stamp: string; tint: number }
const W0 = 620, INK = 0x2b2226, SOFT = 0x6f5e52, MENU = 430, GAP = 66;

export class Slip {
  readonly c = new Container(); on = false; private veil = new Sprite(Texture.WHITE); private box = new Container(); private card = new Container(); private menu = new Container(); private mark = new Graphics().poly([0, -13, 20, 0, 0, 13, 5, 0]).fill(COL.gold); private rows: Container[] = []; private seal = new Container(); private note: Text | null = null; private items: Text[] = []; private voices: Voice[] = [];
  private t = 0; private q = 0; private i = 0; private y = 0; private n = 0; private h = 700; private hit = false; private W = 1920;
  constructor() { this.veil.tint = 0x0b0a0d; this.veil.eventMode = 'static'; this.c.addChild(this.veil, this.box); this.box.addChild(this.card, this.menu); this.c.visible = false; }
  show(s: SlipText, voices: Voice[]) {
    this.on = true; this.t = this.q = this.i = this.n = 0; this.hit = false; this.voices = voices; this.rows = []; this.items = []; this.card.removeChildren().forEach(c => c.destroy({ children: true })); this.menu.removeChildren().forEach(c => { if (c !== this.mark) c.destroy({ children: true }); }); this.seal = new Container();
    const top = 262, step = 52, h = this.h = top + s.rows.length * step + 168, g = new Graphics(), R = rng(31), cut = 62;
    // la scheda: angolo tagliato, fori, righe stampate
    g.poly([14, 18, W0 - cut + 12, 14, W0 + 14, cut + 12, W0 + 12, h + 16, 12, h + 18]).fill({ color: 0x060507, alpha: .55 }).poly([0, 3, W0 - cut, 0, W0, cut, W0 - 2, h, 3, h - 3]).fill(0xd9cdb2).poly([0, 3, W0 - cut, 0, W0 - cut + 5, 5, 4, 9]).fill({ color: 0xf6ecd4, alpha: .9 }).poly([3, h - 3, W0 - 2, h, W0 - 2, h - 26, 3, h - 34]).fill({ color: 0xb9a988, alpha: .5 });
    g.rect(0, 44, W0 - 30, 40).fill({ color: 0x7c2f33, alpha: .92 }); for (let i = 0; i < 26; i++) { const x = R() * W0, y = 96 + R() * (h - 110); g.ellipse(x, y, 1 + R() * 2.4, .8 + R() * 1.4).fill({ color: 0x8c7758, alpha: .3 }); }
    for (let i = 0; i < s.rows.length + 2; i++) { const y = top - 46 + i * step; g.rect(20, y, 15, 26).fill(i % 3 === 1 ? 0x17151a : 0xc4b595); if (i % 3 === 1) g.rect(20, y, 15, 3).fill(0x000000).rect(20, y + 24, 15, 2).fill(0xf6ecd4); }
    for (let i = 0, x = W0 - 190; x < W0 - 34; i++) { const w = 2 + (i * 7 % 5); g.rect(x, h - 54, w, 32).fill({ color: INK, alpha: .8 }); x += w + 2 + (i * 5 % 4); }
    const over = txt(s.over, { size: 27, bold: true, color: 0xf0e3c8, spacing: 2 }), title = txt(s.title, { font: GOTH, size: 82, color: INK }), sub = txt(s.sub, { size: 29, italic: true, color: SOFT }); over.position.set(50, 47); title.position.set(48, 92); title.scale.set(Math.min(1, (W0 - 90) / title.width)); sub.position.set(52, 188); this.card.addChild(g, over, title, sub);
    s.rows.forEach(([a, b], i) => { const r = new Container(), l = txt(a, { size: 31, color: INK }), v = txt(b, { size: 37, bold: true, color: INK, anchor: [1, 0] }), d = new Graphics(), y = top + i * step; l.position.set(54, y); v.position.set(W0 - 40, y - 5); for (let x = 54 + l.width + 12; x < W0 - 52 - v.width; x += 11) d.rect(x, y + 27, 4, 3).fill({ color: SOFT, alpha: .75 }); r.addChild(d, l, v); r.alpha = 0; this.rows.push(r); this.card.addChild(r); });
    this.note = txt(s.note, { font: HAND, size: 37, color: 0x9a3a34, wrap: W0 - 250, lh: 36 }); this.note.position.set(50, h - 136); this.note.alpha = 0; this.card.addChild(this.note);
    // timbro
    const k = txt(s.stamp, { font: GOTH, size: 66, color: s.tint, anchor: [.5, .5] }), w = k.width / 2 + 28, e = new Graphics(); e.poly([-w, -44, w - 4, -47, w, 43, -w + 3, 46]).stroke({ color: s.tint, width: 7 }).poly([-w + 11, -34, w - 14, -36, w - 11, 32, -w + 13, 35]).stroke({ color: s.tint, width: 2.4 }); for (let i = 0; i < 34; i++) e.circle((R() * 2 - 1) * w, (R() * 2 - 1) * 44, .8 + R() * 2.6).fill({ color: 0xd9cdb2, alpha: .85 }); this.seal.addChild(k, e); this.seal.setChildIndex(k, 0); this.seal.position.set(W0 - 106 - w, top + (s.rows.length - 1) * step + 24); /* fra le etichette e i numeri: copre i puntini, non i conti */ this.seal.alpha = 0; this.card.addChild(this.seal);
    // voci
    this.menu.addChild(this.mark); voices.forEach((v, i) => { const o = txt(v.label(), { size: 50, bold: true, shadow: .9 }); o.position.set(40, i * 84 - 30); o.eventMode = 'static'; o.cursor = 'pointer'; o.on('pointerover', () => { this.i = i; }); o.on('pointertap', () => { if (!this.ready) return; this.i = i; this.fire(); }); this.menu.addChild(o); this.items.push(o); }); this.y = 0; this.layout(this.W);
  }
  hide() { this.on = false; }
  layout(W: number) { this.W = W; this.veil.width = W; this.veil.height = 1080; const full = W0 + GAP + MENU, k = Math.min(1.12 * game.ui, (W - 70) / full, 1000 / this.h); this.box.scale.set(k); this.box.position.set(W / 2 - full * k / 2, 540); this.menu.position.set(W0 + GAP, -42 * (this.voices.length - 1)); }
  private get done() { return .75 + this.rows.length * .17; }
  /** chi preme a raffica non deve scegliere per sbaglio */
  private get ready() { return this.on && this.t > this.done + .35; }
  private fire() { const v = this.voices[this.i]; if (!v) return; game.audio.play('pick', .8); this.hide(); v.act(); }
  update(dt: number) {
    this.t += dt; this.q = clamp(this.q + dt / (this.on ? .5 : .25) * (this.on ? 1 : -1)); this.c.visible = this.q > 0; if (!this.c.visible) return; const t = this.t, h = this.h, e = this.on ? ease.outBack(this.q, .9) : this.q; this.veil.alpha = .74 * this.q; this.card.pivot.set(W0 / 2, h / 2); this.card.position.set(W0 / 2, lerp(1000, 0, e)); this.card.rotation = lerp(-.12, -.022, e) + .003 * Math.sin(t * 1.1);
    this.rows.forEach((r, i) => { const q = clamp((t - .6 - i * .17) / .12); if (q > 0 && this.n <= i) { this.n = i + 1; game.audio.play('key', .8, 0, .9 + i * .05); } r.alpha = q; r.x = (1 - q) * -10; });
    const s = clamp((t - this.done) / .12); this.seal.alpha = s * .86; this.seal.scale.set(lerp(2.4, 1, ease.in2(s))); this.seal.rotation = -.17; if (s >= 1 && !this.hit) { this.hit = true; game.audio.play('stamp', .9); game.shake(.3); } if (this.note) this.note.alpha = clamp((t - this.done - .2) / .3); const m = clamp((t - this.done - .1) / .25); this.menu.alpha = m; this.menu.x = W0 + GAP + (1 - m) * 24;
    if (this.on) {
      const I = game.input, n = this.voices.length; if (this.ready) { if (I.menu('down') || I.menu('right')) { this.i = (this.i + 1) % n; game.audio.play('tick', .7); } if (I.menu('up') || I.menu('left')) { this.i = (this.i + n - 1) % n; game.audio.play('tick', .7); } if (I.hit('ok')) this.fire(); } else if (t > .7 && I.hit('ok')) this.t = Math.max(t, this.done); I.eat();
    }
    this.y = damp(this.y, this.i * 84, 22, dt); this.mark.position.set(2 + Math.sin(t * 5) * 3, this.y); this.items.forEach((o, i) => { o.style.fill = i === this.i ? COL.gold : COL.cream; });
  }
}
