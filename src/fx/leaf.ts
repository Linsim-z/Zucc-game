import { Container, Mesh, MeshGeometry, Sprite, Texture } from 'pixi.js';
import { clamp } from '../engine/math';
import { gradTex } from '../ui/ui';

/**
 * UN FOGLIO CHE SI GIRA. Il foglio è una fila di strisce incernierate alla costa, che sta in x = 0: ognuna è inclinata
 * un po' più della precedente, così la carta si incurva, il bordo parte per primo e per primo si posa.
 * `q` va da 0 (disteso a destra) a 1 (disteso a sinistra). Davanti c'è la pagina di destra, dietro quella che sarà a sinistra.
 */
const COLS = 26, ROWS = 6, N = (COLS + 1) * (ROWS + 1), FAR = 3000;
let dusk: Texture | null = null, soft: Texture | null = null;
const sheet = (pos: Float32Array, uv: Float32Array, t: Texture) => { const g = new MeshGeometry({ positions: pos, uvs: uv, indices: new Uint32Array(COLS * ROWS * 6) }); g.batchMode = 'no-batch'; return new Mesh({ geometry: g, texture: t }); };

export class Leaf {
  readonly c = new Container(); q = 0; private pos = new Float32Array(N * 2); private uvS = new Float32Array(N * 2); private front: Mesh; private back: Mesh; private shade: Mesh; private sR: Sprite; private sL: Sprite;
  /** `bend`: 1 carta, 0 cartone (la copertina) */
  constructor(front: Texture, back: Texture, private w: number, private h: number, private bend = 1) {
    dusk ??= gradTex([[0, 'rgba(28,14,16,0)'], [.35, 'rgba(28,14,16,.1)'], [1, 'rgba(18,9,12,.72)']], true); soft ??= gradTex([[0, 'rgba(14,7,9,.75)'], [.4, 'rgba(14,7,9,.3)'], [1, 'rgba(14,7,9,0)']], true);
    const uF = new Float32Array(N * 2), uB = new Float32Array(N * 2); for (let j = 0, k = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++, k += 2) { uF[k] = i / COLS; uB[k] = 1 - i / COLS; uF[k + 1] = uB[k + 1] = j / ROWS; this.uvS[k + 1] = .5; }
    this.front = sheet(this.pos, uF, front); this.back = sheet(this.pos, uB, back); this.shade = sheet(this.pos, this.uvS, dusk); this.sR = new Sprite(soft); this.sL = new Sprite(soft); this.c.addChild(this.sR, this.sL, this.front, this.back, this.shade); this.set(0);
  }
  set(q: number) {
    this.q = q; const { w, h, pos, uvS } = this, up = Math.sin(Math.PI * q), ds = w / COLS, lit: boolean[] = []; let edge = 0, top = 0;
    for (let j = 0; j <= ROWS; j++) {
      const v = j / ROWS, a0 = Math.PI * clamp(q + .045 * this.bend * (v * 2 - 1) * up), b = this.bend * 1.45 * up; let x = 0, z = 0, k = j * (COLS + 1) * 2;
      for (let i = 0; i <= COLS; i++, k += 2) {
        const a = clamp(a0 + b * (i / COLS - .34), 0, Math.PI), c = Math.cos(a); if (i) { x += c * ds; z += Math.sin(a) * ds; } const p = 1 + z / FAR; pos[k] = x * p; pos[k + 1] = (v - .5) * h * p - z * .05;
        uvS[k] = clamp((1 - Math.abs(c)) * .85 + (c < 0 ? .1 * up : 0), .004, .996); if (j === ROWS >> 1) { if (i < COLS) lit[i] = c >= 0; edge = x; top = z; }
      }
    }
    const f = this.front.geometry as MeshGeometry, b = this.back.geometry as MeshGeometry, s = this.shade.geometry as MeshGeometry, F = f.indexBuffer.data as Uint32Array, B = b.indexBuffer.data as Uint32Array, S = s.indexBuffer.data as Uint32Array; let n = 0;
    // dalla costa al bordo: quello che si ripiega sopra viene disegnato dopo
    for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) { const a = j * (COLS + 1) + i, d = a + COLS + 1, t = [a, a + 1, d, a + 1, d + 1, d]; for (let m = 0; m < 6; m++, n++) { F[n] = lit[i] ? t[m] : 0; B[n] = lit[i] ? 0 : t[m]; S[n] = t[m]; } }
    for (const g of [f, b, s]) { g.indexBuffer.update(); g.attributes.aPosition.buffer.update(); } s.attributes.aUV.buffer.update();
    // la luce viene da sinistra: l'ombra si allunga a destra del foglio
    const r = edge > 0 ? edge : 0, l = edge < 0 ? edge : 0; this.sR.position.set(r - 6, -h / 2 + 5); this.sR.setSize(70 + top * .42, h - 10); this.sR.alpha = .8 * Math.pow(up, .5) * clamp(1.3 - q); this.sL.position.set(l + 6, -h / 2 + 5); this.sL.setSize(40 + top * .1, h - 10); this.sL.scale.x = -Math.abs(this.sL.scale.x); this.sL.alpha = .7 * Math.pow(up, .5) * clamp(q * 2);
  }
  destroy() { this.c.destroy({ children: true }); }
}
