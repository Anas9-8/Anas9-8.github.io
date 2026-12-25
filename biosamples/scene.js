// The way of one sample: a sentence in the notebook, the details on the screen, a printed label, a frozen tube.
import { createMotion, loadEquipment, screen } from '../assets/kit.js';
import { t } from '../assets/site.js';

// where the camera stands, where it looks, and how many metres (width, height) have to be visible
export const CAMERAS = [
  [[0.5, 1.66, 2.6], [0.25, 1.42, -0.4], [3.5, 1.75], 50], [[-0.8, 1.5, 0.55], [-0.84, 0.92, 0.1], [0.34, 0.36]], [[-0.22, 1.3, 0.6], [-0.255, 1.24, -0.17], [0.7, 0.43]],
  [[-0.22, 1.3, 0.6], [-0.255, 1.24, -0.17], [0.7, 0.43]], [[0.362, 1.1, 0.34], [0.34, 0.958, 0.066], [0.11, 0.1]], [[0.74, 1.13, 0.42], [0.722, 0.945, 0.058], [0.13, 0.12]]];
const FONT = 'Archivo, system-ui, sans-serif';
export const FIELD = { organism: ['Lebewesen', 'Organism'], material: ['Material', 'Material'], collection_date: ['Datum', 'Date'], country: ['Land', 'Country'], disease: ['Krankheit', 'Disease'], sex: ['Geschlecht', 'Sex'], age: ['Alter', 'Age'] };
const MARK = { organism: '#bfe3ff', material: '#ffd9a8', collection_date: '#d9f3c0', country: '#f6c9e6', disease: '#ffc9c2', sex: '#e3d5ff', age: '#fff0a8' };

function put(c, s, x, y, size, { bold, color = '#1a2233', max, align = 'left' } = {}) { c.font = `${bold ? 700 : 400} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = align; c.fillText(s, x, y, max); }
const clean = (canvas, color) => { const c = canvas.getContext('2d'); c.fillStyle = color; c.fillRect(0, 0, canvas.width, canvas.height); return c; };

/** The sentence on squared paper. marked: 0 to 1, how far the words are highlighted. */
function drawNote(canvas, w, marked = 1) {
  const c = clean(canvas, '#fbfaf4'), W = canvas.width; c.strokeStyle = '#d6e0ea'; c.lineWidth = 2; for (let k = 0; k < W; k += 37) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, canvas.height); c.stroke(); } for (let k = 0; k < canvas.height; k += 37) { c.beginPath(); c.moveTo(0, k); c.lineTo(W, k); c.stroke(); }
  put(c, t('Meine Probe', 'My sample'), 60, 120, 54, { bold: true, color: '#26337f' });
  const size = w.sentence.length > 130 ? 44 : 56, line = size * 1.62; c.font = `500 ${size}px ${FONT}`;
  const spots = Object.entries(w.details).filter(([f, d]) => f in MARK && d.from !== 'answer').map(([f, d]) => { const a = w.sentence.indexOf(d.from); return { a, b: a + d.from.length, color: MARK[f] }; });
  let x = 60, y = 230, index = 0;
  for (const word of w.sentence.split(/(\s+)/)) {
    const width = c.measureText(word).width; if (x + width > W - 60 && word.trim()) { x = 60; y += line; }
    if (y > canvas.height - 40) break;
    const spot = spots.find((s) => index < s.b && index + word.length > s.a); if (spot && index / w.sentence.length < marked) { c.fillStyle = spot.color; c.fillRect(x - 4, y - size * 0.86, width + 8, size * 1.16); }
    c.fillStyle = '#1b2a5c'; c.textAlign = 'left'; c.fillText(word, x, y); x += width; index += word.length;
  }
}

const NEEDED = ['organism', 'material', 'collection_date', 'country'];
/** The details with the words they came from; with questions = true instead what is complete and what is missing. */
function drawFields(canvas, w, shown = 9, questions = true) {
  const c = clean(canvas, '#0c151f'), W = canvas.width; c.fillStyle = '#132231'; c.fillRect(0, 0, W, 84); put(c, questions ? t('Ist alles Wichtige da?', 'Is everything important there?') : t('Was steht im Satz?', 'What does the sentence say?'), 36, 57, 42, { bold: true, color: '#eaf2f7' });
  const open = Object.fromEntries(w.questions.map((q) => [q.field, q])), rows = Object.keys(FIELD).filter((f) => w.details[f] || open[f]);
  if (!rows.length) put(c, t('Noch nichts erkannt', 'Nothing recognised yet'), 40, 170, 40, { color: '#9db2c0' });
  rows.forEach((f, i) => {
    if (i >= shown) return; const y = 100 + i * 86, d = w.details[f], q = questions && open[f]; c.fillStyle = q ? '#6a4700' : '#14222f'; c.beginPath(); c.roundRect(24, y, W - 48, 78, 12); c.fill(); c.fillStyle = q ? '#ffc14a' : MARK[f]; c.fillRect(24, y + 10, 8, 58);
    put(c, t(...FIELD[f]), 54, y + 51, 34, { color: '#9db2c0' }); if (d) put(c, String(d.value), 310, y + 52, 40, { bold: true, color: '#fff', max: 430 });
    if (q) put(c, q.reason === 'missing' ? t('fehlt, bitte sagen', 'missing, please say') : q.reason === 'unclear' ? `${q.choice.join(t(' oder ', ' or '))}?` : t('stimmt nicht', 'not correct'), W - 50, y + 51, 34, { bold: true, color: '#ffd27a', align: 'right', max: d ? 420 : 820 });
    else if (d && questions) put(c, NEEDED.includes(f) ? t('✓ da', '✓ there') : t('freiwillig', 'optional'), W - 50, y + 51, 34, { bold: NEEDED.includes(f), color: NEEDED.includes(f) ? '#8be3b4' : '#9db2c0', align: 'right' });
    else if (d) put(c, d.from === 'answer' ? t('Ihre Antwort', 'your answer') : `„${d.from}“`, W - 50, y + 51, 32, { color: '#7fc9f0', align: 'right', max: 440 }); else put(c, '…', 310, y + 50, 40, { color: '#7f93a3' });
  });
}
function drawLabel(canvas, w, small) {
  const c = clean(canvas, '#fdfdfb'), W = canvas.width; if (!w.record) { put(c, t('noch leer', 'still empty'), W / 2, canvas.height / 2, small ? 60 : 52, { align: 'center', color: '#98a0ae', max: W - 40 }); return; }
  const v = (f) => String(w.details[f]?.value ?? ''), rows = [v('organism'), v('material'), v('collection_date'), v('country')]; c.fillStyle = '#1a2233'; c.fillRect(0, 0, W, 14); rows.forEach((s, i) => put(c, s, 26, 86 + i * (small ? 82 : 92), i ? 52 : 58, { bold: !i, max: W - 52 })); if (!small) put(c, t('ENTWURF, ohne Nummer', 'DRAFT, no number yet'), 26, canvas.height - 34, 34, { color: '#8a3b00', bold: true, max: W - 52 });
}

export async function createSampleScene(lab) {
  const part = await loadEquipment(lab, 'bio.glb'), m = createMotion(lab), display = (name, w, h, paper = true) => screen(lab, part(`screen_${name}`), w, h, { paper });
  const note = display('note', 760, 1109), main = display('main', 1272, 720, false), label = display('label', 420, 642), tube = display('tube', 520, 420), paper = part('screen_label'), sample = part('sample'); sample.attach(part('screen_tube'));
  const home = sample.position.clone(), out = paper.position.clone();
  const show = (s, draw, ...a) => { draw(s.canvas, ...a); s.update(); };
  function rest(i, w) { show(note, drawNote, w, i === 0 ? 0 : 1); show(main, drawFields, w, 9, i !== 2); show(label, drawLabel, w); show(tube, drawLabel, w, true); paper.position.copy(out); sample.position.copy(home); if (i === 5 && w.record) sample.position.y += 0.026; }
  return {
    paint: (w) => rest(Number(document.querySelector('#lab').dataset.station ?? 0), w),
    show: (i, w) => m.play(async () => {
      rest(i, w);
      if (i === 1) { show(note, drawNote, w, 0); await m.wait(1.4); let last = -1; await m.tween(2, (_, x) => { const step = Math.round(x * 14); if (step !== last) { last = step; show(note, drawNote, w, x * 1.05); } }); }
      if (i === 2 || i === 3) { show(main, drawFields, w, 0, i === 3); await m.wait(1.1); for (let k = 1; k <= 7; k++) { show(main, drawFields, w, k, i === 3); await m.wait(0.35); } }
      if (i === 4 && w.record) { paper.position.set(out.x, out.y + 0.012, out.z - 0.034); await m.wait(1.2); await m.move(paper, out.toArray(), 2.2); }
      if (i === 5 && w.record) { sample.position.copy(home); sample.position.y += 0.085; await m.wait(1.2); await m.move(sample, [home.x, home.y + 0.026, home.z], 1.6); await m.wait(1.4); }
    }),
  };
}
