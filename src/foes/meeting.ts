import { Container, Graphics, Sprite } from 'pixi.js';
import { foot } from '../characters/clips';
import type { Arena, Blow } from '../combat/arena';
import { BUSY, State } from '../combat/foe';
import type { Cast, Skill } from '../combat/kit';
import { DEG, Spring, clamp, damp, ease, lerp, noise1, smooth, track } from '../engine/math';
import { shapes } from '../fx/fx';
import { Strip, hose, part } from './art';
import { Folk, FOLK_K, FolkPose, Mood, REST } from './folk';
import { Mob } from './mob';

/**
 * RIUNIONE RICORRENTE, il mini boss del Piano 1. Un tavolo si è mangiato chi ci stava seduto, e chi ci stava seduto parla.
 *
 * `Guest` è uno dei quattro: è un nemico come gli altri, solo che al posto delle gambe ha il tavolo. Si fa male a chi ha
 * il microfono acceso; agli altri i colpi arrivano appena. Chi viene interrotto fa sedere tutto il tavolo per un attimo:
 * è il momento buono. Finita la voglia di parlare dice «ok» e va a casa.
 * `Meeting` è il tavolo: decide chi parla, trascina tutti in giro, avvicina una sedia. Quando è rimasto solo sembra finita,
 * ma è una riunione ricorrente: riparte, più corta e più veloce, e questa volta si colpisce lui.
 */
const T = .5, GK = .42, TOP = 192, SEAT = [-430, -146, 146, 430].map(x => x * T), WHO = ['loud', 'slides', 'cam', 'nap'], COAT = [0x7d6658, 0x55688a, 0x8f5866, 0x687c66], POISE = 34;
const HI = ['Ah, eccoti.', 'Si accomodi.', 'Mi sentite?', 'zzz…'], CALL = [['Come dicevamo ieri…', 'Solo una cosa veloce…', 'Riprendo un attimo io…'], ['Condivido lo schermo.', 'Prossima slide.', 'Si vede?'], ['Mi sentite?', 'E adesso?', 'Forse è il mio audio.'], ['zzz…', 'zzz… d’accordo… zzz', 'zzz…']];
const HUSH = ['Ah. Prego, prego.', 'Ve la mando per mail.', 'Ero in muto.', 'Eh? Sì. Approvo.'], BYE = ['Ho parlato solo io?', 'Le altre 84 ve le mando.', 'Scusate, ero in muto.', 'Abbiamo finito? Che anno è?'];

// ====================================================================== chi ci sta seduto
export class Guest extends Mob {
  /** quanto si è alzato per parlare */ up = 0; /** ha già salutato */ greet = false; private f: Folk; private walker: Folk | null = null; private rock = new Container(); private waist = new Strip('mt-waist', 6); private wc = new Container(); private ring: Sprite; private ph = 0; private low = 0; private hold = 0; private shown = 0; private stuckT = 0;
  constructor(A: Arena, readonly boss: Meeting, readonly i: number) {
    super(A, boss.x + SEAT[i], 104); this.person = true; this.w = 56; this.h = 378; this.mass = 3; this.dir = -1; this.yaw = 0; this.f = new Folk({ id: WHO[i], legs: false, face: i === 3 ? 'doze' : 'flat', sided: i === 2 }, GK); this.f.c.y = 250 * GK; this.f.yaw = 0; this.waist.mesh.tint = COAT[i]; this.wc.scale.set(GK); this.wc.addChild(this.waist.mesh); this.ring = part('mt-ring', 0, 0, T * .84);
    this.rock.addChild(this.f.c, this.gear); this.body.addChild(this.wc, this.rock, this.ring); this.shadow.visible = false;
  }
  get seat() { return this.boss.x + SEAT[this.i]; }
  get talking() { return this.boss.speaker === this; }
  override get alive() { return super.alive && this.boss.on; }
  override get striking() { return false; }
  override get cx() { return this.x; } override get cy() { return this.y - 222; }
  override frail(b: Blow) { return super.frail(b) * (this.boss.down ? 1.25 : this.talking ? 1 : .35); }
  /** gli stati durano meno: è una riunione, è abituato a tutto. Ma se stava parlando perde il filo */
  override put(s: State, t: number) { super.put(s, s === 'grab' || s === 'hang' || s === 'flat' ? t : t * .55); if (t >= .5 && BUSY.includes(s) && this.talking) this.boss.hush(1.3); }
  protected override interrupt() {}
  override struck(n: number, dir: number, b: Blow) { super.struck(n, dir, b); if (this.ko <= 0) this.boss.heard(this, n); }
  override bar() {}
  protected override get mouthY() { return this.walker ? this.y - 214 - 26 * smooth(this.depth) : this.y - this.boss.top - 176 - this.up * 88; }
  protected think() {} protected override crowd() {}
  /** seduto: la vita è legata al tavolo, quindi torna sempre al suo posto */
  protected override free(dt: number) { const s = this.seat; if (this.grounded) { this.x = damp(this.x, s, 11, dt); this.vx *= Math.exp(-9 * dt); } else this.vx += (s - this.x) * 16 * dt; }
  override step(dt: number) { super.step(dt); if (this.ko <= 0) { this.up = damp(this.up, this.talking && !this.boss.down ? 1 : 0, 9, dt); const p = this.prey; this.dir = this.boss.on ? (p.x < this.x ? -1 : 1) : this.dir; if (this.talking) this.stuckT = 0; else this.stuckT += dt; } }

  protected override gone_() { const A = this.A; this.boss.lost(this); this.say('…ok.', .9, { size: 34 }); A.sfx('chime', .5, .8 + this.i * .06, this.x); A.slow(.35, .35); A.shake(.3); }
  /** si sfila dal tavolo, torna della sua misura e se ne va a casa */
  protected leave(dt: number) {
    const t = this.mt, A = this.A; this.x = t < .95 ? damp(this.x, this.seat, 9, dt) : this.x; this.y = A.G; this.vx = this.vy = 0; this.spin = 0; this.tilt.step(0, dt); this.held = false;
    if (t > .95 && !this.walker) { this.walker = new Folk({ id: WHO[this.i], face: 'awake', sided: this.i === 2 }, GK); this.walker.yaw = 0; this.body.addChild(this.walker.c); this.rock.visible = this.wc.visible = this.ring.visible = false; this.view.parent?.setChildIndex(this.view, 0); this.shadow.visible = true; A.sfx('pop', .9, .7, this.x); for (let i = 0; i < 9; i++) A.fx.emit({ tex: shapes().puff[i % 3], x: this.x + A.rnd(-30, 30), y: this.y - TOP - 10, vx: A.rnd(-200, 200), vy: A.rnd(-160, -20), drag: 3, life: A.rnd(.4, .8), s0: .14, s1: .34, tint: 0xd8c3a4, a0: .7, a1: 0 }); }
    if (t > 1.6 && !this.said) { this.said = true; this.say(BYE[this.i], 2.2); A.sfx('ding', .3, 1.2, this.x); } if (t > 2.05) { this.away(dt, 165, 2.1); this.yaw = damp(this.yaw, this.dir, 9, dt); }
  }
  private said = false;

  draw(dt: number, frozen: boolean) {
    const v = this.view, B = this.boss, A = this.A, f = this.f, t = this.t, g = this.marks; g.clear(); v.position.set(this.x, this.y); this.shiver(frozen);
    if (this.walker) { // è di nuovo una persona
      const w = this.walker, q = clamp((this.mt - .95) / .42), dp = smooth(this.depth), k = lerp(GK, FOLK_K * 1.06, smooth(q)) * (1 - .2 * dp), y = lerp(-B.top + 250 * GK - 20, 0, ease.in3(q)) - 70 * Math.sin(q * Math.PI), P: Partial<FolkPose> = { ...REST, lean: 2, curl: q < 1 ? -6 : 3, head: -4, nx: -88, ny: 210, fx: 88, fy: 208, hy: q >= 1 ? 26 * Math.exp(-(this.mt - 1.37) * 9) : 0 }; w.c.y = 0; this.body.position.y += y; this.body.scale.set(k / GK); w.yaw = this.yaw;
      if (q < 1) Object.assign(P, { ax: -30, ay: -30, bx: 34, by: -44, ar: 20, br: 30, nx: -130, ny: 60, fx: 130, fy: 50 }); else if (this.mt < 2.05) { const s = Math.sin(this.mt * 16); P.fx = 60 + 8 * s; P.fy = 20; P.fr = -30; P.head = -8 + 3 * s; } w.set(P); if (this.depth) { this.ph += 165 * dt / w.stride(74); w.walk(this.ph, 74, 30); w.pose.nx = -76 + 40 * Math.sin(this.ph * 6.283); w.pose.fx = 86 - 40 * Math.sin(this.ph * 6.283); w.pose.hy += 7 * Math.abs(Math.sin(this.ph * 6.283)); }
      w.update(dt, 14); this.cast(.95 * k / FOLK_K); this.mist(w.c); v.position.y = this.y - 26 * dp; return;
    }
    this.body.scale.set(1); const out = this.mode === 'out', gone = this.gone; // il posto a tavola, visto da qui; e quanto lo si può tirare via da lì
    const sx = this.seat - this.x + Math.sin(B.rock * DEG) * 0, sy = B.y - B.top - this.y + SEAT[this.i] * Math.sin(B.rock * DEG), dx = this.x - this.seat, dy = this.y - A.G, L = Math.hypot(dx, dy), m = L > 1 ? 165 * (1 - Math.exp(-L / 165)) / L : 1, flat = this.has('flat') ? 1 : 0; this.low = damp(this.low, flat, flat ? 50 : 9, dt);
    const lift = 34 * this.up + 3 + (out ? 26 * ease.outBack(clamp(this.mt / .3)) + 8 * Math.sin(this.mt * 40) * clamp(this.mt - .4) : 0) + 2 * Math.sin(t * 1.6 + this.i), hx = sx + dx * m, hy = sy - lift - Math.abs(dx * m) * .3 + dy * m; this.rock.visible = !gone; this.wc.visible = !gone;
    const sq = clamp(this.squash.step(0, dt), -.3, .3), tl = clamp(this.tilt.x * .7 + (Math.abs(this.spin % 360) > 1 ? this.spin : 0), -400, 400), low = this.low, k = this.scale; this.rock.position.set(hx, hy); this.rock.rotation = tl * DEG + B.rock * DEG * .5; this.rock.scale.set((1 - sq * .5) * lerp(1, 1.4, low) * k, (1 + sq) * lerp(1, .3, low) * k);
    this.ring.position.set(sx, sy + 2);
    // la giacca resta larga come il posto a tavola, si tende verso il busto e in mezzo si stringe
    const pull = clamp(Math.hypot(hx - sx, hy - sy) / 170), tip = this.rock.rotation; this.waist.drape((t, o) => { o.x = lerp(sx, hx, smooth(t)) / GK; o.y = lerp(sy + 10, hy - 8, t) / GK; o.a = tip * t; }, t => 1 - .34 * pull * Math.sin(t * Math.PI));
    // che cosa sta facendo
    const P: FolkPose = { ...REST, lean: 5, curl: 14, head: 5, nx: -46, ny: 196, fx: 92, fy: 190 }, br = Math.sin(t * 1.5 + this.i * 2), e = B.talkQ, loc = this.yaw < 0 ? -1 : 1; let mood: Mood = this.i === 3 ? 'doze' : 'flat', rate = 12, hn = 'hand-open', hf = 'hand-open'; P.head += br * 3 + noise1(t * .5, this.i) * 6;
    if (this.i === 3) { P.head = 26 + br * 4; P.curl = 16; P.lean = -5 + br; } if (this.i === 0) { P.nx = 20; P.fx = 66; P.head += 4; }
    if (!B.on) { P.head += 8; P.curl += 8; }
    if (this.talking && !B.down) {
      const s = Math.sin(t * 7.4), c = Math.cos(t * 5.1); mood = this.i === 3 ? 'doze' : 'yell'; rate = 22;
      if (this.i === 0) { P.lean = -2 + 6 * s * .6; P.curl = 4; P.head = -6 + 7 * s; P.nx = -118 + 30 * c; P.ny = 70 + 60 * s; P.fx = 142 + 26 * s; P.fy = 54 - 50 * c; hn = 'hand-open'; }
      if (this.i === 1) { const a = clamp(e * 3); P.lean = 4 + 8 * a; P.curl = 0; P.head = -4 + 3 * s; P.fx = lerp(96, 196, a); P.fy = lerp(190, 74 + 60 * B.aimY, a); P.fr = 0; P.nx = -72; P.ny = 176; hf = 'hand-point'; }
      if (this.i === 2) { P.lean = -4 + 2 * s; P.curl = 0; P.head = 8 * Math.sin(t * 3.1) + 14 * B.puff; P.nx = -136; P.ny = 96 + 16 * s; P.fx = 140; P.fy = 90 - 16 * s; P.nr = -30; P.fr = 30; }
      if (this.i === 3) { P.lean = -10 + 8 * Math.sin(t * 2.6); P.curl = -4; P.head = -20 + 26 * B.puff; P.nx = -86; P.ny = 200; P.fx = 84; P.fy = 204; hn = hf = 'hand-flop'; }
    } else if (!B.down && B.on && this.i !== 3 && this.stuckT < .5) P.head -= 6;
    if (B.mode === 'reel' || B.mode === 'crouch') { P.lean = -6; P.nx = -96; P.ny = 214; P.fx = 100; P.fy = 210; hn = hf = 'hand-fist'; } // si tiene forte
    if (B.down && !out) { mood = this.i === 3 ? 'yell' : 'ouch'; P.curl = 34; P.lean = 16 + 4 * br; P.head = 22 + 8 * Math.sin(t * 6 + this.i); P.ny = 214; P.fy = 214; P.nx = -80; P.fx = 120; }
    if (this.hurtT > 0 || this.has('stun') || this.has('open') || this.has('hang') || this.held) { mood = 'ouch'; P.head -= 12; P.lean -= 10; } if (this.has('mute')) mood = this.i === 3 ? 'doze' : 'flat'; if (this.has('sleep') && this.i !== 2) { mood = this.i === 3 ? 'doze' : 'ouch'; P.head = 28; P.curl = 36; } if (this.has('dance')) { const b = Math.sin(A.beatT * Math.PI); mood = 'awake'; P.head = -12 * b; P.nx = -120; P.fx = 120; P.ny = 60 + 80 * b; P.fy = 60 - 80 * b; }
    if (this.held || this.has('hang')) { P.nx = -110; P.ny = 30; P.fx = 110; P.fy = 20; } if (out) { mood = this.mt < .45 ? 'ouch' : 'awake'; P.head = this.mt < .45 ? 16 : -10; P.lean = 0; P.curl = 0; P.nx = -118; P.ny = 236; P.fx = 118; P.fy = 236; hn = hf = 'hand-open'; }
    P.head += clamp(this.neck.step(0, dt), -40, 40) * loc * .5; f.mood = mood; f.yaw = this.yaw; if (loc < 0) [hn, hf] = [hf, hn]; if (hn + hf !== this.hh) { this.hh = hn + hf; f.hands(hn, hf); } f.set(P); f.cut = damp(f.cut, this.has('split') ? 1 : 0, 12, dt); f.update(dt, rate); f.c.y = 250 * GK; f.c.tint = !this.talking && !B.down && B.on && !out && this.hurtT <= 0 ? 0xb9b4bd : this.dye;
    // il microfono acceso, con quanta voglia di parlare gli resta
    this.shown = damp(this.shown, this.talking && !out ? 1 : 0, 14, dt); const y = hy - (this.i === 2 ? 236 : 226); if (this.shown > .03) { const q = this.shown, r = 17 * ease.outBack(clamp(q), 2), b = 1 + .06 * Math.sin(t * 9), Y = y - 26; g.circle(hx, Y, r * 1.42 * b).fill({ color: 0x17151a, alpha: .92 * q }).circle(hx, Y, r * 1.42 * b).stroke({ color: 0x4a2a28, width: 5, alpha: q }); const a = -Math.PI / 2; if (B.poise > 0) g.moveTo(hx, Y - r * 1.42 * b).arc(hx, Y, r * 1.42 * b, a, a + 6.283 * clamp(B.poise / POISE)).stroke({ color: 0xe0683c, width: 5, alpha: q }); g.roundRect(hx - r * .3, Y - r * .72, r * .6, r * .86, r * .3).fill({ color: 0xffd9a0, alpha: q }).moveTo(hx - r * .5, Y - r * .1).arc(hx, Y - r * .1, r * .5, Math.PI, 0, true).stroke({ color: 0xffd9a0, width: 2.6, alpha: q }).moveTo(hx, Y + r * .4).lineTo(hx, Y + r * .74).stroke({ color: 0xffd9a0, width: 2.6, alpha: q }); }
    if (!out) this.signs(g, y + 14); g.position.set(0, 0); this.hold = 0;
  }
  private hh = '';
  /** la punta del dito, nel mondo */ get finger() { const p = this.f.tip, r = this.rock.position; return { x: this.x + r.x + p.x * GK * (this.yaw < 0 ? -1 : 1) + this.dir * 16, y: this.y + r.y + (p.y + 250) * GK }; }
  /** dove sta la bocca, nel mondo */
  get mouth() { return { x: this.x + this.dir * 24, y: this.y - this.boss.top - 34 * this.up - (this.i === 2 ? 158 : 128) }; }
}

// ====================================================================== il tavolo
const LEGS = [-470, -262, 0, 262, 470].map(x => x * T);
export class Meeting extends Mob {
  readonly guests: Guest[]; speaker: Guest | null = null; /** la riunione è cominciata; è rimasto solo il tavolo */ on = false; solo = false; private turn = 0; private since = 0; /** quanta voglia ha di parlare chi parla */ poise = 0; /** avanzamento dell'intervento, dove punta il laser, quanto è gonfio il prossimo colpo di voce: servono a chi disegna */ talkQ = 0; aimY = 0; puff = 0; private k1 = 0; private spot = { x: 0, on: false, lock: 0, q: 0 }; private chairT = 0;
  /** quanto è alto il piano adesso, e quanto pende */ top = TOP; rock = 0; private rise = 0; private riseTo = 0; private open = 0; private openTo = 0; private lick = 0; private lickTo = 0; private jolt = new Spring(0, 260, 9); private feet = LEGS.map(x => this.home + x); private hitOnce = false; private wince = 0; private wake2 = 0; private flip = 0;
  /** i segnaposto: quando non c'è più nessuno li fa saltare via, e gli si vedono gli occhi */ private names: Sprite[] = [];
  private boat = new Container(); private rk = new Container(); private legs = LEGS.map(() => new Strip('mt-leg')); private wheels = LEGS.map(() => part('mt-wheel', 0, 0, T)); private legC = new Container(); private maw = part('mt-maw', 0, 128 * T, T); private fangs = part('mt-fangs', 0, 0, T); private jaw = part('mt-jaw', 0, 0, T); private lid = part('mt-top', 0, 0, T); private tongues = [new Strip('mt-tongueL', 14), new Strip('mt-tongue', 14)]; private tc = new Container(); private eyes: { c: Container; ball: Sprite; pup: Sprite; lid: Sprite; shut: Sprite; ow: Sprite }[] = []; private items: { s: Sprite; x: number; y: number; k: number; /** volato via: velocità, giro, da quanto */ v?: number[] }[] = []; private mics: [Sprite, Sprite][] = []; private cal: Sprite; private cal1: Sprite; private glow = new Sprite(shapes().glow); private laser = new Graphics();
  constructor(A: Arena, home: number) {
    super(A, home, 165); this.w = 290; this.h = 236; this.mass = 7; this.dir = -1; this.yaw = 0; this.guests = WHO.map((_, i) => new Guest(A, this, i)); this.legC.scale.set(T); this.legs.forEach(l => this.legC.addChild(l.mesh)); this.tc.scale.set(T); this.tc.addChild(...this.tongues.map(s => s.mesh));
    this.cal = part('mt-cal0', -592 * T, 60 * T, T); this.cal1 = part('mt-cal1', -592 * T, 60 * T, T); this.cal1.visible = false; this.boat.addChild(this.maw, this.fangs, this.jaw, this.tc, this.lid, this.cal, this.cal1); for (const f of [-1, 1]) { const c = new Container(), ball = part('mt-eye', 0, 0, T), pup = part('mt-pupil', 0, 0, T), lid = part('mt-lid', 0, 0, T), shut = part('mt-shut', 0, 0, T), ow = part(f < 0 ? 'mt-winceL' : 'mt-winceR', 0, 0, T); c.position.set(f * 452 * T, 104 * T); c.addChild(ball, pup, lid, shut, ow); this.boat.addChild(c); this.eyes.push({ c, ball, pup, lid, shut, ow }); }
    const put = (n: string, x: number, y: number, k = T) => { const s = part(n, x * T, y * T, k); this.boat.addChild(s); this.items.push({ s, x: x * T, y: y * T, k: .6 + (this.items.length * 37 % 10) / 14 }); return s; }; put('mt-jug', 14, -34); put('mt-mugG', -292, -8); put('mt-mugR', 286, -2); put('mt-phone', 4, 22); put('mt-minutes', -6, 66, T * .8);
    for (let i = 0; i < 4; i++) { const a = put('mic0', SEAT[i] / T + 96, 28), b = part('mic1', 0, 0, T); b.visible = false; this.boat.addChild(b); this.mics.push([a, b]); this.names.push(put('mt-name' + i, SEAT[i] / T, i % 3 ? 88 : 80)); }
    this.glow.anchor.set(.5); this.glow.blendMode = 'add'; this.glow.tint = 0xffc98a; this.glow.alpha = 0; this.boat.addChild(this.glow); this.rk.addChild(this.legC, ...this.wheels, this.boat, this.gear); this.body.addChild(this.rk); A.front.addChild(this.laser); A.tidy.add(() => this.laser.destroy());
  }
  /** mette in scena il tavolo e, davanti, chi ci è seduto */
  join() { this.A.addFoe(this); for (const g of this.guests) this.A.addFoe(g); return this; }
  /** finché ci sono gli altri il tavolo non è un bersaglio: è un tavolo */
  override get alive() { return this.solo && super.alive; }
  override get striking() { return false; }
  override get cy() { return this.y - 128; }
  get left_() { return this.guests.filter(g => g.ko <= 0); }
  /** 0..1 per ogni invitato e, per ultimo, il tavolo: la barra in fondo allo schermo */
  get life() { return [...this.guests.map(g => Math.max(0, g.hp / g.max)), this.ko > 0 ? 0 : this.hp / this.max]; }
  /** seduto per terra: tutti scoperti */ get down() { return this.mode === 'sag' || this.mode === 'dizzy'; }
  override bar() {} protected override crowd() {} protected override get mouthY() { return this.y - this.top - 60; }
  override frail(b: Blow) { return super.frail(b) * (this.mode === 'dizzy' ? 1.35 : 1); }
  override put(s: State, t: number) { super.put(s, s === 'grab' ? t : t * .5); }
  override struck(n: number, dir: number, b: Blow) { super.struck(n, dir, b); this.jolt.kick(1.4 + n * .06); this.wince = .22; }

  // ---------------------------------------------------------------- la scaletta
  /** comincia: si girano tutti */
  begin() { if (this.on || this.mode === 'intro') return; this.go('intro'); this.A.sfx('chain', .6, .6, this.x); }
  /** chi ha chiesto la parola la perde solo dopo aver cominciato: prima che apra bocca i colpi si accumulano e basta */
  heard(g: Guest, n: number) { this.jolt.kick(.7 + n * .03); if (g !== this.speaker || this.down) return; this.poise -= n; if (this.mode === 'call') this.poise = Math.max(6, this.poise); if (this.poise <= 0) this.hush(2.1); }
  /** qualcuno ha perso il filo: il tavolo cede sulle gambe */
  hush(T2: number) { const g = this.speaker; if (!g || this.down) return; this.speaker = null; this.spot.on = false; this.sagT = T2; if (g.ko <= 0) g.say(HUSH[g.i], 1.5); this.go('sag'); this.jolt.kick(6); this.A.sfx('gavel', 1, .7, this.x); this.A.sfx('creak', .8, .6, this.x); this.A.shake(.35); this.A.fx.dust(this.x - 200, this.y, -1, 5, 1); this.A.fx.dust(this.x + 200, this.y, 1, 5, 1); }
  private sagT = 2;
  /** qualcuno ha detto «ok» */
  lost(g: Guest) { if (this.speaker === g) this.speaker = null; this.spot.on = false; this.jolt.kick(6); if (!this.left_.length) { this.go('alone'); this.A.sfx('hush', .8, .7, this.x); } else { this.sagT = 1.5; this.go('sag'); } }
  /** quanto corre: più sono pochi, più hanno fretta di finire */
  private get rush() { return this.solo ? 1.15 : 1 + .11 * (4 - this.left_.length); }

  protected think(dt: number) {
    const A = this.A, p = this.prey, d = p.x - this.x, a = Math.abs(d), t = this.mt * this.rush, live = A.foesFight && A.kit.hp > 0; this.dir = d < 0 ? -1 : 1; this.openTo = 0; this.riseTo = 0; this.lickTo = 0;
    const drift = (near = 330, far = 560, v = 70) => { const [l, r] = A.bounds, room = (d < 0 ? r : l) - this.x, to = a < near && Math.abs(room) > 340 ? -Math.sign(d) * v : a > far ? Math.sign(d) * v * 1.3 : 34 * Math.sin(this.t * .8); this.walk(to * this.rush, dt, 2.2); };
    switch (this.mode) {
      case 'idle': this.walk(0, dt); if (a < 640 && !this.on) this.begin(); break;
      case 'intro': { this.walk(0, dt); this.guests.forEach((g, i) => { if (this.mt > .25 + i * .32 && !g.greet) { g.greet = true; g.dir = d < 0 ? -1 : 1; g.say(HI[i], 1.7); A.sfx('blip', .5, .7 + i * .1, g.x); } g.yaw = damp(g.yaw, g.greet ? g.dir : 0, 9, dt); }); this.openTo = this.mt > 1.7 ? 46 : 0; if (this.mt > 1.7 && !this.hitOnce) { this.hitOnce = true; A.sfx('growl', .8, .6, this.x); A.shake(.35); this.jolt.kick(5); } if (this.mt > 2.5) { this.hitOnce = false; this.on = true; this.go('gap'); } break; }
      case 'gap': drift(); this.openTo = 6; if (live && t > (this.solo ? .5 : .85)) this.next(); break;
      case 'call': drift(); this.openTo = 8; if (t > .8) { this.go('talk'); this.k1 = 0; } break;
      case 'talk': drift(); this.openTo = 8 + 7 * Math.abs(Math.sin(this.t * 9)); if (this.speech(dt, t)) { this.speaker = null; this.spot.on = false; this.go('gap'); } break;
      case 'sag': this.walk(0, dt); this.riseTo = -34; this.openTo = 36; this.lickTo = .24; if (this.mt > this.sagT) { this.go('gap'); this.A.sfx('creak', .6, 1.1, this.x); } break;
      case 'reel': { this.walk(0, dt); this.openTo = this.chairT > 0 ? 62 : 12; this.riseTo = this.chairT > 0 ? 18 : 0; if (this.mt > 3.4 || this.chairT === 0 && this.mt > .8) this.go('gap'); break; }
      case 'crouch': { this.walk(0, dt); const q = this.mt / .62; this.riseTo = q < 1 ? -58 : 0; if (q >= 1 && !this.hitOnce) { this.hitOnce = true; this.vy = -720; this.grounded = false; this.y -= 2; this.rise = 10; A.sfx('whoosh', .8, .6, this.x); } if (this.hitOnce && this.grounded && this.mt > .8) { this.hitOnce = false; this.slam(); this.go('gap'); } break; }
      case 'alone': this.comeback(); break;
      // ---- da qui in poi è rimasto solo il tavolo
      case 'rear': { const q = this.mt / .82; this.vx = damp(this.vx, -this.dash * 70, 5, dt); this.riseTo = 34; this.openTo = 66; if (q > 1) { this.go('charge'); this.bit = false; A.sfx('wheels', 1, .7, this.x); A.sfx('growl', .8, 1, this.x); } break; }
      case 'charge': {
        const [l, r] = A.bounds; this.vx = this.dash * 980 * Math.min(1, this.mt / .16); this.openTo = 74; this.riseTo = -8; this.dustT -= dt; if (this.dustT < 0) { this.dustT = .05; A.fx.dust(this.x - this.dash * 240, this.y, -this.dash, 3, 1); if (Math.random() < .3) A.sfx('wheels', .4, .9, this.x); }
        if (!this.bit && A.bite(this.x + this.dash * 170, this.x + this.dash * 330, this.y - 176, this.y, 16, this.x, { kx: 620, ky: 420 })) { this.bit = true; A.sfx('snap', 1, .5, this.x); } if ((this.dash > 0 ? r - this.x : this.x - l) < this.w + 22) { this.vx = -this.dash * 260; this.go('dizzy'); this.jolt.kick(10); this.wince = 1.6; A.shake(.6); A.sfx('thud', 1, .5, this.x); A.sfx('gavel', .8, .6, this.x); A.fx.dust(this.x + this.dash * 300, this.y - 20, -this.dash, 10, 1.3); } break;
      }
      case 'dizzy': this.walk(0, dt, 4); this.riseTo = -34; this.openTo = 36; this.lickTo = .24; if (this.mt > 1.9) { this.go('gap'); this.A.sfx('creak', .6, 1.1, this.x); } break;
      case 'taste': { const q = this.mt / .62; this.walk(0, dt); this.openTo = 58; this.lickTo = .1 + .04 * Math.sin(this.mt * 60); if (q > 1) { this.go('lick'); this.bit = false; A.sfx('zip', .9, .8, this.x); A.sfx('whoosh', .6, .9, this.x); } break; }
      case 'lick': { const e = this.mt; this.openTo = 62; this.lickTo = e < .34 ? 1 : 0; this.lick = e < .16 ? ease.out3(e / .16) : this.lick; const reach = 130 + 500 * this.lick; if (!this.bit && this.lick > .2 && A.bite(this.x + this.dash * 120, this.x + this.dash * reach, this.y - 62, this.y + 4, 12, this.x, { kx: 380, ky: 300 })) this.bit = true; if (e > .75) this.go('gap'); break; }
    }
  }
  private dash = 1; private bit = false; private dustT = 0;
  /** chi tocca adesso? Uno alla volta, mai lo stesso due volte di fila; ogni due interventi si muove il tavolo */
  private next() {
    const A = this.A, L = this.left_; if (this.solo) { const p = this.prey, a = Math.abs(p.x - this.x), n = this.since++ % 5; this.dash = this.dir; if (n === 1 || n === 4) { if (a < 640) { this.go('taste'); A.sfx('stick', .8, .7, this.x); } else this.charge(); } else if (n === 2) this.stomp(); else if (n === 3) this.invite(); else this.charge(); return; }
    if (this.since >= 2) { this.since = 0; if (this.turn % 2) this.stomp(); else this.invite(); this.turn++; return; } this.since++;
    const alive = L.filter(g => g !== this.prev); const g = (alive.length ? alive : L)[Math.floor(A.rnd(0, .999) * (alive.length || L.length))]; this.prev = this.speaker = g; this.poise = POISE; g.say(CALL[g.i][Math.floor(A.rnd(0, 2.99))], 1.3); A.sfx('ding', .5, .7, g.x); this.go('call');
  }
  private prev: Guest | null = null;
  private charge() { this.go('rear'); this.A.sfx('growl', 1, .6, this.x); this.A.sfx('creak', .8, .7, this.x); }
  private stomp() { this.go('crouch'); this.hitOnce = false; this.A.sfx('creak', .9, .5, this.x); }

  /** l'intervento di chi parla; vero quando ha finito */
  private speech(dt: number, t: number): boolean {
    const A = this.A, g = this.speaker!, m = A.me, n = this.left_.length < 3 ? 1 : 0; if (!g) return true; const beat = (T0: number, N: number, f: (i: number) => void) => { const i = Math.floor(t / T0); this.talkQ = clamp(t / (T0 * N)); if (this.k1 <= i && this.k1 < N) { f(this.k1); this.k1++; } return t % T0 / T0; };
    if (g.i === 0) { const N = 5 + n, q = beat(.62, N, i => this.bla(g, i)); this.puff = this.k1 < N ? smooth((q - .5) * 2) : 0; return t > .62 * N + .3; }
    if (g.i === 1) { const T0 = .98, N = 3 + n, q = beat(T0, N + 1, i => { if (i < N) { this.spot.on = true; this.spot.lock = 0; A.sfx('tick', .7, 1.4, m.x); } else this.spot.on = false; }), s = this.spot; if (s.on) { if (q < .56) s.x = damp(s.x || m.x, m.x + clamp(m.vx * .12, -60, 60), 13, dt); else if (!s.lock) { s.lock = 1; A.sfx('snap', .4, 1.5, s.x); } s.q = q; this.aimY = clamp(1 - Math.abs(s.x - g.x) / 700); if (q > .84 && s.lock === 1) { s.lock = 2; this.slab(s.x, this.k1 - 1 >= N - 1 ? 2 : (this.k1 - 1) % 2); } } return t > T0 * N + .2; }
    if (g.i === 2) { const T0 = 1.06, N = 3 + n, q = beat(T0, N + 1, i => { if (i > 0) this.ring(g); if (i < N) A.sfx('buzz', .5, .8 + i * .12, g.x); }); this.puff = this.k1 <= N ? smooth(q * 1.3) : 0; return t > T0 * N + .5; }
    const N = 5 + n, q = beat(.58, N, i => this.zzz(g, i)); this.puff = .5 - .5 * Math.cos(q * 6.283); return t > .58 * N + .6;
  }
  /** «bla»: un fumetto basso da saltare, uno che rimbalza. Con un colpo tornano indietro */
  private bla(g: Guest, i: number) {
    const A = this.A, o = g.mouth, d = g.dir, c = part('bla' + (i * 2 + g.i + this.turn) % 5, 0, 0, .46), hop = i % 2 === 1; A.sfx('shout', .5, .8 + (i % 3) * .12, g.x); const r = 25;
    A.shoot({ x: o.x + d * 26, y: o.y, vx: d * (hop ? 390 : 520), vy: hop ? -160 : 60, r, dmg: 8, life: 3.4, free: true, c, from: g, blow: { kind: 'voice', kx: 200 }, up: (s, dt) => { if (s.mine) return; s.vy += 1500 * dt; if (s.y > A.G - r - 4 && s.vy > 0) { s.y = A.G - r - 4; if (hop) { s.vy = -720; A.sfx('tock', .3, .8, s.x); } else s.vy = 0; A.fx.dust(s.x, A.G, 0, 1, .5); } c.rotation = (hop ? clamp(s.vy / 2600, -.3, .3) : .07 * Math.sin(s.t * 18)) * d; c.scale.set(.46 * Math.min(1, .3 + s.t * 5)); } });
  }
  /** la diapositiva cade dove puntava il laser */
  private slab(x: number, i: number) {
    const A = this.A, c = new Container(), s = part('slab' + i, 0, 0, .56), T2 = .11; c.addChild(s); let hit = false; A.sfx('whoosh', .5, 1.2, x);
    A.add(c, 'front', (_, t) => { const q = clamp(t / T2); c.position.set(x, A.G + 3 - 760 * (1 - q * q)); if (q >= 1 && !hit) { hit = true; A.sfx('clap', .8, .6, x); A.sfx('thud', .8, .8, x); A.shake(.24); A.fx.dust(x - 60, A.G, -1, 4, .9); A.fx.dust(x + 60, A.G, 1, 4, .9); A.bite(x - 78, x + 78, A.G - 150, A.G + 4, 12, x + (A.me.x < x ? 1 : -1), { kx: 300, ky: 220 }); this.jolt.kick(1.4); } const u = t - T2; s.scale.y = .56 * (1 / 1) * (1 + (u > 0 ? .1 * Math.exp(-u * 9) * Math.cos(u * 40) : .12)); s.skew.x = u > 0 ? .02 * Math.sin(u * 30) * Math.exp(-u * 5) : 0; if (u > .55) { c.alpha = 1 - smooth((u - .55) / .22); s.scale.x = .56 * (1 + (u - .55) * .3); } if (u > .55 && !this.shard.has(c)) { this.shard.add(c); for (let j = 0; j < 9; j++) A.fx.emit({ tex: shapes().shard, x: x + A.rnd(-80, 80), y: A.G - A.rnd(10, 140), vx: A.rnd(-120, 120), vy: A.rnd(-160, -20), g: 700, life: A.rnd(.3, .6), r: A.rnd(0, 6), vr: A.rnd(-9, 9), s0: .16, s1: 0, tint: 0xdfe6d6 }); } return t < T2 + .8; });
  }
  private shard = new WeakSet<Container>();
  /** «mi sentite?»: l'eco si allarga dal microfono. Si attraversa con uno scatto, o si salta fra un'onda e l'altra */
  private ring(g: Guest) {
    const A = this.A, o = g.mouth; let hit = false; A.sfx('drone', .5, 1.6, o.x); A.sfx('squeak', .35, .7, o.x); A.paint(1.7, 'front', (G0, q, t) => { const r = 40 + 560 * t, a = 1 - smooth((q - .7) / .3); for (const [w, c, k, o2] of [[15, 0x17151a, .5, 0], [8, 0xbfe0e0, .95, 0], [3, 0xfbfff4, .9, 0], [3, 0x8fd0c8, .6, -18], [2, 0x8fd0c8, .4, -32]] as const) { const R = Math.max(4, r + o2); G0.moveTo(o.x + R, o.y); for (let i = 1; i <= 64; i++) { const h = i / 64 * 6.283, z = R + 5 * Math.sin(h * 22 + t * 30) * (1 - q); G0.lineTo(o.x + Math.cos(h) * z, o.y + Math.sin(h) * z); } G0.stroke({ color: c, width: w, alpha: a * k }); }
      const m = A.me, d = Math.hypot(m.x - o.x, m.y - 100 - o.y); if (!hit && a > .5 && Math.abs(d - r) < 26) { if (A.hurt(9, o.x, undefined, { kx: 260 })) hit = true; else if (m.dashing) hit = true; } });
  }
  /** bolle di sonno: lente, ma chi le tocca si intorpidisce */
  private zzz(g: Guest, i: number) {
    const A = this.A, o = g.mouth, c = part('snore' + i % 2, 0, 0, .62), ph = A.rnd(0, 6), k = A.rnd(.9, 1.15); if (i % 2) A.sfx('yawn', .5, .8, g.x); const m = A.me; A.shoot({ x: o.x, y: o.y - 20, vx: g.dir * 60, vy: -70, r: 24, dmg: 5, life: 6.5, free: true, c, from: g, blow: { kind: 'voice', stun: .8 }, end: s => A.fx.sparks(s.x, s.y, 4, 0xa9c3bb, .4), up: (s, dt) => { if (s.mine) return; const dx = m.x - s.x, dy = m.y - 96 - s.y, l = Math.hypot(dx, dy) || 1, v = 118 * k * Math.min(1, s.t); s.vx = damp(s.vx, dx / l * v + 26 * Math.sin(s.t * 2.2 + ph), 1.6, dt); s.vy = damp(s.vy, dy / l * v + 34 * Math.cos(s.t * 1.7 + ph), 1.6, dt); c.rotation = .16 * Math.sin(s.t * 2 + ph); c.scale.set(.62 * Math.min(1, .2 + s.t * 1.6) * (1 + .04 * Math.sin(s.t * 6))); if (l < 74 && s.t > .3 && A.graceT <= 0 && !m.dashing) drowsy(A); } });
  }
  /** il tavolo ricade: l'onda corre sul pavimento, si salta */
  private slam() {
    const A = this.A; A.sfx('boom', .9, .8, this.x); A.sfx('gavel', .9, .5, this.x); A.shake(.5); this.jolt.kick(11); this.rise = -40; for (const d of [-1, 1]) { let x = this.x + d * 230, hit = false; A.fx.dust(x, this.y, d, 7, 1.3); A.paint(1.15, 'front', (g, q, t) => { x = this.x0 + d * (230 + 660 * t); const h = 62 * (1 - q * q) * clamp(t * 12); for (let i = 0; i < 6; i++) { const u = x - d * i * 21, z = h * (1 - i * .15) * (.72 + .28 * Math.sin(t * 40 + i * 2)); g.poly([u - 15, A.G + 4, u - 7 + d * 5, A.G - z, u + 9 + d * 5, A.G - z * .84, u + 15, A.G + 4]).fill({ color: i % 2 ? 0x5a3722 : 0x7d5336, alpha: 1 - q * q }).moveTo(u - 7 + d * 5, A.G - z).lineTo(u + 9 + d * 5, A.G - z * .84).stroke({ color: 0xffdfb2, width: 2.6, alpha: .9 * (1 - q) }); } const m = A.me; if (!hit && q < .85 && Math.abs(m.x - x) < 40 && m.y > A.G - 46 && A.hurt(12, x - d * 40, undefined, { kx: 260, ky: 360 })) hit = true; }); } this.x0 = this.x;
  }
  private x0 = 0;

  // ---------------------------------------------------------------- «prego, si accomodi»
  /** una sedia arriva alle spalle, carica chi trova e lo porta al tavolo */
  private invite() {
    const A = this.A, m = A.me, [l, r] = A.bounds, s = Math.sign(m.x - this.x) || 1, d = -s, c = new Container(), sign = part('mt-foryou', -d * 12, -108, .4); let x = clamp(m.x + s * 820, l + 60, r - 60), v = 0, on: Cast | null = null, free = false, off = 0; this.go('reel'); this.chairT = 1; c.addChild(part('chair-base', 0, 0, .3), part(d > 0 ? 'chairC-4' : 'chairC-12', 0, -154 * .3, .3), sign); const g = new Graphics(); c.addChild(g); A.sfx('bell', .6, 1.3, x); A.sfx('wheels', .5, 1.2, x);
    this.guests.filter(o => o.ko <= 0).slice(0, 1).forEach(o => o.say('Si accomodi!', 1.2)); if (this.solo) this.say('Si accomodi!', 1.2);
    A.paint(1.5, 'front', (e, _q, t) => { const w = A.view, out = x < w.x + 30 ? -1 : x > w.x + w.w - 30 ? 1 : 0; if (!out || on || free) return; const X = out < 0 ? w.x + 58 : w.x + w.w - 58, k = ease.outBack(clamp(t * 5)) * (1 + .07 * Math.sin(t * 18)), Y = A.G - 104; e.circle(X, Y, 37 * k).fill({ color: 0x17151a, alpha: .92 }).circle(X, Y, 37 * k).stroke({ color: 0xe0683c, width: 5 }).poly([X + out * 50 * k, Y, X + out * 34 * k, Y - 15 * k, X + out * 34 * k, Y + 15 * k]).fill(0xe0683c).roundRect(X - 12 * k, Y - 22 * k, 6 * k, 26 * k, 3).fill(0xffd9a0).roundRect(X - 12 * k, Y - 1 * k, 25 * k, 7 * k, 3).fill(0xffd9a0).rect(X - 1 * k, Y + 5 * k, 4 * k, 11 * k).fill(0xffd9a0).rect(X - 11 * k, Y + 15 * k, 24 * k, 4 * k).fill(0xffd9a0); });
    A.add(c, 'mid', (dt, t) => {
      g.clear(); if (t < .72) { const k = ease.outBack(clamp(t * 5)); c.rotation = .03 * Math.sin(t * 60) * clamp(t * 2); g.poly([-6 * k, -178 * 1, 7 * k, -178, 4 * k, -178 + 30 * k, -3 * k, -178 + 30 * k]).fill(0xe0683c).circle(0, -178 + 38 * k, 5 * k).fill(0xe0683c); }
      else if (!on && !free) { v = damp(v, d * 760, 7, dt); c.rotation = -d * .06; if (Math.random() < .3) A.fx.dust(x - d * 30, A.G, -d, 1, .7); const k = A.kit; if (Math.abs(x - m.x) < 52 && m.y > A.G - 40 && !m.dashing && A.graceT <= 0 && k.hp > 0 && k.cast?.i !== 3) { on = k.act(seated(d), 5); m.look(d); sign.visible = false; A.sfx('spring', .8, .8, x); A.sfx('wheels', .7, 1, x); } else if (d * (x - this.x) > -170) free = true; }
      if (on) {
        if (A.kit.cast !== on) { on = null; free = true; v = d * 120; } else { x = m.x - d * 4; on.vx = d * lerp(300, 620, clamp(on.t * 1.4)); if (on.d.out) { A.kit.stop(true); m.vy = -760; m.grounded = false; m.vx = -d * 180; on = null; free = true; v = d * 420; A.word('Ho un altro impegno!', m.x, m.y - 270, { size: 44 }); A.sfx('pop', .8, 1, x); }
          else if (Math.abs(m.x - this.x) < 236) { A.kit.stop(true); on = null; free = true; v = 0; this.chairT = 0; this.open = 78; A.graceT = 0; A.sfx('snap', 1, .5, this.x); A.shake(.4); A.hurt(13, this.x, undefined, { kx: 640, ky: 460 }); } }
      }
      if (free) { off += dt; v *= Math.exp(-3 * dt); c.alpha = 1 - smooth((off - .5) / .4); if (off > .9) { this.chairT = 0; return false; } } x += on ? 0 : v * dt; c.position.set(x, A.G); if (this.ko > 0 || this.down && !on) free = true; return true;
    });
  }

  // ---------------------------------------------------------------- sembrava finita
  private comeback() {
    const A = this.A, t = this.mt, at = (s: number) => { if (this.wake2 < s && t >= s) { this.wake2 = s; return true; } return false; }; this.walk(0, .008); this.riseTo = t < 2.7 ? -14 : 40; this.openTo = t < 2.7 ? 0 : 78; if (at(1.1)) { this.say('«La riunione è terminata.»', 1.6); A.sfx('blip', .6, .5, this.x); } if (at(2.05)) { this.flip = 1; this.cal.visible = false; this.cal1.visible = true; A.sfx('flip', 1, .8, this.x); }
    if (at(2.4)) { this.eyesOn = true; A.sfx('creak', 1, .5, this.x); } if (at(2.85)) { A.sfx('growl', 1, .5, this.x); A.sfx('boom', .6, .7, this.x); A.shake(.6); this.jolt.kick(12); A.word('Riparte!', this.x, this.y - 420, { size: 86, color: 0xf3c493 }); for (const q of this.items) { q.k *= 1.4; if (this.names.includes(q.s)) q.v = [q.x * 1.6 + A.rnd(-90, 90), A.rnd(-760, -520), A.rnd(-9, 9), 0]; } }
    if (t > 3.7) { this.solo = true; this.since = 0; this.go('gap'); }
  }
  private eyesOn = false;
  protected override gone_() { const A = this.A; this.spot.on = false; A.slow(.3, .8); A.shake(.6); A.sfx('gavel', 1, .5, this.x); A.sfx('chime', .7, .7, this.x); this.jolt.kick(12); this.wince = 1; }
  /** torna un tavolo: resta lì, con le sedie libere */
  protected leave(dt: number) { this.fly(dt); this.vx *= Math.exp(-4 * dt); this.openTo = this.mt < .9 ? 36 : 0; this.lickTo = this.mt < .9 ? .3 : 0; this.riseTo = this.mt < 1.1 ? -34 : 0; this.spin = damp(this.spin, Math.round(this.spin / 360) * 360, 9, dt); this.tilt.step(0, dt); if (this.mt > 1.3 && !this.said) { this.said = true; this.eyesOn = false; this.say('…ok.', 2, { size: 34 }); this.A.sfx('ding', .5, .6, this.x); } }
  private said = false;

  override step(dt: number) {
    super.step(dt); if (this.ko <= 0 && this.busy) { this.openTo = 40; this.riseTo = 0; } this.wince -= dt; this.rise = damp(this.rise, this.riseTo, this.riseTo < this.rise ? 12 : 7, dt); this.open = damp(this.open, this.openTo, this.openTo > this.open ? 18 : 10, dt); this.lick = damp(this.lick, this.lickTo, this.lickTo > this.lick ? 26 : 10, dt); this.top = TOP + this.rise + 2.4 * Math.sin(this.t * 1.3);
    this.rock = clamp(this.tilt.x * .5, -40, 40) + (this.mode === 'rear' ? -this.dash * 7 * smooth(this.mt * 3) + Math.sin(this.mt * 50) : this.mode === 'charge' ? this.dash * 3 : 0) + clamp(this.vx * .004, -2, 2);
  }

  // ---------------------------------------------------------------- disegno
  draw(dt: number, frozen: boolean) {
    const v = this.view, A = this.A, t = this.t; v.visible = !this.gone; v.position.set(this.x, this.y); this.shiver(frozen); if (this.gone) return; const sq = clamp(this.squash.step(0, dt), -.2, .2), j = this.jolt.step(0, dt), out = this.ko > 0, k = this.scale; this.body.scale.set((1 - sq * .4) * k, (1 + sq) * lerp(1, .5, this.has('flat') ? 1 : 0) * k); this.rk.pivot.y = -this.top * .6; this.rk.y = -this.top * .6 - 235 * Math.abs(Math.sin(this.rock * DEG)); this.rk.rotation = this.rock * DEG + this.spin * DEG; this.boat.position.set(0, -this.top);
    // gambe: cinque tubi su rotelle, che arrivano sempre un attimo dopo
    LEGS.forEach((lx, i) => { const F = this.feet; F[i] = damp(F[i], this.x + lx * (1.02 - this.rise * .0016), 16 - i % 3 * 2, dt); const fx = clamp(F[i] - this.x, lx - 60, lx + 60), up = this.grounded ? 0 : -clamp(A.G - this.y, 0, 26) - 4, w = this.wheels[i]; hose(this.legs[i], lx / T, (-this.top + 34) / T, fx / T, (up - 40 * T) / T, 226, Math.sign(lx - .1) || 1, .1); w.position.set(fx, up - 24 * T); w.rotation = clamp((fx - lx) * .01, -.4, .4); });
    // bocca
    const o = clamp(this.open + 3 * Math.sin(t * 22) * clamp(this.open / 60), 0, this.grounded ? this.top - 128 : 99), tl = this.lick; this.jaw.y = o; this.jaw.rotation = .02 * Math.sin(t * 13) * clamp(o / 50); this.fangs.y = -34 * (1 - clamp(o / 14)); this.maw.scale.y = T * (.2 + (o + 4) / 88); this.maw.visible = o > 1; this.fangs.visible = o > .6; this.tc.visible = tl > .02;
    if (tl > .02) { const d = this.mode === 'sag' || out ? -.2 : this.mode === 'dizzy' ? .3 : this.dash, y0 = (150 * T + o * .55) / T, gy = (this.top - 20) / T, Lx = tl > .4 ? (120 + 500 * tl) / T : 0; const P = (u: number): [number, number] => { if (Lx) { const x = d * u * Lx, k2 = smooth(u * 3.2); return [x, lerp(y0, gy, k2) - 16 * Math.sin(u * 11 - t * 20) * u]; } const l = tl * 900; return [d * 60 + d * u * l * .5 + 6 * Math.sin(u * 5 + t * 4), Math.min(gy, y0 + u * l)]; }, len = 890, side = d < 0 ? 0 : 1; this.tongues.forEach((s, i) => { s.mesh.visible = i === side; }); this.tongues[side].bend((u, s) => { const q = clamp(u / len), [x, y] = P(q), [x1, y1] = P(Math.min(1, q + .02)), [x2, y2] = P(Math.max(0, q - .02)); s.x = x; s.y = y; s.a = Math.atan2(y1 - y2, x1 - x2); }); }
    // occhi
    const p = this.prey, look = clamp((p.x - this.x) / 260, -1, 1); for (const e of this.eyes) { const open = this.eyesOn && !out, ow = this.wince > 0 && (open || out || this.down); e.ow.visible = ow; e.ball.visible = e.pup.visible = open && !ow; e.lid.visible = open && !ow; e.shut.visible = !open && !ow; e.pup.position.set(look * 15 * T, (this.mode === 'dizzy' ? 6 * Math.sin(t * 8) : 2) * T); e.lid.y = this.mode === 'charge' || this.mode === 'rear' ? 5 : 0; }
    // quello che sta sul piano salta quando il tavolo batte
    this.items.forEach((q, i) => { const w = q.v; if (w) { w[3] += dt; w[1] += 2200 * dt; q.x += w[0] * dt; q.y += w[1] * dt; q.s.position.set(q.x, q.y); q.s.rotation += w[2] * dt; q.s.alpha = 1 - smooth((w[3] - .55) / .3); q.s.visible = w[3] < .9; return; } const h = Math.abs(j) * 9 * q.k; q.s.position.set(q.x + Math.sin(i * 2.1) * j * 1.6, q.y - h); q.s.rotation = j * .025 * (i % 2 ? 1 : -1) * q.k; }); this.mics.forEach(([a, b], i) => { const on = this.speaker?.i === i; b.visible = on; a.visible = !on; b.position.copyFrom(a.position); b.rotation = a.rotation; }); const ca = this.cal1.visible ? this.cal1 : this.cal; this.flip = damp(this.flip, 0, 4, dt); ca.rotation = clamp(-this.rock * DEG - this.vx * .0007 + Math.sin(t * 1.7) * .03 + j * .03, -.6, .6) + this.flip * Math.sin(t * 24) * .4;
    const s = this.speaker; this.glow.alpha = damp(this.glow.alpha, s && !this.down ? .2 : 0, 8, dt); if (s) this.glow.position.set(SEAT[s.i], -90); this.glow.scale.set(2.2, 3.4); this.boat.tint = this.legC.tint = out ? 0xffffff : this.dye; this.cast(4.6 * k); this.marks.clear(); if (this.solo && !out) { const y = -this.top - 60; if (this.mode === 'rear') this.warn(this.marks, y, clamp(this.mt / .82), this.dash * 20); else if (this.mode === 'taste') this.warn(this.marks, y, clamp(this.mt / .62), this.dash * 20); else if (this.mode === 'dizzy') { this.st.set('open', .1); this.signs(this.marks, y + 20); } else this.signs(this.marks, y + 20); } if (this.mode === 'crouch' && !this.hitOnce) this.warn(this.marks, -this.top - (this.solo ? 60 : 236), clamp(this.mt / .62));
    this.pointer(dt);
  }
  /** il laser: segue, si ferma, e lì cade la diapositiva */
  private pointer(_dt: number) { const g = this.laser, s = this.spot, A = this.A; if (g.destroyed) return; g.clear(); if (!s.on || !this.speaker || s.lock === 2) return; const h = this.speaker.finger, y = A.G - 3, L = s.lock === 1, a = L ? 1 : .75; g.moveTo(h.x, h.y).lineTo(s.x, y).stroke({ color: 0xff5a3c, width: L ? 4 : 2, alpha: .55 * a }); g.ellipse(s.x, y, 78, 12).stroke({ color: 0xff5a3c, width: L ? 5 : 2.6, alpha: a }); if (L) { const q = clamp((s.q - .56) / .28); g.rect(s.x - 78, y - 230, 156, 230).fill({ color: 0xdfe6d6, alpha: .1 + .16 * q }); g.ellipse(s.x, y, 78 * q, 12 * q).fill({ color: 0xff5a3c, alpha: .5 }); } g.circle(s.x, y - 2, 5).fill({ color: 0xffd9a0, alpha: a }); }
}

// ====================================================================== quello che succede a chi si comanda
/** intorpidimento: per un paio di secondi si corre meno */
function drowsy(A: Arena) { const m = A.me; if (m.drag < 1) return; A.weigh(drowsy, .5); const g = new Graphics(); A.add(g, 'front', (_, t) => { g.clear(); for (let i = 0; i < 2; i++) { const q = (t * .6 + i * .5) % 1, k = 6 + 8 * q, x = m.x + 26 + q * 26, y = m.y - 226 - q * 40; g.moveTo(x - k, y - k).lineTo(x + k, y - k).lineTo(x - k, y + k).lineTo(x + k, y + k).stroke({ color: 0xc9ddd4, width: 3.4, alpha: 1 - q }); } if (t < 1.9) return true; A.weigh(drowsy); return false; }); }
/** caricato su una sedia: ci si libera premendo tasti a ripetizione */
const seated = (d: number): Skill => ({
  name: 'Seduta', cd: 0, T: 2.2, cancel: 99, text: '', icon: () => {}, blend: .08,
  start: k => { k.d.n0 = k.kit.taps; k.dir = d; }, tick: k => { if (k.kit.taps - k.d.n0 >= 5) k.d.out = true; },
  clip: (p, c, k) => { const w = Math.sin(k.t * 21) * 7, L = c.L; p.legs = 'run'; p.y = L - 92; p.hip = -8; p.tor = -12 + w * .5; p.head = 6 + w; foot(p, 'F', L * .62, -34, -24); foot(p, 'N', L * .5, -22, -16); p.aN0 = -58 + w * 3; p.aN1 = 24; p.aF0 = 118 - w * 3; p.aF1 = 34; p.ab = 22; },
});
