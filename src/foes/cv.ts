import { Container } from 'pixi.js';
import type { Arena, Blow } from '../combat/arena';
import { Strip, part } from './art';
import { clamp, ease, lerp, smooth } from './beast';
import { FolkPose, Mood, Person } from './person';

/**
 * IL CURRICULUM: ogni volta che si vanta gli cresce il naso, e con il naso tira di scherma. Più è lungo e più arriva lontano,
 * ma dopo l'affondo gli resta piantato davanti: un colpo lì e si spezza, e si torna tutti al livello base.
 */
const BOAST = ['Leader nato.', 'Inglese: madrelingua.', 'Dieci anni di Excel.', 'Problem solving.', 'Lavoro bene sotto pressione.', 'Patente B. E anche C.', 'Pacchetto Office: tutto.', 'Il mio difetto? Il perfezionismo.'], STEP = 82, SHORT = 34;
export class Cv extends Person {
  private nose = new Strip('cv-nose', 14); private twig = part('cv-twig'); private leaf = this.twig.scale.y; private long = 0; private nv = 0; private nl = SHORT; private strain = 0; private hitMe = false; private shot = 0; private said = 0; private sag = 0;
  constructor(A: Arena, home: number) {
    super(A, home, 64, { id: 'cv', face: 'awake' }); this.byes = ['Le faremo sapere.', 'Disponibile da subito.', 'Referenze su richiesta.']; this.said = this.n * 3; this.f.headC.addChild(this.twig, this.nose.mesh);
    this.moves = {
      vanto: { far: 900, wind: .85, T: .45, rest: .15, after: .35, odds: 1.6, can: () => this.long < 5, on: () => { this.say(BOAST[this.said++ % BOAST.length], 1.7); A.sfx('blip', .4, .9, this.x); }, go: () => { this.long++; this.nv = 1500; A.sfx('spring', .6, 1.3 - this.long * .1, this.x); A.sfx('creak', .5, 1.2, this.x); this.hitMe = false; }, run: () => { if (!this.hitMe && this.sting(5, 180)) this.hitMe = true; } },
      stoccata: { far: 420, can: (_, a) => a < 170 + this.reach && this.long > 0, wind: .6, T: .36, rest: 1.15, after: .7, odds: 2, on: () => { this.hitMe = false; A.sfx('inhale', .4, 1.2, this.x); }, go: () => { this.vx = this.dir * 760; A.sfx('whoosh', .8, 1.2, this.x); this.say('Touché.', .7); }, run: (dt, q) => { this.vx *= Math.exp(-5 * dt); if (!this.hitMe && q > .1 && this.sting(7 + this.long * 1.7, 320)) this.hitMe = true; }, end: () => { this.vx *= .2; if (!this.hitMe && this.long > 2) { A.sfx('stick', .6, 1.1, this.x); this.sag = 1; } } },
      fogli: { near: 230, far: 950, wind: .5, T: .62, rest: .35, after: 1.1, on: () => A.sfx('flip', .5, 1, this.x), go: () => { this.shot = 0; }, run: (_, q) => { if (this.shot < 3 && q > .06 + this.shot * .3) this.sheet(this.shot++); } },
    };
  }
  /** quanto sporge il naso, in unità di gioco */ private get reach() { return this.nl * this.K; }
  private sting(dmg: number, kx: number) { const d = this.dir, [, y] = this.spot(this.f.neck.x, this.f.neck.y - 88); return this.A.bite(this.x + d * 10, this.x + d * (this.f.neck.x * this.K + 16 + this.reach), y - 24, y + 24, dmg, this.x, { kx, ky: 120 }); }
  private sheet(i: number) { const A = this.A, d = this.dir, c = new Container(); c.addChild(part('cv-sheet' + i % 2, 0, 0, .4)); A.sfx('flip', .6, 1.1 + i * .1, this.x); A.shoot({ x: this.x + d * 46, y: this.y - 150, vx: d * (560 + i * 90), vy: -250 + i * 130, g: 520, r: 17, dmg: 6, life: 2, c, spin: 9 * d, from: this, blow: { kind: 'paper', kx: 160 } }); }
  override frail(b: Blow) { return super.frail(b) * (this.mode === 'rotto' ? 1.6 : 1); }
  override struck(n: number, dir: number, b: Blow) { const out = this.atk === 'stoccata' && (this.mode === 'rest' || this.mode === 'strike'); super.struck(n, dir, b); if (this.ko > 0 || this.long < 2) return; this.strain += n; if (this.strain > 26 || out && n > 3) this.crack(dir); }
  /** CRAC: il naso cade per terra e lui ci resta male */
  private crack(dir: number) {
    const A = this.A, [x, y] = this.spot(this.f.neck.x + 40, this.f.neck.y - 88), c = new Container(), s = part('cv-nose', 0, 0, this.K); s.scale.x *= this.nl / 440; c.addChild(s); let vx = dir * 160, vy = -420, X = x, Y = y, r = this.dir > 0 ? 0 : Math.PI; const vr = -dir * 7; this.strain = 0; this.long = 0; this.nl = 16; this.nv = 0; A.sfx('snap', 1, .7, x); A.sfx('key', .6, .6, x); A.word('CRAC', x, y - 60, { size: 54, color: 0xf0c469, ui: true, T: .7 }); this.burst(x, y, 9, null, [0xc9925a, 0xffe2b0, 0x7a4a2a], 1, .7);
    A.add(c, 'front', (dt, t) => { vy += 1700 * dt; X += vx * dt; Y += vy * dt; if (Y > A.G - 6 && vy > 0) { Y = A.G - 6; if (vy > 120) A.sfx('tock', .5, .8, X); vy *= -.3; vx *= .5; } r += vr * dt * (Math.abs(vy) > 60 ? 1 : 0); c.position.set(X, Y); c.rotation = r; c.alpha = clamp((2.4 - t) / .4); return t < 2.4; });
    this.go('rotto'); this.vx = dir * 120; A.later(.35, () => { if (this.mode === 'rotto') this.say(['Ehm. Livello base.', 'Livello scolastico, diciamo.', 'Excel… lo apro.'][this.n % 3], 1.9); });
  }
  protected override extra(dt: number) { if (this.mode !== 'rotto') return false; this.walk(0, dt); if (this.mt > 2.4) { this.go('idle'); this.wait = .3; } return true; }
  protected roam(dt: number, d: number) { this.stalk(dt, d, 118, 120 + this.reach, 90 + this.reach * .5); }

  protected act(p: FolkPose): [Mood, number] {
    const m = this.mode, q = this.wq, a = this.atk, t = this.t;
    if (m === 'rotto') { const w = Math.sin(t * 9) * 5; p.lean = 4; p.curl = 24; p.head = 10 + w; p.fx = 66; p.fy = -58 + w; p.nx = 26; p.ny = -40 - w; p.fr = -50; p.nr = -70; return ['ouch', 13]; }
    if (a === 'vanto' && (m === 'wind' || m === 'strike')) { const e = ease.outBack(clamp(q * 1.6 + (m === 'strike' ? 1 : 0))); p.fx = 24; p.fy = 74; p.nx = -158; p.ny = lerp(190, -30, e); p.nr = -30; p.lean = -7 * e; p.curl = -6; p.head = -12 * e; return ['yell', 15]; }
    if (a === 'stoccata' && m !== 'idle') {
      this.plant = true; if (m === 'wind') { const e = smooth(q * 1.8); p.ax = -78 * e; p.bx = 46 * e; p.hx = -34 * e; p.hy = 26 * e; p.lean = -12 * e; p.head = -3; p.nx = lerp(-92, -132, e); p.ny = lerp(210, -96, e); p.nr = -40; p.fx = 74; p.fy = 190; return ['yell', 18]; }
      const back = m === 'rest' ? smooth((this.mt - .75) / .4) : 0, k = 1 - back; p.ax = -168 * k; p.ar = 26 * k; p.bx = 150 * k; p.hx = 52 * k; p.hy = 78 * k; p.lean = 26 * k; p.curl = 4; p.head = 5 + 14 * this.sag * k; p.nx = -200 * k - 92 * back; p.ny = lerp(210, 70, k); p.fx = 60; p.fy = 180; return [m === 'rest' ? 'ouch' : 'yell', m === 'strike' ? 44 : 14];
    }
    if (a === 'fogli' && (m === 'wind' || m === 'strike')) { const f = m === 'strike' ? (this.sq * 3.2) % 1 : 0; p.fx = m === 'wind' ? lerp(96, 6, q) : lerp(186, 30, f); p.fy = m === 'wind' ? lerp(206, 80, q) : lerp(-10, 80, f); p.fr = -20; p.lean = m === 'wind' ? -6 : 8 - 6 * f; p.nx = -110; p.ny = 180; return ['yell', 26]; }
    p.head -= 6; p.curl = 0; p.lean = 1; p.nx = -112; p.ny = 186; p.nr = 50; const g = .5 + .5 * Math.sin(t * 1.9 + this.n); p.fx = lerp(96, 118, g); p.fy = lerp(150, 84, g); p.fr = -30 * g; return ['awake', 12];
  }
  protected override wear(dt: number) {
    const y = Math.abs(this.yaw), to = SHORT + this.long * STEP, st = Math.max(0, dt); this.nv += (-(this.nl - to) * 420 - this.nv * 13) * Math.min(st, .02); this.nl = clamp(this.nl + this.nv * Math.min(st, .02), 12, 470); if (this.mode !== 'rest') this.sag *= Math.exp(-6 * dt);
    const L = this.nl * lerp(.1, 1, smooth(y * 1.15)), x0 = lerp(0, 38, y), y0 = -88, wob = clamp(this.nv / 4200, -.3, .3) + .025 * Math.sin(this.t * 3.1), dr = .1 * this.sag; let ex = 0, ey = 0, ea = 0;
    this.nose.bend((u, o) => { const q = clamp(u / 440, -.05, 1.07), b = wob * q * 1.5 + dr * q * q * 2; o.x = x0 + q * L; o.y = y0 + (wob * q * q * .75 + dr * q * q * q * .7) * L; o.a = b; if (u < 445) { ex = o.x; ey = o.y; ea = o.a; } });
    this.twig.visible = this.nl > 190 && y > .3; this.twig.position.set(ex - 26, ey + 4); this.twig.rotation = ea + .14 * Math.sin(this.t * 4); this.twig.scale.set(this.leaf * clamp((this.nl - 190) / 60)); this.f.headC.setChildIndex(this.nose.mesh, this.f.headC.children.length - 1);
  }
}
