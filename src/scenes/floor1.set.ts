import { Diorama, Props, Put, floorY } from '../fx/diorama';
import LAY from './floor1.layout.json';

/**
 * SCENOGRAFIA DEL PIANO 1, dal fondo al primo piano: un open space grande come una cattedrale.
 * Stesse regole di hub.set.ts: si aggiunge una riga, si sposta un numero, si vede subito. I pezzi li disegnano
 * tools/art/kit/nave.mjs (il fondo) e tools/art/kit/openspace.mjs (muri, arredi, cancelli, primo piano).
 *
 * Le x sono sempre quelle del mondo: a p = .8 un muro largo 640 ne copre 800.
 */
const G = LAY.ground, WY = floorY(.8), K = LAY.kanban;
/** `n` copie a passo costante sul foglio (non nel mondo): così i pezzi che si ripetono combaciano */
const row = (n: number, p: number, u0: number, step: number, f: (i: number, x: number) => Put): Put[] => Array.from({ length: n }, (_, i) => ({ p, ...f(i, (u0 + i * step) / p) }));
const U = LAY.roses[0] * .24, isRose = (x: number) => LAY.roses.some(r => Math.abs(r - x) < 900);

/** navata: campate, il rosone che carica, i banchi, i pilastri di schedari */
export const FAR: Put[] = [
  ...row(8, .24, U - 2 * 773, 773, (i, x) => ({ n: isRose(x) ? 'farRose' : `farBay${i % 2}`, x })),
  ...row(11, .4, -200, 900, (i, x) => ({ n: `pews${i % 2}`, x })), ...row(18, .55, LAY.roses[0] * .55 - 1550, 620, (i, x) => ({ n: `cabPier${i % 2}`, x })),
];
/** chi sta ancora lavorando: uno stallo ogni tanto, con le spalle di chi ci siede */
export const DESKS = [1500, 2230, 2960, 3700, 4500, 5200, 6560, 8330, 9000, 10180, 10900, 11640, 12250, 12990, 13760, 14900, 16700, 17250];
export const CHOIR: Put[] = [
  ...DESKS.map((x, i): Put => ({ n: `stall${i % 3}`, x, p: .68, id: `stall${i}` })), ...DESKS.map((x, i): Put => ({ n: `back${(i * 3 + 1) % 4}`, x: x + (i % 2 ? 26 : -18), p: .685, id: `back${i}` })),
  { n: 'pipes', x: LAY.organ, p: .74 }, { n: 'tube', x: LAY.organ - 560, y: 214, p: .74, z: .739 }, { n: 'tube', x: LAY.organ + 560, y: 214, p: .74, z: .739 }, { n: 'tube', x: LAY.organ - 1004, y: 214, p: .74, z: .739 }, { n: 'tube', x: LAY.organ + 1004, y: 214, p: .74, z: .739 },
];
/** pareti e divisori, uno accanto all'altro: dove c'è la balaustra bassa si vede la navata */
export const WALLS: Put[] = [
  { n: 'solid2', x: 70 }, { n: 'solid0', x: 870 }, { n: 'rail0', x: 2670 }, { n: 'panel0', x: 3470 }, { n: 'solid1', x: 4270 }, { n: 'panel1', x: 5070 }, { n: 'rail1', x: 5870 }, { n: 'breakWall', x: 7895 },
  { n: 'panel2', x: 8920 }, { n: 'rail0', x: 9720 }, { n: 'panel3', x: 10520 }, { n: 'rail1', x: 12320 }, { n: 'panel2', x: 13120 }, { n: 'meetGlass', x: 14682 }, { n: 'meetWall', x: 15820 }, { n: 'meetGlass', x: 16958 }, { n: 'solid3', x: 17808 }, { n: 'solid2', x: 18608 },
  ...LAY.portals.map((x): Put => ({ n: 'portal', x })),
].map(o => ({ p: .8, y: WY, k: 1, ...o }));
/** pilastri davanti alle giunte fra una parete e l'altra: 0 spoglio, 1 con la candela (la luce la mette floor1.life.ts), 2 con il cartello */
export const PILLARS: [x: number, k: number][] = [[470, 1], [1262, 0], [2278, 1], [3870, 2], [4670, 1], [6270, 0], [7278, 1], [8520, 0], [10920, 1], [11928, 0], [13512, 2], [14524, 1], [17118, 0]];
WALLS.push(...PILLARS.map(([x, k]): Put => ({ n: `pillar${k}`, x, p: .82 })));
/** dietro a chi cammina: quello che pende e quello che nessuno ha portato via */
export const BEHIND: Put[] = [
  { n: 'kanban', x: K, p: .86 }, ...LAY.neon.map((x): Put => ({ n: 'neon', x, y: 176, p: .92 })),
  { n: 'gonfalon0', x: 3075, y: 44, p: .9, sway: .035 }, { n: 'gonfalon1', x: 5400, y: 26, p: .9, sway: .035 }, { n: 'gonfalon2', x: 8480, y: 40, p: .9, sway: .035 }, { n: 'gonfalon1', x: 10500, y: 30, p: .9, sway: .035 }, { n: 'gonfalon0', x: 12180, y: 44, p: .9, sway: .035 },
  { n: 'coatstand', x: 820, p: .95, sway: .02 }, { n: 'copier', x: 2510, p: .955 }, { n: 'heap1', x: 2800, p: .95 }, { n: 'boxes', x: 4240, p: .95 }, { n: 'heap0', x: 4590, p: .95 }, { n: 'trolley', x: 6480, p: .95, f: true }, { n: 'cooler', x: 6960, p: .95 }, { n: 'pot', x: 8456, p: .955 }, { n: 'ficus', x: 8456, y: floorY(.955) - 70, p: .955, sway: .06 },
  { n: 'heap1', x: 8800, p: .95, f: true }, { n: 'boxes', x: 10560, p: .95 }, { n: 'coatstand', x: 11160, p: .95, sway: .02 }, { n: 'copier', x: 11530, p: .955 }, { n: 'heap0', x: 12780, p: .95 }, { n: 'trolley', x: 13720, p: .95 }, { n: 'hang', x: 12470, y: 256, p: .94, sway: .02 }, { n: 'coatstand', x: 14390, p: .95, f: true, sway: .02 }, { n: 'boxes', x: 17480, p: .95 }, { n: 'pot', x: 17700, p: .955 }, { n: 'ficus', x: 17700, y: floorY(.955) - 70, p: .955, f: true, sway: .06 },
];
/** sul piano di gioco: i ripiani sono in floor1.layout.json, le altezze in STEPS */
export const STAGE: Put[] = [
  { n: 'endWall', x: 74, f: true, y: G, tint: 0x9fb4b6 }, { n: 'endWall', x: LAY.width - 70, y: G, tint: 0x9fb4b6 }, ...LAY.desks.map(([x, k]): Put => ({ n: `desk${k}`, x })), ...LAY.cabs.map(([x, k]): Put => ({ n: `cabs${k}`, x })), ...LAY.racks.map((x): Put => ({ n: 'rack', x })), { n: 'coffee', x: LAY.coffee }, ...LAY.tables.map((x): Put => ({ n: 'high', x, p: .985 })),
];
export const STEPS = { desk: 118, cabs: 236, rack: 368 } as const;
/** davanti a chi cammina: roba per terra */
export const NEAR: Put[] = [
  { n: 'litter0', x: 1240, p: 1.06 }, { n: 'bin', x: 3700, p: 1.05 }, { n: 'litter1', x: 2900, p: 1.07 }, { n: 'strip', x: 4260, p: 1.06 }, { n: 'litter2', x: 5520, p: 1.05 }, { n: 'heap0', x: 6300, p: 1.09 }, { n: 'wetsign', x: 7420, p: 1.08 }, { n: 'litter0', x: 8250, p: 1.06, f: true }, { n: 'litter2', x: 9350, p: 1.06 }, { n: 'bin', x: 9950, p: 1.07 }, { n: 'litter1', x: 10640, p: 1.05, f: true },
  { n: 'litter0', x: 11980, p: 1.07 }, { n: 'heap1', x: 13280, p: 1.09 }, { n: 'strip', x: 14010, p: 1.05 }, { n: 'litter2', x: 15240, p: 1.06 }, { n: 'litter1', x: 16540, p: 1.07 }, { n: 'bin', x: 17330, p: 1.06 },
];
/** quinte: sagome scure e fuori fuoco, in basso o in alto, mai all'altezza dei visi */
export const FRONT: Put[] = [
  { n: 'fgPile', x: 1060, p: 1.42, y: 1296 }, { n: 'fgPanel', x: 2620, p: 1.45, y: 1290 }, { n: 'fgCrt', x: 3960, p: 1.42, y: 1240 }, { n: 'fgPlant', x: 4900, p: 1.5, y: 1136 }, { n: 'fgPanel', x: 6120, p: 1.45, y: 1296 }, { n: 'fgChair', x: 7120, p: 1.42, y: 1226 }, { n: 'fgPlant', x: 8400, p: 1.4, y: 1130, f: true }, { n: 'fgCrt', x: 9560, p: 1.42, y: 1250, f: true },
  { n: 'fgPile', x: 10800, p: 1.45, y: 1300 }, { n: 'fgPanel', x: 12180, p: 1.45, y: 1290 }, { n: 'fgCrt', x: 13350, p: 1.42, y: 1244 }, { n: 'fgCrowd', x: 15150, p: 1.46, y: 1322, id: 'crowd0' }, { n: 'fgCrowd', x: 16480, p: 1.46, y: 1326, f: true, id: 'crowd1' }, { n: 'fgPlant', x: 17520, p: 1.5, y: 1140 },
  ...[2450, 5450, 8500, 11980, 13900, 17300].map((x, i): Put => ({ n: 'fgCables', x, p: 1.35, z: 1.351, v: .1, y: i % 3 ? -46 : -88, f: i % 2 === 0 })),
];
/** luci d'ambiente fra la parete e gli arredi: ogni zona ha il suo colore. [x, y, raggio, colore, forza, schiacciamento] */
export const GLOWS: number[][] = [
  [400, 620, 520, 0xffc777, .3, 1], [870, 520, 420, 0xf0b070, .16, 1], [1770, 620, 420, 0x9fd0cf, .2, 1.2], [2900, 480, 760, 0xf0b468, .22, .8], [3500, 600, 420, 0x9fd6d0, .12, 1], [4400, 560, 380, 0x7fc9a8, .12, 1], [5870, 470, 620, 0x7fb4f0, .26, .9],
  [6900, 640, 420, 0xf0a052, .2, 1], [7600, 560, 700, 0xffc27a, .34, .8], [8300, 640, 380, 0xffd08a, .14, 1], [9390, 500, 560, 0xe8cf7a, .26, .9], [10300, 560, 460, 0xd89a8a, .16, 1], [11420, 640, 420, 0xe0705a, .24, 1.1], [12100, 520, 620, 0xe0684e, .24, .9], [12960, 520, 560, 0xe0785a, .22, .9], [13800, 420, 420, 0xf0c081, .12, 1],
  [15820, 480, 720, 0xd6f0dc, .26, .8], [14682, 520, 420, 0x9fd0cf, .14, 1], [16958, 520, 420, 0x9fd0cf, .14, 1], [18040, 620, 560, 0xffc777, .34, 1],
];
/** … e i bui fra una e l'altra, perché il chiaro si veda. [x, y, raggio, forza, schiacciamento] */
export const SHADES: number[][] = [[-60, 520, 420, .7, 1.4], [1290, 420, 260, .5, 1.6], [2230, 520, 220, .3, 1.5], [4060, 420, 260, .4, 1.5], [4660, 700, 220, .3, 1], [6320, 440, 260, .4, 1.5], [8560, 420, 280, .45, 1.5], [10060, 700, 260, .3, 1], [10930, 420, 260, .42, 1.5], [11900, 700, 240, .32, 1], [13460, 420, 280, .45, 1.5], [14330, 640, 300, .45, 1.4], [15180, 780, 260, .34, .8], [16480, 780, 260, .34, .8], [17420, 420, 300, .5, 1.5], [18460, 520, 380, .7, 1.5]];

/** monta il piano: i fogli e l'aria fra uno e l'altro (petrolio chiaro in fondo, quasi niente da vicino) */
export function openspace(props: Props) {
  const d = new Diorama(props).put(FAR).put(CHOIR).put(WALLS).put(BEHIND).put(STAGE).put(NEAR).put(FRONT).ground('floor', 'under', floorY(.8));
  d.veil(.3, 40, 1040, 0x9dbcbf, [[0, .05], [.7, .34], [1, .36]]); d.mist(.31, 400, 420, 0xb9d2d2, .3, 5); d.veil(.41, 80, 1000, 0x8fb0b4, [[0, .02], [.8, .26], [1, .28]]); d.mist(.42, 500, 320, 0xb4cccc, .3, -8);
  d.veil(.56, 160, 920, 0x7f9fa5, [[0, 0], [.75, .2], [1, .24]]); d.mist(.57, 560, 260, 0xa8c2c4, .3, 11); d.veil(.7, 400, 480, 0x6f8f96, [[0, 0], [1, .34]]); d.mist(.75, 610, 240, 0x9db6ba, .24, -12); d.mist(.975, 660, 250, 0xa9bcbc, .15, 14); d.mist(1.2, 810, 190, 0x86999c, .11, -20);
  // in alto la luce si perde nel buio, in basso ogni zona ha la sua
  d.veil(.861, -330, 640, 0x0a0d10, [[0, .96], [.45, .84], [.7, .38], [1, 0]]); return d.mood(SHADES, GLOWS);
}
