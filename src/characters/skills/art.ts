import { Container, Rectangle, Sprite, Texture } from 'pixi.js';
import { loadTexture } from '../../engine/assets';
import META from './art.generated.json';

/** Pezzi dipinti delle abilità (tools/art/build_skills.mjs): un foglio per personaggio, caricato solo quando serve. */
type Frame = number[];                          // x, y, larghezza, altezza, ax, ay, scala
const SHEETS = META as unknown as Record<string, Record<string, Frame>>;
const cut = new Map<string, Texture>();

export const hasArt = (id: string) => id in SHEETS;
export async function loadArt(id: string) {
  if (!SHEETS[id]) return; const t = await loadTexture(`./assets/skills/${id}.webp`, { mip: true });
  for (const [n, [x, y, w, h]] of Object.entries(SHEETS[id])) if (!cut.has(`${id}/${n}`)) cut.set(`${id}/${n}`, new Texture({ source: t.source, frame: new Rectangle(x, y, w, h) }));
}
/** pezzo pronto da appoggiare: la sua origine è il punto scelto nel disegno, le misure sono in unità di gioco */
export function piece(sheet: string, name: string, k = 1): Sprite {
  const f = SHEETS[sheet]?.[name], t = cut.get(`${sheet}/${name}`); if (!f || !t) throw new Error(`Manca il pezzo ${sheet}/${name}`);
  const s = new Sprite(t); s.anchor.set(f[4] / f[2], f[5] / f[3]); s.scale.set(k / f[6]); return s;
}
/** cambia il disegno di un pezzo tenendo posizione e scala */
export function swap(s: Sprite, sheet: string, name: string, k = 1) { const f = SHEETS[sheet][name]; s.texture = cut.get(`${sheet}/${name}`)!; s.anchor.set(f[4] / f[2], f[5] / f[3]); s.scale.set(k / f[6]); }
export const group = (...c: Container[]) => { const g = new Container(); g.addChild(...c); return g; };
