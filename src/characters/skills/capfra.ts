import { Container, Graphics } from 'pixi.js';
import type { Cast, Kit, KitDef } from '../../combat/kit';
import type { Foe } from '../../combat/foe';
import { VH, game } from '../../engine/app';
import { clamp, ease, lerp, smooth } from '../../engine/math';
import { shapes } from '../../fx/fx';
import { band } from '../../fx/strokes';
import { copyPose, zeroPose } from '../../rig/pose';
import { UI, txt } from '../../ui/ui';
import { NO_CMD } from '../actor';
import { MOVES } from '../moves';
import { RIGS } from '../rigs';
import { ROSTER, hero } from '../roster';
import { bit, echo, fling } from './basic';
import { BACK, OUT, SNAP, anim, ready } from './anim';
import { piece } from './art';
import { Double, wash } from './doubles';
import { CREAM, DIM, F, L, star } from './icons';

/**
 * CAPFRA, avatar e delega. Verbo: DELEGA. In campo ci sono fino a due colleghi in versione ologramma: corrono, scattano
 * e colpiscono con le LORO mosse, perché sono i personaggi veri, con il loro scheletro. CAPFRA dirige: un dito, un
 * ticket, uno schiocco. Le braccia fanno da bacchetta d'orchestra, il cappotto arriva sempre dopo.
 */
const TEAL = 0x7fc9c8, PALE = 0xd8f4f2, GOLD = 0xffc46b, PALM: [number, number] = [1455, 300], SIZE = .68, MATES = ROSTER.map(h => h.id).filter(i => i !== 'capfra');

const crea = anim([
  [.13, { x: -10, y: 11, tor: 12, hip: 7, head: 9, yaw: -22, aF0: -34, aF1: 14, aF2: 40, aN0: -34, aN1: 40, sy: .96, sx: 1.03, fFx: 30, fNx: -36 }, OUT],
  [.2, { x: 14, y: -5, tor: -7, hip: -2, head: -12, yaw: 8, aF0: 96, aF1: 132, aF2: 148, aN0: -52, aN1: -20, aN2: 0, sy: 1.06, sx: .96, fFx: 46, fNx: -40, fNr: 24 }, SNAP],
  [.42, { aF0: 90, aF1: 122, aF2: 132, tor: -5 }],
  [.62, { x: null, y: null, tor: null, hip: null, head: null, yaw: null, aN0: null, aN1: null, aN2: null, aF0: null, aF1: null, aF2: null, sx: 1, sy: 1, fFx: null, fNx: null, fNr: null }],
]);
const delega = anim([
  [.1, { x: -9, tor: -5, hip: -3, head: 5, yaw: -30, aF0: 34, aF1: 168, aF2: 214, aN0: -26, aN1: 60, fFx: 28, fNx: -36 }, OUT],
  [.15, { x: 13, tor: 13, hip: 6, head: 3, yaw: 10, aF0: 82, aF1: 90, aF2: 78, aN0: -54, aN1: -30, aN2: -10, fFx: 54, fNx: -40, fNr: 26 }, SNAP],
  [.32, { aF0: 88, aF1: 96, aF2: 104 }],
  [.5, { x: null, tor: null, hip: null, head: null, yaw: null, aN0: null, aN1: null, aN2: null, aF0: null, aF1: null, aF2: null, fFx: null, fNx: null, fNr: null }],
]);
const promuovi = anim([
  [.17, { y: 8, tor: 6, head: 6, yaw: -20, aF0: 40, aF1: 90, aF2: 120, sy: .97 }, OUT],
  [.27, { y: -14, tor: -12, hip: -4, head: -20, yaw: -4, aF0: 108, aF1: 146, aF2: 160, aN0: -40, aN1: 30, sy: 1.08, sx: .95, fNr: 26, fFr: 14, fNx: -18, fFx: 16 }, BACK],
  [.38, { aF0: 112, aF1: 152, aF2: 172 }],
  [.44, { y: 13, x: 9, tor: 19, hip: 9, head: 15, yaw: 6, aF0: 52, aF1: 62, aF2: 58, aN0: -66, aN1: -40, aN2: -20, sy: .93, sx: 1.06, fNr: 0, fFr: 0, fNx: -40, fFx: 48 }, SNAP],
  [.58, { y: 9, tor: 15 }],
  [.8, { x: null, y: null, tor: null, hip: null, head: null, yaw: null, aN0: null, aN1: null, aN2: null, aF0: null, aF1: null, aF2: null, sx: 1, sy: 1, fNx: null, fFx: null }],
]);
const BEAT = .235, T0 = 1.22, END = T0 + 9 * BEAT + .28;
const apri = anim([
  [.22, { y: 10, tor: 10, head: 12, yaw: -30, aF0: 10, aF1: 60, aF2: 80, aN0: -10, aN1: 60, aN2: 80, sy: .96 }, OUT],
  [.34, { y: -10, tor: -11, head: -16, yaw: -36, aF0: 118, aF1: 146, aF2: 158, aN0: -118, aN1: -146, aN2: -158, sy: 1.06, sx: .97, fNx: -40, fFx: 40, fNr: 14, fFr: 8 }, SNAP],
  [.95, { y: -4, tor: -7, head: -13, aF0: 126, aF1: 152, aF2: 170, aN0: -126, aN1: -152, aN2: -170 }],
  [T0 - .07, { y: 6, tor: 6, head: 2, yaw: -10, aF0: 104, aF1: 150, aF2: 190, aN0: -40, aN1: 10, aN2: 30 }, OUT],
]);
/** direttore d'orchestra: le braccia si danno il cambio, il busto risponde */
const ODD = { yaw: -2, x: 14, y: 6, tor: 13, head: 6, aF0: 88, aF1: 104, aF2: 92, aN0: -76, aN1: -118, aN2: -138 }, EVEN = { yaw: 20, x: -6, y: -4, tor: -4, head: -5, aF0: 138, aF1: 162, aF2: 184, aN0: 84, aN1: 100, aN2: 96 };
const chiudi = anim([
  [0, { yaw: 6, x: 0, y: -12, tor: -15, hip: -5, head: -18, aF0: 160, aF1: 184, aF2: 200, aN0: -60, aN1: -30, sy: 1.09, sx: .95, fNr: 26, fFr: 12, fNx: -26, fFx: 26 }, BACK],
  [.12, { aF0: 162 }], [.18, { x: 18, y: 18, tor: 29, hip: 12, head: 20, yaw: 8, aF0: 44, aF1: 40, aF2: 30, aN0: -96, aN1: -70, sy: .91, sx: 1.08, fNr: 0, fFr: 0, fNx: -52, fFx: 60 }, SNAP],
  [.5, { y: 14, tor: 24 }],
  [.68, { x: 0, y: 0, tor: -4, head: -20, yaw: -14, aF0: 60, aF1: 120, sy: 1.02, sx: 1, fFx: 30, fNx: -30 }, OUT],
  [.95, { x: null, y: null, tor: null, hip: null, head: null, yaw: null, aN0: null, aN1: null, aN2: null, aF0: null, aF1: null, aF2: null, sx: 1, sy: 1, fNx: null, fFx: null }],
]);

// ================================================================== avatar
interface Av { id: string; D: Double; c: Container; up: Graphics; mask: Graphics; tag: Container; lab: any; t: number; life: number; born: number; senior: boolean; wait: number; slot: number; hit: Set<Foe>; strike: { f: Foe; in: number; dmg: number } | null; dmg: number; away: boolean; out: number; big: number; far: number }
/** gli scheletri si tengono da parte: crearli costa, riusarli no */
function mate(k: Kit, id: string) { const P: Map<string, Double> = k.m.pool; let D = P.get(id); if (!D || D.view.destroyed) { D = new Double(id, 0, 0, 1, TEAL, .5, SIZE); P.set(id, D); } return D; }
const team = (k: Kit) => k.m.av as Av[];
const pixels = (k: Kit, x: number, y: number, n: number, tint = PALE, h = 200) => { for (let i = 0; i < n; i++) k.A.fx.emit({ tex: shapes().square, x: x + k.A.rnd(-46, 46), y: y - k.A.rnd(0, h), vx: k.A.rnd(-30, 30), vy: k.A.rnd(-190, -40), life: k.A.rnd(.3, .7), s0: k.A.rnd(.2, .55), s1: 0, tint, hold: .4 }); };

function hire(k: Kit, x: number, dir: number, life: number, senior: boolean, id?: string) {
  const A = k.A, T = team(k); if (T.length >= 2) { const old = T.reduce((a, b) => (a.life - a.t < b.life - b.t ? a : b)); old.out = .001; for (const f of A.circle(old.D.a.x, old.D.a.y - 90, 130)) A.hit(f, { dmg: 8, kind: 'holo', x: old.D.a.x, kx: 200, stop: .02 }); }
  if (!id) { const busy = new Set(T.map(a => a.id)); let tries = 0; do { if (!k.m.deck.length) { k.m.deck = [...MATES]; for (let i = 8; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [k.m.deck[i], k.m.deck[j]] = [k.m.deck[j], k.m.deck[i]]; } } id = k.m.deck.pop() as string; } while (busy.has(id) && ++tries < 24); }
  const D = mate(k, id), c = new Container(), a = D.a, mask = new Graphics(), up = new Graphics(), tag = new Container(), lab = txt(hero(id).name, { font: UI, bold: true, size: 26, color: PALE, anchor: [.5, 1], shadow: .8 }); x = clamp(x, A.bounds[0] + 60, A.bounds[1] - 60);
  a.doing = null; a.vx = a.vy = 0; a.grounded = true; a.setScale(SIZE); a.setPos(x, A.floor(x, k.a.y - 40, k.a.y + 400)); a.face(dir); a.boost = 1.12; tag.addChild(lab); c.addChild(D.view, up, mask, tag); D.view.mask = mask;
  const av: Av = { id, D, c, up, mask, tag, lab, t: 0, life, born: 0, senior: false, wait: .55, slot: T.some(o => o.slot === 0) ? 1 : 0, hit: new Set(), strike: null, dmg: 6, away: false, out: 0, big: 1, far: 0 }; T.push(av); if (senior) upgrade(k, av, 0);
  A.add(c, 'mid', dt => live(k, av, dt)); return av;
}
function upgrade(k: Kit, av: Av, more: number) { av.senior = true; av.life += more; av.dmg = 11; av.lab.text = '★ ' + hero(av.id).name; av.lab.style.fill = GOLD; pixels(k, av.D.a.x, av.D.a.y, 16, GOLD, 260); }

/** un fotogramma di un avatar: compare dai piedi in su, cerca un bersaglio, ci corre incontro, scatta, riprende le distanze */
function live(k: Kit, av: Av, dt: number) {
  const A = k.A, D = av.D, a = D.a, me = k.a; av.c.visible = !av.away; if (av.away) return true; av.t += dt; av.born += dt; if (av.t >= av.life && !av.out) av.out = .001;
  const q = clamp(av.born / .42), H = 330 * av.big; av.big += ((av.senior ? 1.26 : 1) - av.big) * Math.min(1, dt * 9); a.setScale(SIZE * av.big);
  let cmd = { ...NO_CMD }; const go = (x: number, near = 26) => { const d = x - a.x; if (Math.abs(d) > near) cmd.x = Math.sign(d) * clamp(Math.abs(d) / 150, .4, 1); };
  if (av.out) { av.out += dt; if (dt > 0 && A.rnd() > .1) pixels(k, a.x, a.y - 200 * clamp(av.out / .45), 2, PALE, 60); if (av.out > .5) { const T = team(k); T.splice(T.indexOf(av), 1); D.view.mask = null; av.c.removeChild(D.view); return false; } }
  else if (av.born > .4) {
    av.wait -= dt; const s = av.strike; if (s) { s.in -= dt; if (s.in <= 0) { av.strike = null; if (s.f.alive) { const side = s.f.x > me.x ? 1 : -1, x = clamp(s.f.x - side * 200, A.bounds[0] + 50, A.bounds[1] - 50); pixels(k, a.x, a.y, 9); a.setPos(x, s.f.grounded ? s.f.y : A.G); a.vx = a.vy = 0; a.grounded = true; a.face(side); pixels(k, x, a.y, 9); A.sfx('dash', .6, 1.3, x); av.hit.clear(); av.dmg = s.dmg * (av.senior ? 1.6 : 1); cmd.x = side; cmd.dashP = true; av.wait = 1.5; } } }
    else if (a.dashing) { for (const f of A.box(a.x - 46, a.x + 46, a.y - 200, a.y + 10)) if (!av.hit.has(f)) { av.hit.add(f); const d = a.facing, big = av.senior; A.hit(f, { dmg: av.dmg, kind: 'holo', dir: d, kx: big ? 190 : 70, stun: big ? .25 : 0, stop: av.dmg > 9 ? .04 : 0 }); if (av.dmg > 9) A.slash(f.x - d * 20, a.y - 100, 90, d > 0 ? -1.2 : 4.34, d > 0 ? 1.2 : 1.94, { w: 20, tint: big ? GOLD : TEAL, core: PALE, T: .2 }); } cmd.x = a.facing; }
    else {
      const L = A.near(a.x, 900).filter(f => Math.abs(f.x - me.x) < 1100 && !f.held), f = L.find(o => o.has('mark')) ?? L.find(o => !team(k).some(b => b !== av && b.hit.has(o) && b.wait > .9)) ?? L[0];
      if (f) { const dx = f.x - a.x, d = Math.sign(dx) || 1; if (av.wait > 0) go(f.x - d * 270, 40); else if (Math.abs(dx) < 262 && Math.abs(dx) > 120) { cmd.x = d; cmd.dashP = true; av.hit.clear(); av.dmg = av.senior ? 11 : 6; av.wait = 1.7; } else go(f.x - d * 200, 10); } else go(me.x - me.facing * (120 + 95 * av.slot), 60);
      const lost = Math.abs(a.x - me.x) > 1150 || Math.abs(a.y - me.y) > 190 && me.grounded; av.far = lost ? av.far + dt : 0; if (av.far > .8) { av.far = 0; pixels(k, a.x, a.y, 10); a.setPos(me.x - me.facing * (110 + 80 * av.slot), me.y); a.vx = a.vy = 0; pixels(k, a.x, a.y, 10); }
      if (cmd.x && !f?.alive) a.boost = 1.2;
    }
  }
  D.step(dt, cmd, A.lvl); wash(a.rig.uniforms, av.senior ? 0xe6c37a : TEAL, .46 + .08 * Math.sin(av.t * 7) + .4 * (1 - q)); const x = a.x, y = a.y, vis = av.out ? 1 - smooth(av.out / .42) : smooth(q); D.view.alpha = .93 + .07 * Math.sin(av.t * 31);
  av.mask.clear(); if (vis < 1) { if (av.out) av.mask.rect(x - 260, y - H, 520, H * vis + 12); else av.mask.rect(x - 260, y - H * vis, 520, H * vis + 40); av.mask.fill(0xffffff); D.view.mask = av.mask; } else if (D.view.mask) D.view.mask = null;
  const g = av.up, col = av.senior ? GOLD : TEAL; g.clear(); if (vis < 1) { const Y = av.out ? y - H * (1 - vis) : y - H * vis; band(g, [{ x: x - 84, y: Y }, { x, y: Y - 3 }, { x: x + 84, y: Y }], t => 9 * Math.sin(t * Math.PI), PALE, .95); g.rect(x - 70, Y, 140, av.out ? 0 : 34).fill({ color: col, alpha: .16 }); }
  const r = 58 * av.big * smooth(clamp(av.born / .2)); g.ellipse(x, y + 1, r, r * .17).stroke({ color: col, width: 3, alpha: .7 * vis }).ellipse(x, y + 1, r * .72, r * .12).stroke({ color: col, width: 1.6, alpha: .45 * vis });
  av.tag.position.set(x, y - 250 * av.big - (av.slot ? 34 : 0) + 4 * Math.sin(av.t * 2.2)); av.tag.alpha = av.out ? 1 - clamp((av.out - .3) / .2) : clamp((av.born - .25) / .15); if (av.out && av.lab.text !== 'Fuori ufficio') { av.lab.text = 'Fuori ufficio'; A.sfx('call', .3, .7, x); }
  const u = clamp(1 - av.t / av.life), w = 74; if (!av.out) g.rect(x - w / 2, av.tag.y + 3, w, 4).fill({ color: 0x17151a, alpha: .7 * av.tag.alpha }).rect(x - w / 2, av.tag.y + 3, w * u, 4).fill({ color: col, alpha: av.tag.alpha });
  return true;
}

// ================================================================== super: la chiamata
const SAY: Record<string, string> = { tacmar: 'Entro anch’io!', sarluc: 'Condivido lo schermo', bardal: '¡Vamos!', madste: 'MI SENTITE?', cicgiu: '(microfono spento)', linsim: 'Ero già qui', becale: 'Alla salute!', benmir: 'Un, due, tre…', fraiva: 'Faccio io.' };
const CAST = ['linsim', 'bardal', 'madste', 'sarluc', 'tacmar', 'benmir', 'becale', 'cicgiu', 'fraiva'], TW = 290, TH = 142, GAP = 11, PX0 = -(TW * 3 + GAP * 2) / 2, PY0 = 62;
function call(k: Cast) {
  const A = k.A, win0 = new Container(), W = game.W, frame = new Graphics(), tiles: { c: Container; face: Container; f: any[]; g: Graphics; say: any; x: number; y: number }[] = [], pose = zeroPose(), w = TW * 3 + GAP * 2, h = TH * 3 + GAP * 2;
  frame.rect(PX0 - 20, PY0 - 54, w + 40, h + 112).fill(0x1f1b20).rect(PX0 - 20, PY0 - 54, w + 40, 42).fill(0x2f4a4c).moveTo(PX0 - 20, PY0 + h + 58).lineTo(PX0 - 20, PY0 - 54).lineTo(PX0 + w + 20, PY0 - 54).stroke({ color: PALE, width: 4, alpha: .8 }); win0.addChild(frame);
  const title = txt('Allineamento veloce', { font: UI, bold: true, size: 28, color: PALE, anchor: [0, .5] }), rec = new Graphics(); title.position.set(PX0 + 8, PY0 - 33); win0.addChild(title, rec); const hang = piece('capfra', 'hang'); hang.position.set(0, PY0 + h + 29); win0.addChild(hang);
  CAST.forEach((id, i) => {
    const c = new Container(), x = PX0 + (i % 3) * (TW + GAP), y = PY0 + Math.floor(i / 3) * (TH + GAP), g = new Graphics(), H = hero(id), face = new Container(), m = new Graphics().rect(0, 0, TW, TH).fill(0xffffff), bg = new Graphics().rect(0, 0, TW, TH).fill(dark(H.accent)).poly([0, TH, TW * .55, 0, TW, 0, TW, TH]).fill({ color: H.accent, alpha: .16 }), name = txt(H.name, { font: UI, bold: true, size: 24, color: CREAM, anchor: [0, 1], shadow: .7 }), say = txt(SAY[id], { font: UI, bold: true, size: 30, color: 0x241a1c, anchor: [.5, .5] }); say.visible = false;
    c.position.set(x + TW / 2, y + TH / 2); c.pivot.set(TW / 2, TH / 2); name.position.set(12, TH - 6); say.position.set(TW / 2, 24); c.addChild(bg, face, m, g, name, say); face.mask = m; win0.addChild(c); tiles.push({ c, face, f: [], g, say, x: x + TW / 2, y: y + TH / 2 });
  });
  /** ritratto da webcam: due pose ferme per ciascuno, si alternano a scatti come in una connessione lenta */
  const shoot = (i: number) => { const T = tiles[i], id = CAST[i], D = mate(k.kit, id), r = D.a.rig; for (const [n, wave] of [0, 1].entries()) { copyPose(pose, r.rest); pose.legs = 'ref'; pose.head = wave ? -8 : 4; pose.tor = wave ? -5 : 2; if (wave && r.rest.aF0 !== undefined) { pose.aF0 = r.rest.aF0 + 30; pose.aF1 = r.rest.aF1 + 24; } r.turn(wave ? 22 : 2); r.solve(pose, 0); r.settle(); r.solve(pose, 0); const m = r.ghost(D.a.texture), p = r.point('head', NECK[id]); m.scale.set(.92); m.position.set(TW / 2 - p[0] * .92, TH * .64 - p[1] * .92); m.visible = !n; T.face.addChild(m); T.f.push(m); } };
  let made = 0; A.add(new Container(), 'over', () => { if (made < 9) shoot(made++); return made < 9; }, true);   // uno per fotogramma, mentre passa il titolo
  k.d.tiles = tiles; k.d.win = win0; win0.position.set(W / 2, 0);
  A.add(win0, 'over', (_dt, t) => {
    const T = k.t, open = clamp((t - .28) / .2), shut = clamp((T - END - .16) / .09), o = ease.outBack(open, 1.3), S = Math.min(1, (game.W - 60) / (w + 40)); win0.scale.set(S * lerp(.7, 1, o) * lerp(1, 1.15, shut), S * lerp(.05, 1, o) * lerp(1, .012, ease.in3(shut))); win0.alpha = clamp(open * 3); win0.y = shut * 330; hang.scale.set((T > END + .15 ? .86 : 1 + .04 * Math.sin(t * 6)) / 2);
    rec.clear().circle(PX0 + w - 10, PY0 - 33, 7).fill({ color: 0xd0705c, alpha: Math.sin(t * 6) > -.3 ? 1 : .25 });
    tiles.forEach((q, i) => {
      const u = clamp((t - .4 - i * .055) / .16), st = T - (T0 + i * BEAT), on = st > -.17 && st < .12, gone = st >= .02 && T < END + 9; q.c.scale.set(ease.outBack(u, 2) * (on ? 1.07 : 1)); q.c.visible = u > 0; if (on) win0.addChild(q.c); const glitch = Math.floor(t * 5 + i * 1.7); q.f.forEach((m, n) => { m.visible = !gone && n === (on ? 1 : glitch % 3 === 0 ? 1 : 0); }); q.face.position.set((glitch * 7 + i * 5) % 5 - 2, on ? -4 + 3 * Math.sin(t * 40) : ((glitch * 3 + i) % 4) - 1); q.say.visible = on; const sw = q.say.width;
      q.g.clear(); if (on) q.g.rect(2, 2, TW - 4, TH - 4).stroke({ color: GOLD, width: 6 }).poly([TW / 2 - sw / 2 - 16, 4, TW / 2 + sw / 2 + 18, 6, TW / 2 + sw / 2 + 12, 45, TW / 2 - sw / 2 - 12, 43]).fill(PALE); else q.g.moveTo(1.5, TH).lineTo(1.5, 1.5).lineTo(TW, 1.5).stroke({ color: gone ? 0x4a434d : TEAL, width: 3, alpha: .8 }); if (gone) q.g.circle(TW / 2, TH / 2 - 14, 26).fill({ color: 0x4a434d, alpha: .8 }).poly([TW / 2 - 46, TH - 34, TW / 2 - 34, TH - 62, TW / 2 + 34, TH - 62, TW / 2 + 46, TH - 34]).fill({ color: 0x4a434d, alpha: .8 });
      if (u > 0 && u < 1 && !q.c.label) { q.c.label = 'on'; A.sfx('pop', .4, .8 + i * .06); }
    });
    return T < END + .3;
  });
}
/** punto del collo sulla tavola, per inquadrare i ritratti */
const NECK: Record<string, [number, number]> = Object.fromEntries(ROSTER.map(h => [h.id, [RIGS[h.id].neck[0], RIGS[h.id].neck[1] - 40]]));
const dark = (c: number) => { const f = (s: number) => Math.round((c >> s & 255) * .26 + 24) << s; return f(16) | f(8) | f(0); };

/** un collega salta fuori dal suo riquadro, attraversa il bersaglio con la sua mossa e si dissolve */
function leap(k: Cast, i: number) {
  const A = k.A, id = CAST[i], D = mate(k.kit, id), a = D.a, tile = k.d.tiles[i], S = k.d.win.scale.x, v = A.view, sx = game.W / 2 + tile.x * S, sy = tile.y * S, x0 = v.x + sx / game.W * v.w, y0 = v.y + sy / VH * v.h, last = i === 8;
  const F = A.near(k.a.x, 1300), f = F.length ? F[0] : null, tx = f ? f.x : k.a.x + k.dir * 380, ty = f && !f.grounded ? f.y : A.G, d = Math.abs(tx - x0) > 40 ? Math.sign(tx - x0) : i % 2 ? 1 : -1, FLY = .17, c = new Container(), acc = hero(id).accent; let done = false;
  D.view.mask = null; c.addChild(D.view); a.face(d); a.setPos(x0, y0 + 90); a.grounded = false; a.vx = d * 900; a.vy = 700; D.play((p, q) => MOVES[id].dash(p, { ...q, q: clamp(q.t / .3) }), .34, .01); A.sfx('whoosh', .7, 1.1 + i * .03, tx);
  A.smear(() => a.view.destroyed ? null : { x: a.x, y: a.y - 100 }, FLY + .1, { w: last ? 60 : 38, tint: acc, core: PALE, life: .13 });
  A.add(c, 'front', (dt, t) => {
    const q = clamp(t / FLY), out = t > .3 ? clamp((t - .3) / .2) : 0; if (t > .5) { c.removeChild(D.view); D.view.alpha = 1; a.setScale(SIZE); return false; }
    const e = q * q, X = lerp(x0, tx - d * 20, e) + (t > FLY ? d * 190 * ease.out3(clamp((t - FLY) / .2)) : 0), Y = lerp(y0 + 90, ty, e); a.setScale(SIZE * lerp(.55, last ? 1.18 : 1, smooth(q))); D.at(X, Y); a.vx = d * 1200 * (1 - out); if (t > FLY + .1) a.grounded = true; D.step(dt); wash(a.rig.uniforms, last ? 0xe6c37a : TEAL, lerp(.62, .34, q) + .5 * out); D.view.alpha = 1 - out; if (out > 0 && dt > 0) pixels(k.kit, X, Y, 1, last ? GOLD : PALE);
    if (t >= FLY && !done) { done = true; A.fx.dust(tx, A.G, d, last ? 7 : 3, last ? 1.3 : .8); A.shake(last ? .55 : .2); if (f) A.hit(f, { dmg: last ? 16 : 8, kind: 'holo', dir: d, kx: 30, ky: last ? -420 : -90, spin: 0, stun: .6, stop: last ? .1 : .035 }); for (const o of A.box(tx - 260, tx + 260, ty - 220, ty + 20)) if (o !== f) A.hit(o, { dmg: last ? 10 : 5, kind: 'holo', dir: d, kx: 40, stun: .4, stop: 0, quiet: true }); A.slash(tx, ty - 105, last ? 170 : 125, d > 0 ? -1.4 : 4.54, d > 0 ? 1.4 : 1.74, { w: last ? 46 : 28, tint: acc, core: PALE, T: .22 }); }
  });
}

/** ticket tornato al mittente: CAPFRA lo chiude da sé, e la spunta si disegna sopra al bersaglio */
function solve(A: Kit['A'], f: Foe) {
  A.later(.12, () => { if (!f.alive) return; A.hit(f, { dmg: 10, kind: 'paper', kx: 40, stun: .4, stop: .06 }); A.sfx('ding', .7, 1.5); const P = [[-34, 2], [-10, 26], [38, -34]]; A.paint(.6, 'front', (g, q) => { const u = clamp(q * 4.5) * 2, x = f.x, y = f.y - 262 - 26 * ease.out3(q), a = 1 - smooth((q - .6) / .4), at = (v: number) => { const i = Math.min(1, Math.floor(v)), w = v - i; return [x + lerp(P[i][0], P[i + 1][0], w), y + lerp(P[i][1], P[i + 1][1], w)]; }; for (const [w, c] of [[17, 0x17151a], [10, TEAL]]) { g.moveTo(x + P[0][0], y + P[0][1]); if (u > 1) g.lineTo(x + P[1][0], y + P[1][1]); const [X, Y] = at(Math.min(u, 1.999)); g.lineTo(X, Y).stroke({ color: c, width: w, alpha: a, cap: 'round', join: 'round' }); } }); });
}
// ================================================================== colpo semplice: finestre a comparsa
const flick = anim([[.055, { x: -7, tor: -5, hip: -3, head: 4, yaw: -30, aF0: 40, aF1: 166, aF2: 206, aN0: -24 }, OUT], [.105, { x: 14, tor: 12, hip: 6, yaw: 12, aF0: 84, aF1: 88, aF2: 76, aN0: -52, aN1: -26, fFx: 52, fNr: 22 }, SNAP], [.18, { aF0: 90, aF1: 96 }], [.32, { x: null, tor: null, hip: null, head: null, yaw: null, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null, fFx: null, fNr: null }]]);
const back = anim([[.055, { x: 0, tor: 8, yaw: 26, aF0: 60, aF1: 40, aF2: 20 }, OUT], [.105, { x: 17, tor: 6, hip: 5, head: -4, yaw: -24, aF0: 104, aF1: 122, aF2: 142, aN0: -40, fFx: 50, fNr: 20 }, SNAP], [.18, { aF0: 112, aF1: 134 }], [.33, { x: null, tor: null, hip: null, head: null, yaw: null, aF0: null, aF1: null, aF2: null, aN0: null, fFx: null, fNr: null }]]);
const close = anim([[.1, { x: -14, y: 9, tor: -6, hip: -4, head: 7, yaw: -34, aF0: -20, aF1: 90, aF2: 130, aN0: 50, aN1: 110, sy: .97 }, OUT], [.155, { x: 27, y: 3, tor: 15, hip: 8, head: -4, yaw: 16, aF0: 92, aF1: 94, aF2: 118, aN0: -60, aN1: -30, sx: 1.06, fFx: 66, fNx: -46, fNr: 32 }, SNAP], [.28, { x: 26 }], [.5, { x: null, y: null, tor: null, hip: null, head: null, yaw: null, aF0: null, aF1: null, aF2: null, aN0: null, aN1: null, sx: 1, sy: 1, fFx: null, fNx: null, fNr: null }]]);
/** FINESTRA A COMPARSA: parte dal palmo e vola. Dietro lascia le copie ferme di quando il computer si pianta; poi si chiude */
function toss(k: Cast, big: boolean, dmg: number, tw: number) {
  const A = k.A, d = k.dir, m = k.pt('hF', PALM), Z = big ? .86 : .8, make = () => piece('capfra', big ? 'winL' : 'win', Z), c = new Container(), s = make(), far = big ? 400 : 540, v = big ? 960 : 1180, life = far / v; s.scale.x *= d; c.addChild(s); A.sfx('holo', big ? .5 : .28, big ? 1 : 1.6); let off = false;
  const shut = (x: number, y: number) => { if (off) return; off = true; const q0 = make(), sx = q0.scale.x, sy = q0.scale.y; pixels(k.kit, x, y + 30, big ? 12 : 6, PALE, 70); A.add(q0, 'front', (_d, t) => { const q = t / .2; q0.position.set(x, y); q0.scale.set(sx * (q < .5 ? 1 : 1 - ease.in3((q - .5) * 2)), sy * Math.max(.04, 1 - ease.out3(clamp(q * 2)))); q0.alpha = .9; return q < 1; }); };
  const shot = fling(k, { c, from: { x: m.x + d * 14, y: m.y - 6 }, far, v, r: big ? 50 : 28, dmg, kind: 'holo', kx: big ? 330 : 90, ky: big ? -90 : 0, stun: big ? .35 : .14, stop: big ? .055 : .025, pierce: big, hit: big ? x => pixels(k.kit, x, m.y + 30, 6, PALE, 80) : shut, miss: q => shut(q.x, q.y), up(q) { const z = lerp(.3, 1, ease.outBack(clamp(q.t / .13))); c.scale.set(d * z, z); s.skew.y = tw * .16 * Math.cos(q.t * 9); } });
  if (shot && big) { const e = shot.d.end; shot.d.end = q => { e?.(q); shut(q.x, q.y); }; }
  echo(k, shot, make, { every: big ? .05 : .042, life: big ? .34 : .26, alpha: .42 });
}

export const CAPFRA: KitDef = {
  id: 'capfra', verb: 'delega', accent: TEAL, line: 'basta una mail? no.', rule: 'Organico', ruleText: 'Fino a due avatar insieme. Ognuno in campo accorcia le ricariche del 12%.',
  init(k) { k.m.av = []; k.m.pool = new Map(); k.m.deck = []; k.m.want = 0; },
  rate: (k, i) => i === 3 ? 1 : 1 + .12 * team(k).filter(a => !a.out).length,
  step(k) { if (k.m.av.length && team(k).some(a => a.c.destroyed)) k.m.av = team(k).filter(a => !a.c.destroyed); },
  meter(g, k, t) { for (let i = 0; i < 2; i++) { const av = team(k).find(a => a.slot === i && !a.out), x = i * 78, col = av?.senior ? GOLD : TEAL; g.poly([x + 2, 3, x + 62, 1, x + 64, 41, x, 43]).fill({ color: av ? 0x2f4a4c : 0x2b2730, alpha: .95 }).stroke({ color: av ? col : DIM, width: av ? 3 : 2, alpha: av ? 1 : .7 }); const c = av ? col : 0x4a434d; g.circle(x + 20, 16, 7.5).fill(c).poly([x + 7, 35, x + 11, 26, x + 29, 26, x + 33, 35]).fill(c); if (av) { const u = clamp(1 - av.t / av.life); g.rect(x + 40, 8, 6, 28).fill({ color: 0x17151a, alpha: .8 }).rect(x + 40, 8 + 28 * (1 - u), 6, 28 * u).fill(u < .25 && Math.sin(t * 12) > 0 ? 0xd0705c : col); if (av.senior) star(g, x + 55, 14, 8, 5, GOLD); } } },
  basic: {
    name: 'Finestre', far: 540, text: 'Lancia finestre a comparsa, una dopo l’altra. La terza è grande e porta via tutti quelli che trova.',
    icon: g => { for (const [x, o] of [[-17, .3], [-9, .5]]) g.rect(x - 20, -22, 46, 38).stroke({ color: TEAL, width: 3, alpha: o }); g.rect(-19, -17, 54, 42).fill(0x1d3a3d).stroke({ color: PALE, width: 3.4 }).rect(-19, -17, 54, 11).fill(PALE); L(g, [[24, -15], [31, -8]], 3, 0x8d3c3a); L(g, [[31, -15], [24, -8]], 3, 0x8d3c3a); F(g, [[-3, 0], [7, 18], [-13, 18]], GOLD); L(g, [[13, 4], [29, 4]], 4, PALE); L(g, [[13, 13], [24, 13]], 4, PALE); },
    moves: [
      bit({ name: 'Finestra', T: .32, next: .22, hit: .105, dmg: 0, reach: 130, step: 60, clip(p, c) { ready(p, c); flick(p, c.t); p.e0 = 0; p.armFz = 1; }, fx: k => toss(k, false, 4, 1) }),
      bit({ name: 'Un’altra finestra', T: .33, next: .22, hit: .105, dmg: 0, reach: 130, step: 60, clip(p, c) { ready(p, c); back(p, c.t); p.e0 = 0; p.armFz = 1; }, fx: k => toss(k, false, 4, -1) }),
      bit({ name: 'Chiudi tutto', T: .5, next: .43, hit: .15, dmg: 0, reach: 150, step: 60, swing: ['whoosh', .5, 1], clip(p, c) { ready(p, c); close(p, c.t); p.e0 = 0; p.armFz = 1; }, fx: k => toss(k, true, 7, 0) }),
    ],
  },
  skills: [
    {
      name: 'Crea avatar', cd: 8, T: .62, cancel: .36, grav: .5, text: 'Evoca un collega in ologramma: per dieci secondi corre, scatta e colpisce per conto suo. Al massimo due insieme.',
      icon: g => { g.circle(-6, -14, 11).fill(TEAL); F(g, [[-26, 24], [-20, 2], [8, 2], [14, 24]], TEAL); L(g, [[-34, 31], [22, 31]], 4, PALE); L(g, [[25, -30], [25, -8]], 6); L(g, [[14, -19], [36, -19]], 6); },
      start(k) { k.vx = 0; k.d.holo = 1; },
      clip(p, c) { ready(p, c); crea(p, c.t); p.e0 = c.t < .19 ? 1 : 0; if (c.t > .13 && c.t < .5) p.armFz = 1; },
      at: [[.05, k => k.A.sfx('inhale', .3, 1.5)], [.13, k => k.A.smear(() => k.pt('hF', PALM), .12, { w: 24, tint: TEAL, core: PALE })], [.2, k => { const A = k.A, q = k.pt('hF', PALM), x = k.a.x + k.dir * 170; A.sfx('holo', 1); A.fx.sparks(q.x, q.y, 8, PALE, .8); hire(k.kit, x, k.dir, 10, false); A.paint(.3, 'front', (g, u) => band(g, [q, { x: (q.x + x) / 2, y: q.y - 60 }, { x, y: k.a.y - 20 }], t => 14 * Math.sin(t * Math.PI) * (1 - u), PALE, .8 * (1 - u))); }]],
    },
    {
      name: 'Delega', cd: 6, T: .5, cancel: .3, aim: 780, grav: .5, text: 'Assegna un ticket al bersaglio: tutti gli avatar gli piombano addosso. Se non c’è nessuno, il ticket torna e lo chiude CAPFRA.',
      icon: g => { F(g, [[-30, -20], [12, -24], [16, 14], [-26, 18]], CREAM); F(g, [[-30, -20], [12, -24], [13, -13], [-29, -9]], TEAL); L(g, [[-22, 1], [4, -1]], 4, DIM); L(g, [[6, 4], [34, 26]], 6, GOLD); F(g, [[38, 30], [20, 28], [33, 14]], GOLD); },
      start(k) { k.vx = 0; },
      clip(p, c) { ready(p, c); delega(p, c.t); p.e0 = 0; if (c.t > .04 && c.t < .4) p.armFz = 1; },
      at: [[.145, k => {
        const A = k.A, a = k.a, q = k.pt('hF', PALM), T = team(k.kit).filter(v => !v.out && !v.away), solo = !T.length, F0 = A.near(a.x, 860, k.dir)[0], c = new Container(), s = piece('capfra', 'ticket', .8); c.addChild(s); A.sfx('flip', .9, 1.2); A.sfx('whoosh', .5, 1.5); let back = false, V = 0, mine: Foe | null = null;
        A.smear(() => c.destroyed ? null : { x: c.x, y: c.y }, .9, { w: 13, tint: TEAL, core: PALE, life: .09 });
        A.shoot({ x: q.x, y: q.y, vx: k.dir * 1900, vy: 0, r: 22, life: 1.3, mine: true, free: true, pierce: true, dmg: 10, c, spin: 16 * k.dir, blow: { kind: 'paper', kx: 60, stun: .3, stop: .05 },
          up(h, dt) { if (!back) { if (F0?.alive && h.t < .5) { const dy = F0.cy - h.y; h.vy += (clamp(dy * 14, -900, 900) - h.vy) * Math.min(1, dt * 18); } if (h.t > (solo ? .36 : .5)) { if (solo) { back = true; h.seen.clear(); } else h.dead = true; } } else { V += dt * 5200; const X = a.x - h.x, Y = a.y - 120 - h.y, m = Math.hypot(X, Y) || 1; h.vx = X / m * Math.min(1900, V); h.vy = Y / m * Math.min(1900, V); if (m < 50) { h.dead = true; A.sfx('snap', .7, 1.2); A.word('Faccio io…', a.x, a.y - 262, { ui: true, size: 32, color: PALE, rot: 0, T: .8 }); if (mine) solve(A, mine); } } },
          hit(h, f) { if (h.seen.size > 1 && !solo) return false; f.put('mark', 5); if (solo && !back) { back = true; h.t = .4; h.seen.clear(); h.seen.add(f); V = 0; mine = f; } if (!solo) { h.dead = true; } A.word(solo ? 'Ticket' : 'Assegnato!', f.x, f.y - 268, { size: 46, color: PALE, T: .8 }); if (!solo) { team(k.kit).filter(v => !v.out).forEach((v, i) => { v.strike = { f, in: .1 + i * .16, dmg: 12 }; }); A.sfx('ding', .5, 1.3); } } });
      }]],
    },
    {
      name: 'Promozione', cd: 14, T: .8, cancel: .56, grav: .5, text: 'Un avatar diventa Senior: più grande, colpisce quasi il doppio e resta sei secondi in più. Se non ce ne sono, ne assume uno già Senior.',
      icon: g => { star(g, 0, -4, 28, 5, GOLD); star(g, 0, -4, 13, 5, 0x8a5a24); L(g, [[-20, 34], [0, 24], [20, 34]], 6, TEAL); },
      start(k) { k.vx = 0; const T = team(k.kit).filter(v => !v.out && !v.senior), f = T.sort((a, b) => Math.abs(a.D.a.x - k.a.x) - Math.abs(b.D.a.x - k.a.x))[0]; k.d.v = f ?? null; if (f && Math.sign(f.D.a.x - k.a.x) !== k.dir && !k.kit.ax) { k.dir = Math.sign(f.D.a.x - k.a.x) || k.dir; k.a.look(k.dir); } },
      clip(p, c) { ready(p, c); promuovi(p, c.t); p.e0 = 0; if (c.t > .1 && c.t < .62) p.armFz = 1; },
      at: [[.3, k => { const A = k.A, q = k.pt('hF', PALM); A.sfx('snap', 1); A.fx.sparks(q.x, q.y, 7, GOLD, .8); const b = piece('capfra', 'badge', .1), a = k.a; if (!k.d.v) k.d.v = hire(k.kit, a.x + k.dir * 180, k.dir, 7, false); const v = k.d.v as Av; A.add(b, 'front', (_d, t) => { const X = v.D.a.x, Y = v.D.a.y - 250, u = clamp((t) / .14); if (v.c.destroyed || t > .5) return false; b.position.set(X, lerp(Y - 420, Y + 70, u * u * u)); b.scale.set((t < .14 ? lerp(1.6, .9, u) : .9 + .5 * Math.sin(clamp((t - .14) / .1) * Math.PI) * .3) / 2); b.rotation = (1 - u) * .7; b.alpha = 1 - smooth((t - .34) / .16); }); }],
        [.44, k => { const A = k.A, v = k.d.v as Av; if (!v || v.c.destroyed) return; const x = v.D.a.x, y = v.D.a.y; upgrade(k.kit, v, 6); A.sfx('stamp', 1); A.sfx('chime', .7, 1.2); A.shake(.3); A.freeze(.05); A.word('Senior!', x, y - 330, { size: 62, color: GOLD }); A.fx.emit({ tex: shapes().ring, x, y: y - 100, s0: .2, s1: 1.8, life: .35, tint: GOLD, a0: .9 }); A.paint(.45, 'back', (g, q) => { const w = 90 * (1 - q * q); g.poly([x - w * .6, y - 900, x + w * .6, y - 900, x + w, y, x - w, y]).fill({ color: GOLD, alpha: .26 * (1 - q) }); }); for (const f of A.circle(x, y - 60, 150)) A.hit(f, { dmg: 12, kind: 'light', x, kx: 260, ky: -240, stun: .4 }); v.wait = .3; }]],
    },
    {
      name: 'Tutti in call', cd: 88, T: END + 1.0, cancel: END + .7, safe: [0, END + 1.1], grav: 0, text: 'Convoca una videochiamata: nove colleghi escono dai riquadri uno dopo l’altro. Poi CAPFRA chiude, e la finestra cade addosso a tutti.',
      icon: g => { for (let i = 0; i < 9; i++) { const x = -31 + (i % 3) * 22, y = -29 + Math.floor(i / 3) * 20; g.rect(x, y, 18, 16).fill(i === 4 ? GOLD : i % 2 ? 0x3f8f90 : TEAL).circle(x + 9, y + 6.5, 3.4).fill(0x17151a).poly([x + 3, y + 16, x + 5, y + 11, x + 13, y + 11, x + 15, y + 16]).fill(0x17151a); } },
      start(k) { const A = k.A, a = k.a; k.vx = 0; k.vy = a.grounded ? 0 : 700; for (const v of team(k.kit)) v.away = true; A.dark(.6, END + .4, 0x0f1717); const F = A.near(a.x, 1300); if (F.length) { const d = Math.sign(F[0].x - a.x) || 1; if (d !== k.dir) { k.dir = d; a.look(d); } } A.look(F.length ? (a.x + F[0].x) / 2 : a.x + k.dir * 190, 1.02, END + .3); A.sfx('call', 1); call(k); },
      clip(p, c) {
        ready(p, c); const t = c.t; p.e0 = 0; if (t < T0 - .001) { apri(p, t); return; } if (t >= END) { chiudi(p, t - END); return; }
        apri(p, t); const u = (t - T0) / BEAT, i = Math.floor(u), q = SNAP(clamp((u - i) / .3)), A = i % 2 ? EVEN : ODD, B = i % 2 ? ODD : EVEN, m = smooth((t - END + .14) / .14); for (const n of Object.keys(ODD) as (keyof typeof ODD)[]) p[n] = lerp(lerp(i ? B[n] : p[n], A[n], q), p[n], 0) * (1 - m * .3); p.sy = 1 - .04 * Math.sin(q * Math.PI); p.fFx = i % 2 ? 36 : 50; p.fNx = i % 2 ? -48 : -38; p.fNr = i % 2 ? 6 : 22; p.armFz = 1;
      },
      tick(k) { k.vx = 0; k.vy = k.a.grounded ? 0 : 900; const t = k.t; if (t > T0 - .1 && t < END) for (const f of k.A.near(k.a.x, 1300)) if (f.alive && !f.has('stun')) f.put('stun', .3); },
      at: [...CAST.map((_, i): [number, (k: Cast) => void] => [T0 + i * BEAT - .1, k => leap(k, i)]),
        [END + .16, k => { k.A.sfx('stamp', 1, .8); k.A.sfx('clink', .5, .6); k.A.shake(.3); }],
        [END + .27, k => {
          const A = k.A, a = k.a, F = A.near(a.x, 1300), x = F[0]?.x ?? a.x + k.dir * 380, W = 1000; A.paint(.34, 'front', (g, q) => { const y = lerp(A.view.y + A.view.h * .4, A.G - 8, clamp(q / .3) ** 2), al = 1 - smooth((q - .35) / .65); band(g, [{ x: x - W / 2, y }, { x, y: y - 4 }, { x: x + W / 2, y }], t => (q < .3 ? 26 : 26 + 60 * (q - .3)) * Math.pow(Math.sin(t * Math.PI), .4), TEAL, .9 * al); band(g, [{ x: x - W / 2 + 30, y }, { x, y: y - 3 }, { x: x + W / 2 - 30, y }], t => 11 * Math.pow(Math.sin(t * Math.PI), .4), PALE, al); });
          k.A.later(.1, () => { A.sfx('boom', .9, 1.1); A.shake(.9); A.flashScreen(PALE, .4); for (const f of A.near(x, 560)) A.hit(f, { dmg: 20, kind: 'holo', x, kx: 340, ky: -460, stun: 1.2, stop: .16, crit: true }); for (let i = 0; i < 10; i++) pixels(k.kit, x + A.rnd(-460, 460), A.G, 4); A.word('Ci aggiorniamo!', x, A.G - 380, { size: 96, color: PALE, T: 1.2 }); });
        }],
        [END + .5, k => { for (const v of team(k.kit)) { v.away = false; v.t = 0; v.born = 0; v.wait = .5; v.D.view.mask = null; v.c.addChildAt(v.D.view, 0); v.D.a.setPos(v.D.a.x, k.A.G); v.D.a.doing = null; } }]],
      end(k) { for (const v of team(k.kit)) if (v.away) { v.away = false; v.born = 0; v.c.addChildAt(v.D.view, 0); } },
    },
  ],
  plan(k) { const a = k.a, n = k.A.near(a.x, 860).length, T = team(k).filter(v => !v.out); if (!n) return -1; if (k.ready(3)) return 3; if (k.ready(0) && T.length < 2) return 0; if (k.ready(2) && T.some(v => !v.senior)) return 2; if (k.ready(1)) return 1; if (k.ready(0)) return 0; return -1; },
};
/** fra s secondi di gioco */
