import type { KitDef } from '../../combat/kit';
import { BARDAL } from './bardal';
import { MADSTE } from './madste';
import { SARLUC } from './sarluc';
import { TACMAR } from './tacmar';

/** I kit di tutti. Un personaggio nuovo si aggiunge qui e in roster.ts. */
export const KITS: Record<string, KitDef> = { tacmar: TACMAR, sarluc: SARLUC, bardal: BARDAL, madste: MADSTE };
/** disegni di altri personaggi che un kit usa (gli avatar di CAPFRA) */
export const needs = (id: string): string[] => id === 'capfra' ? Object.keys(KITS).filter(k => k !== 'capfra') : [];
