import { Container, Sprite, Texture, TilingSprite } from 'pixi.js';
import { clamp, lerp, noise1, rng } from '../engine/math';
import { game } from '../engine/app';
import { Fx, shapes } from './fx';

/** Tutto ciò che respira da solo nelle scene: fiammelle, pioggia, temporale, pulviscolo, bagliori. */
const canvas = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); return Texture.from(c); };

let flameTex: Texture[] | null = null;
/** sei pose della stessa fiamma, disegnate spigolose: si alternano a 11 disegni al secondo */
const flames = () => (flameTex ??= Array.from({ length: 6 }, (_, i) => canvas(48, 96, g => {
  const r = rng(i * 7 + 3), lean = (r() - .5) * 15, tip = 6 + r() * 14, w = 13 + r() * 4; const shp = (k: number, col: string) => { g.fillStyle = col; g.beginPath(); g.moveTo(24, 92); g.quadraticCurveTo(24 - w * k * 1.5, 74, 24 - w * k * .75, 52 + (1 - k) * 22); g.lineTo(24 + lean * .55 * k, 40 + (1 - k) * 32); g.lineTo(24 + lean, tip + (1 - k) * 52); g.quadraticCurveTo(24 + w * k * 1.05, 48 + (1 - k) * 20, 24 + w * k * 1.1, 68); g.quadraticCurveTo(24 + w * k * .9, 86, 24, 92); g.fill(); };
  shp(1, '#e08b3a'); shp(.72, '#f7c774'); shp(.4, '#fff3d6');
})));
export class Flames {
  readonly c = new Container(); private f: { s: Sprite; g: Sprite; seed: number; k: number }[] = []; private t = 0; private n = 0;
  constructor(pts: number[][], size = 1, halo = 1) {
    for (const [x, y, k0] of pts) { const k = (k0 ?? 1) * size, g = new Sprite(shapes().glow), s = new Sprite(flames()[0]); g.anchor.set(.5); g.position.set(x, y - 12 * k); g.tint = 0xf0a452; g.blendMode = 'add'; g.scale.set(1.5 * k * halo); s.anchor.set(.5, .93); s.position.set(x, y + 1); s.scale.set(.36 * k); this.c.addChild(g, s); this.f.push({ s, g, seed: Math.random() * 99, k }); }
  }
  update(dt: number) {
    this.t += dt; const n = Math.floor(this.t * 11), sw = n !== this.n; this.n = n;
    this.f.forEach((f, i) => { if (sw) { f.s.texture = flames()[(n * 5 + i * 3 + Math.floor(f.seed)) % 6]; f.s.scale.x = .36 * f.k * ((n + i) % 3 ? 1 : -1); } f.g.alpha = .3 + .09 * noise1(this.t * 5, f.seed) + .04 * noise1(this.t * 13, f.seed); });
  }
}

const rainTex = (seed: number, n: number, len: number, a: number) => canvas(512, 512, g => {
  const r = rng(seed); g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = r() * 512, y = r() * 512, l = len * (.6 + r() * .8), w = .8 + r() * 1.5; g.strokeStyle = `rgba(244,234,220,${a * (.4 + r() * .6)})`; g.lineWidth = w; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox - l * .16, y + oy + l); g.stroke(); } }
});
export class Rain {
  readonly c = new Container(); private a: TilingSprite; private b: TilingSprite; private t = 0;
  constructor(w: number, h: number, k = 1) { this.a = new TilingSprite({ texture: rainTex(4, 46, 62, .5), width: w, height: h }); this.b = new TilingSprite({ texture: rainTex(9, 22, 120, .62), width: w, height: h }); this.a.tileScale.set(.8 * k); this.b.tileScale.set(1.25 * k); this.a.alpha = .5; this.b.alpha = .55; this.c.addChild(this.a, this.b); }
  size(w: number, h: number) { this.a.width = this.b.width = w; this.a.height = this.b.height = h; }
  update(dt: number, camX = 0) { this.t += dt; this.a.tilePosition.set(-this.t * 150 - camX, this.t * 940); this.b.tilePosition.set(-this.t * 260 - camX * 1.2, this.t * 1620); }
}

/** lampi lontani: `v` va da 0 a 1, il tuono arriva dopo */
export class Storm {
  v = 0; private next = 7 + Math.random() * 6; private t = 9;
  update(dt: number) { this.next -= dt; this.t += dt; if (this.next <= 0) { this.next = 15 + Math.random() * 18; this.t = 0; setTimeout(() => game.audio.play('thunder', .3 + Math.random() * .25, Math.random() * 1.4 - .7), 900 + Math.random() * 1300); } const t = this.t; this.v = game.calm ? 0 : clamp(Math.max(t < .07 ? 1 : 0, t > .13 && t < .19 ? .8 : 0, t < 1 ? Math.exp(-t * 5.5) * .75 : 0)); }
}

/** pulviscolo sospeso nella luce */
export class Motes {
  readonly c = new Container(); private m: { s: Sprite; x: number; y: number; z: number; k: number }[] = []; private t = 0;
  constructor(private W: number, private H: number, n = 40, tint = 0xf0e2cc) { for (let i = 0; i < n; i++) { const s = new Sprite(shapes().dot), z = .4 + Math.random() * .9; s.anchor.set(.5); s.tint = tint; s.scale.set(.09 + .13 * z * Math.random()); this.c.addChild(s); this.m.push({ s, x: Math.random() * W, y: Math.random() * H, z, k: Math.random() * 99 }); } }
  size(W: number, H: number) { this.W = W; this.H = H; }
  update(dt: number, camX = 0) { this.t += dt; for (const p of this.m) { p.y -= dt * 9 * p.z; const x = p.x + noise1(this.t * .11, p.k) * 90 - camX * p.z, y = p.y + noise1(this.t * .13, p.k + 5) * 50, w = this.W + 40; p.s.position.set(((x % w) + w) % w - 20, ((y % this.H) + this.H) % this.H); p.s.alpha = .16 + .3 * (.5 + .5 * Math.sin(this.t * .7 + p.k)) * p.z; } }
}

export const halo = (x: number, y: number, r: number, tint: number, a: number, sy = 1) => { const s = new Sprite(shapes().glow); s.anchor.set(.5); s.position.set(x, y); s.scale.set(r / 64, r / 64 * sy); s.tint = tint; s.alpha = a; s.blendMode = 'add'; return s; };

/** un foglio che scende dondolando da (x, y0) e si posa a y1 */
export function leaflet(fx: Fx, x: number, y0: number, y1: number, o: { tex?: Texture; tint?: number; k?: number; T?: number; back?: boolean } = {}) {
  const s = new Sprite(o.tex ?? shapes().page), sd = Math.random() * 9, k = o.k ?? .36; s.anchor.set(.5); s.tint = o.tint ?? 0xcfc4b8;
  fx.timed(s, o.T ?? 7, q => { const u = Math.min(1, q * 1.25), sw = Math.sin(u * 13 + sd) * (1 - u); s.position.set(x + sw * 110 + u * 60, lerp(y0, y1, u)); s.rotation = u < 1 ? sw * .9 : 1.45; s.scale.set(k * (u < 1 ? .55 + .45 * Math.abs(Math.cos(u * 13 + sd)) : 1), u < 1 ? k : k * .4); s.alpha = clamp(q * 12) * clamp((1 - q) * 6); }, !o.back);
}

let coneTex: Texture | null = null;
/** cono di luce sotto una lampada */
export const cone = (x: number, y: number, w: number, h: number, tint: number, a: number) => {
  coneTex ??= canvas(128, 256, g => { const im = g.createImageData(128, 256); for (let j = 0; j < 256; j++) for (let i = 0; i < 128; i++) { const v = j / 255, half = lerp(.1, .5, v), u = Math.abs((i + .5) / 128 - .5) / half, e = clamp((1 - u) * 1.6), k = (j * 128 + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = 255 * e * e * (3 - 2 * e) * Math.pow(1 - v, 1.25); } g.putImageData(im, 0, 0); });
  const s = new Sprite(coneTex); s.anchor.set(.5, 0); s.position.set(x, y); s.width = w; s.height = h; s.tint = tint; s.alpha = a; s.blendMode = 'add'; return s;
};
