import { Container, Graphics } from 'pixi.js';
import { game } from '../engine/app';
import { clamp, ease } from '../engine/math';
import { COL, GOTH, Typer, gradTex, keycap, slab, spr, txt } from './ui';

/** Riquadro dei dialoghi, in basso. Una battuta alla volta, si avanza con INVIO, E o SPAZIO. */
export class Talk {
  readonly c = new Container(); private box = new Container(); private name = txt('', { size: 34, bold: true, color: COL.ink }); private text = txt('', { size: 41, color: COL.white, lh: 50 }); private type: Typer; private plate = new Graphics(); private next = new Container(); private q = 0; private lines: string[] = []; private done: (() => void) | null = null; private voice = 1; private n = 0; private w = 1180; private t = 0;
  on = false; onLine: (s: string) => void = () => {};
  constructor() { this.type = new Typer(this.text, 1060); this.type.onChar = ch => { if (/[a-zà-ù0-9]/i.test(ch) && this.n++ % 2 === 0) game.audio.play('blip', .8, 0, this.voice * (.9 + (ch.charCodeAt(0) % 7) * .035)); }; this.c.addChild(this.box); this.c.visible = false; this.build(); this.c.eventMode = 'static'; this.c.cursor = 'pointer'; this.c.hitArea = { contains: () => this.on }; this.c.on('pointertap', () => this.advance()); }
  get talking() { return this.on && !this.type.done; }
  private build() {
    this.box.removeChildren(); const w = this.w, h = 202; this.box.addChild(slab(w, h, { fill: COL.ink, alpha: .95, rim: COL.cream, seed: 21, cut: 18 }), this.plate, this.name, this.text, this.next); this.name.position.set(46, -23); this.text.position.set(48, 46); this.next.position.set(w - 86, h - 62); this.type.setWrap(w - 100);
  }
  layout(W: number) { const k = game.ui; this.w = Math.min(1180, (W - 90) / k); this.build(); this.drawName(); this.c.scale.set(k); this.c.x = (W - this.w * k) / 2; if (this.on) this.type.set(this.lines[0]), this.type.finish(); }
  /** bordo superiore del riquadro: chi parla deve restare visibile sopra */
  get top() { return 1080 - 40 - 202 * game.ui; }
  private drawName() { const w = this.name.width + 46; this.plate.clear().poly([22, -30, 26 + w, -34, 20 + w, 20, 18, 24]).fill(COL.gold).poly([22, -30, 26 + w, -34, 25 + w, -30, 22, -26]).fill(0xffe2ae); }
  say(name: string, lines: string[], done?: () => void, voice = 1) { this.name.text = name; this.drawName(); this.lines = [...lines]; this.done = done ?? null; this.voice = voice; this.on = true; this.c.visible = true; this.show(); }
  private show() { this.n = 0; this.type.set(this.lines[0]); this.onLine(this.lines[0]); this.next.removeChildren().forEach(c => c.destroy({ children: true })); const k = keycap(game.input.device === 'keys' ? 'use' : 'ok', game.input.device, 40); k.x = -((k as any).w - 40); this.next.addChild(k); }
  advance() { if (!this.on) return; if (!this.type.done) { this.type.finish(); return; } this.lines.shift(); if (this.lines.length) { game.audio.play('tick', .7); this.show(); } else { this.on = false; const f = this.done; this.done = null; f?.(); } }
  update(dt: number) {
    this.t += dt; this.q = clamp(this.q + dt / .2 * (this.on ? 1 : -1.3)); this.c.visible = this.q > 0; if (!this.c.visible) return; const e = this.on ? ease.outBack(this.q, 1.1) : this.q; this.c.alpha = clamp(this.q * 1.6); this.c.y = 1080 - 40 - 202 * game.ui + (1 - e) * 90;
    this.type.update(dt); this.next.visible = this.type.done; this.next.y = 140 + Math.sin(this.t * 6) * 4; if (this.on) { const I = game.input; if (I.hit('ok') || I.hit('use') || I.hit('back')) { this.advance(); I.eat(); } }
  }
}

/** Grande scritta che accoglie in un luogo */
export class Card {
  readonly c = new Container(); private a = txt('', { font: GOTH, size: 168, color: COL.white, anchor: [.5, .5], shadow: .95 }); private b = txt('', { size: 44, italic: true, anchor: [.5, .5], shadow: .95 }); private l = new Graphics(); private t = 99; private T = 3.4;
  constructor() { const v = spr(gradTex([[0, 'rgba(13,12,15,0)'], [.32, 'rgba(13,12,15,.66)'], [.68, 'rgba(13,12,15,.66)'], [1, 'rgba(13,12,15,0)']])); v.position.set(-1500, -190); v.width = 3000; v.height = 480; this.c.addChild(v); this.b.y = 122; this.l.poly([-330, 82, 0, 79, 330, 82, 0, 86]).fill({ color: COL.gold, alpha: .8 }); this.c.addChild(this.a, this.l, this.b); this.c.visible = false; }
  show(a: string, b: string, T = 3.4) { this.a.text = a; this.b.text = b; this.t = 0; this.T = T; }
  hide() { this.t = Math.max(this.t, this.T - .5); }
  update(dt: number) { this.t += dt; const v = clamp(this.t / .7) * clamp((this.T - this.t) / .5); this.c.visible = v > 0; this.c.alpha = v; const e = ease.out3(clamp(this.t / 1.1)); this.a.y = (1 - e) * 26; this.b.alpha = clamp(this.t * 1.6 - .5); this.l.scale.x = ease.out3(clamp(this.t / 1.3)); }
}
