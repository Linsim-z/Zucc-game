import 'pixi.js/unsafe-eval';
import { Application, Container, Graphics, Text } from 'pixi.js';
import { ATLAS, characterTexture } from '../engine/assets';
import { Actor, Cmd, NO_CMD, State } from '../characters/actor';
import { Fx } from '../fx/fx';
import { Rig } from '../rig/rig';
import { RIGS } from '../characters/rigs';

/**
 * Visore per ritoccare le animazioni:  npm run dev  ->  /dev/viewer.html?id=tacmar
 * Mostra le "strisce" dei fotogrammi di ogni movimento e, sotto, il personaggio dal vivo.
 */
const app = new Application();
await app.init({ width: 1800, height: 1000, background: '#5b5762', preference: 'webgl', antialias: true, preserveDrawingBuffer: true, autoStart: false });
document.body.append(app.canvas);
const ids = Object.keys(RIGS), q = new URLSearchParams(location.search);
const tex = Object.fromEntries(await Promise.all(ids.map(async i => [i, await characterTexture(i)] as const)));
const world = new Container(); app.stage.addChild(world);
const floor = { solids: [{ x0: -1e5, x1: 1e5, y0: 0, y1: 400 }], left: -1e5, right: 1e5 };

export interface Strip { id: string; cmd: (t: number, a: Actor) => Partial<Cmd>; times: number[]; k?: number; dx?: number; x?: number; y?: number; flair?: boolean; still?: boolean; warm?: number; label?: string }
function strip(o: Strip) {
  const k = o.k ?? .62, dx = o.dx ?? 150, row = new Container(); row.position.set(o.x ?? 90, o.y ?? 260); world.addChild(row);
  row.addChild(new Graphics().moveTo(-80, 0).lineTo(o.times.length * dx, 0).stroke({ color: 0xffffff, alpha: .35, width: 1 }));
  if (o.label) { const t = new Text({ text: o.label, style: { fontSize: 14, fill: 0xffffff } }); t.position.set(-80, 6); row.addChild(t); }
  const a = new Actor(o.id, tex[o.id], null, k); a.autoFlair = false; a.setPos(0, 0); a.treadmill = o.still ?? true;
  let t = 0, i = 0; const dt = 1 / 60; const log: string[] = [];
  for (let w = 0; w < (o.warm ?? 0); w += dt) { a.step(dt, { ...NO_CMD, ...o.cmd(-1, a) }, floor); a.animate(dt); }
  if (o.flair) a.playFlair();
  while (i < o.times.length) {
    if (t >= o.times[i] - 1e-6) {
      const c = new Container(); c.position.set(i * dx + (o.still === false ? 0 : 0), a.y); const m = a.rig.ghost(tex[o.id]); m.scale.copyFrom(a.body.scale); c.addChild(m); row.addChild(c); log.push(a.state); i++;
      if (a.prop) { for (const src of [a.behind, a.infront]) void src; }
    }
    const cmd = { ...NO_CMD, ...o.cmd(t, a) }; a.step(dt / 2, cmd, floor); a.step(dt / 2, { ...cmd, jumpP: false, dashP: false }, floor); a.animate(dt); t += dt;
  }
  return log;
}
const seq = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
(window as any).once = (t: number, at: number) => once(t, at);
const once = (t: number, at: number) => t >= at - 1e-6 && t < at + 1 / 60 - 1e-6;

const api = {
  ids, app, strip, seq, clear() { world.removeChildren(); }, draw() { app.render(); },
  /** una riga per personaggio, 11 fotogrammi di un ciclo di corsa */
  runs(list: string[], k = .62, n = 11) { this.clear(); list.forEach((id, i) => { const per = .5; strip({ id, cmd: () => ({ x: 1 }), times: seq(1, 1 + per, n), k, dx: 1760 / n, y: 230 * (k / .62) + i * 245 * (k / .62), label: id }); }); app.render(); },
  jumps(list: string[], k = .55, n = 12) { this.clear(); list.forEach((id, i) => strip({ id, cmd: t => ({ x: 1, jump: t < .6, jumpP: once(t, .3) }), times: seq(.28, 1.2, n), k, dx: 1760 / n, y: 330 + i * 330, label: id })); app.render(); },
  doubles(list: string[], k = .55, n = 12) { this.clear(); list.forEach((id, i) => strip({ id, cmd: t => ({ x: 0, jump: true, jumpP: once(t, .1) || once(t, .5) }), times: seq(.46, 1.0, n), k, dx: 1760 / n, y: 480 + i * 490, label: id })); app.render(); },
  dashes(list: string[], k = .6, n = 11) { this.clear(); list.forEach((id, i) => strip({ id, cmd: t => ({ x: 1, dashP: once(t, .5) }), times: seq(.48, .84, n), k, dx: 1760 / n, y: 230 + i * 245, label: id })); app.render(); },
  flairs(list: string[], k = .6, n = 11, T = 2.8) { this.clear(); list.forEach((id, i) => strip({ id, cmd: () => ({}), warm: .5, flair: true, times: seq(.05, T, n), k, dx: 1760 / n, y: 230 + i * 245, label: id })); app.render(); },
  misc(list: string[], k = .6) {   // fermo, abbassato, atterraggio, frenata
    this.clear(); list.forEach((id, i) => {
      const y = 230 + i * 245;
      strip({ id, cmd: () => ({}), times: [0, .9, 1.8], k, dx: 150, y, label: id + ' fermo' });
      strip({ id, cmd: t => ({ down: t > .2 }), times: [.26, .8], k, dx: 160, x: 560, y, label: 'giù' });
      strip({ id, cmd: t => ({ jump: true, jumpP: once(t, .05) }), times: [.93, .98, 1.06, 1.2], k, dx: 150, x: 880, y, label: 'atterra' });
      strip({ id, cmd: t => ({ x: t < .6 ? 1 : -1 }), times: [.62, .68, .74], k, dx: 160, x: 1470, y, label: 'gira' });
    }); app.render();
  },
  /** personaggi "veri" con effetti e accessori, simulati fino a t secondi */
  group(list: string[], o: { t: number; cmd?: (t: number) => Partial<Cmd>; k?: number; cols?: number; dx?: number; dy?: number; flair?: number }) {
    this.clear(); const k = o.k ?? 1, cols = o.cols ?? 5, dx = o.dx ?? 355, dy = o.dy ?? 480, fx = new Fx(); world.addChild(fx.back);
    const acts = list.map((id, i) => { const y = 440 + Math.floor(i / cols) * dy, x = 170 + (i % cols) * dx, a = new Actor(id, tex[id], fx, k); a.autoFlair = false; a.treadmill = true; a.setPos(x, y); world.addChild(a.view); return { a, lvl: { solids: [{ x0: -1e5, x1: 1e5, y0: y, y1: y + 400 }], left: -1e5, right: 1e5 } }; });
    world.addChild(fx.front); let done = false;
    for (let t = 0; t < o.t; t += 1 / 60) { if (o.flair !== undefined && t >= o.flair && !done) { done = true; acts.forEach(v => v.a.playFlair()); } for (const { a, lvl } of acts) { const c = { ...NO_CMD, ...(o.cmd?.(t) ?? {}) }; a.step(1 / 120, c, lvl); a.step(1 / 120, { ...c, jumpP: false, dashP: false }, lvl); a.animate(1 / 60); } fx.update(1 / 60); }
    app.render(); return acts.map(v => v.a.state).join();
  },
  rest(k = 1, only?: string[]) {
    this.clear();
    (only ?? ids).forEach((id, i) => {
      const c = new Container(), r = new Rig(tex[id], ATLAS[id], RIGS[id]); r.boil = 0; r.solve(r.rest, 0);
      c.position.set(180 + (i % 5) * 355, 440 + Math.floor(i / 5) * 480); c.scale.set(k); c.addChild(r.mesh); world.addChild(c);
    });
    app.render();
  },
};
(window as any).viewer = api; void Fx; void ({} as State);
api.rest(1.1);
(window as any).ready = true;
