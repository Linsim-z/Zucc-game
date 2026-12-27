import { CanvasTextMetrics, Container, FederatedPointerEvent, Graphics, Rectangle, Sprite, Text, TextStyle, Texture } from 'pixi.js';
import { VH, game } from '../engine/app';
import { dropTexture, loadTexture } from '../engine/assets';
import type { Btn } from '../engine/input';
import { clamp, damp, ease, lerp, noise1, smooth } from '../engine/math';
import { FOES, sheetsOf } from '../foes';
import { dropFoes, holdFoes } from '../foes/art';
import { halo } from '../fx/ambient';
import { Boil } from '../fx/boil';
import { Props } from '../fx/diorama';
import { Leaf } from '../fx/leaf';
import { Live } from './live';
import { FRAMES } from './live.acts';
import GEN from './registry.generated.json';
import { BOOK, Entry, FAMILIES, ROLES } from './registry.text';
import { COL, GOTH, HAND, TxtOpts, hints, slab, txt } from './ui';

/**
 * REGISTRO DELLE PRESENZE: il bestiario. È un libro: si apre, si sfoglia con i tasti, con la rotella o tirando la pagina
 * con un dito, e se si tocca un disegno il disegno se ne accorge. Le parole stanno in registry.text.ts; libro e creature
 * li disegna tools/art/build_bestiary.mjs. L'origine del libro è al centro della costa.
 *
 * Com'è fatto: frontespizio, INDICE (una foto di classe per famiglia), poi per ogni famiglia un'APERTURA con tutte le miniature
 * e una pagina a testa. Chi ha una voce in live.acts.ts sulla pagina ci abita davvero (live.ts): il disegno attorno è fermo, lei no.
 */
const PW = 680, PH = 908, LINE = 43, RULE0 = -262, TX = 60, TW = 584, LAST = 15, INK = 0x2a1d20, WINE = 0x7a2f36, SEPIA = 0x5f4b42, PEN = 0x8a2f2c, KEEP = 7;
type Spread = { k: 'intro' | 'index' | 'family' | 'blank'; fam: number } | { k: 'beast' | 'boss'; fam: number; e: Entry; n: number };
const SPREADS: Spread[] = [{ k: 'intro', fam: -1 }, { k: 'index', fam: 0 }]; { let n = 0; FAMILIES.forEach((f, i) => { SPREADS.push({ k: 'family', fam: i + 1 }); f.list.forEach(e => SPREADS.push({ k: e.role === 'boss' ? 'boss' : 'beast', fam: i + 1, e, n: ++n })); }); } SPREADS.push({ k: 'blank', fam: FAMILIES.length });
/** dove portano le linguette: indice e aperture delle famiglie */
const FIRST = [1, ...FAMILIES.map((_, i) => SPREADS.findIndex(s => s.k === 'family' && s.fam === i + 1))], rule = (i: number) => RULE0 + i * LINE, ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'], pageOf = (e: Entry) => SPREADS.findIndex(s => 'e' in s && s.e === e);
/** chi si muove davvero, chi è appena arrivato, chi si può affrontare in sala formazione */
const lives = (id: string) => id in FRAMES, fresh = (e: Entry) => !!e.trick, fights = (id: string) => id in FOES;
/** solo i fogli del libro: quelli delle creature si scaricano pagina per pagina */
const BASE = GEN.atlas.findIndex(a => !/^(desk|book|bits|groups|thumbs)-/.test(a)), F = GEN.f as Record<string, number[]>, url = (id: string) => './assets/bestiary/' + GEN.atlas[F[id][0]];
let book: Promise<Props> | null = null;
export const loadRegistry = () => (book ??= Props.load('bestiary', { atlas: GEN.atlas.slice(0, BASE), f: Object.fromEntries(Object.entries(F).filter(([, v]) => v[0] < BASE)), t: {} }).catch(e => { book = null; throw e; }));

interface Cell { x: number; y: number; w: number; h: number; to: number }
/** due pagine pronte da mostrare */
interface Made { i: number; L: Container; R: Container; live: { update(dt: number): void; poke(): void }[]; cells: Cell[]; /** la creatura viva, gli appunti che spariscono quando si muove, il bottone */ stage?: Live; notes?: Container; btn?: Container }
interface Turn { leaf: Leaf; dir: number; p: number; wait: number; T: number; tex: Texture[] }
type Zone = { k: 'tab' | 'cell'; i: number } | { k: 'next' | 'prev' | 'poke' | 'fight' | 'close' };
let kept = 0;   // la pagina a cui si era arrivati
const BTN = { x: TX + 118, y: 424, w: 236, h: 52 };   // «Affronta», in fondo alla pagina di destra

export class Registry {
  readonly c = new Container(); on = false;
  private desk = new Container(); private things: [Sprite, number, number][] = []; private lamp = halo(0, 0, 900, 0xffc27a, .16, .7); private book = new Container(); private coverL: Sprite; private coverR: Sprite; private holdL = new Container(); private holdR = new Container(); private tabs: Sprite[] = []; private ribbon: Sprite; private leaves = new Container(); private moth: Sprite; private mothT = 5; private mothA = 0; private mothF = [0, 0, 0, 0]; private bar = new Container(); private shut = new Container(); private ring: Sprite;
  private cur: Made | null = null; private next: Made | null = null; private turns: Turn[] = []; private i = 0; private want: number | null = null; private phase: 'off' | 'in' | 'idle' | 'out' | 'gone' = 'off'; private t = 0; private T = 0; private k = 1; private W = 1920; private lid: Leaf | null = null; private lidTex: Texture[] = [];
  private sel = 0; private drag: { x: number; y: number; p: number; dir: number; id: number; v: number; last: number } | null = null; private goal = 1; private art = new Map<string, { tex: Texture | null; used: number; wait?: ((t: Texture) => void)[] }>(); private clock = 0; private wheelT = 0; private over = false; private pen = new Graphics(); private hot = false; private penN = -1;

  /** `onFight`: che cosa fare quando si vuole affrontare una creatura; senza, il bottone non c'è */
  constructor(private props: Props, private onFight: ((id: string) => void) | null = null) {
    const P = props, S = (n: string, x = 0, y = 0, k = 1) => P.sprite(n, x, y, k); this.desk.addChild(S('desk'));
    for (const [n, x, y, k] of [['mug', -1, -290, 1], ['cards', -1, -14, .72], ['keys', -1, 230, 1], ['rubber', 1, -300, 1], ['specs', 1, 26, .82], ['ink', 1, 318, 1]] as [string, number, number, number][]) { const s = S(n, 0, y, k); this.things.push([s, x, y]); this.desk.addChild(s); }
    this.lamp.position.set(60, -260); this.coverL = this.half('cover', -1); this.coverR = this.half('cover', 1); this.ribbon = S('ribbon', 0, -470); this.ring = S('ring'); this.ring.visible = false; this.leaves.sortableChildren = true; this.moth = S('moth0'); this.moth.visible = false; this.moth.alpha = .2;
    this.tabs = FIRST.map((_, i) => S('tabR' + i, 684, -330 + i * 165)); this.book.addChild(this.coverL, this.coverR, ...this.tabs, this.holdL, this.holdR, this.ribbon, this.leaves); this.c.addChild(this.desk, this.book, this.lamp, this.moth, this.bar, this.shut); this.c.visible = false; this.c.eventMode = 'static';
    this.c.on('pointerdown', e => this.down(e)); this.c.on('pointermove', e => this.move(e)); this.c.on('pointerup', e => this.up(e)); this.c.on('pointerupoutside', e => this.up(e)); this.c.on('pointercancel', () => this.drop()); this.c.on('wheel', e => { if (this.phase === 'idle' && this.wheelT <= 0 && Math.abs(e.deltaY) + Math.abs(e.deltaX) > 4) { this.wheelT = .28; this.go(this.i + Math.sign(e.deltaY || e.deltaX)); } });
  }
  destroy() { this.wipe(); for (const id of this.art.keys()) this.lose(id); this.art.clear(); this.c.destroy({ children: true }); }

  // ------------------------------------------------------------------ aprire e chiudere
  open(at = kept) {
    if (this.on) return; this.on = true; this.W = game.W; this.phase = 'in'; this.t = 0; this.i = clamp(at, 0, SPREADS.length - 1); this.c.visible = true; this.device(); const m = this.cur = this.make(this.i); this.sel = 0; this.holdL.addChild(m.L); this.holdR.addChild(m.R); this.stock(); this.mark();
    // la copertina è un foglio di cartone: davanti il cuoio, dietro la metà di sinistra già aperta
    const f = new Container(), b = new Container(), H = new Rectangle(0, -494, 736, 994); f.addChild(this.props.sprite('front')); this.holdL.removeChild(m.L); b.addChild(this.half('cover', -1), m.L); this.lidTex = [this.shot(f, H), this.shot(b, new Rectangle(-736, -494, 736, 994))]; b.removeChild(m.L); this.holdL.addChild(m.L); f.destroy({ children: true }); b.destroy({ children: true });
    this.lid = new Leaf(this.lidTex[0], this.lidTex[1], 736, 994, 0); this.leaves.addChild(this.lid.c); this.lid.c.y = 3; this.pose(); game.audio.play('whoosh', .35, 0, .7);
  }
  close() { if (!this.on || this.phase === 'out') return; if (this.phase === 'idle') kept = this.i; this.drop(); this.phase = 'out'; this.t = 0; game.audio.play('thud', .5, 0, .8); game.audio.play('paper', .6); }
  private wipe() { this.lid?.destroy(); this.lid = null; this.lidTex.forEach(t => t.destroy(true)); this.lidTex = []; for (const t of this.turns) { t.leaf.destroy(); t.tex.forEach(x => x.destroy(true)); } this.turns = []; for (const m of new Set([this.cur, this.next])) this.bin(m); this.cur = this.next = null; this.want = null; this.drag = null; }
  private bin(m: Made | null) { if (!m) return; m.stage?.free(); m.L.destroy({ children: true }); m.R.destroy({ children: true }); }
  /** apertura: il libro arriva sulla scrivania, scattano i fermagli, la copertina si gira */
  private pose() {
    const calm = game.calm, a = this.phase === 'in' ? ease.out3(clamp(this.t / .3)) : 1, q = this.phase === 'in' ? (calm ? 1 : smooth(clamp((this.t - .36) / .52))) : 1, o = this.phase === 'out' ? clamp(this.t / .2) : 0; this.c.alpha = (this.phase === 'in' ? clamp(this.t / .2) : 1) * (1 - o);
    this.book.position.set(this.W / 2 - 367 * this.k * (1 - q), this.cy + (1 - a) * 420 + o * 90); this.book.rotation = (1 - a) * -.1; this.lid?.set(q); const open = !this.lid || q > .995; this.coverL.visible = this.holdL.visible = open; this.ribbon.visible = open; this.tabs.forEach((s, i) => { s.visible = open || (q > .02 && i > SPREADS[this.i].fam); });
  }
  private get cy() { return game.input.device === 'touch' ? VH / 2 - 3 * this.k : 516; }

  // ------------------------------------------------------------------ comandi
  layout(W: number) {
    this.W = W; const touch = game.input.device === 'touch'; this.k = Math.min(lerp(.95, 1.1, touch ? clamp((game.ui - 1) / .25) : 0), (W - 26) / 1508); this.book.scale.set(this.k); this.desk.position.set(W / 2, VH / 2); this.c.hitArea = new Rectangle(0, 0, W, VH); this.lamp.x = W / 2 + 60;
    const x = Math.max(754 * this.k + 118, W / 2 - 128); for (const [s, side] of this.things) s.x = side * x; this.bar.position.set(W / 2, 1044); const z = touch || W > 1640 ? game.ui : .7; this.shut.position.set(W - 26 * z - 40 * z, 24 * z + 40 * z); this.shut.scale.set(z); this.pose();
  }
  device() {
    this.bar.removeChildren().forEach(c => c.destroy({ children: true })); this.shut.removeChildren().forEach(c => c.destroy({ children: true })); const d = game.input.device, H = BOOK.hints, s = SPREADS[this.i], ix = s.k === 'index' || s.k === 'family';
    if (d !== 'touch') { const l: [Btn[], string][] = ix ? [[['left', 'right', 'up', 'down'], H.move], [['ok'], H.open]] : [[['left', 'right'], H.turn], [['up'], 'e' in s ? H.up : H.index]]; if (s.k === 'family') l.push([['use'], H.index]); l.push([['a1', 'a2'], H.fam]); if ('e' in s) { l.push([['use'], H.poke]); if (this.onFight && fights(s.e.id)) l.push([['ok'], H.fight]); } l.push([['back'], H.close]); const h = hints(l, d, 36, COL.cream); this.bar.addChild(h); h.scale.set(Math.min(1.15, game.ui, (this.W - 40) / (h as any).w)); }
    if (d !== 'pad') { const b = slab(80, 80, { fill: COL.ink, alpha: .92, rim: COL.gold, seed: 12, cut: 12 }); b.position.set(-40, -40); this.shut.addChild(b, new Graphics().poly([-19, -13, -13, -19, 19, 13, 13, 19]).poly([-19, 13, 13, -19, 19, -13, -13, 19]).fill(COL.cream)); }
    if (this.c.visible) this.layout(this.W);
  }
  /** apre la pagina `n`: una sola si gira, molte frusciano via insieme */
  go(n: number) { if (this.phase !== 'idle') return; if (n < 0 || n >= SPREADS.length) { game.audio.play('tick', .5, 0, .6); return; } if (this.turns.length) { this.want = n; return; } if (n !== this.i) this.begin(n); }
  private family(d: number) { const f = this.next ? SPREADS[this.next.i].fam : SPREADS[this.i].fam, at = this.next?.i ?? this.i; if (d < 0 && f > 0 && at > FIRST[f]) this.go(FIRST[f]); else { const n = f + d; if (n < 0) this.go(0); else this.go(n >= FIRST.length ? SPREADS.length - 1 : FIRST[n]); } }
  private keys() {
    const I = game.input; if (I.hit('back') || I.hit('pause')) { this.close(); return; } if (I.hit('a1')) this.family(-1); if (I.hit('a2')) this.family(1); const s = SPREADS[this.i], ix = (s.k === 'index' || s.k === 'family') && !this.turns.length;
    if (ix) { for (const b of ['left', 'right', 'up', 'down'] as Btn[]) if (I.menu(b)) this.step(b); if (s.k === 'family' && I.hit('use')) this.go(1); else if (I.hit('ok') || I.hit('use')) this.go(this.cur!.cells[this.sel].to); return; }
    if (I.menu('right')) this.go((this.next?.i ?? this.i) + 1); if (I.menu('left')) this.go((this.next?.i ?? this.i) - 1); if (I.hit('up')) this.go('e' in s && !this.turns.length ? FIRST[s.fam] : 1); else if (I.hit('ok') && this.cur?.btn) this.fight(); else if (I.hit('ok') || I.hit('use')) this.poke();
  }
  /** fra foto e miniature ci si muove con le frecce; oltre l'ultima si volta pagina */
  private step(b: Btn) {
    const C = this.cur!.cells, a = C[this.sel], ax = a.x + a.w / 2, h = b === 'left' || b === 'right', d = b === 'right' || b === 'down' ? 1 : -1; let best = -1, bd = 1e9; C.forEach((c, i) => { const dx = c.x + c.w / 2 - ax, dy = c.y - a.y, u = (h ? dx : dy) * d, v = Math.abs(h ? dy : dx); if (u < 20 || (h && v > a.h * .74) || (!h && Math.sign(c.x + 1) !== Math.sign(a.x + 1))) return; const k = u + v * 1.4; if (k < bd) { bd = k; best = i; } });
    if (best >= 0) { this.sel = best; game.audio.play('tick', .6); } else if (h) this.go(this.i + d);
  }
  /** si chiude il libro e ci si trova davanti a lei */
  private fight() { const s = SPREADS[this.i]; if (this.turns.length || !('e' in s) || !this.onFight || !this.cur?.btn) return; kept = this.i; game.audio.play('stamp', .8, .2, .8); this.phase = 'gone'; this.onFight(s.e.id); }
  private poke() { const s = SPREADS[this.i], m = this.cur; if (!m?.live.length || this.turns.length) return; m.live.forEach(b => b.poke()); if ('e' in s) game.audio.play(s.e.cry[0], .8, -.2, s.e.cry[1]); else game.audio.play('hush', .5, -.2, .8); }

  // dito o mouse: si tocca, oppure si prende la pagina per il bordo e la si tira
  private zone(e: FederatedPointerEvent): Zone | null {
    const v = this.c.toLocal(e.global); if (Math.hypot(v.x - this.shut.x, v.y - this.shut.y) < 52 * this.shut.scale.x && this.shut.children.length) return { k: 'close' }; const { x, y } = this.book.toLocal(e.global); for (const [i, s] of this.tabs.entries()) if (Math.abs(x - s.x - Math.sign(s.x) * 26) < 40 && Math.abs(y - s.y) < 82) return { k: 'tab', i };
    if (Math.abs(x) > PW + 50 || Math.abs(y) > PH / 2 + 30) return null; const i = this.cur?.cells.findIndex(c => x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h) ?? -1; if (i >= 0) return { k: 'cell', i }; const s = SPREADS[this.i].k; if (this.cur?.btn && Math.abs(x - BTN.x) < BTN.w / 2 + 14 && Math.abs(y - BTN.y) < BTN.h / 2 + 14) return { k: 'fight' }; if ((s === 'index' || s === 'family') && Math.abs(x) < PW - 60) return null; if (x > 0 && (s !== 'boss' || x > 420 || y > 230)) return { k: 'next' }; if (x < -PW + 110 || !this.cur?.live.length) return { k: 'prev' }; return { k: 'poke' };
  }
  private down(e: FederatedPointerEvent) { if (this.phase !== 'idle') { this.t += .2; return; } this.drag = { x: e.global.x / game.scale, y: e.global.y / game.scale, p: 0, dir: 0, id: e.pointerId, v: 0, last: 0 }; }
  private move(e: FederatedPointerEvent) {
    const D = this.drag; if (!D) { const z = this.phase === 'idle' ? this.zone(e) : null; this.c.cursor = z ? 'pointer' : 'default'; this.hot = z?.k === 'fight'; const v = this.book.toLocal(e.global); if (this.cur?.stage && v.x < 0 && v.x > -PW && Math.abs(v.y) < PH / 2) this.cur.stage.see(v.x + 346, v.y - 342); if (z?.k === 'cell' && z.i !== this.sel) { this.sel = z.i; game.audio.play('tick', .3); } return; } if (e.pointerId !== D.id) return; const dx = e.global.x / game.scale - D.x;
    if (!D.dir) { if (Math.abs(dx) < 16 || Math.abs(dx) < Math.abs(e.global.y / game.scale - D.y) || this.turns.length) return; const dir = dx < 0 ? 1 : -1, n = this.i + dir; if (n < 0 || n >= SPREADS.length) { this.drag = null; return; } D.dir = dir; this.begin(n, true); } const p = clamp(-dx * D.dir / (PW * this.k * 1.5)); D.v = lerp(D.v, p - D.last, .5); D.last = D.p = p;
  }
  private up(e: FederatedPointerEvent) {
    const D = this.drag; if (!D || e.pointerId !== D.id) return; if (D.dir) { this.drop(D.p > .3 || D.v > .012); return; } this.drag = null; const z = this.zone(e); if (!z) return; if (z.k === 'close') this.close(); else if (z.k === 'tab') this.go(FIRST[z.i]); else if (z.k === 'cell') { this.sel = z.i; this.go(this.cur!.cells[z.i].to); } else if (z.k === 'poke') this.poke(); else if (z.k === 'fight') this.fight(); else this.go((this.next?.i ?? this.i) + (z.k === 'next' ? 1 : -1));
  }
  private drop(done = false) { const D = this.drag; this.drag = null; if (!D?.dir) return; this.goal = done ? 1 : 0; if (done) game.audio.play('flip', .5, 0, .8); }

  // ------------------------------------------------------------------ voltare pagina
  private shot(c: Container, frame: Rectangle) { return game.app.renderer.generateTexture({ target: c, frame, resolution: clamp(game.scale * game.app.renderer.resolution * this.k, .5, 2), antialias: false }); }
  private pageShot(c: Container, side: number) { return this.shot(c, new Rectangle(side > 0 ? 0 : -PW, -PH / 2, PW, PH)); }
  private begin(to: number, hold = false) {
    const cur = this.cur!, dir = to > this.i ? 1 : -1, n = hold ? 1 : Math.min(5, Math.abs(to - this.i)), nx = this.next = this.make(to); this.goal = 1;
    if (dir > 0) { this.holdR.removeChild(cur.R); this.holdR.addChild(nx.R); } else { this.holdL.removeChild(cur.L); this.holdL.addChild(nx.L); }
    const front = this.pageShot(dir > 0 ? cur.R : nx.R, 1), back = this.pageShot(dir > 0 ? nx.L : cur.L, -1); let fr: Texture | null = null, bk: Texture | null = null; if (n > 1) { const r = new Container(), l = new Container(); r.addChild(this.props.sprite('pageR')); l.addChild(this.props.sprite('pageL')); fr = this.pageShot(r, 1); bk = this.pageShot(l, -1); r.destroy({ children: true }); l.destroy({ children: true }); }
    for (let j = 0; j < n; j++) { const first = j === 0, last = j === n - 1, f = (dir > 0 ? first : last) ? front : fr!, b = (dir > 0 ? last : first) ? back : bk!, leaf = new Leaf(f, b, PW, PH); leaf.set(dir > 0 ? 0 : 1); this.leaves.addChild(leaf.c); this.turns.push({ leaf, dir, p: 0, wait: j * .055, T: n > 1 ? .4 : .5, tex: first ? [...new Set([front, back, ...(n > 1 ? [fr!, bk!] : [])])] : [] }); }
    game.audio.play('flip', .55, dir * .3, .75); if (n > 2) for (let j = 1; j < n; j++) setTimeout(() => { if (this.on) game.audio.play('flip', .35, dir * .2, .8 + j * .05); }, j * 60);
  }
  private turning(dt: number) {
    const rush = this.want !== null ? 2.4 : 1, D = this.drag; let done = true; this.turns.forEach((t, j) => {
      if (D?.dir) { t.p = damp(t.p, D.p, 20, dt); done = false; } else if (t.wait > 0) { t.wait -= dt * rush; done = false; } else { t.p = clamp(t.p + dt / t.T * rush * (this.goal ? 1 : -1.4)); if (t.p !== this.goal) done = false; }
      const p = D?.dir ? t.p : smooth(t.p), q = t.dir > 0 ? p : 1 - p; t.leaf.set(q); t.leaf.c.zIndex = p < .5 ? 100 - j : 200 + j;
    }); if (!done) return;
    const cur = this.cur!, nx = this.next!, dir = this.turns[0].dir, ok = this.goal === 1; for (const t of this.turns) { t.leaf.destroy(); t.tex.forEach(x => x.destroy(true)); } this.turns = []; this.next = null; this.goal = 1;
    if (ok) { if (dir > 0) { this.holdL.removeChild(cur.L); this.holdL.addChild(nx.L); } else { this.holdR.removeChild(cur.R); this.holdR.addChild(nx.R); } this.bin(cur); this.cur = nx; this.spot(nx, this.i); this.i = nx.i; kept = nx.i; this.mark(); this.device(); this.stock(); } else { if (dir > 0) { this.holdR.removeChild(nx.R); this.holdR.addChild(cur.R); } else { this.holdL.removeChild(nx.L); this.holdL.addChild(cur.L); } this.bin(nx); }
    if (this.want !== null) { const w = this.want; this.want = null; if (w !== this.i) this.begin(w); }
  }
  /** dove cade il segno rosso su una pagina di miniature: su quello da cui si arriva, altrimenti sul primo */
  private spot(m: Made, was: number) { this.sel = Math.max(0, SPREADS[m.i].k === 'index' ? SPREADS[was].fam - 1 : m.cells.findIndex(c => c.to === was)); this.penN = -1; }
  /** le linguette delle famiglie già passate stanno a sinistra */
  private mark() { const f = SPREADS[this.i].fam; this.tabs.forEach((s, i) => { const L = i <= f, z = this.props.size((L ? 'tabL' : 'tabR') + i); s.texture = this.props.tex((L ? 'tabL' : 'tabR') + i); s.anchor.set(z.ax, z.ay); s.x = (L ? -1 : 1) * (i === f ? 692 : 684); s.tint = i === f || f < 0 ? 0xffffff : 0xd8cfc6; }); }

  // ------------------------------------------------------------------ disegni: se ne tengono in memoria pochi per volta
  private stock() { for (const d of [0, 1, -1]) { const s = SPREADS[this.i + d]; if (s && 'e' in s) this.fetch(s.e.id); } }
  private fetch(id: string, then?: (t: Texture) => void) {
    const a = this.art.get(id) ?? { tex: null, used: 0 }; a.used = ++this.clock; if (this.art.get(id) === a) { if (a.tex) then?.(a.tex); else if (then) a.wait = [...(a.wait ?? []), then]; return; } this.art.set(id, a); if (then) a.wait = [then];
    Promise.all([loadTexture(url(id), { mip: true }), lives(id) ? holdFoes('registro:' + id, sheetsOf([id])) : null]).then(([t]) => { if (this.c.destroyed || this.art.get(id) !== a) return; a.tex = t; a.wait?.forEach(f => f(t)); a.wait = undefined; }).catch(e => { console.warn(e); if (this.art.get(id) === a) this.art.delete(id); });
    const near = new Set([-1, 0, 1].flatMap(d => [this.i + d, (this.next?.i ?? this.i) + d]).map(n => { const s = SPREADS[n]; return s && 'e' in s ? s.e.id : ''; })); if (this.art.size > KEEP) for (const [k] of [...this.art].filter(([k, v]) => k !== id && v.tex && !near.has(k)).sort((p, q) => p[1].used - q[1].used).slice(0, this.art.size - KEEP)) { this.art.delete(k); this.lose(k); }
  }
  private lose(id: string) { dropTexture(url(id)); if (lives(id)) dropFoes('registro:' + id); }
  /** metà di un pezzo, tagliato sull'appoggio */
  private half(n: string, side: number) { const f = F[n], src = this.props.tex(n), fr = side < 0 ? new Rectangle(f[1], f[2], f[5], f[4]) : new Rectangle(f[1] + f[5], f[2], f[3] - f[5], f[4]), s = new Sprite(new Texture({ source: src.source, frame: fr })); s.anchor.set(side < 0 ? 1 : 0, f[6] / f[4]); s.scale.set(1 / f[7]); return s; }

  // ------------------------------------------------------------------ le pagine
  /** scrive appoggiandosi alle righe del foglio: `i` è la riga, `n` quante ne occupa */
  private write(c: Container, s: string, x: number, i: number, o: TxtOpts = {}) { const t = txt(s, { size: 34, color: INK, lh: LINE, ...o }), f = CanvasTextMetrics.measureText('Ag', t.style as TextStyle).fontProperties, up = f.ascent + Math.max(0, (LINE - f.fontSize) / 2); t.position.set(x, rule(i) - up - 7); c.addChild(t); return t; }
  private rows(s: string, wrap: number, o: TxtOpts) { const t = txt(s, { size: 34, lh: LINE, wrap, ...o }), n = CanvasTextMetrics.measureText(s, t.style as TextStyle).lines.length; t.destroy(); return n; }
  private fit(t: Text, w: number) { if (t.width > w) t.scale.set(w / t.width); return t; }
  private put(c: Container, n: string, x: number, y: number, k = 1, r = 0) { const s = this.props.sprite(n, x, y, k); s.rotation = r; c.addChild(s); return s; }
  private head(c: Container, side: number, l: string, r: string) { const x0 = side > 0 ? TX : -PW + 48, x1 = side > 0 ? TX + TW : -48, o = { size: 26, bold: true, color: WINE, spacing: 2 }, a = txt(l, { ...o, anchor: [0, .5] }), b = txt(r, { ...o, anchor: [1, .5] }); a.position.set(x0, -427); b.position.set(x1, -427); c.addChild(a, b); }
  private folio(m: Made) { for (const f of m.notes ? [1] : [-1, 1]) { const t = txt(String(m.i * 2 + (f > 0 ? 1 : 0)), { size: 27, color: SEPIA, anchor: [f > 0 ? 1 : 0, .5] }); t.position.set(f > 0 ? PW - 62 : -PW + 44, 430); (f > 0 ? m.R : m.L).addChild(t); } }
  private button(m: Made) { const c = m.btn = new Container(), t = txt(BOOK.fight, { size: 33, bold: true, color: 0xf6ead6, spacing: 1, anchor: [.5, .5] }), b = slab(BTN.w, BTN.h, { fill: WINE, alpha: 1, rim: 0xd9a878, seed: 21, cut: 9 }); b.position.set(-BTN.w / 2, -BTN.h / 2); c.addChild(b, t); c.position.set(BTN.x, BTN.y); m.R.addChild(c); }
  private fangs(c: Container, x: number, y: number, n: number, k = 1) { for (let i = 0; i < 5; i++) this.put(c, i < n ? 'fang1' : 'fang0', x + i * 36 * k, y, k); }
  private stampAt(c: Container, e: Entry, x: number, y: number, k = 1) { const i = ROLES.indexOf(e.role), w = this.props.size('role' + i).w; this.put(c, 'role' + i, x - w * k / 2, y, k, -.055); }
  /** il disegno entra quando arriva: di solito è già pronto, perché si caricano sempre le pagine vicine */
  private draw(m: Made, id: string, where: [Container, number][], x: number, y: number, k: number) {
    if (!F[id]) { console.warn(`Registro: manca il disegno «${id}» (npm run art:bestiary)`); return; }
    const add = (t: Texture, soft: boolean) => where.forEach(([c, part]) => { if (c.destroyed) return; const b = new Boil(t, F[id], part, part ? 1.8 : 1.25), g = new Container(); g.position.set(x, y); g.scale.set(k); g.addChild(b.c); if (soft) { g.alpha = 0; (b as any).fade = g; } c.addChildAt(g, 1); m.live.push(b); });
    let now = true; this.fetch(id, t => add(t, !now)); now = false;
  }
  /** la pagina di chi ci abita: sotto lo sfondo disegnato, in mezzo lei, sopra gli appunti rossi */
  private stage(m: Made, id: string) {
    const g = new Container(), notes = new Container(); g.position.set(-346, 342); m.L.addChild(g); m.notes = notes; let now = true;
    this.fetch(id, t => { if (m.L.destroyed) return; const b = new Boil(t, F[id], 0, .9), n = F['n_' + id] ? new Boil(t, F['n_' + id], 0, 1.1) : null, v = m.stage = new Live(id); g.addChild(b.c, v.c, notes); if (n) { notes.addChild(n.c); m.live.push(n); } m.live.push(b, v); if (!now) { g.alpha = 0; (b as any).fade = g; } }); now = false;
  }
  private make(i: number): Made {
    const s = SPREADS[i], m: Made = { i, L: new Container(), R: new Container(), live: [], cells: [] }; m.L.addChild(this.props.sprite('pageL')); m.R.addChild(this.props.sprite(s.k === 'index' || s.k === 'family' || s.k === 'boss' ? 'pageP' : 'pageR')); const own = (n: string, y: number, k: number) => { const b = new Boil(this.props.tex(n), F[n]), g = new Container(); g.position.set(-342, y); g.scale.set(k); g.addChild(b.c); m.L.addChild(g); m.live.push(b); };
    if (s.k === 'intro') { own('frontis', -2, 1); this.intro(m.R); } else if (s.k === 'index') this.index(m); else if (s.k === 'family') this.family_(m, s.fam - 1); else if (s.k === 'blank') { own('blank', -4, 1); this.text(m.R, { ...BOOK.blank, where: '', hit: '', weak: '', danger: 0 } as unknown as Entry, '', ''); } else if (s.k === 'boss') this.boss(m, s.e, s.fam, s.n); else if ('e' in s) { if (lives(s.e.id)) this.stage(m, s.e.id); else this.draw(m, s.e.id, [[m.L, 0]], -346, 342, .95); this.text(m.R, s.e, `${BOOK.labels.family} ${ROMAN[s.fam]} · ${FAMILIES[s.fam - 1].name}`.toUpperCase(), 'N. ' + String(s.n).padStart(2, '0')); if (this.onFight && fights(s.e.id)) this.button(m); }
    if (s.k !== 'intro') this.folio(m); return m;
  }
  private text(c: Container, e: Entry, fam: string, num: string) {
    this.head(c, 1, fam, num); const n = this.fit(txt(e.name, { font: GOTH, size: 92, color: INK, anchor: [0, .5] }), e.alfa ? TW - 112 : TW); n.position.set(TX, -346); c.addChild(n); if (e.alfa) this.put(c, 'seal', TX + TW - 44, -346, .92, .1); this.write(c, e.kind, TX, 0, { size: 33, italic: true, color: SEPIA });
    let i = 2; if (e.danger) { const l = txt(BOOK.labels.danger.toUpperCase(), { size: 25, bold: true, color: WINE, spacing: 1, anchor: [0, .5] }); l.position.set(TX, -207); c.addChild(l); this.fangs(c, TX + l.width + 26, -229, e.danger); this.stampAt(c, e, TX + TW, -208); i = 3; }
    // il corpo più grande che ci sta: sul telefono si parte da più in alto
    const blocks = (z: number): [string, string, number, TxtOpts][] => [['where', e.where, 78, { size: z }], ['', e.text, 0, { size: z }], ['ico0', e.hit, 56, { size: z }], ['ico2', e.trick ?? '', 56, { size: z }], ['ico1', e.weak, 56, { size: z }], ['note', e.note, 0, { size: 44, font: HAND, color: PEN }]].filter(b => b[1]) as [string, string, number, TxtOpts][];
    let need = 99, list: ReturnType<typeof blocks> = [], tall: number[] = []; for (const q of game.ui > 1.2 ? [40, 38, 36, 34, 32] : [36, 34, 32]) { list = blocks(q); tall = list.map(([, s, ind, o]) => this.rows(s, TW - ind, o)); need = tall.reduce((a, b) => a + b, 0); if (need <= LAST - i + 1) break; } this.over ||= need > LAST - i + 1;
    // le righe che avanzano diventano respiro: prima dell'appunto, poi degli attacchi, poi del testo
    let free = LAST - i + 1 - need; const give = new Set<string>(); for (const k of ['note', 'ico0', '', 'ico1', 'ico2']) if (free > 0 && list.some((b, j) => b[0] === k && j > 0)) { give.add(k); free--; }
    list.forEach(([k, s, ind, o], j) => { if (give.has(k) && j > 0) i++; if (k === 'where') this.write(c, BOOK.labels.where, TX, i, { size: 30, bold: true, color: WINE }); else if (k.startsWith('ico')) this.put(c, k, TX + 20, rule(i) - 17, .68); const t = this.write(c, s, TX + ind, i, { ...o, wrap: TW - ind }); if (k === 'note') { t.rotation = -.012; t.y += 4; } i += tall[j]; });
  }
  private boss(m: Made, e: Entry, fam: number, num: number) {
    const L = m.L, R = m.R, x0 = -PW + 48; this.draw(m, e.id, [[L, -1], [R, 1]], 0, 234, .63); this.head(L, -1, `${BOOK.labels.family} ${ROMAN[fam]} · ${FAMILIES[fam - 1].name}`.toUpperCase(), ''); this.head(R, 1, '', 'N. ' + String(num).padStart(2, '0'));
    const n = this.fit(txt(e.name, { font: GOTH, size: 104, color: INK, anchor: [0, .5] }), 560); n.position.set(x0, -352); L.addChild(n); const kd = txt(`${e.kind},\n${e.where}`, { size: 32, italic: true, color: SEPIA, anchor: [0, .5], lh: 36 }); kd.position.set(x0, -262); L.addChild(kd); this.fangs(R, TX + TW - 160, -386, e.danger); this.stampAt(R, e, TX + TW - 200, -362, 1.15); const nt = txt(e.note, { size: 43, font: HAND, color: PEN, wrap: 236, lh: 42, align: 'right', anchor: [1, .5] }); nt.rotation = .02; nt.position.set(TX + TW + 8, -230); R.addChild(nt);
    const z = game.ui > 1.2 ? 35 : 33; this.write(L, e.text, x0, 13, { size: z, wrap: PW - 104 }); let i = 13; for (const [k, s] of [['ico0', e.hit], ['ico1', e.weak]]) { this.put(R, k, TX + 20, rule(i) - 17, .68); this.write(R, s, TX + 56, i, { size: z, wrap: TW - 60 }); i += this.rows(s, TW - 60, { size: z }); } this.over ||= i > 17 || this.rows(e.text, PW - 104, { size: z }) > 4;
  }
  private intro(c: Container) {
    const [a, b] = BOOK.title.split('\n'), T = (s: string, y: number, z: number) => { const t = txt(s, { font: GOTH, size: z, color: INK, anchor: [0, .5] }); t.position.set(TX - 3, y); c.addChild(t); }; T(a, -357, 108); T(b, -289, 68); this.head(c, 1, BOOK.head[0], BOOK.head[1]); this.write(c, BOOK.sub, TX, 1, { size: 32, italic: true, color: SEPIA }); const z = 34; let i = 3; this.write(c, BOOK.intro, TX, i, { size: z, wrap: TW }); i += this.rows(BOOK.intro, TW, { size: z }) + 1;
    BOOK.legend.forEach((s, j) => { const x = TX + (j % 2 ? 300 : 0); if (!j) this.put(c, 'fang1', x + 20, rule(i) - 34, .8); else if (j < 4) this.put(c, 'ico' + (j - 1), x + 20, rule(i) - 17, .68); else this.put(c, 'seal', x + 20, rule(i) - 18, .4); this.fit(this.write(c, s, x + 50, i, { size: 31, italic: true }), j === 4 ? TW - 50 : 240); if (j % 2 || j === 4) i++; }); i++; this.write(c, BOOK.rule, TX, i, { size: z, wrap: TW }); i += this.rows(BOOK.rule, TW, { size: z });
    const t = this.write(c, BOOK.sign, TX, i, { size: 44, font: HAND, color: PEN }), u = this.write(c, BOOK.by, TX + 330, i + 2, { size: 48, font: HAND, color: INK }); t.rotation = -.014; t.y += 12; u.rotation = -.05; this.over ||= i + 2 > 16;
  }
  /** quattro foto di classe: si riconosce chi c'è, si tocca e si va dalla famiglia */
  private index(m: Made) {
    const t = txt(BOOK.index, { font: GOTH, size: 104, color: INK, anchor: [0, .5] }); t.position.set(-PW + 46, -388); m.L.addChild(t); this.put(m.L, 'flourish', -PW + 452, -380, .7);
    FAMILIES.forEach((f, k) => {
      const c = k < 2 ? m.L : m.R, x = k < 2 ? -346 : 346, y = [-184, 176, -284, 76][k], g = this.put(c, 'group' + k, x, y, 1, [-.008, .01, .009, -.007][k]); g.zIndex = 0; this.pose_(c, f, x, y);
      const a = txt(`${ROMAN[k + 1]}. ${f.name}`, { font: GOTH, size: 50, color: WINE, anchor: [0, .5] }), b = this.fit(txt(f.tag, { size: 28, italic: true, color: SEPIA, anchor: [0, .5] }), 262), p = txt(String(FIRST[k + 1] * 2), { size: 30, bold: true, color: WINE, anchor: [1, .5] }); a.position.set(x - 296, y + 176); b.position.set(x - 296 + a.width + 14, y + 181); p.position.set(x + 296, y + 179); c.addChild(a, b, p);
      m.cells.push({ x: x - 302, y: y - 148, w: 604, h: 350, to: FIRST[k + 1] });
    }); const p = txt(BOOK.pick, { size: 46, font: HAND, color: PEN, lh: 42 }); p.rotation = -.03; p.position.set(96, 300); m.R.addChild(p);
  }
  /** in posa: i più alti dietro, gli altri davanti, spalla contro spalla */
  private pose_(c: Container, f: typeof FAMILIES[number], x: number, y: number) {
    const all = f.list.filter(e => F['t_' + e.id]).map((e, i) => { const z = this.props.size('t_' + e.id); return { n: 't_' + e.id, i, w: z.w, h: z.h }; }), back = new Set([...all].sort((a, b) => b.h - a.h || a.w - b.w).slice(0, Math.floor(all.length / 2)));
    for (const [row, floor, wide] of [[all.filter(o => back.has(o)), 28, 520], [all.filter(o => !back.has(o)), 118, 548]] as [typeof all, number, number][]) { const sum = row.reduce((n, o) => n + o.w, 0), k = Math.min(.92, wide * 1.26 / sum), gap = (wide - sum * k) / Math.max(1, row.length - 1); let u = x - wide / 2 + (gap > 0 ? gap / 2 : 0); const step = gap > 0 ? (wide - sum * k - gap) / Math.max(1, row.length - 1) : gap; for (const o of row) { this.put(c, o.n, u + o.w * k / 2, y + floor + (o.i % 3) * 2, k); u += o.w * k + step; } }
  }
  /** apertura di una famiglia: chi sono e tutte le miniature, a cavallo delle due pagine */
  private family_(m: Made, k: number) {
    const f = FAMILIES[k], L = m.L, x0 = -PW + 46, [z, cols, rows] = [[1, 4, 3], [1.16, 3, 2], [1.16, 3, 2], [1.42, 2, 2]][k] ?? [1, 4, 3], cw = 149 * z, ch = 190 * z, u0 = (588 - cw * cols) / 2; this.head(m.R, 1, '', ''); const a = txt(ROMAN[k + 1] + '.', { font: GOTH, size: 104, color: WINE, anchor: [0, .5] }), n = txt(f.name, { font: GOTH, size: 104, color: INK, anchor: [0, .5] }); a.position.set(x0, -384); n.position.set(x0 + a.width + 18, -384); L.addChild(a, n);
    const tag = txt(`${f.list.length} ${BOOK.labels.here}, ${f.tag}`, { size: 31, italic: true, color: SEPIA, anchor: [0, .5] }), t = txt(f.text, { size: 33, color: INK, wrap: 584, lh: 40 }); tag.position.set(x0, -314); t.position.set(x0, -286); L.addChild(this.fit(tag, 584), t); let side = -1, u = 0, v = 0; const top = [-286 + t.height + 22, -412];
    const next = (w: number) => { if (u + w > cols) { u = 0; v++; } if (side < 0 && v >= rows) { side = 1; u = v = 0; } const X = (side < 0 ? x0 : 46) + u0 + u * cw, Y = top[side < 0 ? 0 : 1] + v * ch; u += w; return { x: X, y: Y, w: w * cw, h: ch, c: side < 0 ? L : m.R }; }, name = (s: string, o: ReturnType<typeof next>) => { const l = txt(s, { size: 25 * Math.min(1.12, z), bold: true, color: INK, align: 'center', lh: 24 * Math.min(1.12, z), anchor: [.5, 0] }); if (l.width > o.w + 4) l.scale.set((o.w + 4) / l.width); l.position.set(o.x + o.w / 2, o.y + 125 * z); o.c.addChild(l); };
    for (const e of f.list) { const o = next(e.role === 'boss' ? 2 : 1), X = o.x + o.w / 2; if (F['t_' + e.id]) this.put(o.c, 't_' + e.id, X, o.y + 122 * z, (e.role === 'boss' ? .97 : 1) * z * .97); name(e.short ?? e.name, o); if (e.alfa) this.put(o.c, 'seal', o.x + 24 * z, o.y + 26 * z, .4 * z, -.1); if (fresh(e)) this.put(o.c, 'fresh', o.x + o.w - 20 * z, o.y + 4 * z, .72 * z, .06); m.cells.push({ x: o.x, y: o.y, w: o.w, h: o.h, to: pageOf(e) }); }
    // fra le leggende c'è posto per la prossima
    if (k === FAMILIES.length - 1 && u < cols) { const o = next(1), q = txt('?', { font: GOTH, size: 150, color: 0x7d6f78, anchor: [.5, .5] }); q.alpha = .75; q.position.set(o.x + o.w / 2, o.y + 68 * z); o.c.addChild(q); name(BOOK.blank.name, o); m.cells.push({ x: o.x, y: o.y, w: o.w, h: o.h, to: SPREADS.length - 1 }); }
    const y = top[1] + (v + 1) * ch + 26, p = txt(f.pen, { size: 45, font: HAND, color: PEN, lh: 41, wrap: 560 }); p.rotation = -.025; p.position.set(70, Math.min(y + 14, 404 - p.height)); m.R.addChild(p); this.over ||= p.y < top[1] + (v + 1) * ch - 14;
  }

  // ------------------------------------------------------------------ ciclo
  update(dt: number) {
    if (this.phase === 'off' || this.phase === 'gone') return; this.T += dt; this.wheelT -= dt; if (this.phase !== 'idle') { const t0 = this.t; this.t += dt * (this.phase === 'in' && ['ok', 'use', 'back', 'left', 'right'].some(b => game.input.hit(b as Btn)) ? 9 : 1); const past = (v: number) => t0 < v && this.t >= v; if (this.phase === 'in') { if (past(.24)) game.audio.play('thud', .6, 0, .7); if (past(.38)) { game.audio.play('clink', .5, .2, .8); game.audio.play('paper', .7); } if (past(.86)) game.audio.play('thud', .35, -.3, 1); if (this.t > .9) { this.phase = 'idle'; this.pose(); this.lid?.destroy(); this.lid = null; this.lidTex.forEach(t => t.destroy(true)); this.lidTex = []; } } else if (this.t > .2) { this.wipe(); this.phase = 'off'; this.on = false; this.c.visible = false; game.input.eat(); return; } this.pose(); game.input.eat(); }
    else { this.keys(); game.input.eat(); if (this.turns.length) this.turning(dt); }
    for (const m of [this.cur, this.next]) for (const b of m?.live ?? []) { b.update(dt); const f = (b as any).fade as Container | undefined; if (f && !f.destroyed && f.alpha < 1) f.alpha = Math.min(1, f.alpha + dt / .22); }
    for (const m of [this.cur, this.next]) if (m) { if (m.notes && m.stage) m.notes.alpha = damp(m.notes.alpha, m.stage.close ? 1 : 0, 7, dt); if (m.btn) { const on = this.hot && m === this.cur && !this.turns.length; m.btn.scale.set(damp(m.btn.scale.x, on ? 1.06 : 1, 14, dt)); m.btn.tint = on ? 0xffffff : 0xf0e6da; } }
    this.mark_(dt);
    const wide = SPREADS[this.next?.i ?? this.i].k === 'boss'; this.ribbon.alpha = damp(this.ribbon.alpha, wide ? 0 : 1, 14, dt); this.ribbon.y = damp(this.ribbon.y, wide ? -640 : -470, 12, dt);
    this.lamp.alpha = .15 + .025 * noise1(this.T * 2.3, 4) + .012 * noise1(this.T * 9, 7); this.flutter(dt);
  }
  /** quello su cui si è: un cerchio a penna attorno alla miniatura, un riquadro attorno alla foto. Ricalcato cinque volte al secondo */
  private mark_(_: number) {
    const k = SPREADS[this.i].k, on = this.phase === 'idle' && (k === 'index' || k === 'family') && !this.turns.length && game.input.device !== 'touch' && !!this.cur; this.ring.visible = on && k === 'family'; this.pen.visible = on && k === 'index'; if (!on) return; const c = this.cur!.cells[this.sel], to = c.x < 0 ? this.holdL : this.holdR, o = k === 'index' ? this.pen : this.ring; if (o.parent !== to) to.addChild(o); const n = Math.floor(this.T * 5);
    if (k === 'family') { const z = this.props.size('ring').s, q = c.h / 190, w = c.w / q / 149; this.ring.position.set(c.x + c.w / 2, c.y + 64 * q); this.ring.scale.set((w > 1 ? 1.72 : .86) * q / z * (1 + .02 * Math.sin(this.T * 5)), .82 * q / z); this.ring.rotation = n % 2 ? .02 : -.02; return; }
    if (n === this.penN) return; this.penN = n; const g = this.pen.clear(); g.position.set(c.x + c.w / 2, c.y + 150); for (const r of [0, 1]) { const P: [number, number][] = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [-.8, -1]]; P.forEach(([a, b], i) => { const x = a * (306 + r * 4) + 5 * noise1(i * 2.3 + (n % 3) * 7 + r * 11, 3), y = b * (145 + r * 3) - 2 + 4 * noise1(i * 1.7 + (n % 3) * 5 + r * 13, 8); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); } g.stroke({ width: 5, color: PEN, alpha: .85, cap: 'round', join: 'round' });
  }
  /** ogni tanto una falena gira attorno alla lampada: di lei si vede solo l'ombra */
  private flutter(dt: number) { this.mothT -= dt; if (this.mothT <= 0 && !this.moth.visible) { const s = Math.random() < .5 ? -1 : 1; this.mothF = [this.W / 2 + s * (this.W / 2 + 90), 200 + Math.random() * 600, this.W / 2 - s * (this.W / 2 + 90), 120 + Math.random() * 700]; this.mothA = 0; this.moth.visible = !game.calm; if (game.calm) this.mothT = 99; } if (!this.moth.visible) return; this.mothA += dt / 4.2; const a = this.mothA, [x0, y0, x1, y1] = this.mothF, x = lerp(x0, x1, a) + 90 * noise1(a * 9, 2), y = lerp(y0, y1, a) - 130 * Math.sin(Math.PI * a) + 90 * noise1(a * 11, 5), n = 'moth' + [0, 1, 2, 1][Math.floor(this.T * 15) % 4]; this.moth.rotation = Math.atan2(y - this.moth.y, x - this.moth.x) + Math.PI / 2; this.moth.position.set(x, y); this.moth.texture = this.props.tex(n); const z = this.props.size(n); this.moth.anchor.set(z.ax, z.ay); this.moth.scale.set(1.5 / z.s); if (a >= 1) { this.moth.visible = false; this.mothT = 9 + Math.random() * 12; } }
  /** usati dai test */
  get info() { const s = SPREADS[this.i]; return { on: this.on, phase: this.phase, i: this.i, n: SPREADS.length, busy: this.turns.length > 0, over: this.over, drawn: this.cur?.live.length ?? 0, id: 'e' in s ? s.e.id : s.k, kept: this.art.size, sel: this.sel, cells: this.cur?.cells.length ?? 0, fight: !!this.cur?.btn, stage: this.cur?.stage ? { close: this.cur.stage.close, T: this.cur.stage.T, notes: this.cur.notes?.alpha ?? 0 } : null }; }
}
