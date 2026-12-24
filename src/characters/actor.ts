import { Container, Sprite, Texture } from 'pixi.js';
import { ATLAS } from '../engine/assets';
import { Spring, approach, clamp, damp, lerp, noise1, smooth } from '../engine/math';
import { Fx, shapes } from '../fx/fx';
import { Pose, PoseBlender, copyPose, zeroPose } from '../rig/pose';
import { Rig } from '../rig/rig';
import { REST, wrap } from '../rig/yaw';
import { Ctx, clear, cycleLength } from './clips';
import { MOVES, MoveSet } from './moves';
import { Prop, makeProp } from './props';
import { RIGS } from './rigs';

export interface Solid { x0: number; x1: number; y0: number; y1: number; oneWay?: boolean }
export interface Level { solids: Solid[]; left: number; right: number }
/** quello che il giocatore (o un copione) chiede al personaggio */
export interface Cmd { x: number; down: boolean; jump: boolean; jumpP: boolean; dashP: boolean }
export const NO_CMD: Cmd = { x: 0, down: false, jump: false, jumpP: false, dashP: false };

/** Un gesto in corso (un'abilità): decide la posa, quanto ci si può muovere e quanto si pesa. Lo governa combat/kit.ts */
export interface Doing {
  clip(p: Pose, c: Ctx): void;
  t: number; T: number;                       // secondi passati, durata
  move: number; grav: number;                 // quanto risponde ai comandi (0..1) e alla gravità (0 = resta sospeso)
  vx: number | null; vy: number | null;       // velocità imposta dal gesto
  blend?: number;                             // passaggio dalla posa precedente, in secondi
}

export type State = 'idle' | 'run' | 'air' | 'djump' | 'dash' | 'land' | 'crouch' | 'skid' | 'flair' | 'cast';
export type ActorEvent = 'step' | 'jump' | 'djump' | 'dash' | 'land' | 'turn';
/** quanto dura il passaggio verso ogni stato: brevi dove serve prontezza */
const BLEND: Record<State, number> = { idle: .24, run: .13, air: .11, djump: .06, dash: .05, land: .05, crouch: .11, skid: .07, flair: .16, cast: .07 };
const HW = 30, TALL = 200, STEP_UP = 30;
/** durata di un cambio di direzione: a terra, in aria, partendo di scatto */
const TURN = .19, TURN_AIR = .22, TURN_DASH = .085;

export class Actor {
  readonly view = new Container(); readonly body = new Container();
  readonly behind = new Container(); readonly infront = new Container();
  readonly shadow: Sprite;
  readonly rig: Rig; readonly mv: MoveSet; readonly prop: Prop | null;
  x = 0; y = 0; vx = 0; vy = 0; facing = 1; grounded = true; state: State = 'idle';
  /** sul posto: corre ma non avanza (anteprima nel menu) */
  treadmill = false;
  autoFlair = true; frozen = false;
  /** moltiplicatore di velocità (il caffè dell'atrio) */
  boost = 1; /** quanto lo rallenta quello che ha addosso (i post-it): sta a parte, così non litiga con le abilità che cambiano `boost` */ drag = 1;
  /** abilità in corso */
  doing: Doing | null = null; private did: Doing | null = null; /** il gesto è cominciato mentre si saliva: finché dura la spinta del salto si pesa come prima, altrimenti ogni colpo farebbe volare */ private rising = false;
  /** ritocco alla posa di tutti gli stati (chi barcolla, chi trema): casting = c'è un'abilità in corso */
  tweak: ((p: Pose, c: Ctx, casting: boolean) => void) | null = null;
  /** la vela di BENMIR guidata da un'abilità: posto rispetto ai piedi, misura, quanto comanda (0..1) */
  sail: { x: number; y: number; s: number; q: number } | null = null;
  onEvent: (e: ActorEvent, power: number) => void = () => {};
  readonly ctx: Ctx; readonly pose: Pose = zeroPose();
  private blend = new PoseBlender();
  private px = 0; private py = 0; private coyote = 0; private buffer = 0; private dashCd = 0; private dashLeft = 0; private dashDir = 1; private airDash = true; private airJump = true;
  /** chi cade di peso sfonda i ripiani */ heavy = false; private dropT = 0; private dropS: Solid | null = null; private skidT = 0; private landQ = 1; private djQ = 1; private flairLeft = 0; private idleT = 0; private nextFlair = 5; private crouching = false;
  // giro: phi = da che parte sta guardando il corpo (gradi, vedi rig/yaw.ts); la fisica cambia verso subito, lui ci arriva
  private phi = REST; private turnFrom = REST; private turnQ = 1; private turnT = TURN; private psi = REST; private spinV = 0; private spinDir = 1; private rotDir = 1; private armSide = 1; private spinning = false; private sym = 1; private settling = false;
  private squash = new Spring(0, 420, 20); private lean = new Spring(0, 260, 21); private lvx = 0; private stepOff = 0; private ghostT = 0; private groundY = 0; private lastPh = 0;
  ground: Solid | null = null;

  constructor(readonly id: string, readonly texture: Texture, readonly fx: Fx | null, public k = .68) {
    this.mv = MOVES[id]; this.rig = new Rig(texture, ATLAS[id], RIGS[id]);
    this.ctx = { rest: this.rig.rest, H: this.rig.H, L: this.rig.L, t: 0, T: Math.random() * 20, q: 0, ph: 0, v: 0, u: 0 };
    this.shadow = new Sprite(shapes().glow); this.shadow.anchor.set(.5); this.shadow.tint = 0x050405; this.shadow.scale.set(1.5 * k * 1.4, .2 * k * 1.4);
    this.view.addChild(this.shadow, this.behind, this.body, this.infront); this.body.addChild(this.rig.mesh); this.body.scale.set(k);
    this.prop = makeProp(this);
    this.nextFlair = 4 + Math.random() * 4;
  }
  destroy() { this.view.destroy({ children: true }); }
  setPos(x: number, y: number) { this.x = this.px = x; this.y = this.py = this.groundY = y; this.rig.settle(); }
  setScale(k: number) { this.k = k; this.body.scale.y = k; }

  /** forza il verso, senza giravolta */
  face(d: number) { this.facing = this.spinDir = this.rotDir = this.armSide = d; this.phi = this.psi = this.turnFrom = REST * d; this.turnQ = this.sym = 1; this.spinV = 0; this.spinning = this.settling = false; }
  /** si sta girando? (0 = no, altrimenti avanzamento del giro) */
  get turning() { return this.turnQ < 1 ? this.turnQ : 0; }
  playFlair() { if (this.grounded && this.state !== 'dash') { this.flairLeft = this.mv.flairT; this.enter('flair', true); } }
  get flairing() { return this.flairLeft > 0; }
  /** contraccolpo: il corpo si schiaccia e si allunga come una molla */
  kick(v: number) { this.squash.kick(v); }
  /** ha preso un colpo: d = da che parte lo spinge, k = quanto forte */
  flinch(d: number, k = 1) { this.ouch = k; this.ouchD = d * this.facing; } private ouch = 0; private ouchS = 0; private ouchD = -1;
  /** le ricariche di aria (scatto e secondo salto) tornano disponibili */
  refresh() { this.airDash = this.airJump = true; }
  get dashing() { return this.dashLeft > 0; }
  /** comincia un gesto: interrompe scatto, mezzi giri e capriole */
  begin(d: Doing) { this.doing = d; this.rising = !this.grounded && this.vy < 0; this.dashLeft = 0; this.djQ = this.landQ = 1; this.skidT = 0; this.crouching = false; }
  /** si gira verso d; at = secondi per arrivarci */
  look(d: number, T = TURN_DASH) { if (d) this.setFacing(Math.sign(d), T); }

  // ============================================================== fisica (passo fisso)
  step(dt: number, cmd: Cmd, lvl: Level) {
    const P = this.mv.par; this.px = this.x; this.py = this.y; if (this.frozen) return;
    this.coyote = this.grounded ? .09 : this.coyote - dt; this.buffer = cmd.jumpP ? .13 : this.buffer - dt; this.dashCd -= dt; this.dropT -= dt; this.skidT -= dt;
    if (this.grounded) { this.airDash = true; this.airJump = true; }
    const want = Math.abs(cmd.x) > .2 ? Math.sign(cmd.x) : 0, D = this.doing;

    if (cmd.dashP && !D && this.dashCd <= 0 && this.dashLeft <= 0 && (this.grounded || this.airDash)) {
      if (!this.grounded) this.airDash = false;
      this.dashDir = want || this.facing; this.setFacing(this.dashDir, TURN_DASH); this.dashLeft = P.dashT; this.dashCd = P.dashT + .22; this.crouching = false; this.flairLeft = 0;
      this.enter('dash', true); this.onEvent('dash', 1); this.ghostT = 0;
      this.fx?.streaks(this.x, this.y - 105, this.dashDir, 5); if (this.grounded) this.fx?.dust(this.x - this.dashDir * 16, this.y, -this.dashDir, 5, 1.1);
    }
    if (this.dashLeft > 0) {
      this.dashLeft -= dt; const q = 1 - this.dashLeft / P.dashT;
      this.vx = this.dashDir * P.dash * (q < .7 ? 1 : lerp(1, .5, (q - .7) / .3)); this.vy = 0;
      if (this.buffer > 0 && (this.coyote > 0) && q > .35) this.dashLeft = 0;
      if (this.dashLeft <= 0) this.vx = this.dashDir * P.speed * (want === this.dashDir ? 1.05 : .55);
    } else {
      this.crouching = this.grounded && !D && cmd.down && Math.abs(this.vx) < 160;
      const top = P.speed * this.boost * this.drag * (D ? D.move : 1), target = this.crouching ? 0 : cmd.x * top, over = Math.abs(this.vx) > top && want === Math.sign(this.vx);
      const acc = (this.grounded ? (want === 0 ? 1.15 : want !== Math.sign(this.vx || want) ? 1.5 : 1) : want === 0 ? .42 : .8) * P.accel * (over ? .35 : 1);
      if (this.grounded && want && want !== Math.sign(this.vx) && Math.abs(this.vx) > P.speed * .62 && this.skidT <= 0) { this.skidT = .1; this.fx?.dust(this.x + Math.sign(this.vx) * 26, this.y, Math.sign(this.vx), 4, .9); this.onEvent('turn', 1); }
      this.vx = D && D.vx !== null ? D.vx : approach(this.vx, target, acc * dt * (D && !this.grounded ? .5 : 1));
      if (want && (!D || D.move > .5) && (this.skidT <= 0 || Math.sign(this.vx) === want)) this.setFacing(want);
      if (this.buffer > 0 && !D) {
        if (this.crouching && this.ground?.oneWay) { this.dropS = this.ground; this.dropT = .25; this.buffer = 0; this.grounded = false; this.coyote = 0; this.vy = 60; this.crouching = false; }
        else if (this.coyote > 0) this.doJump(1);
        else if (this.airJump) { this.airJump = false; this.doJump(.86, true); }
      }
      if (this.rising && (this.vy >= 0 || !D)) this.rising = false;
      if (D && D.vy !== null) { this.vy = D.vy; if (this.vy < 0) this.grounded = false; }
      else if (!this.grounded) {
        let g = P.grav * (D ? this.rising ? Math.max(1, D.grav) : D.grav : 1); if (D) { /* il gesto decide da solo quanto pesa */ } else if (this.vy < 0 && !cmd.jump) g *= 2.1; else if (Math.abs(this.vy) < 110 && cmd.jump) g *= .62; else if (this.vy > 0) g *= 1.1;
        this.vy = Math.min(this.vy + g * dt, P.fall);
      }
    }
    this.move(dt, lvl);
  }
  private doJump(k: number, second = false) {
    const P = this.mv.par; this.vy = -Math.sqrt(2 * P.grav * P.jump) * k; this.buffer = 0; this.coyote = 0; this.grounded = false; this.crouching = false; this.flairLeft = 0; this.ground = null;
    if (second) { this.djQ = 0; this.enter('djump', true); this.squash.kick(2.4); this.onEvent('djump', 1); if (!this.prop?.ownDouble) { this.fx?.ring(this.x, this.y - 6, 74); this.fx?.dust(this.x, this.y, 0, 4, .8); } }
    else { this.squash.kick(2.8); this.rig.shake(1.5); this.fx?.dust(this.x, this.y, -Math.sign(this.vx) * .5, 5, .95); this.onEvent('jump', 1); this.enter('air'); }
  }
  private setFacing(d: number, T = this.grounded ? TURN : TURN_AIR) {
    if (d === this.facing) return;
    this.facing = d; this.turnFrom = this.phi; this.turnQ = 0; this.turnT = T * clamp(Math.abs(REST * d - this.phi) / (2 * REST), .35, 1);
  }

  private move(dt: number, lvl: Level) {
    const was = this.grounded, y0 = this.y; let nx = this.x + (this.treadmill ? 0 : this.vx * dt);
    for (const s of lvl.solids) {
      if (s.oneWay || this.y <= s.y0 + .5 || this.y - TALL * .6 >= s.y1) continue;
      if (nx + HW > s.x0 && nx - HW < s.x1) {
        if (was && this.y - s.y0 <= STEP_UP) { this.stepOff += this.y - s.y0; this.y = s.y0; continue; }  // gradino: sale da solo
        if (this.x + HW <= s.x0 + 8) { nx = s.x0 - HW; if (this.vx > 0) this.vx = 0; } else if (this.x - HW >= s.x1 - 8) { nx = s.x1 + HW; if (this.vx < 0) this.vx = 0; }
      }
    }
    if (nx < lvl.left + HW) { nx = lvl.left + HW; if (this.vx < 0) this.vx = 0; } if (nx > lvl.right - HW) { nx = lvl.right - HW; if (this.vx > 0) this.vx = 0; }
    this.x = nx;
    const reach = HW * .55; let hit: Solid | null = null;
    if (this.vy >= 0) {
      const ny = this.y + this.vy * dt, look = was ? STEP_UP : 0;
      for (const s of lvl.solids) {
        if (s === this.dropS && this.dropT > 0 || this.heavy && s.oneWay) continue;
        if (this.x + reach < s.x0 || this.x - reach > s.x1) continue;
        if (Math.min(y0, this.y) <= s.y0 + .5 && ny + look >= s.y0 && (!hit || s.y0 < hit.y0)) hit = s;
      }
      if (hit && was && hit.y0 > this.y + .5) this.stepOff += this.y - hit.y0;   // scende un gradino senza "cadere"
      if (hit) { const imp = this.vy; this.y = hit.y0; if (!was) this.landed(imp); this.vy = 0; this.grounded = true; this.ground = hit; }
      else { this.y = ny; this.grounded = false; this.ground = null; }
    } else {
      let ny = this.y + this.vy * dt;
      for (const s of lvl.solids) if (!s.oneWay && this.x + reach > s.x0 && this.x - reach < s.x1 && ny - TALL < s.y1 && this.y - TALL >= s.y1 - 4) { ny = s.y1 + TALL; this.vy = 0; }
      this.y = ny; this.grounded = false; this.ground = null;
    }
    this.groundY = this.y; if (!this.grounded) { let g = Infinity; for (const s of lvl.solids) if (this.x + reach >= s.x0 && this.x - reach <= s.x1 && s.y0 >= this.y - 1 && s.y0 < g) g = s.y0; this.groundY = g; }
  }
  private landed(v: number) {
    const p = clamp(v / 1100, .15, 1.1); this.squash.kick(-3.6 * p); this.rig.shake(2.2 * p); this.landQ = 0; this.djQ = 1; this.onEvent('land', p);
    this.fx?.dust(this.x - 14, this.y, -1, 3 + Math.round(p * 3), .7 + p * .5); this.fx?.dust(this.x + 14, this.y, 1, 3 + Math.round(p * 3), .7 + p * .5);
  }

  // ============================================================== animazione (una volta per fotogramma)
  private enter(s: State, restart = false) { if (this.state === s && !restart) return; this.state = s; this.ctx.t = 0; this.fresh = true; }
  private fresh = true;

  private pick(dt: number) {
    const M = this.mv, sp = Math.abs(this.vx);
    if (this.doing) { this.idleT = this.flairLeft = 0; this.landQ = 1; const again = this.doing !== this.did; this.did = this.doing; return this.enter('cast', again); } this.did = null;
    if (this.dashLeft > 0) return this.enter('dash');
    if (!this.grounded) { this.idleT = 0; if (this.djQ < 1) return this.enter('djump'); return this.enter('air'); }
    if (this.skidT > 0) return this.enter('skid');
    if (this.crouching) { this.idleT = 0; return this.enter('crouch'); }
    if (sp > 24) { this.idleT = 0; this.landQ = 1; this.flairLeft = 0; return this.enter('run'); }
    if (this.landQ < 1) return this.enter('land');
    if (this.flairLeft > 0) { this.flairLeft -= dt; this.idleT = 0; if (this.flairLeft > 0) return this.enter('flair'); }
    this.idleT += dt; if (this.autoFlair && this.idleT > this.nextFlair) { this.idleT = 0; this.nextFlair = 6 + Math.random() * 5; this.flairLeft = M.flairT; return this.enter('flair'); }
    this.enter('idle');
  }

  /** alpha: frazione di passo fisico, per un movimento liscio a qualsiasi frequenza di schermo */
  animate(dt: number, alpha = 1) {
    const M = this.mv, P = M.par, c = this.ctx, r = this.rig, k = this.k, sp = Math.abs(this.vx);
    if (this.frozen) dt = 0;
    this.pick(dt); c.t += dt; c.T += dt;
    this.advanceTurn(dt);
    if (this.landQ < 1) this.landQ = Math.min(1, this.landQ + dt / .3); if (this.djQ < 1) this.djQ = Math.min(1, this.djQ + dt / P.djT);
    c.v = clamp(sp / P.speed, 0, 1.15); c.u = clamp(this.vy < 0 ? this.vy / 820 : this.vy / 760, -1, 1);
    c.ph = (c.ph + sp * dt / k / cycleLength(M.gait, c.v)) % 1;
    c.q = this.state === 'dash' ? clamp(c.t / P.dashT) : this.state === 'djump' ? this.djQ : this.state === 'land' ? this.landQ : this.state === 'flair' ? clamp(c.t / M.flairT) : 0; c.air = !this.grounded; const D = this.state === 'cast' ? this.doing : null; if (D) { c.t = D.t; c.q = clamp(D.t / D.T); }
    if (this.state === 'run' && c.v > .5) { const a = Math.floor(this.lastPh * 2), b = Math.floor(c.ph * 2); if (a !== b) { this.onEvent('step', c.v); if (M.gait.lift > 0 && this.fx) this.fx.dust(this.x - this.facing * 12, this.y, -this.facing * .6, 2, .55 + P.weight * .35); } } this.lastPh = c.ph;

    const p = this.pose; copyPose(p, r.rest); if (this.state === 'cast') D?.clip(p, c); else M[this.state](p, c); this.tweak?.(p, c, !!D);
    if (this.ouch > 0 || this.ouchS > .01) { this.ouch = Math.max(0, this.ouch - dt * 5); this.ouchS = damp(this.ouchS, this.ouch, 45, dt); const o = this.ouchS, b = this.ouchD; p.tor += 17 * b * o; p.hip += 7 * b * o; p.head += 13 * b * o; p.hx += 5 * b * o; p.y += 5 * o; p.ab += 13 * o; p.aN0 -= 18 * b * o; p.aF0 -= 18 * b * o; }
    // inerzia: il busto anticipa le partenze e "arriva dopo" nelle frenate
    const ax = dt > 0 ? (this.vx - this.lvx) / dt * r.facing : 0; this.lvx = this.vx;
    const ln = this.lean.step(this.state === 'dash' || this.state === 'djump' || D ? 0 : clamp(ax / 5200, -1, 1) * 8, dt); p.tor += ln; p.hip += ln * .3; p.head -= ln * .25;
    if (this.grounded && p.legs === 'run') { p.fNy = Math.min(p.fNy, -clear(p.fNr)); p.fFy = Math.min(p.fFy, -clear(p.fFr)); }  // le suole non bucano il pavimento
    if (this.fresh) { this.blend.begin(p, D?.blend ?? BLEND[this.state], dt); this.fresh = false; }
    this.blend.apply(p, dt);
    const sq = clamp(this.squash.step(0, dt), -.22, .2); p.sy *= 1 + sq; p.sx *= 1 - sq * .62;

    this.orient(p, dt);
    r.solve(p, dt);
    this.stepOff = this.stepOff * Math.exp(-14 * dt); const x = lerp(this.px, this.x, alpha), y = lerp(this.py, this.y, alpha) - 0;
    this.view.position.set(x, y); this.body.scale.set(k * r.facing, k); this.body.position.y = this.stepOff;
    const h = clamp((this.groundY - y) / 420), sh = this.shadow; sh.visible = isFinite(this.groundY); if (sh.visible) { sh.position.y = this.groundY - y + 2; sh.scale.set(lerp(2.1, 1.1, h) * k, lerp(.26, .14, h) * k); sh.alpha = lerp(.8, .22, h); }

    if (this.state === 'dash' && this.fx) { this.ghostT -= dt; if (this.ghostT <= 0) { this.ghostT = .034; this.fx.ghost(this, this.prop?.trail ?? 0xdfd2c7, .42, .24); } }
    this.prop?.update(dt);
  }
  /** cambio di direzione: il corpo ruota passando di fronte, mai di taglio */
  private advanceTurn(dt: number) {
    const open = this.state === 'skid' ? 9 * smooth(this.ctx.t / .1) : 0, was = Math.sign(this.phi);   // frenando si apre già verso chi guarda
    if (this.turnQ < 1) this.turnQ = Math.min(1, this.turnQ + dt / this.turnT);
    this.phi = lerp(this.turnFrom, REST * this.facing, smooth(this.turnQ)); if (this.turnQ === 1) this.phi -= open * this.facing;
    if (Math.sign(this.phi) !== was && this.state === 'run') { this.ctx.ph = (this.ctx.ph + .5) % 1; this.lastPh = (this.lastPh + .5) % 1; this.blend.swapLegs(); }  // lo stesso piede resta a terra
  }
  /** angolo finale del corpo e della testa: giro + piroetta */
  private orient(p: Pose, dt: number) {
    const r = this.rig, yaw = wrap(p.yaw), rot = wrap(p.rot), c = this.ctx;
    // una piroetta iniziata continua nel suo verso; se parte mentre ci si gira, prosegue il giro invece di tornare indietro
    if (Math.abs(yaw) < 1) { this.spinning = false; this.spinDir = this.facing; } else if (!this.spinning) { this.spinning = true; this.spinDir = this.turnQ < 1 ? this.facing * Math.sign(yaw) : this.facing; }
    if (Math.abs(rot) < 1) this.rotDir = this.facing;
    const psi = this.phi + this.spinDir * p.yaw, was = r.facing;
    if (dt > 0) { this.spinV = damp(this.spinV, clamp(wrap(psi - this.psi) / dt, -1400, 1400), 45, dt); } this.psi = psi;
    const lead = wrap(psi) + clamp(this.spinV * .03, -24, 24), m = r.turn(psi, lerp(clamp(lead, -REST, REST), lead, clamp(Math.abs(yaw) / 25)));   // la testa arriva prima
    // chi cambia verso scambia le braccia: succede di fronte o di spalle, dove per un attimo la posa è simmetrica
    if (m !== was) { if (this.armSide !== this.facing) { this.armSide = this.facing; this.settling = true; } this.lean.x *= -1; this.lean.v *= -1; if (dt > 0) r.shake(this.grounded ? 2.4 : 1.8); }
    else if (this.armSide !== this.facing && this.turnQ === 1 && Math.abs(yaw) < 2) this.armSide = this.facing;
    r.lat = this.armSide * m; r.rotK = this.rotDir * m; if (Math.abs(r.side) === 1) this.settling = false;
    r.sym = this.sym = this.settling || this.armSide !== this.facing ? (dt > 0 ? damp(this.sym, 1, 45, dt) : 1) : 1 - clamp(Math.abs(yaw) / 25); r.symFeet = this.state === 'run' ? 0 : r.sym;
    p.y += this.turnQ < 1 && this.grounded ? 5 * Math.sin(this.turnQ * Math.PI) : 0;
    r.vx = this.vx * m / this.k; r.vy = this.vy / this.k; r.wind = noise1(c.T * .35, 4) * 26;
  }
  /** punta del piede davanti, qualunque sia il disegno delle gambe in uso */
  toe() { const q = this.pose.legs === 'run' ? this.rig.point('OF', [28, -4], true) : this.rig.point('oF', RIGS[this.id].legF[3]); return { x: q[0] * this.body.scale.x, y: q[1] * this.k + this.body.position.y }; }
  /** punto dello scheletro in coordinate "view" (px schermo rispetto ai piedi) */
  at(bone: Parameters<Rig['point']>[0], v: [number, number]) { const q = this.rig.point(bone, v); return { x: q[0] * this.body.scale.x, y: q[1] * this.k + this.body.position.y }; }
}
