/** TITOLO E MENU: disegna tutti i pezzi e li imballa in public/assets/select/. Dove stanno lo decide src/scenes/select.set.ts */
import { readFileSync, writeFileSync } from 'node:fs';
import { ROOT, build } from './pack.mjs';
import * as D from './kit/dusk.mjs';
import * as F from './kit/frames.mjs';
import * as L from './kit/life.mjs';
import * as G from './kit/loggia.mjs';

const many = (n, k, f) => Object.fromEntries(Array.from({ length: k }, (_, i) => [n + i, () => f(i)]));
// porte, quadrante, monitor e maschera sono file interi come il pavimento, ma il gioco li carica per conto loro: nel json stanno sotto `u`
const JSN = ROOT + 'src/scenes/select.generated.json'; let old = null; try { old = JSON.parse(readFileSync(JSN, 'utf8')); old = old.f ? { ...old, t: { ...old.t, ...old.u } } : null; } catch { /* prima volta */ }
const CLOUDS = [[602, {}], [607, { w: 900, h: 46, n: 14, c: '#8d8696' }], [611, { w: 520, h: 70, n: 7 }], [618, { w: 820, h: 38, n: 12, c: '#a0949f' }], [623, { w: 640, h: 84, n: 8, c: '#575164' }]];
const TREE = { a: () => D.tree(706, { h: 560, lean: .05, w: 46, id: 'a' }), b: () => D.tree(705, { h: 430, lean: .1, w: 34, id: 'b' }) };
const t0 = Date.now(), out = await build(import.meta.url, 'select', {
  far: { q: 84, pieces: { sky: () => D.sky(), moon: () => D.moon(), ...many('cloud', 5, i => D.cloud(...CLOUDS[i])), tower: () => D.tower(), plainA: () => D.plainA(), plainB: () => D.plainB() } },
  near: { q: 84, pieces: { road: () => D.road(), yard: () => D.yard(), treeA: TREE.a, treeB: TREE.b, ...many('crow', 7, i => D.crow(632, i)), pillarL: () => D.pillar(633, 0), pillarR: () => D.pillar(643, 1), fence: () => D.fence(), post: () => D.post(), stop: () => D.stop(), ...many('walk', 12, i => D.commuter(637 + (i / 4 | 0), i % 4, i / 4 | 0)) } },
  hall: { q: 84, pieces: { arch: () => G.arch(), rail: () => G.rail(), ...many('bay', 2, i => G.bay(651 + i, i)), lesena: () => G.lesena(), dais: () => G.dais(), punch: () => G.puncher(), niche: () => F.niche(), nicheOn: () => F.niche(true), fgPlant: () => L.fgPlant(231), fgChair: () => L.fgChair(230) } },
}, { floor: { q: 86, make: () => G.floor() }, door: { q: 82, make: () => F.door() }, dial: { q: 88, make: () => F.dial() }, tv: { q: 90, make: () => F.tv() }, nicheMask: { q: 90, make: () => F.nicheMask() } }, old);
D.tower(); TREE.a(); TREE.b(); D.pillar(); D.post(); G.rail(); G.dais(); const { floor, ...u } = out.t;
writeFileSync(JSN, JSON.stringify({ ...out, t: { floor }, u, shaft: D.SHAFT, tower: D.TOWER, tips: D.TIPS, lamp: { gate: D.GATE_LAMP, post: D.POST_LAMP }, mug: G.MUG_STEAM, wicks: G.WICKS })); console.log('titolo e menu', Date.now() - t0, 'ms');
