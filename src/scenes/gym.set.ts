import { Diorama, Props, Put, floorY } from '../fx/diorama';
import LAY from './gym.layout.json';

/**
 * SCENOGRAFIA DELLA SALA FORMAZIONE, dal fondo al primo piano: una cappella con lo schermo al posto dell'altare.
 * Stesse regole di hub.set.ts: si aggiunge una riga, si sposta un numero, si vede subito. I pezzi li disegna tools/art/kit/chapel.mjs.
 */
const G = LAY.ground, CX = LAY.screen.x, W = .8, WY = floorY(W), side = (d: number, p: number) => [CX - d / p, CX + d / p]; // due punti ai lati dello schermo, a `d` dal centro del foglio

/** abside, coro con chi non ha mai finito il corso, organo */
export const APSE: Put[] = [
  { n: 'apse', x: CX, p: .58 }, ...[-12, -11, -9, -8, -6, -5, -4, -2, -1, 1, 2, 4, 5, 7, 8, 10, 12].map((i, j): Put => ({ n: `pupil${(j * 5 + (j >> 1)) % 3}`, x: CX + 948 * Math.sin(i * 5.6 * Math.PI / 180) / .585, p: .585, y: 740, f: j % 2 === 1, id: `pupil${j}` })),
  ...[-1, 0, 1].map((i): Put => ({ n: 'rood', x: CX + i * 650 / .62, p: .62, y: 808, f: i === 1 })), ...side(566, .7).map((x, i): Put => ({ n: 'organ', x, p: .7, y: 802, f: i === 1 })),
];
export const WALLS: Put[] = [
  { n: 'glassA', x: 255, p: .77, z: .798, y: WY - 6 }, { n: 'glassB', x: 2945, p: .77, z: .798, y: WY - 6 }, ...[255, 2945].map((x, i): Put => ({ n: 'nave', x, y: WY, p: W, f: i === 1, k: 1 })), { n: 'chancel', x: CX, y: WY, p: W, k: 1 }, { n: 'chancel', x: CX, y: WY, p: W, k: 1, f: true },
  ...[663, 2537, -152, 3352].map((x, i): Put => ({ n: 'pierG', x, y: WY, p: W, z: .8005, k: 1, f: i % 2 === 1 })),
  { n: 'screen', x: CX, y: LAY.screen.y, p: .84, k: 1 }, ...side(560, .86).map((x, i): Put => ({ n: `drape${i}`, x, y: -22, p: .86, k: 1, f: i === 0, sway: .035 })), { n: 'step', x: CX, p: .88 }, { n: 'projector', x: CX, y: 12, p: .95 },
];
export const STAGE: Put[] = [
  { n: 'whiteboard', x: 2330, p: .9 }, { n: 'boxes', x: 560, p: .93 }, { n: 'chairs', x: 2726, p: .93 }, { n: 'flipchart', x: 1150, p: .95 }, { n: 'overhead', x: 975, p: .955 }, { n: 'heap0', x: 2230, p: .955 }, { n: 'lectern', x: 1896, p: .97 }, { n: 'candelabrum', x: 838, p: .98 }, { n: 'candelabrum', x: 2482, p: .98, f: true },
  { n: 'door', x: LAY.door.x }, { n: 'tables0', x: 590 }, { n: 'tables1', x: 2760 }, { n: 'sitter', x: 3052, p: .985 }, { n: 'endWall', x: 74, f: true, y: G }, { n: 'endWall', x: LAY.width - 72, y: G },
];
export const NEAR: Put[] = [...LAY.foes.map((x): Put => ({ n: 'tape', x, p: 1.03, y: G - 8 })), { n: 'litter0', x: 370, p: 1.06 }, { n: 'heap1', x: 800, p: 1.08 }, { n: 'litter1', x: 1250, p: 1.07 }, { n: 'strip', x: 1040, p: 1.05 }, { n: 'litter2', x: 2300, p: 1.06, f: true }, { n: 'heap1', x: 2940, p: 1.09, f: true }];
export const FRONT: Put[] = [
  { n: 'fgCrowd', x: 640, p: 1.45, y: 1330 }, { n: 'fgHand', x: 1130, p: 1.42, y: 1378, id: 'hand' }, { n: 'fgCrowd', x: 2010, p: 1.48, y: 1340, f: true, id: 'crowd' }, { n: 'fgBook', x: 2600, p: 1.42, y: 1160 },
  ...[620, 1620, 2620].map((x, i): Put => ({ n: 'fgBeam', x, p: 1.28, z: 1.31, y: -118, v: .1, f: i === 1 })),
];
const GLOWS = [[255, 420, 430, 0x7c86d8, .3, 1.1], [2945, 420, 430, 0xf0a050, .27, 1.1], [860, 640, 330, 0xf0b070, .2, 1], [2400, 640, 330, 0xf0b070, .2, 1], [1600, 700, 760, 0xd9cfe8, .16, .5]], SHADES = [[640, 420, 260, .42, 1.6], [2560, 420, 260, .42, 1.6]];

/** monta la sala, con l'aria fra un foglio e l'altro */
export function chapel(props: Props) {
  const d = new Diorama(props).put(APSE).put(WALLS).put(STAGE).put(NEAR).put(FRONT).ground('floor', 'under', floorY(.8));
  d.veil(.589, 260, 560, 0xb9a9c2, [[0, 0], [.6, .24], [1, .3]]); d.mist(.6, 520, 280, 0xcdbccb, .3, 6); d.veil(.71, 420, 420, 0x9a8a9c, [[0, 0], [1, .36]]); d.mist(.72, 600, 260, 0xbba9b5, .26, -9); d.mist(.975, 660, 250, 0xc9b3ac, .16, 12); d.mist(1.2, 810, 190, 0x9b8d95, .12, -18);
  d.veil(.83, -330, 640, 0x0b0a10, [[0, .96], [.45, .84], [.7, .36], [1, 0]]); return d.mood(SHADES, GLOWS, .82, .831);
}
