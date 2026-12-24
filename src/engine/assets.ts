import { ImageSource, Texture } from 'pixi.js';
import type { AtlasDef } from '../rig/rig';

/**
 * Carica un'immagine come texture (con mipmap resta nitida anche in piccolo).
 * Passa da fetch + blob: così WebGL accetta l'immagine anche quando la pagina gira in un riquadro isolato.
 */
const cache = new Map<string, Promise<Texture>>();
/** quante immagini chieste e quante arrivate, per la barra di caricamento */
export const progress = { asked: 0, done: 0, on: () => {} };
const decode = (src: string, cors = false) => new Promise<HTMLImageElement>((ok, ko) => { const im = new Image(); if (cors) im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = () => ko(new Error(`Immagine non trovata: ${src}`)); im.src = src; });
async function fetchImage(url: string) {
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); const o = URL.createObjectURL(await r.blob()); try { return await decode(o); } finally { URL.revokeObjectURL(o); } }
    catch { if (i === 1) try { return await decode(url, true); } catch { /* ultimo tentativo qui sotto */ } await new Promise(k => setTimeout(k, 250 * (i + 1))); }
  }
  throw new Error(`Immagine non trovata: ${url}`);
}
export function loadTexture(url: string, opts: { mip?: boolean; repeat?: boolean } = {}): Promise<Texture> {
  let p = cache.get(url);
  if (!p) {
    progress.asked++;
    p = fetchImage(url).then(im => {
      const source = new ImageSource({ resource: im, autoGenerateMipmaps: opts.mip ?? false, scaleMode: 'linear', addressMode: opts.repeat ? 'repeat' : 'clamp-to-edge', alphaMode: 'premultiply-alpha-on-upload' });
      source.style.mipmapFilter = 'linear'; if (opts.mip) source.style.maxAnisotropy = 4; progress.done++; progress.on(); return new Texture({ source });
    });
    p.catch(() => cache.delete(url)); cache.set(url, p);
  }
  return p;
}
/** libera un'immagine grande che non serve più (le pagine lontane del registro) */
export function dropTexture(url: string) { const p = cache.get(url); cache.delete(url); p?.then(t => t.destroy(true)).catch(() => {}); }

const atlasFiles = import.meta.glob<AtlasDef>('../characters/atlas/*.json', { eager: true, import: 'default' });
export const ATLAS: Record<string, AtlasDef> = Object.fromEntries(Object.entries(atlasFiles).map(([k, v]) => [k.split('/').pop()!.replace('.json', ''), v]));

/**
 * Disegno e misure di un personaggio devono essere della stessa versione, altrimenti i pezzi si mescolano. Per questo
 * le immagini stanno accanto ai .json: nella build ricevono un nome con l'impronta del contenuto, e chi ha già giocato
 * non si ritrova quelle vecchie rimaste in memoria nel browser.
 */
const atlasImages = import.meta.glob<string>('../characters/atlas/*.webp', { eager: true, query: '?url', import: 'default' });
const drawn = new Map<string, Texture>();
export const characterTexture = async (id: string) => { const t = await loadTexture(atlasImages[`../characters/atlas/${id}.webp`], { mip: true }); drawn.set(id, t); return t; };
/** disegno già caricato (per i doppi delle abilità) */
export const characterTextureNow = (id: string) => { const t = drawn.get(id); if (!t) throw new Error(`Il disegno di ${id} non è ancora caricato`); return t; };
