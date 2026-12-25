// The magnifier: a simple drawing of what happens inside the tube, for the built-in miniprep. A sketch, not to scale.
const STATES = {            // which things are visible, and the sentence below the glass
  pellet: { cells: 1, low: 1, text: ['Bakterien am Boden', 'Bacteria at the bottom'] },
  cells: { cells: 1, text: ['Bakterien schwimmen frei. Innen: DNA-Ringe', 'Bacteria float freely. Inside: DNA rings'] },
  burst: { open: 1, rings: 1, strand: 1, protein: 1, text: ['Die Zellen sind offen, alles ist gemischt', 'The cells are open, everything is mixed'] },
  flakes: { rings: 1, strand: 1, protein: 1, clump: 1, text: ['Abfall verklumpt, die Ringe bleiben frei', 'Waste clumps, the rings stay free'] },
  split: { rings: 1, strand: 1, protein: 1, clump: 1, low: 1, text: ['Abfall unten, DNA-Ringe oben', 'Waste below, DNA rings above'] },
  rings: { rings: 1, salt: 0.5, text: ['Nur die klare Flüssigkeit mit den Ringen', 'Only the clear liquid with the rings'] },
  bind: { rings: 1, fibre: 1, salt: 0.5, held: 1, text: ['Die Ringe haften an der Säule', 'The rings stick to the column'] },
  wash: { rings: 1, fibre: 1, salt: 1, held: 1, flow: 1, text: ['Der Puffer spült Reste weg, die Ringe bleiben', 'The buffer rinses, the rings stay'] },
  dry: { rings: 1, fibre: 1, held: 1, text: ['Sauber und trocken: nur DNA auf der Säule', 'Clean and dry: only DNA on the column'] },
  elute: { rings: 1, fibre: 0.5, text: ['Die Ringe lösen sich von der Säule', 'The rings come off the column'] },
  done: { rings: 1, text: ['Reine Plasmid-DNA', 'Pure plasmid DNA'] },
};
/** What a mistake changes in the picture: [states, things that change, sentence]. The last matching line counts. */
const DAMAGE = {
  stuecke: [[['burst', 'flakes', 'split', 'rings', 'bind', 'wash', 'dry', 'elute', 'done'], { pieces: 1 }, null], [['burst'], { pieces: 1, strand: 0 }, ['Die lange DNA ist in Stücke zerrissen', 'The long DNA is torn into pieces']], [['done'], { pieces: 1 }, ['DNA-Ringe und fremde Stücke gemischt', 'DNA rings mixed with foreign pieces']]],
  verloren: [[['wash'], { held: 0, flow: 1 }, ['Die Ringe rutschen mit dem Puffer durch', 'The rings slip through with the buffer']], [['dry', 'elute', 'done'], { rings: 0 }, ['Fast keine DNA mehr da', 'Hardly any DNA left']]],
  nass: [[['dry', 'elute', 'done'], { drops: 1 }, ['Rote Tropfen: Ethanol ist noch da', 'Red drops: there is still ethanol']]],
};
const KEYS = ['cells', 'open', 'rings', 'strand', 'protein', 'clump', 'low', 'salt', 'fibre', 'held', 'flow', 'pieces', 'drops'], S = 240;
const rand = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export function createLens(canvas) {
  const g = canvas.getContext('2d'), scale = Math.min(devicePixelRatio, 2) * 1.5; canvas.width = canvas.height = S * scale;
  const now = Object.fromEntries(KEYS.map((k) => [k, 0])); let goal = STATES.pellet; const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const ring = (x, y, r, a) => { g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = 3.2; g.strokeStyle = '#2f7ff0'; g.beginPath(); for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2, q = r * (1 + 0.13 * Math.sin(t * 3 + a)); g.lineTo(Math.cos(t) * q, Math.sin(t) * q * 0.8); } g.closePath(); g.stroke(); g.lineWidth = 1.1; g.strokeStyle = '#cfe4ff'; g.stroke(); g.restore(); };
  function draw(time) {
    const t = calm.matches ? 0 : time / 1000; for (const k of KEYS) now[k] += ((goal[k] ?? 0) - now[k]) * (calm.matches ? 1 : 0.05);
    g.setTransform(scale, 0, 0, scale, 0, 0); g.clearRect(0, 0, S, S); g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 5, 0, 7); g.clip();
    const back = g.createRadialGradient(S * 0.4, S * 0.32, 10, S / 2, S / 2, S * 0.6); back.addColorStop(0, '#fbfdff'); back.addColorStop(1, '#cfe0e8'); g.fillStyle = back; g.fillRect(0, 0, S, S); g.lineCap = g.lineJoin = 'round';
    if (now.fibre > 0.02) { g.globalAlpha = now.fibre; for (let i = 0; i < 26; i++) { g.strokeStyle = i % 2 ? '#ffffff' : '#b9c6d6'; g.lineWidth = 7; g.beginPath(); g.moveTo(-10, 60 + rand(i, 1) * 130); g.bezierCurveTo(70, 40 + rand(i, 2) * 170, 160, 40 + rand(i, 3) * 170, 250, 60 + rand(i, 4) * 130); g.stroke(); } }
    if (now.clump > 0.02) { g.globalAlpha = now.clump * 0.9; for (let i = 0; i < 30; i++) { const y = 40 + rand(i, 2) * 165, low = 182 + rand(i, 5) * 40; g.fillStyle = i % 3 ? '#ffffff' : '#ece4d0'; g.beginPath(); g.arc(20 + rand(i, 1) * 200 + Math.sin(t * 0.4 + i) * 3, y + (low - y) * now.low, 11 + rand(i, 3) * 12, 0, 7); g.fill(); } }
    if (now.strand > 0.02) { g.globalAlpha = now.strand; g.strokeStyle = '#8c5fc7'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 90; i++) { const x = 25 + (i / 90) * 190, y = 120 + Math.sin(i * 0.55 + t * 0.4) * 42 + Math.cos(i * 0.21) * 28; g.lineTo(x + Math.sin(i * 0.9) * 13, y * (1 - now.low) + (192 + Math.sin(i * 0.55) * 15) * now.low); } g.stroke(); }
    if (now.protein > 0.02) { g.globalAlpha = now.protein; for (let i = 0; i < 24; i++) { const y = 25 + rand(i, 8) * 185 + Math.cos(t * 0.7 + i) * 5; g.fillStyle = ['#e58a4e', '#d9678b', '#e2b23f'][i % 3]; g.beginPath(); g.arc(20 + rand(i, 7) * 200 + Math.sin(t * 0.6 + i) * 6, y + (180 + rand(i, 5) * 38 - y) * now.low, 3.5 + rand(i, 9) * 3, 0, 7); g.fill(); } }
    if (now.cells + now.open > 0.02) for (let i = 0; i < 9; i++) { const y = 45 + rand(i, 12) * 155, x = 38 + rand(i, 11) * 165; g.save(); g.globalAlpha = Math.min(1, now.cells + now.open * 0.35); g.translate(x + Math.sin(t * 0.5 + i) * 5, y + (178 + rand(i, 5) * 30 - y) * now.low * now.cells + Math.cos(t * 0.6 + i) * 4); g.rotate(rand(i, 13) * 3 + Math.sin(t * 0.3 + i) * 0.15); g.fillStyle = `rgba(233,196,106,${0.75 * now.cells})`; g.strokeStyle = '#a77b1e'; g.lineWidth = 2.4; g.setLineDash(now.open > 0.4 ? [9, 9] : []); g.beginPath(); g.roundRect(-27, -12, 54, 24, 12); g.fill(); g.stroke(); g.setLineDash([]); if (now.cells > 0.3) { g.strokeStyle = '#8c5fc7'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 24; k++) g.lineTo(-16 + k * 0.95, Math.sin(k * 1.1) * 5); g.stroke(); g.strokeStyle = '#2f7ff0'; for (const q of [[13, -4], [17, 4]]) { g.beginPath(); g.arc(q[0], q[1], 3.2, 0, 7); g.stroke(); } } g.restore(); }
    if (now.salt > 0.02) { g.globalAlpha = now.salt; g.fillStyle = '#7d93a3'; for (let i = 0; i < 46; i++) { const y = (rand(i, 22) * 260 + t * (4 + 80 * now.flow)) % 260 - 10; g.fillRect(rand(i, 21) * S, y, 4, 4); } }
    if (now.rings > 0.02) { g.globalAlpha = now.rings; for (let i = 0; i < 11; i++) { const free = 1 - now.held, a = rand(i, 31) * 6 + t * 0.25 * free; let y = 35 + rand(i, 33) * 170 + Math.cos(t * 0.5 + i) * 7 * free; y += (30 + rand(i, 34) * 105 - y) * now.low; y += (75 + rand(i, 35) * 95 - y) * now.held; ring(28 + ((i * 0.618) % 1) * 184 + Math.sin(t * 0.4 + i) * 7 * free, y, 10 + rand(i, 36) * 4, a); } }
    if (now.pieces > 0.02) { g.globalAlpha = now.pieces; g.strokeStyle = '#8c5fc7'; g.lineWidth = 3; for (let i = 0; i < 17; i++) { g.save(); g.translate(24 + rand(i, 41) * 192 + Math.sin(t * 0.5 + i) * 6, 34 + rand(i, 42) * 172 + Math.cos(t * 0.45 + i) * 6); g.rotate(rand(i, 43) * 6 + t * 0.12); g.beginPath(); for (let k = 0; k <= 10; k++) g.lineTo(-11 + k * 2.2, Math.sin(k * 0.9 + i) * 4); g.stroke(); g.restore(); } }
    if (now.drops > 0.02) { g.globalAlpha = now.drops * 0.85; for (let i = 0; i < 15; i++) { g.fillStyle = '#e5484d'; g.beginPath(); g.arc(26 + rand(i, 51) * 188 + Math.sin(t * 0.7 + i) * 5, 32 + rand(i, 52) * 176 + Math.cos(t * 0.6 + i) * 6, 4 + rand(i, 53) * 5, 0, 7); g.fill(); } }
    g.globalAlpha = 1; g.restore(); g.lineWidth = 9; g.strokeStyle = '#d5dde1'; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 5, 0, 7); g.stroke(); g.lineWidth = 2; g.strokeStyle = '#ffffff'; g.stroke();
    if (canvas.offsetParent) requestAnimationFrame(draw); else running = false;
  }
  let running = false;
  return {
    /** Shows one state, with the damage of a mistake if there is one. Returns the sentence for it in both languages. */
    show(name, damage) {
      goal = STATES[name]; let text = goal.text; for (const [states, change, words] of DAMAGE[damage] ?? []) if (states.includes(name)) { goal = { ...goal, ...change }; text = words ?? text; }
      if (!running) { running = true; requestAnimationFrame(draw); } return text;
    } };
}
