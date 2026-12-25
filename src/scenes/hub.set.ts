import { Diorama, Props, Put, floorY } from '../fx/diorama';
import LAY from './hub.layout.json';

/**
 * SCENOGRAFIA DELL'ATRIO: che cosa sta dove, dal fondo al primo piano. È solo un elenco: si aggiunge una riga,
 * si sposta un numero e si vede subito. `n` è il nome del pezzo (li disegna tools/art/kit/), `x` il punto del mondo,
 * `p` la profondità (1 = dove si cammina), `sway` quanto si muove quando passa qualcuno.
 */
const X = LAY.props, G = LAY.ground, W = .8, WY = floorY(W);
/** lo sfogatoio: insegna in alto, misirizzi sotto (hub.ts) */ export const VENT = 846;

/** dentro la Torre: palchi, ponti, ascensori, schedari */
export const FAR: Put[] = [
  { n: 'shaft', x: 2700, p: .1, y: 740 },
  ...([[500, 300, 1], [1080, 640, 0], [1560, 330, 2], [2120, 300, 0], [2500, 640, 1], [3120, 300, 2], [3700, 330, 0], [4040, 650, 2], [4560, 330, 1], [5000, 600, 0]] as const).map(([x, y, i], k): Put => ({ n: `stall${i}`, x, y, p: .28, k: .6, f: k % 2 === 1 })),
  ...([[900, 700], [2100, 610], [3300, 690], [4500, 640]] as const).map(([x, y]): Put => ({ n: 'bridge', x, y, p: .4, k: .8 })),
  ...([1480, 2960, 4180] as const).flatMap(x => [0, 1, 2, 3].map((i): Put => ({ n: 'lift', x, y: 800 - i * 298, p: .42 }))),
  { n: 'pendulum', x: 2050, y: 450, p: .5, z: .499, k: .82, id: 'pendulum' }, { n: 'clock', x: 2050, y: 506, p: .5, k: .82, id: 'clock' }, { n: 'handH', x: 2050, y: 506, p: .5, z: .501, k: .82, id: 'handH' }, { n: 'handM', x: 2050, y: 506, p: .5, z: .502, k: .82, id: 'handM' },
  ...([[960, 0], [1590, 1], [2440, 0], [3380, 0], [3760, 1], [4240, 0], [4830, 1]] as const).map(([x, i]): Put => ({ n: `tower${i}`, x, y: 752, p: .62, k: .8, f: i === 1 })), { n: 'ladder', x: 1010, y: 756, p: .63, k: .8 }, { n: 'ladder', x: 4300, y: 756, p: .63, k: .8, f: true },
  ...([[1280, 0, 520], [1840, 1, 300], [2290, 0, 560], [3050, 1, 280], [4040, 1, 340], [4520, 0, 540]] as const).map(([x, i, y]): Put => ({ n: `hang${i}`, x, y, p: .6 })),
];
/** la parete: campate da 800, chiuse o aperte sul pozzo */
const BAYS = ['panelling', 'window', null, null, 'window', 'portraits', null, 'panelling'];
export const PANES = BAYS.flatMap((b, i) => b === 'window' ? [-350 + i * 800] : []);
export const WALL: Put[] = [
  ...BAYS.flatMap((b, i): Put[] => { const x = -350 + i * 800, f = i % 2 === 1; return [...(b ? [{ n: b, x, y: WY, p: W, z: .797, k: 1 }] : []), { n: 'vault', x, y: WY, p: W, z: .798, k: 1, f }, { n: `arcade${i % 2}`, x, y: WY, p: W, z: .799, k: 1, f: i % 4 > 1 }, { n: 'triforium', x, y: WY, p: W, z: .799, k: 1, f }]; }),
  ...Array.from({ length: 9 }, (_, i): Put => ({ n: `pier${i % 2}`, x: -750 + i * 800, y: WY, p: W, z: .7995, k: 1 })),
  ...Array.from({ length: 16 }, (_, i): Put => ({ n: 'tube', x: -200 + i * 386, y: 168, p: .83, k: 1, a: .96 })), { n: 'tubeDrop', x: 1352, y: 168, p: .835, k: 1 },
  { n: 'gargoyle', x: 1652, y: 262, p: .84, k: 1, id: 'gargoyle' }, { n: 'gargoyle', x: 4052, y: 262, p: .84, k: .92 },
  { n: 'banner1', x: 3252, y: 300, p: .84, k: .96, sway: .05 }, { n: 'banner0', x: 2452, y: 60, p: .84, k: .9, sway: .04 },
  { n: 'monument', x: 2446, p: .87 }, { n: 'shelves', x: 3940, y: G - 366, p: .95, k: 1 },
  // pale d'aerazione negli occhi del muro: le fa girare hub.life.ts
  ...BAYS.map((_, i): Put => ({ n: 'fan', x: -350 + i * 800, y: WY - 742, p: W, z: .7985, k: 1, id: `fan${i}` })),
];
/** dietro a chi cammina: attese, piante, cappotti */
export const BEHIND: Put[] = [
  { n: 'radiator', x: 620, p: .84 }, { n: 'radiator', x: 4180, p: .84 },
  { n: 'heap0', x: 1296, p: .96 }, { n: 'pot0', x: 1252, p: .97 }, { n: 'ficus0', x: 1252, y: floorY(.97) - 68, p: .97, sway: .07 },
  { n: 'cooler', x: 540, p: .95 }, { n: 'boxes0', x: 2632, y: G - 304, p: .99, k: .9 }, { n: 'heap1', x: 3052, p: .95 }, { n: 'boxes1', x: 3700, p: .95 }, { n: 'trolley', x: 4226, p: .95 },
  { n: 'bench', x: 4420, p: .94 }, { n: 'pot1', x: 4588, p: .95 }, { n: 'ficus1', x: 4588, y: floorY(.95) - 66, p: .95, sway: .06 }, { n: 'coatstand', x: 5190, p: .93, f: true, sway: .02 },
];
/** sul piano di gioco: qui le misure contano, i ripiani sono in hub.layout.json */
export const STAGE: Put[] = [
  { n: 'entrance', x: X.entrance.x }, { n: 'clockin', x: X.clockin.x, id: 'clockin' }, { n: 'board', x: X.board.x, id: 'board' }, { n: 'vent', x: VENT, y: -26, sway: .035 }, { n: 'keyrack', x: X.desk.x }, { n: 'registry', x: X.registry.x, id: 'registry' }, { n: 'coffee', x: X.coffee.x, id: 'coffee' }, { n: 'lockers', x: X.lockers.x, id: 'lockers' }, { n: 'gymDoor', x: X.gym.x },
  { n: 'cabinetLow', x: 3350, id: 'cabinetLow' }, { n: 'cabinetTall', x: 3510, id: 'cabinetTall' }, { n: 'servers', x: 3940 }, { n: 'railing', x: 3940, y: G - 368 }, { n: 'balcony', x: 3940, y: G - 368 }, { n: 'chandelier', x: 3940, y: 330 }, { n: 'dais', x: X.elevator.x }, { n: 'elevBack', x: X.elevator.x, y: G - 46 }, { n: 'endWall', x: 5290, y: G },
];
/** davanti a chi cammina: roba per terra */
export const NEAR: Put[] = [
  { n: 'mat', x: 318, p: 1.03 }, { n: 'litter0', x: 960, p: 1.07 }, { n: 'heap2', x: 1210, p: 1.09 }, { n: 'litter1', x: 1900, p: 1.05 }, { n: 'litter3', x: 2400, p: 1.1 }, { n: 'bucket', x: 2508, p: 1.05 }, { n: 'wetsign', x: 2600, p: 1.09 },
  { n: 'litter2', x: 3250, p: 1.06 }, { n: 'heap1', x: 3440, p: 1.1 }, { n: 'strip', x: 3780, p: 1.06 }, { n: 'litter0', x: 4120, p: 1.09, f: true }, { n: 'ropes', x: 4430, p: 1.08 }, { n: 'litter1', x: 5180, p: 1.06, f: true },
];
/** quinte: sagome scure e fuori fuoco, in basso o in alto, mai all'altezza dei visi */
export const FRONT: Put[] = [
  { n: 'fgPlant', x: 560, p: 1.4, y: 1120 }, { n: 'fgDesk', x: 1290, p: 1.45, y: 1212 }, { n: 'fgRail', x: 1990, p: 1.5, y: 1182 }, { n: 'fgCrowd', x: 2700, p: 1.42, y: 1296, id: 'crowd' }, { n: 'fgPlant', x: 3330, p: 1.5, y: 1132, f: true }, { n: 'fgChair', x: 3860, p: 1.42, y: 1222 }, { n: 'fgWorker', x: 4300, p: 1.46, y: 1300, id: 'worker' }, { n: 'fgRail', x: 4860, p: 1.5, y: 1186 },
  { n: 'fgCables', x: 1000, p: 1.35, z: 1.351, v: .1, y: -40 }, { n: 'fgCables', x: 2060, p: 1.4, z: 1.41, v: .1, y: -70, f: true }, { n: 'fgCables', x: 3240, p: 1.35, z: 1.351, v: .1, y: -50 }, { n: 'fgCables', x: 4380, p: 1.4, z: 1.41, v: .1, y: -60, f: true },
];
/** lampade: x e altezza della lampadina; il filo sale oltre il soffitto */
export const LAMPS: [number, number][] = [[690, 330], [1040, 300], [1600, 250], [2230, 300], [2790, 330], [3430, 390], [4480, 360]];
/** luci d'ambiente fra la parete e gli arredi: ogni zona ha il suo colore. [x, y, raggio, colore, forza, schiacciamento] */
export const GLOWS: [number, number, number, number, number, number][] = [
  [300, 560, 430, 0x7f9bd0, .2, 1], [1040, 560, 330, 0xf0c081, .13, 1], [1600, 600, 340, 0x9fd08a, .15, 1], [2050, 560, 360, 0x9fb4e0, .12, 1], [2230, 700, 300, 0xe8a052, .24, 1], [2790, 620, 380, 0x8fb8c8, .12, .8], [3146, 560, 280, 0xd0605a, .16, 1.1],
  [3940, 320, 430, 0xf0b060, .26, .8], [3940, 780, 360, 0xf0a452, .2, .7], [4420, 560, 330, 0x9fb4e0, .12, 1], [4860, 560, 470, 0xffc777, .27, 1],
];
/** … e i bui fra una e l'altra, perché il chiaro si veda */
export const SHADES: [number, number, number, number, number][] = [[-40, 520, 420, .7, 1.4], [850, 420, 260, .42, 1.5], [1270, 640, 240, .4, 1.3], [1960, 760, 220, .34, .8], [2540, 420, 260, .4, 1.5], [3300, 520, 260, .42, 1.4], [3620, 760, 260, .4, .9], [4230, 420, 240, .38, 1.5], [5300, 420, 380, .7, 1.6]];

/** monta l'atrio: i fogli, dal fondo al primo piano, e l'aria fra uno e l'altro (chiara e fredda in fondo, quasi niente da vicino) */
export function atrium(props: Props) {
  const d = new Diorama(props).put(FAR).put(WALL).put(BEHIND).put(STAGE).put(NEAR).put(FRONT).ground('floor', 'under', floorY(.8));
  d.veil(.15, 60, 1020, 0xa4a9bd, [[0, .06], [.75, .36], [1, .36]]); d.mist(.2, 420, 460, 0xc3c8d8, .34, 5); d.veil(.35, 60, 1020, 0xa4a9bd, [[0, .04], [.8, .3], [1, .3]]); d.mist(.36, 520, 380, 0xc9cbd6, .3, -8);
  d.veil(.45, 160, 920, 0x9a9fb4, [[0, 0], [.75, .22], [1, .22]]); d.veil(.65, 380, 480, 0x8f93a8, [[0, 0], [1, .5]]); d.mist(.66, 560, 300, 0xb9bccb, .34, 11); d.mist(.975, 640, 260, 0xb7b3c4, .2, -14); d.mist(1.2, 800, 190, 0x9b97a8, .12, 20);
  // in alto la luce si perde nel buio, in basso ogni zona ha la sua
  d.veil(.861, -330, 700, 0x0b0a10, [[0, .96], [.45, .86], [.7, .42], [1, 0]]); return d.mood(SHADES, GLOWS);
}
