import { Container, Graphics, Text } from 'pixi.js';
import type { Kit } from '../combat/kit';
import { game } from '../engine/app';
import type { Btn } from '../engine/input';
import { TAU, damp, ease, smooth } from '../engine/math';
import { COL, keycap, txt } from './ui';

/**
 * QUADRANTI: il primo è l'attacco base, sempre pronto, con tre tacche che si accendono una mossa alla volta; poi tre orologi
 * per le abilità e uno grande per la super. La lancetta gira finché la ricarica non è finita.
 */
const KEYS: Btn[] = ['a1', 'a2', 'a3', 'ult'], NAMES = ['1', '2', '3', 'SUPER'], R = [40, 40, 40, 54], RB = 46;
/** cassa e tacche di un quadrante di raggio r */
export function dialFace(r: number) {
  const face = new Graphics(), p: number[] = []; for (let j = 0; j < 14; j++) { const a = j / 14 * TAU + .1, q = r + 6 + (j * 37 % 5) * .7; p.push(Math.cos(a) * q, Math.sin(a) * q); } face.poly(p).fill({ color: COL.ink, alpha: .95 }).circle(0, 0, r).fill(0x2a262d); face.arc(0, 0, r + 3.4, Math.PI * .82, Math.PI * 1.62).stroke({ color: COL.cream, width: 3.2 }); face.arc(0, 0, r + 3, Math.PI * 1.7, Math.PI * .4).stroke({ color: 0x5b545d, width: 1.6 });
  for (let j = 0; j < 12; j++) { const a = j / 12 * TAU, b = r - 2, e = j % 3 ? 4 : 8; face.moveTo(Math.cos(a) * b, Math.sin(a) * b).lineTo(Math.cos(a) * (b - e), Math.sin(a) * (b - e)).stroke({ color: 0x91888a, width: j % 3 ? 1.6 : 2.6 }); } return face;
}
/** le tre mosse dell'attacco base, sopra a un quadrante di raggio r: `on` = quante ne sono già partite */
export function pips(g: Graphics, r: number, on: number, tint: number) { for (let j = 0; j < 3; j++) { const a = -Math.PI / 2 + (j - 1) * .62, lit = j < on; for (const [w, c, al] of [[11, COL.ink, .95], [lit ? 7 : 5, lit ? tint : 0x8a8086, lit ? 1 : .75]] as const) g.moveTo(Math.cos(a - .23) * (r + 10), Math.sin(a - .23) * (r + 10)).arc(0, 0, r + 10, a - .23, a + .23).stroke({ color: c, width: w, alpha: al }); } }
interface Dial { c: Container; ic: Graphics; g: Graphics; key: Container; n: Text; r: number; k: number; shown: number; on: number; btn: Btn; /** il pulsante a schermo, quando deve cavarsela senza quadrante */ b?: HTMLElement }

export class Dials {
  readonly c = new Container(); private info = new Container(); private name = new Container(); private d: Dial[] = []; /** attacco base */ private jab: Dial; private tag: Text; private seen = 0; private pop = 0; private stickT = 0; private bar = new Graphics(); private rule = new Graphics(); private label: Text; private t = 0; private hp = 100; private lag = 100; private W = 1920;
  /** solo = dove si passeggia e basta (l'atrio) c'è soltanto l'attacco base */
  constructor(readonly k: Kit, private solo = false) {
    const make = (btn: Btn, r: number, size: number, icon: (g: Graphics) => void): Dial => { const c = new Container(), ic = new Graphics(), g = new Graphics(), key = new Container(), n = txt('', { size, bold: true, color: COL.white, anchor: [.5, .5], shadow: 1 }); icon(ic); ic.scale.set(r / 40 * .72); c.addChild(dialFace(r), ic, g, n, key); this.c.addChild(c); return { c, ic, g, key, n, r, k: 1, shown: -1, on: 1, btn }; };
    this.jab = make('hit', RB, 40, k.def.basic.icon); this.tag = txt('ATTACCO', { size: 17, bold: true, color: COL.white, anchor: [.5, .5], shadow: 1 }); this.tag.y = RB * .56; this.jab.c.addChild(this.tag);
    if (!solo) this.d = KEYS.map((b, i) => make(b, R[i], i === 3 ? 46 : 38, g => k.def.skills[i].icon(g)));
    this.label = txt(k.def.rule, { size: 26, italic: true, color: COL.pale, shadow: .9 }); this.rule.position.set(0, 26); this.label.position.set(232, 22); this.info.addChild(this.bar, this.rule, this.label); this.info.visible = !solo; this.c.addChild(this.info); this.seen = k.bashes;
    if (solo) { const n = txt(k.def.basic.name, { size: 32, bold: true, color: COL.white, shadow: 1 }), t = txt('attacco base', { size: 24, italic: true, color: COL.pale, shadow: 1 }); n.position.set(0, -32); t.position.set(0, 6); this.name.addChild(n, t); this.name.position.set(88, -2); this.c.addChild(this.name); }
  }
  private get all() { return [this.jab, ...this.d]; }
  device() {
    const dev = game.input.device, touch = dev === 'touch', q = RB / 40 * .72; this.tag.visible = touch; this.name.visible = !touch; this.jab.ic.scale.set(touch ? q * .84 : q); this.jab.ic.y = touch ? -8 : 0;
    for (const d of this.all) { d.key.removeChildren().forEach(c => c.destroy({ children: true })); if (touch) continue; const q = keycap(d.btn, dev, 32); q.position.set(-(q as any).w / 2, 0); d.key.addChild(q); d.key.position.set(0, d.r + (d === this.jab ? 11 : 13)); } this.layout(this.W);
  }
  layout(W: number) {
    this.W = W; const touch = game.input.device === 'touch', s = game.ui; this.c.scale.set(touch ? 1 : s); this.c.position.set(touch ? 0 : 44, touch ? 0 : 1080 - 100 * s); this.info.scale.set(touch ? s : 1); this.info.position.set(touch ? 40 : 540, touch ? 34 : -30); this.stickT = 0;
    if (!touch) { this.jab.k = 1; this.jab.c.position.set(20, -4); let x = 128; this.d.forEach((d, i) => { d.k = 1; d.c.position.set(x + (i === 3 ? 14 : 0), i === 3 ? -12 : 0); x += 102; }); }
  }
  /** sul telefono ogni quadrante sta dentro il suo pulsante; se il pulsante è fuori dal disegno (telefono in verticale) si arrangia da solo */
  private stick() { for (const d of this.all) { const e = document.querySelector<HTMLElement>(`#pad button[data-b="${d.btn}"]`), b = e?.getBoundingClientRect(); d.c.visible = !!b?.width; if (!e || !b?.width) continue; const p = game.toView(b.left + b.width / 2, b.top + b.height / 2), bare = p.y < 0 || p.y > 1080; e.classList.toggle('bare', bare); d.b = bare ? e : undefined; d.c.position.set(p.x, p.y); d.k = b.width / 2 / game.scale / (d.r + 7); } }
  update(dt: number) {
    const k = this.k, A = game.calm; this.t += dt; if (game.input.device === 'touch') { this.stickT -= dt; if (this.stickT <= 0) { this.stickT = .5; this.stick(); } } else if (!this.jab.c.visible) for (const d of this.all) d.c.visible = true;
    { const j = this.jab, n = k.combo; if (k.bashes !== this.seen) { this.seen = k.bashes; this.pop = 1; } this.pop = Math.max(0, this.pop - dt * 6); j.g.clear(); pips(j.g, j.r, n, k.accent); if (this.pop > 0) j.g.circle(0, 0, j.r).fill({ color: 0xfff0d0, alpha: .3 * this.pop * this.pop }); j.c.scale.set(j.k * (1 - .1 * this.pop)); }
    this.d.forEach((d, i) => {
      const q = k.charge(i), ready = q >= 1, g = d.g, r = d.r, s = k.def.skills[i], again = !ready && !!s.more?.(k), cd = k.cds[i]; g.clear(); d.on = damp(d.on, ready || again ? 1 : 0, 12, dt); d.ic.alpha = .22 + .78 * d.on;
      if (!ready) { const a = -Math.PI / 2 + TAU * q; g.moveTo(0, 0).arc(0, 0, r - 1, a, Math.PI * 1.5).lineTo(0, 0).fill({ color: 0x0d0c0f, alpha: again ? .35 : .62 }); g.moveTo(0, 0).lineTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4)).stroke({ color: COL.gold, width: 3.4 }).circle(0, 0, 4).fill(COL.gold); }
      else if (i === 3) { const p = .5 + .5 * Math.sin(this.t * 3.4); g.circle(0, 0, r + 6 + 2 * p).stroke({ color: k.accent, width: 3, alpha: .5 + .4 * p }); if (!A) for (let j = 0; j < 3; j++) { const a = this.t * 1.3 + j * TAU / 3; g.circle(Math.cos(a) * (r + 8), Math.sin(a) * (r + 8), 3.6).fill(k.accent); } }
      if (again) g.circle(0, 0, r + 4).stroke({ color: k.accent, width: 4, alpha: .5 + .5 * Math.sin(this.t * 12) });
      if (k.locks[i] > 0) { const z = r * .56 * (1 + .04 * Math.sin(this.t * 9)), y = -z * .1; g.circle(0, 0, r).fill({ color: 0x0d0c0f, alpha: .66 }); for (const [w, c] of [[z * .46, COL.ink], [z * .2, 0xb7afba]] as const) g.moveTo(-z * .46, y).lineTo(-z * .46, y - z * .42).arc(0, y - z * .42, z * .46, Math.PI, 0).lineTo(z * .46, y).stroke({ color: c, width: w }); g.roundRect(-z * .82, y - z * .08, z * 1.64, z * 1.06, z * .16).fill(0xb48f56).roundRect(-z * .82, y - z * .08, z * 1.64, z * 1.06, z * .16).stroke({ color: COL.ink, width: 4 }); g.circle(0, y + z * .34, z * .16).fill(COL.ink).rect(-z * .07, y + z * .36, z * .14, z * .34).fill(COL.ink); }
      const f = k.readyT[i]; if (f > 0) g.circle(0, 0, r + 34 * ease.out3(1 - f)).stroke({ color: i === 3 ? COL.gold : COL.cream, width: 6 * f, alpha: f }).circle(0, 0, r).fill({ color: 0xfff0d0, alpha: .4 * f * f });
      const v = ready || again || k.locks[i] > 0 ? -1 : cd >= 1 ? Math.ceil(cd) : Math.ceil(cd * 10) / 10; if (v !== d.shown) { d.shown = v; d.n.text = v < 0 ? '' : v < 1 ? v.toFixed(1).replace('.', ',') : String(v); }
      if (d.b) { const w = d.n.text || NAMES[i]; if (d.b.textContent !== w) { d.b.textContent = w; d.b.classList.toggle('cold', v >= 0); } }
      const P = k.pressT[i], sc = 1 - .12 * Math.max(0, P) + .05 * Math.sin(this.t * 22) * Math.min(0, P) * 2; d.c.scale.set(d.k * sc * (1 + .12 * smooth(f) * (1 - f) * 3)); d.key.alpha = ready || again ? 1 : .5;
    });
    // Pazienza: la barra di chi si comanda
    this.hp = damp(this.hp, k.hp, 16, dt); this.lag = this.lag > this.hp ? Math.max(this.hp, this.lag - dt * 26) : this.hp; const b = this.bar, w = 372; b.clear().poly([-6, -3, w + 8, -5, w + 5, 15, -9, 17]).fill({ color: COL.ink, alpha: .94 }); b.rect(0, 0, w, 11).fill(0x2a262d); if (this.lag > this.hp + .3) b.rect(0, 0, w * this.lag / 100, 11).fill(COL.white); b.rect(0, 0, w * this.hp / 100, 11).fill(this.hp < 30 ? COL.red : 0x9fb58c).rect(0, 0, w * this.hp / 100, 3.4).fill({ color: 0xf3eadc, alpha: .5 }); b.moveTo(-9, 17).lineTo(-6, -3).lineTo(w * .7, -4.4).stroke({ color: COL.cream, width: 2.4, alpha: .85 });
    this.rule.clear(); k.def.meter(this.rule, k, this.t);
  }
}
