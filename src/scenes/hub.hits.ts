import type { Sprite } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { Foe } from '../combat/foe';
import { Spring, clamp } from '../engine/math';
import LAY from './hub.layout.json';
import { T } from './hub.text';

/**
 * COSE CHE RISPONDONO: in atrio quasi tutto si può colpire. Niente si rompe: ogni oggetto si scuote, fa il suo rumore, dice
 * la sua e torna com'era. I colleghi no: chi dorme sulla panca sobbalza e basta (hub.life.ts).
 */
const G = LAY.ground, X = LAY.props;
interface Def { x: number; /** mezza larghezza, altezza, quota a cui sta */ w: number; h: number; y?: number; /** disegni che tremano, e quanto */ s?: (Sprite | undefined)[]; k?: number; /** battute, e a che altezza */ say: string[]; at?: number; /** che cosa succede; se restituisce una battuta, dice quella */ hit(n: number, dir: number, p: { x: number; y: number }): string | void }
export class Prop extends Foe {
  override small = true; override prop = true; count = 0; private shake = new Spring(0, 520, 11); private r0: number[]; private line = 0;
  constructor(A: Arena, readonly d: Def, /** si parla uno alla volta */ private talk: { until: number }) { super(A, d.x, 1); this.w = d.w; this.h = d.h; if (d.y !== undefined) this.y = d.y; this.view.visible = false; this.r0 = (d.s ?? []).map(s => s?.rotation ?? 0); }
  override struck(_n: number, dir: number, b: Blow) {
    const d = this.d, at = b.at ?? { x: this.x, y: this.y - 100 }; this.shake.kick(dir * 26 * (d.k ?? 1)); const own = d.hit(++this.count, dir, at); if (!own && this.A.t < this.talk.until) return;
    this.talk.until = this.A.t + 1.5; this.A.word(own || d.say[this.line++ % d.say.length], clamp(at.x, this.x - this.w, this.x + this.w), d.at ?? G - 300, { size: 34, ui: true, T: 1.8, rise: 34, rot: dir * .03 });
  }
  protected fall() {} step() {}
  draw(dt: number) { const a = clamp(this.shake.step(0, dt), -1.6, 1.6); this.d.s?.forEach((s, i) => { if (s) s.rotation = this.r0[i] + a * .012; }); }
  override bar() {}
}
/** quello che gli oggetti possono far succedere nella stanza */
export interface Room { by: Record<string, Sprite>; desk: Sprite[]; papers(x: number, y: number, n: number): void; dust(x: number, y: number): void; bell(): void; coffee(free: boolean): void; leds(): void; door(): void }

export function things(A: Arena, r: Room): Prop[] {
  const C = T.colpi, by = r.by, S = (n: Parameters<Arena['sfx']>[0], v = .6, p = 1) => A.sfx(n, v, p);
  const L: Def[] = [
    { x: X.entrance.x, w: 120, h: 330, say: C.portone, at: G - 350, hit: (_n, _d, p) => { S('thud', .8, .7); r.dust(p.x, p.y - 60); } },
    { x: X.clockin.x, w: 74, h: 420, s: [by.clockin], say: C.timbratrice, at: G - 300, hit: (_n, _d, p) => { S('stamp', .6, 1.2); r.papers(X.clockin.x + 60, G - 330, 1); r.dust(p.x, p.y); } },
    { x: X.board.x, w: 140, h: 420, s: [by.board], say: C.bacheca, at: G - 330, hit: n => { S('paper', .7); r.papers(X.board.x, G - 380, n % 3 ? 1 : 3); } },
    { x: X.desk.x, w: 262, h: 138, s: r.desk, k: .3, say: C.portineria, at: G - 330, hit: () => r.bell() },
    { x: X.registry.x, w: 66, h: 290, s: [by.registry], say: C.registro, at: G - 262, hit: () => { S('flip', .8, .9); r.papers(X.registry.x, G - 280, 2); } },
    { x: X.coffee.x, w: 84, h: 330, s: [by.coffee], k: .7, say: C.caffe, at: G - 262, hit: n => { S('clink', .5, .8); r.coffee(n % 3 === 0); if (n % 3 === 0) return C.offerto; } },
    { x: 2446, w: 70, h: 300, say: C.ignoto, at: G - 330, hit: (_n, _d, p) => { S('tock', .8, .7); r.dust(p.x, p.y); } },
    { x: X.lockers.x, w: 226, h: 304, s: [by.lockers], k: .4, say: C.armadietti, at: G - 250, hit: () => { S('clink', .8, .55); S('thud', .5, .8); } },
    { x: X.gym.x, w: 80, h: 340, say: C.formazione, at: G - 350, hit: () => S('thud', .7, 1.1) },
    { x: 3350, w: 78, h: 128, s: [by.cabinetLow], k: .8, say: C.schedari, at: G - 200, hit: () => { S('clink', .6, .6); r.papers(3350, G - 140, 2); } },
    { x: 3510, w: 78, h: 248, s: [by.cabinetTall], k: .6, say: C.schedari, at: G - 320, hit: () => { S('clink', .6, .5); r.papers(3510, G - 260, 2); } },
    { x: 3940, w: 180, h: 300, say: C.server, at: G - 280, hit: () => { S('zap', .3, 1.4); r.leds(); } },
    { x: X.elevator.x, w: 150, h: 380, y: G - 46, say: C.ascensore, at: G - 462, hit: () => r.door() },
  ];
  const talk = { until: 0 }; return L.map(d => A.addFoe(new Prop(A, d, talk)) as Prop);
}
