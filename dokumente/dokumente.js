import { $, el, lang, onLanguage, t, table } from '../assets/site.js';
import { createTour } from '../assets/tour.js';
import { bestPassage, keywordSearch, unsupportedNumbers } from './pruefen.js';
import { CAMERAS, createDocumentScene } from './scene.js';

const ASK = [[0, 'Röhrchen gebrochen', 'Broken tube'], [8, 'Kühlschrank zu warm', 'Fridge too warm'], [4, 'Pipette kalibrieren', 'Calibrate a pipette'], [5, 'Das Modell irrt sich', 'The model is wrong'], [12, 'Steht nicht drin', 'Not in there']];
let documents = null, recorded = null, scene = null, chosen = 0, failed = false;
// seen: the passage a person reads. If the model overlooked the answer, it is the most similar passage.
const work = () => { const row = recorded.rows[chosen], none = row.status === 'not_found', missed = none && !row.right; return { documents, row, none, missed, seen: none ? (missed ? row.excerpts[0] : null) : row.excerpts[row.evidence] }; }, place = (e) => `${e.doc_id}, Version ${e.version}, ${t('Seite', 'page')} ${e.page}, ${t('Abschnitt', 'section')} ${e.section}`;
const date = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString(lang() === 'de' ? 'de-DE' : 'en-GB');

/** One short explanation per station, in words that need no technical knowledge. */
function story() {
  const { row: r, none, missed, seen: e } = work(), held = r.held_back[0];
  return [
    [t('Fragen statt blättern', 'Ask instead of leafing through'), t('Wenn etwas passiert, muss die richtige Stelle im Ordner schnell gefunden sein. Dieser Laptop kennt alle Ordner und antwortet, ganz ohne Internet. Das Labor ist erfunden.', 'When something happens, the right passage must be found quickly. This laptop knows all binders and answers, without any internet. The laboratory is invented.')],
    [t('Zwei Ordner mit demselben Namen', 'Two binders with the same name'), t('Für die Zentrifuge gibt es eine alte und eine neue Anweisung. Früher hieß es 10 Minuten warten, heute 30. Wer den alten Ordner nimmt, bringt sich in Gefahr.', 'For the centrifuge there is an old and a new instruction. It used to say wait 10 minutes, now it is 30. Whoever takes the old binder is at risk.')],
    [t('Jemand fragt in eigenen Worten', 'Somebody asks in their own words'), t('Die Frage bleibt auf diesem Laptop. Darum ist kein Netzwerkkabel eingesteckt.', 'The question stays on this laptop. That is why no network cable is plugged in.')],
    none && !missed ? [t('Der Laptop sucht in allen Ordnern', 'The laptop searches all binders'), t('Er findet ähnliche Stellen, aber keine passt wirklich zur Frage.', 'It finds similar passages, but none of them really fits the question.')]
      : [t('Er sucht nur in gültigen Ordnern', 'It only searches valid binders'), held ? t(`Die alte Version ${held.version} von ${held.doc_id} passt auch, wird aber zurückgestellt. Benutzt wird nur die gültige Version ${held.valid_version}.`, `The old version ${held.version} of ${held.doc_id} fits too, but is put back. Only the valid version ${held.valid_version} is used.`) : t(`Am besten passt ${e.doc_id}. Alte Versionen werden nie benutzt.`, `${e.doc_id} fits best. Old versions are never used.`)],
    missed ? [t('Hier irrt sich das kleine Modell', 'Here the small model is wrong'), t('Es sagt, dazu steht nichts in den Anweisungen. Das stimmt nicht: Die Suche hatte die richtige Stelle schon gefunden.', 'It says the instructions contain nothing about this. That is not true: the search had already found the right passage.')]
      : none ? [t('Keine erfundene Antwort', 'No invented answer'), t('Wenn nichts in den Anweisungen steht, sagt das Programm das auch so.', 'If the instructions say nothing, the program says exactly that.')]
      : [t('Kurze Antwort mit genauer Stelle', 'A short answer with the exact place'), t('Dazu Ordner, Seite und Abschnitt. Jede Zahl wird mit der Anweisung verglichen.', 'With binder, page and section. Every number is compared with the instruction.')],
    missed ? [t('Darum zeigt das Programm immer die ähnlichste Stelle', 'So the program always shows the most similar passage'), t('Auch ohne Antwort sieht der Mensch, wo er nachlesen kann. So geht nichts verloren.', 'Even without an answer, people see where to read. So nothing gets lost.')]
      : none ? [t('Darum bleibt das Blatt leer', 'So the sheet stays empty'), t('Kein Beleg, keine Antwort. Jetzt weiß man, dass eine Anweisung fehlt.', 'No proof, no answer. Now people know that an instruction is missing.')]
      : [t('Der Mensch liest selbst nach', 'People read it themselves'), t('Die Stelle ist gelb markiert. So muss niemand der KI blind glauben.', 'The passage is marked in yellow. So nobody has to trust the AI blindly.')],
  ];
}
const NAMES = [['Überblick', 'Overview', 'M3 10l7-6 7 6M5 9v7h10V9'], ['Ordner', 'Binders', 'M4 3h5v14H4zM11 3h5v14h-5zM5.5 7h2M12.5 7h2'], ['Frage', 'Question', 'M7 7a3 3 0 1 1 4 3c-1 .5-1 1-1 2M10 15.5h.1'], ['Suche', 'Search', 'M8.5 3a5.5 5.5 0 1 0 0 11a5.5 5.5 0 0 0 0-11M13 13l4 4'], ['Antwort', 'Answer', 'M3 4h14v9H9l-4 4v-4H3z'], ['Beleg', 'Proof', 'M5 2h7l4 4v12H5zM8 11l2 2 3-4']];
const PLACES = [null, [-0.8, 1.25, 0], [0.02, 1.2, -0.13], null, [0.22, 1.2, -0.13], [0.74, 0.95, 0.1]];   // where the names stand in the room
const tour = createTour($('#lab'), { room: 'dokumente', cameras: CAMERAS, show: (i) => scene.show(i, work()),
  words: () => ({ name: t('Wissensassistent für Dokumente', 'Knowledge assistant for documents'), question: t('Woher weiß die KI das?', 'How does the AI know that?'), hint: t('Jede Antwort zeigt ihren Beleg. Kein Beleg, keine Antwort.', 'Every answer shows its proof. No proof, no answer.') }), stations: () => {
  if (!recorded) return NAMES.map((n) => ({ name: t(n[0], n[1]), icon: n[2], title: '', text: '' }));
  const { row: r, none, missed, seen: e } = work(), fact = missed ? ['bad', t('Vom Modell übersehen', 'Overlooked by the model')] : none ? ['warn', t('Nicht in den Anweisungen', 'Not in the instructions')] : [r.status === 'found' ? 'ok' : 'warn', `${e.doc_id}, Version ${e.version}, ${t('Seite', 'page')} ${e.page}`];
  return story().map(([title, text], i) => ({ name: t(NAMES[i][0], NAMES[i][1]), icon: NAMES[i][2], at: PLACES[i], title, text, fact: i >= 3 ? fact : null }));
} });

const MISSING = ['Die Daten konnten nicht geladen werden. Prüfen Sie die Verbindung und laden Sie die Seite neu.', 'The data could not be loaded. Check your connection and reload the page.'];
function render() {
  $('#fehler').hidden = !failed; if (failed) $('#fehler').textContent = t(...MISSING);
  $('#wahl').replaceChildren(...ASK.map(([n, de, en], i) => el('button', { type: 'button', disabled: !recorded, 'aria-pressed': String(n === chosen), onclick: () => { chosen = n; $('#antwort').value = recorded.rows[n].answer; render(); $(`#wahl button:nth-child(${i + 1})`).focus({ preventScroll: true }); tour.go(4); } }, t(de, en))));
  if (!recorded) return;
  $('#lab').dataset.result = work().row.status; scene?.paint(work()); tour.draw(); judge(); find(); measured();
}
/** The visitor may change the recorded answer. The same check as in the Python code runs here. */
function judge() {
  const r = work().row, passages = r.excerpts, answer = $('#antwort').value, wrong = unsupportedNumbers(answer, passages), at = bestPassage(answer, passages), box = $('#urteil');
  if (!answer.trim()) { box.className = 'verdict'; box.textContent = t('Schreiben Sie eine Antwort.', 'Write an answer.'); return; }
  if (wrong.length) { box.className = 'verdict warn'; box.textContent = t(`Achtung: ${wrong.join(' und ')} steht in keiner der gefundenen Stellen. Bitte im Original nachlesen.`, `Warning: ${wrong.join(' and ')} is in none of the passages found. Please read the original.`); }
  else if (at === null || r.status === 'not_found') { box.className = 'verdict warn'; box.textContent = t('Zu dieser Antwort gibt es keinen Beleg.', 'There is no proof for this answer.'); }
  else { box.className = 'verdict ok'; box.textContent = t(`Keine Zahl ist erfunden. Beleg: ${place(passages[at])}`, `No number is invented. Proof: ${place(passages[at])}`); }
}
function find() {
  const q = $('#frage').value, day = $('#tag').value, box = $('#treffer');
  if (!q.trim() || !day) { box.replaceChildren(el('p', { class: 'empty' }, t('Schreiben Sie eine Frage, zum Beispiel: Röhrchen gebrochen, wie lange warten?', 'Write a question in German, for example: Röhrchen gebrochen, wie lange warten?'))); return; }
  const hits = keywordSearch(q, documents, day);
  box.replaceChildren(...(hits.length ? hits.map((h) => el('article', { class: 'hit' }, el('p', { class: 'where' }, place({ ...h, doc_id: h.doc.doc_id, version: h.doc.version })), el('p', { lang: 'de' }, h.text.replaceAll('\n', ' ')), el('p', { class: 'since' }, `${t('gültig ab', 'valid from')} ${date(h.doc.valid_from)}`))) : [el('p', { class: 'empty' }, t(`Am ${date(day)} steht dazu nichts in einer gültigen Anweisung.`, `On ${date(day)}, no valid instruction says anything about this.`))]));
}
function measured() {
  const rows = recorded.rows, n = rows.length, right = rows.filter((r) => r.right).length, places = rows.filter((r) => r.right && r.place_right).length, fresh = rows.filter((r) => r.fresh), good = fresh.filter((r) => r.right).length;
  $('#stand').textContent = t(`${right} von ${n} Antworten waren richtig, bei ${places} stimmte auch die Stelle. Die letzten ${fresh.length} Fragen hat das Programm vorher nie gesehen, davon waren ${good} richtig. Gemessen am ${date(recorded.recorded)}. Das sind wenige Fragen an kurze, erfundene Anweisungen, kein allgemeiner Wert.`, `${right} of ${n} answers were right, for ${places} the place was right too. The program had never seen the last ${fresh.length} questions before, ${good} of them were right. Measured on ${date(recorded.recorded)}. These are few questions about short, invented instructions, not a general value.`);
  $('#tabelle').replaceChildren(table([t('Frage', 'Question'), t('Antwort (aufgezeichnet)', 'Answer (recorded)'), t('Stelle', 'Place'), t('Richtig?', 'Right?')], rows.map((r) => [r.question, r.answer, r.status === 'not_found' || r.evidence == null ? '–' : place(r.excerpts[r.evidence]), el('span', { class: `tag ${r.right && r.place_right ? 'ok' : 'warn'}` }, r.right ? (r.place_right ? t('✓ ja', '✓ yes') : t('Stelle falsch', 'wrong place')) : t('✕ nein', '✕ no'))])));
}

$('#antwort').addEventListener('input', judge); $('#frage').addEventListener('input', find); $('#tag').addEventListener('input', find);
onLanguage(render);
const get = async (file) => { const r = await fetch(file); if (!r.ok) throw new Error(r.status); return r.json(); };
Promise.all([get('documents.json'), get('answers.json')]).then(([d, a]) => { documents = d; recorded = a; $('#antwort').value = a.rows[0].answer; const now = new Date(); $('#tag').value = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10); $('#frage').value = 'Röhrchen gebrochen, wie lange warten?'; }).catch(() => { failed = true; })
  .then(() => { render(); if (failed) { tour.fail(MISSING); return; } tour.start(async (lab) => { scene = await createDocumentScene(lab, documents); scene.paint(work()); }); });
