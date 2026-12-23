import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { Actor, Cmd, Level, NO_CMD, Solid } from '../characters/actor';
import { hero } from '../characters/roster';
import { Scene, VH, game } from '../engine/app';
import { characterTexture, loadTexture } from '../engine/assets';
import type { Btn } from '../engine/input';
import { clamp, damp, ease, lerp, noise1, smooth } from '../engine/math';
import { Flames, Motes, Rain, Storm, cone, halo } from '../fx/ambient';
import { Fx, shapes } from '../fx/fx';
import { Voice, Pause } from '../ui/pause';
import { PostIt, Todo } from '../ui/postit';
import { Sign } from '../ui/sign';
import { Card, Talk } from '../ui/talk';
import { COL, keycap, slab, spr, txt } from '../ui/ui';
import GEN from './hub.generated.json';
import LAY from './hub.layout.json';
import { T } from './hub.text';

/** ATRIO DELLA TORRE: il luogo da cui si parte. In fondo a destra c'è l'ascensore per il piano 1. */
const G = LAY.ground, X = LAY.props, EY = G - 46, ELX = X.elevator.x, DESK = G - 138, STEP = 1 / 120;
type SprName = keyof typeof GEN.sprites;
const LAYERS = { far: 2, wall: 3, mid: 4, front: 3 } as const;
const WINDOWS = [340, 940, 3260, 3860], ROSE = [2050, 352];
interface Spot { id: keyof typeof T.prompt; x: number; r: number; y: number; use: () => void; pop: number; c: Container; key: Container }

export async function makeHub(o: { id: string; onSwitch: (id: string) => void }): Promise<Scene> {
  const list = Object.entries(LAYERS).flatMap(([n, k]) => Array.from({ length: k }, (_, i) => `${n}-${i}`)), names = Object.keys(GEN.sprites) as SprName[];
  const tex = Object.fromEntries(await Promise.all([...list, ...names].map(async n => [n, await loadTexture(`./assets/hub/${n}.webp`)] as const))) as Record<string, Texture>;
  return new Hub(o, tex, await characterTexture(o.id));
}

const seen = { portineria: 0, timbratrice: 0, bacheca: 0, caffe: 0, server: 0, portone: 0 } as Record<string, number>; let met = false, visited = false; const done = new Set<string>();
try { for (const k of (localStorage.getItem('up.todo') ?? '').split(',')) if (k) done.add(k); } catch { /* memoria non disponibile */ }

class Hub implements Scene {
  readonly name = 'hub'; readonly root = new Container(); private cam = new Container(); private far = new Container(); private wall = new Container(); private mid = new Container(); private front = new Container(); private hud = new Container();
  private rain = new Rain(2600, 1080, 1); private storm = new Storm(); private flash = new Sprite(Texture.WHITE); private motes = new Motes(1920, 900, 54); private flames: Flames; private fx = new Fx(); private lights: { s: Sprite; k: Sprite; a: number; seed: number; bad: boolean }[] = []; private wins: Sprite[] = []; private leds = new Graphics(); private ledT = 0; private prayer = 0; private handM: Sprite; private handH: Sprite;
  private elev = new Container(); private doorL: Sprite; private doorR: Sprite; private needle = new Graphics(); private floorQ = 0; private doorQ = 0; private elevGlow: Sprite; private elevShake = 0;
  private npc = new Container(); private head = new Container(); private face = new Graphics(); private mood: 'saver' | 'calm' | 'talk' | 'grump' = 'saver'; private awake = 0; private blink = 2; private bx = 0; private by = -70; private bvx = 26; private bvy = 19; private grumpT = 0;
  readonly me: Actor; private lvl: Level; private acc = 0; private jumpP = false; private dashP = false; private spots: Spot[] = []; private near: Spot | null = null; private talk = new Talk(); private card = new Card(); private sign = new Sign(T.ascensore.titolo, T.ascensore.righe); private todo: PostIt; private pause: Pause; private menu = new Container(); private veil = new Sprite(Texture.WHITE);
  private W = 1920; private x = 0; private y = 0; private zoom = 1; private zoomTo = 1; private t = 0; private live = false; private script: ((dt: number) => Cmd) | null = null; private boost = 0; private trail = 0; private walked = 0; private paperT = 4; private steamT = 0; private clockT = 0; private tickN = 0; private focus: number | null = null; private inside = false; private tint = [1, 1, 1];

  constructor(private o: { id: string; onSwitch: (id: string) => void }, private tex: Record<string, Texture>, face: Texture) {
    const layer = (n: keyof typeof LAYERS, c: Container) => { const k = 1 / LAY.layers[n].scale; let x = 0; for (let i = 0; i < LAYERS[n]; i++) { const s = spr(tex[`${n}-${i}`], k); s.x = x; x += tex[`${n}-${i}`].width * k; c.addChild(s); } };
    layer('far', this.far); layer('wall', this.wall); layer('mid', this.mid); layer('front', this.front);
    this.flash.tint = 0xfff6e6; this.flash.blendMode = 'add'; this.flash.alpha = 0; this.flash.height = VH + 300;
    this.cam.addChild(this.far, this.rain.c, this.flash, this.wall, this.mid, this.motes.c, this.front); this.root.addChild(this.cam, this.veil, this.hud);
    // parete: soffitto oltre il bordo, finestre che respirano, orologio fermo
    this.wall.addChildAt(new Graphics().rect(-10, -700, LAY.layers.wall.width + 20, 702).fill(0x1a171d), 0); this.front.addChildAt(new Graphics().rect(-10, -700, LAY.layers.front.width + 20, 690).fill(0x0d0c0f), 0); this.mid.addChild(new Graphics().rect(-10, VH - 2, LAY.width + 20, 400).fill(0x0e0e10));
    for (const x of WINDOWS) { const h = halo(x, 470, 390, 0xcfd3e6, .1, 1.15); this.wins.push(h); this.wall.addChild(h); } const rh = halo(ROSE[0], ROSE[1], 330, 0xe6c79a, .12); this.wins.push(rh);
    this.handH = this.sprite('hand-h', ROSE[0], ROSE[1]); this.handM = this.sprite('hand-m', ROSE[0], ROSE[1]); this.handH.rotation = 179.5 * Math.PI / 180; this.wall.addChild(rh, this.handH, this.handM, new Graphics().circle(ROSE[0], ROSE[1], 11).fill(COL.gold).circle(ROSE[0], ROSE[1], 5).fill(COL.ink));
    // luci
    GEN.lamps.forEach(([x, y], i) => { const k = cone(x, y + 34, 430, G - y + 10, 0xf6d69c, .2), s = halo(x, y + 36, 120, 0xffdc9c, .6), p = halo(x, G + 6, 250, 0xf6d69c, .16, .16); this.mid.addChild(k, p, s); this.lights.push({ s, k, a: 1, seed: i * 7.3, bad: i === 5 }); });
    this.flames = new Flames(GEN.flames, 1); this.mid.addChild(this.leds, this.flames.c, halo(X.coffee.x - 14, G - 230, 150, 0xe8a052, .3));
    // ascensore
    this.elevGlow = halo(ELX, EY - 190, 330, 0xffcf8a, .16); this.doorL = this.sprite('elev-door', ELX, EY); this.doorR = this.sprite('elev-door', ELX, EY); this.doorR.scale.x *= -1; const mask = new Graphics().poly(GEN.arch.map((v, i) => v + (i % 2 ? EY : ELX))).fill(0xffffff), doors = new Container(); doors.addChild(this.doorL, this.doorR); doors.mask = mask;
    this.needle.poly([-4.5, 0, 0, -56, 4.5, 0]).fill(COL.red).circle(0, 0, 7).fill(COL.ink); this.needle.position.set(ELX, EY - 430); this.elev.addChild(mask, doors, this.sprite('elev-frame', ELX, EY), this.needle, this.elevGlow);
    // portineria
    this.npc.position.set(X.desk.x, DESK + 18); const body = this.sprite('npc-body', 0, 0); this.head.position.set(0, -94); this.head.addChild(halo(0, -70, 130, 0xb9d98a, .16), this.sprite('npc-head', 0, 0), this.face); this.npc.addChild(body, this.head);
    this.me = new Actor(o.id, face, this.fx); this.me.setPos(X.entrance.x + 170, G); this.me.onEvent = (e, p) => this.sound(e, p);
    this.mid.addChild(this.elev, this.npc, this.sprite('desk', X.desk.x, G), this.sprite('desk-top', X.desk.x, DESK), this.fx.back, this.me.view, this.fx.front);
    const s = (v: { x0: number; x1: number; y0: number }, oneWay = false): Solid => ({ ...v, y1: oneWay ? v.y0 + 24 : G + 300, oneWay }); this.lvl = { left: 96, right: LAY.width - 150, solids: [{ x0: -500, x1: LAY.width + 500, y0: G, y1: G + 400 }, ...LAY.solids.map(v => s(v)), ...LAY.oneway.map(v => s(v, true))] };
    // interazioni
    const say = (id: keyof typeof seen, voice: number, extra?: () => void) => () => { const d = (T as any)[id] as { nome: string; righe: string[][] }; const n = seen[id]++; extra?.(); this.speak(d.nome, d.righe[n % d.righe.length], voice); };
    this.spot('portone', X.entrance.x, 130, G - 268, say('portone', .7, () => game.audio.play('no'))); this.spot('timbratrice', X.clockin.x, 90, G - 450, say('timbratrice', 1.7, () => { game.audio.play('stamp', .7); game.shake(.2); this.fx.dust(X.clockin.x, G - 160, 0, 4, .8); })); this.spot('bacheca', X.board.x, 140, G - 440, say('bacheca', 1, () => game.audio.play('paper')));
    this.spot('portineria', X.desk.x, 230, G - 440, () => this.chat()); this.spot('caffe', X.coffee.x, 100, G - 370, say('caffe', 1.3, () => { game.audio.play('coffee'); this.boost = 12; })); this.spot('armadietti', X.lockers.x, 230, G - 345, () => { this.live = false; game.audio.play('pick'); this.o.onSwitch(this.o.id); });
    this.spot('server', 3940, 190, G - 390, say('server', .6, () => { this.prayer = 3; game.audio.play('ding', .35, 0, .5); })); this.spot('ascensore', ELX, 150, EY - 300, () => this.ride());
    // interfaccia
    const list = (Object.entries(T.postit.voci) as [string, string][]).map(([id, label]): Todo => ({ id, label, keys: ({ cammina: ['left', 'right'], salta: ['jump'], doppio: ['jump', 'jump'], scatta: ['dash'], scendi: ['down', 'jump'], parla: ['use'], ascensore: ['use'] } as Record<string, Btn[]>)[id] }));
    this.todo = new PostIt(T.postit.titolo, T.postit.fatto, list, done); const voices: Voice[] = [{ label: () => 'Riprendi', act: () => this.pause.toggle(false) }, { label: () => 'Cambia personaggio', act: () => { this.pause.toggle(false); this.live = false; this.o.onSwitch(this.o.id); } }, { label: () => `Audio: ${game.audio.muted ? 'spento' : 'acceso'}`, act: () => { game.audio.unlock(); game.toggleMute(); } }, { label: () => 'Schermo intero', act: () => game.fullscreen() }]; this.pause = new Pause(voices);
    this.veil.tint = 0x0d0c0f; this.veil.alpha = 0; this.hud.addChild(this.card.c, this.todo.c, this.menu, this.sign.c, this.talk.c, this.pause.c); this.device(); game.audio.setRoom('hub'); this.x = this.target();
  }
  private sprite(n: SprName, x: number, y: number) { const d = GEN.sprites[n], s = new Sprite(this.tex[n]); s.anchor.set(d.ax / d.w, d.ay / d.h); s.scale.set(1 / d.scale); s.position.set(x, y); return s; }
  private spot(id: Spot['id'], x: number, r: number, y: number, use: () => void) { const c = new Container(), key = new Container(); c.position.set(x, y); c.addChild(key); c.visible = false; c.eventMode = 'static'; c.cursor = 'pointer'; const s: Spot = { id, x, r, y, use, pop: 0, c, key }; c.on('pointertap', () => { if (this.near === s && this.free) s.use(); }); this.spots.push(s); }
  destroy() { game.audio.setRoom('menu'); this.fx.clear(); this.me.destroy(); this.root.destroy({ children: true }); }
  snapshot() { return { id: this.o.id }; }
  ready() { this.live = true; if (!visited) { visited = true; this.card.show(T.cartello[0], T.cartello[1]); } }
  device() {
    for (const s of this.spots) { s.key.removeChildren().forEach(c => c.destroy({ children: true })); const k = keycap('use', game.input.device, 42), t = txt(T.prompt[s.id], { size: 34, bold: true, color: COL.white }), w = (k as any).w + t.width + 50, bg = slab(w, 64, { fill: COL.ink, alpha: .93, rim: COL.gold, seed: 4, cut: 10 }), tip = new Graphics().poly([-12, 62, 12, 62, 0, 80]).fill({ color: COL.ink, alpha: .93 }); bg.x = -w / 2; k.position.set(-w / 2 + 18, 9); t.position.set(-w / 2 + (k as any).w + 30, 11); s.key.addChild(tip, bg, k, t); s.key.y = -66; if (this.mid.children.includes(this.fx.front)) this.mid.addChild(s.c); }
    this.todo.build(); this.pause.build(); this.pause.layout(this.W); this.menu.removeChildren().forEach(c => c.destroy({ children: true })); if (game.input.device !== 'touch') { const k = keycap('pause', game.input.device, 34), t = txt('Pausa', { size: 28, color: COL.pale, shadow: .9 }); t.position.set((k as any).w + 10, -1); this.menu.addChild(k, t); this.menu.alpha = .8; this.menu.eventMode = 'static'; this.menu.cursor = 'pointer'; this.menu.removeAllListeners(); this.menu.on('pointertap', () => { if (!this.talk.on && !this.script) this.pause.toggle(true); }); } this.placeMenu();
  }
  private placeMenu() { this.menu.scale.set(game.ui); this.menu.position.set(this.W - 34 - 175 * game.ui, 32); }
  layout(W: number) { this.W = W; this.rain.size(W + 40, VH + 260); this.flash.width = W + 40; this.motes.size(W, 900); this.veil.width = W; this.veil.height = VH; this.talk.layout(W); this.card.c.position.set(W / 2, 360); this.sign.layout(W); this.todo.layout(); this.pause.layout(W); this.placeMenu(); this.x = this.target(); }

  // ------------------------------------------------------------------ azioni
  get pad() { return this.free; }
  private get free() { return this.live && !this.talk.on && !this.script && !this.pause.on; }
  private mark(id: string) { if (done.has(id)) return; this.todo.check(id); try { localStorage.setItem('up.todo', [...done].join()); } catch { /* memoria non disponibile */ } }
  private speak(name: string, lines: string[], voice: number, end?: () => void) { this.zoomTo = 1.06; this.talk.say(name, lines, () => { this.zoomTo = 1; this.focus = null; end?.(); }, voice); }
  private chat() {
    const P = T.portineria; let lines: string[]; if (!met) { met = true; lines = [P.saluto[this.o.id] ?? '', ...P.prima].filter(Boolean); } else lines = P.dopo[seen.portineria++ % P.dopo.length]; this.focus = X.desk.x; this.mark('parla'); this.speak(P.nome, lines, .78);
  }
  private sound(e: string, p: number) {
    const x = (this.me.x - this.x - this.W / 2) / this.W * 1.6, w = this.me.mv.par.weight, A = game.audio;
    if (e === 'step') A.play('step', .55 + w * .6, x, 1 - w * .3); else if (e === 'land') { A.play('land', .35 + p * .6, x, 1.15 - w * .45); if (w > .8) game.shake(.18 + p * .28); else if (p > .9) game.shake(.14); if (this.me.ground?.y0 === DESK && Math.abs(this.me.x - X.desk.x - 152) < 60) this.bell(); } else A.play(e as 'jump', .8, x);
    if (e === 'jump') this.mark('salta'); if (e === 'djump') this.mark('doppio'); if (e === 'dash') this.mark('scatta');
  }
  private bell() { game.audio.play('ding', .6, 0, 1.5); this.mood = 'grump'; this.grumpT = 2.4; }

  /** corsa in ascensore: per ora si vede il cartello del piano 1 e si torna giù */
  private async ride() {
    const m = this.me; this.near = null; this.script = () => NO_CMD; const A = game.audio, door = async (to: number) => { A.play('doors', .8); const from = this.doorQ; await this.tween(.62, q => { this.doorQ = lerp(from, to, ease.io3(q)); }); if (!to) { A.play('doorsEnd', .6); game.shake(.2); } };
    A.play('ding'); this.zoomTo = 1.13; this.focus = ELX; await game.wait(.35); await door(1); this.script = () => ({ ...NO_CMD, x: Math.abs(m.x - ELX) < 14 ? 0 : Math.sign(ELX - m.x) * .62 }); await this.until(4, () => Math.abs(m.x - ELX) <= 16); this.script = () => NO_CMD; await game.wait(.2);
    this.inside = true; await this.tween(.4, q => { this.depth(q); }); this.mid.addChildAt(this.elev, this.mid.getChildIndex(this.fx.front) + 1); await door(0); await game.wait(.25); A.play('lift'); this.elevShake = 1;
    await Promise.all([this.tween(2, q => { this.floorQ = smooth(q); }), this.tween(1.7, q => { this.veil.alpha = smooth(clamp(q * 1.6 - .5)) * .93; })]); this.elevShake = 0; A.play('ding', .9, 0, 1.12); this.sign.show(4); this.mark('ascensore'); await game.wait(.7); await this.until(3.4, () => ['ok', 'use', 'back'].some(b => game.input.hit(b as Btn)) || game.input.tapped); this.sign.hide(); A.play('jump', .5);
    await game.wait(.3); A.play('lift', .8); this.elevShake = .8; await Promise.all([this.tween(1.5, q => { this.floorQ = 1 - smooth(q); }), this.tween(1.3, q => { this.veil.alpha = .93 * (1 - smooth(q)); })]); this.elevShake = 0; A.play('ding'); await door(1); this.mid.addChildAt(this.elev, this.mid.getChildIndex(this.npc)); await this.tween(.35, q => this.depth(1 - q)); this.inside = false;
    this.script = () => ({ ...NO_CMD, x: -.6 }); await game.wait(.55); this.script = null; this.zoomTo = 1; this.focus = null; await door(0);
  }
  /** aspetta che succeda qualcosa, ma non più di T secondi */
  private async until(T: number, ok: () => boolean) { const end = game.T + T; while (game.T < end && !ok()) await game.wait(0); }
  private depth(q: number) { const m = this.me; m.setScale(.68 * lerp(1, .93, q)); m.body.position.y = 0; m.view.pivot.y = 9 * q; this.dim = q; } private dim = 0;
  private tweens: { t: number; T: number; f: (q: number) => void; ok: () => void }[] = [];
  private tween(T: number, f: (q: number) => void) { return new Promise<void>(ok => { this.tweens.push({ t: 0, T, f, ok }); }); }

  // ------------------------------------------------------------------ ciclo
  private target() { const m = this.me, w = this.W; if (this.focus !== null) return clamp(lerp(this.focus, m.x, .25) - w / 2, 0, LAY.width - w); return clamp(m.x + m.facing * 110 + m.vx * .16 - w / 2, 0, LAY.width - w); }
  update(dt: number) {
    this.t += dt; const I = game.input, m = this.me, t = this.t; this.pause.update(dt); if (this.pause.on) { this.todo.update(0); return; } this.talk.update(dt);
    for (const w of [...this.tweens]) { w.t += dt; w.f(clamp(w.t / w.T)); if (w.t >= w.T) { this.tweens.splice(this.tweens.indexOf(w), 1); w.ok(); } }
    if (this.free) { if (I.hit('pause')) { this.pause.toggle(true); I.eat(); return; } if (I.hit('use') && this.near && m.grounded) { const s = this.near; I.eat(); if (s.id !== 'ascensore' && Math.abs(s.x - m.x) > 26 && s.id !== 'portineria') m.face(Math.sign(s.x - m.x)); s.use(); } }
    // personaggio: passo fisso, disegno interpolato
    if (I.hit('jump')) this.jumpP = true; if (I.hit('dash')) this.dashP = true; if (!this.free) this.jumpP = this.dashP = false; const cmd: Cmd = this.script ? this.script(dt) : this.free ? { x: I.axis, down: I.held('down'), jump: I.held('jump'), jumpP: false, dashP: false } : NO_CMD; this.boost = Math.max(0, this.boost - dt); m.boost = this.boost > 0 ? 1.34 : 1;
    this.acc += dt; const x0 = m.x; while (this.acc >= STEP) { this.acc -= STEP; const g = m.ground; m.step(STEP, { ...cmd, jumpP: this.jumpP, dashP: this.dashP }, this.lvl); if (this.jumpP && g?.oneWay && !m.ground && m.vy > 0) this.mark('scendi'); this.jumpP = this.dashP = false; } this.walked += Math.abs(m.x - x0); if (this.walked > 420) this.mark('cammina');
    if (this.dim === 0) m.view.pivot.y = 0; m.animate(dt, this.acc / STEP); if (this.boost > 0 && Math.abs(m.vx) > 200) { this.trail -= dt; if (this.trail <= 0) { this.trail = .06; this.fx.ghost(m, 0xe0a04e, .22, .26); } } this.fx.update(dt);
    // telecamera
    const tx = this.target(); this.x = damp(this.x, tx, this.focus !== null ? 3 : 5, dt); const high = this.talk.on ? Math.min(0, this.talk.top - 34 - m.y) : clamp((430 - m.y) * .75, 0, 210); this.y = damp(this.y, high, 4, dt); this.zoom = damp(this.zoom, this.zoomTo, 3.2, dt); const z = this.zoom, fy = 760, fx = this.focus !== null ? clamp(lerp(this.focus, m.x, .25) - this.x, this.W * .2, this.W * .8) : this.W / 2; this.cam.scale.set(z); this.cam.position.set(fx * (1 - z), fy * (1 - z)); const L = LAY.layers, px = Math.round(this.x * 4) / 4;
    this.far.position.set(-px * L.far.parallax, this.y * .22); this.wall.position.set(-px * L.wall.parallax, this.y * .7); this.mid.position.set(-px, this.y); this.front.position.set(-px * L.front.parallax, Math.max(0, this.y) * 1.25); this.rain.c.position.set(-20, -130); this.flash.position.set(-20, -130);
    this.world(dt, t); this.lightMe(dt); this.portineria(dt, t); this.prompts(dt); this.card.update(dt); this.sign.update(dt); if (this.live) this.todo.update(dt);
  }
  private world(dt: number, t: number) {
    this.rain.update(dt, this.x * LAY.layers.far.parallax); this.storm.update(dt); const v = this.storm.v; this.flash.alpha = v * .42; this.flames.update(dt); this.motes.update(dt, this.x); this.wins.forEach((h, i) => { h.alpha = (i === 4 ? .13 : .1) + .015 * noise1(t * .4, i) + v * .4; });
    for (const l of this.lights) { const n = l.bad ? (noise1(t * 9, 3) > .1 && noise1(t * 1.3, 5) > -.35 ? 1 : .12) : .94 + .06 * noise1(t * 3, l.seed); l.a = damp(l.a, n, 30, dt); l.s.alpha = .6 * l.a; l.k.alpha = .2 * l.a; }
    // l'orologio prova a scattare alle 18:00, e ogni volta ci ripensa
    this.clockT += dt; const c = this.clockT % 4, up = c < .12 ? c / .12 : c < .5 ? 1 + .12 * Math.sin(c * 70) * (.5 - c) : c < .8 ? 1 - ease.in3((c - .5) / .3) : .06 * Math.sin((c - .8) * 40) * Math.exp(-(c - .8) * 9); this.handM.rotation = (354 + 4.6 * up) * Math.PI / 180; const n = Math.floor(this.clockT / 4); if (n !== this.tickN) { this.tickN = n; const d = Math.abs(this.x + this.W / 2 - 2900) / 1700; if (d < 1) game.audio.play('clock', 1.6 * (1 - d)); }
    this.ledT -= dt; this.prayer = Math.max(0, this.prayer - dt); if (this.ledT <= 0) { this.ledT = this.prayer > 0 ? .05 : .13; this.leds.clear(); GEN.leds.forEach(([x, y], i) => { const w = this.prayer > 0, on = w ? Math.sin(t * 9 - (x - 3800) * .03 - y * .02) > 0 : Math.random() < .72; if (on) this.leds.rect(x, y, 5, 4).fill(w ? 0xffc46b : i % 9 === 0 ? 0xf39a3c : i % 5 === 0 ? 0x7fc9c8 : 0xc6d58e); }); }
    this.steamT -= dt; if (this.steamT <= 0) { this.steamT = .34; this.fx.emit({ tex: shapes().puff[Math.floor(Math.random() * 3)], x: X.coffee.x - 14 + Math.random() * 8 - 4, y: G - 98, vx: Math.random() * 10 - 5, vy: -34, drag: .4, life: 1.5, r: Math.random() * 6, vr: .5, s0: .07, s1: .26, a0: .3, a1: 0, hold: .1, tint: 0xe6d6c4, back: true }); }
    this.paperT -= dt; if (this.paperT <= 0) { this.paperT = 5 + Math.random() * 6; this.sheet(3150 + Math.random() * 1200); if (Math.random() < .4) this.sheet(1300 + Math.random() * 900); }
    const s = this.elevShake; this.elev.x = s * noise1(t * 22, 1) * 2.2; if (this.inside) this.me.view.x += this.elev.x; this.doorL.x = ELX - 121 * this.doorQ; this.doorR.x = ELX + 121 * this.doorQ; this.elevGlow.alpha = .14 + .1 * this.doorQ + .02 * noise1(t * 2, 9); this.needle.rotation = -Math.PI / 2 + (lerp(0, 1, this.floorQ) + .5) / 9 * Math.PI + .02 * Math.sin(t * 9) * (.3 + s);
  }
  /** un foglio che si stacca dall'archivio e scende dondolando */
  private sheet(x: number) { const s = new Sprite(shapes().page), y0 = 60 + Math.random() * 120, sd = Math.random() * 9, y1 = G - 4; s.anchor.set(.5); s.tint = 0xcfc4b8; this.fx.timed(s, 7, q => { const u = Math.min(1, q * 1.25), y = lerp(y0, y1, u), sw = Math.sin(u * 13 + sd) * (1 - u); s.position.set(x + sw * 110 + u * 60, y); s.rotation = u < 1 ? sw * .9 : 1.45; s.scale.set(.36 * (u < 1 ? .55 + .45 * Math.abs(Math.cos(u * 13 + sd)) : 1), u < 1 ? .36 : .14); s.alpha = clamp(q * 12) * clamp((1 - q) * 6); }); }
  private lightMe(dt: number) {
    const m = this.me; let w = 0; for (const [i, [x]] of GEN.lamps.entries()) w = Math.max(w, clamp(1 - Math.abs(m.x - x) / 260) * this.lights[i].a); w = Math.max(w, clamp(1 - Math.abs(m.x - ELX) / 230) * .8); const f = this.storm.v * .25, d = 1 - this.dim * .22, k = [lerp(.93, 1.07, w) + f, lerp(.93, 1.01, w) + f, lerp(.98, .93, w) + f]; const u = m.rig.uniforms.uAmb; for (let i = 0; i < 3; i++) { this.tint[i] = damp(this.tint[i], k[i] * d, 8, dt); u[i] = this.tint[i]; }
  }
  // ------------------------------------------------------------------ la portineria ha un monitor al posto della testa
  private portineria(dt: number, t: number) {
    const d = Math.abs(this.me.x - X.desk.x), close = d < 520; this.awake = damp(this.awake, close ? 1 : 0, 4, dt); this.grumpT -= dt; this.mood = this.grumpT > 0 ? 'grump' : this.awake > .5 ? (this.talk.talking && this.focus === X.desk.x ? 'talk' : 'calm') : 'saver'; const look = clamp((this.me.x - X.desk.x) / 260, -1, 1) * this.awake;
    this.head.rotation = .03 * Math.sin(t * .9) + look * .07 + (this.mood === 'saver' ? .13 : 0) + (this.mood === 'talk' ? .025 * Math.sin(t * 13) : 0); this.head.y = -94 + Math.sin(t * 1.7) * 2 + (this.mood === 'saver' ? 7 : 0); this.npc.scale.y = 1 + .008 * Math.sin(t * 1.7);
    const g = this.face.clear(), c = 0xc6e39a, B = (x: number, y: number, w: number, h: number, a = 1) => g.rect(x, y, w, h).fill({ color: c, alpha: a }); this.blink -= dt; if (this.blink < -.13) this.blink = 1.4 + Math.random() * 3.4; const shut = this.blink < 0, ex = look * 9, ey = -74 - clamp((G - this.me.y) / 500) * 6;
    if (this.mood === 'saver') { this.bx += this.bvx * dt; this.by += this.bvy * dt; if (Math.abs(this.bx) > 36) { this.bvx = -Math.sign(this.bx) * 26; } if (this.by > -45) this.bvy = -19; if (this.by < -92) this.bvy = 19; const x = this.bx, y = this.by, z = 8; g.poly([x - z, y - z, x + z, y - z, x + z, y - z * .45, x - z * .1, y + z * .45, x + z, y + z * .45, x + z, y + z, x - z, y + z, x - z, y + z * .45, x + z * .1, y - z * .45, x - z, y - z * .45]).fill({ color: c, alpha: .8 }); }
    else if (this.mood === 'grump') { for (const s of [-1, 1]) { B(ex + s * 20 - 8, ey - 2, 16, 7); g.poly([ex + s * 32, ey - 17, ex + s * 9, ey - 8, ex + s * 9, ey - 3, ex + s * 32, ey - 12]).fill(c); } B(ex - 13, ey + 26, 26, 4); }
    else { for (const s of [-1, 1]) shut ? B(ex + s * 20 - 7, ey + 2, 14, 3) : B(ex + s * 20 - 6, ey - 9, 12, 18); const o = this.mood === 'talk' ? 3 + 9 * Math.abs(Math.sin(t * 17) * Math.sin(t * 7.3)) : 3; B(ex - 12, ey + 24 - o / 2, 24, o); }
    for (let y = -103; y < -35; y += 6) g.rect(-50, y, 101, 1.6).fill({ color: 0x0b100c, alpha: .45 }); B(-49, -103 + ((t * 26) % 66), 100, 5, .07);
  }
  private prompts(dt: number) {
    let best: Spot | null = null, bd = 1e9; if (this.free && this.me.grounded) for (const s of this.spots) { const d = Math.abs(this.me.x - s.x), low = s.id === 'portineria' ? DESK - 4 : s.id === 'ascensore' ? EY - 4 : G - 60; if (d < s.r && this.me.y >= low && d / s.r < bd) { best = s; bd = d / s.r; } } this.near = best;
    for (const s of this.spots) { s.pop = clamp(s.pop + dt / .17 * (s === best ? 1 : -1.4)); s.c.visible = s.pop > 0; if (s.c.visible) { const e = s === best ? ease.outBack(s.pop, 1.6) : s.pop; s.c.scale.set(e * game.ui); s.c.alpha = clamp(s.pop * 2); s.c.y = s.y + Math.sin(this.t * 3) * 3; } }
  }
  /** usati dai test */
  get info() { return { x: Math.round(this.me.x), y: Math.round(this.me.y), state: this.me.state, near: this.near?.id ?? null, talk: this.talk.on, free: this.free, floor: this.floorQ, door: this.doorQ, done: [...done], cam: Math.round(this.x) }; }
}
void hero;
