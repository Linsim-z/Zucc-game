import { Container, Graphics, Rectangle, RenderTexture, Sprite, Text, Texture } from 'pixi.js';
import { Actor, NO_CMD } from '../characters/actor';
import { RIGS } from '../characters/rigs';
import { Hero, ROSTER, STATS } from '../characters/roster';
import { Scene, VH, game } from '../engine/app';
import { ATLAS, characterTexture, loadTexture } from '../engine/assets';
import { clamp, damp, ease, lerp, noise1, smooth } from '../engine/math';
import type { Btn } from '../engine/input';
import { Flames, Motes, Storm, halo } from '../fx/ambient';
import { Diorama, Props } from '../fx/diorama';
import { Fx } from '../fx/fx';
import { Rig } from '../rig/rig';
import { COL, GOTH, gradTex, keycap, slab, spr, txt } from '../ui/ui';
import { dialFace, pips } from '../ui/dials';
import { Demo, reels } from './demo';
import { Dusk } from './select.life';
import { ARCH, DATA, FLOOR, PLINTH, loggia } from './select.set';

/** SALA DI SELEZIONE: prima il titolo, con la Torre fuori dalla finestra; poi la telecamera arretra e c'è una pedana con chi timbra oggi. */
const K = 2.08, N = ROSTER.length;
/** quadranti, da sinistra: l'attacco base (numero 4), le tre abilità, la super. [numero, tasto, raggio] */
const ROW: [number, Btn, number][] = [[4, 'hit', 44], [0, 'a1', 38], [1, 'a2', 38], [2, 'a3', 38], [3, 'ult', 44]];
const lvl = { solids: [{ x0: -1e5, x1: 1e5, y0: FLOOR, y1: 2000 }], left: -1e5, right: 1e5 };

export async function makeSelect(o: { title?: boolean; id?: string; onPick: (id: string) => void }): Promise<Scene> {
  const [props, tv, mask, chars] = await Promise.all([Props.load('select', DATA), loadTexture('./assets/select/tv.webp'), loadTexture('./assets/select/nicheMask.webp'), Promise.all(ROSTER.map(h => characterTexture(h.id)))]);
  return new SelectScene(o, { props, tv, mask }, chars);
}
interface Art { props: Props; tv: Texture; mask: Texture }

class SelectScene implements Scene {
  readonly name = 'select'; readonly root = new Container();
  private d: Diorama; private ray: Sprite; private life: Dusk; private stand = new Container(); private corners = new Container(); private panel = new Container(); private row = new Container(); private title = new Container(); private head = new Container(); private corner = new Container();
  private flames = new Flames(DATA.wicks.map(([x, y, k]) => [x, PLINTH + y, k]), 1.2); private motes = new Motes(1200, 800, 46); private storm = new Storm(); private shade: Sprite; private dark: Sprite; private lookY = 0; private lookYTo = 0;
  private fx = new Fx(); private spot = new Container(); private cache = new Map<string, Actor>(); private actor: Actor | null = null; private demo: Demo; private flare = halo(0, 560, 520, COL.gold, 0);
  private i: number; private s: number; private phase: 'title' | 'select' | 'done'; private W = 1920; private t = 0; private acc = 0; private look = 0; private lookTo = 0; private stageX = 960; private px = 0; private open = false;
  private nameT = txt('', { size: 136, bold: true, color: COL.white, shadow: .7 }); private roleT = txt('', { size: 43, italic: true }); private quoteT = txt('', { size: 35, italic: true, color: COL.pale, lh: 40 }); private rule = new Graphics(); private stats: { g: Graphics; v: number; to: number; w: number }[] = []; private swap = 1; private plate = new Container(); private press!: Text; private pressC = new Container();
  private cells: { c: Container; off: Sprite; on: Sprite; face: Sprite; name: Text; k: number }[] = []; private stamp = new Container(); private stampT = -1; private hover = -1; private capL = new Container(); private capR = new Container(); private sound = new Graphics();

  /** l'attacco base e le quattro abilità: un quadrante per ciascuno; quello che si vede nel monitor prende il posto della citazione */
  private dials: { c: Container; g: Graphics; ic: Graphics; key: Container; hv: number; i: number; r: number }[] = []; private dk = 1; private kits: Awaited<ReturnType<typeof reels>> | null = null; private about = new Container(); private abName = txt('', { size: 38, bold: true }); private abCd = txt('', { size: 30, bold: true, color: COL.gold, anchor: [1, 0] }); private abText = txt('', { size: 29, color: COL.cream, wrap: 600, lh: 34 }); private mix = 0; private seg = -1; private room = 146; private dead = false;

  constructor(private o: { title?: boolean; id?: string; onPick: (id: string) => void }, private art: Art, private chars: Texture[]) {
    this.i = Math.max(0, ROSTER.findIndex(h => h.id === (o.id ?? 'linsim'))); this.phase = o.title ? 'title' : 'select'; this.s = o.title ? 0 : 1; const r = this.root;
    // tutto quello che ha una distanza sta nel diorama; pedana, chi ci sta sopra e candele sono il suo piano di gioco
    const { d, ray } = loggia(art.props); this.d = d; this.ray = ray; this.life = new Dusk(d); this.stand.addChild(this.flare, this.fx.back, this.spot, this.fx.front, this.flames.c); d.plane(1).addChild(this.stand); this.shade = spr(gradTex([[0, 'rgba(19,17,22,0)'], [.3, 'rgba(19,17,22,.5)'], [1, 'rgba(19,17,22,.74)']], true));
    // sagome fuori fuoco negli angoli: chi guarda sta nascosto lì dietro
    const P = art.props; this.corners.addChild(P.sprite('fgPlant', 0, 0, 1), P.sprite('fgChair', 0, 0, 1)); this.dark = spr(gradTex([[0, 'rgba(13,12,15,0)'], [.5, 'rgba(13,12,15,.5)'], [1, 'rgba(13,12,15,.86)']])); this.dark.height = 420; this.dark.y = VH - 420;
    d.plane(.9001, 0).addChild(this.dark); r.addChild(d.back, d.near, this.shade, this.motes.c, this.corners, this.panel, this.row, this.plate, this.head, this.corner, this.title, this.stamp);
    // targa sul piedistallo
    this.plate.position.set(0, 850); this.plate.eventMode = 'static'; this.plate.cursor = 'pointer'; this.plate.on('pointertap', () => this.confirm());
    // pannello
    this.demo = new Demo(art.tv); this.panel.addChild(this.nameT, this.roleT, this.rule, this.quoteT, this.demo.c); for (const [label] of STATS) { const t = txt(label, { size: 27, color: COL.pale }), g = new Graphics(); this.panel.addChild(t, g); this.stats.push({ g, v: 0, to: 0, w: 300 }); (g as any).label = t; }
    this.abText.y = 45; this.about.y = 284; this.about.addChild(this.abName, this.abCd, this.abText); this.panel.addChild(this.about);
    for (const [i, , r] of ROW) {
      const c = new Container(), ic = new Graphics(), g = new Graphics(), key = new Container(), d = { c, g, ic, key, hv: 0, i, r }; ic.scale.set(r / 40 * .72); c.addChild(dialFace(r), ic, g, key); c.alpha = 0; c.eventMode = 'static'; c.cursor = 'pointer';
      c.on('pointertap', () => this.tryOut(i)); c.on('pointerover', () => { d.hv = 1; }); c.on('pointerout', () => { d.hv = 0; }); this.panel.addChild(c); this.dials.push(d);
    }
    this.demo.onSeg = i => this.show(i); reels().then(m => { if (this.dead) return; this.kits = m; this.icons(); this.show(this.demo.seg); }).catch(() => {});
    this.portraits(); this.buildTitle(); this.buildStamp(); this.device(); this.fill(true);
    game.app.canvas.addEventListener('pointermove', this.onMove);
    if (this.s === 1) this.drop();
  }
  private onMove = (e: PointerEvent) => { const v = game.toView(e.clientX, e.clientY); this.lookTo = clamp((v.x / this.W - .5) * 2, -1, 1); this.lookYTo = clamp((v.y / VH - .5) * 2, -1, 1); };
  destroy() { this.dead = true; game.app.canvas.removeEventListener('pointermove', this.onMove); this.demo.destroy(); this.fx.clear(); for (const a of this.cache.values()) a.destroy(); for (const c of this.cells) c.face.texture.destroy(true); this.root.destroy({ children: true }); this.art.props.free(); }
  snapshot() { return { id: ROSTER[this.i].id }; }
  ready() { this.open = true; }

  // ------------------------------------------------------------------ costruzione
  private portraits() {
    ROSTER.forEach((h, i) => {
      const rig = new Rig(this.chars[i], ATLAS[h.id], RIGS[h.id]); rig.boil = 0; rig.solve(rig.rest, 0); const A = ATLAS[h.id], f = A.frames.head, [dx, dy, z] = PORTRAIT[h.id] ?? [0, 0, 1], hw = f.w / A.scale, hx = f.ox + hw / 2, hy = f.oy, k = Math.min(.8, 112 / hw) * z, c = new Container(), m = spr(this.art.mask, .5); rig.mesh.scale.set(k); rig.mesh.position.set(68 - hx * k + dx, 44 - hy * k + dy); c.addChild(rig.mesh, m); rig.mesh.mask = m;
      const rt = RenderTexture.create({ width: 136, height: 188, resolution: 2, antialias: true }); game.app.renderer.render({ container: c, target: rt, clear: true }); rig.mesh.mask = null; c.destroy({ children: true });
      const cell = new Container(), off = this.art.props.sprite('niche', 0, 0), on = this.art.props.sprite('nicheOn', 0, 0), face = spr(rt, 1, .5, 1), name = txt(h.name, { size: 25, bold: true, anchor: [.5, 0], shadow: .9 }); name.position.set(0, -12); cell.addChild(off, on, face, name); cell.eventMode = 'static'; cell.cursor = 'pointer';
      cell.on('pointertap', () => { if (this.phase === 'title') return this.enter(); if (i === this.i) this.confirm(); else this.pick(i); }); cell.on('pointerover', () => { this.hover = i; }); cell.on('pointerout', () => { if (this.hover === i) this.hover = -1; }); this.row.addChild(cell); this.cells.push({ c: cell, off, on, face, name, k: 0 });
    }); this.row.addChild(this.capL, this.capR);
  }
  private buildTitle() {
    const a = txt("L'Ultimo Piano", { font: GOTH, size: 212, color: COL.white, anchor: [.5, .5], shadow: .95 }), veil = halo(0, 30, 1000, 0x0f0d13, .74, .28); veil.blendMode = 'normal';
    const sub = txt('Sono le 17:59. Per uscire bisogna salire.', { size: 44, italic: true, anchor: [.5, .5], shadow: .9 }), note = txt('Parodia amatoriale del team HRIF. Non è un prodotto ufficiale Zucchetti.', { size: 27, color: COL.pale, anchor: [.5, .5], shadow: .8 }); sub.y = 128; note.y = 388; this.pressC.y = 298; this.title.addChild(veil, a, sub, note, this.pressC); this.title.eventMode = 'static'; this.title.cursor = 'pointer'; this.title.hitArea = { contains: () => this.phase === 'title' }; this.title.on('pointertap', () => this.enter());
    const t = txt("L'Ultimo Piano", { font: GOTH, size: 62, color: COL.white, shadow: .9 }), q = txt('Chi timbra oggi?', { size: 34, italic: true, color: COL.pale, shadow: .9 }); q.position.set(4, 66); this.head.addChild(t, q); this.head.position.set(46, 26);
    const snd = new Container(), ful = new Container(); snd.addChild(this.sound); snd.eventMode = ful.eventMode = 'static'; snd.cursor = ful.cursor = 'pointer'; const f = new Graphics(); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) f.moveTo(x * 17, y * 6).lineTo(x * 17, y * 15).lineTo(x * 7, y * 15); f.stroke({ color: COL.pale, width: 4 }); ful.addChild(f); snd.x = -128; ful.x = -56; snd.y = ful.y = 56; for (const b of [snd, ful]) b.hitArea = { contains: (x: number, y: number) => Math.abs(x) < 34 && Math.abs(y) < 34 }; snd.on('pointertap', () => { game.audio.unlock(); game.toggleMute(); }); ful.on('pointertap', () => game.fullscreen()); this.corner.addChild(snd, ful);
  }
  private buildStamp() {
    const g = new Graphics(), w = 640, h = 212; g.roundRect(-w / 2, -h / 2, w, h, 10).stroke({ color: COL.red, width: 13 }).roundRect(-w / 2 + 20, -h / 2 + 20, w - 40, h - 40, 4).stroke({ color: COL.red, width: 4 }); const t = txt('TIMBRATO', { size: 132, bold: true, color: COL.red, anchor: [.5, .5], spacing: 8 }); t.y = -24; const d = txt('ORE 08:59   IN ORARIO, PER UN SOFFIO', { size: 26, bold: true, color: COL.red, anchor: [.5, .5], spacing: 1 }); d.y = 58; this.stamp.addChild(g, t, d); this.stamp.visible = false;
  }
  device() {
    const d = game.input.device; this.pressC.removeChildren().forEach(c => c.destroy({ children: true })); if (d === 'keys') { this.press = txt('Clicca o premi un tasto', { size: 48, bold: true, color: COL.gold, anchor: [.5, .5], shadow: .8 }); } else this.press = txt(d === 'touch' ? 'Tocca per entrare' : 'Premi A', { size: 48, bold: true, color: COL.gold, anchor: [.5, .5], shadow: .8 }); this.pressC.addChild(this.press);
    this.plate.removeChildren().forEach(c => c.destroy({ children: true })); const k = keycap('ok', d, 38), t = txt('Timbra il cartellino', { size: 33, bold: true, color: COL.white }), w = (k as any).w + t.width + 52, bg = slab(w, 62, { fill: 0x5a4636, rim: 0xe8c99a, seed: 9, cut: 9 }); bg.x = -w / 2; bg.y = -31; k.position.set(-w / 2 + 20, -20); t.position.set(-w / 2 + (k as any).w + 32, -21); this.plate.addChild(bg, k, t);
    this.dials.forEach((q, i) => { q.key.removeChildren().forEach(c => c.destroy({ children: true })); if (d === 'touch') return; const n = keycap(ROW[i][1], d, 26); n.position.set(-(n as any).w / 2, q.r - 11); q.key.addChild(n); });
    for (const [c, b] of [[this.capL, 'left'], [this.capR, 'right']] as const) { c.removeChildren().forEach(x => x.destroy({ children: true })); const q = keycap(b, d, 44); q.x = -22; c.addChild(q); c.eventMode = 'static'; c.cursor = 'pointer'; c.removeAllListeners(); c.on('pointertap', () => this.pick(this.i + (b === 'left' ? -1 : 1))); }
    const s = this.sound, m = game.audio.muted; s.clear().poly([-19, -6, -9, -6, 2, -15, 2, 15, -9, 6, -19, 6]).fill(COL.pale); if (m) s.moveTo(9, -8).lineTo(22, 8).moveTo(22, -8).lineTo(9, 8).stroke({ color: COL.red, width: 4 }); else s.arc(3, 0, 11, -.8, .8).stroke({ color: COL.pale, width: 3.4 }).moveTo(3 + 19 * Math.cos(-.8), 19 * Math.sin(-.8)).arc(3, 0, 19, -.8, .8).stroke({ color: COL.pale, width: 3.4 });
    this.layout(this.W);
  }
  layout(W: number) {
    this.W = W; this.px = W < 1920 ? lerp(392, 640, (W - 1440) / 480) : lerp(640, 900, (W - 1920) / 600); const x0 = this.px + 556, free = W - x0 - 56, w = Math.min(free, 700); this.panel.position.set(x0 + (free - w) * .35, 0); const P = this.panel as any; P.w = w;
    const up = w < 520 ? 0 : 14; this.nameT.position.set(-4, 62 - up); this.nameT.style.fontSize = w < 520 ? 118 : 136; this.roleT.position.set(0, w < 520 ? 196 : 200); this.rule.clear().poly([0, 0, w * .6, -2, w, 1, w * .5, 3]).fill({ color: COL.pale, alpha: .6 }); this.rule.y = 272 - up; this.quoteT.position.set(0, 281 - up); this.about.y = 284 - up; this.quoteT.style.wordWrap = true; this.quoteT.style.wordWrapWidth = w; const k = Math.min(1, w / 560);
    // dal basso: monitor, quadranti, riga delle andature, citazione
    const top = 852 - 316 * k - (1 - k) * 60, col = Math.min(w, 560) / 3, y = top - 63, q = this.dk = Math.min(1, w / 520), gap0 = Math.min(24, (w - 464 * q) / 4); this.demo.c.scale.set(k); this.demo.c.position.set(0, top);
    let u = 0; for (const d of this.dials) { const h = (d.r + 6) * q; d.c.position.set(u + h, y - (d.r > 40 ? 4 : 0)); d.c.hitArea = new Rectangle(-d.r - 6 - gap0 / 2, -54, d.r * 2 + 12 + gap0, 108); u += h * 2 + gap0; } this.stats.forEach((s, i) => { const l = (s.g as any).label as Text; l.position.set(i * col, y - 111); s.g.position.set(i * col, y - 70); s.w = col - 26; });
    this.room = y - 50 - 284 + up; this.abText.style.wordWrapWidth = w; this.abCd.position.set(w, 5); this.fit();
    this.shade.position.set(this.px + 470, 0); this.shade.width = W - this.px - 470; this.shade.height = VH; const gap = Math.min(124, (W - 200) / N); this.row.position.set(W / 2, 1052); this.cells.forEach((c, i) => { c.c.x = (i - (N - 1) / 2) * gap; }); this.capL.position.set(-(N / 2) * gap - 38, -118); this.capR.position.set((N / 2) * gap + 38, -118); this.corner.position.set(W, 0); this.head.scale.set(W < 1640 ? .8 : 1); this.motes.size(W, 820); this.life.size(W); this.dark.width = W; { const [a, b] = this.corners.children; a.position.set(-26, VH + 34); b.position.set(W + 30, VH + 150); } this.stamp.position.set(this.px, 560); this.title.position.set(W / 2, 640);
  }

  // ------------------------------------------------------------------ comportamento
  private enter() { if (this.phase !== 'title') return; this.phase = 'select'; game.audio.play('pick'); game.audio.play('flap', .5); this.life.scare(); }
  private pick(i: number) { if (this.phase !== 'select' || this.s < .5) return; const n = ((i % N) + N) % N; if (n === this.i) return; this.i = n; game.audio.play('tick', 1, (n - 4.5) / 6, .9 + n * .03); this.fill(); this.drop(); }
  private fill(first = false) {
    const h = ROSTER[this.i]; this.nameT.text = h.name; this.roleT.text = h.role.toUpperCase(); this.roleT.style.fill = h.accent; this.quoteT.text = `«${h.quote}»`; STATS.forEach(([, f], i) => { this.stats[i].to = f(h.id); }); this.swap = first ? 1 : 0; this.icons(); this.demo.show(h);
  }
  // ------------------------------------------------------------------ abilità
  /** chi sceglie vuole vedere una mossa: il monitor la recita, con i suoni */
  private tryOut(i: number) { if (this.phase !== 'select' || this.s < .9 || !this.kits) return; game.audio.play('tick', 1, .4, 1.1 + (i + 1) % 5 * .06); this.demo.play(i); }
  private icons() { const k = this.kits?.kitOf(ROSTER[this.i].id); if (k) for (const d of this.dials) (d.i === 4 ? k.basic : k.skills[d.i]).icon(d.ic.clear()); }
  private show(i: number) { this.seg = i; const k = this.kits?.kitOf(ROSTER[this.i].id); if (!k || i < 0) return; const b = k.basic, s = k.skills[i]; this.abName.text = s?.name ?? b.name; this.abName.style.fill = ROSTER[this.i].accent; this.abCd.text = s ? `${i === 3 ? 'super, ' : ''}ricarica ${s.cd} s` : 'attacco base'; this.abText.text = s?.text ?? `${b.far ? 'Da lontano' : 'Da vicino'}, sempre pronto. ${b.text}`; this.fit(); }
  /** il testo più lungo deve stare sopra ai quadranti anche sullo schermo più stretto */
  private fit() { for (const z of [34, 31, 29, 27, 25]) { this.abText.style.fontSize = z; this.abText.style.lineHeight = z + 5; if (this.abText.height <= this.room - 45) break; } }
  private drop() {
    const old = this.actor, h = ROSTER[this.i]; if (old) { this.fx.ghost(old, h.accent, .55, .34); this.fx.ghost(old, 0x17151a, .5, .22); } let a = this.cache.get(h.id); if (!a) { a = new Actor(h.id, this.chars[this.i], this.fx, K); a.treadmill = true; a.onEvent = (e, p) => { if (e === 'land') { game.audio.play('land', .9, -.3, .9); game.shake(.16 + .22 * a!.mv.par.weight); for (const d of [-1, 1]) this.fx.dust(d * 60, FLOOR, d, 7, 2.1 + p); } }; this.cache.set(h.id, a); }
    this.spot.removeChildren(); this.spot.addChild(a.view); this.actor = a; a.vx = 0; a.setPos(0, FLOOR - 250); a.face(1); a.grounded = false; a.vy = 1150;
  }
  private confirm() {
    if (this.phase !== 'select' || this.s < .9) return; this.phase = 'done'; this.stampT = 0; const id = ROSTER[this.i].id; this.actor?.playFlair(); game.wait(1.35).then(() => this.o.onPick(id));
  }
  /** usata dai test */
  get current(): Hero { return ROSTER[this.i]; } get stateName() { return this.phase; }

  update(dt: number) {
    this.t += dt; const I = game.input, T = this.t;
    if (this.phase === 'title') { if (this.open && I.pressed.size && !I.hit('mute') && !I.hit('full')) this.enter(); }
    else if (this.phase === 'select' && this.open) { if (I.menu('left')) this.pick(this.i - 1); if (I.menu('right')) this.pick(this.i + 1); for (const [i, b] of ROW) if (I.hit(b) && !I.tapped) this.tryOut(i); if (I.hit('ok') && this.s > .9) this.confirm(); if (I.hit('back') && !I.hit('dash')) { this.phase = 'title'; this.life.settle(); } }
    const s0 = this.s; this.s = clamp(this.s + dt / 1.05 * (this.phase === 'title' ? -1 : 1)); if (s0 < .52 && this.s >= .52) this.drop(); if (this.s < .5 && this.actor) { this.fx.ghost(this.actor, 0x17151a, .5, .3); this.spot.removeChildren(); this.actor = null; }
    // la telecamera: nel titolo è alla finestra e si avvicina piano, poi arretra finché la sala non le entra tutta
    const e = ease.io3(this.s); this.look = damp(this.look, this.lookTo + noise1(T * .12, 2) * .35, 2.4, dt); this.lookY = damp(this.lookY, this.lookYTo * .6 + noise1(T * .1, 8) * .3, 2.4, dt); const W = this.W, near = (W < 1920 ? lerp(2.25, 2.6, (W - 1440) / 480) : 2.6) * (1 - .1 * Math.exp(-T * .28)), z = 1 / lerp(1 / near, 1, e), C = lerp(ARCH, W / 2 - this.px, e) + this.look * lerp(26, 13, e), sx = this.stageX = W / 2 - C * z;
    this.storm.update(dt); this.d.update(dt, C, this.lookY * 7, W, z); this.life.update(dt, C, this.storm.v); this.ray.alpha = .16 + .03 * noise1(T * .5, 7) + this.storm.v * .4; this.motes.update(dt, C * .4); this.flames.update(dt);
    this.plate.x = sx; this.shade.alpha = e; this.shade.x = lerp(W, this.px + 470, e); this.dark.alpha = lerp(.9, .5, e); { const q = smooth(clamp(e * 1.8 - .8)), [a, b] = this.corners.children; this.corners.alpha = q; const f = (1 - q) * 160; a.x = -26 - this.look * 26 - f; b.x = W + 30 - this.look * 26 + f; this.d.by.punch.x = (-492 - (1 - e) * 420 - Math.max(0, 1700 - W) * .4) * .95; a.rotation = .012 * noise1(T * .4, 5); }
    // titolo
    const o = clamp(1 - this.s * 2.6); this.title.visible = o > 0; this.title.alpha = o; this.title.y = 640 - (1 - o) * 60; this.press.alpha = .55 + .45 * Math.sin(T * 3); this.head.alpha = clamp(this.s * 3 - 2); this.head.x = lerp(-40, 46, ease.out3(clamp(this.s * 3 - 2)));
    // pannello
    const p = ease.out3(clamp(this.s * 2.2 - 1.2)), base = this.px + 556; this.panel.alpha = p; const w = (this.panel as any).w as number, free = this.W - base - 56; this.panel.x = base + (free - w) * .35 + (1 - p) * 140; this.swap = Math.min(1, this.swap + dt / .26); const q = ease.out3(this.swap); this.nameT.x = -4 + (1 - q) * 46; this.nameT.alpha = q; this.roleT.x = (1 - q) * 30; this.roleT.alpha = q; this.mix = damp(this.mix, this.seg >= 0 && this.kits ? 1 : 0, 13, dt); const calm = clamp(1 - this.mix * 2); this.quoteT.alpha = clamp(q * 1.6 - .6) * calm; this.quoteT.x = (1 - q) * 18; this.about.alpha = clamp(this.mix * 2 - 1) * q; this.about.x = (1 - this.mix) * 22;
    this.dials.forEach(d => { const on = d.i === this.seg, g = d.g, r = d.r; d.c.alpha = damp(d.c.alpha, this.kits ? 1 : 0, 9, dt); d.ic.alpha = damp(d.ic.alpha, on || this.seg < 0 || d.hv ? 1 : .5, 12, dt); d.c.scale.set(damp(d.c.scale.x, this.dk * (on ? 1.12 : d.hv ? 1.06 : 1), 16, dt)); g.clear(); if (d.i === 4 && !on) pips(g, r - 4, 3, ROSTER[this.i].accent); if (on) { const a = -Math.PI / 2; g.circle(0, 0, r + 5).stroke({ color: COL.ink, width: 5 }).arc(0, 0, r + 5, a, a + Math.PI * 2 * Math.max(.002, this.demo.q)).stroke({ color: ROSTER[this.i].accent, width: 4.5 }); } });
    const H = ROSTER[this.i]; for (const [i, st] of this.stats.entries()) { st.g.alpha = ((st.g as any).label as Text).alpha = calm; st.v = damp(st.v, st.to * p, 9 - i, dt); const W = st.w, x = W * st.v; st.g.clear().poly([0, -5, W, -4, W - 3, 5, 2, 6]).fill({ color: 0x4a434d, alpha: .75 }).poly([0, -7, x * .5, -8, x, -5, x - 7, 7, x * .4, 8, 2, 7]).fill(H.accent); for (let j = 1; j < 8; j++) st.g.rect(W * j / 8 - 1.5, -9, 3, 18).fill({ color: 0x1d1a20, alpha: .85 }); }
    if (p > 0 && this.s > .5) this.demo.update(dt);
    // nicchie
    const rr = ease.out3(clamp(this.s * 2 - 1)); this.row.y = 1052 + (1 - rr) * 260; this.cells.forEach((n, i) => { const on = i === this.i ? 1 : 0; n.k = damp(n.k, on, 16, dt); const hv = this.hover === i && !on ? .5 : 0; n.c.y = -n.k * 15 - hv * 8; n.c.scale.set(1 + n.k * .07); n.on.alpha = n.k; n.face.tint = tone(lerp(.46 + hv * .5, 1, n.k)); n.name.style.fill = on ? COL.gold : COL.pale; }); this.capL.alpha = this.capR.alpha = .9;
    this.plate.alpha = this.phase === 'done' ? 1 - clamp(this.stampT * 4) : clamp(this.s * 4 - 3); this.plate.y = 850 + Math.sin(T * 2.2) * 1.5; this.plate.scale.set(1 + .012 * Math.sin(T * 4.4)); this.plate.visible = this.plate.alpha > .01;
    // personaggio
    this.acc += dt; while (this.acc >= 1 / 120) { this.acc -= 1 / 120; this.actor?.step(1 / 120, NO_CMD, lvl); } this.actor?.animate(dt, 1); this.fx.update(dt); this.flare.tint = H.accent; this.flare.alpha = damp(this.flare.alpha, (.1 + .02 * noise1(T, 3)) * e, 5, dt);
    // timbro
    if (this.stampT >= 0) { this.stampT += dt; const u = clamp((this.stampT - .12) / .13); if (u > 0 && !this.stamp.visible) this.stamp.visible = true; if (u >= 1 && !this.hit) { this.hit = true; game.audio.play('stamp'); game.shake(.62); this.fx.dust(0, 640, -1, 6, 3); this.fx.dust(0, 640, 1, 6, 3); } const k = lerp(2.5, 1, ease.in3(u)) + (this.hit ? .05 * Math.exp(-(this.stampT - .25) * 16) * Math.sin((this.stampT - .25) * 60) : 0); this.stamp.scale.set(k); this.stamp.alpha = clamp(u * 1.6); this.stamp.rotation = -.17; this.stamp.position.set(this.stageX, 545); }
  }
  private hit = false;
}
const tone = (v: number) => { const c = Math.round(clamp(v) * 255); return (c << 16) | (c << 8) | c; };
/** ritocchi all'inquadratura dei ritratti (di base centrata sulla testa): x, y, ingrandimento */
const PORTRAIT: Record<string, [number, number, number]> = {};
