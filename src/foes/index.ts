import type { Arena } from '../combat/arena';
import type { Foe } from '../combat/foe';
import { Numb } from './numb';

/** chi abita i piani, per nome (gli stessi nomi del Registro) */
export const FOES: Record<string, (A: Arena, x: number, i?: number) => Foe> = {
  numb: (A, x, i = 0) => new Numb(A, x, { look: i }),
};
