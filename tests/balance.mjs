/**
 * BILANCIAMENTO — un giocatore automatico usa i dieci personaggi contro i bersagli della sala formazione, sempre
 * nello stesso modo, e misura quanto rendono. Da lanciare dopo ogni ritocco ai numeri delle abilità.
 *
 *   npm run build && npm run balance                 tutti, meno di un minuto
 *   npm run balance -- linsim,tacmar                 solo questi (il «valore» si confronta con chi c'è nella tabella)
 *   npm run balance -- colpo                         il colpo semplice: da solo, e insieme alle abilità
 *   npm run balance -- lunghi                        scontri di 80 secondi con la super, e trenta secondi sotto tiro
 *
 * Come si legge: «uno» e «tre» sono i danni al secondo contro uno e tre bersagli, senza super; «controllo» è la parte
 * di tempo in cui i bersagli non possono fare niente; «valore» mette insieme danni e controllo, rispetto alla media.
 * Obiettivo: ogni valore fra −15% e +15%. Il giocatore automatico tiene la distanza giusta, para se sa parare e non
 * sbaglia mai il tempo di BENMIR: è un confronto alla pari, non una previsione di come giocano le persone.
 */
import { HEROES, URL0, browser, close } from './page.mjs';

/** distanza a cui ciascuno vuole stare dal bersaglio */
const RANGE = { tacmar: 120, sarluc: 430, bardal: 330, madste: 260, capfra: 300, cicgiu: 170, linsim: 260, becale: 130, benmir: 150, fraiva: 170 };
/** e quella da cui arriva il colpo semplice di tutti */
const CLOSE = 112;
const args = process.argv.slice(2), long = args.includes('lunghi'), bash = args.includes('colpo'), named = args.find(a => a !== 'lunghi' && a !== 'colpo')?.split(',') ?? HEROES, ids = HEROES.filter(h => named.includes(h));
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

const CASES = bash ? { solo: { n: 1, sec: 20, bash: true, seeds: [2] }, gruppo: { n: 3, sec: 20, bash: true, seeds: [2] }, insieme: { n: 1, sec: 30, bash: true, mix: true, seeds: [2, 7] } } : long ? { lungo: { n: 3, sec: 80, ult: true, seeds: [2, 7] }, tiro: { n: 3, sec: 30, shoot: true, seeds: [2, 7] } } : { uno: { n: 1, sec: 30, seeds: [2, 7] }, tre: { n: 3, sec: 30, seeds: [2, 7, 11] } };
const t0 = Date.now(), R = Object.fromEntries(ids.map(id => [id, {}])), jobs = ids.flatMap(id => Object.entries(CASES).flatMap(([c, { seeds, ...o }]) => seeds.map(seed => ({ id, c, o: { ...o, seed, range: o.bash ? CLOSE : RANGE[id] } }))));
const worker = async () => { for (let j; (j = jobs.shift());) { const page = await browser.newPage({ viewport: { width: 640, height: 360 } }); page.on('pageerror', e => console.log(j.id, 'errore:', e.message)); await page.goto(`${URL0}?scene=prova&id=${j.id}&manual&q=.25`); await page.waitForFunction(() => window.__game?.scene?.k, null, { timeout: 40000 }); (R[j.id][j.c] ??= []).push(await page.evaluate(fight, j.o)); await page.close(); } };
await Promise.all(Array.from({ length: 4 }, worker));

const mean = (id, c, f) => R[id][c].reduce((a, r) => a + r[f], 0) / R[id][c].length, avg = f => ids.reduce((a, id) => a + f(id), 0) / ids.length, pad = (v, n = 7) => String(v).padStart(n), pc = v => Math.round(v * 100) + '%';
if (bash) {
  const m = Object.fromEntries(['solo', 'gruppo', 'insieme'].map(c => [c, avg(id => mean(id, c, 'dps'))])); console.log(`\n${'personaggio'.padEnd(12)}${pad('colpo', 14)}${pad('contro tre', 14)}${pad('con le abilità', 16)}${pad('valore', 9)}`); const mc = avg(id => mean(id, 'insieme', 'ctl')), V = id => mean(id, 'insieme', 'dps') / m.insieme + .5 * (mean(id, 'insieme', 'ctl') - mc) - 1;
  for (const id of ids) console.log(id.toUpperCase().padEnd(12) + ['solo', 'gruppo', 'insieme'].map((c, i) => { const v = mean(id, c, 'dps'), r = v / m[c] - 1; return i === 2 ? pad(v.toFixed(1), 16) : pad(`${v.toFixed(1)} (${r >= 0 ? '+' : '−'}${pc(Math.abs(r))})`, 14); }).join('') + pad((V(id) >= 0 ? '+' : '−') + pc(Math.abs(V(id))), 9));
  console.log(`${'media'.padEnd(12)}${pad(m.solo.toFixed(1), 14)}${pad(m.gruppo.toFixed(1), 14)}${pad(m.insieme.toFixed(1), 16)}`);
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
