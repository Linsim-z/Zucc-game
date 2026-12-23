import { DEG, clamp, lerp, sstep } from '../engine/math';

/**
 * GIRARSI DAVVERO
 *
 * La tavola mostra ogni personaggio di tre quarti. tools/art/views.py aggiunge fronte e schiena; qui
 * si passa dall'una all'altra facendo scorrere il disegno sul volume, come se testa e busto fossero
 * cilindri: niente più figurina di carta che si ribalta.
 *
 * L'imbardata è in gradi: 0 = verso chi guarda, 40 = tre quarti a destra (la tavola), 90 = di
 * profilo, 180 = di schiena; i negativi sono gli stessi angoli verso sinistra. Lo scheletro lavora
 * sempre "rivolto a destra" con l'angolo senza segno; il lato sinistro è lo specchio, e il cambio
 * avviene solo a 0 e a 180, dove disegno e posa sono simmetrici e quindi non si nota.
 */
export const REST = 40;
const S40 = Math.sin(REST * DEG), C40 = Math.cos(REST * DEG), STEP = 10, FAR = 2.2;

/** quanto si vede di fianco: 1 = come nella tavola, 0 = esattamente di fronte o di spalle */
export const side = (th: number) => th >= REST && th <= 180 - REST ? 1 : clamp(Math.sin(th * DEG) / S40);
/** posizione laterale di spalle e anche: 1 = tavola, w = di fronte, 0 = di profilo, negativa = di spalle */
export function lateral(th: number, w: number) {
  if (th <= REST) return lerp(w, 1, side(th)); if (th >= 180 - REST) return -lerp(w, 1, side(th));
  return Math.cos(th * DEG) / C40;
}
/** riporta un angolo fra -180 e 180 */
export const wrap = (a: number) => ((a + 180) % 360 + 360) % 360 - 180;

/** misure riga per riga: asse C, bordo vicino L, bordo lontano T; hair = colore pieno dei capelli (vedi tools/art/views.py) */
export interface ViewTable { y: number; k: number; a: number; C: number[]; L: number[]; T: number[]; hair?: [number, number, number] }
export type Kind = 'Q' | 'F' | 'B';                 // tre quarti (tavola), fronte, schiena

/** i bordi veri hanno ciocche e pieghe: per far scorrere il disegno sul volume serve un contorno liscio */
const soften = (v: number[], n = 4) => { for (let k = 0; k < n; k++) v = v.map((x, i) => (v[Math.max(0, i - 1)] + 2 * x + v[Math.min(v.length - 1, i + 1)]) / 4); return v; };
const row = (v: number[], t: number) => { const i = clamp(Math.floor(t), 0, v.length - 2); return lerp(v[i], v[i + 1], clamp(t - i)); };

/** Una parte disegnata in una certa vista, con quello che serve per portarla verso le altre. */
export class View {
  private x0: Float32Array; private x1: Float32Array;      // posizione nella propria vista e in quella accanto
  private az: Float32Array; private v: Float32Array; private over: Float32Array;
  private X: Float32Array; private Rq: Float32Array; private R: Float32Array; private tail: Float32Array;   // tail: quanto sporge oltre il bordo lontano
  /** punto della tavola a cui corrisponde ogni vertice, e se sta sulla metà specchiata: servono alle zone morbide */
  readonly ex: Float32Array; private mir: Int8Array;
  readonly hair: ViewTable['hair']; private wrapAround: boolean;

  constructor(readonly kind: Kind, t: ViewTable, bx: Float32Array, by: Float32Array, head: boolean) {
    this.hair = t.hair; this.wrapAround = !head || !!t.hair;
    const n = bx.length, F = () => new Float32Array(n);
    this.x0 = bx; this.x1 = F(); this.az = F(); this.v = F(); this.over = F(); this.X = F(); this.Rq = F(); this.R = F(); this.tail = F(); this.ex = F(); this.mir = new Int8Array(n).fill(1);
    const sL = soften(t.L), sT = soften(t.T.map((x, i) => Math.max(x, t.C[i] + 6))), sR = soften(t.C.map((c, i) => Math.max((c - t.L[i]) * t.k, 2)));
    for (let i = 0; i < n; i++) {
      const q = (by[i] - t.y) / STEP, l = row(sL, q), e = row(sT, q), w = row(sR, q), C = row(t.C, q), L = row(t.L, q), T = Math.max(row(t.T, q), C + 6), R = Math.max((C - L) * t.k, 2), x = bx[i];
      const Tf = Math.min(T, C + (C - L) * .68);                                                               // un ciuffo in avanti non deve allargare il viso
      const near = (u: number) => u <= 1 ? C - (C - L) * (t.a * u + (1 - t.a) * u * u) : L - (u - 1) * R;      // fronte -> tavola, metà vicina
      this.X[i] = (l + e) / 2; this.Rq[i] = (e - l) / 2; this.R[i] = w;
      if (kind === 'Q') {
        this.ex[i] = x;
        if (x <= C) { const s = (C - x) / Math.max(C - L, 1); this.x1[i] = s <= 1 ? -R * (-t.a + Math.sqrt(t.a * t.a + 4 * (1 - t.a) * s)) / (2 * (1 - t.a)) : -R - (L - x); }
        else { const s = (x - C) / (T - C); this.tail[i] = Math.max(0, x - T); this.x1[i] = s <= 1 ? R * (1 - Math.pow(1 - s, 1 / FAR)) : R; }
        this.set(i, (x - this.X[i]) / this.Rq[i], x < l ? x - l : x > e ? x - e : 0);
      } else {
        const u = Math.abs(x) / R; this.ex[i] = near(u); if (x > 0) this.mir[i] = -1;
        if (kind === 'F') this.x1[i] = x <= 0 ? near(u) : u <= 1 ? C + (Tf - C) * (1 - Math.pow(1 - u, FAR)) : Tf + (x - R) * .25;
        this.set(i, x / w, Math.abs(x) > w ? Math.sign(x) * (Math.abs(x) - w) : 0);
      }
    }
  }
  private set(i: number, v: number, over: number) { v = clamp(v, -1, 1); this.v[i] = v; this.az[i] = Math.asin(v) / DEG; this.over[i] = over; }

  /**
   * Verso in cui ondeggiano capelli e stoffa: le due metà di fronte (o di schiena) si muovono a specchio, ma prima di
   * sfumare nel tre quarti tornano a muoversi insieme, altrimenti i bordi delle due viste non coincidono.
   */
  sway(i: number, th: number) {
    if (this.mir[i] < 0) return this.kind === 'F' ? 2 * sstep(4, 17, th) - 1 : -1;
    return this.tail[i] && th < REST ? 1 - .75 * clamp(this.tail[i] / 14) * (1 - sstep(12, 34, th)) : 1;
  }

  /** si vede, a questo angolo? */
  shown(th: number) { return this.kind === 'F' ? th < 26 : this.kind === 'B' ? th > 41 : th > 14 && th < 168; }

  /** x del vertice i con il corpo girato di th gradi (c = side(th)) */
  x(i: number, th: number, c: number) {
    if (this.kind === 'F') return lerp(this.x0[i], this.x1[i], c);
    // maniche, occhiali, ciuffi che sporgono dal lato lontano si raccolgono prima di arrivare di fronte
    if (this.kind === 'Q' && th <= REST) { const o = this.tail[i]; return lerp(this.x1[i], this.x0[i] - o, c) + o * lerp(.12, 1, sstep(12, 34, th)); }
    const s = th <= 180 - REST ? 1 : c, X = this.X[i] * s, W = lerp(this.R[i], this.Rq[i], s), o = this.over[i], v = this.v[i], az = this.az[i];
    if (o < 0) return X - W + o;                                                                               // ciocche dietro: restano sul bordo
    if (v < -EDGE) return X + W * v;                                                                           // anche la luce di taglio resta sul bordo
    if (this.kind === 'Q') {
      if (o > 0) return X + W + o * (1 - sstep(50, 95, th));                                                   // naso, occhiali: spariscono oltre il profilo
      return X + W * lerp(v, sin(Math.min(az + th - REST, 90)), sstep(-EDGE, -.72, v));
    }
    // La schiena, sul fianco, si allunga fino a coprire la zona che nel tre quarti è di taglio
    const k = this.wrapAround ? 1 - sstep(140, 175, th) : 0, a = az < 15 ? az : az + (az - 15) * .95 * k;
    return X + W * Math.max(sin(clamp(a - (180 - th), -90, 90)), -EDGE) + (o > 0 ? o * sstep(145, 178, th) : 0);
  }
  alpha(i: number, th: number) {
    // fra fronte e tre quarti il passaggio è breve (un fotogramma o due): la vista che arriva è già piena quando l'altra se ne va
    if (this.kind === 'F') return 1 - sstep(18, 26, th);
    if (this.kind === 'Q') return th <= REST ? sstep(14, 18, th) * (1 - clamp(this.tail[i] / 10) * (1 - sstep(16, 22, th))) : 1 - sstep(152, 168, th);   // quel che sporge sparisce prima, a bordi netti
    const e = this.wrapAround ? 1 - sstep(55, 65, this.az[i]) : 1 - sstep(50 + 24 * sstep(80, 130, th), 86, this.az[i]);
    return lerp(e, 1, sstep(140, 165, th)) * sstep(41, 52, th);
  }
  /** quanto spegnere i riflessi chiari dei capelli: stanno bene sul bordo, non in mezzo alla testa quando è di profilo */
  dim(i: number, th: number) {
    if (!this.hair || th <= 45 || th >= 165 || this.kind === 'F' || this.v[i] < -EDGE || this.over[i]) return 0;
    return sstep(45, 58, th) * (1 - sstep(140, 165, th)) * (this.kind === 'B' ? 1 - sstep(.85, .97, this.v[i]) : 1 - sstep(-.6, -.45, this.v[i]));
  }
}
const EDGE = .87, sin = (deg: number) => Math.sin(deg * DEG);
