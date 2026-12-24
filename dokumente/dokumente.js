import { $, el, t, lang, onLanguage, table } from '../assets/site.js';
import { connectSteps } from '../assets/stage.js';
import { VIEWS, createScene } from './scene.js';

const machine = createScene($('#stage'));
const mark = connectSteps(machine?.stage, $('.steps'), Object.values(VIEWS));
let data = null, failed = false, current = 0;
const seconds = (ms) => (ms / 1000).toLocaleString(lang() === 'de' ? 'de-DE' : 'en-GB', { maximumFractionDigits: 1 });

function render() {
  if (failed) { $('#fehler').textContent = t('Die aufgezeichneten Antworten konnten nicht geladen werden. Bitte laden Sie die Seite neu.', 'The recorded answers could not be loaded. Please reload the page.'); $('#fehler').hidden = false; }
  if (!data) return;
  const date = new Date(data.recorded).toLocaleDateString(lang() === 'de' ? 'de-DE' : 'en-GB', { dateStyle: 'long' });
  $('#recorded').textContent = t(`Echte Antworten vom ${date}, erzeugt auf einem Laptop mit dem Modell ${data.model}. Fehler sind nicht herausgenommen.`, `Real answers from ${date}, produced on a laptop with the model ${data.model}. Mistakes were not removed.`);
  $('#questions').replaceChildren(...data.rows.map((r, i) => el('button', { type: 'button', 'aria-pressed': String(i === current), onclick: () => { current = i; render(); machine?.play(r, { onStep: mark }); $(`#questions button:nth-child(${i + 1})`).focus({ preventScroll: true }); } }, r.question)));
  const r = data.rows[current];
  $('#answer').replaceChildren(
    el('h3', {}, r.question), el('p', { class: 'say' }, r.answer),
    el('p', {}, el('span', { class: `tag ${r.right ? 'ok' : 'bad'}` }, r.right ? t('✓ richtig', '✓ correct') : t('✕ falsch', '✕ wrong')), ' ', el('span', { class: 'note' }, t(`nach ${seconds(r.latency_ms)} Sekunden`, `after ${seconds(r.latency_ms)} seconds`))),
    el('h3', {}, t('Diese Textstellen hat das Modell bekommen', 'The model was given these passages')),
    ...r.excerpts.map((x) => el('div', { class: 'excerpt' }, el('b', {}, x.source), el('pre', {}, x.text))));
  const right = data.rows.filter((x) => x.right).length, n = data.rows.length;
  $('#score').textContent = t(`${right} von ${n} Antworten waren richtig. Zwei Fragen haben absichtlich keine Antwort in den Dokumenten. Dort muss das Modell das sagen.`, `${right} of ${n} answers were right. Two questions have no answer in the documents on purpose. There the model has to say so.`);
  $('#table').replaceChildren(table([t('Frage', 'Question'), t('Antwort', 'Answer'), t('Bewertung', 'Result')], data.rows.map((x) => [x.question, x.answer, el('span', { class: `tag ${x.right ? 'ok' : 'bad'}` }, x.right ? t('✓ richtig', '✓ correct') : t('✕ falsch', '✕ wrong'))])));
}
onLanguage(() => { render(); if (data) machine?.play(data.rows[current], { quick: true }); });
fetch('data.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { data = d; }).catch(() => { failed = true; }).then(() => { render(); if (data) machine?.play(data.rows[current], { quick: true }); });
