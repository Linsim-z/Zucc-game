import type { KitDef } from '../../combat/kit';
import { ROSTER } from '../roster';
import { BARDAL } from './bardal';
import { BENMIR } from './benmir';
import { CAPFRA } from './capfra';
import { BECALE } from './becale';
import { CICGIU } from './cicgiu';
import { FRAIVA } from './fraiva';
import { LINSIM } from './linsim';
import { MADSTE } from './madste';
import { SARLUC } from './sarluc';
import { TACMAR } from './tacmar';

/** I kit di tutti. Un personaggio nuovo si aggiunge qui e in roster.ts. */
export const KITS: Record<string, KitDef> = { tacmar: TACMAR, sarluc: SARLUC, bardal: BARDAL, madste: MADSTE, capfra: CAPFRA, cicgiu: CICGIU, linsim: LINSIM, becale: BECALE, benmir: BENMIR, fraiva: FRAIVA };
/** disegni di altri personaggi che un kit usa (gli avatar di CAPFRA) */
export const needs = (id: string): string[] => id === 'capfra' ? ROSTER.map(h => h.id).filter(k => k !== id) : [];
