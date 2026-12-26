import { Container, Mesh, MeshGeometry, Rectangle, Sprite, Texture, TilingSprite } from 'pixi.js';
import { VH } from '../engine/app';
import { dropTexture, loadTexture } from '../engine/assets';
import { clamp, lerp, noise1, rng, smooth } from '../engine/math';
import { halo } from './ambient';

/**
 * DIORAMA: il mondo è fatto di fogli ritagliati messi uno dietro l'altro, come un teatrino di carta.
 * `p` dice quanto un foglio è vicino: 1 è il piano su cui si cammina, sotto 1 sta dietro, sopra 1 davanti.
 * Se la telecamera si sposta di 100, un foglio a p = .5 si sposta di 50: la profondità nasce tutta da qui.
 * Chi poggia a terra poggia a `floorY(p)`, così pavimento e mobili vanno d'accordo a ogni distanza.
 */
export const HORIZON = 544, EYE = 336;
export const floorY = (p: number) => HORIZON + EYE * p;
/** la telecamera avanza: quanto diventa vicino un foglio a `p` se quello su cui si cammina cresce di `z` (chi le finisce alle spalle resta enorme e fuori campo) */
export const dolly = (p: number, z: number) => 1 / Math.max(.02, 1 / p - 1 + 1 / z);

// ------------------------------------------------------------------ i pezzi disegnati
export interface PropsData { atlas: string[]; f: Record<string, number[]>; t: Record<string, number[]> }
/** ogni nome è un ritaglio di un foglio, con il suo punto d'appoggio e la sua scala */
export class Props {
  private cut = new Map<string, Texture>();
  constructor(readonly d: PropsData, private sheets: (Texture | null)[], private strips: Record<string, Texture>, private dir = '') {}
  static async load(dir: string, d: PropsData) {
    const [a, t] = await Promise.all([Promise.all(d.atlas.map(f => loadTexture(`./assets/${dir}/${f}`, { mip: true }))), Promise.all(Object.keys(d.t).map(async n => [n, await loadTexture(`./assets/${dir}/${n}.webp`, { mip: true, repeat: true })] as const))]);
    return new Props(d, a, Object.fromEntries(t), dir);
  }
  /** scarica anche questi fogli, se non ci sono già: serve a chi non li vuole tutti insieme */
  async more(need: (file: string) => boolean) { await Promise.all(this.d.atlas.map(async (f, i) => { if (!this.sheets[i] && need(f)) this.sheets[i] = await loadTexture(`./assets/${this.dir}/${f}`, { mip: true }); })); }
  /** libera i fogli che non servono più a nessuno */
  less(drop: (file: string) => boolean) { this.d.atlas.forEach((f, i) => { if (!this.sheets[i] || !drop(f)) return; this.sheets[i] = null; for (const [n, t] of this.cut) if (this.d.f[n][0] === i) { this.cut.delete(n); t.destroy(); } dropTexture(`./assets/${this.dir}/${f}`); }); }
  /** libera la memoria della scheda video quando la scena si chiude: chi torna qui li ricarica mentre le porte sono chiuse */
  free() { for (const f of [...this.d.atlas, ...Object.keys(this.d.t).map(n => n + '.webp')]) dropTexture(`./assets/${this.dir}/${f}`); }
  tex(n: string) { let t = this.cut.get(n); if (!t) { const f = this.d.f[n]; if (!f) throw new Error(`Manca il pezzo «${n}»`); const S = this.sheets[f[0]]; if (!S) throw new Error(`Il foglio di «${n}» non è ancora caricato`); t = new Texture({ source: S.source, frame: new Rectangle(f[1], f[2], f[3], f[4]) }); this.cut.set(n, t); } return t; }
  has(n: string) { return n in this.d.f; }
  /** misure in unità di gioco: larghezza, altezza e punto d'appoggio */
  size(n: string) { const [, , , w, h, ax, ay, s] = this.d.f[n]; return { w: w / s, h: h / s, ax: ax / w, ay: ay / h, s }; }
  sprite(n: string, x = 0, y = 0, k = 1) { const z = this.size(n), s = new Sprite(this.tex(n)); s.anchor.set(z.ax, z.ay); s.scale.set(k / z.s); s.position.set(x, y); return s; }
  strip(n: string) { return { tex: this.strips[n], w: this.d.t[n][0] / this.d.t[n][2], h: this.d.t[n][1] / this.d.t[n][2], s: this.d.t[n][2] }; }
}

// ------------------------------------------------------------------ dove stanno
/** un pezzo sulla scena: x nel mondo; y sullo schermo (se manca, poggia a terra); `sway` quanto ondeggia; `v` quanto segue la telecamera in verticale (di solito come `p`) */
export interface Put { n: string; x: number; p?: number; z?: number; y?: number; k?: number; f?: boolean; r?: number; a?: number; tint?: number; sway?: number; id?: string; v?: number }
interface Leaf { s: Sprite; x: number; p: number; half: number }
interface Reed { s: Sprite; x: number; r: number; amp: number; dir: number; r0: number; a: number; v: number; seed: number }
export interface Walker { x: number; y: number; vx: number; vy: number }

const canvas = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); return Texture.from(c); };
let cloud: Texture | null = null;
/** vapore: chiazze morbide che si ripetono in orizzontale e svaniscono sopra e sotto */
const clouds = () => (cloud ??= canvas(512, 256, g => { const r = rng(77); for (let i = 0; i < 70; i++) { const x = r() * 512, y = 40 + r() * 176, R = 26 + r() * 74, a = .05 + r() * .13; for (const o of [-512, 0, 512]) { const q = g.createRadialGradient(x + o, y, 0, x + o, y, R); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.setTransform(1, 0, 0, .5, 0, y * .5); g.fillStyle = q; g.fillRect(x + o - R, y - R, R * 2, R * 2); } } g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(.35, '#000'); v.addColorStop(.7, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, 512, 256); }));
/** velo d'aria: stops = [altezza 0..1, opacità] */
export const veilTex = (stops: [number, number][]) => canvas(4, 256, g => { const q = g.createLinearGradient(0, 0, 0, 256); for (const [o, a] of stops) q.addColorStop(o, `rgba(255,255,255,${a})`); g.fillStyle = q; g.fillRect(0, 0, 4, 256); });
let ray: Texture | null = null;
/** lama di luce che cade di sbieco da una finestra */
export function shaftOf(x: number, y: number, w: number, h: number, lean: number, tint: number, a: number) { ray ??= canvas(128, 256, g => { const im = g.createImageData(128, 256); for (let j = 0; j < 256; j++) for (let i = 0; i < 128; i++) { const u = Math.abs((i + .5) / 64 - 1), v = j / 255, e = smooth(clamp((1 - u) * 2.2)) * Math.pow(1 - v, 1.1) * smooth(clamp(v * 7)), k = (j * 128 + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = 255 * e; } g.putImageData(im, 0, 0); }); const s = new Sprite(ray); s.anchor.set(.5, 0); s.position.set(x, y); s.width = w; s.height = h; s.skew.x = -lean; s.tint = tint; s.alpha = a; s.blendMode = 'add'; return s; }

/** pavimento in prospettiva: righe sottili, ognuna con la sua parallasse */
class Floor {
  readonly mesh: Mesh; private pos: Float32Array; private uv: Float32Array; private p: number[] = []; private g: MeshGeometry; private W: number;
  constructor(tex: Texture, w: number, h: number, y0: number, private rows = 24, private cols = 30) {
    const n = (rows + 1) * (cols + 1), idx: number[] = []; this.W = w; this.pos = new Float32Array(n * 2); this.uv = new Float32Array(n * 2); for (let j = 0; j <= rows; j++) { this.p.push((y0 + h * j / rows - HORIZON) / EYE); for (let i = 0; i < cols && j < rows; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
    this.g = new MeshGeometry({ positions: this.pos, uvs: this.uv, indices: new Uint32Array(idx) }); this.g.batchMode = 'no-batch'; this.mesh = new Mesh({ geometry: this.g, texture: tex });
  }
  update(C: number, camY: number, W: number, z: number) { let k = 0; this.p.forEach((p0, j) => { const p = dolly(p0, z), y = HORIZON + (EYE + camY) * p, v = (j + (j ? 0 : .02) - (j === this.rows ? .02 : 0)) / this.rows; for (let i = 0; i <= this.cols; i++) { const x = lerp(-30, W + 30, i / this.cols); this.pos[k] = x; this.pos[k + 1] = y; this.uv[k] = (C + (x - W / 2) / p) / this.W; this.uv[k + 1] = v; k += 2; } }); this.g.attributes.aPosition.buffer.update(); this.g.attributes.aUV.buffer.update(); }
}

export class Diorama {
  readonly back = new Container(); readonly near = new Container(); readonly front = new Container();
  /** pezzi con un nome: chi li muove li cerca qui */
  readonly by: Record<string, Sprite> = {};
  private planes: { z: number; p: number; v: number; c: Container }[] = []; private leaves: Leaf[] = []; private reeds: Reed[] = []; private veils: { s: Sprite; y: number; p: number }[] = []; private mists: { s: TilingSprite; p: number; y: number; v: number; seed: number; a: number }[] = []; private strips: { s: TilingSprite; p: number; y: number; h: number; u: number }[] = []; private floor: Floor | null = null; private t = Math.random() * 50; private W = 1920; private C = 0; private z = 1; private Y = 0;
  constructor(readonly props: Props) {}

  /** il foglio a quella profondità (lo crea se manca). `z` ordina, `p` muove: di solito coincidono */
  plane(z: number, p = z, up = p) { let l = this.planes.find(v => v.z === z); if (!l) { l = { z, p, v: up, c: new Container() }; const box = z < 1 ? this.back : z <= 1.3 ? this.near : this.front, same = this.planes.filter(v => (v.z < 1 ? this.back : v.z <= 1.3 ? this.near : this.front) === box); box.addChildAt(l.c, same.filter(v => v.z < z).length); this.planes.push(l); } else if (l.p !== p) throw new Error(`Il foglio z=${z} esiste già con p=${l.p}, non ${p}: usa una z appena diversa`); return l.c; }
  put(list: Put[]) { for (const o of list) { const p = o.p ?? 1, k = o.k ?? (p >= .84 && p <= 1.3 ? p : 1), s = this.props.sprite(o.n, o.x * p, o.y ?? floorY(p), k), z = this.props.size(o.n); if (o.f) s.scale.x *= -1; if (o.r) s.rotation = o.r; if (o.a !== undefined) s.alpha = o.a; if (o.tint !== undefined) s.tint = o.tint; this.plane(o.z ?? p, p, o.v ?? p).addChild(s); this.watch(s, o.x, p, Math.max(z.w, z.h) * k); if (o.id) this.by[o.id] = s; if (o.sway) this.reeds.push({ s, x: o.x, r: 60 + z.w * k * .5, amp: o.sway, dir: z.ay < .5 ? -1 : 1, r0: o.r ?? 0, a: 0, v: 0, seed: Math.random() * 99 }); } return this; }
  /** fuori dall'inquadratura non si disegna */
  watch(s: Sprite, x: number, p: number, half: number) { this.leaves.push({ s, x, p, half }); }
  /** aria fra due fogli */
  veil(z: number, y: number, h: number, tint: number, stops: [number, number][]) { const s = new Sprite(veilTex(stops)); s.tint = tint; s.height = h; s.y = y; const c = this.plane(z, 0); c.addChild(s); this.veils.push({ s, y, p: Math.min(z, 1) }); return s; }
  /** banco di vapore che si sposta da solo */
  mist(z: number, y: number, h: number, tint: number, a: number, v: number) { const s = new TilingSprite({ texture: clouds(), width: 100, height: h }); s.tileScale.set(h / 256 * 1.9, h / 256); s.tint = tint; s.alpha = a; this.plane(z, 0).addChild(s); this.mists.push({ s, p: z, y, v, a, seed: Math.random() * 99 }); return s; }
  /** pavimento e quello che c'è sotto il ciglio (che può mancare, se il pavimento arriva in fondo allo schermo) */
  ground(floor: string, under: string | null, y0: number) { const f = this.props.strip(floor); this.floor = new Floor(f.tex, f.w, f.h, y0); this.plane(.801, 0).addChild(this.floor.mesh); if (!under) return this; const u = this.props.strip(under), y = y0 + f.h, s = new TilingSprite({ texture: u.tex, width: 100, height: u.h }), dark = new Sprite(Texture.WHITE); s.tileScale.set(1 / u.s); dark.tint = 0x0f0d12; dark.y = y + u.h - 2; dark.height = 400; const c = this.plane(.802, 0); c.addChild(dark, s); this.strips.push({ s, p: (y - HORIZON) / EYE, y, h: u.h, u: u.s }); this.veils.push({ s: dark, y: dark.y, p: (y - HORIZON) / EYE }); return this; }
  /** zone di buio e di luce fra la parete e gli arredi. Buio: [x, y, raggio, forza, schiacciamento]; luce: [x, y, raggio, colore, forza, schiacciamento] */
  mood(shades: number[][], glows: number[][], p = .9, z = .862) {
    const c = this.plane(z, p), put = (s: Sprite, x: number, r: number) => { c.addChild(s); this.watch(s, x, p, r * 1.1); };
    for (const [x, y, r, a, k] of shades) { const s = halo(x * p, y, r, 0x0b0a10, a, k); s.blendMode = 'normal'; put(s, x, r * Math.max(1, k)); } for (const [x, y, r, col, a, k] of glows) put(halo(x * p, y, r, col, a, k), x, r); return this;
  }
  destroy() { for (const c of [this.back, this.near, this.front]) c.destroy({ children: true }); }
  /** colpo d'aria: chi atterra o scatta fa tremare quello che ha intorno */
  gust(x: number, force: number, r = 260) { for (const o of this.reeds) { const d = Math.abs(o.x - x); if (d < r) o.v += Math.sign(o.x - x || 1) * force * (1 - d / r) * o.amp * o.dir; } }

  /** C = centro dell'inquadratura, camY = quanto si è alzata, z = quanto si è avvicinata (1 = distanza normale) */
  update(dt: number, C: number, camY: number, W: number, z = 1, who?: Walker) {
    this.t += dt; const t = this.t, far = (p: number) => dolly(p, z); this.W = W; this.C = C; this.z = z; this.Y = camY;
    for (const l of this.planes) if (l.p) { const p = far(l.p), k = p / l.p; l.c.scale.set(k); l.c.position.set(W / 2 - C * p, HORIZON * (1 - k) + camY * l.v * k); }
    for (const v of this.leaves) { const p = far(v.p), x = W / 2 + (v.x - C) * p, h = v.half * p / v.p; v.s.visible = x + h > -60 && x - h < W + 60; }
    for (const o of this.reeds) { if (!o.s.visible) continue; if (who && Math.abs(who.x - o.x) < o.r) o.v += clamp(who.vx, -1100, 1100) * o.dir * o.amp * dt * .011; o.v += (-46 * o.a - 2.6 * o.v) * dt; o.a += o.v * dt; o.s.rotation = o.r0 + clamp(o.a, -.5, .5) + o.amp * .16 * noise1(t * .55, o.seed); }
    for (const v of this.veils) { const p = far(v.p); v.s.x = -30; v.s.width = W + 60; v.s.y = HORIZON + (v.y - HORIZON) * p / v.p + camY * p; }
    for (const m of this.mists) { const p = far(m.p); m.s.width = W + 60; m.s.position.set(-30, HORIZON + (m.y - HORIZON) * p / m.p + camY * Math.min(1.2, p)); m.s.tilePosition.x = -C * p + t * m.v; m.s.alpha = m.a * (.82 + .18 * noise1(t * .13, m.seed)); }
    for (const v of this.strips) { const p = far(v.p), k = p / v.p; v.s.width = W + 60; v.s.position.set(-30, HORIZON + (v.y - HORIZON) * k + camY * p); v.s.height = v.h * k + 4; v.s.tileScale.set(k / v.u); v.s.tilePosition.x = W / 2 + 30 - C * p; }
    this.floor?.update(C, camY, W, z);
  }
  /** dove cade sullo schermo un punto del mondo a profondità p */
  screenX(x: number, p = 1) { return this.W / 2 + (x - this.C) * dolly(p, this.z); }
  /** … e dove va messo sul piano di gioco perché sembri lì */
  worldX(x: number, p: number) { return this.C + (x - this.C) * dolly(p, this.z) / this.z; }
  /** lo stesso per l'altezza: `y` è quella sul foglio a profondità p */
  worldY(y: number, p: number) { const k = dolly(p, this.z) / p, q = this.z; return (HORIZON * (q - k) + this.Y * (p * k - q) + k * y) / q; }
}

/** finestra: cielo lontanissimo e pioggia dietro al vetro */
export class Pane {
  readonly sky: TilingSprite; constructor(props: Props, readonly x: number, readonly p: number, y: number, w: number, h: number) { const s = props.strip('sky'); this.sky = new TilingSprite({ texture: s.tex, width: w, height: h }); this.sky.tileScale.set(1 / s.s); this.sky.position.set(x * p - w / 2, y); this.sky.tilePosition.y = -(s.h - h) * .82; }
  update(C: number, W: number) { this.sky.tilePosition.x = -(W / 2 + (this.x - C) * this.p) - C * .05; }
}
