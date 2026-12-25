import { CanvasTextMetrics, Container, Graphics, Sprite, Text, TextStyle, TextStyleOptions, Texture } from 'pixi.js';
import { clamp, rng } from '../engine/math';
import type { Btn, Device } from '../engine/input';

/** Colori e caratteri dell'interfaccia: gli stessi della tavola dei personaggi. */
export const UI = 'Barlow Condensed', GOTH = 'Grenze Gotisch', HAND = 'Covered By Your Grace';
export const COL = { ink: 0x17151a, deep: 0x100f12, coal: 0x2a262d, stone: 0x5b545d, fog: 0x91888a, pale: 0xb3a9a4, cream: 0xdfd2c7, white: 0xf3eadc, gold: 0xd9a85c, wine: 0x5d3339, red: 0xa4483c };

const texts = new Set<Text>(); let textRes = 1;
export interface TxtOpts { size?: number; font?: string; bold?: boolean; italic?: boolean; color?: number; align?: 'left' | 'center' | 'right'; anchor?: [number, number]; spacing?: number; wrap?: number; lh?: number; shadow?: number }
export function txt(s: string, o: TxtOpts = {}): Text {
  const goth = o.font === GOTH, hand = o.font === HAND, st: TextStyleOptions = { fontFamily: [o.font ?? UI, 'Arial Narrow', 'sans-serif'], fontSize: o.size ?? 30, fontWeight: goth ? '600' : hand ? '400' : o.bold ? '700' : '500', fontStyle: o.italic ? 'italic' : 'normal', fill: o.color ?? COL.cream, align: o.align ?? 'left', letterSpacing: o.spacing ?? 0, padding: Math.ceil((o.size ?? 30) * .25) };
  if (o.wrap) { st.wordWrap = true; st.wordWrapWidth = o.wrap; } if (o.lh) st.lineHeight = o.lh; if (o.shadow) st.dropShadow = { color: 0x0b0a0d, alpha: o.shadow, blur: (o.size ?? 30) * .18, distance: (o.size ?? 30) * .05, angle: Math.PI / 2 };
  const t = new Text({ text: s, style: st, resolution: textRes }); if (o.anchor) t.anchor.set(...o.anchor); texts.add(t); t.once('destroyed', () => texts.delete(t)); return t;
}
/** i testi si ridisegnano alla risoluzione effettiva dello schermo, così restano nitidi */
export function retune(res: number) { textRes = clamp(res, .75, 3); for (const t of texts) t.resolution = textRes; }

/** lastra d'inchiostro dai bordi tagliati a mano */
export function slab(w: number, h: number, o: { fill?: number; alpha?: number; rim?: number; seed?: number; rimA?: number; cut?: number } = {}) {
  const r = rng(o.seed ?? 5), j = (a: number) => (r() * 2 - 1) * a, c = o.cut ?? 12, g = new Graphics();
  const p = [[c + j(4), j(3)], [w * .5, j(2)], [w - c + j(4), j(3)], [w + j(2), c + j(4)], [w + j(3), h - c + j(4)], [w - c + j(5), h + j(3)], [w * .5, h + j(3)], [c + j(5), h + j(3)], [j(3), h - c + j(4)], [j(2), c + j(4)]].flat();
  g.poly(p).fill({ color: o.fill ?? COL.ink, alpha: o.alpha ?? .94 });
  if (o.rim !== undefined) g.moveTo(p[18], p[19]).lineTo(p[0], p[1]).lineTo(p[2], p[3]).lineTo(p[4], p[5]).stroke({ color: o.rim, width: 3, alpha: o.rimA ?? .9 }).moveTo(p[18], p[19]).lineTo(p[16], p[17]).stroke({ color: o.rim, width: 2, alpha: (o.rimA ?? .9) * .5 });
  return g;
}

const NAMES: Record<Device, Partial<Record<Btn, string>>> = {
  keys: { left: '<', right: '>', up: '^', down: 'v', jump: 'SPAZIO', dash: 'MAIUSC', use: 'E', ok: 'INVIO', back: 'ESC', pause: 'ESC', mute: 'M', full: 'G', hit: 'F', a1: '1', a2: '2', a3: '3', ult: 'R', opt: 'T' },
  pad: { left: '<', right: '>', up: '^', down: 'v', jump: 'A', dash: 'B', hit: 'X', use: 'Y', ok: 'A', back: 'B', pause: 'START', a1: 'LB', a2: 'RB', a3: 'LT', ult: 'RT', opt: 'SELECT' },
  touch: { left: '<', right: '>', up: '^', down: 'v', jump: 'SALTA', dash: 'SCATTO', hit: 'ATTACCO', use: 'USA', ok: 'TOCCA', back: 'II', pause: 'II', a1: '1', a2: '2', a3: '3', ult: 'SUPER', opt: 'T' },
};
/** mouse con il tasto sinistro acceso: accanto al tasto dell'attacco base, che si fa anche con un clic */
function mouse(size: number) {
  const w = size * .7, h = size, g = new Graphics(), P = (dy: number) => [w * .22, dy, w * .78, dy, w * .97, h * .2 + dy, w, h * .62 + dy, w * .8, h * .94 + dy, w * .5, h + dy, w * .2, h * .94 + dy, 0, h * .62 + dy, w * .03, h * .2 + dy];
  g.poly(P(size * .13)).fill(0x4a434d).poly(P(0)).fill(COL.cream).poly([w * .24, h * .035, w * .47, h * .035, w * .47, h * .43, w * .03, h * .43, w * .06, h * .2]).fill(COL.wine).poly([w * .47, 0, w * .53, 0, w * .53, h * .45, w * .47, h * .45]).fill(COL.ink).poly([0, h * .42, w, h * .42, w, h * .465, 0, h * .465]).fill(COL.ink); (g as any).w = w; return g;
}
/** tasto disegnato: '<' '>' '^' 'v' diventano frecce */
export function keycap(b: Btn | string, dev: Device, size = 44): Container {
  if (b === 'hit' && dev === 'keys') { const c = new Container(), k = keycap(NAMES.keys.hit!, dev, size), m = mouse(size * .98); m.x = (k as any).w + size * .15; c.addChild(k, m); (c as any).w = m.x + (m as any).w + size * .04; return c; }
  const c = new Container(), s = NAMES[dev][b as Btn] ?? b, arrow = '<>^v'.includes(s) && s.length === 1, t = arrow ? null : txt(s, { size: size * .56, bold: true, color: COL.ink, anchor: [.5, .5] }), w = arrow ? size : Math.max(size, t!.width - t!.style.padding * 0 + size * .5), g = new Graphics();
  g.poly([3, 5, w - 2, 3, w + 1, size - 2, w - 5, size + 6, 5, size + 5, -1, size - 4]).fill(0x4a434d); g.poly([2, 1, w - 3, 0, w, size - 6, w - 4, size - 1, 3, size - 2, 0, size - 7]).fill(COL.cream); c.addChild(g);
  if (arrow) { const m = w / 2, q = size * .2, n = size * .47, d: Record<string, number[]> = { '<': [m - q * 1.1, n, m + q * .8, n - q, m + q * .8, n + q], '>': [m + q * 1.1, n, m - q * .8, n - q, m - q * .8, n + q], '^': [m, n - q * 1.1, m - q, n + q * .8, m + q, n + q * .8], v: [m, n + q * 1.1, m - q, n - q * .8, m + q, n - q * .8] }; g.poly(d[s]).fill(COL.ink); } else { t!.position.set(w / 2, size * .47); c.addChild(t!); }
  (c as any).w = w; return c;
}
/** cartellino «tasto + azione» che spunta sopra le cose con cui si può interagire: l'origine è la punta */
export function tip(label: string, dev: Device, b: Btn = 'use'): Container {
  const c = new Container(), k = keycap(b, dev, 42), t = txt(label, { size: 34, bold: true, color: COL.white }), w = (k as any).w + t.width + 50, bg = slab(w, 64, { fill: COL.ink, alpha: .93, rim: COL.gold, seed: 4, cut: 10 }); bg.x = -w / 2; k.position.set(-w / 2 + 18, 9); t.position.set(-w / 2 + (k as any).w + 30, 11); c.addChild(new Graphics().poly([-12, 62, 12, 62, 0, 80]).fill({ color: COL.ink, alpha: .93 }), bg, k, t); c.y = -66; return c;
}
/** riga "tasto descrizione  tasto descrizione", centrata sull'origine */
export function hints(list: [Btn[], string][], dev: Device, size = 38, color = COL.pale): Container {
  const c = new Container(); let x = 0;
  for (const [bs, label] of list) { for (const b of bs) { const k = keycap(b, dev, size); k.position.set(x, -size / 2); c.addChild(k); x += (k as any).w + 7; } const t = txt(label, { size: size * .72, color, anchor: [0, .5], shadow: .8 }); t.position.set(x + 6, -1); c.addChild(t); x += t.width + size * .95; }
  for (const k of c.children) k.x -= (x - size * .95) / 2; (c as any).w = x; return c;
}

/** sfumatura verticale/orizzontale come texture (Pixi la stira) */
export function gradTex(stops: [number, string][], horizontal = false): Texture {
  const c = document.createElement('canvas'); c.width = horizontal ? 256 : 4; c.height = horizontal ? 4 : 256; const g = c.getContext('2d')!, q = g.createLinearGradient(0, 0, horizontal ? 256 : 0, horizontal ? 0 : 256); for (const [o, s] of stops) q.addColorStop(o, s); g.fillStyle = q; g.fillRect(0, 0, c.width, c.height); return Texture.from(c);
}
export function spr(t: Texture, scale = 1, ax = 0, ay = 0) { const s = new Sprite(t); s.anchor.set(ax, ay); s.scale.set(scale); return s; }

/** testo che si scrive da solo, senza che le parole saltino di riga a metà */
export class Typer {
  private full = ''; private n = 0; done = true; private pause = 0; onChar: (ch: string) => void = () => {};
  constructor(readonly t: Text, private wrap: number, public cps = 46) { t.style.wordWrap = false; }
  set(s: string) { const st = this.t.style as TextStyle; st.wordWrap = true; st.wordWrapWidth = this.wrap; this.full = CanvasTextMetrics.measureText(s, st).lines.map(l => l.trimEnd()).join('\n'); st.wordWrap = false; this.n = 0; this.pause = 0; this.done = false; this.t.text = ''; }
  setWrap(w: number) { this.wrap = w; }
  finish() { this.n = this.full.length; this.t.text = this.full; this.done = true; }
  update(dt: number) {
    if (this.done) return; if (this.pause > 0) { this.pause -= dt; return; } const a = Math.floor(this.n); this.n += dt * this.cps; const b = Math.min(this.full.length, Math.floor(this.n));
    if (b > a) { this.t.text = this.full.slice(0, b); const ch = this.full[b - 1]; this.onChar(ch); if ('.!?…:'.includes(ch) && b < this.full.length) this.pause = .16; else if (ch === ',') this.pause = .07; } if (b >= this.full.length) this.done = true;
  }
}
