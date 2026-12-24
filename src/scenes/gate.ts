import { Container, Sprite, Texture } from 'pixi.js';
import { game } from '../engine/app';
import { Spring, clamp, damp, noise1 } from '../engine/math';
import { halo } from '../fx/ambient';
import { Diorama, floorY } from '../fx/diorama';
import type { Fx } from '../fx/fx';

/**
 * CANCELLO: una veneziana fra due montanti. Quando comincia una stanza piomba giù e sopra si accende OCCUPATO; quando la
 * stanza è vuota si riavvolge e si accende LIBERO. Il montante di dietro, la tapparella e quello davanti stanno su tre fogli
 * diversi, quindi ci si passa in mezzo davvero.
 */
const TOP = 560, LEN = 548, OPEN = .07;
export class Gate {
  /** 0 = arrotolata, 1 = a terra */ q = 0; shut = false; private v = 0; private blind: Sprite; private foot: Sprite; private lamp: Sprite; private glow: Sprite; private lit = 0; private lamps: Texture[]; private push = new Spring(0, 170, 7); private t = Math.random() * 9; private c = new Container(); private zipT = 0; private k: number;
  constructor(private d: Diorama, readonly x: number, private G: number, private fx: Fx) {
    const P = d.props, pb = .93, pf = 1.06; d.put([{ n: 'gateBack', x, p: pb }, { n: 'gateFront', x, p: pf }]); this.blind = P.sprite('blind', 0, 0); this.foot = P.sprite('blindFoot', 0, 0); this.k = this.blind.scale.y; this.c.position.set(x, G - TOP); this.c.addChild(this.blind, this.foot); d.plane(1.005, 1).addChild(this.c); d.watch(this.c as unknown as Sprite, x, 1, 300);
    this.lamps = [0, 1, 2].map(i => P.tex('gateLamp' + i)); const y = floorY(pb) - 684 * pb; this.lamp = P.sprite('gateLamp0', x * pb, y, pb); this.glow = halo(x * pb, y, 170, 0xff7a5c, 0, .8); const pl = d.plane(pb); pl.addChild(this.lamp, this.glow); d.watch(this.lamp, x, pb, 120); d.watch(this.glow, x, pb, 190); this.place();
  }
  /** 0 spenta, 1 OCCUPATO, 2 LIBERO */
  sign(n: 0 | 1 | 2) { this.lamp.texture = this.lamps[n]; this.glow.tint = n === 1 ? 0xff7a5c : 0x7fe0a0; this.lit = n ? .5 : 0; this.blink = n ? .5 : 0; } private blink = 0;
  close() { if (this.shut) return; this.shut = true; this.v = .4; this.sign(1); this.sfx('gate', .8); }
  open() { if (!this.shut) return; this.shut = false; this.v = 0; this.sign(2); this.sfx('zip', .7, .7); }
  private sfx(n: 'gate' | 'zip' | 'clink' | 'thud', v: number, p = 1) { const x = (this.d.screenX(this.x) / game.W - .5) * 2; game.audio.play(n, v, clamp(x, -1, 1), p); }
  /** chi ci va a sbattere la fa ondeggiare */
  bump(v: number) { this.push.kick(clamp(v / 9000, -.12, .12)); this.sfx('clink', .25, .7); }
  update(dt: number) {
    this.t += dt; if (this.shut && this.q < 1 || this.v < 0) { this.v += 15 * dt; this.q += this.v * dt; if (this.q >= 1) { this.q = 1; const hard = this.v > 1; this.v = this.v > .7 ? -this.v * .26 : 0; if (hard) { this.sfx('thud', .8, .8); game.shake(.26); this.fx.dust(this.x - 16, this.G, -1, 5, 1.1); this.fx.dust(this.x + 16, this.G, 1, 5, 1.1); this.push.kick(.5); this.d.gust(this.x, 30); } } }
    else if (!this.shut && this.q > 0) { this.zipT -= dt; this.v = 0; this.q = Math.max(0, this.q - dt * (1.5 + .7 * noise1(this.t * 9, 4))); if (this.zipT < 0) { this.zipT = .13; this.sfx('clink', .16, 1.5); } }
    this.push.step(0, dt); this.blink = Math.max(0, this.blink - dt); const on = this.lit * (this.blink > 0 && Math.sin(this.t * 46) < 0 ? .15 : 1); this.glow.alpha = damp(this.glow.alpha, on * (.94 + .06 * noise1(this.t * 5, 2)), 26, dt); this.place();
  }
  private place() { const s = OPEN + (1 - OPEN) * this.q; this.blind.scale.y = this.k * s; this.foot.y = LEN * s; const a = this.push.x * this.q; this.c.skew.x = a; }
}
