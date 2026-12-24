import { Container, Mesh, MeshGeometry, Rectangle, Texture } from 'pixi.js';
import { game } from '../engine/app';
import { noise1 } from '../engine/math';

/**
 * UN DISEGNO VIVO. Nell'animazione a mano lo stesso disegno ricalcato tre volte non viene mai identico, e il tratto «bolle».
 * Qui l'immagine sta su una rete di pochi punti che si alterna fra tre versioni appena spostate, sei volte al secondo.
 * `f` è la voce dell'imballo: [foglio, x, y, larghezza, altezza, appoggio x, appoggio y, scala]. `part`: -1 solo la metà
 * a sinistra dell'appoggio, 1 solo quella a destra (per i disegni a cavallo di due pagine), 0 tutto.
 */
const NX = 9, NY = 11;
export class Boil {
  readonly c = new Container(); private g: MeshGeometry; private sets: Float32Array[]; private n = 0; private t = Math.random() * 9; private hit = 0; private side = 1;
  constructor(sheet: Texture, f: number[], part = 0, amp = 1.25) {
    const [, x, y, w, h, ax, ay, s] = f, x0 = part > 0 ? ax : 0, x1 = part < 0 ? ax : w, tex = new Texture({ source: sheet.source, frame: new Rectangle(x + x0, y, x1 - x0, h) }), uv = new Float32Array(NX * NY * 2), idx: number[] = [];
    for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k += 2) { uv[k] = i / (NX - 1); uv[k + 1] = j / (NY - 1); if (i < NX - 1 && j < NY - 1) { const a = j * NX + i, b = a + NX; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
    this.sets = [0, 1, 2].map(q => { const p = new Float32Array(NX * NY * 2); for (let k = 0; k < p.length; k += 2) { const X = (x0 + uv[k] * (x1 - x0) - ax) / s, Y = (uv[k + 1] * h - ay) / s; p[k] = X + amp * noise1(X * .011 + Y * .017, 3 + q * 5); p[k + 1] = Y + amp * noise1(Y * .012 - X * .016, 4 + q * 5); } return p; });
    this.g = new MeshGeometry({ positions: this.sets[0].slice(), uvs: uv, indices: new Uint32Array(idx) }); this.g.batchMode = 'no-batch'; this.c.addChild(new Mesh({ geometry: this.g, texture: tex })); this.c.once('destroyed', () => tex.destroy());
  }
  /** la creatura si accorge di essere stata toccata */
  poke() { this.hit = 1; this.side = -this.side; }
  update(dt: number) {
    this.t += dt; const n = game.calm ? 0 : Math.floor(this.t * 6) % 3; if (n !== this.n) { this.n = n; (this.g.attributes.aPosition.buffer.data as Float32Array).set(this.sets[n]); this.g.attributes.aPosition.buffer.update(); }
    const b = game.calm ? 0 : .005 * Math.sin(this.t * 1.7); this.hit = Math.max(0, this.hit - dt / .55); const q = 1 - this.hit, k = this.hit > 0 ? Math.sin(q * 15) * Math.pow(this.hit, 1.6) : 0; this.c.scale.set(1 - b * .5 + k * .05, 1 + b - k * .075); this.c.rotation = this.side * k * .035;
  }
}
