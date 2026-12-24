import { Container, Graphics, Sprite, Text, Texture } from 'pixi.js';
import type { Kit } from '../combat/kit';
import { hero } from '../characters/roster';
import { game } from '../engine/app';
import type { Btn } from '../engine/input';
import { clamp, damp, ease, noise1 } from '../engine/math';
import { Flames, Motes, cone, halo } from '../fx/ambient';
import { COL, GOTH, keycap, spr, txt } from '../ui/ui';
import GEN from './gym.generated.json';
import LAY from './gym.layout.json';

/** La stanza della SALA FORMAZIONE: parete, arredi, luci e lo schermo con le diapositive delle abilità. */
const G = LAY.ground, S = LAY.screen, KEYS: Btn[] = ['a1', 'a2', 'a3', 'ult'], STAY = 8;
export const WALLS = ['wall-0', 'wall-1'], MIDS = ['mid-0', 'mid-1', 'mid-2'];

export class Room {
  readonly c = new Container(); private wall = new Container(); private mid = new Container(); private lights: { s: Sprite; k: Sprite; seed: number }[] = []; private flames: Flames; private motes = new Motes(1920, 900, 40); private beam = new Graphics(); private glow: Sprite; private pool: Sprite; readonly slides: Slides; private t = 0;
  constructor(tex: Record<string, Texture>, kit: Kit, first = false) {
    const strip = (names: string[], k: number, c: Container) => { let x = 0; for (const n of names) { const s = spr(tex[n], 1 / k); s.x = x; x += tex[n].width / k; c.addChild(s); } };
    strip(WALLS, LAY.layers.wall.scale, this.wall); strip(MIDS, LAY.layers.mid.scale, this.mid); this.wall.addChildAt(new Graphics().rect(-400, -900, LAY.layers.wall.width + 800, 902).fill(0x110f13), 0); this.mid.addChild(new Graphics().rect(-400, 1078, LAY.width + 800, 700).fill(0x0e0d10).rect(-600, -900, 600, 2000).fill(0x1d191e).rect(LAY.width - 1, -900, 600, 2000).fill(0x1d191e));
    this.slides = new Slides(kit, first); this.slides.c.position.set(S.x - S.w / 2, S.y - S.h / 2); this.glow = halo(S.x, S.y, 640, 0xd9cfe0, .1, .75); this.pool = halo(S.x, 812, 560, 0xe9d9c4, .1, .14);
    // proiettore appeso, visto da dietro, e il suo fascio
    const p = new Graphics().rect(-3, -90, 6, 60).fill(0x0f0d11).poly([-44, -34, 44, -36, 48, 8, -47, 9]).fill(0x2b2730).poly([-44, -34, 44, -36, 44, -31, -44, -29]).fill(0xcfc4ba); for (let i = 0; i < 6; i++) p.rect(-32 + i * 7, -18, 3.4, 16).fill(0x141217); p.circle(30, -12, 5).fill(0xc6d58e).poly([-22, 9, 22, 9, 15, 17, -15, 17]).fill(0xf6e6c4); p.position.set(S.x, 62);
    const h = S.w / 2; this.beam.poly([-14, 0, 14, 0, h, S.h + 34, -h, S.h + 34]).fill({ color: 0xf3e6cf, alpha: .05 }).poly([-10, 0, 10, 0, h * .55, S.h + 34, -h * .55, S.h + 34]).fill({ color: 0xf3e6cf, alpha: .045 }); this.beam.position.set(S.x, 78); this.beam.blendMode = 'add'; this.wall.addChild(this.slides.c, this.glow, this.pool, this.beam, p);
    LAY.lamps.forEach(([x, y], i) => { const k = cone(x, y + 34, 430, G - y + 10, 0xf6d69c, .2), s = halo(x, y + 36, 120, 0xffdc9c, .6); this.mid.addChild(k, halo(x, G + 6, 250, 0xf6d69c, .16, .16), s); this.lights.push({ s, k, seed: i * 7.3 }); });
    this.flames = new Flames(GEN.flames, 1); this.mid.addChild(this.flames.c); this.c.addChild(this.wall, this.motes.c, this.mid);
  }
  layout(W: number) { this.motes.size(W, 900); }
  /** camX: bordo sinistro della telecamera nel mondo */
  update(dt: number, camX: number, kit: Kit, dealt: number) {
    this.t += dt; this.wall.x = camX * (1 - LAY.layers.wall.parallax); this.motes.c.x = camX; this.motes.update(dt, camX); this.flames.update(dt); const v = .92 + .08 * noise1(this.t * 6, 2); this.beam.alpha = v * this.slides.light; this.glow.alpha = .1 * v * this.slides.light; this.pool.alpha = .1 * v * this.slides.light;
    for (const l of this.lights) { const n = .94 + .06 * noise1(this.t * 3, l.seed); l.s.alpha = .6 * n; l.k.alpha = .2 * n; } this.slides.update(dt, kit, dealt);
  }
}

/** Diapositive: la copertina (solo la prima volta), la regola del personaggio, le tre abilità e la super. Scorrono da sole; usando un'abilità arriva la sua. */
class Slides {
  readonly c = new Container(); light = 1; index = 0; private page = new Container(); private cover = new Container(); private inside = new Container(); private title = txt('', { font: GOTH, size: 66, color: COL.white }); private body = txt('', { size: 33, color: COL.cream, wrap: 548, lh: 39 }); private who: Text; private num = txt('', { size: 28, color: COL.fog, anchor: [1, 0] }); private cd = txt('', { size: 31, bold: true, color: COL.gold }); private hits = txt('', { size: 31, bold: true, color: COL.cream, anchor: [1, 0] }); private icon = new Graphics(); private face = new Graphics(); private key = new Container(); private flash = new Graphics().rect(0, 0, S.w, S.h).fill(0xf3e6cf); private t = 0; private hold = 0; private next = -1; private sw = 1; private last: unknown = null; private d0 = 0; private dmg = -1; private pop = 0; private live = 0;
  constructor(private k: Kit, first: boolean) {
    if (first) { this.index = -1; this.hold = 3.6; }
    const bg = new Graphics().rect(0, 0, S.w, S.h).fill(0x1b181e).rect(0, 0, S.w, 50).fill(0x2a252d).rect(0, 50, S.w, 3).fill({ color: k.accent, alpha: .85 }).rect(0, S.h - 84, S.w, 2).fill({ color: 0x5b545d, alpha: .7 }); this.who = txt(`${hero(k.def.id).name}  ${k.def.verb}`, { size: 29, color: COL.pale }); this.who.position.set(24, 8); this.num.position.set(S.w - 24, 9); this.title.position.set(216, 64); this.body.position.set(218, 148); this.cd.position.set(96, S.h - 63); this.hits.position.set(S.w - 28, S.h - 63); this.key.position.set(32, S.h - 66); this.icon.position.set(114, 200); this.face.position.set(114, 200);
    this.face.circle(0, 0, 78).fill(0x26222a).arc(0, 0, 78, Math.PI * .82, Math.PI * 1.62).stroke({ color: COL.cream, width: 4 }).moveTo(...at(78, 1.7)).arc(0, 0, 78, Math.PI * 1.7, Math.PI * 2.4).stroke({ color: 0x5b545d, width: 2 }); this.flash.alpha = 0; const mask = new Graphics().rect(0, 0, S.w, S.h).fill(0xffffff); this.inside.addChild(this.num, this.face, this.icon, this.title, this.body, this.key, this.cd, this.hits); this.page.addChild(this.who, this.inside, this.cover);
    const a = txt('Sala formazione', { font: GOTH, size: 118, color: COL.white, anchor: [.5, .5] }), b = txt('Tre bersagli, nessun voto finale.', { size: 38, italic: true, color: COL.cream, anchor: [.5, .5] }); a.position.set(S.w / 2, 196); b.position.set(S.w / 2, 306); this.cover.addChild(a, b, new Graphics().poly([S.w / 2 - 250, 262, S.w / 2, 259.5, S.w / 2 + 250, 262, S.w / 2, 265]).fill(COL.gold)); this.c.addChild(bg, this.page, this.flash, mask); this.page.mask = mask; this.fill();
  }
  device() { this.fill(); }
  private fill() {
    this.cover.visible = this.index < 0; this.inside.visible = !this.cover.visible; const i = Math.max(0, this.index), d = this.k.def, s = i ? d.skills[i - 1] : null; this.title.scale.set(1); this.title.text = s ? s.name : d.rule; this.title.scale.set(Math.min(1, 556 / this.title.width)); this.title.y = 64 + (1 - this.title.scale.y) * 34; this.body.text = s ? s.text : d.ruleText; this.num.text = `${i + 1} / 5`; this.key.removeChildren().forEach(c => c.destroy({ children: true })); this.icon.clear(); this.face.visible = !!s; let w = 0;
    if (s) { s.icon(this.icon); this.icon.scale.set(1.45); this.icon.position.set(114, 200); if (game.input.device !== 'touch') { const q = keycap(KEYS[i - 1], game.input.device, 42); w = (q as any).w; this.key.addChild(q); } this.cd.style.fill = i === 4 ? this.k.accent : COL.gold; this.cd.text = `${i === 4 ? 'Super, ricarica' : 'Ricarica'} ${s.cd} s`; } else { this.icon.scale.set(.8); this.icon.position.set(26, 186); this.cd.text = 'La sua regola, sempre attiva'; this.cd.style.fill = COL.fog; } this.cd.x = w ? 32 + w + 18 : 32;
    this.hits.text = '';
  }
  /** passa a una diapositiva; `used` = l'ha chiamata chi gioca */
  show(i: number, used = false) { if (used) { this.hold = STAY + 3; this.dmg = 0; } if (i === this.index && this.next < 0) { if (used) this.pop = 1; return; } this.next = i; this.sw = 0; if (used) game.audio.play('tock', .5); }
  update(dt: number, k: Kit, dealt: number) {
    this.t += dt; const c = k.cast; if (c && c !== this.last) { this.show(c.i + 1, true); this.d0 = dealt; this.live = c.T + 4; } this.last = c; this.live -= dt; this.hold -= dt; this.pop = Math.max(0, this.pop - dt * 5); if (this.hold <= 0) { this.hold = STAY; if (this.t > 1) this.show((this.index + 1) % 5); }
    if (this.live > 0) { const v = Math.round(dealt - this.d0); if (v !== this.dmg) { this.dmg = v; this.pop = 1; } } const s = this.dmg > 0 && this.index > 0 && this.next < 0 ? `${this.dmg} danni` : ''; if (this.hits.text !== s) this.hits.text = s; this.hits.scale.set(1 + .22 * ease.out3(this.pop));
    // cambio di diapositiva: buio, lampo, immagine che si assesta
    this.sw += dt / .34; const u = clamp(this.sw); if (this.next >= 0 && u >= .3) { this.index = this.next; this.next = -1; const keep = this.dmg; this.fill(); this.dmg = this.live > 0 ? keep : -1; } const e = ease.out3(clamp((u - .3) / .7)); this.page.visible = u < .02 || u >= .3; this.page.y = u < .3 ? 0 : (1 - e) * -26; this.page.alpha = u < .3 ? 1 : .35 + .65 * e; this.flash.alpha = u > .3 ? .3 * (1 - e) * (1 - e) : 0; this.light = damp(this.light, u < .3 ? .25 : 1, 24, dt);
    if (!this.index) { this.icon.clear(); k.def.meter(this.icon, k, this.t); }
  }
}
const at = (r: number, a: number): [number, number] => [Math.cos(a * Math.PI) * r, Math.sin(a * Math.PI) * r];
