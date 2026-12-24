import { Container, Mesh } from 'pixi.js';
import type { Ctx } from '../clips';
import { Actor, Cmd, Doing, Level, NO_CMD } from '../actor';
import type { Pose } from '../../rig/pose';
import type { BoneName, V2 } from '../../rig/rig';
import { characterTextureNow } from '../../engine/assets';

/** tinge un personaggio (o una sua istantanea) con un colore pieno: a = quanto */
export function wash(m: { uFlash: Float32Array }, c: number, a: number) { const u = m.uFlash; u[0] = (c >> 16 & 255) / 255; u[1] = (c >> 8 & 255) / 255; u[2] = (c & 255) / 255; u[3] = a; }

/** ISTANTANEA: la sagoma di chi si comanda ferma nella posa di adesso */
export function snap(a: Actor, tint: number, amount = .55): Container {
  const c = new Container(), m = a.rig.ghost(a.texture) as Mesh, u = (m.shader as any).resources.rig.uniforms; wash(u, tint, amount); m.scale.set(a.body.scale.x, a.k); m.position.y = a.body.position.y; c.addChild(m); c.position.set(a.view.x, a.view.y); return c;
}

/** DOPPIO: un personaggio vivo in più, con il suo scheletro, i suoi capelli e i suoi oggetti, che recita un gesto o si muove da solo */
export class Double {
  readonly a: Actor; private d: Doing | null = null;
  constructor(id: string, x: number, y: number, dir: number, readonly tint: number, readonly amount: number, k = .68) {
    this.a = new Actor(id, characterTextureNow(id), null, k); this.a.autoFlair = false; this.a.setPos(x, y); this.a.face(dir); wash(this.a.rig.uniforms, tint, amount);
  }
  get view() { return this.a.view; }
  /** comincia un gesto: clip riceve la posa e il contesto, con c.t in secondi */
  play(clip: (p: Pose, c: Ctx) => void, T: number, blend = .06) { this.d = { clip, t: 0, T, move: 0, grav: 0, vx: 0, vy: 0, blend }; this.a.begin(this.d); }
  get playing() { return !!this.d; }
  /** un fotogramma: si muove davvero (corsa, salto) se riceve comandi e un livello, altrimenti resta dov'è messo */
  step(dt: number, cmd: Cmd = NO_CMD, lvl?: Level) {
    if (this.d) { this.d.t += dt; if (this.d.t >= this.d.T) { this.d = this.a.doing = null; } } if (lvl) { const n = Math.max(1, Math.round(dt * 120)); for (let i = 0; i < n; i++) this.a.step(dt / n, i ? { ...cmd, jumpP: false, dashP: false } : cmd, lvl); } if (dt > 0) this.a.animate(dt, 1);
  }
  at(x: number, y: number) { this.a.x = x; this.a.y = y; }
}

/** tiene un pezzo in mano o in testa: p = dove si appoggia, v = verso dove punta (coordinate della tavola). up = il pezzo sta "in piedi" lungo quel verso */
export function stick(a: Actor, s: Container, bone: BoneName, p: V2, v: V2, k = 1, up = false, turn = 0) {
  const o = a.at(bone, p), q = a.at(bone, v), d = a.facing, r = Math.atan2(q.y - o.y, q.x - o.x); s.position.set(a.view.x + o.x, a.view.y + o.y); s.rotation = r + (up ? Math.PI / 2 : 0) + turn * d; s.scale.set(up ? k * d : k, up ? k : k * d);
}
