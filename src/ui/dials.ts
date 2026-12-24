import { Container, Graphics, Text } from 'pixi.js';
import type { Kit } from '../combat/kit';
import { game } from '../engine/app';
import type { Btn } from '../engine/input';
import { TAU, damp, ease, smooth } from '../engine/math';
import { COL, keycap, txt } from './ui';

/** QUADRANTI: tre orologi per le abilità e uno grande per la super. La lancetta gira finché la ricarica non è finita. */
const KEYS: Btn[] = ['a1', 'a2', 'a3', 'ult'], NAMES = ['1', '2', '3', 'SUPER'], R = [40, 40, 40, 54];
/** cassa e tacche di un quadrante di raggio r */
export function dialFace(r: number) {
  const face = new Graphics(), p: number[] = []; for (let j = 0; j < 14; j++) { const a = j / 14 * TAU + .1, q = r + 6 + (j * 37 % 5) * .7; p.push(Math.cos(a) * q, Math.sin(a) * q); } face.poly(p).fill({ color: COL.ink, alpha: .95 }).circle(0, 0, r).fill(0x2a262d); face.arc(0, 0, r + 3.4, Math.PI * .82, Math.PI * 1.62).stroke({ color: COL.cream, width: 3.2 }); face.arc(0, 0, r + 3, Math.PI * 1.7, Math.PI * .4).stroke({ color: 0x5b545d, width: 1.6 });
  for (let j = 0; j < 12; j++) { const a = j / 12 * TAU, b = r - 2, e = j % 3 ? 4 : 8; face.moveTo(Math.cos(a) * b, Math.sin(a) * b).lineTo(Math.cos(a) * (b - e), Math.sin(a) * (b - e)).stroke({ color: 0x91888a, width: j % 3 ? 1.6 : 2.6 }); } return face;
}
interface Dial { c: Container; ic: Graphics; g: Graphics; key: Container; n: Text; r: number; k: number; shown: number; on: number; /** il pulsante a schermo, quando deve cavarsela senza quadrante */ b?: HTMLElement }

export class Dials {
  readonly c = new Container(); private info = new Container(); private d: Dial[] = []; /** colpo semplice: tre tagli che si accendono uno alla volta */ private jab = new Container(); private cuts = new Graphics(); private jabKey = new Container(); private stickT = 0; private bar = new Graphics(); private rule = new Graphics(); private label: Text; private t = 0; private hp = 100; private lag = 100; private W = 1920;
  constructor(readonly k: Kit) {
    this.jab.addChild(dialFace(26), this.cuts, this.jabKey); this.c.addChild(this.jab);
    KEYS.forEach((_, i) => {
      const c = new Container(), r = R[i], face = dialFace(r), ic = new Graphics(), g = new Graphics(), key = new Container(), n = txt('', { size: i === 3 ? 46 : 38, bold: true, color: COL.white, anchor: [.5, .5], shadow: 1 });
      k.def.skills[i].icon(ic); ic.scale.set(r / 40 * .72); c.addChild(face, ic, g, n, key); this.c.addChild(c); this.d.push({ c, ic, g, key, n, r, k: 1, shown: -1, on: 1 });
    });
    this.label = txt(k.def.rule, { size: 26, italic: true, color: COL.pale, shadow: .9 }); this.rule.position.set(0, 26); this.label.position.set(232, 22); this.info.addChild(this.bar, this.rule, this.label); this.c.addChild(this.info);
  }
  device() {
    this.jabKey.removeChildren().forEach(c => c.destroy({ children: true })); this.jab.visible = game.input.device !== 'touch'; if (this.jab.visible) { const q = keycap('hit', game.input.device, 32); q.position.set(-(q as any).w / 2, 39); this.jabKey.addChild(q); }
    this.d.forEach((d, i) => { d.key.removeChildren().forEach(c => c.destroy({ children: true })); if (game.input.device === 'touch') return; const q = keycap(KEYS[i], game.input.device, 32); q.position.set(-(q as any).w / 2, 0); d.key.addChild(q); d.key.position.set(0, d.r + 13); }); this.layout(this.W); }
  layout(W: number) {
    this.W = W; const touch = game.input.device === 'touch', s = game.ui; this.c.scale.set(touch ? 1 : s); this.c.position.set(touch ? 0 : 44, touch ? 0 : 1080 - 100 * s); this.info.scale.set(touch ? s : 1); this.info.position.set(touch ? 40 : 540, touch ? 34 : -30); this.stickT = 0;
    if (!touch) { this.jab.position.set(26, 14); let x = 128; this.d.forEach((d, i) => { d.k = 1; d.c.position.set(x + (i === 3 ? 14 : 0), i === 3 ? -12 : 0); x += 102; }); }
  }
  /** sul telefono ogni quadrante sta dentro il suo pulsante; se il pulsante è fuori dal disegno (telefono in verticale) si arrangia da solo */
  private stick() { this.d.forEach((d, i) => { const e = document.querySelector<HTMLElement>(`#pad button[data-b="${KEYS[i]}"]`), b = e?.getBoundingClientRect(); d.c.visible = !!b?.width; if (!e || !b?.width) return; const p = game.toView(b.left + b.width / 2, b.top + b.height / 2), bare = p.y < 0 || p.y > 1080; e.classList.toggle('bare', bare); d.b = bare ? e : undefined; d.c.position.set(p.x, p.y); d.k = b.width / 2 / game.scale / (d.r + 7); }); }
  update(dt: number) {
    const k = this.k, A = game.calm; this.t += dt; if (game.input.device === 'touch') { this.stickT -= dt; if (this.stickT <= 0) { this.stickT = .5; this.stick(); } } else if (!this.d[0].c.visible) for (const d of this.d) d.c.visible = true;
    if (this.jab.visible) { const on = k.cast?.i === 4 ? k.chain : 0, g = this.cuts; g.clear(); for (let j = 0; j < 3; j++) { const x = -13 + j * 11; g.poly([x + 7, -13 + j * 1.5, x + 9, -11 + j * 1.5, x - 1, 13 - j, x - 4, 12 - j]).fill(j < on ? k.accent : COL.cream); } const s = on ? 1.1 : 1; this.jab.scale.set(damp(this.jab.scale.x, s, 24, dt)); }
    this.d.forEach((d, i) => {
      const q = k.charge(i), ready = q >= 1, g = d.g, r = d.r, s = k.def.skills[i], again = !ready && !!s.more?.(k), cd = k.cds[i]; g.clear(); d.on = damp(d.on, ready || again ? 1 : 0, 12, dt); d.ic.alpha = .22 + .78 * d.on;
      if (!ready) { const a = -Math.PI / 2 + TAU * q; g.moveTo(0, 0).arc(0, 0, r - 1, a, Math.PI * 1.5).lineTo(0, 0).fill({ color: 0x0d0c0f, alpha: again ? .35 : .62 }); g.moveTo(0, 0).lineTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4)).stroke({ color: COL.gold, width: 3.4 }).circle(0, 0, 4).fill(COL.gold); }
      else if (i === 3) { const p = .5 + .5 * Math.sin(this.t * 3.4); g.circle(0, 0, r + 6 + 2 * p).stroke({ color: k.accent, width: 3, alpha: .5 + .4 * p }); if (!A) for (let j = 0; j < 3; j++) { const a = this.t * 1.3 + j * TAU / 3; g.circle(Math.cos(a) * (r + 8), Math.sin(a) * (r + 8), 3.6).fill(k.accent); } }
      if (again) g.circle(0, 0, r + 4).stroke({ color: k.accent, width: 4, alpha: .5 + .5 * Math.sin(this.t * 12) });
      const f = k.readyT[i]; if (f > 0) g.circle(0, 0, r + 34 * ease.out3(1 - f)).stroke({ color: i === 3 ? COL.gold : COL.cream, width: 6 * f, alpha: f }).circle(0, 0, r).fill({ color: 0xfff0d0, alpha: .4 * f * f });
      const v = ready || again ? -1 : cd >= 1 ? Math.ceil(cd) : Math.ceil(cd * 10) / 10; if (v !== d.shown) { d.shown = v; d.n.text = v < 0 ? '' : v < 1 ? v.toFixed(1).replace('.', ',') : String(v); }
      if (d.b) { const w = d.n.text || NAMES[i]; if (d.b.textContent !== w) { d.b.textContent = w; d.b.classList.toggle('cold', v >= 0); } }
      const P = k.pressT[i], sc = 1 - .12 * Math.max(0, P) + .05 * Math.sin(this.t * 22) * Math.min(0, P) * 2; d.c.scale.set(d.k * sc * (1 + .12 * smooth(f) * (1 - f) * 3)); d.key.alpha = ready || again ? 1 : .5;
    });
    // Pazienza: la barra di chi si comanda
    this.hp = damp(this.hp, k.hp, 16, dt); this.lag = this.lag > this.hp ? Math.max(this.hp, this.lag - dt * 26) : this.hp; const b = this.bar, w = 372; b.clear().poly([-6, -3, w + 8, -5, w + 5, 15, -9, 17]).fill({ color: COL.ink, alpha: .94 }); b.rect(0, 0, w, 11).fill(0x2a262d); if (this.lag > this.hp + .3) b.rect(0, 0, w * this.lag / 100, 11).fill(COL.white); b.rect(0, 0, w * this.hp / 100, 11).fill(this.hp < 30 ? COL.red : 0x9fb58c).rect(0, 0, w * this.hp / 100, 3.4).fill({ color: 0xf3eadc, alpha: .5 }); b.moveTo(-9, 17).lineTo(-6, -3).lineTo(w * .7, -4.4).stroke({ color: COL.cream, width: 2.4, alpha: .85 });
    this.rule.clear(); k.def.meter(this.rule, k, this.t);
  }
}
