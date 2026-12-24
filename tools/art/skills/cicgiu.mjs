/** Mani di luce: aperta (di palmo), di taglio (che spinge), gigante con la manica, impronta nel pavimento. */
import { hex, rect } from '../ink.mjs';
const L = [-.75, -.66];
/** mano aperta vista di palmo, polso in (x, y), dita in su; S = scala, pollice a destra */
const FING = [[13.5, 25, 27, -88, -45], [2, 13, 8, -99, -48], [-9.5, 1.5, -8, -93, -47], [-20.5, -10, -24, -76, -43]];
const at = (x, y, S) => p => p.map(([u, v]) => [x + u * S, y + v * S]);
const palmShape = [[-15, 6], [15, 6], [20, -12], [26, -28], [26, -46], [13, -52], [0, -53], [-12, -51], [-21, -45], [-22, -26], [-19, -10]];
const thumb = [[19, -8], [31, -21], [43, -36], [50, -50], [47, -57], [40, -55], [31, -42], [24, -33]];
const finger = ([x0, x1, tx, ty, by]) => [[x0, by + 4], [x0 + (tx - x0) * .38 - 1.6, ty + 26], [tx - 4.6, ty + 7], [tx, ty], [tx + 5, ty + 8], [x1 + (tx - x1) * .38 + 1.4, ty + 27], [x1, by + 4]];
function hand(k, x, y, S, o = {}) {
  const T = at(x, y, S), A = o.dark ?? '#b77f36', B = o.mid ?? '#d9a85c', C = o.light ?? '#fff0c0', w = o.rim ?? 2.4;
  for (const f of [thumb, ...FING.map(finger)]) { const p = T(f); k.poly(p, A); k.grad(p, 0, y - 100 * S, 0, y - 30 * S, [[0, hex(C, .95)], [.55, hex(B, .9)], [1, hex(B, .2)]]); k.rim(p, { dir: L, w: w * S ** .5, color: C }); }
  const p = T(palmShape); k.poly(p, B); k.grad(p, x - 24 * S, y - 50 * S, x + 26 * S, y + 6 * S, [[0, hex(C, .55)], [.45, hex(B, 0)], [1, hex('#8a5a24', .75)]]); k.rim(p, { dir: L, w: w * S ** .5, color: C });
  for (const s of [[[16, -40], [4, -35], [-10, -38], [-18, -43]], [[20, -28], [6, -26], [-8, -29], [-17, -34]], [[13, -44], [7, -28], [6, -12], [9, 0]]]) k.stroke(T(s), '#7a4c1e', 2.2 * S ** .6, .75, 1);
  for (const f of FING) { const [x0, x1, tx, ty, by] = f; for (const u of [.36, .64]) { const Y = by + (ty - by) * u, X = (x0 + x1) / 2 + (tx - (x0 + x1) / 2) * u * .5, W = (x1 - x0) * .34; k.stroke(T([[X - W, Y], [X, Y + 1.6], [X + W, Y - .4]]), '#8a5a24', 1.5 * S ** .6, .6, 1); } }
}
export default {
  hand: [118, 128, 58, 112, (k, x, y) => { hand(k, x, y, 1); k.g.save(); k.g.globalCompositeOperation = 'destination-out'; const g = k.g.createLinearGradient(0, y - 22, 0, y + 10); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); k.g.fillStyle = g; k.g.fillRect(x - 60, y - 22, 120, 40); k.g.restore(); }, 2],
  // palmo di profilo che spinge verso destra, polso a sinistra
  push: [150, 124, 96, 88, (k, x, y) => {
    const th = [[x - 6, y - 26], [x - 20, y - 40], [x - 17, y - 48], [x - 4, y - 40], [x + 6, y - 30]], b = [[x - 84, y - 9], [x - 34, y - 12], [x - 10, y - 16], [x - 6, y - 34], [x - 6, y - 62], [x - 1, y - 78], [x + 6, y - 82], [x + 10, y - 74], [x + 11, y - 52], [x + 13, y - 34], [x + 20, y - 18], [x + 21, y - 2], [x + 13, y + 9], [x - 8, y + 13], [x - 40, y + 11], [x - 84, y + 12]];
    k.poly(b, '#d9a85c'); k.grad(b, x - 84, 0, x + 21, 0, [[0, hex('#8a5a24', .2)], [.5, hex('#d9a85c', 0)], [1, hex('#fff0c0', .85)]]); k.rim(b, { dir: [.7, -.7], w: 3.4, color: '#fff0c0' }); k.poly(th, '#c08f45'); k.rim(th, { dir: L, w: 2.4, color: '#fff0c0' }); k.stroke([[x + 1, y - 74], [x + 2, y - 48], [x + 3, y - 34]], '#8a5a24', 2, .7, 1); k.stroke([[x + 6, y - 14], [x + 2, y - 4], [x - 8, y + 4]], '#8a5a24', 2.4, .6, 1);
    k.g.save(); k.g.globalCompositeOperation = 'destination-out'; const g = k.g.createLinearGradient(x - 84, 0, x - 26, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); k.g.fillStyle = g; k.g.fillRect(x - 96, y - 60, 72, 100); k.g.restore();
  }, 2],
  // il palmo gigante della super, con il polsino della tunica
  palm: [500, 640, 250, 520, (k, x, y) => {
    const S = 4.35; hand(k, x - 8, y - 46, S, { rim: 2.7 }); const c = [[x - 104, y - 44], [x + 84, y - 50], [x + 100, y + 40], [x + 116, y + 118], [x - 128, y + 118], [x - 118, y + 36]];
    k.poly(c, '#2b2730'); k.grad(c, x - 110, 0, x + 110, 0, [[0, hex('#5a5058', .8)], [.5, hex('#2b2730', 0)], [1, hex('#17151a', .8)]]); k.rim(c, { dir: L, w: 7, color: '#d9a85c' }); k.poly([[x - 106, y - 44], [x + 86, y - 50], [x + 91, y - 22], [x - 109, y - 16]], '#d9a85c'); k.poly([[x - 106, y - 44], [x + 86, y - 50], [x + 88, y - 42], [x - 107, y - 36]], '#fff0c0');
    for (const [u, v, r] of [[-66, 52, 26], [0, 72, 32], [66, 50, 26]]) for (let j = 0; j < 2; j++) { const p = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * 5.1 + .6 + j * .2, q = r * (1 - j * .45) * (1 - i / 60); p.push([x + u + Math.cos(a) * q, y + v + Math.sin(a) * q * .72]); } k.stroke(p, '#c99a4e', 4.4, .85, 1); }
  }, 1],
  // impronta schiacciata nel pavimento, con le crepe
  print: [780, 190, 390, 104, (k, x, y) => {
    let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283 + R() * .3, p = [[x + Math.cos(a) * 190, y + Math.sin(a) * 42]]; let r = 190; for (let j = 0; j < 4; j++) { r += 30 + R() * 34; const b = a + (R() - .5) * .28; p.push([x + Math.cos(b) * r, y + Math.sin(b) * r * .22]); } k.stroke(p, '#0f0d11', 7, .9, 1); k.stroke(p.map(([u, v]) => [u - 1.5, v + 3]), '#d9a85c', 2, .5, 1); }
    const F = p => p.map(([u, v]) => [x - (v + 46) * 4.4, y + (u - 2) * 1.02]); for (const f of [palmShape, thumb, ...FING.map(finger)]) { k.poly(F(f).map(([u, v]) => [u, v + 4]), '#d9a85c', { alpha: .8 }); k.poly(F(f), '#120f14'); k.rim(F(f), { dir: [0, 1], w: 3, color: '#8a5a24' }); }
  }, 1],
};
