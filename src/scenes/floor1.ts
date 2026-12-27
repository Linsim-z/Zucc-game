import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { Actor, Cmd, Level, NO_CMD } from '../characters/actor';
import { loadArt } from '../characters/skills/art';
import { KITS, needs } from '../characters/skills';
import { Arena } from '../combat/arena';
import type { Foe } from '../combat/foe';
import { Kit, Skill } from '../combat/kit';
import { Scene, VH, game } from '../engine/app';
import { characterTexture } from '../engine/assets';
import type { Btn } from '../engine/input';
import { clamp, damp, ease, lerp, smooth } from '../engine/math';
import { freeFoes, holdFoes, loadFoes, part } from '../foes/art';
import { Pal } from '../foes/pal';
import { Motes } from '../fx/ambient';
import { Diorama, HORIZON, Props, PropsData, floorY } from '../fx/diorama';
import { shapes } from '../fx/fx';
import { BossBar } from '../ui/bossbar';
import { Dials } from '../ui/dials';
import { Nudge } from '../ui/nudge';
import { Pause, PauseHint, Voice } from '../ui/pause';
import { PostIt, Todo } from '../ui/postit';
import { Shelf } from '../ui/shelf';
import { Slip } from '../ui/slip';
import { Spots } from '../ui/spots';
import { Card, Talk } from '../ui/talk';
import { COL } from '../ui/ui';
import GEN from './floor1.generated.json';
import LAY from './floor1.layout.json';
import { Life } from './floor1.life';
import { GLOWS, STEPS, openspace } from './floor1.set';
import { T } from './floor1.text';
import { Lift, Rider } from './lift';
import { Hall, RoomDef, Rooms, Spawn, shelfTop } from './rooms';

/**
 * PIANO 1, OPEN SPACE. Si arriva in ascensore, si attraversano cinque stanze, si riparte in ascensore.
 * Che cosa sta dove: floor1.set.ts. Chi arriva in ogni stanza: floor1.layout.json. Le parole: floor1.text.ts.
 * Che cosa si muove da solo: floor1.life.ts. Come funzionano stanze e cancelli: rooms.ts.
 */
const G = LAY.ground, WIDTH = LAY.width, STEP = 1 / 120, BTN: Btn[] = ['a1', 'a2', 'a3', 'ult'], EDGE: [number, number] = [150, WIDTH - 150], ROOMS = LAY.rooms as unknown as RoomDef[];
/** dopo una sconfitta si riprova dalla stanza in cui si è caduti; `floor` = si rifà il piano da capo */
const RETRY: 'room' | 'floor' = 'room';
/** Pazienza che ridanno la macchina del caffè e la tazza lasciata da chi va a casa; secondi di tregua dopo un colpo */
const COFFEE = 60, CUP = 18, GRACE = .8;

export interface FloorOpts { id: string; onHub: (id: string) => void; onAgain: (id: string) => void; /** comincia davanti a questa stanza (prove) */ from?: number; /** creature del Registro da aggiungere in fondo a quella stanza (prove) */ guests?: string[] }
/** chi abita già qui; gli altri nomi che si leggono nelle stanze vengono dal catalogo, con i loro disegni */
const LOCALS = ['numb', 'toast', 'postits', 'chair', 'priority'];
type Cast = Rooms['cast'];
async function others(o: FloorOpts): Promise<Cast> {
  const ids = [...new Set([...ROOMS.flatMap(r => (r.waves ?? []).flat().map(s => s[0])), ...(o.guests ?? [])])].filter(k => !LOCALS.includes(k)); if (!ids.length) return {}; const { FOES, sheetsOf } = await import('../foes'); o.guests = o.guests?.filter(k => FOES[k]); await holdFoes('piano', sheetsOf(ids.filter(k => FOES[k]))); return FOES;
}
export async function makeFloor1(o: FloorOpts): Promise<Scene> {
  const [tex, props, cast] = await Promise.all([characterTexture(o.id), Props.load('openspace', GEN as unknown as PropsData), loadFoes().then(() => others(o)), loadArt('foe'), loadArt(o.id), ...needs(o.id).map(n => characterTexture(n))]); return new Floor1(o, tex, props, cast);
}

const done = new Set<string>(); try { for (const k of (localStorage.getItem('up.todo1') ?? '').split(',')) if (k) done.add(k); } catch { /* memoria non disponibile */ }
let losses = 0;
/** senza più Pazienza ci si siede per terra, testa bassa */
const SLUMP: Skill = { name: '', cd: 0, T: 999, text: '', icon() {}, cancel: 999, blend: .4, clip: (p, c, k) => { const q = smooth(clamp(k.t / .8)); k.a.mv.crouch(p, c); p.head += 26 * q + 1.6 * Math.sin(k.t * 1.5); p.tor += 9 * q + Math.sin(k.t * 1.5); p.y += 5 * q; } };
const LOOK = ['tuft', 'bob', 'bald', 'tuft'], MUG = ['mt-mugG', 'mt-mugR', 'mt-mugG', 'mt-mugR'];
/** dove si fermano i colleghi rimandati a casa, e quale stanza bisogna aver liberato perché ci siano */
const PALS: [x: number, room: number, text: number][] = [[7520, 1, 0], [8080, 1, 3], [11080, 2, 2], [14230, 3, 1]];

class Floor1 implements Scene {
  readonly name = 'floor1'; readonly kit = true; readonly root = new Container(); private cam = new Container(); private hud = new Container(); private tags = new Container(); private veil = new Sprite(Texture.WHITE); private motes = new Motes(1920, 900, 54);
  readonly A: Arena; readonly me: Actor; readonly k: Kit; readonly d: Diorama; private mid: Container; private life: Life; readonly rooms: Rooms; private lvl: Level; private into: Lift; private out: Lift; private pals: { p: Pal; room: number; n: number; text: number }[] = []; private cups: { c: Container; x: number; t: number }[] = [];
  private dials: Dials; private nudge: Nudge; private bossbar: BossBar | null = null; private card = new Card(); private talk = new Talk(); private slip = new Slip(); private spots = new Spots(); private pause: Pause; private shelf = new Shelf(this.hud); private menu = new PauseHint(() => { if (this.free) this.pause.toggle(true); }); private todo: PostIt; private arrow = new Graphics(); private arrowT = 0;
  private acc = 0; private jumpP = false; private dashP = false; private W = 1920; private x = 0; private y = 0; private z = 1; private t = 0; private live = false; private script: (() => Cmd) | null = null; private over = false; private focus: number | null = null; private zoomTo = 1; private lounge = 1; private hudQ = 0; private heat = 0; private tint = [1, 1, 1];
  /** per il cartellino di fine piano */ private clock = 0; private home = 0; private shelved = 0; private counted = new Set<unknown>(); /** com'erano i conti entrando nella stanza: chi riprova riparte da qui */ private tab = [0, 0]; private breaks = 0; private coffee = false; private seen: Record<string, number> = {}; private last = -1;

  constructor(private o: FloorOpts, tex: Texture, props: Props, cast: Cast) {
    const d = this.d = openspace(props), mid = this.mid = d.plane(1), A = this.A = new Arena(G, [...EDGE]); A.grace = GRACE; A.defeat = () => this.lose(); A.onLeave = f => this.count(f); this.life = new Life(d, A.fx, mid);
    this.me = new Actor(o.id, tex, A.fx); this.k = new Kit(this.me, A, KITS[o.id]);
    this.lvl = { left: EDGE[0], right: EDGE[1], solids: [{ x0: -500, x1: WIDTH + 500, y0: G, y1: G + 300 }, ...LAY.desks.map(([x]) => shelfTop(x, 176, G - STEPS.desk)), ...LAY.cabs.map(([x]) => shelfTop(x, 150, G - STEPS.cabs)), ...LAY.racks.map(x => shelfTop(x, 160, G - STEPS.rack))] }; A.join(this.me, this.k, this.lvl);
    // ascensori: da uno si arriva, dall'altro si riparte
    const lift = (x: number) => { mid.addChild(props.sprite('elevBack', x, G)); const l = new Lift(props, GEN.arch, x, G, 1, 7); mid.addChild(l.c); return l; }; this.into = lift(LAY.start); this.out = lift(LAY.exit); mid.addChild(A.world);
    for (const [x, room, text] of PALS) { const i = this.pals.length, p = new Pal(LOOK[i], MUG[i], x * .98, floorY(.98), i); d.plane(.98).addChild(p.f.c); p.f.c.visible = false; this.pals.push({ p, room, n: 0, text }); }
    const at = o.from ?? 0, rooms = !o.guests?.length ? ROOMS : ROOMS.map((r, i): RoomDef => i !== at || !r.waves ? r : { ...r, waves: [...r.waves, o.guests!.map((k, j): Spawn => [k, (r.l + r.r) / 2 + 260 + j * 260, 'mist'])] });
    this.rooms = new Rooms(A, d, rooms, EDGE, LAY.loose as unknown as Spawn[], { x: LAY.kanban, p: .86, y: 350 }); this.rooms.cast = cast; this.rooms.onShut = h => this.shut(h); this.rooms.onFree = h => this.freed(h); this.rooms.onWave = () => A.sfx('tick', .5, .7);
    this.me.setPos(LAY.start, G); this.me.onEvent = (e, p) => this.sound(e, p);
    this.cam.addChild(d.back, d.near, this.motes.c, d.front, this.tags); this.tags.addChild(this.spots.c); this.root.addChild(this.cam, A.over, this.veil, this.hud); this.veil.tint = 0x0d0c0f; this.veil.alpha = 0;
    this.interact(); const list = (Object.entries(T.postit.voci) as [string, string][]).map(([id, label]): Todo => ({ id, label, keys: ({ colpo: ['hit'], abilita: ['a1', 'a2', 'a3'], scatto: ['dash'], super: ['ult'] } as Record<string, Btn[]>)[id] })); this.todo = new PostIt(T.postit.titolo, T.postit.fatto, list, done);
    const quit = (f: (id: string) => void) => () => { this.pause.toggle(false); this.live = false; f(o.id); }, voices: Voice[] = [{ label: () => 'Riprendi', act: () => this.pause.toggle(false) }, { label: () => 'Registro delle Presenze', act: () => { this.pause.toggle(false); this.shelf.open(); } }, { label: () => 'Ricomincia il piano', act: quit(o.onAgain) }, { label: () => "Torna nell'atrio", act: quit(o.onHub) }, { label: () => `Audio: ${game.audio.muted ? 'spento' : 'acceso'}`, act: () => { game.audio.unlock(); game.toggleMute(); } }, { label: () => 'Schermo intero', act: () => game.fullscreen() }]; this.pause = new Pause(voices);
    this.dials = new Dials(this.k); this.nudge = new Nudge(this.k); this.hud.addChild(this.arrow, this.dials.c, this.todo.c, this.menu.c, this.card.c, this.talk.c, this.slip.c, this.pause.c); this.device(); game.audio.setRoom('hub');
    if (o.from !== undefined) { for (let i = 0; i < o.from; i++) this.rooms.skip(i); this.me.setPos(o.from < ROOMS.length ? ROOMS[o.from].l - 260 : LAY.exit - 700, G); this.me.face(1); if (!o.from) this.rooms.wander(); } else { this.rooms.wander(); this.into.stow(this.rider(this.into)); }
    this.x = this.target(); this.y = 0;
  }
  destroy() { game.audio.setRoom('menu'); game.audio.heat = 0; this.shelf.destroy(); this.k.stop(true); this.A.destroy(); this.me.destroy(); this.root.destroy({ children: true }); this.d.destroy(); this.d.props.free(); freeFoes(); }
  snapshot() { return { id: this.o.id }; }
  ready() { this.live = true; this.shelf.warm(); if (this.into.inside) { this.into.leave(this.rider(this.into), 1); this.card.show(T.cartello[0], T.cartello[1], 3.8); } }
  /** l'ascensore impone i comandi e passa davanti a chi ci sale */
  private rider(l: Lift): Rider { return { me: this.me, drive: f => { this.script = f; }, over: v => { const m = this.mid, i = m.getChildIndex(this.A.world), j = m.getChildIndex(l.c); m.addChildAt(l.c, v ? i : j > i ? i : j); } }; }

  // ------------------------------------------------------------------ interfaccia
  device() { this.shelf.device(); this.dials.device(); this.nudge.device(); this.spots.device(); this.todo.build(); this.pause.build(); this.pause.layout(this.W); this.menu.build(); this.menu.layout(this.W); this.todo.top = game.input.device === 'touch' ? 112 * game.ui : 30; }
  layout(W: number) { this.W = W; this.motes.size(W, 900); this.veil.width = W; this.veil.height = VH; this.talk.layout(W); this.card.c.position.set(W / 2, 360); this.dials.layout(W); this.todo.layout(); this.pause.layout(W); this.menu.layout(W); this.shelf.layout(W); this.slip.layout(W); this.bossbar?.layout(W); this.x = this.target(); this.device(); }
  get pad() { return this.live && !this.script && !this.pause.on && !this.shelf.on && !this.talk.on && !this.slip.on; }
  private get free() { return this.pad && !this.over; }
  private mark(id: string) { if (done.has(id)) return; this.todo.check(id); try { localStorage.setItem('up.todo1', [...done].join()); } catch { /* memoria non disponibile */ } }
  private sound(e: string, p: number) { const w = this.me.mv.par.weight, A = this.A; if (e === 'step') A.sfx('step', .55 + w * .6, 1 - w * .3); else if (e === 'land') { this.d.gust(this.me.x, 26 * p); A.sfx('land', .35 + p * .6, 1.15 - w * .45); } else { A.sfx(e as 'jump', .8); if (e === 'dash') this.d.gust(this.me.x, 18, 200); } }

  // ------------------------------------------------------------------ cose da leggere, persone con cui parlare
  private interact() {
    const S = this.spots, P = T.prompt, low = G - 60, away = () => !this.rooms.now, read = (id: 'mese' | 'idrante' | 'posta' | 'lavagna' | 'smarriti', x: number, r: number, y: number) => S.add({ id, label: P[id], x, r, y, low, on: away, use: () => { const t = T[id], n = this.seen[id] = (this.seen[id] ?? 0) + 1; game.audio.play('paper', .6); this.speak(t.nome, t.righe[(n - 1) % t.righe.length], 1.05); } });
    read('mese', 880, 170, G - 460); read('idrante', 4250, 150, G - 460); read('posta', LAY.organ, 200, G - 420); read('lavagna', LAY.kanban, 230, G - 460); read('smarriti', 17660, 170, G - 470);
    S.add({ id: 'caffe', label: P.caffe, x: LAY.coffee, r: 95, y: G - 372, low, on: away, use: () => this.drink() }); S.add({ id: 'esci', label: P.esci, x: LAY.exit, r: 150, y: G - 330, low, on: () => away() && this.rooms.halls.every(h => h.state === 'free'), use: () => this.finish() });
    for (const o of this.pals) S.add({ id: 'pal', label: P.parla, x: o.p.x / .98, r: 105, y: G - 270, low, on: () => away() && this.here(o), use: async () => { const t = T.risvegli[o.text], x = o.p.x / .98; this.focus = x; await this.beside(x); o.p.talking = true; this.speak(T.nome, o.n++ ? t.poi : t.righe, 1.2 + .14 * (o.text % 3), () => { o.p.talking = false; }); } });
  }
  /** si mette di fianco a chi sta in x, senza coprirlo */
  private async beside(x: number, gap = 138) { const m = this.me, d = Math.sign(m.x - x) || -1, to = x + d * gap; if (Math.abs(m.x - x) < gap - 14) { const end = game.T + 1.2; this.script = () => ({ ...NO_CMD, x: Math.abs(to - m.x) < 12 ? 0 : Math.sign(to - m.x) * .55 }); while (game.T < end && Math.abs(to - m.x) >= 12) await game.wait(0); this.script = null; } m.look(-d); }
  private here(o: { room: number }) { return this.rooms.halls[o.room].state === 'free'; }
  private speak(name: string, lines: string[], voice: number, end?: () => void) { this.zoomTo = 1.06; this.talk.say(name, lines, () => { this.zoomTo = 1; this.focus = null; end?.(); }, voice); }
  private drink() { game.audio.play('coffee'); if (this.coffee) { const p = T.caffe.poi, n = this.seen.caffe = (this.seen.caffe ?? 0) + 1; this.speak(T.caffe.nome, p[(n - 1) % p.length], 1.3); return; } this.coffee = true; this.A.later(.9, () => { this.k.heal(COFFEE); for (let i = 0; i < 12; i++) this.A.fx.emit({ tex: shapes().puff[i % 3], x: this.me.x + this.A.rnd(-40, 40), y: this.me.y - this.A.rnd(20, 190), vx: 0, vy: -this.A.rnd(30, 80), life: this.A.rnd(.7, 1.3), s0: .06, s1: .2, tint: 0xe6d6c4, a0: .5, a1: 0 }); }); this.speak(T.caffe.nome, T.caffe.primo, 1.3); }

  // ------------------------------------------------------------------ stanze
  private shut(h: Hall) { this.tab = [this.home, this.shelved]; this.life.shock(); this.d.gust(h.d.l, 40, 500); this.d.gust(h.d.r, 40, 500); this.last = h.i; if (h.boss) { this.bossbar?.c.destroy({ children: true }); this.bossbar = new BossBar(T.boss[0], [...h.boss.guests.map(g => g.max), h.boss.max]); this.bossbar.layout(this.W); this.hud.addChildAt(this.bossbar.c, 0); } }
  private freed(h: Hall) {
    const A = this.A; A.sfx('chime', .9, .9); this.arrowT = 6; if (h.boss) { this.bossbar?.hide(); this.card.show(T.chiuso[0], T.chiuso[1], 3.6); } if (h.i < ROOMS.length - 1 && !h.boss) this.cup(this.clear(h));
  }
  /** un punto della stanza vicino a chi si comanda, dove non ci sono mobili davanti a cui sparire */
  private clear(h: Hall) { const x = this.me.x, ok = (v: number) => v > h.d.l + 200 && v < h.d.r - 200 && !this.lvl.solids.some(s => s.oneWay && v > s.x0 - 40 && v < s.x1 + 40); for (const d of [230, -230, 300, -300, 380, -380, 480, -480, 600, -600, 740, -740]) if (ok(x + d)) return x + d; return h.mid; }
  /** chi va a casa lascia un caffè per chi resta */
  private cup(x: number) { const c = new Container(), s = part(MUG[this.cups.length % 2], 0, 0, .52), g = new Sprite(shapes().glow); g.anchor.set(.5); g.tint = 0xffc777; g.blendMode = 'add'; g.alpha = .5; g.scale.set(1.1, .9); g.y = -18; c.addChild(g, s); c.position.set(x, G - 2); this.A.back.addChild(c); this.cups.push({ c, x, t: 0 }); this.A.sfx('clink', .5, 1.2, x); }
  private cupsStep(dt: number) {
    for (const o of [...this.cups]) { o.t += dt; const e = ease.outBounce(clamp(o.t / .5)); o.c.y = G - 2 - (1 - e) * 90; o.c.children[0].alpha = .42 + .12 * Math.sin(o.t * 3); if (Math.floor(o.t / .3) !== Math.floor((o.t - dt) / .3)) this.A.fx.emit({ tex: shapes().puff[Math.floor(Math.random() * 3)], x: o.x - 3, y: G - 44, vx: Math.random() * 10 - 5, vy: -30, drag: .4, life: 1.3, vr: .5, s0: .05, s1: .2, a0: .34, a1: 0, hold: .1, tint: 0xe6d6c4, back: true });
      if (o.t > .6 && this.free && this.k.hp < 100 && Math.abs(this.me.x - o.x) < 52 && this.me.y > G - 90) { this.k.heal(CUP); this.A.sfx('coffee', .5, 1.4, o.x); this.A.fx.sparks(o.x, G - 30, 7, 0xffd9a0, .5); o.c.destroy({ children: true }); this.cups.splice(this.cups.indexOf(o), 1); } }
  }
  /** conta chi è andato a casa e che cosa è tornato al suo posto */
  private count(f: Foe) { if (f.ko > 0 && !this.counted.has(f)) { this.counted.add(f); if (f.person) this.home++; else this.shelved++; } }
  private tally() { for (const f of this.A.foes) this.count(f); }

  // ------------------------------------------------------------------ Pazienza finita
  private async lose() {
    if (this.over) return; const A = this.A, k = this.k; this.over = true; this.breaks++; losses++; A.foesFight = false; k.act(SLUMP, 5); A.slow(.25, .9); A.look(this.me.x, 1.2, 9); A.dark(.55, 9); A.duck(.25, 3); A.sfx('hush', 1, .6); A.sfx('gong', .5, .55); A.shake(.4); await game.wait(1.9);
    const f = T.finita, n = losses - 1; this.slip.show({ over: f.sopra, title: f.titolo, sub: f.righe[n % f.righe.length], rows: [[T.righe.stanza, this.last < 0 ? T.cartello[0] : T.stanze[this.last]], [T.righe.casa, `${this.home}`], [T.righe.posto, `${this.shelved}`], [T.righe.schivati, `${A.dodged}`]], note: f.nota[n % f.nota.length], stamp: f.timbro, tint: 0x8f5a2c }, [{ label: () => f.riprova, act: () => { if (RETRY === 'floor') { this.live = false; this.o.onAgain(this.o.id); } else this.retry(); } }, { label: () => f.atrio, act: () => { this.live = false; this.o.onHub(this.o.id); } }]);
  }
  private async retry() {
    const A = this.A, k = this.k, m = this.me; await this.fade(1, .3); const h = this.rooms.now; if (h) [this.home, this.shelved] = this.tab; k.stop(true); A.clear(); this.rooms.reset(h); this.bossbar?.hide(); k.hp = 100; for (let i = 0; i < 3; i++) k.cds[i] = 0; k.flash = 0; A.graceT = 0; A.foesFight = true; m.setPos(h ? h.d.l - 250 : Math.max(LAY.start + 260, m.x - 500), G); m.vx = m.vy = 0; m.grounded = true; m.face(1); if (this.last < 0) this.rooms.wander(m.x + 100); this.last = h ? h.i - 1 : -1; this.over = false; this.x = this.target(); this.z = 1; A.sfx('ding', .5); await this.fade(0, .4);
  }
  private fadeQ: { from: number; to: number; T: number; t: number; ok: () => void } | null = null; private fade(to: number, T: number) { return new Promise<void>(ok => { this.fadeQ = { from: this.veil.alpha, to, T, t: 0, ok }; }); }

  // ------------------------------------------------------------------ si sale
  private async finish() {
    if (this.script) return; const A = this.A, r = this.rider(this.out); this.zoomTo = 1.1; this.focus = LAY.exit; await this.out.board(r); await this.out.travel(2, q => { this.veil.alpha = q * .9; }, 1.8);
    const f = T.fatto, R = T.righe, s = Math.floor(this.clock), t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; this.slip.show({ over: f.sopra, title: f.titolo, sub: f.sotto, rows: [[R.tempo, t], [R.casa, `${this.home}`], [R.posto, `${this.shelved}`], [R.presi, `${A.taken}`], [R.schivati, `${A.dodged}`], [R.pause, `${this.breaks}`]], note: f.nota, stamp: f.timbro, tint: 0x3f7a55 }, [{ label: () => f.atrio, act: () => this.o.onHub(this.o.id) }, { label: () => f.ancora, act: () => this.o.onAgain(this.o.id) }]);
  }

  // ------------------------------------------------------------------ ciclo
  private target() {
    const m = this.me, w = this.W, h = this.rooms.now; if (this.focus !== null) return clamp(lerp(this.focus, m.x, .25) - w / 2, 0, WIDTH - w); let a = 0, b = WIDTH - w; if (h) { a = h.d.l - 130; b = h.d.r + 130 - w; if (b < a) a = b = (a + b) / 2; } return clamp(m.x + m.facing * 150 + m.vx * .12 - w / 2, a, b);
  }
  update(dt: number) {
    const I = game.input, m = this.me, A = this.A, k = this.k; this.t += dt; this.pause.update(dt); if (this.pause.on) { this.todo.update(0); return; } if (this.shelf.on) { this.shelf.update(dt); this.cam.visible = A.over.visible = !this.shelf.full; return; } this.talk.update(dt); this.slip.update(dt);
    if (this.fadeQ) { const f = this.fadeQ; f.t += dt; this.veil.alpha = lerp(f.from, f.to, smooth(f.t / f.T)); if (f.t >= f.T) { this.fadeQ = null; f.ok(); } }
    if (this.free) {
      if (I.hit('pause')) { this.pause.toggle(true); I.eat(); return; } const s = this.spots.near; if (I.hit('use') && s && m.grounded && !k.cast) { I.eat(); if (Math.abs(s.x - m.x) > 26) m.look(Math.sign(s.x - m.x)); s.use(); }
      else { BTN.forEach((b, i) => { if (I.hit(b)) k.press(i); }); if (I.hit('hit')) k.press(4); k.hold = I.held('hit'); if (I.hit('jump')) this.jumpP = true; if (I.hit('dash')) this.dashP = true; }
    } else { this.jumpP = this.dashP = k.hold = false; }
    const cmd: Cmd = this.script ? this.script() : this.free ? { x: I.axis, down: I.held('down'), jump: I.held('jump'), jumpP: false, dashP: false } : NO_CMD, sim = A.rate(dt), slips = A.dodged; this.acc += sim;
    while (this.acc >= STEP) { this.acc -= STEP; m.step(STEP, k.step(STEP, { ...cmd, jumpP: this.jumpP, dashP: this.dashP }), this.lvl); A.step(STEP); this.jumpP = this.dashP = false; }
    this.rooms.update(sim, dt, this.free); this.tally(); if (this.free) { this.clock += dt; if (k.cast) this.mark(k.cast.i === 3 ? 'super' : k.cast.i < 3 ? 'abilita' : k.cast.i === 4 && k.chain >= 3 ? 'colpo' : ''); if (A.dodged > slips) { this.mark('scatto'); A.sfx('whoosh', .5, 1.6); } }
    m.animate(sim, this.acc / STEP); k.animate(dt); A.animate(dt, sim); this.blink(dt);
    // telecamera: come in sala formazione, ma non esce dalla stanza in cui si è chiusi
    const c = A.cam, zt = c ? c.z : this.zoomTo; this.z = damp(this.z, zt, c ? 6 : 3.4, dt); const z = this.z, w = this.W / z, tx = c && c.x !== null ? clamp(c.x - w / 2, 0, WIDTH - w) : this.target() + (this.W - w) / 2; this.lounge = damp(this.lounge, this.rooms.now ? 1 : 0, 2, dt); this.x = damp(this.x, tx, c ? 7 : this.focus !== null ? 3 : 5, dt); const lift = this.talk.on ? Math.min(0, this.talk.top - 34 - m.y) : clamp((430 - m.y) * .7, 0, 210); this.y = damp(this.y, c && c.y !== null ? c.y : lift, 5, dt);
    const px = Math.round(this.x * 4) / 4, top = this.y + VH * (1 - z) * (this.talk.on ? .8 : 1); A.view = { x: px, y: -top / z, w, h: VH / z }; const C = px + w / 2; this.d.update(dt, C, (top - HORIZON * (1 - z)) / z, this.W, z, m); this.tags.scale.set(z); this.tags.position.copyFrom(this.mid.position);
    const h = this.rooms.now; this.heat = damp(this.heat, h && h.state === 'fight' && !this.over ? h.boss ? 1 : .7 : 0, 1.6, dt); game.audio.heat = this.heat; this.life.update(dt, { C, W: w, me: { x: m.x, y: m.y, vx: m.vx }, heat: this.heat }); this.motes.update(dt, px); this.into.update(dt); this.out.update(dt); this.cupsStep(dt);
    for (const o of this.pals) { const on = this.here(o), f = o.p.f.c, s = Math.abs(o.p.x / .98 - C) < w / 2 + 160; if (on && s) o.p.update(dt, m.x, A.fx); f.visible = on && s; }
    this.light(dt); this.spots.update(dt, m, this.free && !k.cast); if (this.spots.near) this.card.hide(); this.card.update(dt); if (this.live) { this.todo.away = this.slip.on || this.last >= 2; this.todo.update(dt); } if (h?.boss && this.bossbar && h.boss.on && !this.bossbar.shown) this.bossbar.show(); if (this.bossbar && h?.boss) this.bossbar.update(dt, h.boss.life); else this.bossbar?.update(dt, [0, 0, 0, 0, 0]);
    this.nudge.update(dt, this.free && !k.cast); this.dials.update(dt); this.hudQ = damp(this.hudQ, this.live && !this.talk.on && !this.slip.on && !this.over && !this.script ? 1 : 0, 9, dt); this.dials.c.alpha = this.hudQ; this.dials.c.visible = this.hudQ > .01; this.menu.c.visible = this.free; this.pointer(dt);
  }
  /** dopo un colpo si lampeggia finché dura la tregua */
  private blink(_dt: number) { const g = this.A.graceT, b = this.me.body; b.alpha = g > 0 && !this.over ? (game.calm ? .72 : Math.sin(g * 34) > 0 ? .5 : 1) : 1; }
  /** «di là»: si accende per un po' quando la stanza è libera, finché non ci si muove */
  private pointer(dt: number) { this.arrowT = this.free && !this.rooms.now ? Math.max(0, this.arrowT - dt * (this.me.vx > 200 ? 2.5 : 1)) : this.arrowT; const g = this.arrow.clear(), a = clamp(this.arrowT) * clamp((6 - this.arrowT) * 3); if (a <= 0 || this.rooms.now) return; const s = game.ui; for (let i = 0; i < 3; i++) { const x = this.W - (190 - i * 44) * s, y = 500, b = .25 + .75 * Math.max(0, Math.sin(this.t * 6 - i * .9)); g.poly([x, y - 34 * s, x + 14 * s, y - 34 * s, x + 40 * s, y, x + 14 * s, y + 34 * s, x, y + 34 * s, x + 25 * s, y]).fill({ color: COL.ink, alpha: a * .5 }).poly([x + 1, y - 30 * s, x + 12 * s, y - 30 * s, x + 35 * s, y, x + 12 * s, y + 30 * s, x + 1, y + 30 * s, x + 24 * s, y]).fill({ color: COL.gold, alpha: a * b }); } }
  /** chi si comanda prende un po' il colore della zona in cui sta */
  private light(dt: number) {
    const m = this.me; let w = 0, r = 0, g = 0, b = 0; for (const [x, , R, col, a] of GLOWS) { const q = a * clamp(1 - Math.abs(m.x - x) / (R * 1.1)); if (q <= 0) continue; w += q; r += q * (col >> 16 & 255); g += q * (col >> 8 & 255); b += q * (col & 255); } const n = this.life.at(m.x) * .1; w += n; r += n * 207; g += n * 238; b += n * 226; const s = w > 0 ? Math.max(r, g, b) / w : 1, q = clamp(w * 3.4), dark = 1 - .2 * Math.max(this.into.dim, this.out.dim), k = [r, g, b].map(v => (w > 0 ? lerp(.94, lerp(.93, 1.06, v / w / s), q) : .94) * dark), u = m.rig.uniforms.uAmb; for (let i = 0; i < 3; i++) { this.tint[i] = damp(this.tint[i], k[i], 6, dt); u[i] = this.tint[i]; }
  }
  /** per prove e misure */
  get info() { const h = this.rooms.now, A = this.A; return { x: Math.round(this.me.x), y: Math.round(this.me.y), state: this.me.state, hp: this.k.hp, free: this.free, over: this.over, slip: this.slip.on, talk: this.talk.on, near: this.spots.near?.id ?? null, room: h ? h.i : -1, wave: h?.wave ?? -1, left: h?.left ?? 0, halls: this.rooms.halls.map(o => o.state), foes: A.foes.map(f => ({ x: Math.round(f.x), y: Math.round(f.y), hp: f.hp, ko: f.ko > 0, coming: f.coming, small: f.small })), taken: A.taken, dodged: A.dodged, home: this.home, shelved: this.shelved, breaks: this.breaks, clock: this.clock, cam: Math.round(this.x), cups: this.cups.length }; }
}
