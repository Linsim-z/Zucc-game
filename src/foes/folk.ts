import { Container, Sprite } from 'pixi.js';
import { DEG, clamp, damp, lerp, smooth } from '../engine/math';
import { Strip, foes, hose, part } from './art';

/**
 * COLLEGA: una persona montata con i pezzi di tools/art/kit/folk.mjs. Si gira davvero: passa di fronte, le spalle si
 * scambiano di posto e solo a quel punto il disegno si specchia. Ogni canale della posa insegue il suo valore, quindi
 * chi lo comanda scrive dove vuole arrivare e il passaggio viene morbido da solo.
 *
 * Coordinate: quelle del disegno, rivolto a destra, origine a terra. (hx, hy) bacino, `lean` inclinazione della schiena,
 * `curl` quanto è curva, `head` rotazione della testa; n* e f* mano vicina e lontana rispetto al collo; a* e b* piedi;
 * l* il peso che porta (`hold`: le mani lo seguono da sole).
 */
const CH = ['hx', 'hy', 'lean', 'curl', 'head', 'hdx', 'hdy', 'nx', 'ny', 'nr', 'fx', 'fy', 'fr', 'ax', 'ay', 'ar', 'bx', 'by', 'br', 'lx', 'ly', 'lr'] as const;
type Ch = typeof CH[number]; export type FolkPose = Record<Ch, number>;
export type Mood = 'numb' | 'yell' | 'ouch' | 'doze' | 'flat' | 'awake';
export interface Look { id: string; load?: string; memo?: string; badge?: boolean; near?: string; far?: string; legs?: boolean; /** la faccia con cui comincia */ face?: Mood; /** ha delle scritte in faccia: verso sinistra serve un disegno a parte, non lo specchio */ sided?: boolean; /** scarpe diverse (il nome, e il nome con la F per quella di fronte) */ shoe?: string; /** niente faccia: una testa per verso e basta */ blank?: boolean; /** misure diverse: bacino, schiena, braccio, gamba, mezze spalle, mezzi fianchi */ dims?: [number, number, number, number, number, number] }
const DIMS: [number, number, number, number, number, number] = [-250, 236, 200, 226, 84, 32]; export const FOLK_K = .305;
/** in piedi, braccia lungo i fianchi */
export const REST: FolkPose = { hx: 0, hy: 0, lean: 3, curl: 10, head: 6, hdx: 0, hdy: 0, nx: -92, ny: 214, nr: 0, fx: 96, fy: 206, fr: 0, ax: 0, ay: 0, ar: 0, bx: 0, by: 0, br: 0, lx: 44, ly: 188, lr: 0 };

export class Folk {
  readonly c = new Container(); readonly pose: FolkPose = { ...REST }; private now: FolkPose = { ...REST };
  /** −1 di tre quarti a sinistra, 0 di fronte, 1 di tre quarti a destra */ yaw = 1; private side = 1; mood: Mood = 'numb'; hold: boolean; /** taglio a metà: quanto si stacca la parte sopra (0..1) */ cut = 0; private t = Math.random() * 9;
  private spine: Strip; private armN: Strip; private armF: Strip; private legN: Strip | null = null; private legF: Strip | null = null; private shoeN: Sprite | null = null; private shoeF: Sprite | null = null; private handN: Sprite; private handF: Sprite; /** quello che sta in testa (nasi, fiocchi, denti) si aggiunge qui; `upC` è tutto il busto */ readonly headC = new Container(); private headS: Sprite; readonly memo: Sprite | null = null; readonly load: Sprite | null = null; private badge: Sprite | null = null; readonly upC = new Container(); private nearC = new Container(); private farC = new Container();
  private kinds: [string, string]; private shown = ''; private frame = -1; /** dove sono collo e testa, in unità del disegno */ neck = { x: 0, y: -486, a: 0 }; /** e le due mani: lontana e vicina */ tip = { x: 0, y: 0 }; near = { x: 0, y: 0 }; /** braccia che si allungano (1 = normali) */ armK: [number, number] = [1, 1]; private swing = 0; private swingV = 0; private lastX = 0;
  constructor(readonly look: Look, k = FOLK_K) {
    const id = look.id; this.kinds = [look.near ?? 'hand-open', look.far ?? 'hand-open']; this.hold = !!look.load; this.spine = new Strip(id + '-t2', 8, true); this.armN = new Strip(id + '-arm'); this.armF = new Strip(id + '-arm'); this.handN = part(this.kinds[0]); this.handF = part(this.kinds[1]); this.mood = look.face ?? 'numb'; this.headS = part(look.blank ? `${id}-h2` : `${id}-h2-${this.mood}`); this.headC.addChild(this.headS); if (look.memo) this.headC.addChild(this.memo = part(look.memo)); if (look.load) this.load = part(look.load); if (look.badge) this.badge = part('badge');
    this.farC.addChild(this.armF.mesh, this.handF); this.nearC.addChild(this.armN.mesh, this.handN); if (look.legs !== false) { this.legN = new Strip(id + '-leg'); this.legF = new Strip(id + '-leg'); const sh = look.shoe ?? 'shoe'; this.shoeN = part(sh); this.shoeF = part(sh); this.c.addChild(this.shoeF, this.legF.mesh, this.shoeN, this.legN.mesh); }
    this.upC.addChild(this.farC, this.spine.mesh); if (this.badge) this.upC.addChild(this.badge); this.upC.addChild(this.headC); if (this.load) this.upC.addChild(this.load); this.upC.addChild(this.nearC); this.c.addChild(this.upC); this.k = k; this.c.scale.set(k);
  }
  private k: number; /** da che parte è girato il disegno: 1 = destra */ get way() { return this.side; }
  /** qualcosa che pende dalla mano lontana (la borsa) */ private sack: Sprite | null = null; give(n: string, near = false) { if (this.sack) return; this.sackN = near; (near ? this.nearC : this.farC).addChildAt(this.sack = part(n), 0); } private sackN = false;
  /** una tazza in mano, dritta qualunque cosa faccia il braccio */ private cup: Sprite | null = null; grip(n: string) { if (!this.cup) this.farC.addChildAt(this.cup = part(n), this.farC.children.length - 1); }
  /** cambia quello che ha in mano */ hands(near: string, far: string) { this.kinds = [near, far]; this.frame = -1; }
  /** scrive una posa: i canali che mancano restano com'erano */
  set(p: Partial<FolkPose>) { Object.assign(this.pose, p); }
  /** subito nella posa, senza passaggi */ snap() { Object.assign(this.now, this.pose); }
  /** passo: ph = fase, a = ampiezza, drag = quanto trascina il secondo piede */
  walk(ph: number, a: number, lift = 16, drag = 0) { const f = (p: number, h: number): [number, number, number] => { p -= Math.floor(p); if (p < .6) return [lerp(1, -1, p / .6), 0, 0]; const q = (p - .6) / .4; return [lerp(-1, 1, smooth(q)), Math.sin(Math.PI * q) * h, Math.sin(Math.PI * q) * 22 * (1 - q * 1.6)]; }, [x, y, r] = f(ph, lift), [u, v, w] = f(ph + .5, lift * (1 - drag)), P = this.pose; P.ax = x * a; P.ay = -y; P.ar = r; P.bx = u * a; P.by = -v; P.br = w; }
  /** quanto avanza il corpo (unità di gioco) in un ciclo di passi di ampiezza a */ stride(a: number) { return a * 2 / .6 * this.k; }

  update(dt: number, rate = 14) {
    this.t += dt; const [HIP, SPINE, ARM, LEG, SW, HW] = this.look.dims ?? DIMS, P = this.pose, N = this.now, q = 1 - Math.exp(-rate * dt), qf = 1 - Math.exp(-Math.max(rate, 26) * dt); for (const c of CH) N[c] += (P[c] - N[c]) * (c === 'ax' || c === 'ay' || c === 'bx' || c === 'by' ? qf : q);
    const y = Math.abs(this.yaw), sd = this.yaw < 0 ? -1 : 1, fi = y > .7 ? 2 : y > .24 ? 1 : 0; if (sd !== this.side) { this.side = sd; for (const [a, b, m] of [['nx', 'fx', -1], ['ny', 'fy', 1], ['ax', 'bx', -1], ['ay', 'by', 1]] as [Ch, Ch, number][]) { const u = N[a]; N[a] = N[b] * m; N[b] = u * m; } this.frame = -1; }
    if (fi !== this.frame) { this.frame = fi; this.spine.swap(`${this.look.id}-t${fi}`); this.shown = ''; const [a, b] = this.side > 0 ? this.kinds : [this.kinds[1], this.kinds[0]]; this.put(this.handN, a); this.put(this.handF, b); if (this.shoeN) { const sh = (this.look.shoe ?? 'shoe') + (fi ? '' : 'F'); this.put(this.shoeN, sh); this.put(this.shoeF!, sh); } this.upC.setChildIndex(this.farC, fi ? 0 : 1); }
    const own = this.look.sided && sd < 0, h = this.look.blank ? `${this.look.id}-h${fi}` : `${this.look.id}-h${fi}${own && fi ? 'L' : ''}-${this.mood}`; if (h !== this.shown) { this.shown = h; this.put(this.headS, h); if (own) this.headS.scale.x *= -1; }
    this.c.scale.set(this.k * sd, this.k); for (const s of [this.load, this.memo, this.badge]) if (s) s.scale.x = Math.abs(s.scale.x) * sd; /* le scritte non si specchiano */ const f = y * 36 * DEG, cf = Math.cos(f), br = Math.sin(this.t * 1.7) * 2.2;
    // schiena: dal bacino al collo, piegandosi
    const hx = N.hx, hy = HIP + N.hy, L = N.lean * DEG, C = N.curl * DEG, pt = (s: number) => { const u = clamp(s / SPINE, -.2, 1.2), a = L + C * u * .5; return [hx + Math.sin(a) * s, hy - Math.cos(a) * s, L + C * u] as const; };
    this.spine.bend((u, o) => { const [x, yy, a] = pt(SPINE - u + br * (1 - u / SPINE)); o.x = x; o.y = yy; o.a = a; }); const [nx, ny, na] = pt(SPINE - 6 + br); this.neck.x = nx; this.neck.y = ny; this.neck.a = na;
    this.headC.position.set(nx + Math.sin(na) * 6 + N.hdx, ny + 4 + N.hdy); this.headC.rotation = N.head * DEG; if (this.memo) this.memo.position.set(lerp(0, 18, y), -176);
    if (this.badge) { const vx = (nx - this.lastX) / Math.max(dt, .004); this.lastX = nx; this.swingV += (-this.swing * 60 - this.swingV * 5 - clamp(vx, -600, 600) * .05) * Math.min(dt, .03); this.swing += this.swingV * Math.min(dt, .03); const [bx, by, ba] = pt(SPINE - 118); this.badge.position.set(bx + Math.cos(ba) * lerp(-2, 48, y), by); this.badge.rotation = ba * .3 + clamp(this.swing, -.6, .6); }
    // braccia
    const [sx, sy, sa] = pt(SPINE - 40), sw = SW * cf, ca = Math.cos(sa), si = Math.sin(sa), ax = sx - ca * sw, ay = sy - si * sw, bx = sx + ca * sw, by = sy + si * sw; let hnx = nx + N.nx, hny = ny + N.ny, hfx = nx + N.fx, hfy = ny + N.fy;
    if (this.load && this.hold) { const l = N.lr * DEG, cl = Math.cos(l), s = Math.sin(l), X = nx + N.lx, Y = ny + N.ly; this.load.position.set(X, Y); this.load.rotation = l; this.load.visible = true; hnx = X - cl * 48 + s * 6; hny = Y - s * 48 - cl * 6; hfx = X + cl * 66 + s * 14; hfy = Y + s * 66 - cl * 14; } else if (this.load) this.load.visible = false;
    const [kn, kf] = this.armK, reach = (x0: number, y0: number, x: number, yy: number, k = 1) => { const d = Math.hypot(x - x0, yy - y0), m = ARM * 1.04 * k; return d > m ? [x0 + (x - x0) / d * m, y0 + (yy - y0) / d * m] : [x, yy]; }, [n0, n1] = reach(ax, ay, hnx, hny, kn), [f0, f1] = reach(bx, by, hfx, hfy, kf), lift = this.hold && this.load;
    const an = hose(this.armN, ax, ay, n0, n1, ARM * kn, -.62, .78, kn), af = hose(this.armF, bx, by, f0, f1, ARM * kf, y < .3 ? .7 : -.2, .8, kf); this.near.x = n0; this.near.y = n1; this.handN.position.set(n0, n1); this.handN.rotation = an + N.nr * DEG; this.handF.position.set(f0, f1); this.tip.x = f0; this.tip.y = f1; this.handF.rotation = af + N.fr * DEG; if (lift) this.handN.rotation = this.handF.rotation = N.lr * DEG; if (this.cup) { this.cup.position.set(f0 + 22, f1 + 14); this.cup.rotation = clamp(-(ny + 60 - f1) / 300, -.9, 0) * (f1 < ny + 40 ? 1 : 0); } if (this.sack) { const a = this.sackN ? an : af, x = this.sackN ? n0 : f0, z = this.sackN ? n1 : f1; this.sack.position.set(x + Math.cos(a) * 26, z + Math.sin(a) * 26); this.sack.rotation = (a - Math.PI / 2) * .35; }
    // gambe
    if (this.legN) { const w = HW * cf, go = (s: Strip, sh: Sprite, x0: number, fx: number, fy: number, r: number) => { const X = x0 + fx * lerp(.25, 1, y), Y = -24 + fy; hose(s, hx + x0 * .9, hy + 6, X, Y + 2, LEG, 1, 0); sh.position.set(X, Y); sh.rotation = r * DEG * y; }; go(this.legF!, this.shoeF!, w, N.bx, N.by, N.br); go(this.legN, this.shoeN!, -w, N.ax, N.ay, N.ar); }
    this.upC.position.set(this.cut * 24 * Math.sin(this.t * 1.7), -this.cut * (120 + 26 * Math.sin(this.t * 2.6))); this.upC.rotation = this.cut * .1 * Math.sin(this.t * 2.1);
  }
  private put(s: Sprite, n: string) { const z = foes().size(n); s.texture = foes().tex(n); s.anchor.set(z.ax, z.ay); s.scale.set(1 / z.s); }
}
