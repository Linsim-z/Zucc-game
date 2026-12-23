import { Container, Graphics } from 'pixi.js';
import { game } from '../engine/app';
import type { Btn } from '../engine/input';
import { clamp, damp, ease } from '../engine/math';
import { keycap, txt } from './ui';

/** Il post-it con i comandi: ogni voce si sbarra da sola quando la si prova. */
export interface Todo { id: string; keys: Btn[]; label: string }
export class PostIt {
  readonly c = new Container(); private rows: { id: string; line: Graphics; q: number; done: boolean; w: number; y: number; c: Container }[] = []; private t = 0; private fall = -1; private body = new Container(); private end; private h = 0; finished = false; onDone: () => void = () => {};
  constructor(private title: string, bye: string, private list: Todo[], private got: Set<string>) { this.end = txt(bye, { size: 34, italic: true, color: 0x3a2c1c }); this.c.addChild(this.body); this.c.eventMode = 'static'; this.c.cursor = 'pointer'; this.c.on('pointertap', () => { this.folded = !this.folded; game.audio.play('paper', .5); }); this.build(); if (got.size >= list.length) { this.finished = true; this.c.visible = false; } }
  build() {
    this.body.removeChildren().forEach(c => { if (c !== this.end) c.destroy({ children: true }); }); this.rows = []; const items = this.list.map(it => { const r = new Container(); let x = 0; for (const b of it.keys) { const k = keycap(b, game.input.device, 32); k.x = x; r.addChild(k); x += (k as any).w + 6; } const t = txt(it.label, { size: 31, color: 0x33281c }); t.position.set(x + 8, -3); r.addChild(t); return { r, x: x + 8, w: t.width }; });
    const w = Math.max(...items.map(i => i.x + i.w)) + 56, h = this.h = 84 + items.length * 43 + 14, g = new Graphics(); g.poly([10, 16, w + 8, 8, w + 14, h + 12, 16, h + 16]).fill({ color: 0x0b0a0d, alpha: .35 }).poly([0, 4, w, 0, w + 3, h - 22, w - 24, h, 4, h + 3]).fill(0xd9b56a).poly([w + 3, h - 22, w - 24, h, w - 27, h - 26]).fill(0xa98444).poly([0, 4, w, 0, w, 14, 1, 19]).fill({ color: 0xb8924c, alpha: .7 }); this.body.addChild(g);
    const t = txt(this.title, { size: 37, bold: true, color: 0x33281c }); t.position.set(24, 22); this.body.addChild(t); items.forEach((it, i) => { const y = 82 + i * 43, id = this.list[i].id; it.r.position.set(24, y); const line = new Graphics(); this.body.addChild(it.r, line); const done = this.got.has(id); this.rows.push({ id, line, q: done ? 1 : 0, done, w: it.x + it.w, y: y + 17, c: it.r }); }); this.end.position.set(24, h - 4); this.draw();
  }
  private draw() { for (const r of this.rows) { r.line.clear(); r.c.alpha = 1 - r.q * .45; if (r.q > 0) { const x = 20 + (r.w + 12) * ease.out2(r.q); r.line.moveTo(18, r.y + 2).lineTo(18 + (x - 18) * .5, r.y - 3).lineTo(x, r.y + 1).stroke({ color: 0x8f3a30, width: 4.5, alpha: .9 }); } } }
  check(id: string) { const r = this.rows.find(v => v.id === id); if (!r || r.done || this.finished) return; r.done = true; this.got.add(id); game.audio.play('paper', .8); if (this.rows.every(v => v.done)) { this.fall = 0; this.onDone(); } }
  /** toccandolo si ripiega in alto */
  private folded = false; private fold = 0; layout() { this.c.scale.set(Math.min(game.ui, 1.16)); }
  update(dt: number) {
    if (this.finished) return; this.t += dt; let dirty = false; for (const r of this.rows) if (r.done && r.q < 1) { r.q = Math.min(1, r.q + dt / .28); dirty = true; } if (dirty) this.draw(); const e = ease.out3(clamp(this.t / .6 - .6)); this.fold = damp(this.fold, this.folded ? 1 : 0, 12, dt); this.c.position.set(34, 30 - (1 - e) * 420 - this.fold * (this.h - 34) * this.c.scale.y); this.body.rotation = -.018 + Math.sin(this.t * 1.1) * .004;
    if (this.fall >= 0) { this.fall += dt; if (this.fall > 1.1) { const f = this.fall - 1.1; this.c.y += f * f * 1500; this.c.x += Math.sin(f * 5) * 60; this.body.rotation = f * .7; if (this.c.y > 1200) { this.finished = true; this.c.visible = false; } } }
  }
}
