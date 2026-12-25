import { Container, Graphics, Sprite, Text, Texture } from 'pixi.js';
import { game } from '../engine/app';
import type { Btn } from '../engine/input';
import { clamp, damp, ease } from '../engine/math';
import { COL, GOTH, keycap, slab, txt } from './ui';

/** Menu di pausa con l'elenco dei comandi. */
export interface Voice { label: () => string; act: () => void }
const HELP: [Btn[], string][] = [[['left', 'right'], 'camminare'], [['jump'], 'saltare; di nuovo in aria per il doppio salto'], [['dash'], 'scattare, anche in aria'], [['down', 'jump'], 'scendere da un ripiano'], [['use'], 'parlare, usare, leggere'], [['hit'], 'attacco base: tre mosse, sempre pronte'], [['a1', 'a2', 'a3'], 'le tre abilità'], [['ult'], 'la super'], [['mute'], 'audio'], [['full'], 'schermo intero']];
export class Pause {
  readonly c = new Container(); on = false; private q = 0; private i = 0; private veil = new Sprite(Texture.WHITE); private box = new Container(); private items: Text[] = []; private mark = new Graphics(); private t = 0; private y = 0; private step = 78; private h = 640;
  constructor(private voices: Voice[]) { /* con sei voci il riquadro si allunga: l'ultima non deve toccare il bordo */ this.h = voices.length > 5 ? 692 : 640; this.step = Math.min(78, (this.h - 302) / Math.max(1, voices.length - 1)); this.veil.tint = 0x0b0a0d; this.veil.eventMode = 'static'; this.c.addChild(this.veil, this.box); this.c.visible = false; this.build(); }
  build() {
    this.box.removeChildren().forEach(c => c.destroy({ children: true })); this.items = []; this.mark = new Graphics().poly([0, -13, 20, 0, 0, 13, 5, 0]).fill(COL.gold); const w = 1180, h = this.h; this.box.addChild(slab(w, h, { fill: COL.ink, alpha: .97, rim: COL.cream, seed: 33, cut: 22 })); const t = txt('Pausa', { font: GOTH, size: 104, color: COL.white }); t.position.set(60, 26); this.box.addChild(t, this.mark);
    this.voices.forEach((v, i) => { const s = txt(v.label(), { size: 47, bold: true }); s.position.set(96, 196 + i * this.step); s.eventMode = 'static'; s.cursor = 'pointer'; s.on('pointerover', () => { this.i = i; }); s.on('pointertap', () => { this.i = i; this.fire(); }); this.box.addChild(s); this.items.push(s); });
    const line = new Graphics().poly([0, 0, 3, 220, 0, 470, -2, 220]).fill({ color: COL.stone }); line.position.set(530, 84); this.box.addChild(line); let y = 74; for (const [bs, label] of HELP) { if (game.input.device !== 'keys' && (bs[0] === 'mute' || bs[0] === 'full')) continue; let x = 572; for (const b of bs) { const k = keycap(b, game.input.device, 38); k.position.set(x, y); this.box.addChild(k); x += (k as any).w + 7; } const s = txt(label, { size: 31, color: COL.pale, wrap: w - x - 50, lh: 34 }); s.position.set(x + 10, y); this.box.addChild(s); y += Math.max(HELP.length > 9 ? 53 : 58, s.height + 12); }
    this.box.pivot.set(w / 2, h / 2);
  }
  layout(W: number) { this.veil.width = W; this.veil.height = 1080; const k = Math.min(game.ui, (W - 60) / 1180); this.box.scale.set(k); this.box.position.set(W / 2, 540); }
  toggle(v = !this.on) { this.on = v; this.i = 0; game.audio.play('tick'); if (v) { this.build(); this.layout(game.W); } }
  private fire() { game.audio.play('pick', .7); this.voices[this.i].act(); this.items.forEach((s, i) => { s.text = this.voices[i].label(); }); }
  update(dt: number) {
    this.t += dt; this.q = clamp(this.q + dt / .18 * (this.on ? 1 : -1)); this.c.visible = this.q > 0; if (!this.c.visible) return; const e = ease.out3(this.q); this.veil.alpha = .66 * this.q; this.box.alpha = this.q; this.box.y = 540 + (1 - e) * 40;
    if (this.on) { const I = game.input, n = this.voices.length; if (I.menu('down')) { this.i = (this.i + 1) % n; game.audio.play('tick', .7); } if (I.menu('up')) { this.i = (this.i + n - 1) % n; game.audio.play('tick', .7); } if (I.hit('pause') || I.hit('back')) this.toggle(false); else if (I.hit('ok')) this.fire(); I.eat(); }
    this.y = damp(this.y, 224 + this.i * this.step, 22, dt); this.mark.position.set(58 + Math.sin(this.t * 5) * 3, this.y); this.items.forEach((s, i) => { s.style.fill = i === this.i ? COL.gold : COL.cream; });
  }
}

/** «ESC Pausa» in alto a destra: sul telefono non serve, c'è già il pulsante */
export class PauseHint {
  readonly c = new Container();
  constructor(act: () => void) { this.c.alpha = .8; this.c.eventMode = 'static'; this.c.cursor = 'pointer'; this.c.on('pointertap', act); }
  build() { this.c.removeChildren().forEach(c => c.destroy({ children: true })); if (game.input.device === 'touch') return; const k = keycap('pause', game.input.device, 34), t = txt('Pausa', { size: 28, color: COL.pale, shadow: .9 }); t.position.set((k as any).w + 10, -1); const w = (k as any).w + 10 + t.width; this.c.addChild(new Graphics().poly([-16, -9, w + 14, -12, w + 18, 44, -13, 47]).fill({ color: COL.ink, alpha: .62 }), k, t); }
  layout(W: number) { this.c.scale.set(game.ui); this.c.position.set(W - 34 - 175 * game.ui, 32); }
}
