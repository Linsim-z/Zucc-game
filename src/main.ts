import './fonts.css';
import { game } from './engine/app';
import { progress } from './engine/assets';
import { hero } from './characters/roster';
import { makeSelect } from './scenes/select';

/** Avvio. Parametri utili in sviluppo: ?scene=hub&id=tacmar  ?scene=prova&id=tacmar&foe=stamp (sfida una creatura del Registro)  ?scene=piano1&id=tacmar&room=2 (davanti alla terza stanza; con &foe=stamp,mouse ci arrivano anche loro)  ?skip  ?q=1 (qualità fissa)  ?manual (test) */
const params = new URLSearchParams(location.search), boot = document.getElementById('boot')!, bar = boot.querySelector('i')!;
const keep = (id: string) => { try { localStorage.setItem('up.id', id); } catch { /* memoria non disponibile */ } }, kept = () => { try { return localStorage.getItem('up.id') ?? undefined; } catch { return undefined; } };

const toSelect = (id: string) => game.go(() => makeSelect({ id, onPick: toHub }), 'T', 'Spogliatoio');
const toHub = (id: string) => { keep(id); return game.go(async () => { const { makeHub } = await import('./scenes/hub'); return makeHub({ id, onSwitch: toSelect, onGym: toGym, onFloor: toFloor }); }, 'T', 'Piano terra'); };
const gym = async (id: string, foe?: string) => { const { makeGym } = await import('./scenes/gym'); return makeGym({ id, foe, onSwitch: toSelect, onHub: toHub, onGym: toGym }); };
const toGym = (id: string, foe?: string) => { keep(id); return game.go(() => gym(id, foe), 'F', 'Sala formazione'); };

const floor = async (id: string, from?: number, guests?: string[]) => { const { makeFloor1 } = await import('./scenes/floor1'); return makeFloor1({ id, onHub: toHub, onAgain: toFloor, from, guests }); };
const toFloor = (id: string) => { keep(id); return game.go(() => floor(id), '1', 'Open space'); };

async function start(saved?: { scene?: string; id?: string; foe?: string }) {
  progress.on = () => bar.style.setProperty('--p', `${8 + 92 * progress.done / Math.max(progress.asked, 20)}%`);
  try { if (localStorage.getItem('up.mute')) game.audio.muted = true; } catch { /* memoria non disponibile */ }
  await Promise.all(['500 20px "Barlow Condensed"', 'italic 500 20px "Barlow Condensed"', '700 20px "Barlow Condensed"', '600 20px "Grenze Gotisch"', '400 20px "Covered By Your Grace"'].map(f => document.fonts.load(f, 'Aàèéìòù«»').catch(() => [])));
  await game.init(document.getElementById('game')!, params); game.input.buildTouch(document.getElementById('pad')!);
  const id = hero(params.get('id') ?? saved?.id ?? kept() ?? 'linsim').id, sc = params.get('scene') ?? saved?.scene;
  if (sc === 'hub') { const { makeHub } = await import('./scenes/hub'); game.mount(await makeHub({ id, onSwitch: toSelect, onGym: toGym, onFloor: toFloor })); }
  else if (sc === 'floor1' || sc === 'piano1') game.mount(await floor(id, params.has('room') ? Number(params.get('room')) : undefined, params.get('foe')?.split(',')));
  else if (sc === 'gym' || sc === 'prova') game.mount(await gym(id, params.get('foe') ?? saved?.foe)); else game.mount(await makeSelect({ title: !params.has('skip') && sc !== 'select', id, onPick: toHub }));
  game.scene!.ready?.(); boot.classList.add('off'); setTimeout(() => boot.remove(), 700); if (self === top) game.app.canvas.focus();
}
const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
const fail = (e: unknown) => { console.error(e); bar.remove(); document.getElementById('bootmsg')!.textContent = webgl() ? 'Qualcosa non si è caricato. Ricarica la pagina; se non basta, prova un browser aggiornato.' : "Qui l'accelerazione grafica (WebGL) è spenta e il gioco non può disegnare. Attivala nelle impostazioni del browser oppure provane un altro."; };
// se la pagina pubblicata si aggiorna mentre qualcuno gioca, si riparte dalla stessa scena
const hot = (window as any).claude?.hot;
try { hot?.snapshot?.(() => ({ scene: game.scene?.name, ...(game.scene?.snapshot?.() ?? {}) })); } catch { /* fuori dagli artifact non esiste */ }
if (hot?.ready) hot.ready((d: any) => start(d ?? {}).catch(fail)); else start(hot?.data ?? {}).catch(fail);
(window as any).__game = game;
