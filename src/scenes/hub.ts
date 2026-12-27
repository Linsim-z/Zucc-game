import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { Actor, Cmd, Level, NO_CMD, Solid } from '../characters/actor';
import { KITS } from '../characters/skills';
import { loadArt } from '../characters/skills/art';
import { Arena } from '../combat/arena';
import { Dummy } from '../combat/dummy';
import { Kit } from '../combat/kit';
import { Scene, VH, game } from '../engine/app';
import { characterTexture } from '../engine/assets';
import type { Btn } from '../engine/input';
import { clamp, damp, ease, lerp } from '../engine/math';
import { Flames, Motes, Storm, halo } from '../fx/ambient';
import { Diorama, Props } from '../fx/diorama';
import { Fx, shapes } from '../fx/fx';
import { Lamps } from '../fx/lamps';
import { Dials } from '../ui/dials';
import { Nudge } from '../ui/nudge';
import { Pause, PauseHint, Voice } from '../ui/pause';
import { PostIt, Todo } from '../ui/postit';
import { Shelf } from '../ui/shelf';
import { Card, Talk } from '../ui/talk';
import { tip } from '../ui/ui';
import GEN from './hub.generated.json';
import LAY from './hub.layout.json';
import { things } from './hub.hits';
import { Life } from './hub.life';
import { LAMPS, VENT, atrium } from './hub.set';
import { T } from './hub.text';
import { Lift } from './lift';

/**
 * ATRIO DELLA TORRE: il luogo da cui si parte. In fondo a destra c'è l'ascensore per il piano 1. Qui si ha solo l'attacco base:
 * c'è un misirizzi per sfogarsi, e quasi tutto il resto risponde ai colpi (hub.hits.ts).
 * Che cosa sta dove è in hub.set.ts, che cosa si muove da solo in hub.life.ts, le parole in hub.text.ts.
 */
const G = LAY.ground, X = LAY.props, EY = G - 46, ELX = X.elevator.x, DESK = G - 138, SRV = 3940, STEP = 1 / 120;
interface Spot { id: keyof typeof T.prompt; x: number; r: number; y: number; use: () => void; pop: number; c: Container; key: Container }

interface HubOpts { id: string; onSwitch: (id: string) => void; /** `foe`: creatura da affrontare, scelta nel Registro */ onGym: (id: string, foe?: string) => void; onFloor: (id: string) => void }
export async function makeHub(o: HubOpts): Promise<Scene> {
  const [props, face] = await Promise.all([Props.load('hub', GEN), characterTexture(o.id), loadArt('foe'), loadArt(o.id)]); return new Hub(o, props, face);
}

const seen = { portineria: 0, timbratrice: 0, bacheca: 0, caffe: 0, server: 0, portone: 0 } as Record<string, number>; let met = false, visited = false; const done = new Set<string>();
try { for (const k of (localStorage.getItem('up.todo') ?? '').split(',')) if (k) done.add(k); } catch { /* memoria non disponibile */ }

class Hub implements Scene {
  readonly name = 'hub'; readonly kit = 'solo'; readonly root = new Container(); private cam = new Container(); private tags = new Container(); private hud = new Container(); private d: Diorama; private mid: Container; private life: Life;
  private storm = new Storm(); private motes = new Motes(1920, 900, 60); private flames: Flames[] = []; private fx = new Fx(); private lamps: Lamps; private leds = new Graphics(); private ledT = 0; private prayer = 0;
  private lift: Lift;
  private npc = new Container(); private head = new Container(); private face = new Graphics(); private mood: 'saver' | 'calm' | 'talk' | 'grump' = 'saver'; private awake = 0; private blink = 2; private bx = 0; private by = -70; private bvx = 26; private bvy = 19; private grumpT = 0;
  /** attacco base: la stessa macchina della sala formazione, con un solo quadrante */ readonly A = new Arena(G, [110, LAY.width - 164], this.fx); readonly k: Kit; private dials: Dials; private nudge: Nudge; private monday: Dummy; private down = false; private blows = 0; private hudQ = 0;
  readonly me: Actor; private lvl: Level; private acc = 0; private jumpP = false; private dashP = false; private spots: Spot[] = []; private near: Spot | null = null; private talk = new Talk(); private card = new Card(); private todo: PostIt; private pause: Pause; private shelf = new Shelf(this.hud, foe => { this.live = false; this.o.onGym(this.o.id, foe); }); private menu = new PauseHint(() => { if (!this.talk.on && !this.script) this.pause.toggle(true); }); private veil = new Sprite(Texture.WHITE);
  private W = 1920; private x = 0; private y = 0; private zoom = 1; private zoomTo = 1; private t = 0; private live = false; private script: (() => Cmd) | null = null; private boost = 0; private trail = 0; private walked = 0; private paperT = 4; private steamT = 0; private focus: number | null = null; private tint = [1, 1, 1];

  constructor(private o: HubOpts, private props: Props, face: Texture) {
    const d = this.d = atrium(props), mid = this.mid = d.plane(1);
    this.cam.addChild(d.back, d.near, this.motes.c, d.front, this.tags); this.root.addChild(this.cam, this.A.over, this.veil, this.hud);
    this.lamps = new Lamps(d, LAMPS, G, 5);
    const fire = (pts: number[][], x: number, y: number, k: number) => { const f = new Flames(pts.map(([a, b]) => [x + a, y + b]), k); mid.addChild(f.c); this.flames.push(f); }; fire(GEN.candles, SRV, G, 1); fire(GEN.chandelier, SRV, 330, .9); fire(GEN.standFlame, X.registry.x, G, 1.05); this.leds.position.set(SRV, G); mid.addChild(this.leds, halo(X.coffee.x - 14, G - 230, 150, 0xe8a052, .3), halo(SRV, G - 40, 260, 0xf0a452, .2, .5), halo(X.registry.x - 20, G - 270, 190, 0xf0b060, .26, .8));
    const at = (n: string, x: number, y: number) => props.sprite(n, x, y); this.lift = new Lift(props, GEN.arch, ELX, EY);
    // portineria
    this.npc.position.set(X.desk.x, DESK + 18); this.head.position.set(0, -94); this.head.addChild(halo(0, -70, 130, 0xb9d98a, .16), at('npcHead', 0, 0), this.face); this.npc.addChild(at('npcBody', 0, 0), this.head);
    this.me = new Actor(o.id, face, this.fx); this.me.setPos(X.entrance.x + 170, G); this.me.onEvent = (e, p) => this.sound(e, p);
    const A = this.A, desk = [at('desk', X.desk.x, G), at('deskTop', X.desk.x, DESK)]; mid.addChild(this.lift.c, this.npc, ...desk, A.world); this.life = new Life(d, this.fx, mid);
    const s = (v: { x0: number; x1: number; y0: number }, oneWay = false): Solid => ({ ...v, y1: oneWay ? v.y0 + 24 : G + 300, oneWay }); this.lvl = { left: 96, right: LAY.width - 150, solids: [{ x0: -500, x1: LAY.width + 500, y0: G, y1: G + 400 }, ...LAY.solids.map(v => s(v)), ...LAY.oneway.map(v => s(v, true))] };
    // si può colpire: il misirizzi del lunedì, e gli oggetti che rispondono
    this.k = new Kit(this.me, A, { ...KITS[o.id], aura: undefined, veil: undefined }); A.join(this.me, this.k, this.lvl); this.monday = A.addFoe(new Dummy(A, VENT, 'still', 5)) as Dummy; this.monday.tie = 70; this.nudge = new Nudge(this.k); this.dials = new Dials(this.k, true);
    things(A, { by: d.by, desk, papers: (x, y, n) => { for (let i = 0; i < n; i++) this.life.leaflet(x + (Math.random() - .5) * 120, y - Math.random() * 60); }, dust: (x, y) => this.fx.dust(x, y, 0, 3, .7), bell: () => this.bell(), leds: () => { this.prayer = 1.2; }, door: () => game.audio.play('ding', .5),
      coffee: free => { for (let i = 0; i < 5; i++) this.steam(1.5); if (free) { game.audio.play('coffee'); this.boost = 12; } } });
    // interazioni
    const say = (id: keyof typeof seen, voice: number, extra?: () => void) => () => { const d = (T as any)[id] as { nome: string; righe: string[][] }; const n = seen[id]++; extra?.(); this.speak(d.nome, d.righe[n % d.righe.length], voice); };
    this.spot('portone', X.entrance.x, 130, G - 268, say('portone', .7, () => game.audio.play('no'))); this.spot('timbratrice', X.clockin.x, 90, G - 450, say('timbratrice', 1.7, () => { game.audio.play('stamp', .7); game.shake(.2); this.fx.dust(X.clockin.x, G - 160, 0, 4, .8); })); this.spot('bacheca', X.board.x, 140, G - 440, say('bacheca', 1, () => game.audio.play('paper')));
    this.spot('portineria', X.desk.x, 230, G - 440, () => this.chat()); this.spot('caffe', X.coffee.x, 100, G - 370, say('caffe', 1.3, () => { game.audio.play('coffee'); this.boost = 12; })); this.spot('armadietti', X.lockers.x, 230, G - 345, () => { this.live = false; game.audio.play('pick'); this.o.onSwitch(this.o.id); });
    this.spot('formazione', X.gym.x, 95, G - 440, () => { this.mark('formazione'); this.live = false; game.audio.play('pick'); this.o.onGym(this.o.id); });
    this.spot('registro', X.registry.x, 90, G - 372, () => this.read()); this.spot('server', 3940, 190, G - 390, say('server', .6, () => { this.prayer = 3; game.audio.play('ding', .35, 0, .5); })); this.spot('ascensore', ELX, 150, EY - 300, () => this.ride());
    // interfaccia
    const list = (Object.entries(T.postit.voci) as [string, string][]).map(([id, label]): Todo => ({ id, label, keys: ({ cammina: ['left', 'right'], salta: ['jump'], doppio: ['jump', 'jump'], scatta: ['dash'], attacca: ['hit'], scendi: ['down', 'jump'], parla: ['use'], formazione: ['use'], registro: ['use'], ascensore: ['use'] } as Record<string, Btn[]>)[id] }));
    this.todo = new PostIt(T.postit.titolo, T.postit.fatto, list, done); const voices: Voice[] = [{ label: () => 'Riprendi', act: () => this.pause.toggle(false) }, { label: () => 'Registro delle Presenze', act: () => { this.pause.toggle(false); this.read(); } }, { label: () => 'Cambia personaggio', act: () => { this.pause.toggle(false); this.live = false; this.o.onSwitch(this.o.id); } }, { label: () => `Audio: ${game.audio.muted ? 'spento' : 'acceso'}`, act: () => { game.audio.unlock(); game.toggleMute(); } }, { label: () => 'Schermo intero', act: () => game.fullscreen() }]; this.pause = new Pause(voices);
    this.veil.tint = 0x0d0c0f; this.veil.alpha = 0; this.hud.addChild(this.dials.c, this.card.c, this.todo.c, this.menu.c, this.talk.c, this.pause.c); this.device(); game.audio.setRoom('hub'); this.x = this.target();
  }
  private spot(id: Spot['id'], x: number, r: number, y: number, use: () => void) { const c = new Container(), key = new Container(); c.position.set(x, y); c.addChild(key); c.visible = false; c.eventMode = 'static'; c.cursor = 'pointer'; const s: Spot = { id, x, r, y, use, pop: 0, c, key }; c.on('pointertap', () => { if (this.near === s && this.free && !this.k.cast) s.use(); }); this.spots.push(s); }
  destroy() { game.audio.setRoom('menu'); this.shelf.destroy(); this.k.stop(true); this.A.destroy(); this.me.destroy(); this.root.destroy({ children: true }); this.props.free(); }
  snapshot() { return { id: this.o.id }; }
  ready() { this.live = true; this.shelf.warm(); if (!visited) { visited = true; this.card.show(T.cartello[0], T.cartello[1]); } }
  device() {
    for (const s of this.spots) { s.key.removeChildren().forEach(c => c.destroy({ children: true })); s.key.addChild(tip(T.prompt[s.id], game.input.device)); this.tags.addChild(s.c); }
    this.todo.build(); this.pause.build(); this.pause.layout(this.W); this.menu.build(); this.menu.layout(this.W); this.shelf.device(); this.dials.device(); this.nudge.device();
  }
  layout(W: number) { this.W = W; this.motes.size(W, 900); this.veil.width = W; this.veil.height = VH; this.talk.layout(W); this.card.c.position.set(W / 2, 360); this.todo.layout(); this.pause.layout(W); this.shelf.layout(W); this.menu.layout(W); this.dials.layout(W); this.x = this.target(); }

  // ------------------------------------------------------------------ azioni
  get pad() { return this.free; }
  private get free() { return this.live && !this.talk.on && !this.script && !this.pause.on && !this.shelf.on; }
  private read() { if (this.shelf.on) return; this.mark('registro'); this.shelf.open(); }
  private mark(id: string) { if (done.has(id)) return; this.todo.check(id); try { localStorage.setItem('up.todo', [...done].join()); } catch { /* memoria non disponibile */ } }
  private speak(name: string, lines: string[], voice: number, end?: () => void) { this.zoomTo = 1.06; this.talk.say(name, lines, () => { this.zoomTo = 1; this.focus = null; end?.(); }, voice); }
  private chat() {
    const P = T.portineria; let lines: string[]; if (!met) { met = true; lines = [P.saluto[this.o.id] ?? '', ...P.prima].filter(Boolean); } else lines = P.dopo[seen.portineria++ % P.dopo.length]; this.focus = X.desk.x; this.mark('parla'); this.speak(P.nome, lines, .78);
  }
  private sound(e: string, p: number) {
    const x = (this.me.x - this.x - this.W / 2) / this.W * 1.6, w = this.me.mv.par.weight, A = game.audio;
    if (e === 'step') A.play('step', .55 + w * .6, x, 1 - w * .3); else if (e === 'land') { this.d.gust(this.me.x, 26 * p); A.play('land', .35 + p * .6, x, 1.15 - w * .45); if (w > .8) game.shake(.18 + p * .28); else if (p > .9) game.shake(.14); if (this.me.ground?.y0 === DESK && Math.abs(this.me.x - X.desk.x - 152) < 60) this.bell(); } else A.play(e as 'jump', .8, x);
    if (e === 'jump') this.mark('salta'); if (e === 'djump') this.mark('doppio'); if (e === 'dash') { this.mark('scatta'); this.d.gust(this.me.x, 18, 200); }
  }
  private bell() { game.audio.play('ding', .6, 0, 1.5); this.mood = 'grump'; this.grumpT = 2.4; }

  /** si sale: chi si comanda entra, le porte si chiudono, la lancetta comincia a muoversi e la scena passa al piano */
  private async ride() {
    const m = this.me; this.near = null; this.zoomTo = 1.13; this.focus = ELX; this.mark('ascensore');
    await this.lift.board({ me: m, drive: f => { this.script = f; }, over: () => this.mid.addChildAt(this.lift.c, this.mid.getChildIndex(this.A.world)) }); void this.lift.travel(1, q => { this.veil.alpha = q * .8; }, 1.7); await game.wait(1); this.live = false; this.o.onFloor(this.o.id);
  }

  // ------------------------------------------------------------------ ciclo
  private target() { const m = this.me, w = this.W; if (this.focus !== null) return clamp(lerp(this.focus, m.x, .25) - w / 2, 0, LAY.width - w); return clamp(m.x + m.facing * 110 + m.vx * .16 - w / 2, 0, LAY.width - w); }
  update(dt: number) {
    this.t += dt; const I = game.input, m = this.me, t = this.t, A = this.A, k = this.k; this.pause.update(dt); if (this.pause.on) { this.todo.update(0); return; } if (this.shelf.on) { this.shelf.update(dt); this.cam.visible = !this.shelf.full; return; } this.talk.update(dt);
    if (this.free) { if (I.hit('pause')) { this.pause.toggle(true); I.eat(); return; } if (I.hit('hit')) k.press(4); if (I.hit('use') && this.near && m.grounded && !k.cast) { const s = this.near; I.eat(); if (s.id !== 'ascensore' && Math.abs(s.x - m.x) > 26 && s.id !== 'portineria') m.face(Math.sign(s.x - m.x)); s.use(); } }
    k.hold = this.free && I.held('hit');
    // personaggio: passo fisso, disegno interpolato
    if (I.hit('jump')) this.jumpP = true; if (I.hit('dash')) this.dashP = true; if (!this.free) this.jumpP = this.dashP = false; const cmd: Cmd = this.script ? this.script() : this.free ? { x: I.axis, down: I.held('down'), jump: I.held('jump'), jumpP: false, dashP: false } : NO_CMD; if (this.free) this.boost = Math.max(0, this.boost - dt); m.boost = this.boost > 0 ? 1.34 : 1;
    const sim = A.rate(dt); this.acc += sim; const x0 = m.x; while (this.acc >= STEP) { this.acc -= STEP; const g = m.ground; m.step(STEP, k.step(STEP, { ...cmd, jumpP: this.jumpP, dashP: this.dashP }), this.lvl); A.step(STEP); if (this.jumpP && g?.oneWay && !m.ground && m.vy > 0) this.mark('scendi'); this.jumpP = this.dashP = false; } this.walked += Math.abs(m.x - x0); if (this.walked > 420) this.mark('cammina');
    if (!this.lift.dim) m.view.pivot.y = 0; m.animate(sim, this.acc / STEP); k.animate(dt); if (this.boost > 0 && Math.abs(m.vx) > 200) { this.trail -= dt; if (this.trail <= 0) { this.trail = .06; this.fx.ghost(m, 0xe0a04e, .22, .26); } } A.animate(dt, sim); this.fists();
    // telecamera: segue, sale con chi salta in alto e, quando si parla, viene avanti davvero (i fogli vicini crescono di più)
    this.x = damp(this.x, this.target(), this.focus !== null ? 3 : 5, dt); const high = this.talk.on ? Math.min(0, this.talk.top - 34 - m.y) : clamp((430 - m.y) * .75, 0, 210); this.y = damp(this.y, high, 4, dt); this.zoom = damp(this.zoom, this.zoomTo, 3.2, dt);
    const z = this.zoom, w = this.W / 2, C = Math.round((this.x + w) * 4) / 4, up = this.y - (z - 1) * 190; A.view = { x: C - w / z, y: -400, w: this.W / z, h: VH + 800 }; this.d.update(dt, C, up, this.W, z, m); this.tags.scale.set(z); this.tags.position.copyFrom(this.mid.position);
    this.world(dt, t); this.lightMe(dt); this.portineria(dt, t); this.prompts(dt); this.card.update(dt); if (this.live) this.todo.update(dt);
    this.nudge.update(dt, this.free); this.dials.update(dt); this.hudQ = damp(this.hudQ, this.free ? 1 : 0, 9, dt); this.dials.c.alpha = this.hudQ; this.dials.c.visible = this.hudQ > .01;
  }
  /** quello che un colpo smuove attorno: aria, piccioni, chi dorme. E il lunedì, che torna sempre */
  private fists() {
    const m = this.me, k = this.k, C = T.colpi, d = this.monday; if (k.bashes !== this.blows) { this.blows = k.bashes; this.card.hide(); if (k.chain >= 3 || k.bashes >= 3) this.mark('attacca'); this.d.gust(m.x + m.facing * 90, 15, 260); if (this.life.noise(m.x)) this.A.word(C.assopito, 4376, G - 250, { size: 32, ui: true, T: 1.8 }); }
    const ko = d.ko > 0; if (ko !== this.down) { this.down = ko; this.A.word(C.lunedi[ko ? 0 : 1], d.x, G - 290, { size: 42, T: 1.5, color: ko ? undefined : 0xd9a85c }); }
  }
  private steam(k = 1) { this.fx.emit({ tex: shapes().puff[Math.floor(Math.random() * 3)], x: X.coffee.x - 14 + Math.random() * 8 - 4, y: G - 104, vx: (Math.random() * 10 - 5) * k * 3, vy: -34 * k, drag: .4, life: 1.5, r: Math.random() * 6, vr: .5, s0: .07, s1: .26 * k, a0: .3 * k, a1: 0, hold: .1, tint: 0xe6d6c4, back: true }); }
  private world(dt: number, t: number) {
    this.storm.update(dt); this.flames.forEach(f => f.update(dt)); this.motes.update(dt, this.x); const m = this.me; this.lamps.update(dt, m); this.life.update(dt, { C: this.x + this.W / 2, W: this.W, me: { x: m.x, y: m.y, vx: m.vx, ground: m.grounded }, bolt: this.storm.v });
    this.ledT -= dt; this.prayer = Math.max(0, this.prayer - dt); if (this.ledT <= 0) { this.ledT = this.prayer > 0 ? .05 : .13; this.leds.clear(); GEN.leds.forEach(([x, y], i) => { const w = this.prayer > 0, on = w ? Math.sin(t * 9 - x * .03 - y * .02) > 0 : Math.random() < .72; if (on) this.leds.rect(x, y, 5, 4).fill(w ? 0xffc46b : i % 9 === 0 ? 0xf39a3c : i % 5 === 0 ? 0x7fc9c8 : 0xc6d58e); }); }
    this.steamT -= dt; if (this.steamT <= 0) { this.steamT = .34; this.steam(); }
    this.paperT -= dt; if (this.paperT <= 0) { this.paperT = 5 + Math.random() * 6; this.life.leaflet(3150 + Math.random() * 1200, 60 + Math.random() * 120); }
    this.lift.update(dt);
  }
  private lightMe(dt: number) {
    const m = this.me; let w = this.lamps.at(m.x); w = Math.max(w, clamp(1 - Math.abs(m.x - ELX) / 230) * .8); const f = this.storm.v * .25, d = 1 - this.lift.dim * .22, k = [lerp(.93, 1.07, w) + f, lerp(.93, 1.01, w) + f, lerp(.98, .93, w) + f]; const u = m.rig.uniforms.uAmb; for (let i = 0; i < 3; i++) { this.tint[i] = damp(this.tint[i], k[i] * d, 8, dt); u[i] = this.tint[i]; }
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
    if (best) this.card.hide();   // il cartello d'arrivo lascia il posto al suggerimento
    for (const s of this.spots) { s.pop = clamp(s.pop + dt / .17 * (s === best ? 1 : -1.4)); s.c.visible = s.pop > 0; if (s.c.visible) { const e = s === best ? ease.outBack(s.pop, 1.6) : s.pop; s.c.scale.set(e * game.ui); s.c.alpha = clamp(s.pop * 2); s.c.y = s.y + Math.sin(this.t * 3) * 3; } }
  }
  /** usati dai test */
  get info() { return { x: Math.round(this.me.x), y: Math.round(this.me.y), state: this.me.state, near: this.near?.id ?? null, talk: this.talk.on, free: this.free, floor: this.lift.floor, door: this.lift.q, done: [...done], cam: Math.round(this.x), cast: this.k.cast?.i ?? -1, bashes: this.k.bashes, dealt: this.A.dealt, monday: { x: Math.round(this.monday.x), hp: this.monday.hp, ko: this.monday.ko > 0 }, boost: this.boost > 0, nudge: this.nudge.c.visible }; }
}
