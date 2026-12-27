import '../fonts.css';
import { Container, Graphics, Rectangle } from 'pixi.js';
import { Scene, game } from '../engine/app';
import { dropFoes, holdFoes } from '../foes/art';
import { sheetsOf } from '../foes';
import { Live } from '../ui/live';

/**
 * Banco di prova delle pagine vive:  npm run dev  ->  /dev/leaf.html?id=cv  (&manual: il tempo avanza solo con tick)
 * Dalla console: `leaf.show('tabs')` cambia creatura, `leaf.live` è la pagina, `leaf.photo(k)` la fotografa su fondo trasparente (652 × 894 per k).
 */
const q = new URLSearchParams(location.search);
class Bench implements Scene {
  readonly name = 'leaf'; readonly root = new Container(); live: Live | null = null; private paper = new Graphics().rect(-326, -790, 652, 894).fill(0xd9cbb0).moveTo(-326, 0).lineTo(326, 0).stroke({ color: 0x6f5c52, width: 2, alpha: .4 }); private box = new Container();
  constructor() { this.root.addChild(this.box); this.box.addChild(this.paper); }
  layout(W: number) { this.box.position.set(W / 2, 880); }
  async show(id: string, loop = true) { this.live?.free(); this.live?.c.destroy({ children: true }); this.live = null; dropFoes('fogli'); await holdFoes('fogli', sheetsOf([id])); this.live = new Live(id, loop); this.live.vol = 0; this.box.addChild(this.live.c); }
  update(dt: number) { this.live?.update(dt); }
  /** la pagina com'è adesso, senza la carta; `k` = quanti pixel per unità */
  async photo(k = 2) { return game.app.renderer.extract.base64({ target: this.live!.c, frame: new Rectangle(-326, -790, 652, 894), resolution: k, clearColor: [0, 0, 0, 0] as unknown as string }); }
  /** per chi fotografa da fuori (tools/bestiario/film.mjs) */ rect = (f: { x: number; y: number; width: number; height: number }) => new Rectangle(f.x, f.y, f.width, f.height);
  destroy() {}
}
await Promise.all(['500 20px "Barlow Condensed"', 'italic 500 20px "Barlow Condensed"', '700 20px "Barlow Condensed"', '600 20px "Grenze Gotisch"', '400 20px "Covered By Your Grace"'].map(f => document.fonts.load(f, 'Aàèéìòù«»')));
await game.init(document.getElementById('game')!, q); (window as unknown as { __game: typeof game }).__game = game;
const b = new Bench(); (window as unknown as { leaf: Bench }).leaf = b; await b.show(q.get('id') ?? 'cv'); game.mount(b);
