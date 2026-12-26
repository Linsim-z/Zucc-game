import { Mesh, MeshGeometry } from 'pixi.js';
import { Props, PropsData } from '../fx/diorama';
import GEN from './art.generated.json';

/**
 * I pezzi disegnati di chi abita i piani (tools/art/build_foes.mjs). Ogni creatura ha i suoi fogli e si caricano solo
 * quelli che servono: chi li tiene aperti dice come si chiama (`who`), e quando non li tiene più nessuno si liberano.
 */
const P = new Props(GEN as unknown as PropsData, [], {}, 'foes'), held = new Map<string, Set<string>>(), group = (f: string) => f.replace(/-\d+\.\w+$/, '');
export async function holdFoes(who: string, groups: string[]) {
  const mine = held.get(who) ?? new Set<string>(); held.set(who, mine); for (const g of groups) mine.add(g); await P.more(f => groups.includes(group(f))); sweep();
}
/** senza `groups` lascia tutto quello che teneva */
export function dropFoes(who: string, groups?: string[]) { const mine = held.get(who); if (!mine) return; if (groups) for (const g of groups) mine.delete(g); if (!groups || !mine.size) held.delete(who); sweep(); }
const sweep = () => { const on = new Set([...held.values()].flatMap(s => [...s])); P.less(f => !on.has(group(f))); };
/** chi sta al primo piano */
export const loadFoes = () => holdFoes('piano', ['folk', 'hands', 'chair', 'desk', 'board', 'table']);
export const freeFoes = () => dropFoes('piano');
export const foes = () => P;
/** un pezzo pronto, appoggiato al suo perno */
export const part = (n: string, x = 0, y = 0, k = 1) => foes().sprite(n, x, y, k);

export interface Spot { x: number; y: number; a: number }
const O: Spot = { x: 0, y: 0, a: 0 };
/**
 * STRISCIA: un disegno che si piega lungo una curva. Maniche, gambe, schiene e cavi sono fatti così: niente giunture in vista.
 * `along(u, o)` dice dove sta il punto a distanza u dal perno e come è girato lì. `up`: il pezzo è disegnato in verticale (la schiena).
 */
export class Strip {
  readonly mesh: Mesh<MeshGeometry>; private pos: Float32Array; private u0: number; private len: number; private c0: number; private c1: number;
  constructor(name: string, private n = 9, private up = false) {
    const z = foes().size(name), L = up ? z.h : z.w, C = up ? z.w : z.h; this.len = L; this.u0 = -(up ? z.ay : z.ax) * L; this.c0 = -(up ? z.ax : z.ay) * C; this.c1 = this.c0 + C;
    const uv = new Float32Array((n + 1) * 4), ix = new Uint32Array(n * 6); this.pos = new Float32Array((n + 1) * 4); for (let i = 0; i <= n; i++) uv.set(up ? [0, i / n, 1, i / n] : [i / n, 0, i / n, 1], i * 4); for (let i = 0; i < n; i++) ix.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6);
    this.mesh = new Mesh({ geometry: new MeshGeometry({ positions: this.pos, uvs: uv, indices: ix }), texture: foes().tex(name) });
  }
  swap(name: string) { this.mesh.texture = foes().tex(name); const z = foes().size(name), L = this.up ? z.h : z.w, C = this.up ? z.w : z.h; this.len = L; this.u0 = -(this.up ? z.ay : z.ax) * L; this.c0 = -(this.up ? z.ax : z.ay) * C; this.c1 = this.c0 + C; }
  bend(along: (u: number, o: Spot) => void, floor = 1e9) {
    const p = this.pos, n = this.n; for (let i = 0; i <= n; i++) { along(this.u0 + this.len * i / n, O); const c = Math.cos(O.a), s = Math.sin(O.a), j = i * 4; if (this.up) { p[j] = O.x + c * this.c0; p[j + 1] = O.y + s * this.c0; p[j + 2] = O.x + c * this.c1; p[j + 3] = O.y + s * this.c1; } else { p[j] = O.x - s * this.c0; p[j + 1] = O.y + c * this.c0; p[j + 2] = O.x - s * this.c1; p[j + 3] = O.y + c * this.c1; } if (p[j + 1] > floor) p[j + 1] = floor; if (p[j + 3] > floor) p[j + 3] = floor; }
    this.mesh.geometry.attributes.aPosition.buffer.update();
  }
  /** stoffa tesa fra due orli: a ogni quota (0 = in basso, 1 = in alto) il centro, quanto è inclinata e quanto si stringe */
  drape(at: (t: number, o: Spot) => void, k: (t: number) => number) {
    const p = this.pos, n = this.n; for (let i = 0; i <= n; i++) { const t = i / n, j = i * 4; at(t, O); const c = Math.cos(O.a) * k(t), s = Math.sin(O.a) * k(t); p[j] = O.x + c * this.c0; p[j + 1] = O.y + s * this.c0; p[j + 2] = O.x + c * this.c1; p[j + 3] = O.y + s * this.c1; }
    this.mesh.geometry.attributes.aPosition.buffer.update();
  }
}
/** arto di gomma fra due punti: L = quanto è lungo, (ex, ey) = verso dove punta il gomito, z = quanto è accorciato rispetto al disegno. Restituisce la direzione del polso */
export function hose(s: Strip, x0: number, y0: number, x1: number, y1: number, L: number, ex: number, ey: number, z = 1) {
  let dx = x1 - x0, dy = y1 - y0; const d = Math.max(1, Math.hypot(dx, dy)), nx = -dy / d, ny = dx / d, h = d < L ? Math.sqrt(L * L - d * d) * .5 : 0, k = Math.max(-1, Math.min(1, (nx * ex + ny * ey) * 2.4)), bx = x0 + dx / 2 + nx * h * 1.5 * k, by = y0 + dy / 2 + ny * h * 1.5 * k; dx = x1 - bx; dy = y1 - by;
  s.bend((u, o) => { if (u > 0) u = u < L / z ? u * z : L + u - L / z; const t = Math.max(0, Math.min(1, u / L)), i = 1 - t, tx = i * (bx - x0) + t * (x1 - bx), ty = i * (by - y0) + t * (y1 - by), l = Math.hypot(tx, ty) || 1, e = u < 0 ? u : u > L ? u - L : 0; o.x = i * i * x0 + 2 * i * t * bx + t * t * x1 + tx / l * e; o.y = i * i * y0 + 2 * i * t * by + t * t * y1 + ty / l * e; o.a = Math.atan2(ty, tx); });
  return Math.atan2(dy, dx);
}
