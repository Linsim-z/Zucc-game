import type { Solid } from '../characters/actor';
import type { Arena } from '../combat/arena';
import type { Foe } from '../combat/foe';
import type { Diorama } from '../fx/diorama';
import { Alert } from '../foes/alert';
import { Chair } from '../foes/chair';
import { Meeting } from '../foes/meeting';
import { Mob } from '../foes/mob';
import { Numb } from '../foes/numb';
import { Moth } from '../foes/postits';
import { Toast } from '../foes/toast';
import { Gate } from './gate';

/**
 * STANZE: un piano è una fila di stanze. Si entra, i cancelli scendono, arriva chi deve arrivare, un'ondata alla volta;
 * quando non c'è più nessuno i cancelli risalgono. Chi c'è e quando arriva sta nel file `….layout.json` del piano.
 */
export type Spawn = [who: string, x: number, how: 'doze' | 'mist' | 'drop' | 'board', n?: number];
export interface RoomDef { l: number; r: number; boss?: boolean; waves?: Spawn[][] }
/** da quanto dentro scattano i cancelli, e da quanto lontano la stanza si riempie */
const IN = 170, NEAR = 1500;

export class Hall {
  state: 'wait' | 'fight' | 'free' = 'wait'; full = false; wave = 0; /** aspetta l'ondata, da quanto e per quanto */ due = true; t = 0; pause = 1; crew: Foe[] = []; boss: Meeting | null = null;
  constructor(readonly i: number, readonly d: RoomDef, readonly a: Gate, readonly b: Gate) {}
  get mid() { return (this.d.l + this.d.r) / 2; }
  /** quanti non hanno ancora finito */ get left() { return this.crew.filter(f => f.ko <= 0).length; }
}

export class Rooms {
  readonly halls: Hall[]; /** la stanza chiusa in cui si è adesso */ now: Hall | null = null; private count = 0; private stray: Foe[] = []; private run = 0; private against = 0;
  /** chi altro sa arrivare, oltre a chi abita il Piano 1: il catalogo di foes/index.ts, che si scarica solo se una stanza lo chiede */ cast: Record<string, (A: Arena, x: number, i?: number) => Foe> = {};
  onShut: (h: Hall) => void = () => {}; onFree: (h: Hall) => void = () => {}; onWave: (h: Hall) => void = () => {};
  /** `edge`: i confini del piano; `board`: la lavagna da cui si staccano i post-it (x nel mondo, vicinanza, altezza dei foglietti) */
  constructor(private A: Arena, private d: Diorama, defs: RoomDef[], private edge: [number, number], private loose: Spawn[] = [], private board?: { x: number; p: number; y: number }) { this.halls = defs.map((r, i) => new Hall(i, r, new Gate(d, r.l, A.G, A.fx), new Gate(d, r.r, A.G, A.fx))); }

  /** chi dorme nei corridoi, fuori dalle stanze */
  wander(from = 0) { for (const s of this.loose) if (s[1] > from) this.stray.push(...this.spawn(s)); }
  /** mette in scena qualcuno e lo restituisce */
  spawn([who, x, how, n = 1]: Spawn): Foe[] {
    const A = this.A, i = this.count++, add = <F extends Foe>(f: F) => { A.addFoe(f); return f; }, come = (f: Mob) => { add(f); if (how === 'mist') f.arrive(x < A.me.x ? 1 : -1); return [f]; };
    if (who === 'numb') return come(new Numb(A, x, { look: i, doze: how === 'doze' })); if (who === 'chair') return come(new Chair(A, x)); if (who === 'priority') return come(new Alert(A, x));
    if (who === 'toast') return [add(new Toast(A, x, { y: how === 'drop' ? -90 : undefined }))];
    if (who === 'postits') { const b = this.board, d = this.d; return Array.from({ length: n }, (_, j) => { const bx = b ? b.x - 480 + (j * 137 % 240) : x + j * 60, by = b ? b.y + (j * 89 % 210) : A.G - 330 - (j % 3) * 60, f = add(new Moth(A, b ? d.worldX(bx, b.p) : bx, by, i + j, .7 + j * .32)); if (b) f.pin = () => d.worldX(bx, b.p); return f; }); }
    const make = this.cast[who]; if (!make) throw new Error(`Non so chi sia «${who}»`);
    return Array.from({ length: n }, (_, j) => { const f = add(make(A, x + (j - (n - 1) / 2) * 150, i + j)); if (how === 'drop') { f.y = -90; f.grounded = false; } else if (how === 'mist' && f instanceof Mob) f.arrive(x < A.me.x ? 1 : -1); return f; });
  }
  /** riempie una stanza con chi c'è già quando si arriva */
  private fill(h: Hall) { if (h.full) return; h.full = true; h.wave = 0; h.due = !h.d.boss; h.crew = []; if (h.d.boss) { h.boss = new Meeting(this.A, h.mid); h.boss.join(); h.crew = [h.boss, ...h.boss.guests]; } else for (const s of h.d.waves![0]) if (s[2] === 'doze') h.crew.push(...this.spawn(s)); }
  private shut(h: Hall) {
    const A = this.A; this.fill(h); this.now = h; h.state = 'fight'; h.t = 0; h.pause = 1.1; h.a.close(); h.b.close(); A.lvl.left = h.d.l + 12; A.lvl.right = h.d.r - 12; A.bounds = [h.d.l + 8, h.d.r - 8];
    // chi seguiva chi si comanda resta fuori un istante, e rientra dal fondo
    for (const f of this.stray) if (f.ko <= 0 && f instanceof Mob) { if (f.x < h.d.l + 60 || f.x > h.d.r - 60) { f.x = f.x < h.mid ? h.d.l + 200 : h.d.r - 200; f.y = A.G; f.arrive(f.x < A.me.x ? 1 : -1); } h.crew.push(f); } this.stray = this.stray.filter(f => f.ko > 0); this.onShut(h);
  }
  private free(h: Hall) { const A = this.A; h.state = 'free'; h.a.open(); h.b.open(); this.now = null; [A.lvl.left, A.lvl.right] = this.edge; A.bounds = [...this.edge]; this.onFree(h); }
  /** già sistemata: chi ricomincia da più avanti la trova aperta */
  skip(i: number) { const h = this.halls[i]; h.state = 'free'; h.full = true; h.a.sign(2); h.b.sign(2); }
  /** torna com'era prima di entrare */
  reset(h: Hall | null) { const A = this.A; for (const f of [...A.foes]) A.remove(f); this.stray = []; this.now = null; [A.lvl.left, A.lvl.right] = this.edge; A.bounds = [...this.edge]; for (const o of this.halls) if (o === h || o.state === 'wait') { o.state = 'wait'; o.full = false; o.crew = []; o.boss = null; o.a.reset(); o.b.reset(); } }

  /** dt = secondi di gioco; false in `on` = chi si comanda non sta giocando (è in ascensore, è a terra) */
  update(dt: number, real: number, on: boolean) {
    // finché una stanza è chiusa le altre restano vuote: i suoi confini valgono per tutti
    const x = this.A.me.x, h = this.now; for (const o of this.halls) { if (Math.abs(x - o.d.l) < 3400 || Math.abs(x - o.d.r) < 3400) { o.a.update(real); o.b.update(real); } if (!h && o.state === 'wait' && x > o.d.l - NEAR && x < o.d.r + NEAR) this.fill(o); }
    if (!on) return; if (!h) { for (const o of this.halls) if (o.state === 'wait' && x > o.d.l + IN && x < o.d.r - IN) { this.shut(o); break; } return; }
    // chi va a sbattere contro il cancello chiuso lo fa ondeggiare
    const m = this.A.me, side = m.x < h.d.l + 16 ? -1 : m.x > h.d.r - 16 ? 1 : 0; if (side && side !== this.against && this.run * side > 260) (side < 0 ? h.a : h.b).bump(this.run); this.against = side; this.run = m.vx;
    h.t += dt; if (h.due) { if (h.t > h.pause) { h.due = false; for (const s of h.d.waves![h.wave]) if (!(h.wave === 0 && s[2] === 'doze')) h.crew.push(...this.spawn(s)); this.onWave(h); } return; }
    // chi è comparso nel frattempo (una copia, una finestrella, una gemella) conta come gli altri
    for (const f of this.A.foes) if (!f.prop && f.ko <= 0 && f.x > h.d.l && f.x < h.d.r && !h.crew.includes(f)) h.crew.push(f);
    if (h.left) { h.t = 0; return; } if (h.t < .5) return;   // un attimo per riprendere fiato
    if (!h.d.boss && h.wave < h.d.waves!.length - 1) { h.wave++; h.due = true; h.t = 0; h.pause = .35; } else this.free(h);
  }
}
/** ripiani su cui si salta, dal basso */
export const shelfTop = (x: number, half: number, y: number): Solid => ({ x0: x - half, x1: x + half, y0: y, y1: y + 24, oneWay: true });
