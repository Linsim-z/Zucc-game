/**
 * PROVA GENERALE — apre il gioco costruito (dist/) in un browser vero e lo gioca da solo, in circa un minuto.
 *
 *   npm run build && npm test
 *
 * Serve Playwright, che non è fra le dipendenze per non appesantire l'installazione:
 *   npm i --no-save playwright && npx playwright install chromium
 */
import { HEROES, URL0, chromium, close, fair } from './page.mjs';
import { play } from './player.mjs';

let bad = 0, good = 0; const check = (ok, msg, extra = '') => { ok ? good++ : bad++; console.log(ok ? '  ok ' : '  NO ', msg, ok ? '' : extra); };

/** apre una pagina ferma: il tempo lo fa scorrere la prova, così il risultato non dipende dalla velocità del computer */
async function open(query, size = { width: 640, height: 360 }) {
  const page = await fair(size), errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); page.on('requestfailed', r => errors.push('non caricato: ' + r.url()));
  await page.goto(`${URL0}?manual&q=.3&${query}`); await page.waitForFunction(() => window.__game?.scene, null, { timeout: 40000 });
  await page.evaluate(() => { const g = window.__game; window.run = async (s) => { for (let t = 0; t < s; t += 1 / 60) { g.tick(1 / 60); for (let i = 0; i < 4; i++) await null; if (Math.random() < .1) await new Promise(r => setTimeout(r)); } }; window.tap = async b => { g.input.simulate(b, true); await run(1 / 60); g.input.simulate(b, false); await run(1 / 60); }; });
  return { page, errors };
}

async function moves(id) {
  const { page, errors } = await open('scene=hub&id=' + id);
  const r = await page.evaluate(async () => {
    const g = window.__game, s = g.scene, m = s.me, I = g.input, seen = new Set(), out = {}; const go = async t => { for (let i = 0; i < t * 60; i++) { await run(1 / 60); seen.add(m.state); if (![m.x, m.y, m.vx, m.vy].every(Number.isFinite)) out.nan = true; } }; await go(.4);
    const x0 = m.x; I.simulate('right', true); await go(.8); out.right = m.x - x0; I.simulate('right', false); await go(.3); I.simulate('left', true); await go(.5); I.simulate('left', false); out.facing = m.facing; await go(.4);
    // doppio salto a piena altezza, poi scatto, poi accucciata
    const jump = async (x, y) => { m.setPos(x, y); await go(.3); let top = m.y; I.simulate('jump', true); for (let i = 0; i < 60; i++) { await go(1 / 60); top = Math.min(top, m.y); if (m.vy > -40 && i > 5) break; } I.simulate('jump', false); await go(1 / 60); I.simulate('jump', true); for (let i = 0; i < 70; i++) { await go(1 / 60); top = Math.min(top, m.y); } I.simulate('jump', false); await go(.7); return [y - top, m.y]; };
    const a = await jump(2790, 880); out.height = Math.round(a[0]); out.lockers = a[1]; out.coffee = (await jump(2230, 880))[1]; out.chandelier = (await jump(3940, 512))[1];
    I.simulate('down', true); await go(.1); await tap('jump'); I.simulate('down', false); await go(.5); out.dropped = m.y; m.setPos(4300, 880); await go(.3); const x1 = m.x; await tap('dash'); await go(.4); out.dash = Math.abs(m.x - x1); m.playFlair(); await go(.5); out.states = [...seen]; return out;
  });
  const want = ['idle', 'run', 'air', 'djump', 'dash', 'land', 'crouch', 'flair'];
  check(!errors.length && !r.nan && r.right > 200 && r.facing === -1 && r.dash > 120 && want.every(w => r.states.includes(w)) && r.height > 340 && r.lockers === 576 && r.coffee === 548 && r.chandelier === 330 && r.dropped === 512, `${id}: corre, salta, risalta (${r.height} px), scatta, scende e arriva sui ripiani`, JSON.stringify({ errors, ...r })); await page.close();
}
/** girarsi non deve mai "assottigliare" il disegno, e quando il giro finisce si guarda dalla parte giusta */
async function turns(id) {
  const { page, errors } = await open('scene=hub&id=' + id);
  const r = await page.evaluate(async () => {
    const g = window.__game, m = g.scene.me, I = g.input, out = {}, R = m.rig;
    // larghezza a schermo del busto (vista più larga fra quelle visibili), a parità di altezza
    const wide = () => { let w = 0; const s = Math.abs(m.body.scale.x / m.body.scale.y) * (1 / (m.pose.sx || 1)); for (const p of R.parts) if (p.visible && p.name.startsWith('torso')) { let a = 1e9, b = -1e9; for (let i = p.first; i < p.first + p.count; i++) { a = Math.min(a, R.pos[i * 2]); b = Math.max(b, R.pos[i * 2]); } w = Math.max(w, b - a); } return w * s; };
    const watch = async (name, t) => { let min = 9, views = new Set(); for (let i = 0; i < t * 60; i++) { await run(1 / 60); min = Math.min(min, wide() / base); views.add(R.angle < 20 ? 'fronte' : R.angle > 160 ? 'schiena' : 'lato'); } out[name] = [+min.toFixed(2), [...views].sort().join()]; };
    m.setPos(3300, 880); m.autoFlair = false; await run(.5); const base = wide();
    I.simulate('left', true); await watch('gira', .35); I.simulate('left', false); await run(.3); out.verso = [Math.sign(m.body.scale.x), Math.round(R.angle)];
    I.simulate('jump', true); await run(.25); I.simulate('jump', false); await run(1 / 60); I.simulate('jump', true); await run(1 / 60); await watch('risalta', .5); I.simulate('jump', false); await run(1);
    I.simulate('right', true); await run(1 / 60); I.simulate('right', false); await tap('dash'); await watch('scatta', .35); await run(.4); out.fine = [Math.sign(m.body.scale.x), Math.round(R.angle), m.facing]; return out;
  });
  const spins = !['madste', 'becale', 'fraiva'].includes(id);   // loro tre, nel doppio salto, non girano su se stessi
  check(!errors.length && r.gira[0] > .5 && r.risalta[0] > .45 && r.scatta[0] > .4 && r.gira[1].includes('fronte') && !r.gira[1].includes('schiena') && (!spins || r.risalta[1].includes('schiena')) && r.verso + '' === '-1,40' && r.fine[0] === r.fine[2] && r.fine[1] === 40, `${id}: si gira con il corpo, senza ribaltarsi come un foglio`, JSON.stringify({ errors, ...r })); await page.close();
}
/** il sorso: il collo della bottiglia sta sulle labbra, il braccio dietro al corpo. La distanza da fermo oscilla fra 50 e 97 con il respiro, che parte da un punto a caso; nel sorso è zero */
async function drink() {
  const { page, errors } = await open('scene=hub&id=becale'); const r = await page.evaluate(async () => { const g = window.__game, m = g.scene.me, R = m.rig, d = R.def.sip, at = () => { const a = R.point('hF', d.tip), b = R.point('head', d.mouth); return Math.hypot(a[0] - b[0], a[1] - b[1]); }; const see = n => R.parts.find(p => p.name === n).visible; await run(.5); const out = { fermo: at(), manica: see('armF') && !see('armUp') }; m.playFlair(); await run(1.6); out.sorso = at(); out.braccio = see('armUp') && see('grip') && !see('armF'); await run(2.4); out.dopo = see('armF') && !see('armUp'); return out; });
  check(!errors.length && r.manica && r.fermo > 25 && r.sorso < 1 && r.braccio && r.dopo, 'becale: la bottiglia arriva alla bocca', JSON.stringify({ errors, ...r })); await page.close();
}
async function menu() {
  const { page, errors } = await open(''); const r = await page.evaluate(async () => { const g = window.__game, out = {}; await run(.5); out.title = g.scene.stateName; await tap('ok'); await run(1.6); out.select = g.scene.stateName; const a = []; for (let i = 0; i < 10; i++) { a.push(g.scene.current.id); await tap('right'); await run(.4); } out.all = new Set(a).size; out.loop = g.scene.current.id === a[0]; const id = g.scene.current.id; await tap('ok'); for (let i = 0; i < 60 && g.scene?.name !== 'hub'; i++) { await run(.1); await new Promise(r => setTimeout(r, 30)); } await run(1.5); out.hub = g.scene?.name === 'hub' && g.scene.info.free; out.same = g.scene?.snapshot().id === id; return out; });
  check(!errors.length && r.title === 'title' && r.select === 'select', 'titolo e selezione si aprono', JSON.stringify({ errors, ...r })); check(r.all === 10 && r.loop, 'nel menu si scorrono tutti e dieci', JSON.stringify(r)); check(r.hub && r.same, 'dopo il timbro si arriva in atrio con chi si è scelto', JSON.stringify(r)); await page.close();
}
/** i quadranti del menu: il monitor recita l'abilità scelta, muto se va da solo, e poi torna ai movimenti */
async function monitor() {
  const { page, errors } = await open('skip'); const r = await page.evaluate(async () => { const g = window.__game, s = g.scene, d = s.demo, out = { fatte: [] }; const wait = async f => { for (let i = 0; i < 160 && !f(); i++) { await run(.05); await new Promise(r => setTimeout(r, 25)); } return !!f(); };
    await run(1.8); out.pronto = await wait(() => d.reel && s.kits); for (const [j, [i, b]] of [[4, 'hit'], [0, 'a1'], [1, 'a2'], [2, 'a3'], [3, 'ult']].entries()) { const n = () => i === 4 ? d.reel.k.bashes : d.reel.k.uses[i], n0 = i === 4 ? n() : 0; await tap(b); out.fatte.push(d.seg === i && s.seg === i && n() === n0); await run(1); const D = d.reel.k.def; out.fatte[j] &&= n() > n0 && s.abText.text.endsWith((D.skills[i] ?? D.basic).text); }
    await tap('right'); await run(.3); out.cambia = d.seg === -1; out.altro = await wait(() => d.reel?.id === g.scene.current.id); let giro = new Set(); for (let i = 0; i < 800 && giro.size < 6; i++) { await run(.1); giro.add(d.seg); } out.giro = [...giro].sort().join(); return out; });
  check(!errors.length && r.pronto && r.fatte.every(Boolean), 'menu: i cinque quadranti fanno recitare attacco base e abilità al monitor', JSON.stringify({ errors, ...r })); check(r.cambia && r.altro && r.giro === '-1,0,1,2,3,4', "menu: da solo il monitor passa dai movimenti all'attacco base e alle abilità", JSON.stringify(r)); await page.close();
}
async function hub() {
  const { page, errors } = await open('scene=hub&id=linsim'); const r = await page.evaluate(async () => {
    const g = window.__game, s = g.scene, m = s.me, out = {}; await run(.6); for (const [k, x] of [['portone', 300], ['timbratrice', 690], ['bacheca', 1040], ['portineria', 1500], ['caffe', 2230], ['server', 3940]]) { m.setPos(x, 880); await run(.4); const near = s.info.near; await tap('use'); await run(.3); const talk = s.info.talk; for (let i = 0; i < 24 && s.info.talk; i++) { await tap('ok'); await run(.1); } out[k] = near === k && talk && !s.info.talk; }
    await run(.4); await tap('pause'); await run(.3); const x = m.x; g.input.simulate('right', true); await run(.4); g.input.simulate('right', false); out.pausa = m.x === x && !s.info.free; await tap('pause'); await run(.4); out.riprende = s.info.free;
    m.setPos(2790, 880); await run(.4); await tap('use'); for (let i = 0; i < 60 && g.scene?.name !== 'select'; i++) { await run(.1); await new Promise(r => setTimeout(r, 30)); } out.armadietti = g.scene?.name === 'select'; return out; });
  const talk = ['portone', 'timbratrice', 'bacheca', 'portineria', 'caffe', 'server']; check(!errors.length && talk.every(k => r[k]), 'atrio: si parla e si legge dappertutto', JSON.stringify({ errors, ...r })); check(r.pausa && r.riprende, 'atrio: la pausa ferma il gioco e si riprende', JSON.stringify(r)); check(r.armadietti, 'atrio: dagli armadietti si cambia personaggio', JSON.stringify(r)); await page.close();
}
/** le tre abilità e la super di ciascuno: che cosa ci si aspetta da ognuna, provata vicino al primo bersaglio */
const EFFECT = {
  tacmar: ['danno', 'schiva', 'danno'], sarluc: ['danno', 'torna', 'danno'], bardal: ['danno', 'schiva', 'cura'], madste: ['danno', 'danno', 'zittisce'], capfra: ['avatar', 'danno', 'danno'],
  cicgiu: ['danno', 'danno', 'danno'], linsim: ['doppio', 'danno', 'danno'], becale: ['danno', 'danno', 'danno'], benmir: ['danno', 'danno', 'danno'], fraiva: ['danno', 'danno', 'danno'],
}, NAMES = [], BASICS = [], CDS = {};
async function skills(id) {
  const { page, errors } = await open('scene=prova&id=' + id);
  const r = await page.evaluate(async want => {
    const g = window.__game, s = g.scene, k = s.k, A = s.A, m = s.me, out = { fa: [], interrompe: [], ricarica: [], cds: k.def.skills.map(q => q.cd), nomi: k.def.skills.map(q => q.name) }; let nan = false;
    const go = async t => { for (let i = 0; i < t * 60; i++) { await run(1 / 60); if (![m.x, m.y, k.hp, A.dealt, ...A.foes.flatMap(f => [f.x, f.y, f.hp])].every(Number.isFinite)) nan = true; } };
    const reset = async () => { k.stop(true); A.clear(); k.cds.fill(0); k.hp = 100; k.def.init?.(k); for (const f of A.foes) { f.revive(); f.x = f.home; f.y = A.G; f.vx = f.vy = 0; f.grounded = true; } m.setPos(1262, A.G); m.vx = m.vy = 0; m.face(1); await go(.5); };
    const cast = async i => { k.press(i); await go(.05); return k.cast?.i === i && k.cds[i] > 0; }, done = async () => { for (let i = 0; i < 500 && k.cast; i++) await go(1 / 60); };
    await go(.4); A.foesFight = false; const kids = A.world.children.length;   // il bersaglio di mezzo smette di tirare palline di carta
    for (let i = 0; i < 3; i++) {   // ciascuna parte, fa quello che promette e finisce
      await reset(); const what = want[i], d0 = A.dealt; let ok, muto = false; if (what === 'cura') k.hp = 50; if (what === 'torna') { m.setPos(900, A.G); await go(3); m.setPos(1262, A.G); await go(1.2); }
      ok = await cast(i); if (what === 'schiva') { const w = k.def.skills[i].safe; await go((w[0] + w[1]) / 2 - .05); A.hurt(20, m.x + 60); ok &&= k.hp === 100; } for (let j = 0; j < 90; j++) { await go(1 / 60); muto ||= A.foes.some(f => f.has('mute')); } await done(); await go(.5);
      if (what === 'danno') ok &&= A.dealt > d0; if (what === 'cura') ok &&= k.hp > 60; if (what === 'torna') ok &&= Math.abs(m.x - 900) < 120; if (what === 'zittisce') ok &&= muto; if (what === 'avatar') ok &&= k.m.av?.length > 0; if (what === 'doppio') ok &&= !!k.m.dbl; out.fa.push(ok && !k.cast && ['idle', 'flair'].includes(m.state));
    }
    for (let i = 0; i < 3; i++) { await reset(); if (i === 1) { await go(.6); } await cast(i); for (let j = 0; j < 200 && k.cast && k.cast.t < (k.cast.s.cancel ?? k.cast.T * .62) + .02; j++) await go(1 / 60); await tap('dash'); await go(.05); out.interrompe.push(m.state === 'dash' && !k.cast); }
    // la ricarica dura quanto c'è scritto (le regole dei personaggi possono solo accorciarla, e Sacco e Componente a vuoto tornano subito)
    await reset(); A.foes.forEach(f => { f.x = f.home = 2500; }); m.setPos(500, A.G); for (let i = 0; i < 3; i++) { await reset(); A.foes.forEach(f => { f.x = 2500; }); m.setPos(700, A.G); await go(.1); await cast(i); let t = .05; while (k.cds[i] > 0 && t < 20) { await go(1 / 60); t += 1 / 60; } out.ricarica.push(+(t / k.def.skills[i].cd).toFixed(2)); }
    await reset(); A.foes.forEach((f, i) => { f.x = 1430 + i * 150; f.hp = 1e4; }); m.setPos(1250, A.G); await go(.1); const parte = await cast(3); let inv = true, n = 0; while (k.cast && n++ < 600) { if (n === 60) { A.hurt(30, m.x + 50); inv = k.hp === 100; } await go(1 / 60); } await go(3); out.super = [parte, inv, Math.round(A.foes.reduce((a, f) => a + 1e4 - f.hp, 0)), +(n / 60).toFixed(1)];
    // un gesto cominciato mentre si sale non deve trasformare il salto in un volo
    out.alto = []; for (const i of [-1, 4, 0, 1, 2, 3]) { await reset(); let h = 0; g.input.simulate('jump', true); await go(.07); if (i === 4) g.input.simulate('hit', true); else if (i >= 0) k.press(i); for (let j = 0; j < 90; j++) { if (i === 4 && j % 4 === 0) g.input.simulate('hit', j % 8 === 0); await go(1 / 60); h = Math.max(h, A.G - m.y); } g.input.simulate('hit', false); g.input.simulate('jump', false); out.alto.push(Math.round(h)); await done(); }
    await reset(); await go(6); out.resta = { colpi: A.shots.length, camera: !!A.cam, presi: A.foes.filter(f => f.held).length, oggetti: A.world.children.length - kids, stato: m.state };
    // attacco base: tenendo premuto non si ferma, arriva dove promette e non oltre, vale lo stesso dalle due parti, e quello che vola è piccolo
    const B = k.def.basic, far = B.far ?? 0; out.base = { nome: B.name, far, grande: 0 }; const slap = async (side, d, once) => { await reset(); A.foes.forEach(f => { f.x = f.home = 60; f.hp = 1e4; }); const f = A.foes[0]; f.x = f.home = m.x + side * d; m.face(side); await go(.1); const n = A.log.length, h = f.hp; g.input.simulate('hit', true); for (let i = 0; i < 80; i++) { await go(1 / 60); if (once) g.input.simulate('hit', false); for (const q of A.shots) if (q.mine) { const b = q.d.c.getBounds(), z = window.__game.scale; out.base.grande = Math.max(out.base.grande, Math.round(Math.hypot(b.width, b.height) / z)); } } g.input.simulate('hit', false); await done(); await go(.7); out.base.suo ??= true; out.base.suo &&= A.log.slice(n).every(q => q.i === 4) && k.cds.every(v => v === 0); return Math.round(h - f.hp); };
    const near = far ? far * .8 : 130; out.base.dentro = [await slap(1, near), await slap(-1, near)]; out.base.fuori = [await slap(1, far ? far + 330 : 340, true), await slap(-1, far ? far + 330 : 340, true)]; A.foes.forEach(f => { f.home = 1262; }); out.nan = nan; return out;
  }, EFFECT[id]);
  NAMES.push(...r.nomi); CDS[id] = r.cds; BASICS.push(r.base.nome);
  { const b = r.base, [d, e] = b.dentro; check(b.suo && Math.min(d, e) >= 10 && Math.abs(d - e) <= Math.max(d, e) * .45 && !b.fuori[0] && !b.fuori[1] && b.grande < 230 && (b.grande > 0) === (b.far > 0), `${id}: attacco base «${b.nome}», ${b.far ? `proiettile fino a ${b.far} px` : 'fendente'} (${d} danni in 1,3 s)`, JSON.stringify(b)); }
  check(!errors.length && !r.nan && r.fa.every(Boolean), `${id}: ${r.nomi.slice(0, 3).join(', ')} partono e fanno effetto`, JSON.stringify({ errors, ...r })); check(r.interrompe.every(Boolean), `${id}: lo scatto interrompe il recupero di ogni abilità`, JSON.stringify(r.interrompe)); check(r.ricarica.every(v => v > .15 && v < 1.03) && r.ricarica[0] > .6, `${id}: le ricariche durano quanto promesso`, JSON.stringify(r.ricarica));
  check(r.super[0] && r.super[1] && r.super[2] >= 180 && r.super[2] <= 245, `${id}: ${r.nomi[3]} vale ${r.super[2]} danni su tre bersagli, senza farsi male`, JSON.stringify(r.super)); check(r.alto.every(h => h < r.alto[0] + 120), `${id}: colpendo in salita non si vola (${r.alto[0]} px di salto, ${Math.max(...r.alto.slice(1))} con le mosse)`, JSON.stringify(r.alto)); check(!r.resta.colpi && !r.resta.camera && !r.resta.presi && r.resta.oggetti < 6 && ['idle', 'flair'].includes(r.resta.stato), `${id}: dopo la super torna tutto a posto`, JSON.stringify(r.resta)); await page.close();
}
/** la sala: dentro dalla porta dell'atrio, diapositive, ricariche veloci, pausa, e di nuovo in atrio */
async function gym() {
  const { page, errors } = await open('scene=hub&id=tacmar'); const r = await page.evaluate(async () => {
    const out = {}, G = () => window.__game.scene, wait = async (n, t = 80) => { for (let i = 0; i < t && G()?.name !== n; i++) { await run(.1); await new Promise(r => setTimeout(r, 30)); } await run(1.2); return G()?.name === n; };
    await run(.6); G().me.setPos(3146, 880); await run(.4); out.porta = G().info.near; await tap('use'); out.entra = await wait('gym'); const s = G(), k = s.k; s.me.setPos(1262, 880); await run(.3); await tap('hit'); await run(.3); out.lavagna = s.info.slide === 1; window.__game.input.simulate('hit', true); await run(1.6); window.__game.input.simulate('hit', false); await run(.8); out.conta = parseInt(s.room.slides.hits.text) === s.A.log.filter(q => q.i === 4).reduce((a, q) => a + q.n, 0); await run(.5); await tap('a1'); await run(.3); out.usa = k.uses[0] === 1; out.lavagna &&= s.info.slide === 2; await run(1.2); await tap('a1'); await run(.1); out.aspetta = k.uses[0] === 1;
    await tap('opt'); await run(.7); await tap('a1'); await run(.1); out.veloci = k.uses[0] === 2; await run(1); const d = k.uses[0]; await tap('pause'); await run(.3); await tap('a1'); await run(.2); out.pausa = k.uses[0] === d; await tap('pause'); await run(.4); s.me.setPos(236, 880); await run(.4); await tap('use'); out.esce = await wait('hub'); return out; });
  check(!errors.length && r.porta === 'formazione' && r.entra && r.esce, "sala formazione: si entra dall'atrio e si torna", JSON.stringify({ errors, ...r })); check(r.lavagna && r.conta && r.usa && r.aspetta && r.veloci && r.pausa, 'sala formazione: la lavagna segue la mossa e conta i danni; ricariche, prova veloce e pausa', JSON.stringify(r)); await page.close();
}
/** i comandi veri dell'attacco base: tasti, clic, tocco; G è lo schermo intero e non deve colpire, e nemmeno un clic su un suggerimento */
async function keys() {
  const { page, errors } = await open('scene=prova&id=bardal'); const r = await page.evaluate(async () => {
    const g = window.__game, k = g.scene.k, out = {}; let full = 0; g.fullscreen = () => { full++; }; await run(.5); const key = async (code, t = .05) => { const b = k.bashes; for (const e of ['keydown', 'keyup']) { window.dispatchEvent(new KeyboardEvent(e, { code, key: code, bubbles: true })); await run(t); } await run(.7); return k.bashes - b; };
    out.f = await key('KeyF'); out.h = await key('KeyH'); out.g = await key('KeyG'); out.pieno = full; out.tenuto = await key('KeyF', 1.5); let b = k.bashes; const cv = g.app.canvas, ptr = (n, e, o) => n.dispatchEvent(new PointerEvent(e, { bubbles: true, pointerId: 1, button: 0, ...o }));
    g.app.render(); ptr(cv, 'pointerdown', { pointerType: 'mouse' }); await run(.05); ptr(cv, 'pointerup', { pointerType: 'mouse' }); await run(.7); out.clic = k.bashes - b; const p = document.querySelector('#pad button[data-b="hit"]'); p.setPointerCapture = () => {}; b = k.bashes; ptr(p, 'pointerdown', { pointerType: 'touch' }); await run(.05); ptr(p, 'pointerup', { pointerType: 'touch' }); await run(.7); out.tocco = k.bashes - b; out.visibile = document.getElementById('pad').classList.contains('kit'); return out; });
  check(!errors.length && r.f === 1 && r.h === 1 && r.g === 0 && r.pieno === 1 && r.tenuto >= 3 && r.clic === 1 && r.tocco === 1 && r.visibile, 'comandi: F, H, clic e ATTACCO colpiscono (tenendo premuto si continua), G è lo schermo intero', JSON.stringify({ errors, ...r })); await page.close();
  { const { page, errors } = await open('scene=hub&id=bardal', { width: 1280, height: 720 }), look = () => page.evaluate(() => { const s = window.__game.scene; return [s.k?.bashes, s.info?.talk, s.name]; }), press = async (x, y) => { await page.evaluate(() => { window.__game.app.render(); }); await page.mouse.click(x, y); await page.evaluate(() => run(.3)); };
    await page.evaluate(async () => { await run(.6); window.__game.scene.me.setPos(690, 880); await run(.8); }); const [x, y] = await page.evaluate(() => { const g = window.__game; g.app.render(); const b = g.scene.spots.find(s => s.id === 'timbratrice').c.getBounds(), R = g.app.renderer.screen, r = g.app.canvas.getBoundingClientRect(); return [r.left + (b.x + b.width / 2) * r.width / R.width, r.top + (b.y + b.height * .4) * r.height / R.height]; });
    await press(x, y); const a = await look(); await page.evaluate(async () => { for (let i = 0; i < 24 && window.__game.scene.info.talk; i++) { await tap('ok'); await run(.1); } }); await press(1000, 60); const b = await look(); check(!errors.length && a[0] === 0 && a[1] === true && b[0] === 1 && !b[1], 'comandi: cliccando un suggerimento si usa quello, cliccando nel vuoto si attacca', JSON.stringify({ errors, a, b })); await page.close(); }
}
/** in atrio: il misirizzi del lunedì, il suggerimento che sparisce quando si è imparato, e tutti gli oggetti che rispondono ai colpi */
async function fists() {
  const { page, errors } = await open('scene=hub&id=tacmar'); const r = await page.evaluate(async () => { const g = window.__game, s = g.scene, m = s.me, A = s.A, I = () => s.info, out = { muti: [] };
    await run(1); out.invita = I().nudge && !I().done.includes('attacca'); m.setPos(735, 880); m.face(1); await run(.3); for (let i = 0; i < 3; i++) { await tap('hit'); await run(.3); } out.danno = I().dealt; out.impara = I().done.includes('attacca'); await run(.8); out.impara &&= !I().nudge;
    g.input.simulate('hit', true); await run(6); out.legato = Math.abs(I().monday.x - s.monday.home) < 200; for (let i = 0; i < 90 && !I().monday.ko; i++) await run(.1); g.input.simulate('hit', false); out.giu = I().monday.ko; m.setPos(3000, 880); await run(5); out.torna = !I().monday.ko && Math.abs(I().monday.x - s.monday.home) < 40; const d = I().dealt;
    for (const p of A.foes.filter(f => f.prop)) { const v = p.x === 1040 ? -1 : 1; m.setPos(p.x - 70 * v, p.y); m.vx = 0; m.face(v); await run(.4); const n = p.count, tot = A.foes.reduce((a, f) => a + (f.count ?? 0), 0); await tap('hit'); await run(.6); if (p.count !== n + 1 || A.foes.reduce((a, f) => a + (f.count ?? 0), 0) !== tot + 1) out.muti.push(Math.round(p.x)); } out.oggetti = A.foes.filter(f => f.prop).length; out.conta = I().dealt === d;
    out.caffe = !I().boost; m.setPos(2160, 880); m.face(1); await run(.4); for (let i = 0; i < 2; i++) { await tap('hit'); await run(.4); } out.caffe &&= I().boost; m.setPos(690, 880); await run(.4); await tap('use'); await run(.2); const b = I().bashes; await tap('hit'); await run(.3); out.parla = I().talk && I().bashes === b; return out; });
  check(!errors.length && r.invita && r.danno >= 12 && r.impara && r.legato && r.giu && r.torna, "atrio: allo sfogatoio s'impara l'attacco base, e il lunedì torna in piedi", JSON.stringify({ errors, ...r })); check(!r.muti.length && r.oggetti >= 12 && r.conta && r.caffe && r.parla, `atrio: ${r.oggetti} oggetti rispondono ai colpi, uno per volta`, JSON.stringify(r)); await page.close();
}
/** il registro: dal leggio si apre, si leggono tutte le pagine, si salta dall'indice, si volta indietro; chiuso, il gioco riprende. Poi dalla pausa, in atrio e in sala */
async function registry() {
  const { page, errors } = await open('scene=hub&id=fraiva'); const r = await page.evaluate(async () => {
    const g = window.__game, out = { pagine: [], fuori: [], vuote: [], vive: [], sfide: [] }; let s = g.scene; const I = () => s.shelf.book?.info ?? {}, wait = async (f, n = 200) => { for (let i = 0; i < n && !f(); i++) { await run(.05); await new Promise(r => setTimeout(r, 10)); } return !!f(); }, still = () => wait(() => I().phase === 'idle' && !I().busy);
    await run(.6); s.me.setPos(1996, 880); await run(.4); out.leggio = s.info.near; await tap('use'); out.apre = await still(); const n = out.n = I().n; await wait(() => I().drawn);
    for (let i = 0; i < n; i++) { const { id, cells } = I(); if (!cells && !await wait(() => I().drawn)) out.vuote.push(id); out.pagine.push(cells ? id + i : id); if (I().over) out.fuori.push(id); if (I().stage) out.vive.push(id); if (I().fight) out.sfide.push(id); if (i < n - 1) { await tap(id === 'index' ? 'a2' : cells ? 'ok' : 'right'); await still(); } }
    await tap('right'); await run(.2); out.fine = I().i === n - 1 && !I().busy; await tap('left'); await still(); out.indietro = I().i === n - 2; await tap('a1'); await still(); out.famiglia = I().id === 'family' && I().sel === 6; await tap('use'); await still(); out.indice = I().id === 'index' && I().sel === 3; await tap('left'); await tap('ok'); await still(); await tap('right'); await tap('down'); await tap('ok'); await still(); out.scelta = I().id; await tap('up'); await still(); out.su = I().id === 'family' && I().sel > 0; await tap('ok'); await still(); out.su &&= I().id === out.scelta; await tap('use'); await run(.3);
    const x = s.me.x; g.input.simulate('right', true); await run(.02); g.input.simulate('right', false); await still(); out.fermo = s.me.x === x && !s.info.free; const last = I().i; await tap('back'); await run(.4); out.chiude = !I().on && s.info.free && s.cam.visible; g.input.simulate('right', true); await run(.4); g.input.simulate('right', false); out.riprende = s.me.x > x;
    const daPausa = async () => { await run(.3); await tap('pause'); await run(.2); await tap('down'); await tap('ok'); const ok = await still(); const at = I().i; await tap('back'); await run(.4); return ok && !I().on && (s.info.free ?? s.pad) ? at : -1; }; out.pausa = await daPausa() === last;
    s.me.setPos(3146, 880); await run(.4); await tap('use'); await wait(() => g.scene?.name === 'gym'); s = g.scene; await run(1.4); out.sala = await daPausa() === last; return out; });
  check(!errors.length && r.leggio === 'registro' && r.apre && r.n >= 63 && r.pagine.length === r.n && new Set(r.pagine).size === r.n && r.vive.length >= 30 && r.vive.every(v => r.sfide.includes(v)), `registro: dal leggio si apre e si leggono tutte e ${r.n} le pagine doppie`, JSON.stringify({ errors, ...r })); check(!r.fuori.length && !r.vuote.length, 'registro: ogni testo sta nella sua pagina e ogni creatura ha il suo disegno', JSON.stringify([r.fuori, r.vuote]));
  check(r.fine && r.indietro && r.famiglia && r.indice && r.scelta === 'shredder' && r.su, 'registro: avanti, indietro, linguette, foto di classe e miniature', JSON.stringify(r)); check(r.fermo && r.chiude && r.riprende && r.pausa && r.sala, 'registro: chiuso, il gioco riprende; si apre anche dalla pausa, in atrio e in sala', JSON.stringify(r)); await page.close();
}
/** dall'atrio al piano 1 e ritorno: si sale, si esce dalla cabina, si guarda la pausa, si torna giù */
async function lift() {
  const { page, errors } = await open('scene=hub&id=linsim'); const r = await page.evaluate(async () => { const g = window.__game, out = {}, wait = async (f, n = 160) => { for (let i = 0; i < n && !f(); i++) { await run(.1); await new Promise(r => setTimeout(r, 20)); } return !!f(); };
    await run(.6); let s = g.scene; s.me.setPos(4780, 834); await run(.5); out.vicino = s.info.near; await tap('use'); let top = 0; await wait(() => { if (g.scene === s) top = Math.max(top, s.info.floor); return g.scene?.name === 'floor1'; }); out.sale = top; s = g.scene; out.arriva = s?.name === 'floor1' && await wait(() => s.info.free); out.fuori = s.info.x > 480 && s.info.y === 880 && s.me.view.pivot.y === 0; out.chi = s.snapshot().id;
    await tap('pause'); await run(.3); const x = s.info.x; g.input.simulate('right', true); await run(.4); g.input.simulate('right', false); out.pausa = s.info.x === x && !s.info.free; for (let i = 0; i < 3; i++) await tap('down'); await tap('ok'); out.torna = await wait(() => g.scene?.name === 'hub') && await wait(() => g.scene.info?.free); return out; });
  check(!errors.length && r.vicino === 'ascensore' && r.sale > .5 && r.arriva && r.fuori && r.chi === 'linsim', "ascensore: dall'atrio si arriva al Piano 1 con lo stesso personaggio", JSON.stringify({ errors, ...r })); check(r.pausa && r.torna, 'Piano 1: dalla pausa si torna in atrio', JSON.stringify(r)); await page.close();
}
/** il piano intero, giocato dall'ascensore all'ascensore: alla fine sono andati a casa in 12 e sono tornate a posto 19 cose (nove foglietti compresi), come dice floor1.layout.json. `weak` abbassa la vita di chi c'è: qui si prova la strada, non la difficoltà (per quella: npm run balance -- piano) */
async function floor(id) {
  const { page, errors } = await open('scene=piano1&id=' + id); const r = await page.evaluate(play, { weak: 14, dodge: .75, lost: .05, haste: .2, sec: 260 }); const n = Object.keys(r.rooms).length;
  check(!errors.length && r.slip && r.stuck === null && n === 5 && r.info.home === 12 && r.info.shelved === 19, `${id}: attraversa le cinque stanze del Piano 1 e timbra l'uscita (${Math.floor(r.clock / 60)}:${String(Math.floor(r.clock % 60)).padStart(2, '0')})`, JSON.stringify({ errors, ...r, info: { ...r.info, foes: r.info.foes.length } })); await page.close();
}
/** una stanza: i cancelli scendono, le ondate arrivano, chi perde riprova da lì con i conti giusti, chi vince trova una tazza calda */
async function rooms() {
  const { page, errors } = await open('scene=piano1&id=tacmar&room=0'); const r = await page.evaluate(async () => {
    const g = window.__game, s = g.scene, A = s.A, k = s.k, m = s.me, out = {}, I = g.input, H = s.rooms.halls, wait = async (f, n = 200) => { for (let i = 0; i < n && !f(); i++) await run(.05); return !!f(); }, kill = async () => { for (const f of A.foes) if (f.alive) A.hit(f, { dmg: 999, x: m.x, raw: true }); await run(.1); };
    await run(.4); out.aperta = H[0].state === 'wait' && !H[0].a.shut; I.simulate('right', true); out.chiude = await wait(() => H[0].state === 'fight'); out.cancelli = H[0].a.shut && H[0].b.shut; m.setPos(3980, 880); await run(1); out.trattiene = m.x < H[0].d.r; I.simulate('right', false); out.scesi = H[0].a.q === 1;
    out.prima = await wait(() => !H[0].due && s.info.left >= 1); for (let i = 0; i < 160 && !H[0].wave; i++) { await kill(); await run(.05); } out.ondata = await wait(() => s.info.foes.some(f => f.coming)); const c = s.info.foes.filter(f => f.coming).length; out.arrivano = c >= 1 && !A.foes.some(f => f.coming && f.alive); await wait(() => !A.foes.some(f => f.coming)); out.davanti = A.foes.filter(f => f.alive).length >= c;
    // Pazienza finita: cartellino, si riprova dalla stessa stanza
    const casa = s.info.home; k.hp = 3; A.hurt(20, m.x + 50); await run(.2); out.finita = s.info.over && k.hp <= 0; out.cartellino = await wait(() => s.info.slip); await run(2.2); await tap('ok'); out.riprova = await wait(() => s.info.free); out.capo = k.hp === 100 && H[0].state === 'wait' && !H[0].a.shut && m.x < H[0].d.l && s.info.home < casa && s.info.breaks === 1;
    // e questa volta la si finisce
    I.simulate('right', true); await wait(() => H[0].state === 'fight'); I.simulate('right', false); for (let i = 0; i < 160 && H[0].state !== 'free'; i++) { if (!A.foes.some(f => f.coming)) await kill(); await run(.1); } out.libera = H[0].state === 'free' && !H[0].a.shut; out.casa = s.info.home === 3; out.tazza = s.info.cups === 1; k.hp = 50; const cup = s.cups[0].x; m.setPos(cup, 880); out.calda = await wait(() => k.hp === 68 && !s.info.cups, 40); m.setPos(4500, 880); await run(.3); out.passa = m.x > 4400; return out; });
  check(!errors.length && r.aperta && r.chiude && r.cancelli && r.trattiene && r.scesi, 'stanze: entrando i cancelli scendono e non si esce', JSON.stringify({ errors, ...r })); check(r.prima && r.ondata && r.arrivano && r.davanti, 'stanze: finita un\'ondata, la prossima esce dalla foschia', JSON.stringify(r)); check(r.finita && r.cartellino && r.riprova && r.capo, 'Pazienza finita: si riprova dalla stanza, con i conti di prima', JSON.stringify(r)); check(r.libera && r.casa && r.tazza && r.calda && r.passa, 'stanze: liberata, si passa e la tazza ridà Pazienza', JSON.stringify(r)); await page.close();
}
/** cose da leggere, caffè una volta sola, colleghi svegliati; l'uscita c'è solo quando tutte le stanze sono libere */
async function lounge() {
  const { page, errors } = await open('scene=piano1&id=capfra&room=5'); const r = await page.evaluate(async () => {
    const g = window.__game, s = g.scene, m = s.me, k = s.k, out = {}, say = async () => { const t = s.info.talk; for (let i = 0; i < 24 && s.info.talk; i++) { await tap('ok'); await run(.1); } return t && !s.info.talk; }; await run(.5); out.letti = [];
    for (const [id, x] of [['mese', 880], ['idrante', 4250], ['posta', 5870], ['lavagna', 9720], ['smarriti', 17660]]) { m.setPos(x, 880); await run(.4); const near = s.info.near; await tap('use'); await run(.3); out.letti.push(near === id && await say()); }
    k.hp = 20; m.setPos(7215, 880); await run(.4); out.caffe = s.info.near; await tap('use'); await run(1.4); out.primo = k.hp === 80 && await say(); await run(.3); await tap('use'); await run(1.4); out.secondo = k.hp === 80 && await say();
    out.colleghi = []; for (const x of [7520, 8080, 11080, 14230]) { m.setPos(x - 20, 880); await run(.4); const n = s.info.near; await tap('use'); await run(1.6); out.colleghi.push(n === 'pal' && Math.abs(m.x - x) > 90 && await say()); await run(.2); }
    m.setPos(18040, 880); await run(.4); out.esci = s.info.near; s.rooms.halls[4].state = 'wait'; await run(.2); out.chiuso = s.info.near; return out; });
  check(!errors.length && r.letti.every(Boolean), 'Piano 1: si legge dappertutto', JSON.stringify({ errors, ...r })); check(r.caffe === 'caffe' && r.primo && r.secondo, 'Piano 1: il caffè ridà Pazienza una volta sola', JSON.stringify(r)); check(r.colleghi.length === 4 && r.colleghi.every(Boolean), 'Piano 1: con i colleghi svegliati si parla stando di fianco', JSON.stringify(r)); check(r.esci === 'esci' && r.chiuso !== 'esci', "Piano 1: l'ascensore si prende solo a stanze libere", JSON.stringify(r)); await page.close();
}
/** ogni creatura del piano: attacca, fa male, sente i colpi, regge gli stati delle abilità e poi se ne va davvero */
async function creatures() {
  const { page, errors } = await open('scene=piano1&id=sarluc&room=5'); const r = await page.evaluate(async () => {
    const g = window.__game, s = g.scene, A = s.A, m = s.me, k = s.k, out = {}, X = 9400; let nan = false; const go = async t => { for (let i = 0; i < t * 60; i++) { await run(1 / 60); if (A.foes.some(f => ![f.x, f.y, f.hp].every(Number.isFinite))) nan = true; } };
    for (const [who, how, n] of [['numb', 'mist'], ['toast', 'drop'], ['postits', 'mist', 3], ['chair', 'mist'], ['priority', 'mist']]) { const o = out[who] = {}; m.setPos(X, 880); k.hp = 100; A.graceT = 0; const F = s.rooms.spawn([who, X + (who === 'toast' ? 330 : 240), how, n]); const helper = who === 'priority' ? s.rooms.spawn(['numb', X + 380, 'mist']) : []; o.attacca = false; for (let i = 0; i < 110 && !o.attacca; i++) { await go(.1); if (m.x !== X) m.setPos(X, 880); if (who === 'priority') { if (helper[0]?.hot > 0) o.attacca = true; } else if (k.hp < 100) o.attacca = true; }
      const f = F.find(q => q.alive), h = f.hp; o.stati = true; for (const st of ['stun', 'sleep', 'dance', 'mute', 'drunk', 'hang', 'split', 'flat', 'grab', 'open', 'burn']) { if (!f.alive) break; f.put(st, .25); f.held = st === 'hang'; await go(.12); f.drop(st); f.held = false; await go(.03); } o.stati = f.alive; A.hit(f, { dmg: 3, x: m.x, raw: true }); await go(.05); o.sente = f.hp < h; for (const q of [...F, ...helper]) if (q.alive) A.hit(q, { dmg: 999, x: m.x, raw: true }); await go(.1); o.cede = [...F, ...helper].every(q => !q.alive); for (let i = 0; i < 90 && A.foes.length; i++) await go(.1); o.esce = !A.foes.length; A.clear(); }
    out.nan = nan; return out; });
  const names = { numb: "L'Assuefatto", toast: 'Toast', postits: 'Sciame di post-it', chair: 'Sedia girevole', priority: 'Priorità Alta' }; for (const w in names) { const o = r[w]; check(!errors.length && !r.nan && o.attacca && o.stati && o.sente && o.cede && o.esce, `${names[w]}: attacca, sente i colpi e alla fine se ne va`, JSON.stringify({ errors, ...o })); } await page.close();
}
/** quelle del Piano 1 che si possono sfidare anche in sala */
const OLD = ['numb', 'toast', 'chair', 'postits', 'priority'];
/** le creature con la pagina viva. Sulla pagina la scenetta arriva in fondo e ricomincia; qui la si fa girare senza disegnarla */
const NEW = ['toggle', 'radio', 'progress', 'stars', 'search', 'badge', 'cells', 'cursor', 'captcha', 'tabs', 'stapler', 'mouse', 'lunch', 'wetfloor', 'stamp', 'vending', 'turnstile', 'cv', 'sisyphus', 'remote', 'receipts', 'headless', 'consultant', 'twins', 'clip', 'vampire', 'offline', 'assistant', 'deadline', 'call'];
async function pages(part, of) {
  const { page, errors } = await open('scene=hub&id=madste'), r = await page.evaluate(async ([part, of]) => {
    const g = window.__game, s = g.scene, out = []; await run(.4); s.shelf.open(); const I = () => s.shelf.book?.info ?? {}, wait = async (f, n = 300) => { for (let i = 0; i < n && !f(); i++) { await run(.05); await new Promise(r => setTimeout(r, 5)); } return !!f(); }; await wait(() => I().phase === 'idle');
    for (let i = 3, k = 0; i < I().n - 1; i++) { if (s.shelf.book.info.i !== i) { s.shelf.book.go(i); await wait(() => I().i === i && !I().busy); } if (!I().fight || !await wait(() => I().stage, 60)) continue; if (k++ % of !== part) continue; const v = s.shelf.book.cur.stage; let t = 0, nan = false; while (!v.laps && t < 50) { v.update(1 / 60); t += 1 / 60; nan ||= ![v.f.x, v.f.y, v.f.hp, v.me.x, v.me.y].every(Number.isFinite); } out.push([I().id, v.laps > 0 && !nan, Math.round(t)]); } return out; }, [part, of]);
  check(!errors.length && r.length === NEW.length / of && r.every(q => q[1]), `registro: ${r.length} pagine vive su ${NEW.length} recitano la loro scenetta fino in fondo (${part + 1} di ${of})`, JSON.stringify({ errors, r })); await page.close();
}
/** una creatura del catalogo in una stanza vera: basta scriverne il nome, e la stanza si libera solo quando ha finito anche lei */
async function guests() {
  const { page, errors } = await open('scene=piano1&id=benmir&room=1&foe=stamp,twins'), r = await page.evaluate(async () => {
    const g = window.__game, s = g.scene, A = s.A, H = s.rooms.halls[1], seen = new Set(), out = { ondate: H.d.waves.length }; await run(.6); s.me.setPos(4900, 880); for (let i = 0; i < 1500 && H.state !== 'free'; i++) { for (const f of A.foes) if (!f.prop && f.alive) { seen.add(f.max); if (H.wave === 2 && f.x > H.d.l) (out.ospiti ??= new Set()).add(H.crew.includes(f)); if (i % 3 === 0) A.hit(f, { dmg: 999, x: s.me.x, raw: true }); } s.k.hp = 100; await run(1 / 30); } out.ospiti = [...(out.ospiti ?? [])]; out.libera = H.state; out.chi = seen.size; return out; });
  check(!errors.length && r.ondate === 3 && r.libera === 'free' && r.ospiti.length > 0 && r.chi >= 4, 'stanze: anche le creature del Registro arrivano, combattono e liberano la stanza', JSON.stringify({ errors, ...r })); await page.close();
}
/** la sfida in sala: arriva, attacca, regge gli stati e le abilità di chi gioca, sente i colpi, se ne va e dopo un po' torna */
async function duel(id, hero) {
  const { page, errors } = await open(`scene=prova&id=${hero}&foe=${id}`), r = await page.evaluate(async () => {
    const g = window.__game, s = g.scene, A = s.A, m = s.me, k = s.k, out = {}, mobs = () => A.foes.filter(f => !f.prop), up = () => mobs().filter(f => f.alive && !f.coming); let nan = false;
    const go = async (t, f = () => false) => { for (let i = 0; i < t * 60 && !f(); i++) { await run(1 / 60); if (A.foes.some(f => ![f.x, f.y, f.hp].every(Number.isFinite)) || ![m.x, m.y, m.vx, m.vy].every(Number.isFinite)) nan = true; } return !!f(); }; out.arriva = await go(5, () => up().length); k.hp = 100; out.attacca = await go(40, () => k.hp < 100 || k.locks.some(v => v > 0)); await go(1.5);
    k.quick = true; for (const i of [4, 0, 1, 2, 3]) { const f = up()[0]; if (f) { f.hp = f.max; if (!k.cast && !m.doing) { m.setPos(Math.max(200, Math.min(3000, f.x - 130)), 880); m.face(1); } } k.hp = 100; k.press(i); await go(i === 3 ? 4 : 1.1); } await go(1);
    await go(24, () => up().length);   // la super di solito basta: si aspetta che torni
    for (const st of ['stun', 'sleep', 'dance', 'mute', 'drunk', 'hang', 'split', 'flat', 'grab', 'open', 'burn']) { const f = up()[0]; if (!f) break; f.hp = f.max; f.put(st, .25); f.held = st === 'hang'; await go(.12); f.drop(st); f.held = false; await go(.03); } out.stati = up().length > 0;
    { let ok = false; for (let i = 0; i < 40 && !ok; i++) { const f = up()[0]; if (!f) break; const h = f.hp; A.hit(f, { dmg: 6, x: m.x, raw: true }); await go(.05); ok = f.hp < h; if (!ok) await go(.25); } out.sente = ok; }
    for (let i = 0; i < 80 && up().length; i++) { for (const f of up()) A.hit(f, { dmg: 999, x: m.x, raw: true }); await go(.15); } out.cede = !up().length; out.esce = await go(14, () => !mobs().length); await go(.4); out.libero = !k.cast && !m.doing; out.torna = await go(9, () => up().length > 0); out.nan = nan; return out; });
  check(!errors.length && !r.nan && r.arriva && (r.attacca || id === 'priority') && r.stati && r.sente && r.cede && r.esce && r.libero && r.torna, `sfida, ${id} contro ${hero}: arriva, attacca, sente i colpi, se ne va e torna`, JSON.stringify({ errors, ...r })); await page.close();
}
function rules() {   // regole di progetto delle ricariche: vedi docs/ABILITA.md
  const all = Object.entries(CDS), off = all.filter(([, c]) => c[0] < 4 || c[0] > 8 || c[3] < 70 || c[3] > 90 || c.slice(0, 3).some(v => v > 15) || c[0] + c[1] + c[2] < 20 || c[0] + c[1] + c[2] > 32); check(all.length === 10 && !off.length, 'ricariche dentro le regole di progetto', JSON.stringify(off)); check(new Set([...NAMES, ...BASICS]).size === 50, 'quaranta abilità e dieci attacchi base, cinquanta nomi diversi', [...NAMES, ...BASICS].join());
}
async function sizes() {
  for (const [w, h, where = 'hub'] of [[390, 844], [844, 390], [720, 900], [2560, 1080], [844, 390, 'prova'], [2560, 1080, 'prova'], [390, 844, 'piano1'], [844, 390, 'piano1'], [2560, 1080, 'piano1']]) { const { page, errors } = await open(`scene=${where}&id=benmir`, { width: w, height: h }); const ok = await page.evaluate(async () => { await run(.3); const g = window.__game; g.app.render(); return g.W * g.scale <= innerWidth + 1 && 1080 * g.scale <= innerHeight + 1; }); check(ok && !errors.length, `${{ hub: 'atrio', prova: 'sala', piano1: 'Piano 1' }[where]}: si adatta a ${w}×${h}`, errors.join(' | ')); await page.close(); }
}
/** i pulsanti a schermo: nessuno sopra un altro, nessuno fuori, e le abilità si vedono sempre (nel quadrante, o da sole se il telefono è in verticale) */
async function thumbs() {
  for (const [where, many] of [['piano1&room=0', 12], ['hub', 8]]) {
  const { page, errors } = await open(`scene=${where}&id=becale`, { width: 844, height: 390 }), bad = []; await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', pointerId: 5 })));
  for (const [width, height] of [[844, 390], [667, 375], [932, 430], [390, 844], [360, 640], [1180, 820]]) { await page.setViewportSize({ width, height }); bad.push(...await page.evaluate(async many => {
    await run(.7); const at = `${innerWidth}×${innerHeight}: `, out = [], B = [...document.querySelectorAll('#pad button')].map(e => ({ e, n: e.dataset.b, r: e.getBoundingClientRect() })).filter(b => b.r.width); if (B.length !== many) out.push(at + B.length + ' pulsanti');
    B.forEach((a, i) => { const x = a.r.left + a.r.width / 2, y = a.r.top + a.r.height / 2, q = window.__game.toView(x, y); if (a.r.left < 0 || a.r.top < 0 || a.r.right > innerWidth || a.r.bottom > innerHeight) out.push(`${at}${a.n} esce dallo schermo`); if (getComputedStyle(a.e).color === 'rgba(0, 0, 0, 0)' && (q.y < 0 || q.y > 1080)) out.push(`${at}${a.n} non si vede`); for (const b of B.slice(i + 1)) if (Math.hypot(x - b.r.left - b.r.width / 2, y - b.r.top - b.r.height / 2) < (a.r.width + b.r.width) / 2 - 3) out.push(`${at}${a.n} sopra ${b.n}`); }); return out; }, many)); }
  check(!errors.length && !bad.length, `pulsanti a schermo (${where === 'hub' ? 'atrio' : 'Piano 1'}): sei misure di telefono, nessuno coperto, nessuno invisibile`, [...errors, ...bad].join(' | ')); await page.close();
  }
}
/** senza accelerazione grafica i personaggi non si possono disegnare: il gioco lo deve dire, non restare nero */
async function noWebgl() {
  const b = await chromium.launch({ args: ['--disable-3d-apis'] }), errors = [], out = [];
  for (const [width, height] of [[1280, 720], [390, 844]]) {
    const page = await b.newPage({ viewport: { width, height } }); page.on('pageerror', e => errors.push(e.message)); await page.goto(URL0);
    await page.waitForFunction(() => document.getElementById('bootmsg')?.textContent.includes('WebGL'), null, { timeout: 5000 }).catch(() => {});
    out.push(await page.evaluate(() => { const m = document.getElementById('bootmsg'), q = m?.getBoundingClientRect(); return { webgl: !!document.createElement('canvas').getContext('webgl2'), testo: m?.textContent ?? null, siLegge: !!q && q.left >= 12 && q.right <= innerWidth - 12 && q.top >= 0 && q.bottom <= innerHeight && getComputedStyle(m.parentElement).opacity === '1', tele: document.querySelectorAll('#game canvas').length }; })); await page.close();
  }
  check(!errors.length && out.every(r => !r.webgl && r.testo?.includes('WebGL') && r.siLegge && !r.tele), 'senza accelerazione grafica spiega cosa fare, invece di restare nero', JSON.stringify({ errors: [...new Set(errors)], out })); await b.close();
}
// una coda sola, sei pagine per volta: più di così, su un computer piccolo, si rubano il tempo a vicenda
const t0 = Date.now(), only = process.argv[2], named = (f, ...a) => Object.defineProperty(() => f(...a), 'name', { value: [f.name, ...a].join(' ') }), jobs = [registry, named(pages, 0, 2), named(pages, 1, 2), guests, menu, monitor, hub, fists, lift, gym, keys, rooms, lounge, creatures, sizes, thumbs, drink, noWebgl, ...HEROES.flatMap(id => [skills, floor, moves, turns].map(f => named(f, id))), ...[...NEW, ...OLD].map((id, i) => named(duel, id, HEROES[i % HEROES.length]))].filter(j => !only || j.name.includes(only));
const worker = async () => { for (let j; (j = jobs.shift());) await j().catch(e => check(false, `${j.name}: la prova si è interrotta`, e.message)); }; await Promise.all(Array.from({ length: 6 }, worker)); if (!only) rules();
console.log(`\n${good} riuscite, ${bad} fallite, ${((Date.now() - t0) / 1000).toFixed(0)} s`); await close(bad ? 1 : 0);
