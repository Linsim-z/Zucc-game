import '../fonts.css';
import { Container, Graphics, Rectangle } from 'pixi.js';
import { Scene, game } from '../engine/app';
import { dropFoes, holdFoes } from '../foes/art';
import { sheetsOf } from '../foes';
import { Live } from '../ui/live';

/**
 * Banco di prova delle pagine vive:  npm run dev  ->  /dev/leaf.html?id=cv  (&manual: il tempo avanza solo con tick)
 * Dalla console: `leaf.show('tabs')` cambia creatura, `leaf.live` è la pagina, `leaf.photo(k)` la fotografa su fondo trasparente (652 × 894 per k).
 *
 * LE FOTO. PixiJS consegna i colori già moltiplicati per la trasparenza, e su fondo vuoto non sa dire che cosa fanno le luci che si
 * sommano: velature, aloni e fumetti che svaniscono verrebbero sporchi di grigio. `shot` allora scatta due volte, su fondo chiaro e
 * su fondo scuro, e dalla differenza ricava quanto copre davvero ogni punto e di che colore è.
 */
const q = new URLSearchParams(location.search);
class Bench implements Scene {
  readonly name = 'leaf'; readonly root = new Container(); live: Live | null = null; private paper = new Graphics().rect(-326, -790, 652, 894).fill(0xd9cbb0).moveTo(-326, 0).lineTo(326, 0).stroke({ color: 0x6f5c52, width: 2, alpha: .4 }); private box = new Container();
  constructor() { this.root.addChild(this.box); this.box.addChild(this.paper); }
  layout(W: number) { this.box.position.set(W / 2, 880); }
  async show(id: string, loop = true) { this.live?.free(); this.live?.c.destroy({ children: true }); this.live = null; dropFoes('fogli'); await holdFoes('fogli', sheetsOf([id])); this.live = new Live(id, loop); this.live.vol = 0; this.box.addChild(this.live.c); }
  update(dt: number) { this.live?.update(dt); }
  /** nessun occhio sta sbattendo: per non fotografare a palpebre chiuse */
  awake() { const seen = new Set<unknown>(), look = (o: any, d: number): boolean => { if (!o || typeof o !== 'object' || d > 4 || seen.has(o) || o instanceof Container || ArrayBuffer.isView(o)) return true; seen.add(o); if (o.lids && typeof o.bl === 'number') return o.bl < -.24; return Object.entries(o).every(([k, v]) => k === 'A' || k === 'mate' || look(v, d + 1)); }; return look(this.live!.f, 0); }
  /** la pagina com'è adesso, senza la carta; `k` = quanti pixel per unità */
  photo(k = 2) { return this.shot(this.live!.c, [-326, -790, 652, 894], k).toDataURL('image/png'); }
  /** un rettangolo [x, y, larghezza, altezza] di `target` su fondo trasparente, `k` pixel per unità */
  shot(target: Container, [x, y, w, h]: number[], k = 2) {
    const A = .78, B = .14, take = (v: number) => game.app.renderer.extract.pixels({ target, frame: new Rectangle(x, y, w, h), resolution: k, clearColor: [v, v, v, 1] as unknown as string }), a = take(A), b = take(B), P = a.pixels, Q = b.pixels, c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = a.width; c.height = a.height; const o = g.createImageData(a.width, a.height), D = o.data, S = 255 * (A - B), Z = 255 * B;
    for (let i = 0; i < D.length; i += 4) {
      const see = Math.max(0, Math.min(1, (P[i] - Q[i] + P[i + 1] - Q[i + 1] + P[i + 2] - Q[i + 2]) / (3 * S))), R = Math.max(0, Q[i] - see * Z), G = Math.max(0, Q[i + 1] - see * Z), L = Math.max(0, Q[i + 2] - see * Z), al = Math.max(1 - see, R / 255, G / 255, L / 255); if (al < .008) continue; // chi fa solo luce copre poco e colora
      D[i] = R / al; D[i + 1] = G / al; D[i + 2] = L / al; D[i + 3] = al * 255;
    } g.putImageData(o, 0, 0); return c;
  }
  destroy() {}
}
await Promise.all(['500 20px "Barlow Condensed"', 'italic 500 20px "Barlow Condensed"', '700 20px "Barlow Condensed"', '600 20px "Grenze Gotisch"', '400 20px "Covered By Your Grace"'].map(f => document.fonts.load(f, 'Aàèéìòù«»')));
await game.init(document.getElementById('game')!, q); (window as unknown as { __game: typeof game }).__game = game;
const b = new Bench(); (window as unknown as { leaf: Bench }).leaf = b; await b.show(q.get('id') ?? 'cv'); game.mount(b);
