import { $, el, t, lang, onLanguage } from '../assets/site.js';
import { band, loadForest } from './forest.js';
import { connectSteps } from '../assets/stage.js';
import { VIEWS, createScene } from './scene.js';

const num = (n) => n.toLocaleString(lang() === 'de' ? 'de-DE' : 'en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const IDS = ['age', 'diag', 'med', 'stays'];
const LEVEL = { LOW: ['ok', 'Niedrig', 'Low'], MEDIUM: ['warn', 'Mittel', 'Medium'], HIGH: ['bad', 'Hoch', 'High'] };
const NAMES = { age: ['Alter', 'Age'], stays: ['Aufenthalte', 'Stays'], diag: ['Diagnosen', 'Diagnoses'], med: ['Medikamente', 'Medications'] };
const forest = createScene($('#stage'));
connectSteps(forest?.stage, $('.steps'), Object.values(VIEWS));
let predict = null, info = null, failed = false;

const patient = () => [...IDS.map((id) => Number($(`#${id}`).value)), Number($('[name=sex]:checked').value)];

function render() {
  for (const id of IDS) $(`output[for=${id}]`).textContent = $(`#${id}`).value;
  if (failed) { $('#fehler').textContent = t('Das Modell konnte nicht geladen werden. Prüfen Sie die Verbindung und laden Sie die Seite neu.', 'The model could not be loaded. Check your connection and reload the page.'); $('#fehler').hidden = false; $('#answer').replaceChildren(); return; }
  if (!predict) return;
  const p = patient(), score = predict(p), [tone, de, en] = LEVEL[band(score)];
  $('#answer').replaceChildren(el('span', { class: 'score' }, num(score)), el('span', { class: `tag ${tone}` }, t(de, en)),
    el('div', { class: 'meter' }, el('i', { style: `left:${score * 100}%` })),
    el('div', { class: 'scale' }, ...[0, 0.3, 0.6, 1].map((v) => el('span', { style: `left:${v * 100}%` }, num(v)))));
  const sex = p[4] ? t('männlich', 'male') : t('weiblich', 'female');
  forest?.show({ votes: predict.votes(p), score, text: num(score), word: t(de, en), rows: [...Object.entries(NAMES).map(([id, n]) => [t(...n), $(`#${id}`).value]), [t('Geschlecht', 'Sex'), sex]] });
  $('#whatif').replaceChildren(...Array.from({ length: 11 }, (_, stays) => {
    const s = predict([p[0], p[1], p[2], stays, p[4]]);
    return el('div', { class: stays === p[3] ? 'now' : '', title: num(s) }, el('b', {}, num(s).slice(1)), el('i', { style: `height:${s * 100}px` }), el('span', {}, String(stays)));
  }));
  const right = Math.round((100 * info.tp) / (info.tp + info.fp)), found = Math.round((100 * info.tp) / (info.tp + info.fn));
  for (const [id, n] of [['#d1', right], ['#d2', found]]) $(id).replaceChildren(...Array.from({ length: 100 }, (_, i) => el('i', { class: i < n ? 'on' : '' })));
  $('#t1').textContent = t(`${right} richtig, ${100 - right} falscher Alarm. Ohne Modell wären es 11.`, `${right} correct, ${100 - right} false alarms. Without a model it would be 11.`);
  $('#t2').textContent = t(`${found} erkannt, ${100 - found} übersehen.`, `${found} found, ${100 - found} missed.`);
}
const set = (age, stays, diag, med) => { for (const [id, v] of Object.entries({ age, stays, diag, med })) $(`#${id}`).value = v; render(); record(); };
$('#low').addEventListener('click', () => set(45, 0, 4, 8));
$('#high').addEventListener('click', () => set(75, 6, 9, 22));
$('#form').addEventListener('input', render);
// The real service writes every answer to its database. The screen in the scene shows that idea.
$('#form').addEventListener('change', record);
function record() {
  if (!predict) return;
  const p = patient(), score = predict(p);
  forest?.record(`${t(`${p[0]} Jahre, ${p[3]} Aufenthalte`, `Age ${p[0]}, ${p[3]} stays`)}`, `${num(score)} ${t(LEVEL[band(score)][1], LEVEL[band(score)][2])}`);
}
$('#form').addEventListener('submit', (e) => e.preventDefault());
onLanguage(render);
render();
const get = async (file) => { const r = await fetch(file); if (!r.ok) throw new Error(r.status); return r; };
Promise.all([get('forest.bin').then((r) => r.arrayBuffer()), get('model.json').then((r) => r.json())])
  .then(([bin, json]) => { info = json; predict = loadForest(bin, json); }).catch(() => { failed = true; }).then(render);
