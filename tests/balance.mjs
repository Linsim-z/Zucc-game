/**
 * BILANCIAMENTO — un giocatore automatico usa i dieci personaggi contro i bersagli della sala formazione, sempre
 * nello stesso modo, e misura quanto rendono. Da lanciare dopo ogni ritocco ai numeri delle abilità.
 *
 *   npm run build && npm run balance                 tutti, meno di un minuto
 *   npm run balance -- linsim,tacmar                 solo questi (il «valore» si confronta con chi c'è nella tabella)
 *   npm run balance -- colpo                         l'attacco base: da solo, e insieme alle abilità
 *   npm run balance -- lunghi                        scontri di 80 secondi con la super, e trenta secondi sotto tiro
 *   npm run balance -- piano                         le cinque stanze del Piano 1 contro chi si muove davvero: secondi e
 *                                                    Pazienza persa. Con `esordiente` o `esperto` cambia chi gioca, con un
 *                                                    numero cambia il caso (per esempio: piano esordiente 7)
 *
 *   npm run balance -- creature                      le sfide della sala formazione: ogni creatura viva contro tre personaggi
 *                                                    (uno da vicino, uno da lontano, uno veloce): secondi e Pazienza persa.
 *                                                    Si può dire quali: creature stamp,vampire
 *
 * Come si legge: «uno» e «tre» sono i danni al secondo contro uno e tre bersagli, senza super; «controllo» è la parte
 * di tempo in cui i bersagli non possono fare niente; «valore» mette insieme danni e controllo, rispetto alla media.
 * Obiettivo: ogni valore fra −15% e +15%. Il giocatore automatico tiene la distanza giusta, para se sa parare e non
 * sbaglia mai il tempo di BENMIR: è un confronto alla pari, non una previsione di come giocano le persone.
 */
import { readFileSync } from 'node:fs';
import { HEROES, URL0, close, fair } from './page.mjs';
import { play } from './player.mjs';

/** distanza a cui ciascuno vuole stare dal bersaglio */
const RANGE = { tacmar: 120, sarluc: 430, bardal: 330, madste: 260, capfra: 300, cicgiu: 170, linsim: 260, becale: 130, benmir: 150, fraiva: 170 };
/** e quella da cui usa l'attacco base: chi ha un fendente sta addosso, chi ha un proiettile resta lontano */
const CLOSE = 112, AWAY = 330, FAR = ['bardal', 'madste', 'capfra', 'cicgiu', 'linsim'];
const args = process.argv.slice(2), long = args.includes('lunghi'), bash = args.includes('colpo'), floor = args.includes('piano'), zoo = args.indexOf('creature'), named = args.find(a => HEROES.includes(a.split(',')[0]))?.split(',') ?? HEROES, ids = HEROES.filter(h => named.includes(h));
if (!ids.length) { console.error('Personaggi: ' + HEROES.join(', ')); await close(2); }

/** gira dentro alla pagina: `n` bersagli per `sec` secondi; `seed` fissa il caso, così due misure uguali danno lo stesso numero */
async function fight({ n, sec, range, seed, ult, shoot, bash, mix }) {
  const g = window.__game, s = g.scene, k = s.k, A = s.A, m = s.me, down = {}, id = k.def.id; let q = seed; Math.random = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const key = (c, on) => { if (!!down[c] !== on) { down[c] = on; window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c, bubbles: true })); } };
  Object.defineProperty(g.audio, 'beatT', { get: () => null }); for (let i = 0; i < 30; i++) g.tick(1 / 60);      // il ritmo segue il tempo del gioco, non quello vero
  const homes = n === 1 ? [1600] : [1500, 1650, 1800]; A.foes.splice(n).forEach(f => { f.view.visible = false; }); A.foes.forEach((f, i) => { f.home = f.x = homes[i]; f.kind = 'fight'; }); A.foesFight = !!shoot; m.setPos(1200, A.G);
  const HELD = ['stun', 'sleep', 'mute', 'dance', 'hang', 'flat', 'drunk', 'lure', 'split', 'grab'], N = sec * 60, d0 = A.dealt; let ctl = 0, lost = 0, heal = 0, hp = k.hp;
  for (let t = 0; t < N; t++) {
    for (const f of A.foes) f.hp = 5e4; if (!ult) k.cds[3] = 99;
    const near = A.near(m.x, 3000)[0], d = near ? near.x - m.x : 0, dir = Math.sign(d) || 1, gap = Math.abs(d) - range;
    key('ArrowRight', !k.cast && !!near && (gap > 40 && dir > 0 || gap < -60 && dir < 0)); key('ArrowLeft', !k.cast && !!near && (gap > 40 && dir < 0 || gap < -60 && dir > 0)); if (!k.cast && Math.abs(gap) <= 60 && m.facing !== dir) m.face(dir);
    const parry = { tacmar: 1, cicgiu: 0, bardal: 1 }[id]; if (parry !== undefined && !k.cast && k.ready(parry) && A.shots.some(o => !o.mine && Math.hypot(o.x - m.x, o.y - m.y + 110) < 170 && Math.sign(o.vx) === Math.sign(m.x - o.x))) k.press(parry);
    const i = bash && !mix ? -1 : k.def.plan?.(k) ?? -1; if (i >= 0 && (!k.cast || k.cast.i === 4) && (i < 3 || ult)) k.press(i); else if (bash && near && Math.abs(d) < range + 40) { if (!k.cast && m.facing !== dir) m.face(dir); k.press(4); } g.tick(1 / 60);
    for (const f of A.foes) if (f.held || f.y < A.G - 30 || HELD.some(c => f.has(c))) ctl++;
    if (k.hp < hp - .01) lost += hp - k.hp; else if (k.hp > hp) heal += k.hp - hp; hp = k.hp; if (hp < 30) hp = k.hp = 100; if (t % 120 === 0) await null;
  }
  return { dps: (A.dealt - d0) / sec, ctl: ctl / N / n, lost: lost / sec * 60, heal: heal / sec * 60 };
}

/** quanto è brava la persona che si imita: vedi tests/player.mjs */
const WHO = { esordiente: { dodge: .35, haste: 1.1, lost: .45 }, medio: { dodge: .6, haste: .35, lost: .25 }, esperto: { dodge: .85, haste: .2, lost: .1 } };
if (floor) {
  const who = Object.keys(WHO).find(k => args.includes(k)) ?? 'medio', seed = Number(args.find(a => /^\d+$/.test(a)) ?? 3), t0 = Date.now(), R = Object.fromEntries(ids.map(id => [id, []])), jobs = [4, 3, 2, 1, 0].flatMap(room => ids.map(id => ({ id, room })));
  const work = async () => { for (let j; (j = jobs.shift());) { const page = await fair({ width: 640, height: 360 }, seed); page.on('pageerror', e => console.log(j.id, 'errore:', e.message)); await page.goto(`${URL0}?scene=piano1&room=${j.room}&id=${j.id}&manual&q=.25`); await page.waitForFunction(() => window.__game?.scene?.name === 'floor1', null, { timeout: 40000 }); const r = await page.evaluate(play, { ...WHO[who], room: j.room, god: true, seed, sec: 150 }); R[j.id][j.room] = { ...r.rooms[j.room], ok: r.info.halls[j.room] === 'free' }; await page.close(); } };
  await Promise.all(Array.from({ length: 4 }, work)); const T = id => R[id].reduce((a, r) => a + r.t, 0), L = id => R[id].reduce((a, r) => a + r.lost, 0), avg = f => ids.reduce((a, id) => a + f(id), 0) / ids.length, mt = avg(T), ml = avg(L);
  console.log(`\nPiano 1, ${who} (caso ${seed}): secondi e Pazienza persa in ogni stanza\n${'personaggio'.padEnd(12)}${['posta', 'arrivo', 'da fare', 'priorità', 'riunione'].map(n => n.padStart(13)).join('')}${'tempo'.padStart(13)}${'persa'.padStart(8)}`);
  for (const id of ids) { const r = T(id) / mt - 1; console.log(id.toUpperCase().padEnd(12) + R[id].map(o => `${o.t.toFixed(0)} s −${o.lost}${o.ok ? '' : '!'}`.padStart(13)).join('') + `${T(id).toFixed(0)} (${r >= 0 ? '+' : '−'}${Math.round(Math.abs(r) * 100)}%)`.padStart(13) + String(L(id)).padStart(8)); }
  console.log(`${'media'.padEnd(12)}${[0, 1, 2, 3, 4].map(i => `${avg(id => R[id][i].t).toFixed(0)} s −${avg(id => R[id][i].lost).toFixed(0)}`.padStart(13)).join('')}${mt.toFixed(0).padStart(13)}${ml.toFixed(0).padStart(8)}\n(${((Date.now() - t0) / 1000).toFixed(0)} s)`); await close(0);
}

if (zoo >= 0) {
  // chi si può affrontare, letto dal Registro: chi ha una pagina viva
  const text = readFileSync(new URL('../src/ui/registry.text.ts', import.meta.url), 'utf8'), all = [...text.matchAll(/id: '(\w+)', name: '((?:[^'\\]|\\.)+)'/g)].map(m => ({ id: m[1], name: m[2] })), acts = readFileSync(new URL('../src/ui/live.acts.ts', import.meta.url), 'utf8'), live = all.filter(e => new RegExp(`^  \\*${e.id}\\(S`, 'm').test(acts)), pick = args.find(a => a.split(',').every(k => live.some(e => e.id === k)))?.split(','), list = live.filter(e => !pick || pick.includes(e.id)), who = Object.keys(WHO).find(k => args.includes(k)) ?? 'medio', trio = named.length < HEROES.length ? ids : ['tacmar', 'madste', 'benmir'], seed = Number(args.find(a => /^\d+$/.test(a)) ?? 3), t0 = Date.now(), R = {}, jobs = list.flatMap(e => trio.map(id => ({ e, id })));
  const work = async () => { for (let j; (j = jobs.shift());) { const page = await fair({ width: 480, height: 270 }, seed); page.on('pageerror', e => console.log(j.e.id, 'errore:', e.message)); await page.goto(`${URL0}?scene=prova&id=${j.id}&foe=${j.e.id}&manual&q=.25`); await page.waitForFunction(() => window.__game?.scene?.k, null, { timeout: 40000 }); const alfa = await page.evaluate(() => window.__game.scene.A.foes.some(f => f.alfa)), r = await page.evaluate(play, { ...WHO[who], god: true, seed, sec: 100 }); (R[j.e.id] ??= { alfa, r: {} }).r[j.id] = { ...(r.rooms[0] ?? { t: 0, lost: 0 }), won: r.won }; R[j.e.id].alfa ||= alfa; await page.close(); } };
  await Promise.all(Array.from({ length: 4 }, work)); const avg = (L, f) => L.reduce((a, e) => a + trio.reduce((b, id) => b + f(R[e.id].r[id]), 0) / trio.length, 0) / (L.length || 1);
  console.log(`\nLe sfide, ${who} (caso ${seed}): secondi e Pazienza persa\n${'creatura'.padEnd(30)}${trio.map(id => id.toUpperCase().padStart(14)).join('')}${'media'.padStart(14)}`); const cell = o => `${o.t.toFixed(0)} s −${Math.round(o.lost)}${o.won ? '' : '!'}`.padStart(14);
  for (const e of [...list.filter(e => !R[e.id].alfa), ...list.filter(e => R[e.id].alfa)]) console.log(((R[e.id].alfa ? 'α ' : '  ') + e.name).padEnd(30) + trio.map(id => cell(R[e.id].r[id])).join('') + cell({ t: avg([e], r => r.t), lost: avg([e], r => r.lost), won: true }));
  for (const [n, L] of [['base', list.filter(e => !R[e.id].alfa)], ['alfa', list.filter(e => R[e.id].alfa)]]) if (L.length) console.log(`media ${n}: ${avg(L, r => r.t).toFixed(0)} s, −${avg(L, r => r.lost).toFixed(0)}`); console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`); await close(0);
}

const CASES = bash ? { solo: { n: 1, sec: 20, bash: true, seeds: [2] }, gruppo: { n: 3, sec: 20, bash: true, seeds: [2] }, insieme: { n: 1, sec: 30, bash: true, mix: true, seeds: [2, 7] }, folla: { n: 3, sec: 25, bash: true, mix: true, seeds: [2, 7] } } : long ? { lungo: { n: 3, sec: 80, ult: true, seeds: [2, 7] }, tiro: { n: 3, sec: 30, shoot: true, seeds: [2, 7] } } : { uno: { n: 1, sec: 30, seeds: [2, 7] }, tre: { n: 3, sec: 30, seeds: [2, 7, 11] } };
const t0 = Date.now(), R = Object.fromEntries(ids.map(id => [id, {}])), jobs = ids.flatMap(id => Object.entries(CASES).flatMap(([c, { seeds, ...o }]) => seeds.map(seed => ({ id, c, o: { ...o, seed, range: !o.bash ? RANGE[id] : !FAR.includes(id) ? CLOSE : o.mix ? RANGE[id] : AWAY } }))));
const worker = async () => { for (let j; (j = jobs.shift());) { const page = await fair({ width: 640, height: 360 }, j.o.seed); page.on('pageerror', e => console.log(j.id, 'errore:', e.message)); await page.goto(`${URL0}?scene=prova&id=${j.id}&manual&q=.25`); await page.waitForFunction(() => window.__game?.scene?.k, null, { timeout: 40000 }); (R[j.id][j.c] ??= []).push(await page.evaluate(fight, j.o)); await page.close(); } };
await Promise.all(Array.from({ length: 4 }, worker));

const mean = (id, c, f) => R[id][c].reduce((a, r) => a + r[f], 0) / R[id][c].length, avg = f => ids.reduce((a, id) => a + f(id), 0) / ids.length, pad = (v, n = 7) => String(v).padStart(n), pc = v => Math.round(v * 100) + '%';
if (bash) {
  const C = ['solo', 'gruppo', 'insieme', 'folla'], m = Object.fromEntries(C.map(c => [c, avg(id => mean(id, c, 'dps'))])), ctl = id => (mean(id, 'insieme', 'ctl') + mean(id, 'folla', 'ctl')) / 2, mc = avg(ctl), V = id => .5 * mean(id, 'insieme', 'dps') / m.insieme + .5 * mean(id, 'folla', 'dps') / m.folla + .5 * (ctl(id) - mc), mv = avg(V), far = [];
  console.log(`\n${''.padEnd(12)}${'solo attacco base'.padStart(28)}${'attacco base e abilità'.padStart(30)}\n${'personaggio'.padEnd(12)}${pad('uno', 14)}${pad('tre', 14)}${pad('uno')}${pad('tre')}${pad('controllo', 14)}${pad('valore', 9)}`);
  for (const id of ids) { const v = V(id) / mv - 1; console.log(id.toUpperCase().padEnd(12) + ['solo', 'gruppo'].map(c => { const v = mean(id, c, 'dps'), r = v / m[c] - 1; far.push(r); return pad(`${v.toFixed(1)} (${r >= 0 ? '+' : '−'}${pc(Math.abs(r))})`, 14); }).join('') + pad(mean(id, 'insieme', 'dps').toFixed(1)) + pad(mean(id, 'folla', 'dps').toFixed(1)) + pad(`${pc(mean(id, 'insieme', 'ctl'))} / ${pc(mean(id, 'folla', 'ctl'))}`, 14) + pad((v >= 0 ? '+' : '−') + pc(Math.abs(v)), 9)); }
  console.log(`${'media'.padEnd(12)}${pad(m.solo.toFixed(1), 14)}${pad(m.gruppo.toFixed(1), 14)}${pad(m.insieme.toFixed(1))}${pad(m.folla.toFixed(1))}${pad(pc(mc), 14)}`); const sg = v => (v < 0 ? '−' : '+') + pc(Math.abs(v)); console.log(`\nDa solo il colpo sta fra ${sg(Math.min(...far))} e ${sg(Math.max(...far))} dalla media (TACMAR, che è un pugile, sta in cima apposta).\nIl «valore» serve a vedere l'effetto di un ritocco, non a dare voti: contro manichini fermi a grappolo chi colpisce\nlargo sembra molto più forte. Quanto conta davvero lo dice «npm run balance -- piano».`);
} else if (long) {
  console.log(`\n${'personaggio'.padEnd(12)}${pad('danni/s', 9)}${pad('persa/min', 11)}${pad('curata/min', 12)}     80 s con la super · 30 s sotto tiro, senza schivare`);
  for (const id of ids) console.log(id.toUpperCase().padEnd(12) + pad(mean(id, 'lungo', 'dps').toFixed(1), 9) + pad(Math.round(mean(id, 'tiro', 'lost')), 11) + pad(Math.round(mean(id, 'tiro', 'heal')), 12));
} else {
  const m1 = avg(id => mean(id, 'uno', 'dps')), m3 = avg(id => mean(id, 'tre', 'dps')), ctl = id => (mean(id, 'uno', 'ctl') + mean(id, 'tre', 'ctl')) / 2, mc = avg(ctl), V = id => .5 * mean(id, 'uno', 'dps') / m1 + .5 * mean(id, 'tre', 'dps') / m3 + .5 * (ctl(id) - mc), mv = avg(V); let out = 0;
  console.log(`\n${'personaggio'.padEnd(12)}${pad('uno')}${pad('tre')}${pad('controllo', 14)}${pad('valore', 9)}`);
  for (const id of ids) { const v = V(id) / mv - 1; if (Math.abs(v) > .155) out++; console.log(id.toUpperCase().padEnd(12) + pad(mean(id, 'uno', 'dps').toFixed(1)) + pad(mean(id, 'tre', 'dps').toFixed(1)) + pad(`${pc(mean(id, 'uno', 'ctl'))} / ${pc(mean(id, 'tre', 'ctl'))}`, 14) + pad((v >= 0 ? '+' : '−') + pc(Math.abs(v)), 9) + (Math.abs(v) > .155 ? '   ← fuori misura' : '')); }
  console.log(`${'media'.padEnd(12)}${pad(m1.toFixed(1))}${pad(m3.toFixed(1))}${pad(pc(mc), 14)}`); if (ids.length === HEROES.length) console.log(out ? `\n${out} fuori dall'intervallo ±15%.` : '\nTutti entro ±15% dalla media.');
}
console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`); await close(0);
