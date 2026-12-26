import { Container, Graphics, Matrix, Mesh, MeshGeometry, Sprite, Texture } from 'pixi.js';
import { clamp, damp, lerp, noise1 } from '../engine/math';
import { Strip, foes, hose, part } from './art';

/**
 * PEZZI VIVI: quello con cui sono montate le creature. Una scatola che gira davvero (e si piega come gomma), una sagoma con
 * il suo spessore, occhi che guardano, bocche che si aprono, arti e gambe che camminano senza scivolare.
 *
 * Coordinate del disegno: origine a terra, y verso il basso come sullo schermo. Nello spazio (`V3`) invece: x a destra di
 * chi guarda quando la creatura è di fronte, y in alto, z verso di noi. `a` è quanto è girata, in radianti: positivo a destra.
 */
export type P = [number, number];
export interface V3 { x: number; y: number; z: number }
export const INK = 0x0f0d12, CREAM = 0xe6d9c6, /** quanto si guarda dall'alto */ TILT = .22;
/** un punto dello spazio, visto da come è girata: x e y sul foglio, e quanto è vicino */
export const see = (x: number, y: number, z: number, a: number): [number, number, number] => { const c = Math.cos(a), s = Math.sin(a), Z = z * c - x * s; return [x * c + z * s, Z * TILT - y, Z]; };

/** linea morbida per questi punti */
export function spline(p: P[], sub = 6, closed = false): P[] {
  const n = p.length, o: P[] = []; if (n < 3) return p; const at = (i: number) => closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)];
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); for (let j = 0; j < sub; j++) { const t = j / sub, t2 = t * t, t3 = t2 * t, f = (k: 0 | 1) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3); o.push([f(0), f(1)]); } }
  if (!closed) o.push(p[n - 1]); return o;
}
/** tratto di china steso dal gioco: lo spessore cambia lungo la linea e il bordo non è mai perfetto */
export function ink(g: Graphics, p: P[], w: number | ((t: number) => number), color = INK, alpha = 1, seed = 0) {
  const n = p.length; if (n < 2) return g; const L: number[] = [], R: number[] = [], f = typeof w === 'number' ? () => w : w;
  for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, k = f(i / (n - 1)) / 2 * (1 + .1 * noise1(i * .8 + seed, 3)); L.push(p[i][0] - dy / d * k, p[i][1] + dx / d * k); R.unshift(p[i][0] + dy / d * k, p[i][1] - dx / d * k); }
  return g.poly([...L, ...R]).fill({ color, alpha });
}
/** filo spesso con il bordo chiaro, l'ombra e la luce: cavi, fil di ferro, molle */
export function wire(g: Graphics, p: P[], w: number, color: number, lit: number, o: { rim?: number; cap?: boolean; seed?: number } = {}) {
  const r = o.rim ?? 5, cap = (k: number, c: number) => { if (o.cap !== false) g.circle(...p[0], k / 2).circle(...p[p.length - 1], k / 2).fill(c); }; if (r) { ink(g, p, w + r * 2, CREAM, 1, o.seed); cap(w + r * 2, CREAM); } ink(g, p.map(([x, y]) => [x + .8, y + 1.2]), w + 3.4, INK, 1, o.seed); cap(w + 3.4, INK); ink(g, p, w * .62, color, 1, o.seed); ink(g, p.map(([x, y]) => [x - w * .1, y - w * .14]), t => w * .2 * (.6 + .4 * Math.sin(t * 40)), lit, .9, o.seed);
}
/** cavo sottile: un tratto continuo, che può ripiegarsi su sé stesso senza impastarsi */
export function cable(g: Graphics, p: P[], w: number, color: number, lit: number, rim = 1.6) { const go = (dx: number, dy: number) => { g.moveTo(p[0][0] + dx, p[0][1] + dy); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0] + dx, p[i][1] + dy); }, o = { cap: 'round', join: 'round' } as const; if (rim) { go(-rim * .7, -rim); g.stroke({ ...o, width: w + 3, color: CREAM, alpha: .9 }); } go(0, 0); g.stroke({ ...o, width: w + 2.6, color: INK }); go(0, 0); g.stroke({ ...o, width: w * .66, color }); go(-w * .1, -w * .16); g.stroke({ ...o, width: w * .2, color: lit, alpha: .8 }); }
/** contorno che abbraccia tutti i punti */
export function hull(p: P[]): P[] { const q = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l: P[]) => { const h: P[] = []; for (const v of l) { while (h.length > 1 && x(h[h.length - 2], h[h.length - 1], v) <= 0) h.pop(); h.push(v); } h.pop(); return h; }; return [...half(q), ...half(q.reverse())]; }

/** un disegno steso su una griglia di punti, ognuno messo dove serve */
export class Skin {
  readonly mesh: Mesh<MeshGeometry>; private pos: Float32Array; private o: P = [0, 0];
  constructor(name: string | Texture, readonly nx = 1, readonly ny = 1) {
    const N = (nx + 1) * (ny + 1), uv = new Float32Array(N * 2), ix = new Uint32Array(nx * ny * 6); this.pos = new Float32Array(N * 2);
    for (let j = 0, k = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, k += 2) { uv[k] = i / nx; uv[k + 1] = j / ny; } for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k += 6) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.set([a, a + 1, b, a + 1, b + 1, b], k); }
    this.mesh = new Mesh({ geometry: new MeshGeometry({ positions: this.pos, uvs: uv, indices: ix }), texture: typeof name === 'string' ? foes().tex(name) : name });
  }
  swap(name: string) { this.mesh.texture = foes().tex(name); }
  set(f: (u: number, v: number, o: P) => void) { const { nx, ny, pos, o } = this; for (let j = 0, k = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, k += 2) { f(i / nx, j / ny, o); pos[k] = o[0]; pos[k + 1] = o[1]; } this.mesh.geometry.attributes.aPosition.buffer.update(); }
}

/** gira un punto attorno a un cardine orizzontale in (cy, cz): positivo = il davanti si alza */
export const hinge = (p: V3, cy: number, cz: number, r: number) => { const c = Math.cos(r), s = Math.sin(r), y = p.y - cy, z = p.z - cz; p.y = cy + y * c + z * s; p.z = cz + z * c - y * s; };
/** FOGLIO nello spazio: un disegno su una superficie qualsiasi; `f(u, v, p)` dice dove sta ogni punto */
export class Plane {
  readonly k: Skin; private v: V3 = { x: 0, y: 0, z: 0 }; constructor(name: string, nx = 1, ny = 1) { this.k = new Skin(name, nx, ny); } get mesh() { return this.k.mesh; }
  set(a: number, f: (u: number, v: number, p: V3) => void, X = 0, Y = 0) { const v = this.v; this.k.set((u, t, o) => { f(u, t, v); const [x, y] = see(v.x, v.y, v.z, a); o[0] = X + x; o[1] = Y + y; }); return this; }
}
/** CAVO: punti legati fra loro che cadono, si appoggiano e si tendono. Coordinate del mondo */
export class Rope {
  readonly p: P[] = []; private o: P[] = []; constructor(readonly n: number, readonly L: number, a: P, b: P) { for (let i = 0; i < n; i++) { const t = i / (n - 1), q: P = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + Math.sin(i * 1.9) * 3]; this.p.push(q); this.o.push([q[0], q[1]]); } }
  /** i capi legati (null = libero) e il pavimento */
  step(dt: number, a: P | null, b: P | null, floor: number, g = 1700) {
    const { p, o, n } = this, l = this.L / (n - 1), f = Math.exp(-2.2 * dt); if (dt <= 0) return; for (let i = 0; i < n; i++) { const x = p[i][0], y = p[i][1], low = y >= floor - 1 ? .8 : 1; p[i][0] += (x - o[i][0]) * f * low; p[i][1] += (y - o[i][1]) * f + g * dt * dt; o[i] = [x, y]; }
    for (let k = 0; k < 7; k++) { if (a) p[0] = [a[0], a[1]]; if (b) p[n - 1] = [b[0], b[1]]; for (let i = 1; i < n; i++) { const A = p[i - 1], B = p[i], dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || .01; if (d <= l) continue; const e = (d - l) / d / 2; A[0] += dx * e; A[1] += dy * e; B[0] -= dx * e; B[1] -= dy * e; } for (const q of p) if (q[1] > floor) q[1] = floor; } if (a) p[0] = [a[0], a[1]]; if (b) p[n - 1] = [b[0], b[1]];
  }
}

type Side = 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom';
/** SCATOLA: sei facce disegnate, montate nello spazio. `move` dice dove finisce ogni punto prima di girarla: così si piega, si apre, si schiaccia */
export class Box {
  readonly c = new Container(); private rim = new Graphics(); private f: { s: Side; k: Skin }[] = []; private v: V3 = { x: 0, y: 0, z: 0 };
  /** facce che mancano = colore pieno (`fill`) */
  constructor(readonly w: number, readonly h: number, readonly d: number, faces: Partial<Record<Side, string>>, private o: { n?: number; rim?: number } = {}) { const n = o.n ?? 1; this.c.addChild(this.rim); for (const s of Object.keys(faces) as Side[]) { const k = new Skin(faces[s]!, s === 'front' || s === 'back' ? 2 : 1, s === 'top' || s === 'bottom' ? 1 : n); this.f.push({ s, k }); this.c.addChild(k.mesh); } }
  swap(s: Side, name: string) { this.f.find(o => o.s === s)?.k.swap(name); }
  /** un punto della faccia `s` (u a destra, v in basso, 0..1) nello spazio */
  at(s: Side, u: number, v: number, o: V3 = { x: 0, y: 0, z: 0 }) { const { w, h, d } = this; switch (s) { case 'front': o.x = (u - .5) * w; o.y = h * (1 - v); o.z = d / 2; break; case 'back': o.x = (.5 - u) * w; o.y = h * (1 - v); o.z = -d / 2; break; case 'right': o.x = w / 2; o.y = h * (1 - v); o.z = d / 2 - u * d; break; case 'left': o.x = -w / 2; o.y = h * (1 - v); o.z = -d / 2 + u * d; break; case 'top': o.x = (u - .5) * w; o.y = h; o.z = -d / 2 + v * d; break; case 'bottom': o.x = (u - .5) * w; o.y = 0; o.z = d / 2 - v * d; } return o; }
  /** un disegno incollato sulla faccia davanti: x e y dal suo centro, y verso il basso, `out` = quanto sporge */
  patch(k: Skin, x0: number, y0: number, x1: number, y1: number, a: number, X = 0, Y = 0, out = 1, move?: (p: V3) => void) { const v = this.v; k.mesh.visible = Math.cos(a) > .04; if (k.mesh.visible) k.set((u, t, o) => { v.x = lerp(x0, x1, u); v.y = this.h / 2 - lerp(y0, y1, t); v.z = this.d / 2 + out; move?.(v); const [x, y] = see(v.x, v.y, v.z, a); o[0] = X + x; o[1] = Y + y; }); }
  set(a: number, move?: (p: V3) => void, X = 0, Y = 0) {
    const all: P[] = [], v = this.v; for (const { s, k } of this.f) { const q: P[] = []; k.set((u, t, o) => { this.at(s, u, t, v); move?.(v); const [x, y] = see(v.x, v.y, v.z, a); o[0] = X + x; o[1] = Y + y; if ((u === 0 || u === 1) && (t === 0 || t === 1)) q.push([o[0], o[1]]); all.push([o[0], o[1]]); }); const [A, B, C, D] = [q[0], q[1], q[3], q[2]], ar = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) + (C[0] - A[0]) * (D[1] - A[1]) - (C[1] - A[1]) * (D[0] - A[0]); k.mesh.visible = ar > 1; }
    const r = this.o.rim ?? 5; this.rim.clear(); if (r) this.rim.poly(hull(all).flatMap(([x, y]) => [x - r * .6, y - r * .9])).fill(CREAM);
  }
}

/**
 * TORNITO: un volume tondo (il dorso di un mouse, un manico, una testa) con il suo disegno avvolto attorno. Il disegno è
 * srotolato: il centro è il davanti, i bordi sono la schiena. Girandolo il disegno scorre sul volume, come su un mappamondo.
 */
export class Lathe {
  readonly c = new Container(); readonly skin: Skin; private rim = new Graphics(); private line = new Graphics();
  /** `rad(v)` = quanto è largo a ogni altezza (0 in cima, 1 in fondo); rx e rz = mezza larghezza e mezza profondità */
  constructor(name: string, readonly h: number, readonly rx: number, readonly rz: number, private rad: (v: number) => number, private o: { n?: number; lw?: number; rim?: number; open?: boolean } = {}) { this.skin = new Skin(name, 14, o.n ?? 12); this.c.addChild(this.rim, this.skin.mesh, this.line); }
  /** un punto della superficie: `al` = angolo dal davanti in radianti, v = 0 in cima */
  at(al: number, v: number, out = 0): V3 { const r = this.rad(v); return { x: Math.sin(al) * (this.rx * r + out), y: this.h * (1 - v), z: Math.cos(al) * (this.rz * r + out) }; }
  set(a: number, move?: (p: V3) => void, X = 0, Y = 0) {
    const { rx, rz } = this, d = Math.atan2(rz * Math.sin(a), rx * Math.cos(a)), E: P[][] = [[], [], [], []], p: V3 = { x: 0, y: 0, z: 0 }; this.skin.set((u, v, o) => { const al = (u - .5) * Math.PI - d, r = this.rad(v); p.x = Math.sin(al) * rx * r; p.y = this.h * (1 - v); p.z = Math.cos(al) * rz * r; move?.(p); const [x, y] = see(p.x, p.y, p.z, a); o[0] = X + x; o[1] = Y + y; const q: P = [o[0], o[1]]; if (u === 0) E[0].push(q); if (v === 1) E[1].push(q); if (u === 1) E[2].unshift(q); if (v === 0) E[3].unshift(q); });
    const uv = this.skin.mesh.geometry.attributes.aUV.buffer.data as Float32Array, { nx, ny } = this.skin; for (let j = 0, k = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, k += 2) uv[k] = ((i / nx - .5) * Math.PI - d) / (2 * Math.PI) + .5; this.skin.mesh.geometry.attributes.aUV.buffer.update();
    const H = E.flat(), w = this.o.lw ?? 5.5; this.rim.clear(); this.line.clear(); if (this.o.rim !== 0) this.rim.poly(H.flatMap(([x, y]) => [x - 3.4, y - 4.6])).fill(CREAM); if (w) ink(this.line, [...H, H[0], H[1]], t => w * (.7 + .5 * Math.sin(t * 9 + 1) ** 2), INK);
  }
}

/** COLLO, tentacolo, proboscide: una striscia lunga che segue una curva e si allunga se serve */
export class Neck {
  readonly s: Strip; /** direzione in fondo */ a = 0;
  constructor(name: string, readonly L: number, n = 16) { this.s = new Strip(name, n); }
  /** quattro punti: partenza, due che tirano la curva, arrivo */
  set(p0: P, p1: P, p2: P, p3: P) {
    const N = 22, q: P[] = [], len = [0], at = (t: number): P => { const i = 1 - t, a = i * i * i, b = 3 * i * i * t, c = 3 * i * t * t, d = t * t * t; return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]; };
    for (let i = 0; i <= N; i++) { q.push(at(i / N)); if (i) len.push(len[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); } const T = len[N]; this.a = Math.atan2(p3[1] - q[N - 1][1], p3[0] - q[N - 1][0]);
    this.s.bend((u, o) => { const w = clamp(u / this.L) * T, e = u < 0 ? u : u > this.L ? u - this.L : 0; let i = 1; while (i < N && len[i] < w) i++; const k = (w - len[i - 1]) / Math.max(.01, len[i] - len[i - 1]), a = q[i - 1], b = q[i], A = q[Math.max(0, i - 2)], B = q[Math.min(N, i + 1)]; o.a = Math.atan2(B[1] - A[1], B[0] - A[0]); o.x = lerp(a[0], b[0], k) + Math.cos(o.a) * e; o.y = lerp(a[1], b[1], k) + Math.sin(o.a) * e; }); return this;
  }
}

/** SAGOMA con uno spessore: la stessa figura ripetuta verso il fondo, scura, e davanti il disegno. Girandola si vede il bordo */
export class Slab {
  readonly c = new Container(); private e: Sprite[] = []; readonly f: Sprite; private k: number;
  constructor(name: string, readonly d: number, side = 0x3a2f38, n = 5) { for (let i = 0; i < n; i++) { const s = part(name); s.tint = side; this.e.push(s); this.c.addChild(s); } this.f = part(name); this.c.addChild(this.f); this.k = this.f.scale.x; }
  swap(name: string) { const z = foes().size(name); for (const s of [...this.e, this.f]) { s.texture = foes().tex(name); s.anchor.set(z.ax, z.ay); s.scale.set(1 / z.s); } this.k = 1 / z.s; }
  /** a = quanto è girata; torna dove sta il centro della faccia davanti */
  set(a: number): P { const c = Math.cos(a), s = Math.sin(a), n = this.e.length, D = this.d, y = D * TILT * c / 2; this.e.forEach((q, i) => { const t = i / n - .5; q.scale.x = this.k * Math.max(.06, c); q.position.set(s * D * t, t * D * TILT * c); }); this.f.scale.x = this.k * Math.max(.06, c); this.f.position.set(s * D / 2, y); return [s * D / 2, y]; }
}

export interface Gaze { look?: P; /** palpebra di sopra e di sotto, 0..1 */ lid?: number; low?: number; /** sopracciglio: −1 triste, 1 cattivo */ slope?: number; pupil?: number; mode?: 'open' | 'wince' | 'swirl' | 'shut'; rate?: number }
/** OCCHIO: segue, si stringe, sbatte le palpebre, si chiude forte quando prende un colpo. `side`: −1 il sinistro, 1 il destro */
export class Eye {
  readonly c = new Container(); private in = new Container(); private ball = part('eye-ball'); private iris: Sprite; private pup = part('eye-pupil'); private sw = part('eye-swirl'); private hurt = part('eye-wince'); private lids: Mesh<MeshGeometry>; private pos: Float32Array; private g = new Graphics(); private lx = 0; private ly = 0; private L = .2; private lo = 0; private sl = 0; private pk = 1; private next = 1 + Math.random() * 3; private bl = 0; private n = 10; private t = Math.random() * 9;
  constructor(readonly r: number, iris = 'blue', lid = 0x8a7d84, private side = 1) {
    const n = this.n, k = r / 40, uv = new Float32Array((n + 1) * 8), ix: number[] = []; this.pos = new Float32Array((n + 1) * 8); this.iris = part('eye-iris-' + iris); for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) { const a = s * (n + 1) * 2 + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    this.lids = new Mesh({ geometry: new MeshGeometry({ positions: this.pos, uvs: uv, indices: new Uint32Array(ix) }), texture: foes().tex('eye-lid') }); this.lids.tint = lid; for (const s of [this.ball, this.iris, this.pup, this.sw, this.hurt]) s.scale.set(s.scale.x * k); if (side < 0) this.hurt.scale.x *= -1; this.k0 = this.pup.scale.x; this.i0 = this.iris.scale.x;
    this.in.addChild(this.ball, this.iris, this.pup, this.sw, this.lids, this.g); this.c.addChild(this.in, this.hurt); this.update(0);
  }
  private k0: number; private i0: number; /** l'altro occhio: le palpebre sbattono insieme */ mate: Eye | null = null;
  update(dt: number, o: Gaze = {}) {
    const m = o.mode ?? 'open', r = this.r, n = this.n, rate = o.rate ?? 14; this.t += dt; this.next -= dt; if (this.next < 0) { this.next = 1.6 + Math.random() * 3.6; this.bl = .13; } this.bl -= dt; if (this.mate) this.bl = this.mate.bl; const shut = m === 'shut' || this.bl > 0;
    this.hurt.visible = m === 'wince'; this.in.visible = m !== 'wince'; this.sw.visible = m === 'swirl'; this.iris.visible = this.pup.visible = m !== 'swirl'; if (m === 'swirl') this.sw.rotation += dt * 7 * this.side; if (m === 'wince') return;
    const [x, y] = o.look ?? [0, 0]; this.lx = damp(this.lx, clamp(x, -1, 1), rate, dt); this.ly = damp(this.ly, clamp(y, -1, 1), rate, dt); this.L = damp(this.L, shut ? 1 : m === 'swirl' ? .12 : o.lid ?? .22, shut ? 40 : 20, dt); this.lo = damp(this.lo, shut ? 0 : o.low ?? 0, 18, dt); this.sl = damp(this.sl, shut ? 0 : o.slope ?? 0, 16, dt); this.pk = damp(this.pk, o.pupil ?? 1, 14, dt);
    const px = this.lx * r * .34, py = this.ly * r * .32; this.iris.position.set(px, py); this.iris.scale.set(this.i0 * (1 - .16 * Math.abs(this.lx)), this.i0); this.pup.position.set(px * 1.08, py * 1.08); this.pup.scale.set(this.k0 * this.pk * (1 - .12 * Math.abs(this.lx)), this.k0 * this.pk);
    const p = this.pos, uv = this.lids.geometry.attributes.aUV.buffer.data as Float32Array, U: P[] = [], D: P[] = []; for (let i = 0; i <= n; i++) { const u = -Math.cos(i / n * Math.PI), e = Math.sqrt(Math.max(0, 1 - u * u)) * 1.06, b = .16 * (1 - u * u), t = clamp(lerp(-1.1, 1.06, this.L) - this.sl * u * .55 * this.side + b, -e, e), w = clamp(lerp(1.12, -1.06, this.lo) - b + .1 * this.sl * u * this.side, t, e), q = [u, -e, u, t, u, w, u, e]; for (let j = 0; j < 4; j++) { const s = j < 2 ? 0 : (n + 1) * 4, a = s + i * 4 + (j % 2) * 2, X = q[j * 2] * r * 1.04, Y = q[j * 2 + 1] * r; p[a] = X; p[a + 1] = Y; uv[a] = X / r / 2.2 + .5; uv[a + 1] = Y / r / 2.2 + .5; } U.push([u * r * 1.04, t * r]); D.push([u * r * 1.04, w * r]); }
    this.lids.geometry.attributes.aPosition.buffer.update(); this.lids.geometry.attributes.aUV.buffer.update(); const g = this.g; g.clear(); if (this.L > .04) ink(g, U, t => r * .17 * (.45 + .55 * Math.sin(t * Math.PI)), INK); if (this.lo > .04) ink(g, D, r * .1, INK);
  }
}

/** due occhi che sbattono insieme: il sinistro e il destro di chi guarda */
export const pair = (l: number, r: number, iris: string, lid: number) => { const a = new Eye(l, iris, lid, -1), b = new Eye(r, iris, lid, 1); b.mate = a; return [a, b]; };

export interface Grin { /** −1 broncio, 1 sorriso */ smile?: number; w?: number; skew?: number; /** quanto sale il labbro di sopra */ up?: number }
/** BOCCA: due labbra d'inchiostro, denti che spuntano quando si apre, buio dentro. `open` è in unità del disegno */
export class Mouth {
  readonly c = new Container(); private maw = new Skin('maw', 10, 1); private g = new Graphics(); private U: Sprite[] = []; private D: Sprite[] = []; private tongue: Sprite | null = null; private o0 = 0; private s0 = 0; private w0 = 1; private k0 = 0;
  constructor(readonly w: number, private o: { up?: number; low?: number; fang?: number; lip?: number; tongue?: boolean; tooth?: string; blend?: number } = {}) {
    this.c.addChild(this.maw.mesh); if (o.tongue) this.c.addChild(this.tongue = part('tongue')); const f = o.fang ?? 22; for (const [n, L, d] of [[o.up ?? 5, this.U, 1], [o.low ?? 4, this.D, -1]] as const) for (let i = 0; i < n; i++) { const s = part((o.tooth ?? 'fang') + i % 3); s.scale.set(s.scale.x * f / 36 * (1 - .28 * Math.abs((i + .5) / n * 2 - 1)), s.scale.y * f / 36 * d); L.push(s); this.c.addChild(s); } this.c.addChild(this.g); this.base = [...this.U, ...this.D].map(s => [s.scale.x, s.scale.y]);
  }
  private base: P[];
  set(dt: number, open: number, m: Grin = {}) {
    const k = this.o.blend ?? 26; this.o0 = damp(this.o0, open, k, dt); this.s0 = damp(this.s0, m.smile ?? 0, 16, dt); this.w0 = damp(this.w0, m.w ?? 1, 18, dt); this.k0 = damp(this.k0, m.skew ?? 0, 14, dt); const O = this.o0, W = this.w / 2 * this.w0, S = this.s0 * this.w * .2, up = m.up ?? .22, f = this.o.fang ?? 22;
    const mid = (t: number) => S * .55 - S * 1.6 * t * t + this.k0 * t, hi = (t: number) => mid(t) - O * up * (1 - t * t), lo = (t: number) => mid(t) + O * (1 - up) * (1 - Math.pow(Math.abs(t), 2.6)); this.maw.mesh.visible = O > 2; this.maw.set((u, v, o) => { const t = u * 2 - 1; o[0] = t * W; o[1] = v ? lo(t) : hi(t); });
    let j = 0; for (const [L, y, d] of [[this.U, hi, 1], [this.D, lo, -1]] as const) L.forEach((s, i) => { const n = L.length, t = ((i + .5) / n * 2 - 1) * .86, gap = lo(t) - hi(t), h = Math.min(1, gap * (d > 0 ? .8 : .62) / f), b = this.base[j++]; s.visible = h > .12; s.position.set(t * W, y(t)); s.scale.set(b[0] * this.w0, b[1] * h); s.rotation = Math.atan2(y(t + .05) - y(t - .05), .1 * W); });
    if (this.tongue) { const s = this.tongue; s.visible = O > 12; s.position.set(0, lo(0) - 2); s.scale.set(clamp(W / 60) / foes().size('tongue').s, clamp(O / 60, .3, 1.1) / foes().size('tongue').s); }
    const g = this.g, w = this.o.lip ?? 5; g.clear(); const line = (y: (t: number) => number, k: number) => ink(g, Array.from({ length: 15 }, (_, i) => [(i / 7 - 1) * W, y(i / 7 - 1)] as P), t => w * k * (.5 + .7 * Math.sin(t * Math.PI))); line(hi, 1); if (O > 2) line(lo, .8);
  }
}

/** lunghezza disegnata delle strisce comuni: chi ne vuole una più corta la accorcia senza assottigliarla */
const DRAWN: Record<string, number> = { 'k-limb1': 110, 'k-limb2': 170, 'k-limb3': 250 };
/** ARTO: una striscia di gomma con qualcosa in fondo (artiglio, pugno, scarpa) */
export class Limb {
  readonly c = new Container(); readonly s: Strip; readonly e: Sprite | null; /** dove punta il polso */ a = 0; private k: number; private z: number;
  constructor(name: string, end: string | null, readonly L: number, k = 1) { this.k = k; this.z = L / (DRAWN[name] ?? L); this.s = new Strip(name, 9); this.e = end ? part(end, 0, 0, k) : null; this.c.addChild(this.s.mesh); if (this.e) this.c.addChild(this.e); }
  hand(n: string, k = this.k) { if (!this.e) return; const z = foes().size(n); this.e.texture = foes().tex(n); this.e.anchor.set(z.ax, z.ay); this.k = k; this.e.scale.set(k / z.s * Math.sign(this.e.scale.x || 1), k / z.s); }
  /** da (x0, y0) a (x1, y1); (ex, ey) = da che parte va il gomito; r = giro della mano, se non segue il braccio */
  set(x0: number, y0: number, x1: number, y1: number, ex = 0, ey = 1, r: number | null = null) { const d = Math.hypot(x1 - x0, y1 - y0), m = this.L * 1.12; if (d > m) { x1 = x0 + (x1 - x0) / d * m; y1 = y0 + (y1 - y0) / d * m; } this.a = hose(this.s, x0, y0, x1, y1, this.L, ex, ey, this.z); if (this.e) { this.e.position.set(x1, y1); this.e.rotation = r ?? this.a; } return this; }
}

/** GAMBE che camminano: il passo si misura su quanto si avanza, quindi il piede a terra non scivola */
export class Legs {
  readonly c = new Container(); readonly front = new Container(); private l: { m: Limb; x: number; z: number; p: number }[] = []; /** fase del passo */ ph = Math.random(); private amp = 0; private side = 9;
  /** hip = mezza distanza fra le anche; h = quanto è alto il bacino; `four` = quattro zampe, distanti `long` */
  constructor(private o: { hip: number; h: number; limb?: string; L: number; foot?: number; step?: number; lift?: number; four?: number; shoe?: string; /** le gambe dal lato di chi guarda stanno in `front`, davanti al corpo */ split?: boolean }) { const n = o.four ? [[-1, 1, 0], [1, -1, 0], [-1, -1, .5], [1, 1, .5]] : [[-1, 0, 0], [1, 0, .5]]; for (const [s, z, p] of n) { const m = new Limb(o.limb ?? 'k-limb1', o.shoe ?? 'k-shoe', o.L, o.foot ?? 1); this.l.push({ m, x: s * o.hip, z: z * (o.four ?? 0) / 2, p }); this.c.addChild(m.c); } }
  /** v = velocità in unità del disegno (con segno); a = quanto è girata; `up` = piedi staccati da terra; `fold` 0..1 li raccoglie */
  update(dt: number, v: number, a: number, m: { x?: number; y?: number; up?: number; fold?: number; tap?: number; wide?: number; lean?: number } = {}) {
    const o = this.o, S = o.step ?? 46, sp = Math.abs(v), W = m.wide ?? 1; this.amp = damp(this.amp, clamp(sp / 120) * S, 12, dt); const A = Math.max(6, this.amp); this.ph += v / (2 * A / .6) * Math.sign(Math.sin(a) || 1) * dt * clamp(sp / 20); const sd = Math.sin(a), f = Math.abs(sd) < .3 ? 0 : Math.sign(sd), dir = Math.sign(sd) || 1, X = m.x ?? 0, up = m.up ?? 0, fold = m.fold ?? 0;
    for (const l of this.l) { let p = this.ph + l.p; p -= Math.floor(p); const q = (p - .6) / .4, fx = p < .6 ? lerp(1, -1, p / .6) : lerp(-1, 1, q * q * (3 - 2 * q)), fy = p < .6 ? 0 : Math.sin(Math.PI * q), k = this.amp / S, tap = m.tap ? Math.max(0, Math.sin(m.tap + l.p * 6.283)) * 10 : 0, [hx, hy] = see(l.x, o.h + (m.y ?? 0), l.z, a), [gx, gy] = see(l.x * W, 0, l.z, a); const ax = X + gx + fx * this.amp * sd * 1.4 + (m.lean ?? 0), ay = gy - fy * (o.lift ?? 26) * k - 16 * (o.foot ?? 1) - tap - up - fold * (o.h * .55); l.m.set(X + hx, hy, ax + dir * fold * 10, ay, dir, -.1, fy * k * dir * .35 - (up ? dir * .3 : 0)); const e = l.m.e!, n = (o.shoe ?? 'k-shoe') + (f ? '' : 'F'), z = foes().size(n); e.texture = foes().tex(n); e.anchor.set(z.ax, z.ay); e.scale.set((o.foot ?? 1) / z.s * (f || 1), (o.foot ?? 1) / z.s); }
    if (this.side !== dir) { this.side = dir; for (const l of [...this.l].sort((p, q) => see(p.x, 0, p.z, a)[2] - see(q.x, 0, q.z, a)[2])) (this.o.split && l.x * dir < 0 ? this.front : this.c).addChild(l.m.c); }
  }
}

/** dove sta una mano rispetto alla spalla: f = avanti (dove guarda), o = in fuori, u = in alto; r = dove punta in gradi (0 avanti, 90 in alto) */
export interface Reach { f: number; o: number; u: number; r?: number }
/** DUE BRACCIA: quella vicina e quella lontana si scambiano di posto quando la creatura si gira passando di fronte */
export class Arms {
  readonly L: Limb; readonly R: Limb; private p: [Reach, Reach] = [{ f: 0, o: 30, u: -80 }, { f: 0, o: 30, u: -80 }]; /** dove sono finite le mani (vicina, lontana) */ near: P = [0, 0]; far: P = [0, 0];
  constructor(limb: string, end: string, len: number, k = 1) { this.L = new Limb(limb, end, len, k); this.R = new Limb(limb, end, len, k); }
  hands(near: string, far = near, a = 1) { (a >= 0 ? this.L : this.R).hand(near); (a >= 0 ? this.R : this.L).hand(far); }
  /** `turn` = angolo massimo della creatura, in radianti; (x, y) = mezza larghezza e altezza delle spalle */
  update(dt: number, a: number, turn: number, sh: { x: number; y: number; z?: number; X?: number; Y?: number }, near: Reach, far: Reach, rate = 16) {
    const sd = clamp(Math.sin(a) / Math.sin(turn), -1, 1), co = Math.sqrt(1 - sd * sd * .8), dir = sd < 0 ? -1 : 1; [this.L, this.R].forEach((m, i) => {
      const side = i ? 1 : -1, isNear = (dir > 0) === (i === 0), T = isNear ? near : far, p = this.p[i]; p.f = damp(p.f, T.f, rate, dt); p.o = damp(p.o, T.o, rate, dt); p.u = damp(p.u, T.u, rate, dt); const [sx, sy] = see(side * sh.x, sh.y, sh.z ?? 0, a), X = (sh.X ?? 0) + sx, Y = (sh.Y ?? 0) + sy, hx = X + p.f * sd + side * p.o * co, hy = Y - p.u, r = T.r === undefined ? null : dir > 0 ? -T.r * Math.PI / 180 : Math.PI + T.r * Math.PI / 180;
      m.set(X, Y, hx, hy, side * .8 * co - sd * .7, .55, r); if (m.e) m.e.scale.y = Math.abs(m.e.scale.y) * (Math.cos(m.e.rotation) < 0 ? -1 : 1); if (isNear) this.near = [hx, hy]; else this.far = [hx, hy];
    });
  }
}
const MX = new Matrix();
/** un pezzo di cartone spesso: girandosi si vede il taglio, e dietro c'è lo stesso disegno al contrario */
export class Vox extends Container {
  private e: Sprite[] = []; private k: number;
  constructor(name: string, readonly D: number, n = 5, private side_ = 0x6e6670) { super(); for (let i = 0; i <= n; i++) { const s = part(name); if (i < n) s.tint = this.side_; this.e.push(s); this.addChild(s); } this.k = this.e[0].scale.x; }
  swap(name: string) { const z = foes().size(name); for (const s of this.e) { s.texture = foes().tex(name); s.anchor.set(z.ax, z.ay); } this.k = 1 / z.s; }
  /** th: 0 = guarda a destra, π = a sinistra; r = quanto è ruotato nel suo piano. L'ultimo strato è sempre quello più vicino a chi guarda */
  turn(th: number, r: number) { const c0 = Math.cos(th), s = Math.sin(th), sg = c0 < 0 ? -1 : 1, c = sg * Math.max(.07, Math.abs(c0)), cr = Math.cos(r), sr = Math.sin(r), k = this.k, n = this.e.length - 1; this.e.forEach((q, i) => { const z = this.D * (i / n - .5) * sg; MX.set(c * cr * k, (sr - s * TILT * cr) * k, -c * sr * k, (cr + s * TILT * sr) * k, z * s, z * c0 * TILT); q.setFromMatrix(MX); }); }
}
