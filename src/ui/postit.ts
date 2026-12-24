import { Container, Graphics, Text } from 'pixi.js';
import { game } from '../engine/app';
import type { Btn } from '../engine/input';
import { clamp, damp, ease } from '../engine/math';
import { keycap, txt } from './ui';

/** Il post-it con i comandi: ogni voce si sbarra da sola quando la si prova. */
export interface Todo { id: string; keys: Btn[]; label: string }
const OPEN = 16;
export class PostIt {
  readonly c = new Container(); private rows: { id: string; line: Graphics; q: number; done: boolean; w: number; y: number; c: Container }[] = []; private t = 0; private fall = -1; private body = new Container(); private head!: Text; private h = 0; private w = 0; private count = txt('', { size: 31, color: 0x6d5430 }); finished = false; /** vero = se ne va in su: non serve più, o c'è altro da leggere */ away = false; private out = 0; /** quota del foglietto: sul telefono sta sotto alla barra della Pazienza */ top = 30;
  constructor(private title: string, private bye: string, private list: Todo[], private got: Set<string>) { this.c.addChild(this.body, this.cut); this.body.mask = this.cut; this.c.eventMode = 'static'; this.c.cursor = 'pointer'; this.c.on('pointertap', () => { this.idle = this.idle < OPEN ? OPEN : 0; game.audio.play('paper', .5); }); this.build(); if (got.size >= list.length) { this.finished = true; this.c.visible = false; } }
  build() {
    this.body.removeChildren().forEach(c => { if (c !== this.count) c.destroy({ children: true }); }); this.rows = []; const items = this.list.map(it => { const r = new Container(); let x = 0; for (const b of it.keys) { const k = keycap(b, game.input.device, 32); k.x = x; r.addChild(k); x += (k as any).w + 6; } const t = txt(it.label, { size: 31, color: 0x33281c }); t.position.set(x + 8, -3); r.addChild(t); return { r, x: x + 8, w: t.width }; });
    const w = Math.max(...items.map(i => i.x + i.w)) + 56, h = this.h = 84 + items.length * 43 + 14, g = new Graphics(); g.poly([10, 16, w + 8, 8, w + 14, h + 12, 16, h + 16]).fill({ color: 0x0b0a0d, alpha: .35 }).poly([0, 4, w, 0, w + 3, h - 22, w - 24, h, 4, h + 3]).fill(0xd9b56a).poly([w + 3, h - 22, w - 24, h, w - 27, h - 26]).fill(0xa98444).poly([0, 4, w, 0, w, 14, 1, 19]).fill({ color: 0xb8924c, alpha: .7 }); this.body.addChild(g);
    const t = this.head = txt(this.title, { size: 37, bold: true, color: 0x33281c }); t.position.set(24, 22); this.w = w; this.count.text = `${this.got.size}/${this.list.length}`; this.count.anchor.x = 1; this.count.position.set(w - 22, 26); this.body.addChild(t, this.count); items.forEach((it, i) => { const y = 82 + i * 43, id = this.list[i].id; it.r.position.set(24, y); const line = new Graphics(); this.body.addChild(it.r, line); const done = this.got.has(id); this.rows.push({ id, line, q: done ? 1 : 0, done, w: it.x + it.w, y: y + 17, c: it.r }); }); this.draw();
  }
  private draw() { for (const r of this.rows) { r.line.clear(); r.c.alpha = 1 - r.q * .45; if (r.q > 0) { const x = 20 + (r.w + 12) * ease.out2(r.q); r.line.moveTo(18, r.y + 2).lineTo(18 + (x - 18) * .5, r.y - 3).lineTo(x, r.y + 1).stroke({ color: 0x8f3a30, width: 4.5, alpha: .9 }); } } }
  check(id: string) { const r = this.rows.find(v => v.id === id); if (!r || r.done || this.finished) return; r.done = true; this.idle = Math.min(this.idle, OPEN - 3.5); this.got.add(id); this.count.text = `${this.got.size}/${this.list.length}`; game.audio.play('paper', .8); if (this.rows.every(v => v.done)) { this.fall = 0; this.head.text = this.bye; } }
  /** dopo un po' si ripiega sul titolo; si riapre toccandolo o spuntando una voce */
  private idle = 0; private fold = 0; private cut = new Graphics(); layout() { this.c.scale.set(Math.min(game.ui, 1.16)); }
  update(dt: number) {
    if (this.finished) return; this.t += dt; let dirty = false; for (const r of this.rows) if (r.done && r.q < 1) { r.q = Math.min(1, r.q + dt / .28); dirty = true; } if (dirty) this.draw(); const e = ease.out3(clamp(this.t / .6 - .6)); this.idle += dt; this.fold = damp(this.fold, this.idle >= OPEN && this.fall < 0 ? 1 : 0, 9, dt); this.out = damp(this.out, this.away ? 1 : 0, 7, dt); this.c.visible = this.out < .99; this.c.position.set(34, this.top - (1 - e) * 420 - this.out * (this.top + 420)); this.body.rotation = -.018 + Math.sin(this.t * 1.1) * .004;
    this.cut.clear().rect(-20, -20, this.w + 60, 20 + (this.h + 40) * (1 - this.fold) + 78 * this.fold).fill(0xffffff); this.cut.rotation = this.body.rotation; this.count.alpha = this.fold;
    if (this.fall >= 0) { this.fall += dt; if (this.fall > 2.2) { const f = this.fall - 2.2; this.c.y += f * f * 1500; this.c.x += Math.sin(f * 5) * 60; this.body.rotation = f * .7; if (this.c.y > 1200) { this.finished = true; this.c.visible = false; } } }
  }
}
