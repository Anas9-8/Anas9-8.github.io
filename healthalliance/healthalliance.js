import { $, el, t, lang, onLanguage } from '../assets/site.js';
import { createTour } from '../assets/tour.js';
import { loadForest } from './forest.js';
import { STEPS, orderCalls, requiredSteps } from './followup.js';
import { PATIENTS, features } from './patients.js';
import { CAMERAS, createClinicScene } from './scene.js';

const num = (n) => n.toLocaleString(lang() === 'de' ? 'de-DE' : 'en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const word = (pair) => t(...pair);
const people = PATIENTS.map((p) => ({ ...p })), decisions = {}, ticked = new Set();
let predict = null, measured = null, chosen = 'A', capacity = 2, share = '0.20', scene = null, failed = false;

/** Works out everything the scene and the page show. */
function work() {
  const person = people.find((p) => p.id === chosen), scores = Object.fromEntries(people.map((p) => [p.id, predict(features(p))]));
  const list = orderCalls(scores, capacity).map(([id, call]) => ({ p: people.find((p) => p.id === id), score: scores[id], call, decision: decisions[id]?.kind ?? (id === chosen && call && !decisions[id] ? 'open' : null) }));
  return { people, person, capacity, list, score: scores[chosen], votes: predict.votes(features(person)), steps: requiredSteps(person.medicines, person.complex, person.care), mine: list.find((x) => x.p.id === chosen), place: list.findIndex((x) => x.p.id === chosen) + 1 };
}

/** One short explanation per station, in words that need no medical knowledge. */
function story(w) {
  const name = word(w.person.name), high = w.votes.filter((v) => v >= 0.5).length, open = w.mine.call;
  return [
    [t('Wer braucht nach dem Krankenhaus zuerst einen Anruf?', 'Who needs a call first after hospital?'), t('Manche Menschen kommen kurz nach der Entlassung wieder ins Krankenhaus. Ein Anruf zu Hause kann Fragen klären. Aber das Team hat nur Zeit für wenige Anrufe. Wer zuerst?', 'Some people are back in hospital soon after going home. A call at home can answer questions. But the team only has time for a few calls. Who comes first?')],
    [t('Sechs Menschen gehen heute nach Hause', 'Six people go home today'), t(`Jede Mappe ist ein Mensch. Wir sehen uns ${name} an: ${w.person.age} Jahre, ${w.person.stays} Aufenthalte im letzten Jahr.`, `Each folder is one person. We look at ${name}: age ${w.person.age}, ${w.person.stays} stays in the past year.`)],
    [t('Zuerst die Pflichten', 'Duties first'), t(`Diese Liste folgt festen Regeln. Für ${name} sind ${w.steps.length} von 5 Punkten nötig. Der Computer darf hier nichts weglassen.`, `This list follows fixed rules. ${name} needs ${w.steps.length} of 5 items. The computer may not leave anything out here.`)],
    [t('100 kleine Bäume stimmen ab', '100 little trees vote'), t(`Jede Lampe ist ein Entscheidungsbaum. Er hat aus früheren Fällen gelernt. Rot heißt: kommt eher zurück. Grün heißt: eher nicht. ${high} von 100 sagen eher zurück. Der Durchschnitt ist ${num(w.score)}.`, `Each lamp is a decision tree that learned from past cases. Red means: more likely to come back. Green means: less likely. ${high} of 100 lean towards coming back. The average is ${num(w.score)}.`)],
    [t('Die Liste sortiert die Anrufe', 'The list sorts the calls'), t(`Der höchste Wert steht oben. ${name} ist auf Platz ${w.place}. Heute sind ${w.capacity} Anrufe möglich. Unten rechts können Sie die Zahl ändern.`, `The highest score is at the top. ${name} is in place ${w.place}. ${w.capacity} calls are possible today. You can change the number at the bottom right.`)],
    [t('Ein Mensch entscheidet', 'A person decides'), open ? t('Die Pflegekraft ruft an, oder sie schreibt auf, warum es nicht nötig ist. Entscheiden Sie selbst.', 'The nurse calls, or writes down why it is not needed. Decide for yourself.') : t(`Für ${name} ist heute kein Anruf frei. Die Pflichten bleiben. Das Team kann die Reihenfolge jederzeit ändern.`, `There is no call left for ${name} today. The duties remain. The team can change the order at any time.`)],
  ];
}
const NAMES = [['Überblick', 'Overview', 'M3 10l7-6 7 6M5 9v7h10V9'], ['Mappen', 'Folders', 'M3 5h5l2 2h7v9H3z'], ['Pflichten', 'Duties', 'M3 5l2 2 3-4M3 13l2 2 3-4M11 5h6M11 13h6'], ['Bäume', 'Trees', 'M10 3l5 7H5zM10 10v7'], ['Liste', 'List', 'M4 5h12M4 10h8M4 15h5'], ['Anruf', 'Call', 'M5 3h3l1 4-2 1c1 3 2 4 5 5l1-2 4 1v3c-7 1-13-5-12-12z']];
/** The decision at the last station: call, or give a reason. Afterwards it can be taken back. */
function decision(w) {
  const act = (value) => { if (value) decisions[chosen] = value; else delete decisions[chosen]; render(); tour.go(5); $('#now .extra button')?.focus({ preventScroll: true }); }, press = (label, value) => el('button', { type: 'button', onclick: () => act(value) }, label), reason = t('Tochter hilft zu Hause', 'daughter helps at home');
  return decisions[chosen] ? press(t('Zurücknehmen', 'Undo')) : w.mine.call ? el('div', { class: 'two' }, press(t('Anrufen', 'Call'), { kind: 'called', reason: '' }), press(`${t('Nicht nötig', 'Not needed')}: ${reason}`, { kind: 'skipped', reason })) : null;
}
const factOf = (w) => { const d = decisions[chosen]; return d?.kind === 'called' ? ['ok', t('Angerufen', 'Called')] : d ? ['ok', `${t('Nicht nötig', 'Not needed')}: ${d.reason}`] : w.mine.call ? ['ok', t('Anruf anbieten', 'Offer a call')] : ['warn', t('Kein freier Anruf', 'No call left')]; };
const PLACES = [null, [-1.02, 1, 0.1], [-0.68, 0.93, 0.1], [-0.24, 1.4, -0.12], [0.32, 1.44, -0.16], [0.87, 1.02, 0.05]];   // where the names stand in the room
const tour = createTour($('#lab'), { room: 'healthalliance', cameras: CAMERAS, show: (i) => scene.show(i, work()),
  words: () => ({ name: t('HealthAlliance, Nachsorge nach dem Krankenhaus', 'HealthAlliance, care after hospital'), question: t('Wen ruft das Team zuerst an?', 'Whom does the team call first?'), hint: t('Das Modell sortiert nur die Liste. Entscheiden muss ein Mensch.', 'The model only sorts the list. A person has to decide.') }), stations: () => {
  if (!predict) return NAMES.map((n) => ({ name: t(n[0], n[1]), icon: n[2], title: '', text: '' }));
  const w = work(), facts = [null, null, null, ['warn', `${t('Durchschnitt', 'Average')} ${num(w.score)}`], factOf(w), factOf(w)];
  return story(w).map(([title, text], i) => ({ name: t(NAMES[i][0], NAMES[i][1]), icon: NAMES[i][2], at: PLACES[i], title, text, fact: facts[i], extra: i === 5 ? decision(w) : null }));
} });

function choose(id) { chosen = id; for (const key of ['age', 'stays', 'diag', 'med', 'medicines']) $(`#${key}`).value = person()[key]; $('#complex').checked = person().complex; $('#care').checked = person().care; render(); $(`#wahl [data-id=${id}]`)?.focus({ preventScroll: true }); }
const person = () => people.find((p) => p.id === chosen);

const MISSING = ['Das Modell konnte nicht geladen werden. Prüfen Sie die Verbindung und laden Sie die Seite neu.', 'The model could not be loaded. Check your connection and reload the page.'];
function render() {
  $('#fehler').hidden = !failed; if (failed) $('#fehler').textContent = t(...MISSING);
  $('output[for=capacity]').textContent = capacity;
  $('#wahl').replaceChildren(...people.map((p) => el('button', { type: 'button', 'data-id': p.id, disabled: !predict, 'aria-pressed': String(p.id === chosen), onclick: () => { choose(p.id); tour.go(Math.max(1, tour.station)); } }, word(p.name))));
  if (!predict) { $('#faelle').replaceChildren(el('p', { class: 'empty' }, failed ? t('Ohne Modell gibt es keine Reihenfolge. Die Pflichten gelten trotzdem für jeden.', 'Without the model there is no order. The duties still apply to everyone.') : t('Modell wird geladen …', 'Loading the model …'))); return; }
  const w = work(); $('#lab').dataset.result = w.list.map((x) => x.p.id).join(''); scene?.paint(w); tour.draw();
  $('#wer').textContent = t(`Sie ändern gerade: ${word(w.person.name)} (Wert ${num(w.score)}, Platz ${w.place} von 6). Oben im Zimmer können Sie jemand anderen wählen.`, `You are changing: ${word(w.person.name)} (score ${num(w.score)}, place ${w.place} of 6). Choose someone else in the room above.`);
  for (const key of ['age', 'stays', 'diag', 'med', 'medicines']) $(`output[for=${key}]`).textContent = person()[key];
  $('#faelle').replaceChildren(...w.list.map(card)); benefit();
}

/** One patient on the list: fixed duties on the left, the optional call on the right. */
function card({ p, score, call }, place) {
  const done = decisions[p.id], reason = `grund-${p.id}`;
  const decide = (kind, text = '') => { decisions[p.id] = { kind, reason: text }; chosen = p.id; render(); $(`#fall-${p.id}`).focus({ preventScroll: true }); };
  const input = el('input', { id: reason, maxlength: 120, placeholder: t('zum Beispiel: Tochter wohnt dort', 'for example: daughter lives there') }), note = el('p', { class: 'error', role: 'alert', hidden: true }, t('Bitte schreiben Sie einen kurzen Grund.', 'Please write a short reason.'));
  return el('article', { class: `fall${call ? ' call' : ''}`, id: `fall-${p.id}`, tabindex: -1 }, el('div', { class: 'who' }, el('b', {}, `${place + 1}. ${word(p.name)}`), el('span', {}, `${p.age} ${t('Jahre', 'years')}, ${t('Wert', 'score')} ${num(score)}`)),
    el('ul', { class: 'duties' }, ...requiredSteps(p.medicines, p.complex, p.care).map((id) => { const key = `${p.id}-${id}`; return el('li', {}, el('label', { class: 'tick' }, el('input', { type: 'checkbox', checked: ticked.has(key), onchange: (e) => (e.target.checked ? ticked.add(key) : ticked.delete(key)) }), el('span', {}, t(STEPS[id][0], STEPS[id][1]), el('small', {}, ` ${STEPS[id][2]}`)))); })),
    el('div', { class: 'decide' }, done ? el('p', {}, el('span', { class: 'tag ok' }, done.kind === 'called' ? t('Angerufen', 'Called') : t('Nicht nötig', 'Not needed')), done.reason ? ` ${done.reason}` : '', ' ', el('button', { type: 'button', class: 'btn small', onclick: () => { delete decisions[p.id]; render(); $(`#fall-${p.id}`).focus({ preventScroll: true }); } }, t('Zurücknehmen', 'Undo')))
      : call ? el('form', { novalidate: true, onsubmit: (e) => { e.preventDefault(); if (input.value.trim()) decide('skipped', input.value.trim()); else { note.hidden = false; input.focus(); } } }, el('button', { type: 'button', class: 'btn primary', onclick: () => decide('called') }, t('Angerufen', 'Called')), el('label', { for: reason }, t('oder Grund, warum nicht', 'or the reason why not')), el('div', { class: 'row' }, input, el('button', { class: 'btn' }, t('Nicht nötig', 'Not needed'))), note)
        : el('p', { class: 'muted' }, t('Heute kein freier Anruf', 'No call left today'), ' ', el('button', { type: 'button', class: 'btn small', onclick: () => decide('called') }, t('Trotzdem anrufen', 'Call anyway')))));
}

/** What the order is worth, measured on stays the model never saw. */
function benefit() {
  const found = Math.round(measured.found_by_calls[share] * 100), called = Math.round(Number(share) * 100);
  $('#share').replaceChildren(...Object.keys(measured.found_by_calls).map((s) => el('button', { type: 'button', class: 'btn', 'aria-pressed': String(s === share), onclick: () => { share = s; benefit(); $('#share [aria-pressed=true]').focus(); } }, t(`${Math.round(s * 100)} von 100 anrufen`, `Call ${Math.round(s * 100)} of 100`))));
  for (const [id, n] of [['#d1', found], ['#d2', called]]) $(id).replaceChildren(...Array.from({ length: 100 }, (_, i) => el('i', { class: i < n ? 'on' : '' })));
  $('#t1').textContent = t(`${found} von 100 Menschen, die zurückkamen, hätten einen Anruf bekommen. ${100 - found} nicht.`, `${found} of 100 people who came back would have received a call. ${100 - found} would not.`);
  $('#t2').textContent = t(`${called} von 100. Wer zufällig anruft, erreicht genau so viele.`, `${called} of 100. Calling at random reaches just that many.`);
}

$('#capacity').addEventListener('input', (e) => { capacity = Number(e.target.value); render(); });
$('#form').addEventListener('input', (e) => { person()[e.target.id] = e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value); render(); });
$('#form').addEventListener('submit', (e) => e.preventDefault());
onLanguage(render); render();
const get = async (file) => { const r = await fetch(file); if (!r.ok) throw new Error(r.status); return r; };
Promise.all([get('forest.bin').then((r) => r.arrayBuffer()), get('model.json').then((r) => r.json()), get('followup.json').then((r) => r.json())])
  .then(([bin, json, numbers]) => { predict = loadForest(bin, json); measured = numbers; }).catch(() => { failed = true; })
  .then(() => { if (failed) { render(); tour.fail(MISSING); return; } choose(chosen); tour.start(async (lab) => { scene = await createClinicScene(lab, people.length); scene.paint(work()); }); });
