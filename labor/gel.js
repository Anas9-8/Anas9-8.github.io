// The result on the wall screen: an agarose gel, drawn after figure 7 (page 45) of the handbook. A drawing, not a photograph.
import { t } from '../assets/site.js';

const FONT = 'Archivo, system-ui, sans-serif', RING = 0.44, RNA = 0.86;
/** Bands per lane: [how far they ran, strength, width of the blur]. The rings run as one sharp band, broken RNA runs far. */
const SPUREN = [['Marker', 'Marker'], ['Lysat', 'Lysate'], ['Durchlauf', 'Flow'], ['Waschen', 'Wash'], ['Eluat', 'Eluate']];
const LEITER = [0.13, 0.19, 0.25, 0.32, 0.4, 0.49, 0.59, 0.7, 0.81].map((y, i) => [y, i === 4 ? 0.95 : 0.6, 5]);
function banden(schaden) {
  const lysat = [[RING, 1, 9], [RNA, 0.6, 34]], eluat = [[RING, 1, 9]], waschen = [];
  if (schaden === 'stuecke') { lysat.push([0.12, 0.7, 12], [0.21, 0.45, 60]); eluat.push([0.12, 0.7, 12], [0.21, 0.5, 60]); }
  if (schaden === 'verloren') { waschen.push([RING, 0.95, 10]); eluat[0] = [RING, 0.07, 9]; }
  return [LEITER, lysat, [[RNA, 0.6, 34]], waschen, eluat];
}
/** Returns a painter for the wall screen. schaden: what went wrong, or null. text: [title, sentence]. */
export const gel = (schaden, [titel, satz]) => (c, W, H) => {
  const lines = (text, width) => { const out = ['']; for (const word of text.split(' ')) { const next = out.at(-1) ? `${out.at(-1)} ${word}` : word; if (c.measureText(next).width > width && out.at(-1)) out.push(word); else out[out.length - 1] = next; } return out; };
  const back = c.createLinearGradient(0, 0, W, H); back.addColorStop(0, '#0b1a24'); back.addColorStop(1, '#122c36'); c.fillStyle = back; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic';
  // the gel on its glowing table
  const x = 90, y = 170, w = 1000, h = H - 270, glow = c.createRadialGradient(x + w / 2, y + h / 2, 60, x + w / 2, y + h / 2, w * 0.7); glow.addColorStop(0, '#1b2f6e'); glow.addColorStop(1, '#0a1238'); c.fillStyle = glow; c.beginPath(); c.roundRect(x, y, w, h, 18); c.fill();
  const step = w / SPUREN.length, breit = step * 0.62; c.textAlign = 'center';
  SPUREN.forEach(([de, en], i) => {
    const mitte = x + step * (i + 0.5); c.fillStyle = i === 4 ? '#58d6b0' : '#e8f1f4'; c.font = `${i === 4 ? 760 : 620} 40px ${FONT}`; c.fillText(t(de, en), mitte, y - 34);
    c.fillStyle = '#050a22'; c.fillRect(mitte - breit / 2, y + 26, breit, 15);
    for (const [weit, stark, dick] of banden(schaden)[i]) { c.save(); c.globalAlpha = stark; c.shadowColor = '#ff9b52'; c.shadowBlur = 36; const by = y + 26 + weit * (h - 60), g = c.createLinearGradient(0, by - dick, 0, by + dick); g.addColorStop(0, 'rgba(255,170,96,0)'); g.addColorStop(0.5, '#ffd9b0'); g.addColorStop(1, 'rgba(255,170,96,0)'); c.fillStyle = g; c.beginPath(); c.roundRect(mitte - breit / 2, by - dick, breit, dick * 2, Math.min(9, dick)); c.fill(); c.restore(); }
  });
  c.strokeStyle = '#58d6b0'; c.lineWidth = 5; c.setLineDash([18, 12]); c.beginPath(); c.roundRect(x + step * 4 + 8, y + 10, step - 16, h - 20, 14); c.stroke(); c.setLineDash([]);
  // what it means, in large letters
  const tx = x + w + 80, width = W - tx - 80; c.textAlign = 'left'; let size = 128, rows; do { size -= 6; c.font = `760 ${size}px ${FONT}`; rows = lines(titel, width); } while (rows.length > 2 || rows.some((r) => c.measureText(r).width > width));
  c.fillStyle = schaden ? '#ffb347' : '#58d6b0'; rows.forEach((r, i) => c.fillText(r, tx, y + size * (0.8 + i * 1.08))); let at = y + size * (rows.length * 1.08) + 70;
  let klein = 58, absatz; do { klein -= 2; c.font = `500 ${klein}px ${FONT}`; absatz = lines(satz, width); } while (at + (absatz.length - 1) * klein * 1.27 > H - 210);
  c.fillStyle = '#e8f1f4'; for (const r of absatz) { c.fillText(r, tx, at); at += klein * 1.27; }
  c.fillStyle = '#9fb7c1'; c.font = `500 34px ${FONT}`; lines(t('Eigene Zeichnung nach Abbildung 7, Seite 45 im Handbuch', 'Own drawing after figure 7, page 45 of the handbook'), width).forEach((r, i, all) => c.fillText(r, tx, H - 104 - (all.length - 1 - i) * 44));
};
