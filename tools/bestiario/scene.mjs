/**
 * VISTI DAL VIVO. Otto fotografie prese dal gioco vero, nelle stanze del Piano 1: chi si comanda, chi ha davanti, e che cosa succede fino
 * allo scatto. `act` gira dentro la pagina e riceve: `me` (sposta chi si comanda), `f` (la creatura), `put` (sposta una creatura),
 * `run` (secondi), `wait` (finché), `use` (0…2 abilità, 3 super, 4 attacco base), `jump`. Le posizioni si contano dal centro della stanza.
 * `view` è il ritaglio: [sinistra, alto, larghezza] in unità dello schermo, che è alto 1080; la forma è sempre 16:9.
 *
 *   npm run bestiario -- --scene                 tutte, a schermo intero, in dist-pdf/scene/: per scegliere istante e ritaglio
 *   npm run bestiario -- --scene dino,gemelle    solo queste
 */
import { crew } from './film.mjs';

export const STAGES = {
  dino: { who: 'bardal', room: 2, foe: 'offline', view: [500, 290, 1120], say: 'i cactus si saltano. O si rimandano al mittente',
    act: ({ me, put, f, run, wait, use }) => { me(-330); put(f, 220); run(.8); f.begin('corsa'); wait(() => f.mode === 'strike', 3); run(.42); use(4); run(.2); } },
  stella: { who: 'benmir', room: 0, foe: 'captcha', view: [570, 410, 880], say: 'un, due, tre… Chi balla si è mosso',
    act: ({ me, put, f, run, wait, use }) => { me(-200); put(f, 200); run(.8); f.begin('stella'); wait(() => f.mode === 'strike', 6); run(f.C - .12); use(0); run(.47); } },
  crollo: { who: 'becale', room: 1, foe: 'vending', view: [530, 440, 840], say: 'c’era scritto NON SCUOTERE',
    act: ({ me, put, f, run, wait }) => { me(-250); put(f, 10); run(.8); f.begin('crollo'); wait(() => f.mode === 'strike', 3); run(.18); } },
  gemelle: { who: 'sarluc', room: 1, foe: 'twins', view: [480, 440, 840], say: 'è finito il caffè. Anzi, no',
    act: ({ me, put, f, run, wait, jump }) => { me(240); put(f, -120); run(.7); f.begin('ascensore'); wait(() => f.mode === 'strike', 3); run(.24); jump(); run(.3); } },
  vampiro: { who: 'madste', room: 2, foe: 'vampire', view: [610, 398, 930], say: 'rifiutare un invito, a voce alta',
    act: ({ me, put, f, run, wait, use }) => { me(-300); put(f, 120); run(.8); f.begin('appuntamenti'); wait(() => f.mode === 'strike', 3); run(.5); use(0); run(.35); } },
  assistente: { who: 'cicgiu', room: 2, foe: 'assistant', view: [560, 330, 1040], say: 'ti chiude un’abilità a chiave. Con molto tatto',
    act: ({ me, put, f, run, wait }) => { me(-250); put(f, 160); run(.8); f.begin('nega'); wait(() => f.mode === 'strike', 3); run(.4); } },
  consulente: { who: 'linsim', room: 3, foe: 'consultant', view: [860, 440, 840], say: 'ti stringe la mano. Poi non la molla',
    act: ({ me, put, f, run, wait, s }) => { me(230); put(f, 560); s.me.face(-1); run(.8); f.begin('mano'); wait(() => f.mode === 'strike', 3); run(.1); } },
  scadenza: { who: 'tacmar', room: 3, foe: 'deadline', view: [790, 440, 840], say: 'era fra tre giorni. Adesso è qui',
    act: ({ me, put, f, run, wait }) => { me(560); put(f, 380); run(.8); f.begin('salto'); wait(() => f.mode === 'strike', 4); me(300); run(.29); } },
};

/** quello che gira nella pagina: si libera la stanza finché non arriva l'ospite, poi tocca a `act` */
export const inGame = async ([room, body]) => {
  const g = window.__game, s = g.scene, A = s.A, H = s.rooms.halls[room], tick = n => { for (let i = 0; i < n; i++) { g.tick(1 / 60); if (s.k.hp < 60) s.k.hp = 100; } }, mid = (H.d.l + H.d.r) / 2, real = () => A.foes.filter(f => !f.prop && f.alive);
  tick(30); s.me.setPos(mid - 330, 880); s.me.face(1); for (let i = 0; i < 900 && H.wave < H.d.waves.length - 1; i++) { for (const f of real()) A.hit(f, { dmg: 999, x: s.me.x, raw: true }); tick(2); if (i % 20 === 0) await new Promise(r => setTimeout(r)); }
  const wait = (f, max = 4) => { for (let i = 0; i < max * 60 && !f(); i++) tick(1); }; wait(() => real().length > 0 && real().every(f => !f.coming), 8); tick(30);
  const f = real().sort((a, b) => b.max - a.max)[0], run = t => tick(Math.round(t * 60)), I = {
    f, s, run, wait, me: x => { s.me.setPos(mid + x, 880); s.me.face(f.x < s.me.x ? -1 : 1); }, put: (f, x) => { f.x = mid + x; f.vx = 0; f.wait = 9; f.dir = Math.sign(s.me.x - f.x) || 1; },
    use: i => { s.k.cds.fill(0); s.me.face(Math.sign(f.x - s.me.x) || 1); s.k.press(i); }, jump: () => { s.me.vy = -1150; s.me.grounded = false; },
  };
  (0, eval)('(' + body + ')')(I); g.app.render();
};

/** fotografa le scene chieste, senza scritte dell'interfaccia: torna { nome: JPEG } del ritaglio, `k` pixel per unità; con `whole` lo schermo intero */
export async function stages(S, names, { k = 1.2, whole = false } = {}) {
  const out = {}; await crew(names, async n => {
    const q = STAGES[n]; if (!q) throw new Error('scena sconosciuta'); const p = await S.browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: whole ? .5 : k }); p.on('pageerror', e => console.error(n, String(e).slice(0, 300)));
    await p.addInitScript(() => { let s = 11; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
    await p.goto(`${S.base}?scene=piano1&id=${q.who}&room=${q.room}&foe=${q.foe}&manual`); await p.waitForFunction(() => window.__game?.scene?.rooms, null, { timeout: 40000 }); await p.evaluate(() => { const s = window.__game.scene; s.hud.visible = false; s.nudge.c.renderable = false; });
    await p.evaluate(inGame, [q.room, String(q.act)]); const [x, y, w] = q.view; out[n] = await p.screenshot({ type: 'jpeg', quality: 92, ...(whole ? {} : { clip: { x, y, width: w, height: w * 9 / 16 } }) }); await p.close();
  }, 3); return out;
}
