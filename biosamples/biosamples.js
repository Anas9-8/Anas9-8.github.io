import { $, el, lang, onLanguage, t, table } from '../assets/site.js';
import { createTour } from '../assets/tour.js';
import { createParser } from './parser.js';
import { CAMERAS, FIELD, createSampleScene } from './scene.js';

const EXAMPLES = [
  ['Alles gesagt', 'Everything is there', 'Blut von einer 45 Jahre alten Frau mit Diabetes, entnommen in Heidelberg im Juni 2023', 'Blood from a 45-year-old woman with diabetes, taken in Heidelberg in June 2023'],
  ['Ort und Datum fehlen', 'Place and date are missing', 'Leber einer Maus, gesund', 'Liver of a healthy mouse'],
  ['Mensch oder Maus?', 'Human or mouse?', 'Blut von Mensch oder Maus, Berlin 2023', 'Human or mouse blood, Berlin 2023'],
  ['Datum gibt es nicht', 'Date does not exist', 'Urin eines Mannes aus Mannheim, 31.02.2023', 'Urine of a man from Mannheim, 31.02.2023'],
];
const ASK = {
  organism: ['Von welchem Lebewesen stammt die Probe?', 'Which organism is the sample from?', 'Mensch, Maus oder Ratte', 'human, mouse or rat'], material: ['Was wurde entnommen?', 'What was taken?', 'zum Beispiel Blut', 'for example blood'],
  collection_date: ['Wann wurde die Probe entnommen?', 'When was the sample taken?', '2023-06-15, 2023-06 oder 2023', '2023-06-15, 2023-06 or 2023'], country: ['In welchem Land?', 'In which country?', 'zum Beispiel Deutschland', 'for example Germany'],
  sex: ['Weiblich oder männlich?', 'Female or male?', 'weiblich', 'female'], age: ['Wie alt in Jahren?', 'How old in years?', '45', '45'], disease: ['Gibt es eine Krankheit?', 'Is there a disease?', 'gesund', 'healthy'],
};
const WRONG = { format: ['So sieht ein Datum aus: 2023-06-15, 2023-06 oder 2023.', 'A date looks like this: 2023-06-15, 2023-06 or 2023.'], no_such_date: ['Dieses Datum gibt es nicht.', 'This date does not exist.'], future: ['Dieses Datum liegt in der Zukunft.', 'This date is in the future.'], age: ['Das Alter muss zwischen 0 und 120 liegen.', 'The age must be between 0 and 120.'], sex: ['Bitte weiblich oder männlich.', 'Please say female or male.'], organism: ['Dieses Lebewesen steht nicht auf der Liste.', 'This organism is not on the list.'], empty: ['Die Antwort ist leer.', 'The answer is empty.'] };
let parser = null, archive = null, failed = false, scene = null, example = 0, sentence = '', answers = {};

const work = () => ({ sentence, ...parser.describe(sentence, answers, $('#mensch').checked ? 'human' : 'basic') });
const pick = (i) => { example = i; sentence = lang() === 'de' ? EXAMPLES[i][2] : EXAMPLES[i][3]; answers = {}; $('#satz').value = sentence; };

/** One short explanation per station, in words that need no laboratory knowledge. */
function story(w) {
  const n = w.questions.length, first = w.questions[0], found = Object.keys(w.details).filter((f) => f in FIELD).length;
  return [
    [t('Was ist in diesem Röhrchen?', 'What is in this tube?'), t('Im Gefrierschrank liegen tausende Röhrchen. Ohne gute Beschreibung ist eine Probe wertlos. Hier wird aus einem einfachen Satz eine vollständige Beschreibung.', 'Thousands of tubes lie in the freezer. Without a good description, a sample is worthless. Here a simple sentence becomes a complete description.')],
    [t('Die Forscherin schreibt einen Satz', 'The researcher writes a sentence'), t('So wie sie spricht. Kein langes Formular. Die farbigen Wörter hat das Programm erkannt.', 'Just as she speaks. No long form. The coloured words were recognised by the program.')],
    [t('Das Programm sortiert die Wörter', 'The program sorts the words'), t(`${found} Angaben hat es gefunden. Rechts steht jedes Mal das Wort, aus dem sie stammt. So kann jeder nachsehen.`, `It found ${found} details. On the right is the word each one came from. So anyone can check.`)],
    n ? [t('Es fragt nach und rät nicht', 'It asks and does not guess'), t(`${n === 1 ? 'Eine Angabe ist' : `${n} Angaben sind`} offen. Zum Beispiel: ${ASK[first.field][0]} Antworten Sie hier für die Forscherin.`, `${n === 1 ? 'One detail is' : `${n} details are`} open. For example: ${ASK[first.field][1]} Answer here for the researcher.`)]
      : [t('Alles Wichtige ist da', 'Everything important is there'), t('Lebewesen, Material, Datum und Land sind bekannt. Fehlt etwas, fragt das Programm nach und erfindet nichts.', 'Organism, material, date and country are known. If something is missing, the program asks and invents nothing.')],
    w.record ? [t('Das Etikett wird gedruckt', 'The label is printed'), t('Jetzt passt die Beschreibung auf das Etikett und in das weltweite Archiv. Abschicken muss ein Mensch selbst.', 'Now the description fits on the label and into the worldwide archive. A person has to submit it.')]
      : [t('Noch kein Etikett', 'No label yet'), t('Der Drucker wartet. Solange etwas fehlt, gibt es kein Etikett. Das schützt vor Proben, die später niemand versteht.', 'The printer is waiting. As long as something is missing, there is no label. This prevents samples nobody understands later.')],
    w.record ? [t('Ab in die Gefrierbox', 'Off into the freezer box'), t('Auch in zehn Jahren weiß jeder, was in diesem Röhrchen ist.', 'Even in ten years, everyone knows what is in this tube.')]
      : [t('Dieses Röhrchen bleibt ohne Namen', 'This tube stays without a name'), t('Genau das passiert heute oft. Beantworten Sie die Fragen weiter unten, dann bekommt es sein Etikett.', 'This often happens today. Answer the questions further down and it gets its label.')],
  ];
}
const NAMES = [['Überblick', 'Overview', 'M3 10l7-6 7 6M5 9v7h10V9'], ['Satz', 'Sentence', 'M4 16l1-4 9-9 3 3-9 9zM12 5l3 3'], ['Verstehen', 'Understand', 'M4 5h5M4 10h5M4 15h5M12 5h4M12 10h4M12 15h4'], ['Nachfragen', 'Ask', 'M7 7a3 3 0 1 1 4 3c-1 .5-1 1-1 2M10 15.5h.1'], ['Etikett', 'Label', 'M3 7l5-4h9v14H8l-5-4zM8 10h.1M11 8h4M11 12h4'], ['Röhrchen', 'Tube', 'M7 3h6M8 3v11a2 2 0 0 0 4 0V3M8 9h4']];
const PLACES = [null, [-0.86, 0.95, 0.1], [-0.42, 1.44, -0.17], [-0.1, 1.44, -0.17], [0.34, 1.06, 0.04], [0.72, 1, 0.06]];   // where the names stand in the room
const tour = createTour($('#lab'), { room: 'biosamples', cameras: CAMERAS, show: (i) => scene.show(i, work()),
  words: () => ({ name: t('biosamples-mcp, Proben richtig beschreiben', 'biosamples-mcp, describing samples properly'), question: t('Was ist in diesem Röhrchen?', 'What is in this tube?'), hint: t('Fehlt eine Angabe, versteht in zehn Jahren niemand mehr die Probe.', 'If one detail is missing, nobody understands the sample in ten years.') }), stations: () => {
  if (!parser) return NAMES.map((n) => ({ name: t(n[0], n[1]), icon: n[2], title: '', text: '' }));
  const w = work(), fact = w.record ? ['ok', t('Vollständig', 'Complete')] : ['warn', `${t('Offen', 'Open')}: ${w.questions.map((q) => t(...FIELD[q.field])).join(', ')}`];
  return story(w).map(([title, text], i) => ({ name: t(NAMES[i][0], NAMES[i][1]), icon: NAMES[i][2], at: PLACES[i], title, text, fact: i >= 3 ? fact : null, extra: i === 3 && w.questions.length ? question(w.questions[0], 'schnell', () => { tour.go(3); ($('#schnell') ?? $('#next')).focus({ preventScroll: true }); }) : null }));
} });

const MISSING = ['Die Wortlisten konnten nicht geladen werden. Prüfen Sie die Verbindung und laden Sie die Seite neu.', 'The word lists could not be loaded. Check your connection and reload the page.'];
function render() {
  $('#fehler').hidden = !failed; if (failed) $('#fehler').textContent = t(...MISSING);
  $('#wahl').replaceChildren(...EXAMPLES.map(([de, en], i) => el('button', { type: 'button', disabled: !parser, 'aria-pressed': String(i === example), onclick: () => { pick(i); render(); $(`#wahl button:nth-child(${i + 1})`).focus({ preventScroll: true }); tour.go(3); } }, t(de, en))),
    el('button', { type: 'button', disabled: !parser, 'aria-pressed': String(example < 0), onclick: () => { $('#eigene').scrollIntoView(); $('#satz').focus({ preventScroll: true }); } }, t('Selbst schreiben …', 'Write your own …')));
  if (!parser) return;
  const w = work(); $('#lab').dataset.result = w.status; scene?.paint(w); tour.draw(); understood(w); ask(w); gap();
}
function understood(w) {
  const rows = Object.entries(w.details).filter(([f]) => f in FIELD);
  $('#felder').replaceChildren(rows.length ? table([t('Angabe', 'Detail'), t('Wert', 'Value'), t('Woher', 'From')], rows.map(([f, d]) => [t(...FIELD[f]), el('b', {}, String(d.value)), d.from === 'answer' ? t('Ihre Antwort', 'your answer') : `„${d.from}“`])) : el('p', { class: 'empty' }, t('Noch nichts erkannt. Versuchen Sie: Blut, Maus, Berlin, 2023.', 'Nothing recognised yet. Try: blood, mouse, Berlin, 2023.')));
  $('#datensatz').hidden = !w.record; $('#datensatz pre').textContent = w.record ? JSON.stringify(w.record, null, 2) : '';
}
/** One open question with a field for the answer. */
function question(q, id, after) {
  const [de, en, hintDe, hintEn] = ASK[q.field], why = q.reason === 'unclear' ? t(`Im Satz passt beides: ${q.choice.join(' oder ')}. `, `Both fit in the sentence: ${q.choice.join(' or ')}. `) : q.reason === 'wrong' ? `${t(...WRONG[q.problem])} ` : '';
  const input = el('input', { id, maxlength: 60, value: answers[q.field] ?? '', placeholder: t(hintDe, hintEn) });
  return el('form', { class: 'frage', onsubmit: (e) => { e.preventDefault(); if (!input.value.trim()) { input.focus(); return; } answers[q.field] = input.value.trim(); render(); after(); } }, el('label', { for: id }, why + t(de, en)), el('div', { class: 'row' }, input, el('button', { class: 'btn' }, t('Antworten', 'Answer'))));
}
/** One field per open question. The fields stay in place while somebody types. */
function ask(w) {
  const typing = document.activeElement?.id?.startsWith('frage-') ? document.activeElement.id : null;
  $('#fragen').replaceChildren(...(w.questions.length ? [el('h3', {}, t('Bitte noch sagen', 'Please also say')), ...w.questions.map((q) => question(q, `frage-${q.field}`, () => ($('#fragen input') ?? $('#los')).focus({ preventScroll: true })))] : [el('p', {}, el('span', { class: 'tag ok' }, t('✓ Vollständig', '✓ Complete')))]));
  if (typing) document.getElementById(typing)?.focus({ preventScroll: true });
}
/** What the public archive looks like today: recorded with the same tool. */
function gap() {
  const day = new Date(archive.date).toLocaleDateString(lang() === 'de' ? 'de-DE' : 'en-GB'), a = archive.answers[0], none = a.counts['not stated'];
  $('#zahl').textContent = t(`${none} von ${a.looked_at}`, `${none} of ${a.looked_at}`);
  $('#gemessen').textContent = t(`öffentlichen Blutproben zu Diabetes nennen weder Land noch Datum der Entnahme. Gelesen am ${day} mit diesem Werkzeug im Archiv BioSamples, die ersten ${a.looked_at} Treffer.`, `public blood samples related to diabetes state neither the country nor the date of collection. Read on ${day} with this tool in the BioSamples archive, the first ${a.looked_at} matches.`);
  $('#archiv').replaceChildren(table([t('Frage an das Archiv (aufgezeichnet)', 'Question to the archive (recorded)'), t('angesehen', 'looked at'), t('passt', 'fits'), t('Land oder Datum fehlt', 'country or date missing'), t('passt nicht', 'does not fit')], archive.answers.map((x) => [x.question, String(x.looked_at), String(x.counts.fits), String(x.counts['not stated']), String(x.counts['does not fit'])])));
}

$('#satz').addEventListener('input', (e) => { sentence = e.target.value; example = -1; answers = {}; render(); });
$('#mensch').addEventListener('change', render);
$('#los').addEventListener('click', () => { $('#lab').scrollIntoView(); tour.go(1); });
onLanguage(() => { if (example >= 0) pick(example); render(); });
const get = async (file) => { const r = await fetch(file); if (!r.ok) throw new Error(r.status); return r.json(); };
Promise.all([get('data.json'), get('archive.json')]).then(([data, recorded]) => { parser = createParser(data); archive = recorded; pick(0); }).catch(() => { failed = true; })
  .then(() => { render(); if (failed) { tour.fail(MISSING); return; } tour.start(async (lab) => { scene = await createSampleScene(lab); scene.paint(work()); }); });
