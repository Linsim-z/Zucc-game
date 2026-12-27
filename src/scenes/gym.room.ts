import { Container, Graphics, Sprite, Text } from 'pixi.js';
import type { Kit } from '../combat/kit';
import { hero } from '../characters/roster';
import { game } from '../engine/app';
import type { Btn } from '../engine/input';
import { clamp, damp, ease, noise1 } from '../engine/math';
import { Flames, Motes, Storm, halo } from '../fx/ambient';
import { Diorama, Props, Walker, floorY, shaftOf } from '../fx/diorama';
import { Lamps } from '../fx/lamps';
import { BOOK } from '../ui/registry.text';
import { COL, GOTH, keycap, txt } from '../ui/ui';
import GEN from './gym.generated.json';
import LAY from './gym.layout.json';
import { STAGE, chapel } from './gym.set';

/** La SALA FORMAZIONE che si muove: luci, vetrate, coro assopito e lo schermo con le diapositive delle abilità. Che cosa sta dove è in gym.set.ts. */
/** COLUMN: dove comincia il testo della diapositiva. Anche il tasto sta lì: più a sinistra lo copre la lavagna a fogli */
const G = LAY.ground, S = LAY.screen, KEYS: Btn[] = ['hit', 'a1', 'a2', 'a3', 'ult'], STAY = 8, PAGES = 6, COLUMN = 216;
export const loadRoom = () => Props.load('gym', GEN);
/** una sfida: la scheda di chi si affronta, presa dal Registro. `rows`: che cos'ha di strano (o come attacca) e come si ferma */
export interface Sheet { name: string; kind: string; alfa: boolean; no: number; rows: [string, string] }

export class Room {
  readonly d: Diorama; readonly slides: Slides | null = null;
  /** dentro il telo: (0, 0) è il centro */
  readonly board = new Container(); private lamps: Lamps; private flames: Flames[] = []; private motes = new Motes(1920, 900, 46); private storm = new Storm(); private beam = new Graphics(); private glow: Sprite; private pool: Sprite; private glass: { s: Sprite; a: number; k: number }[] = []; private pupils: Sprite[]; private t = Math.random() * 40;
  /** `stage` tiene i fogli dietro e attorno a chi gioca, `front` le quinte; senza `kit` lo schermo resta vuoto (monitor del menu) */
  constructor(readonly stage: Container, props: Props, kit: Kit | null, first = false, foe?: Sheet) {
    const d = this.d = chapel(props), P = S.p, x = S.x * P; stage.addChild(d.back, d.near, this.motes.c); if (kit) stage.addChild(d.front);
    const under = d.plane(P - .001, P), over = d.plane(P + .001, P), h = S.w / 2; this.board.position.set(x, S.y); under.addChild(new Graphics().rect(x - h, S.y - S.h / 2, S.w, S.h).fill(0x1b181e), this.board); if (kit) { this.slides = new Slides(kit, first, foe); this.slides.c.position.set(-h, -S.h / 2); this.board.addChild(this.slides.c); }
    // il fascio del proiettore, e la luce dello schermo che ricade in sala
    this.beam.poly([-14, 0, 14, 0, h, S.h + 62, -h, S.h + 62]).fill({ color: 0xf3e6cf, alpha: .05 }).poly([-10, 0, 10, 0, h * .55, S.h + 62, -h * .55, S.h + 62]).fill({ color: 0xf3e6cf, alpha: .045 }); this.beam.position.set(x, 50); this.beam.blendMode = 'add'; this.glow = halo(x, S.y, 640, 0xd9cfe0, .1, .75); this.pool = halo(S.x * .92, 848, 620, 0xe9d9c4, .12, .13); over.addChild(this.glow, this.beam); d.plane(.921, .92).addChild(this.pool);
    // le vetrate colorano l'aria e il pavimento
    for (const [gx, c, lean, a] of [[255, 0x8b8cf0, -.55, .34], [2945, 0xffa04a, .55, .32]] as const) { const wx = gx * .8; for (const o of [-56, 56]) this.shine(shaftOf(wx + o, 170, 190, 700, lean, c, a), .9, a, .5); this.shine(halo(wx, 300, 300, c, .3, 1.2), .802, .3, .7); this.shine(halo((gx - lean * 520) * .94, floorY(.94), 260, c, .3, .16), .94, .3, .3); }
    this.lamps = new Lamps(d, LAY.lamps, G, 2, .7); const fire = (n: 'step' | 'lectern' | 'candelabrum', wx: number, p: number, f = 1) => { const F = new Flames(GEN.flames[n].map(([a, b, k]) => [wx * p + a * p * f, floorY(p) + b * p, k]), p); d.plane(p + .0005, p).addChild(F.c); this.flames.push(F); }; fire('step', S.x, .88); for (const o of STAGE) if (o.n === 'candelabrum' || o.n === 'lectern') fire(o.n, o.x, o.p!, o.f ? -1 : 1);
    this.pupils = Object.keys(d.by).filter(k => k.startsWith('pupil')).map(k => d.by[k]);
  }
  private shine(s: Sprite, p: number, a: number, k: number) { this.d.plane(p + .002, p < .85 ? .8 : p).addChild(s); this.glass.push({ s, a, k }); }
  layout(W: number) { this.motes.size(W, 900); }
  /** quanta luce c'è su chi sta in x */ lit(x: number) { return this.lamps.at(x); }
  /** C = centro della telecamera nel mondo, camY e z come nel diorama */
  update(dt: number, C: number, camY: number, W: number, z: number, kit: Kit | null, dealt = 0, me?: Walker) {
    this.t += dt; const t = this.t, d = this.d; d.update(dt, C, camY, W, z, me); this.storm.update(dt); this.motes.c.x = 0; this.motes.update(dt, C); this.flames.forEach(f => f.update(dt)); this.lamps.update(dt, me); this.glass.forEach((g, i) => { g.s.alpha = g.a * (1 + .14 * noise1(t * .4, i)) + this.storm.v * g.k; });
    const l = this.slides?.light ?? .8, v = .92 + .08 * noise1(t * 6, 2); this.beam.alpha = v * l; this.glow.alpha = .1 * v * l; this.pool.alpha = .12 * v * l; if (kit) this.slides?.update(dt, kit, dealt);
    // il coro ciondola; ogni tanto qualcuno si riprende di scatto, e si riaddormenta
    this.pupils.forEach((s, i) => { const q = Math.sin(t * (.5 + i % 5 * .07) + i * 1.9), up = Math.max(0, Math.sin(t * .23 + i * 2.3) - .97) * 33; s.rotation = .07 * q * (1 - up); s.y = 740 + 3 * Math.max(0, q) - 9 * up; });
    for (const [n, w] of [['hand', .9], ['crowd', .7]] as const) if (d.by[n]) d.by[n].rotation = .012 * Math.sin(t * w);
  }
  destroy() { this.d.destroy(); }
}

/** Diapositive: la copertina (solo la prima volta), la regola del personaggio, l'attacco base, le tre abilità e la super. Scorrono da sole; usando una mossa arriva la sua. In una sfida c'è solo la scheda della creatura. */
class Slides {
  readonly c = new Container(); light = 1; index = 0; private page = new Container(); private cover = new Container(); private inside = new Container(); private title = txt('', { font: GOTH, size: 66, color: COL.white }); private body = txt('', { size: 33, color: COL.cream, wrap: 548, lh: 39 }); private who: Text; private num = txt('', { size: 28, color: COL.fog, anchor: [1, 0] }); private cd = txt('', { size: 31, bold: true, color: COL.gold }); private hits = txt('', { size: 31, bold: true, color: COL.cream, anchor: [1, 0] }); private icon = new Graphics(); private face = new Graphics(); private key = new Container(); private flash = new Graphics().rect(0, 0, S.w, S.h).fill(0xf3e6cf); private t = 0; private hold = 0; /** -2 = nessun cambio in corso */ private next = -2; private sw = 1; private off = false; private last: unknown = null; private d0 = 0; private dmg = -1; private pop = 0; private live = 0; /** da quanto è finito l'attacco base: chi continua a colpire continua a contare */ private rest = 9;
  constructor(private k: Kit, first: boolean, private foe?: Sheet) {
    if (first || foe) { this.index = -1; this.hold = 3.6; }
    const bg = new Graphics().rect(0, 0, S.w, S.h).fill(0x1b181e).rect(0, 0, S.w, 50).fill(0x2a252d).rect(0, 50, S.w, 3).fill({ color: k.accent, alpha: .85 }); if (!foe) bg.rect(0, S.h - 84, S.w, 2).fill({ color: 0x5b545d, alpha: .7 }); this.who = txt(`${hero(k.def.id).name}  ${k.def.verb}`, { size: 29, color: COL.pale }); this.who.position.set(24, 8); this.num.position.set(S.w - 24, 9); this.title.position.set(COLUMN, 64); this.body.position.set(COLUMN + 2, 148); this.cd.position.set(COLUMN, S.h - 63); this.hits.position.set(S.w - 28, S.h - 63); this.key.position.set(COLUMN, S.h - 66); this.icon.position.set(114, 200); this.face.position.set(114, 200);
    this.face.circle(0, 0, 78).fill(0x26222a).arc(0, 0, 78, Math.PI * .82, Math.PI * 1.62).stroke({ color: COL.cream, width: 4 }).moveTo(...at(78, 1.7)).arc(0, 0, 78, Math.PI * 1.7, Math.PI * 2.4).stroke({ color: 0x5b545d, width: 2 }); this.flash.alpha = 0; const mask = new Graphics().rect(0, 0, S.w, S.h).fill(0xffffff); this.inside.addChild(this.num, this.face, this.icon, this.title, this.body, this.key, this.cd, this.hits); this.page.addChild(this.who, this.inside, this.cover);
    if (foe) this.sheet(); else { const a = txt('Sala formazione', { font: GOTH, size: 118, color: COL.white, anchor: [.5, .5] }), b = txt('Tre bersagli, nessun voto finale.', { size: 38, italic: true, color: COL.cream, anchor: [.5, .5] }); a.position.set(S.w / 2, 196); b.position.set(S.w / 2, 306); this.cover.addChild(a, b, new Graphics().poly([S.w / 2 - 250, 262, S.w / 2, 259.5, S.w / 2 + 250, 262, S.w / 2, 265]).fill(COL.gold)); }
    this.c.addChild(bg, this.page, this.flash, mask); this.page.mask = mask; this.fill();
  }
  device() { this.fill(); }
  /** la scheda della creatura; quando se n'è andata, il tempo di riprendere fiato */
  private sheet() {
    const f = this.foe!, c = this.cover, off = this.off, put = (t: Text, x: number, y: number, w = 9e9) => { t.scale.set(Math.min(1, w / t.width)); t.position.set(x, y); c.addChild(t); return t; }; c.removeChildren().forEach(o => o.destroy({ children: true }));
    const n = put(txt(off ? 'Via libera' : f.name, { font: GOTH, size: 88, color: COL.white, anchor: [0, .5] }), 40, 118, S.w - 80), k = put(txt(off ? `${f.name}: rientra fra un momento` : f.kind, { size: 33, italic: true, color: COL.fog }), 42, 164, S.w - 80), g = new Graphics(); c.addChild(g); g.poly([40, 218, S.w / 2, 215.5, S.w - 40, 218, S.w / 2, 220.5]).fill(COL.gold); put(txt(`Registro, n. ${f.no}`, { size: 28, color: COL.fog, anchor: [1, 0] }), S.w - 24, 9); if (off) return; void n;
    if (f.alfa) { const t = put(txt(BOOK.alfa.toUpperCase(), { size: 27, bold: true, color: COL.cream, anchor: [0, .5] }), 42 + k.width + 30, 184), w = t.width; g.poly([t.x - 14, 164, t.x + w + 16, 162, t.x + w + 13, 205, t.x - 11, 206]).fill(0x7d2a38); }
    let y = 238; f.rows.forEach((s, i) => { const t = put(txt(s, { size: 33, color: COL.cream, wrap: S.w - 142, lh: 39 }), 100, y), m = y + 22; if (i) g.circle(62, m, 13).stroke({ color: COL.gold, width: 3 }).moveTo(62, m - 20).lineTo(62, m + 20).moveTo(42, m).lineTo(82, m).stroke({ color: COL.gold, width: 3 }); else for (const a of [0, 1, 2]) { const x = Math.sin(a * Math.PI / 3) * 17, v = Math.cos(a * Math.PI / 3) * 17; g.moveTo(62 - x, m - v).lineTo(62 + x, m + v).stroke({ color: COL.gold, width: 4.4 }); } y += t.height + 14; });
  }
  /** in una sfida: la creatura è in sala (true) o se n'è appena andata */
  rival(on: boolean) { if (this.off === !on) return; this.off = !on; this.next = -1; this.sw = 0; }
  private fill() {
    this.cover.visible = this.index < 0; this.inside.visible = !this.cover.visible; const i = Math.max(0, this.index), d = this.k.def, s = i > 1 ? d.skills[i - 2] : i ? d.basic : null; this.title.scale.set(1); this.title.text = s ? s.name : d.rule; this.title.scale.set(Math.min(1, 556 / this.title.width)); this.title.y = 64 + (1 - this.title.scale.y) * 34; this.body.text = s ? s.text : d.ruleText; this.num.text = `${i + 1} / ${PAGES}`; this.key.removeChildren().forEach(c => c.destroy({ children: true })); this.icon.clear(); this.face.visible = !!s; let w = 0;
    if (s) { s.icon(this.icon); this.icon.scale.set(1.45); this.icon.position.set(114, 200); if (game.input.device !== 'touch') { const q = keycap(KEYS[i - 1], game.input.device, 42); w = (q as any).w; this.key.addChild(q); } this.cd.style.fill = i === 5 ? this.k.accent : COL.gold; this.cd.text = 'cd' in s ? `${i === 5 ? 'Super, ricarica' : 'Ricarica'} ${s.cd} s` : `Attacco base, ${s.far ? 'da lontano' : 'da vicino'}`; } else { this.icon.scale.set(.8); this.icon.position.set(26, 186); this.cd.text = 'La sua regola, sempre attiva'; this.cd.style.fill = COL.fog; } this.cd.x = w ? COLUMN + w + 18 : COLUMN;
    this.hits.text = '';
  }
  /** passa a una diapositiva; `used` = l'ha chiamata chi gioca */
  show(i: number, used = false) { if (used) { this.hold = STAY + 3; this.dmg = 0; } if (i === this.index && this.next < -1) { if (used) this.pop = 1; return; } this.next = i; this.sw = 0; if (used) game.audio.play('tock', .5); }
  update(dt: number, k: Kit, dealt: number) {
    this.t += dt; if (!this.foe) this.follow(dt, k, dealt);
    // cambio di diapositiva: buio, lampo, immagine che si assesta
    this.sw += dt / .34; const u = clamp(this.sw); if (this.next > -2 && u >= .3) { this.index = this.next; this.next = -2; const keep = this.dmg; if (this.foe) this.sheet(); this.fill(); this.dmg = this.live > 0 ? keep : -1; } const e = ease.out3(clamp((u - .3) / .7)); this.page.visible = u < .02 || u >= .3; this.page.y = u < .3 ? 0 : (1 - e) * -26; this.page.alpha = u < .3 ? 1 : .35 + .65 * e; this.flash.alpha = u > .3 ? .3 * (1 - e) * (1 - e) : 0; this.light = damp(this.light, u < .3 ? .25 : 1, 24, dt);
    if (!this.index) { this.icon.clear(); k.def.meter(this.icon, k, this.t); }
  }
  /** segue chi si comanda: la mossa appena usata e quanti danni ha fatto */
  private follow(dt: number, k: Kit, dealt: number) {
    const c = k.cast; if (c && c !== this.last) { this.show(c.i === 4 ? 1 : c.i + 2, true); if (c.i !== 4 || this.rest > 1) this.d0 = dealt; this.live = c.T + 4; } this.last = c; this.rest = c?.i === 4 ? 0 : this.rest + dt; this.live -= dt; this.hold -= dt; this.pop = Math.max(0, this.pop - dt * 5); if (this.hold <= 0) { this.hold = STAY; if (this.t > 1) this.show((this.index + 1) % PAGES); }
    if (this.live > 0) { const v = Math.round(dealt - this.d0); if (v !== this.dmg) { this.dmg = v; this.pop = 1; } } const s = this.dmg > 0 && this.index > 0 && this.next < -1 ? `${this.dmg} danni` : ''; if (this.hits.text !== s) this.hits.text = s; this.hits.scale.set(1 + .22 * ease.out3(this.pop));
  }
}
const at = (r: number, a: number): [number, number] => [Math.cos(a * Math.PI) * r, Math.sin(a * Math.PI) * r];
