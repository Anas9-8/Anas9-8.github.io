// A question to the laboratory instructions: binders, a laptop without network cable, and the original page as proof.
import { createMotion, loadEquipment, screen } from '../assets/kit.js';
import { t } from '../assets/site.js';

// where the camera stands, where it looks, and how many metres (width, height) have to be visible
export const CAMERAS = [
  [[0.5, 1.66, 2.6], [0.25, 1.42, -0.4], [3.5, 1.75], 50], [[-0.62, 1.28, 0.75], [-0.79, 1.06, 0], [0.42, 0.36]], [[0.1, 1.24, 0.7], [0.1, 1.035, -0.08], [0.4, 0.27]],
  [[-0.38, 1.4, 1.15], [-0.36, 1.05, 0], [1.25, 0.36]], [[0.1, 1.24, 0.7], [0.1, 1.035, -0.08], [0.4, 0.27]], [[0.77, 1.5, 0.34], [0.77, 0.93, 0.055], [0.27, 0.27]]];
const FONT = 'Archivo, system-ui, sans-serif', BINDER = { 'SOP-007_2': 's07', 'SOP-012_1': 's12a', 'SOP-012_2': 's12b', 'SOP-015_1': 's15', 'SOP-021_3': 's21' };
const key = (d) => `${d.doc_id}_${d.version}`;

function put(c, s, x, y, size, { bold, color = '#1a2233', max, align = 'left' } = {}) { c.font = `${bold ? 700 : 400} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = align; c.fillText(s, x, y, max); }
const clean = (canvas, color) => { const c = canvas.getContext('2d'); c.fillStyle = color; c.fillRect(0, 0, canvas.width, canvas.height); return c; };
/** Writes text with line breaks and returns the next free line. */
function lines(c, text, x, y, size, width, options = {}) {
  c.font = `${options.bold ? 700 : 400} ${size}px ${FONT}`; const step = size * 1.34;
  for (const row of text.split('\n')) { let now = ''; for (const word of row.split(/\s+/)) { if (now && c.measureText(`${now} ${word}`).width > width) { put(c, now, x, y, size, options); y += step; now = word; } else now = now ? `${now} ${word}` : word; } if (now) { put(c, now, x, y, size, options); y += step; } }
  return y;
}
const day = (iso) => iso.split('-').reverse().join('.');

export function drawSpine(canvas, d, old) {
  const c = clean(canvas, '#fbfbf8'), W = canvas.width, H = canvas.height; c.fillStyle = old ? '#b3261e' : '#1c6b46'; c.fillRect(0, 0, W, 90); put(c, t(old ? 'ALT' : 'GÜLTIG', old ? 'OLD' : 'VALID'), W / 2, 62, 46, { bold: true, color: '#fff', align: 'center', max: W - 16 });
  put(c, d.doc_id.replace('SOP-', ''), W / 2, 190, 88, { bold: true, align: 'center', max: W - 14 }); put(c, `V ${d.version}`, W / 2, 262, 54, { align: 'center' });
  c.save(); c.translate(W / 2 + 22, H - 34); c.rotate(-Math.PI / 2); put(c, d.title, 0, 0, 62, { bold: true, max: H - 340 }); c.restore();
}
/** step: 0 waiting, 1 question, 2 passages found, 3 answer */
function drawLaptop(canvas, w, step, typed = 1) {
  const c = clean(canvas, '#f4f7fa'), W = canvas.width, r = w.row; c.fillStyle = '#12263a'; c.fillRect(0, 0, W, 86); put(c, t('Frage an die Arbeitsanweisungen', 'Question to the working instructions'), 40, 57, 38, { bold: true, color: '#fff' }); put(c, t('ohne Internet', 'no internet'), W - 40, 57, 30, { color: '#9fe0bd', align: 'right', bold: true });
  if (!r) { put(c, t('Bereit', 'Ready'), W / 2, 440, 60, { align: 'center', color: '#5d6b7a' }); return; }
  c.fillStyle = '#dcebf7'; c.beginPath(); c.roundRect(36, 116, W - 72, 160, 22); c.fill(); lines(c, r.question.slice(0, Math.ceil(r.question.length * typed)) + (typed < 1 ? '▌' : ''), 66, 180, 44, W - 140, { bold: true, color: '#12263a' });
  if (step === 1) { put(c, t('Das Sprachmodell läuft auf diesem Laptop.', 'The language model runs on this laptop.'), 66, 360, 36, { color: '#4a5866' }); return; }
  if (step === 2) {
    put(c, t('Diese Stellen passen am besten:', 'These passages fit best:'), 40, 342, 36, { color: '#4a5866' }); let y = 366; const row = (text, sub, color, back) => { c.fillStyle = back; c.beginPath(); c.roundRect(36, y, W - 72, 92, 14); c.fill(); put(c, text, 62, y + 44, 38, { bold: true, color, max: W - 130 }); put(c, sub, 62, y + 80, 28, { color, max: W - 130 }); y += 102; };
    for (const h of r.held_back.slice(0, 1)) row(`✕ ${h.doc_id}, Version ${h.version}`, t(`nicht mehr gültig, jetzt gilt Version ${h.valid_version}`, `no longer valid, version ${h.valid_version} applies now`), '#8f1d16', '#fbe3e0');
    for (const e of r.excerpts.slice(0, r.held_back.length ? 3 : 4)) row(`${e.doc_id}, Version ${e.version}`, `${t('Seite', 'page')} ${e.page}, ${t('Abschnitt', 'section')} ${e.section}`, '#12263a', '#fff'); return;
  }
  const { none, missed, seen: e } = w, y = lines(c, none ? t('Dazu steht nichts in den Anweisungen.', 'The instructions say nothing about this.') : r.answer, 40, 360, r.answer.length > 150 ? 42 : 54, W - 80, { bold: true, color: none ? '#7a4a00' : '#0d5a3a' });
  if (none) { lines(c, missed ? t('Das ist falsch. Ein Mensch findet es an der ähnlichsten Stelle:', 'This is wrong. A person finds it in the most similar passage:') : t('Lieber keine Antwort als eine erfundene.', 'Better no answer than an invented one.'), 40, y + 30, 38, W - 80, { color: '#4a5866' }); if (!missed) return; }
  c.fillStyle = '#12263a'; c.fillRect(0, 640, W, 163); put(c, `${e.doc_id}, Version ${e.version}, ${t('Seite', 'page')} ${e.page}, ${t('Abschnitt', 'section')} ${e.section}`, 40, 700, 36, { bold: true, color: '#fff', max: W - 80 });
  const wrong = r.unsupported_numbers; put(c, missed ? t('ähnlichste Stelle, vom Programm immer angezeigt', 'most similar passage, always shown by the program') : wrong.length ? t(`Achtung: ${wrong.join(', ')} steht in keiner Anweisung`, `Warning: ${wrong.join(', ')} is in no instruction`) : t('✓ geprüft: keine Zahl ist erfunden', '✓ checked: no number is invented'), 40, 762, 36, { color: wrong.length ? '#ffc9a0' : '#9fe0bd', max: W - 80 });
}
/** The original page. The passage behind the answer is marked. */
function drawProof(canvas, w, marked = 1) {
  const c = clean(canvas, '#fdfdfb'), W = canvas.width, r = w.row, e = r ? w.seen : null, doc = e && w.documents.find((d) => d.doc_id === e.doc_id && d.version === e.version);
  if (!doc) { put(c, r ? t('Keine Stelle gefunden', 'No passage found') : t('Hier liegt gleich der Beleg', 'The proof will be here'), W / 2, 560, 54, { align: 'center', color: '#6b7686', max: W - 80 }); return; }
  // The text is as large as the page allows, so it can also be read from a distance
  for (const size of [50, 46, 42, 38, 34]) {
    clean(canvas, '#fdfdfb'); put(c, `${doc.doc_id}, Version ${doc.version}, ${t('gültig ab', 'valid from')} ${day(doc.valid_from)}, ${t('Seite', 'page')} ${e.page}`, 50, 150, 34, { color: '#3a4653', max: W - 100 }); let y = lines(c, doc.title, 50, 232, 62, W - 100, { bold: true }) + 22;
    for (const p of doc.passages.filter((x) => x.page === e.page)) {
      const top = y, hit = p.section === e.section, write = () => { let z = lines(c, p.section, 50, top, size + 5, W - 100, { bold: true }) + 4; for (const l of p.text.split('\n')) z = lines(c, l, 50, z, size, W - 100) + 6; return z; };
      y = write(); if (hit && marked) { c.fillStyle = '#ffdf5e'; c.fillRect(30, top - size - 12, (W - 60) * marked, y - top + 20); write(); } y += 40;
    }
    if (y < canvas.height - 40) break;
  }
}

export async function createDocumentScene(lab, documents) {
  const part = await loadEquipment(lab, 'docs.glb'), m = createMotion(lab), laptop = screen(lab, part('screen_laptop'), 1280, 803), proof = screen(lab, part('screen_proof'), 900, 1273, { paper: true });
  const binders = documents.map((d) => { const name = BINDER[key(d)], body = part(`binder_${name}`), label = screen(lab, part(`screen_${name}`), 200, 850, { paper: true }); body.attach(part(`screen_${name}`)); return { d, body, label, home: body.position.clone(), old: documents.some((o) => o.doc_id === d.doc_id && o.version > d.version) }; });
  const show = (s, draw, ...a) => { draw(s.canvas, ...a); s.update(); }, away = (b, out) => [b.home.x, b.home.y, b.home.z + out];
  const wanted = (w) => { const e = w.row && w.seen; return e && binders.find((b) => key(b.d) === key(e)); };
  function rest(i, w) { binders.forEach((b) => { show(b.label, drawSpine, b.d, b.old); b.body.position.copy(b.home); }); if (i >= 3 && i <= 5) wanted(w)?.body.position.set(...away(wanted(w), 0.09)); show(laptop, drawLaptop, w, i <= 1 ? 0 : i === 2 ? 1 : i === 3 ? 2 : 3); show(proof, drawProof, i === 5 || i === 0 ? w : { documents, row: null }); }
  return {
    paint: (w) => rest(Number(document.querySelector('#lab').dataset.station ?? 0), w),
    show: (i, w) => m.play(async () => {
      rest(i, w);
      if (i === 1) { await m.wait(1.4); for (const b of binders.filter((x) => x.d.doc_id === 'SOP-012')) { await m.move(b.body, away(b, 0.05), 0.6); await m.wait(0.7); await m.move(b.body, b.home.toArray(), 0.5); } }
      if (i === 2) { show(laptop, drawLaptop, w, 1, 0); await m.wait(1.1); let last = -1; await m.tween(2.2, (_, x) => { const n = Math.round(x * 24); if (n !== last) { last = n; show(laptop, drawLaptop, w, 1, x); } }); }
      if (i === 3) {
        binders.forEach((b) => b.body.position.copy(b.home)); show(laptop, drawLaptop, w, 1); await m.wait(1.2); const right = wanted(w), held = binders.filter((b) => w.row.held_back.some((h) => key(h) === key(b.d)));
        if (!right) for (const b of binders) { await m.move(b.body, away(b, 0.05), 0.3); await m.move(b.body, b.home.toArray(), 0.3); }
        for (const b of held) { await m.move(b.body, away(b, 0.07), 0.6); await m.wait(0.8); await m.move(b.body, b.home.toArray(), 0.4); } if (right) await m.move(right.body, away(right, 0.09), 0.9); show(laptop, drawLaptop, w, 2);
      }
      if (i === 4) { show(laptop, drawLaptop, w, 2); await m.wait(1.4); show(laptop, drawLaptop, w, 3); }
      if (i === 5) { show(proof, drawProof, w, 0); await m.wait(1.4); let last = -1; await m.tween(1.2, (x) => { const n = Math.round(x * 14); if (n !== last) { last = n; show(proof, drawProof, w, x); } }); }
    }),
  };
}
