/**
 * LE TAVOLE DEL PDF: tutto quello che nel bestiario stampato è disegno. Prende le foto della creatura viva (film.mjs), i pezzi già
 * imballati del Registro e i disegni del libro (tools/art/kit/ledger.mjs), li monta sul colore piatto della carta e ne fa JPEG.
 * La grana, le fibre e le macchie della carta non stanno nelle tavole: sono un foglio a parte che si moltiplica sopra alla pagina
 * finita (`paper`), così nel PDF ci sono una volta sola e non si vedono giunture.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { DEG, Sheet, clamp, createCanvas, free, lerp, loadImage, noise, oval, rng } from '../art/brush.mjs';
import { splash } from '../art/kit/beast.mjs';
import { PAGES } from '../art/kit/beasts-live.mjs';
import * as book from '../art/kit/ledger.mjs';
import { ROOT } from '../art/pack.mjs';
import { AREA } from './film.mjs';

/** la pagina in pixel: 18 × 24 cm */ export const W = 680, H = 908;
/** il colore piatto della carta, quello delle vignette, l'inchiostro */ export const BASE = '#dfcfb2', PANEL = '#e8dbbf';
const REG = JSON.parse(readFileSync(ROOT + 'src/ui/registry.generated.json', 'utf8')), open = new Map();
let DIR = ''; /** dove si salvano le tavole */ export const into = d => { DIR = d; };

// ------------------------------------------------------------------ arnesi
/** un foglio dell'imballo; se ne tengono aperti pochi, sono grandi */
const sheet = async i => { let s = open.get(i); if (s) open.delete(i); else { s = await loadImage(`${ROOT}public/assets/bestiary/${REG.atlas[i]}`); if (open.size > 9) open.delete(open.keys().next().value); } open.set(i, s); return s; };
export const has = n => !!REG.f[n];
/** quanto è grande un pezzo, in unità attorno al suo punto d'appoggio: sinistra, alto, destra, basso */
export const size = n => { const [, , , w, h, ax, ay, s] = REG.f[n]; return [-ax / s, -ay / s, (w - ax) / s, (h - ay) / s]; };
const put = async (g, n, x, y, k = 1, r = 0, a = 1) => { const [i, X, Y, w, h, ax, ay, s] = REG.f[n], im = await sheet(i); g.save(); g.translate(x, y); g.rotate(r); g.scale(k / s, k / s); g.globalAlpha *= a; g.drawImage(im, X, Y, w, h, -ax, -ay, w, h); g.restore(); };
const tela = (w, h, k, c = BASE) => { const o = createCanvas(Math.round(w * k), Math.round(h * k)), g = o.getContext('2d'); g.scale(k, k); g.imageSmoothingQuality = 'high'; if (c) { g.fillStyle = c; g.fillRect(0, 0, w + 1, h + 1); } return { c: o, g }; };
const jpeg = async (c, name, q = 80) => { writeFileSync(DIR + name, await c.encode('jpeg', q)); free(c); return name; };
const union = (...b) => [Math.min(...b.map(q => q[0])), Math.min(...b.map(q => q[1])), Math.max(...b.map(q => q[2])), Math.max(...b.map(q => q[3]))];
const page = (g, im) => g.drawImage(im, AREA[0], AREA[1], AREA[2], AREA[3]);
/** un disegno del libro rifatto in grande */
const lay = (g, s, x, y, k, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); g.drawImage(s.c, s.area[0], s.area[1], s.area[2] - s.area[0], s.area[3] - s.area[1]); g.restore(); };

/** la grana della carta: quanto un foglio vero è più scuro del fondo piatto */
export async function paper(name, seed, f = 1, marks = false) {
  const k = 1.5, s = book.page(f, false, seed, { scale: k, marks }), { c, g } = tela(W, H, k); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(s.c, -3 * k, -3 * k); free(s.c); const d = g.getImageData(0, 0, c.width, c.height), b = [1, 3, 5].map(i => parseInt(BASE.slice(i, i + 2), 16));
  for (let i = 0; i < d.data.length; i += 4) for (let j = 0; j < 3; j++) d.data[i + j] = Math.min(255, d.data[i + j] / b[j] * 255); g.putImageData(d, 0, 0); return jpeg(c, name, 84);
}
/** pezzi piccoli che tornano su tante pagine: restano trasparenti */
export async function bit(name, k = 1) { const [, , , w, h, , , s] = REG.f[name], c = createCanvas(Math.round(w * k), Math.round(h * k)), g = c.getContext('2d'), b = size(name); g.scale(k * s, k * s); g.translate(-b[0], -b[1]); await put(g, name, 0, 0); writeFileSync(`${DIR}${name}.png`, c.toBuffer('image/png')); return { src: name + '.png', w: w / s, h: h / s, x: -b[0], y: -b[1] }; }

// ------------------------------------------------------------------ una creatura
/** il ritratto, grande quanto ci sta in `w` × `h`: la pagina viva com'è nel gioco, con macchia d'acquerello, reperti e appunti rossi */
export async function portrait(id, still, w, h) {
  const [x0, y0, x1, y1] = still.box, b = union(size(id), size('n_' + id), [x0 - 7, y0 - 7, x1 + 7, y1 + 7]), k = Math.min(w / (b[2] - b[0]), h / (b[3] - b[1]), .92), o = { w: (b[2] - b[0]) * k, h: (b[3] - b[1]) * k, k }, { c, g } = tela(o.w, o.h, 2.1); g.scale(k, k); g.translate(-b[0], -b[1]);
  await put(g, id, 0, 0); page(g, await loadImage(still.file)); await put(g, 'n_' + id, 0, 0); return { ...o, src: await jpeg(c, `r-${id}.jpg`, 80) };
}
/** chi è ancora solo un disegno */
export async function plate(id, w, h) { const b = size(id), k = Math.min(w / (b[2] - b[0]), h / (b[3] - b[1]), .92), o = { w: (b[2] - b[0]) * k, h: (b[3] - b[1]) * k, k }, { c, g } = tela(o.w, o.h, Math.min(2.1, 1.5 / k)); g.scale(k, k); g.translate(-b[0], -b[1]); await put(g, id, 0, 0); return { ...o, src: await jpeg(c, `d-${id}.jpg`, 78) }; }
/** la miniatura dell'indice, in unità sue */
export async function thumb(id) { const n = 't_' + id, b = size(n), o = { w: b[2] - b[0], h: b[3] - b[1], x: -b[0], y: -b[1] }, { c, g } = tela(o.w, o.h, 1.7); g.translate(-b[0], -b[1]); await put(g, n, 0, 0); return { ...o, src: await jpeg(c, `m-${id}.jpg`, 82) }; }

/** macchie d'acquerello del colore di quella pagina, da mettere dietro alle vignette */
const blots = new Map();
const blot = (id, j) => { const n = id + j; if (!blots.has(n)) { const s = new Sheet([-250, -210, 250, 210], { scale: 1.1, seed: 700 + Object.keys(PAGES).indexOf(id) * 3 + j, warp: 3 }), [rx, ry] = [[176, 122], [142, 146], [196, 108]][j]; splash(s, 0, 0, rx, ry, PAGES[id]?.c ?? '#b3a68c', { a: .46, rough: .17, drops: 22 }); blots.set(n, s); } return blots.get(n); };
/**
 * una vignetta: carta più chiara, macchia, terra, e la foto della scena. `s` pixel per unità della pagina viva, `cx` che cosa sta al
 * centro, `floor` a che altezza sta la terra. Il bordo a china lo mette la pagina, che è vettoriale (pagine.mjs).
 */
export async function panel(id, i, shot, w, h, { s, cx, floor, cut = [] }) {
  const { c, g } = tela(w, h, 2.3, PANEL), r = rng(id.length * 131 + i * 977 + id.charCodeAt(0)), im = await loadImage(shot.file), b = shot.box, k = clamp(Math.max((b[2] - b[0]) * s * .62, -b[1] * s * .86) / 330, .3, 1.1), at = clamp(w / 2 + ((shot.at ?? cx) - cx) * s, w * .2, w * .8);
  lay(g, blot(id, i % 3), at + (r() - .5) * 16, floor - Math.min(h * .5, -b[1] * s * .42), k, (r() - .5) * .7 + (i > 2 ? Math.PI : 0)); // la terra: una riga a matita e, sotto, l'ombra del pavimento
  const e = g.createLinearGradient(0, floor, 0, h); e.addColorStop(0, 'rgba(110,84,58,.26)'); e.addColorStop(1, 'rgba(110,84,58,.1)'); g.fillStyle = e; g.fillRect(0, floor, w, h - floor); g.strokeStyle = 'rgba(74,56,50,.62)'; g.lineCap = 'round'; for (const [o, l] of [[0, 1.5], [1.6, .7]]) { g.lineWidth = l; g.beginPath(); for (let x = -4; x <= w + 6; x += 6) g.lineTo(x, floor + o + 1.1 * noise(x * .021 + i * 7, 3 + o)); g.stroke(); }
  // la foto: dove finisce la pagina viva sfuma, invece di tagliarsi di netto; il buio di certe mosse invece riempie tutto il riquadro
  const P = createCanvas(im.width, im.height), q = P.getContext('2d'), u = im.width / AREA[2]; q.drawImage(im, 0, 0); if (shot.dark) { const [R, G, B, A] = q.getImageData(3, 3, 1, 1).data; g.fillStyle = `rgba(${R},${G},${B},${A / 255})`; const x0 = w / 2 + (AREA[0] - cx) * s, x1 = x0 + AREA[2] * s, y0 = floor + AREA[1] * s, y1 = y0 + AREA[3] * s; for (const [X, Y, X2, Y2] of [[0, 0, w, y0], [0, y1, w, h], [0, Math.max(0, y0), x0, Math.min(h, y1)], [x1, Math.max(0, y0), w, Math.min(h, y1)]]) if (X2 > X && Y2 > Y) g.fillRect(X, Y, X2 - X, Y2 - Y); }
  else for (const [x0, x1, off] of [[0, 26 * u, cut[0]], [im.width, im.width - 26 * u, cut[1]]]) if (!off) { const f = q.createLinearGradient(x0, 0, x1, 0); f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,0)'); q.globalCompositeOperation = 'destination-out'; q.fillStyle = f; q.fillRect(Math.min(x0, x1), 0, 26 * u, im.height); }
  g.save(); g.translate(w / 2 - cx * s, floor); g.scale(s, s); g.drawImage(P, AREA[0], AREA[1], AREA[2], AREA[3]); g.restore(); free(P); return { w, h, src: await jpeg(c, `v-${id}-${i}.jpg`, 78) };
}

// ------------------------------------------------------------------ tavole d'insieme
/** foto di classe di una famiglia: i più alti dietro, gli altri davanti, spalla contro spalla (come in Registry.pose_) */
export async function team(k, ids, w) {
  const n = 'group' + k, b = size(n), z = w / (b[2] - b[0]), { c, g } = tela(w, (b[3] - b[1]) * z, 2.1); g.scale(z, z); g.translate(-b[0], -b[1]); await put(g, n, 0, 0);
  const all = ids.map((id, i) => { const q = size('t_' + id); return { n: 't_' + id, i, w: q[2] - q[0], h: q[3] - q[1] }; }), back = new Set([...all].sort((a, q) => q.h - a.h || a.w - q.w).slice(0, Math.floor(all.length / 2)));
  for (const [row, floor, wide] of [[all.filter(o => back.has(o)), 28, 520], [all.filter(o => !back.has(o)), 118, 548]]) { const sum = row.reduce((v, o) => v + o.w, 0), q = Math.min(.92, wide * 1.26 / sum), gap = (wide - sum * q) / Math.max(1, row.length - 1); let u = -wide / 2 + (gap > 0 ? gap / 2 : 0); const step = gap > 0 ? (wide - sum * q - gap) / Math.max(1, row.length - 1) : gap; for (const o of row) { await put(g, o.n, u + o.w * q / 2, floor + (o.i % 3) * 2, q); u += o.w * q + step; } }
  return { w, h: (b[3] - b[1]) * z, src: await jpeg(c, `g-${k}.jpg`, 82) };
}
/** una figura ritagliata dalla foto da vicino, in unità del gioco: larghezza, altezza, quanto è sollevata da terra */
export async function figure(shot) { const im = await loadImage(shot.file), u = im.width / AREA[2], [x0, y0, x1, y1] = shot.box, z = shot.z, m = 6; return { im, sx: (x0 - m - AREA[0]) * u, sy: (y0 - m - AREA[1]) * u, sw: (x1 - x0 + 2 * m) * u, sh: (y1 - y0 + 2 * m) * u, w: (x1 - x0) / z, h: (y1 - y0) / z, pad: m / z, foot: ((shot.up ?? 0) - y1) / z }; }
/** l'omino, ritagliato allo stesso modo (film.men: area 200 × 260, piedi in 100, 240) */
export async function person(file) { const im = await loadImage(file), c = createCanvas(im.width, im.height), g = c.getContext('2d'), u = im.width / 200; g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.height).data; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) if (d[(y * im.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { im, sx: x0, sy: y0, sw: x1 - x0, sh: y1 - y0, w: (x1 - x0) / u, h: (y1 - y0) / u, pad: 0, foot: 0 }; }
/** al muro, tutti alla stessa scala: `rows` = [{ y della terra, list: [{ f: figura, x al centro, hang: quanto è sollevata }…] }…]. Dietro, le righe delle altezze come in questura */
export async function lineup(name, w, h, s, rows, marks) {
  const { c, g } = tela(w, h, 2.1); g.lineCap = 'round';
  for (const { y, list } of rows) {
    const tall = Math.max(...list.map(o => o.f.h + o.hang)) + 16;
    for (const [m, l] of marks) if (m < tall) { const Y = y - m * s; g.strokeStyle = l ? 'rgba(122,47,54,.5)' : 'rgba(95,75,66,.28)'; g.lineWidth = l ? 1.3 : .8; g.beginPath(); for (let x = 0; x <= w; x += 7) g.lineTo(x, Y + .9 * noise(x * .017 + m, y)); g.stroke(); }
    const e = g.createLinearGradient(0, y - 2, 0, y + 26); e.addColorStop(0, 'rgba(90,64,48,.34)'); e.addColorStop(1, 'rgba(90,64,48,0)'); g.fillStyle = e; g.fillRect(0, y - 2, w, 28); g.strokeStyle = 'rgba(60,44,40,.8)'; g.lineWidth = 1.8; g.beginPath(); for (let x = 0; x <= w; x += 7) g.lineTo(x, y + 1 * noise(x * .019, y)); g.stroke();
    for (const { f, x, hang } of list) { const p = f.pad * s; g.drawImage(f.im, f.sx, f.sy, f.sw, f.sh, x - f.w * s / 2 - p, y - (hang || Math.min(0, f.foot)) * s - f.h * s - p, f.w * s + 2 * p, f.h * s + 2 * p); }
  } return { w, h, src: await jpeg(c, name, 82) };
}
/** l'omino rosso su fondo carta */
export async function men(name, shots, gap = 118) { const w = shots.length * gap, { c, g } = tela(w, 216, 2.2); let i = 0; for (const f of shots) g.drawImage(await loadImage(f), i++ * gap + gap / 2 - 100, -36, 200, 260); return { w, h: 216, src: await jpeg(c, name, 84) }; }

/** il libro chiuso sulla scrivania della portineria. Sull'angolo, il pallino rosso con quante novità ci sono dentro */
export async function cover(dot) {
  const { c, g } = tela(W, H, 2.2, '#120b0c'), d = book.desk(501, 1.5), b = book.front(570, 2.2), k = .845; lay(g, d, 330, 454, .92); free(d.c);
  g.save(); g.translate(W / 2 - 6, 432); g.rotate(-.014); for (const [o, a, z] of [[26, .5, 34], [9, .62, 11]]) { g.save(); g.filter = `blur(${z}px)`; g.fillStyle = `rgba(6,3,5,${a})`; g.fillRect(-362 * k + o * .6, -478 * k + o, 724 * k, 962 * k); g.restore(); }
  // lo spessore delle pagine, che spunta sotto alla copertina
  for (let i = 5; i >= 0; i--) { g.fillStyle = i % 2 ? '#bfae8d' : '#d8c8a6'; g.fillRect(-352 * k, -470 * k + 4, 708 * k + i * 1.5, 950 * k + i * 1.7); } lay(g, b, -368 * k, 0, k); free(b.c); g.restore();
  if (dot) { const f = await figure(dot), z = 3.05; g.save(); g.translate(574, 88); g.rotate(.1); g.filter = 'blur(7px)'; g.globalAlpha = .55; g.fillStyle = '#0a0406'; g.beginPath(); g.arc(9, 14, f.w * z * .4, 0, 7); g.fill(); g.filter = 'none'; g.globalAlpha = 1; g.drawImage(f.im, f.sx, f.sy, f.sw, f.sh, -f.sw / f.sh * (f.h + 2 * f.pad) * z / 2, -(f.h + 2 * f.pad) * z / 2, f.sw / f.sh * (f.h + 2 * f.pad) * z, (f.h + 2 * f.pad) * z); g.restore(); }
  const v = g.createRadialGradient(W * .46, H * .42, 260, W * .46, H * .46, 640); v.addColorStop(0, 'rgba(8,5,8,0)'); v.addColorStop(1, 'rgba(8,5,8,.72)'); g.fillStyle = v; g.fillRect(0, 0, W, H); const l = g.createRadialGradient(W * .4, 190, 20, W * .4, 230, 520); l.addColorStop(0, 'rgba(255,207,138,.2)'); l.addColorStop(1, 'rgba(255,207,138,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = l; g.fillRect(0, 0, W, H); return { w: W, h: H, src: await jpeg(c, 'copertina.jpg', 86) };
}
/** disegni a tutta pagina del libro */
export async function drawing(name, s, w, q = 82) { const z = w / (s.area[2] - s.area[0]), h = (s.area[3] - s.area[1]) * z, { c, g } = tela(w, h, s.k / z); lay(g, s, -s.area[0] * z, -s.area[1] * z, z); free(s.c); return { w, h, src: await jpeg(c, name, q) }; }
/** il boss sta a cavallo di due pagine: [metà sinistra, metà destra], ognuna larga una pagina */
export async function spread(id, w = W * 2 - 84) { const b = size(id), k = w / (b[2] - b[0]), h = (b[3] - b[1]) * k, r = []; for (const f of [0, 1]) { const { c, g } = tela(W, h, 1.27 / k); g.translate(f ? -W : 0, 0); g.translate(W - w / 2, 0); g.scale(k, k); g.translate(-b[0], -b[1]); await put(g, id, 0, 0); r.push({ w: W, h, src: await jpeg(c, `b-${id}-${f}.jpg`, 80) }); } return r; }
/** la pagina presa in prestito dal caffè: la tazza appoggiata sopra, e un po' di quello che c'era dentro */
export async function coffee() { const { c, g } = tela(W, 620, 2), s = new Sheet([0, 0, W, 620], { scale: 2, seed: 77, warp: 5 }), B = '#7a4a26'; for (const [x, y, r, a] of [[236, 236, 150, .34], [430, 318, 146, .2]]) { s.pen(oval(x, y, r, r * .985, .3, 5.8), 13, { c: B, a }); s.pen(oval(x + 3, y + 3, r * .94, r * .93, 1, 6.7), 3, { c: B, a: a * 1.2 }); } splash(s, 452, 420, 126, 84, B, { a: .2, drops: 40 }); lay(g, s, 0, 0, 1); free(s.c); const m = book.dMug(560, 3); lay(g, m, 236, 232, 1.62); free(m.c); return { w: W, h: 620, src: await jpeg(c, 'caffe.jpg', 82) }; }
/** una fotografia del gioco incollata sulla pagina: bordo chiaro, ombra, due pezzi di nastro agli angoli. `r` in gradi; torna quanto è grande con il bordo */
export async function print(name, photo, w, h, r = 0, sd = 1) {
  const f = 8, m = 15, o = { w: w + 2 * (f + m), h: h + 2 * (f + m) }, { c, g } = tela(o.w, o.h, 2.1), im = await loadImage(photo), R = rng(sd * 97 + 5), rect = (d, x = 0, y = 0) => g.fillRect(-w / 2 - d + x, -h / 2 - d + y, w + 2 * d, h + 2 * d); g.translate(o.w / 2, o.h / 2); g.rotate(r * DEG);
  for (const [z, a, y] of [[6, .34, 5], [2, .3, 2]]) { g.save(); g.filter = `blur(${z}px)`; g.fillStyle = `rgba(58,38,28,${a})`; rect(f - 1, 1.5, y); g.restore(); } g.fillStyle = '#efe5cd'; rect(f); g.drawImage(im, -w / 2, -h / 2, w, h); g.strokeStyle = 'rgba(42,29,32,.8)'; g.lineWidth = 1.1; g.strokeRect(-w / 2, -h / 2, w, h);
  for (const s of [-1, 1]) { g.save(); g.translate(s * (w / 2 + f - 11), -h / 2 - f + 9); g.rotate((s * 42 + (R() - .5) * 12) * DEG); const l = 27 + R() * 5, k = 9.5, P = []; for (let i = 0; i <= 5; i++) P.push([-l + (i % 2 ? 2.4 : 0), -k + i * k * .4]); for (let i = 5; i >= 0; i--) P.push([l - (i % 2 ? 2.4 : 0), -k + i * k * .4]); g.beginPath(); P.forEach(p => g.lineTo(...p)); g.closePath(); g.fillStyle = 'rgba(219,196,140,.8)'; g.fill(); g.fillStyle = 'rgba(255,246,214,.3)'; g.fillRect(-l + 2, -k + 1.5, l * 2 - 4, 3.4); g.restore(); }
  return { ...o, pw: w, ph: h, src: await jpeg(c, name, 86) };
}
export { book };
