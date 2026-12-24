/** Lettere di pietra delle parole pesanti: scolpite, scheggiate, con lo spessore sotto. */
import { hex, rng } from '../ink.mjs';
const FONT = '700 150px "Barlow Condensed"', R = rng(17);
const letter = ch => { const s = R(); return [104, 164, 52, 140, (k, x, y) => {
  const g = k.g, cy = y - 62; for (let o = 13; o > 0; o--) k.text(ch, x + o * .75, cy + o * .85, FONT, o > 11 ? '#17151a' : '#2b2730'); k.text(ch, x - 2.4, cy - 2.6, FONT, '#e9dccd'); k.text(ch, x, cy, FONT, '#857b7c');
  g.save(); g.globalCompositeOperation = 'source-atop'; const q = rng(Math.floor(s * 999)); const gr = g.createLinearGradient(0, y - 120, 0, y); gr.addColorStop(0, hex('#d8ccc2', .35)); gr.addColorStop(.5, hex('#857b7c', 0)); gr.addColorStop(1, hex('#2b2730', .5)); g.fillStyle = gr; g.fillRect(0, 0, 104, 164);
  for (let i = 0; i < 46; i++) { g.fillStyle = q() > .5 ? hex('#2b2730', .14 + q() * .18) : hex('#f3eadc', .1 + q() * .14); const r = 1.5 + q() * 6; g.beginPath(); const X = q() * 104, Y = q() * 164; g.moveTo(X, Y - r); g.lineTo(X + r, Y); g.lineTo(X, Y + r * .7); g.lineTo(X - r * .8, Y); g.fill(); }
  g.strokeStyle = hex('#1d1a20', .8); g.lineWidth = 2.2; for (let i = 0; i < 2; i++) { let X = 26 + q() * 50, Y = 22 + q() * 30; g.beginPath(); g.moveTo(X, Y); for (let j = 0; j < 4; j++) { X += (q() - .5) * 26; Y += 12 + q() * 14; g.lineTo(X, Y); } g.stroke(); } g.restore();
}, 1.7]; };
export default Object.fromEntries([...'URGENTASPIOCDZ'].map(c => ['l-' + c, letter(c)]));
