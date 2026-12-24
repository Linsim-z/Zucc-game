/** PIANO 1, OPEN SPACE: disegna tutti i pezzi e li imballa in public/assets/openspace/. Dove stanno lo decide src/scenes/floor1.set.ts */
import { readFileSync, writeFileSync } from 'node:fs';
import { gothic } from './brush.mjs';
import { ROOT, build } from './pack.mjs';
import * as L from './kit/life.mjs';
import * as N from './kit/nave.mjs';
import * as O from './kit/office.mjs';
import * as S from './kit/openspace.mjs';

const many = (n, k, f) => Object.fromEntries(Array.from({ length: k }, (_, i) => [n + i, () => f(i)]));
/** i nomi delle zone, nell'ordine in cui si incontrano */
const TAGS = ['Open space', 'Posta in arrivo', 'Area break', 'Da fare', 'Priorità', 'Sala riunioni', 'Uscita'];
const JSN = ROOT + 'src/scenes/floor1.generated.json'; let old = null; try { old = JSON.parse(readFileSync(JSN, 'utf8')); if (!old.f) old = null; } catch { /* prima volta */ }
const t0 = Date.now(), out = await build(import.meta.url, 'openspace', {
  far: { q: 76, pieces: { ...many('farBay', 2, i => N.farBay(401 + i * 7, i)), farRose: () => N.farRose(), petal: () => N.petal(), ...many('pews', 2, i => N.pews(404 + i * 9, i)), ...many('cabPier', 2, i => N.cabPier(405 + i * 11, i)), ...many('walker', 4, i => L.walker(225, i % 2 ? 1 : -1, i >> 1)) } },
  choir: { q: 80, pieces: { ...many('stall', 3, i => N.stall(406 + i, i)), ...many('back', 4, i => N.back(420 + i, i)), pipes: () => N.pipes(), puffLip: () => N.puffLip(), tube: () => L.tube(), capsule: () => L.capsule() } },
  wall: { q: 80, pieces: { portal: () => S.portal(), handL: () => S.clockHand(42, 5), handS: () => S.clockHand(27, 7), ...many('tag', TAGS.length, i => S.tag(TAGS[i], 503 + i)), ...many('solid', 4, i => S.solid(504 + i, i)), ...many('pillar', 3, i => S.pillar(505 + i * 8, i)), ...many('panel', 4, i => S.panel(510 + i, i)), ...many('rail', 2, i => S.rail(515 + i, i)) } },
  rooms: { q: 82, pieces: { kanban: () => S.kanban(), breakWall: () => S.breakWall(), meetGlass: () => S.meetGlass(), meetWall: () => S.meetWall() } },
  mid: { q: 84, pieces: { ...many('desk', 3, i => S.desk(550 + i, i)), ...many('cabs', 2, i => S.cabs(551 + i * 4, i)), signHand: () => S.signHand(), rack: () => S.rack(), filed: () => S.filed(), copier: () => S.copier(), high: () => S.high(), bin: () => S.bin(), gateBack: () => S.gateBack(), gateBeam: () => S.gateBeam(), gateBox: () => S.gateBox(), gateFront: () => S.gateFront(), blind: () => S.blind(), blindFoot: () => S.blindFoot(), ...many('gateLamp', 3, i => S.gateLamp(i)), hang: () => S.hang(), neon: () => S.neon(), neonOn: () => S.neonOn(), ...many('gonfalon', 3, i => S.gonfalon(i)) } },
  lift: { q: 84, pieces: { elevBack: () => O.elevatorBack(), elevDoor: () => O.elevatorDoor(), elevFrame: () => O.elevatorFrame(), endWall: () => O.endWall(), coffee: () => O.coffee(), cooler: () => L.cooler(), ficus: () => L.ficus(205, { h: 170, n: 11, sick: 1 }), pot: () => L.pot(204), coatstand: () => L.coatstand(), trolley: () => L.trolley(), boxes: () => L.boxes(), wetsign: () => L.wetsign(), ...many('heap', 2, i => L.heap(613 + i, [96, 150][i], [60, 70][i])), ...many('litter', 3, i => L.litter(614 + i, i)), strip: () => L.strip() } },
  front: { q: 68, pieces: { fgPanel: () => S.fgPanel(), fgCrt: () => S.fgCrt(), fgPile: () => S.fgPile(), fgPlant: () => L.fgPlant(), fgCrowd: () => L.fgCrowd(), fgChair: () => L.fgChair(), fgCables: () => L.fgCables() } },
}, { floor: { q: 86, make: () => S.tiles() }, under: { q: 80, make: () => S.plenum() } }, old);
writeFileSync(JSN, JSON.stringify({ ...out, arch: gothic(0, 0, O.EL.w, O.EL.h, O.EL.k).flatMap(([x, y]) => [Math.round(x), Math.round(y)]), portal: S.PORTAL, gate: { ...S.GATE, beam: S.BEAM }, bulb: S.PILLAR.bulb, rose: N.ROSE })); console.log('open space', Date.now() - t0, 'ms');
