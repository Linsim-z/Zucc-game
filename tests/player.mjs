/**
 * UN GIOCATORE AUTOMATICO PER I PIANI. `play` gira dentro alla pagina (aperta con `manual`) e gioca con gli stessi
 * comandi di una persona: va da chi è più vicino (chi lancia proiettili resta a distanza), colpisce, usa le abilità quando sono pronte, sale sui mobili e ne scende
 * se serve, beve il caffè, raccoglie le tazze e prende l'ascensore.
 *
 * Non prova a schivare: `dodge` è la parte dei colpi che una persona avrebbe schivato, e che quindi non contano
 * (0,35 chi gioca per la prima volta, 0,6 chi ha capito, 0,85 chi è bravo). `lost` è la parte del tempo in cui esita:
 * sta fermo o fa due passi senza motivo (0,45 · 0,25 · 0,1). È una stima, non una previsione.
 *
 * Funziona anche nelle sfide della sala formazione (`?scene=prova&foe=`): lì finisce quando la creatura ha salutato.
 */
export async function play({ room = null, dodge = .6, lost = .25, sec = 240, seed = 3, haste = .35, retry = true, weak = 0, god = false }) {
  const g = window.__game, s = g.scene, k = s.k, A = s.A, m = s.me, I = g.input, down = {}, duel = !s.rooms, CLOSE = 112, AWAY = k.def.basic.far ? Math.min(310, k.def.basic.far * .62) : 0, F = 1 / 60; let q = seed; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; Math.random = rnd;
  Object.defineProperty(g.audio, 'beatT', { get: () => null }); const key = (b, on) => { if (!!down[b] !== !!on) { down[b] = on; I.simulate(b, !!on); } }, move = d => { key('right', d > 0); key('left', d < 0); };
  let n = 0; const step = async () => { g.tick(F); if (++n % 90 === 0) await new Promise(r => setTimeout(r)); }, tap = async b => { I.simulate(b, true); await step(); I.simulate(b, false); await step(); };
  const hurt = A.hurt.bind(A), out = { rooms: {}, lost: 0, breaks: 0, slip: null, stuck: null }; A.hurt = (...a) => rnd() < dodge ? undefined : hurt(...a);
  let hp = k.hp, think = 0, cool = 0, jumpT = 0, still = 0, x0 = m.x, from = null, doubt = 0, drift = 0, mind = 1; const R = i => (out.rooms[i] ??= { t: 0, lost: 0, waves: 0 });
  let seen = false; const one = { i: 0, wave: 0, mid: 1600 };
  for (let t = 0; t < sec * 60; t++) {
    if (duel) { const up = A.foes.some(f => !f.prop && !f.coming && f.ko <= 0); seen ||= up; if (seen && !up) { out.won = true; break; } k.cds[3] = 99; }   // la super nelle sfide è sempre pronta: qui non conta
    const h = duel ? (seen ? one : null) : s.rooms.now, free = duel || s.info.free; if (weak) for (const f of A.foes) if (f.hp > weak && f.alive) f.hp = weak;
    if (k.hp < hp - .01) { const d = hp - k.hp; out.lost += d; if (h) R(h.i).lost += d; } hp = k.hp; if (god && hp < 40) hp = k.hp = 100;
    if (h) { const r = R(h.i); r.t += F; r.waves = Math.max(r.waves, h.wave + 1); from = h; } else if (from) { if (room !== null && from.state === 'free') break; from = null; }
    if (s.slip?.on) { move(0); if (s.over) { out.breaks++; if (!retry) break; for (let i = 0; i < 400 && s.slip.on; i++) { await step(); if (i % 30 === 29) await tap('ok'); } for (let i = 0; i < 90; i++) await step(); hp = k.hp; continue; } out.slip = true; break; }
    if (!duel && s.info.talk) { move(0); await tap('ok'); continue; } if (!free) { move(0); await step(); continue; }
    // dove andare
    const foes = A.foes.filter(f => f.alive && !(duel && f.prop)), T = foes.filter(f => !f.small).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0] ?? foes.sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0], near = T && Math.abs(T.x - m.x) < 900 && (h || Math.abs(T.x - m.x) < 500); think -= F; cool -= F; jumpT -= F;
    if ((mind -= F) <= 0) { mind = .5 + rnd() * .8; doubt = rnd() < lost ? 1 : 0; drift = Math.floor(rnd() * 3) - 1; } if (h && doubt) { move(k.cast ? 0 : drift); await step(); continue; }
    if (T && (h || near)) {
      const dx = T.x - m.x, a = Math.abs(dx), dir = Math.sign(dx) || 1, up = m.y - T.y, reach = AWAY || CLOSE + (T.w > 60 ? T.w * .5 : 0); if (!k.cast) { move(a > reach ? dir : a < (AWAY ? 120 : 34) && up < 40 ? -dir : 0); if (a <= reach && a > 8 && m.facing !== dir) m.look(dir); } else move(0);
      if (up > (AWAY ? 110 : 70) && a < Math.max(260, reach + 40) && jumpT <= 0 && (m.grounded || m.vy > -80)) { await tap('jump'); jumpT = m.grounded ? .3 : .42; }
      if (up < -70 && a < 240 && jumpT <= 0 && m.grounded && !k.cast && m.y < A.G - 40) { move(0); I.simulate('down', true); for (let i = 0; i < 5; i++) await step(); await tap('jump'); I.simulate('down', false); jumpT = .5; }   // è sotto al mobile: si scende
      if (think <= 0 && (!k.cast || k.cast.i === 4)) { const i = k.def.plan?.(k) ?? -1; if (i >= 0 && (h || near)) { k.press(i); think = haste + rnd() * haste; } } if (cool <= 0 && a < reach + 46 && Math.abs(m.y - 60 - T.cy) < 190) { I.simulate('hit', true); await step(); I.simulate('hit', false); cool = .1; }
    } else if (duel) move(0); else {
      const cup = s.cups.find(c => k.hp < 84 && Math.abs(c.x - m.x) < 1600), todo = !h && s.rooms.halls[1].state === 'free' && s.rooms.halls[2].state === 'wait' && !s.coffee && k.hp < 75 ? 7215 : null, all = s.rooms.halls.every(o => o.state === 'free'), goal = h ? h.mid : cup ? cup.x : todo ?? (all ? 18040 : 1e6), dx = goal - m.x; move(Math.abs(dx) > 20 ? Math.sign(dx) : 0);
      if (Math.abs(dx) <= 24 && m.grounded && (todo || all)) { move(0); for (let i = 0; i < 12; i++) await step(); if (s.info.near) { await tap('use'); for (let i = 0; i < 20; i++) await step(); } }
    }
    await step(); if (Math.abs(m.x - x0) > 30 || h) { x0 = m.x; still = 0; } else if ((still += F) > 8) { out.stuck = Math.round(m.x); break; }
  }
  move(0); A.hurt = hurt; out.clock = s.clock; out.hp = Math.round(k.hp); out.info = s.info; for (const r of Object.values(out.rooms)) { r.t = +r.t.toFixed(1); r.lost = Math.round(r.lost); } out.lost = Math.round(out.lost); return out;
}
