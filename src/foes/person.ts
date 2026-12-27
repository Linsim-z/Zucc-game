import type { Arena } from '../combat/arena';
import { foes } from './art';
import { Beast, clamp, lerp, noise1, smooth } from './beast';
import { Folk, FolkPose, Look, Mood, REST } from './folk';
import type { P } from './parts';

/**
 * PERSONA: una creatura con il corpo di un collega (folk.ts). Chi la estende scrive `act`: riceve la posa in piedi e la
 * cambia, e dice che faccia fare e quanto in fretta. Camminare, prendere colpi, dormire, penzolare e andare a casa sono qui.
 */
export abstract class Person extends Beast {
  protected override K = .305; protected readonly f: Folk; protected ph = Math.random(); /** com'è il passo: ampiezza, quanto alza i piedi, quanto li trascina, quanto muove le braccia */ protected gait = { amp: 50, lift: 20, drag: .3, arms: 1 };
  /** i piedi li mette la posa, non il passo (un affondo, una spaccata) */ protected plant = false; private faces = new Map<Mood, Mood>();
  constructor(A: Arena, home: number, hp: number, readonly look: Look, o: { w?: number; h?: number; dir?: number; mass?: number; alfa?: boolean } = {}) {
    super(A, home, hp, { person: true, w: 42, h: 190, ...o }); this.turn = 36; this.pivot = 92; this.outV = 150; this.f = new Folk(look, 1); this.f.yaw = this.yaw; this.c.addChild(this.f.c);
  }
  /** l'espressione, o quella di tutti i giorni se non ce l'ha */
  protected face_(m: Mood): Mood { let r = this.faces.get(m); if (!r) this.faces.set(m, r = this.look.blank || foes().has(`${this.look.id}-h2-${m}`) ? m : this.look.face ?? 'numb'); return r; }
  /** un punto del disegno (avanti, in alto = negativo) nel mondo */ protected spot(x: number, y: number): P { return this.world(x * this.f.way, y); }
  /** scrive la posa di quando è padrona di sé */ protected abstract act(p: FolkPose, dt: number): [Mood, number];
  /** quello che ha in più addosso, dopo che il corpo è a posto */ protected wear(_dt: number): void {}
  /** da dove parte la posa quando non è padrona di sé (chi striscia resta accucciato) */ protected stance(_p: FolkPose) {}
  /** come se ne va: si raddrizza, saluta, cammina */
  protected exit(p: FolkPose, q: number) { const e = smooth((q - .75) * 3); p.lean = q < .75 ? -8 : lerp(-6, 4, e); p.curl = q < .75 ? 24 : 2; p.head = q < .75 ? 14 : lerp(-12, 0, smooth((q - .9) * 2)); p.nx = -84; p.ny = 212; p.fx = 88; p.fy = 210; if (q > .75 && q < 1.5) { p.fx = 50 + 8 * Math.sin(q * 26); p.fy = 20; p.fr = -30; } }

  protected pose(dt: number) {
    const f = this.f, t = this.t, F = this.feel, p: FolkPose = { ...REST }, out = this.mode === 'out', hang = this.has('hang'), G = this.gait, br = Math.sin(t * 1.6 + this.n), loc = clamp(this.tilt.x, -60, 60) * f.way, v = out ? (this.depth ? this.outV : 0) : Math.abs(this.vx), mv = clamp(v / 80);
    p.head += br * 1.6 + noise1(t * .5, this.n) * 4; p.hx = noise1(t * .6, this.n + 4) * 4; p.curl += br * 1.2; this.plant = false; const sw = Math.sin(this.ph * 6.283) * mv * G.arms; p.nx += 46 * sw; p.fx -= 46 * sw; p.ny -= 10 * Math.abs(sw); p.fy -= 10 * Math.abs(sw);
    let mood: Mood = this.look.face ?? 'numb', rate = 14; if (!hang && !out && F !== 'dance') this.stance(p);
    if (hang) { mood = 'ouch'; p.nx = -60; p.fx = 60; p.ny = p.fy = 206; p.ay = -10 + br * 6; p.by = -18 - br * 6; p.ar = p.br = 40; this.plant = true; }
    else if (F === 'ouch' && !out) { mood = 'ouch'; rate = 24; p.lean -= 15; p.head -= 14; p.nx = -138; p.ny = 96; p.fx = 132; p.fy = 84; }
    else if (F === 'dizzy') { mood = 'ouch'; p.head = Math.sin(t * 7) * 16; p.lean = 5 * Math.sin(t * 3.4); p.curl = 14; p.nx = -100 + 14 * Math.sin(t * 5); p.fx = 104 + 14 * Math.sin(t * 5 + 1); p.ny = 180; p.fy = 172; }
    else if (F === 'sleep') { mood = 'doze'; p.head = 30 + br * 2; p.curl = 42; p.lean = 6; }
    else if (F === 'mute') { mood = 'flat'; p.fx = 40; p.fy = -30; p.fr = -40; }
    else if (F === 'dance') { const b = Math.sin(this.A.beatT * Math.PI); mood = 'awake'; p.hy = Math.abs(b) * 18; p.head = -10 * b; p.lean = 8 * b; p.nx = -120; p.ny = 40 - 90 * b; p.fx = 120; p.fy = 40 + 90 * b; p.ax = -10 * b; p.bx = 14 * b; }
    else if (out) { mood = this.mt < .75 ? 'ouch' : 'awake'; this.exit(p, this.mt); if (this.depth) { p.nx = -78 + 44 * sw; p.fx = 86 - 44 * sw; p.fy = 200; } }
    else [mood, rate] = this.act(p, dt);
    p.lean += loc * .5; p.head += clamp(this.neck.step(0, dt), -40, 40) * f.way * .5 - loc * .2;
    if (!this.grounded && this.air === null && !hang && !this.plant) { p.ax = -26; p.ay = -14; p.bx = 30; p.by = -40; p.ar = 24; p.br = 34; }
    f.mood = this.face_(mood); f.yaw = this.yaw; f.set(p); if (v > 8 && this.grounded && (out || !this.busy) && !this.plant) { const amp = G.amp * (.5 + .5 * mv); this.ph += v * (out || Math.sign(this.vx || this.dir) === this.dir ? 1 : -1) * dt / (Math.max(24, f.stride(amp)) * this.K * this.scale); f.walk(this.ph, amp, G.lift, G.drag); f.pose.hy += 6 * Math.abs(Math.sin(this.ph * 6.283)) * mv; f.pose.lean += 2 * Math.sin(this.ph * 6.283) * mv; }
    f.cut += ((this.has('split') ? 1 : 0) - f.cut) * (1 - Math.exp(-12 * dt)); f.update(dt, rate); this.wear(dt);
  }
}
export { REST }; export type { FolkPose, Look, Mood };
