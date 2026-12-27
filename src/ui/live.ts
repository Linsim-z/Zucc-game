import { Container, Graphics, Text } from 'pixi.js';
import type { Actor, Level } from '../characters/actor';
import { Arena } from '../combat/arena';
import type { Foe } from '../combat/foe';
import { Cast, type Kit, type Skill } from '../combat/kit';
import { game } from '../engine/app';
import { clamp, damp, ease, lerp, noise1, smooth } from '../engine/math';
import { FOES } from '../foes';
import { ACTS, FRAMES, type Frame } from './live.acts';
import { HAND, txt } from './ui';

/**
 * PAGINA VIVA. Sulla pagina di sinistra del Registro non c'è un disegno: c'è la creatura vera, quella che si incontra nei
 * piani, in una piccola arena grande quanto il foglio. Prima si fa vedere da vicino, poi arriva l'OMINO: la Portineria lo
 * disegna con la penna rossa e gli fa provare addosso ogni attacco, il trucco e il punto debole. Che cosa succede, e le
 * didascalie, stanno in live.acts.ts. L'origine è il punto di terra al centro della pagina; le misure sono quelle del libro.
 */
export const PEN = 0x8a2f2c; const G = 880, HOME = 1000, STEP = 1 / 120, HW = 326, UP = 790, DOWN = 104;
export type Act = Generator<number | (() => boolean), void, void>;

// ==================================================================== l'omino a penna
/** Sta al posto di chi si comanda: ha quello che le creature vanno a cercare (dove si trova, se salta, se scatta) e poco altro. */
export class Pen {
  readonly view = new Container(); readonly infront = new Container(); private g = new Graphics();
  x = HOME; y = G; vx = 0; vy = 0; facing = 1; grounded = true; dashing = false; doing: unknown = null; drag = 1;
  /** dove vuole andare, a che passo; `eyes` = dove guarda (nullo = dove cammina) */ goal: number | null = null; pace = 270; eyes: number | null = null;
  private act: '' | 'hit' | 'toss' | 'ouch' | 'out' = ''; private at = 0; private ph = 0; private t = 0; private f = -1; private push = 0; private dashT = 0; private q: Record<string, number> = {};
  constructor() { this.view.addChild(this.g, this.infront); }
  kick() {} flinch(d: number) { this.act = 'ouch'; this.at = 0; this.push = d; }
  jump(v = 850) { if (this.grounded) { this.vy = -v; this.grounded = false; } }
  dash() { this.dashT = .2; this.dashing = true; }
  swing() { this.act = 'hit'; this.at = 0; } throw() { this.act = 'toss'; this.at = 0; } drop() { this.act = 'out'; this.at = 0; }
  get idle() { return this.goal === null || Math.abs(this.goal - this.x) < 12; }
  step(dt: number, k: Cast | null, b: [number, number]) {
    this.t += dt; this.at += dt; if (this.act && this.act !== 'out' && this.at > (this.act === 'ouch' ? .42 : .34)) this.act = ''; if (this.dashT > 0 && (this.dashT -= dt) <= 0) this.dashing = false;
    if (k) { if (k.vx !== null) this.vx = k.vx; if (k.vy !== null) { this.vy = k.vy; this.grounded = false; } else this.vy += 2600 * k.grav * dt; }
    else { const d = this.goal === null ? 0 : this.goal - this.x, v = this.dashT > 0 ? this.facing * 1050 : this.act === 'ouch' ? this.vx : Math.abs(d) < 8 ? 0 : clamp(d * 9, -this.pace, this.pace) * this.drag; this.vx = damp(this.vx, v, this.grounded ? 16 : 5, dt); this.vy += 2600 * dt; if (this.act !== 'ouch' && this.dashT <= 0) { if (this.eyes !== null) { if (Math.abs(this.eyes - this.x) > 14) this.facing = Math.sign(this.eyes - this.x); } else if (Math.abs(this.vx) > 30) this.facing = Math.sign(this.vx); } }
    this.x = clamp(this.x + this.vx * dt, b[0] + 20, b[1] - 20); this.y += this.vy * dt; if (this.y >= G) { this.y = G; this.vy = 0; this.grounded = true; } else this.grounded = false; this.ph += Math.abs(this.vx) * dt / 118;
  }
  private s(n: string, to: number, dt: number, k = 20) { return (this.q[n] = damp(this.q[n] ?? to, to, k, dt)); }
  /** dodici disegni al secondo, ognuno ricalcato a mano sul precedente */
  draw(dt: number, held: boolean) {
    this.view.position.set(this.x, this.y); const f = this.facing, w = Math.sin(this.ph * 6.283), v = Math.cos(this.ph * 6.283), run = clamp(Math.abs(this.vx) / 200) * (this.grounded ? 1 : 0), air = this.grounded ? 0 : 1, up = this.vy < 0, a = this.at, S = (n: string, to: number, k?: number) => this.s(n, to, dt, k), T = this.t;
    let hx = 0, hy = -80 + 3 * Math.abs(w) * run + 1.6 * Math.sin(T * 2.4), le = .16 * run * Math.sign(this.vx * f || 1) + .02 * Math.sin(T * 1.7), nx = 22 * w * run + 13 * (1 - run), ny = -Math.max(0, -v) * 26 * run, bx = -22 * w * run - 14 * (1 - run), by = -Math.max(0, v) * 26 * run, ax = 16 - 30 * w * run, ay = 56 - 12 * run, cx = -14 + 30 * w * run, cy = 57 - 12 * run, hd = 0;
    if (air) { hy = -84; nx = up ? 20 : 16; ny = up ? -34 : -8; bx = up ? -14 : -24; by = up ? -8 : -24; ax = 40; ay = up ? -18 : -34; cx = -40; cy = up ? 6 : -30; le = up ? .1 : -.05; }
    if (this.dashing) { le = .75; hy = -70; nx = -46; ny = -22; bx = -62; by = -10; ax = 44; ay = 18; cx = -40; cy = 6; }
    if (this.act === 'hit') { const u = clamp(a / .1), o = smooth((a - .2) / .14); le = lerp(-.24, .34, ease.out3(u)) * (1 - o); ax = lerp(-34, 64, ease.out4(u)) * (1 - o) + 16 * o; ay = lerp(18, 2, u) * (1 - o) + 56 * o; cx = -30; cy = 22; nx = 30; bx = -30; hx = 10 * u * (1 - o); }
    if (this.act === 'toss') { const u = clamp(a / .13), o = smooth((a - .2) / .14); le = lerp(-.3, .3, ease.out3(u)) * (1 - o); ax = lerp(-40, 52, ease.out3(u)); ay = lerp(-46, 14, u) * (1 - o) + 50 * o; cx = 24; cy = 30; nx = 24; bx = -26; }
    if (this.act === 'ouch') { const u = clamp(a / .42), k = 1 - u * u, d = -this.push * f; le = -.5 * k * d; ax = 40; ay = -10 + 30 * u; cx = -40; cy = -4 + 30 * u; hd = -.5 * k * d; nx = 26; ny = -16 * k; hy = -76; }
    if (held) { const o = Math.sin(T * 19), p = Math.sin(T * 13 + 1); hy = -86; le = .14 * p; ax = 26 + 14 * o; ay = -44 - 8 * p; cx = -26 + 14 * p; cy = -46 + 8 * o; nx = 18 + 20 * o; ny = -26 - 12 * p; bx = -18 - 18 * p; by = -20 + 12 * o; hd = .2 * o; }
    if (this.act === 'out') { const u = smooth(clamp(a / .3)); hy = lerp(-80, -13, u); le = lerp(0, -1.45, u); hx = 0; nx = 62 * u; ny = -4 * u; bx = 50 * u; by = -2; ax = lerp(16, -30, u); ay = lerp(56, 34, u); cx = lerp(-14, 34, u); cy = lerp(57, 30, u); hd = 0; }
    hx = S('hx', hx); hy = S('hy', hy, 24); le = S('le', le); nx = S('nx', nx, 26); ny = S('ny', ny, 26); bx = S('bx', bx, 26); by = S('by', by, 26); ax = S('ax', ax, 26); ay = S('ay', ay, 26); cx = S('cx', cx, 26); cy = S('cy', cy, 26); hd = S('hd', hd);
    const n = Math.floor(T * 12); if (n === this.f && !game.calm) return; this.f = n; const g = this.g.clear(), W = (i: number) => 1.5 * noise1(n * 3.7 + i * 1.9, i), si = Math.sin(le), co = Math.cos(le), at = (x: number, y: number): [number, number] => [hx + x * co - y * si, hy + x * si + y * co], X = (p: [number, number], i: number): [number, number] => [(p[0] + W(i)) * f, p[1] + W(i + 9)];
    const mid = (a0: [number, number], b0: [number, number], l: number, bend: number): [number, number] => { const dx = b0[0] - a0[0], dy = b0[1] - a0[1], d = Math.min(Math.hypot(dx, dy) || 1, l * 2 - .5), h = Math.sqrt(Math.max(0, l * l - d * d / 4)), D = Math.hypot(dx, dy) || 1; return [a0[0] + dx / D * d / 2 - dy / D * h * bend, a0[1] + dy / D * d / 2 + dx / D * h * bend]; };
    const hip = at(0, 0), nk = at(0, -60), sh = at(0, -52), c = at(Math.sin(hd) * 24, -60 - 24 * Math.cos(hd)), r = 21, line = (P: [number, number][], o = 0) => { const Q = P.map((p, i) => X(p, o + i)); g.moveTo(...Q[0]); for (let i = 1; i < Q.length - 1; i++) { const m: [number, number] = i === Q.length - 2 ? Q[i + 1] : [(Q[i][0] + Q[i + 1][0]) / 2, (Q[i][1] + Q[i + 1][1]) / 2]; g.quadraticCurveTo(...Q[i], ...m); } if (Q.length === 2) g.lineTo(...Q[1]); }, ink = (w: number, al: number) => g.stroke({ width: w, color: PEN, alpha: al, cap: 'round', join: 'round' });
    const foot = (x: number, y: number): [number, number] => [x, y], arm = (x: number, y: number): [number, number] => [sh[0] + x, sh[1] + y], fa = foot(bx, by), na = foot(nx, ny), hb = arm(cx, cy), ha = arm(ax, ay), out = this.act === 'out';
    line([sh, mid(sh, hb, 33, 1), hb], 20); line([hip, mid(hip, fa, 42, -1), fa, [fa[0] + 12, fa[1] + 1]], 30); ink(5.4, .72); line([hip, at(-3, -30), nk], 1); line([hip, mid(hip, na, 42, -1), na, [na[0] + 13, na[1] + 1]], 5); line([sh, mid(sh, ha, 33, 1), ha], 12); ink(6.6, .95);
    const [px, py] = X(c, 40); g.moveTo(px + r, py); for (let i = 1; i <= 15; i++) { const u = i / 14 * 6.283, R = r + 1.3 * noise1(n * 2.1 + i * .8, 5); g.lineTo(px + Math.cos(u) * R, py + Math.sin(u) * R * 1.04); } ink(6, .95); const E = (x: number) => { const X0 = px + x * f; if (this.act === 'ouch' || held || out) { g.moveTo(X0 - 3.4, py - 6).lineTo(X0 + 3.4, py + 1).moveTo(X0 + 3.4, py - 6).lineTo(X0 - 3.4, py + 1); } else g.moveTo(X0, py - 5).lineTo(X0 + .4, py + .6); }; E(3); E(13); if (this.act === 'ouch' || held) g.moveTo(px + 5 * f, py + 9).lineTo(px + 11 * f, py + 9); ink(3.6, .95);
    if (this.act === 'hit' && a < .22) { const [ex, ey] = X(ha, 50); for (const d of [-.5, 0, .5]) g.moveTo(ex + (14 + 4 * Math.abs(d)) * f, ey + 26 * d).lineTo(ex + (30 + 8 * a / .2) * f, ey + 52 * d); ink(4, .8); }
  }
}

/** quello che resta di un Kit quando a combattere è un omino: la vita, chi lo sta tenendo, i lucchetti */
function stub(me: Pen, A: Arena) {
  const k = {
    a: me, A, hp: 100, cast: null as Cast | null, taps: 0, /** si divincola da solo */ fights: true, tapT: 0, cds: [0, 0, 0, 0], locks: [0, 0, 0, 0], full: [1, 1, 1, 1], flash: 0, safeT: 0, wasCrit: false, eats: false, def: { skills: [] },
    act(s: Skill, i: number) { const c = new Cast(s, i, k as unknown as Kit); k.cast = c; me.doing = c; s.start?.(c); return c; }, stop(cut = false) { const c = k.cast; if (!c) return; k.cast = null; me.doing = null; c.s.end?.(c, cut); },
    step(dt: number) { for (let i = 0; i < 4; i++) k.locks[i] = Math.max(0, k.locks[i] - dt); const c = k.cast; if (!c) return; if (k.fights && (k.tapT += dt) > .17) { k.tapT = 0; k.taps++; } c.step(dt); if (k.cast === c && c.t >= c.T) k.stop(); },
    ready: () => true, charge: () => 1, cut() {}, guard: (d: number) => d, power: () => 1, landed() {}, heal(n: number) { A.number(Math.round(n), me.x, me.y - 236, false, 0, '+'); }, tired() { k.hp = 100; },
  }; return k;
}

// ==================================================================== la pagina
export class Live {
  readonly c = new Container(); private stage = new Container(); private words = new Container(); private sheet = new Container(); private label: Text | null = null; private labels: { t: Text; q: number; on: boolean }[] = [];
  A!: Arena; f!: any; me!: Pen; kit!: ReturnType<typeof stub>; readonly fr: Frame; private acc = 0; private it: Act | null = null; private wait: number | (() => boolean) = 0; private over = 0; private fade = 1; private laps = 0; private free_ = false; private off = 0;
  /** primo piano: l'omino non c'è ancora */ close = true; private home = HOME; cam = { x: HOME, z: 1, y: 0 }; private look: { x: number; y: number; t: number } | null = null; /** l'omino ha detto chi è */ private told = false; T = 0;
  /** `loop` falso: resta in primo piano e basta (fotografie, movimento ridotto) */
  constructor(readonly id: string, private loop = !game.calm) {
    this.fr = FRAMES[id] ?? {}; const m = new Graphics().rect(-HW, -UP, HW * 2 + 19, UP + DOWN).fill(0xffffff); /* a destra fino alla piega del libro */ this.sheet.addChild(this.stage); this.sheet.mask = m; this.c.addChild(this.sheet, m, this.words); this.fresh(); for (let i = 0; i < 50; i++) this.update(1 / 60);
  }
  /** da capo: arena, creatura e omino nuovi */
  private fresh() {
    this.sweep(); const span = this.fr.span ?? 330, b: [number, number] = [HOME - span, HOME + span], A = this.A = new Arena(G, b), lvl: Level = { left: b[0], right: b[1], solids: [{ x0: b[0] - 900, x1: b[1] + 900, y0: G, y1: G + 300 }] }; A.vol = 0; A.foesFight = false; A.grace = .45; (A as any).bars.visible = false;
    this.me = new Pen(); this.kit = stub(this.me, A); A.join(this.me as unknown as Actor, this.kit as unknown as Kit, lvl); this.hand(A); this.stage.addChild(A.world); this.home = HOME + (this.fr.at ?? 0); this.f = FOES[this.id](A, this.home); A.addFoe(this.f); this.close = true; this.told = false; this.me.view.visible = false; this.wait = 0; this.acc = 0; this.it = this.show(); this.shut(true); this.cam = { x: this.home + this.dx, z: this.zoom, y: this.fr.up ?? 0 };
  }
  private sweep() { if (!this.A) return; this.A.clear(); this.A.destroy(); this.A.world.destroy({ children: true }); }
  free() { if (this.free_) return; this.free_ = true; this.sweep(); this.words.destroy({ children: true }); }
  /** nel libro i numeri e le parole dei colpi li scrive la Portineria, con la penna rossa */
  private hand(A: Arena) {
    const at = (s: string, x: number, y: number, size: number, T: number, rot: number) => { const c = new Container(), t = txt(s, { size, font: HAND, color: PEN, anchor: [.5, .5] }); c.addChild(t); c.position.set(x, y); c.rotation = rot; return A.add(c, 'front', (_, u) => { const q = u / T; if (q >= 1) return false; const p = u < .1 ? lerp(1.7, .94, ease.out3(u / .1)) : lerp(.94, 1, clamp((u - .1) / .1)), w = A.view; c.scale.set(p / this.cam.z); c.alpha = clamp(u / .05) * (1 - smooth((q - .7) / .3)); c.y = y - 30 * ease.out3(q) / this.cam.z; const h = t.width / 2 / this.cam.z + 6; c.x = clamp(x, w.x + h, w.x + w.w - h); }, true); };
    A.number = (n, x, y, _c, _t, sign = '') => { if (sign) at(sign + n, x + 10, y + 14, 54, .95, -.06); }; A.word = (s, x, y, o = {}) => at(s, x, y, clamp((o.size ?? 60) * .95, 40, 62), Math.max(o.T ?? .9, 1.1), o.rot ?? -.04); A.bubble = 0xf1e6cc; A.tag = { color: 0x4a302f }; const dark = A.dark.bind(A); A.dark = (a, s, t) => dark(a * .34, s, t);
  }
  private get dx() { const x = this.fr.x ?? 0; return typeof x === 'number' ? x : x(this.f); }
  private get zoom() { const f = this.f as Foe; return this.fr.z ?? clamp(Math.min(590 / (f.h * 1.08), 540 / (f.w * 2.4)), 1, 3.1); }

  // ---------------------------------------------------------------- quello che possono chiedere le scenette
  /** da che parte sta l'omino rispetto alla creatura */ get side() { return this.me.x < this.f.x ? -1 : 1; }
  get idle() { const f = this.f; return f.mode === 'idle' && !f.busy; }
  /** per `t` secondi l'omino non si fa trovare (quando la scenetta mostra come si schiva) */ safe(t: number) { this.A.graceT = t; }
  /** didascalia sotto la riga di terra */
  cap(s = '') { for (const l of this.labels) l.on = false; this.label = null; if (!s) return; const t = txt(s, { size: 44, font: HAND, color: PEN, anchor: [.5, .5], align: 'center', wrap: 600, lh: 40 }); if (t.width > 600) t.scale.set(600 / t.width); t.position.set(0, 74); t.rotation = -.012; t.alpha = 0; this.words.addChild(t); this.label = t; this.labels.push({ t, q: 0, on: true }); }
  private shut(now = false) { for (const l of this.labels) { l.on = false; if (now) l.t.destroy(); } if (now) this.labels = []; }
  until(f: () => boolean, max = 6) { const t0 = this.T; return () => f() || this.T - t0 > max; }
  /** l'omino va a `dx` dalla creatura, dalla sua parte */
  *stand(dx: number, pace = 300): Act { const m = this.me, [l, r] = this.A.bounds, room = (s: number) => (s < 0 ? this.f.x - l : r - this.f.x) - 26; let s = this.side; if (room(s) < dx * .72 && room(-s) > room(s)) { s = -s; if (Math.abs(this.f.x - m.x) < 200) m.jump(900); m.pace = pace = 460; } m.pace = pace; m.eyes = null; yield this.until(() => { m.goal = clamp(this.f.x + s * dx, l + 26, r - 26); return m.idle && m.grounded; }, 2.2); m.pace = 300; m.goal = m.x; m.eyes = this.f.x; yield .06; }
  /** l'omino va in mezzo alla pagina (più `dx`) e aspetta che lei si scosti */
  *center(dx = 0): Act { const m = this.me, f = this.f; m.pace = 300; m.eyes = null; m.goal = HOME + dx; yield this.until(() => m.idle, 2.2); m.eyes = f.x; yield this.until(() => Math.abs(f.x - m.x) > 170 && this.idle, 1.8); }
  /** esegue una mossa e aspetta che sia finita */
  *move(k: string, dx = 0, say?: string, o: { rest?: boolean; keep?: boolean } = {}): Act { const f = this.f; if (!o.keep) f.hp = f.max; yield this.until(() => this.idle, 3); if (dx) yield* this.stand(dx); if (say !== undefined) this.cap(say); f.begin(k); if (o.rest === false) { yield this.until(() => f.mode !== 'wind', 4); return; } yield this.until(() => f.mode !== 'wind' && f.mode !== 'strike', 9); this.back(); }
  /** se le è finito addosso fa un passo indietro, dove c'è posto (senza aspettare) */ back(k = 96) { const m = this.me, f = this.f, [l, r] = this.A.bounds, d = f.w + k; if (Math.abs(f.x - m.x) > d - 20) return; const s = this.side, ok = (q: number) => f.x + q * d > l + 26 && f.x + q * d < r - 26; m.goal = clamp(f.x + (ok(s) || !ok(-s) ? s : -s) * d, l + 26, r - 26); m.eyes = f.x; }
  /** un cazzotto: se è lontano arriva di corsa */
  *hit(dmg = 9, o: Record<string, unknown> = {}): Act { const m = this.me, f = this.f, s = this.side, need = f.w + 62; m.eyes = null; if (Math.abs(f.x - m.x) > need + 20) { m.pace = 620; yield this.until(() => { const g = m.goal = f.x + s * need; return Math.abs(m.x - g) < 26; }, 1.4); m.pace = 270; } m.facing = -s; m.eyes = f.x; m.goal = m.x; m.swing(); yield .07; this.land(f, dmg, -s, o); yield .16; this.back(84); }
  /** una pallina di carta, per chi sta lontano */
  *toss(dmg = 9, to: any = this.f, o: Record<string, unknown> = {}): Act { const m = this.me, A = this.A, c = new Container(), g = new Graphics(); c.addChild(g); m.eyes = to.x; m.facing = Math.sign(to.x - m.x) || 1; m.throw(); yield .1; const x0 = m.x + m.facing * 44, y0 = m.y - 150, T = clamp(Math.abs(to.x - x0) / 1500, .1, .4); let hit = false; A.sfx('whoosh', .5, 1.4, x0); A.add(c, 'front', (_, t) => { const q = clamp(t / T); c.position.set(lerp(x0, to.x, q), lerp(y0, to.y - to.h * .55, q) - 60 * Math.sin(Math.PI * q)); c.rotation = t * 14; g.clear(); for (let i = 0; i < 9; i++) { const u = i / 8 * 6.283, r = 13 + 3 * noise1(i * 2.2 + Math.floor(t * 12), 3); if (i) g.lineTo(Math.cos(u) * r, Math.sin(u) * r); else g.moveTo(r, 0); } g.moveTo(-7, -4).lineTo(5, 6).moveTo(-3, 7).lineTo(7, -5).stroke({ width: 4.4, color: PEN, cap: 'round', join: 'round' }); if (q >= 1) { hit = true; return false; } }); yield this.until(() => hit, .6); this.land(to, dmg, m.facing, o); yield .05; }
  /** il colpo arriva; se la creatura è più o meno fragile del solito, lo si scrive accanto */
  private land(f: any, dmg: number, dir: number, o: Record<string, unknown>) { if (!f.alive) return; const b = { dmg, kind: 'punch' as const, dir, ...o }, k = f.prop ? 1 : f.frail(b); this.A.hit(f, b); const s = '×' + k.toFixed(k < 1 ? 1 : k * 10 % 1 > .3 ? 2 : 1).replace('.', ','); if (!f.prop && (k > 1.2 || k < .75) && (s !== this.sum[0] || this.T - this.sum[1] > .8)) { this.sum = [s, this.T]; this.A.word(s, f.x + (dir || 1) * (f.w * 1.15 + 82), f.y - Math.min(f.h, 330) * .8, { size: 62, T: 1.2 }); } }
  /** l'ultimo «×1,5» scritto, e quando: due colpi di fila non lo scrivono due volte */ private sum: [string, number] = ['', -9];
  /** l'ultimo colpo: nessuno si fa male, la creatura saluta e se ne va */
  *bye(say = ''): Act { const f = this.f; this.cap(say); f.hp = Math.min(f.hp, 3); yield* this.hit(9); if (f.alive) { f.hp = 1; this.A.hit(f, { dmg: 9, kind: 'punch', raw: true }); } this.me.goal = this.me.x + this.side * 70; yield this.until(() => !this.A.foes.includes(f), 4.4); }
  /** primo piano, poi entra l'omino e comincia la scenetta */
  private *show(): Act {
    const m = this.me; yield 3.6 + (this.laps ? 1.4 : 0); if (!this.loop && !this.off) { while (!this.off) yield .3; } this.off = 0; const act = ACTS[this.id]; if (!act) { while (true) yield 9; }
    const s = this.fr.right ? 1 : -1; this.close = false; this.f.posing = false; m.view.visible = true; m.x = HOME + s * ((this.fr.span ?? 330) - 40); m.y = G; m.facing = -s; m.eyes = null; m.goal = m.x; this.intro(); yield .35; yield* act(this, this.f); this.cap(); yield .5;
  }
  /** «tu», con una freccia: chi è l'omino si capisce subito. Se intanto le prende, il cartello lascia il posto al numero */
  private intro() { if (this.told) return; this.told = true; const c = new Container(), t = txt('tu', { size: 48, font: HAND, color: PEN, anchor: [.5, 1] }), g = new Graphics().moveTo(0, 0).quadraticCurveTo(5, 12, 1, 24).moveTo(-7, 15).lineTo(1, 25).lineTo(8, 14).stroke({ width: 4, color: PEN, cap: 'round', join: 'round' }); c.addChild(t, g); let end = 1.35, fade = .35; this.A.add(c, 'front', (_, u) => { if (fade > .1 && (this.kit.hp < 100 || this.kit.cast)) { end = Math.min(end, u); fade = .1; } if (u > end + fade) return false; c.position.set(this.me.x, this.me.y - 226 - 4 * Math.sin(u * 5)); c.scale.set(ease.outBack(clamp(u / .2)) / this.cam.z); c.alpha = 1 - smooth((u - end) / fade); }, true); }

  // ---------------------------------------------------------------- chi legge
  /** la penna di chi legge si posa sulla creatura */
  poke() { const f = this.f; if (!f.alive || this.fade < 1) return; f.hp = f.max; const s = this.look && this.close ? Math.sign(this.f.x - this.me.x) || 1 : -this.side; this.land(f, 6, s, {}); if (this.close && typeof this.wait === 'number') this.wait = Math.max(this.wait, 2.2); this.off++; }
  /** in primo piano gira la testa verso il puntatore (coordinate della pagina); nullo = guarda dove vuole */
  see(x: number, y: number) { this.look = { x, y, t: 2.5 }; }
  /** quanto si sente: a pagina aperta da poco sì, poi quasi niente */ vol = .34;

  update(dt: number) {
    if (this.free_) return; const A = this.A, m = this.me, f = this.f; this.T += dt; A.vol = this.T > .9 && this.fade >= 1 ? this.vol * (this.laps ? .35 : 1) * (this.close ? .5 : 1) : 0;
    if (this.close) { const s = this.fr.stay ?? 250, L = this.look; if (L && (L.t -= dt) <= 0) this.look = null; const side = L ? (Math.abs(L.x) < 40 ? Math.sign(m.x - f.x) || -1 : Math.sign(L.x)) : this.fr.right ? 1 : -1; m.x = f.x + side * s; m.y = L ? clamp(G + (L.y + 330) / this.cam.z, G - 260, G) : G; m.goal = m.x; m.vx = 0; m.facing = Math.sign(f.x - m.x) || 1; if (f.alive && !f.held) f.x = damp(f.x, this.home, 1.6, dt); this.fr.still?.(f, dt); }
    const sim = A.rate(dt); this.acc = Math.min(this.acc + sim, .1); while (this.acc >= STEP) { this.acc -= STEP; this.play(STEP); if (!this.close) m.step(STEP, this.kit.cast, A.bounds); this.kit.step(STEP); A.step(STEP); }
    m.draw(sim, !!this.kit.cast); A.animate(dt, sim); { const s = f.shadow, w = s.width * this.cam.z; if (w > 600) s.scale.x *= 600 / w; } this.shoot(dt);
    for (const l of [...this.labels]) { l.q = clamp(l.q + dt / (l.on ? .22 : -.16)); l.t.alpha = smooth(l.q); if (!l.on && l.q <= 0) { l.t.destroy(); this.labels.splice(this.labels.indexOf(l), 1); } }
    if (!this.it) { this.fade -= dt / .3; if (this.fade <= 0) { this.laps++; this.fresh(); } } else if (this.fade < 1) this.fade = Math.min(1, this.fade + dt / .3); this.sheet.alpha = clamp(this.fade);
  }
  /** porta avanti la scenetta */
  private play(dt: number) { if (!this.it) return; if (typeof this.wait === 'number') { if ((this.wait -= dt) > 0) return; } else if (!this.wait()) return; const r = this.it.next(); if (r.done) this.it = null; else this.wait = r.value; }
  /** la telecamera: da vicino la creatura e basta; poi larga abbastanza per tutti e due. La terra resta sempre sulla stessa riga */
  private shoot(dt: number) {
    const f = this.f, m = this.me, C = this.cam; let x = f.x + this.dx, z = this.zoom, y = this.fr.up ?? 0;
    if (!this.close) { let l = m.x - 70, r = m.x + 70; for (const o of this.A.foes) { const w = Math.max(60, o.w * 1.25); l = Math.min(l, o.x - w); r = Math.max(r, o.x + w); } z = clamp(HW * 2 / Math.max(460, r - l + 50), this.fr.min ?? .84, this.fr.max ?? 1.42); x = (l + r) / 2; y = 0; } else if (f.mate) x = (f.x + f.mate.x) / 2 + this.dx;
    C.z = damp(C.z, z, this.close ? 5 : 2.8, dt); C.x = damp(C.x, x, 5, dt); C.y = damp(C.y, y, 4, dt); this.stage.scale.set(C.z); this.stage.position.set(-C.x * C.z, C.y - G * C.z); this.A.view = { x: C.x - HW / C.z, y: G - (UP + C.y) / C.z, w: HW * 2 / C.z, h: (UP + DOWN) / C.z };
  }
}
