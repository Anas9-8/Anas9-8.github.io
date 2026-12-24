import { $, el, t, lang, onLanguage, table } from '../assets/site.js';
import { parse } from './parser.js';
import { connectSteps } from '../assets/stage.js';
import { VIEWS, createScene } from './scene.js';

const FIELDS = { organism: ['Organismus', 'Organism'], taxon_id: ['Taxon-ID (NCBI)', 'Taxon ID (NCBI)'], tissue: ['Gewebe', 'Tissue'], collection_date: ['Entnahme', 'Collected'], disease: ['Krankheit', 'Disease'], geographic_location: ['Land', 'Country'], age: ['Alter', 'Age'], sex: ['Geschlecht', 'Sex'] };
const ASK = { organism: ['Von welchem Organismus stammt die Probe?', 'Which organism is the sample from?'], tissue: ['Aus welchem Gewebe stammt sie?', 'Which tissue is it from?'], collection_date: ['In welchem Jahr wurde sie entnommen?', 'In which year was it collected?'] };
const EXAMPLES = ['Mouse liver 2021', '45-year-old female patient, blood, diabetes, Berlin 2024', 'sample delivered yesterday'];
const bench = createScene($('#stage'));
const mark = connectSteps(bench?.stage, $('.steps'), Object.values(VIEWS));
let data = null, failed = false, query = null;
let answers = {};      // what the visitor filled in after a question

function result() {
  const { found } = parse($('#text').value, data.words);
  for (const [key, value] of Object.entries(answers)) if (value && !found[key]) {
    found[key] = value;
    if (key === 'organism') found.taxon_id = Object.values(data.words.organisms).find(([name]) => name === value)[1];
  }
  return found;
}

const required = ['organism', 'tissue', 'collection_date'];
/** The parts of the sentence that were recognised, to highlight them in the notebook. */
function words() {
  const { found } = parse($('#text').value, data.words), lower = $('#text').value.toLowerCase();
  const alias = (list, value) => Object.entries(list).filter(([w, v]) => (Array.isArray(v) ? v[0] : v) === value && w !== 'man' && w !== 'us' && lower.includes(w)).map(([w]) => w);
  return [...alias(data.words.organisms, found.organism), ...alias(data.words.countries, found.geographic_location), ...[found.tissue, found.disease, found.collection_date].filter(Boolean).flatMap((x) => x.toLowerCase().split(' '))];
}
const labelRows = (found, missing) => [...required, 'disease', 'geographic_location'].map((key) => [t(...FIELDS[key]), found[key] ?? (missing.includes(key) ? t('fehlt', 'missing') : '–'), missing.includes(key)]);

function showRecord() {
  const found = result();
  const missing = required.filter((f) => !found[f]);
  $('#status').replaceChildren(el('span', { class: `tag ${missing.length ? 'warn' : 'ok'}` }, missing.length ? t(`! Es fehlen ${missing.length} Pflichtangaben`.replace('fehlen 1 Pflichtangaben', 'fehlt 1 Pflichtangabe'), `! ${missing.length} required ${missing.length === 1 ? 'detail' : 'details'} missing`) : t('✓ Bereit zur Prüfung durch einen Menschen', '✓ Ready for a person to check')));
  bench?.relabel($('#text').value, words(), labelRows(found, missing), missing.length);
  $('#record').replaceChildren(table([t('Angabe', 'Detail'), t('Wert', 'Value')], Object.entries(FIELDS).map(([key, [de, en]]) => [t(de, en), found[key] != null ? String(found[key]) : el('span', { class: 'note' }, missing.includes(key) || (key === 'taxon_id' && missing.includes('organism')) ? t('fehlt', 'missing') : t('nicht angegeben', 'not provided'))])));
}

function showQuestions() {
  const { found } = parse($('#text').value, data.words);
  const choices = { organism: [...new Set(Object.values(data.words.organisms).map(([name]) => name))], tissue: data.words.tissues };
  $('#questions').replaceChildren(...Object.keys(ASK).filter((key) => !found[key]).map((key) => {
    const id = `ask-${key}`;
    const field = choices[key]
      ? el('select', { id }, el('option', { value: '' }, t('Bitte wählen', 'Please choose')), ...choices[key].map((v) => el('option', { selected: answers[key] === v }, v)))
      : el('input', { id, inputmode: 'numeric', maxlength: 4, placeholder: '2024', value: answers[key] ?? '' });
    field.addEventListener('input', () => { answers[key] = key === 'collection_date' && !/^(19|20)\d{2}$/.test(field.value) ? '' : field.value; showRecord(); });
    return el('div', { class: 'ask' }, el('label', { for: id }, t(...ASK[key])), field);
  }));
}

function showSearch() {
  const date = new Date(data.recorded).toLocaleDateString(lang() === 'de' ? 'de-DE' : 'en-GB', { dateStyle: 'long' });
  $('#recorded').textContent = t(`Antworten von biosamples-mcp vom ${date}. Die Datenbank erlaubt keine direkte Suche von fremden Webseiten.`, `Answers of biosamples-mcp from ${date}. The database does not allow direct searches from other websites.`);
  $('#searches').replaceChildren(...Object.keys(data.searches).map((q) => el('button', { class: 'btn', type: 'button', lang: 'en', 'aria-pressed': String(q === query), onclick: () => { query = q; showSearch(); mark(5); bench?.lift(data.searches[q].rows.length); [...document.querySelectorAll('#searches button')].find((b) => b.textContent === q).focus(); } }, q)));
  const s = data.searches[query];
  const ignored = s.not_filtered.map((k) => t(...FIELDS[k])).join(', ');
  $('#results').replaceChildren(table([t('Nummer', 'Accession'), t('Organismus', 'Organism'), t('Gewebe', 'Tissue'), t('Krankheit', 'Disease')],
    s.rows.map((r) => [el('a', { href: `https://www.ebi.ac.uk/biosamples/samples/${encodeURIComponent(r.accession)}`, rel: 'noopener' }, r.accession), r.organism, r.tissue, r.disease || el('span', { class: 'note' }, t('nicht angegeben', 'not provided'))])),
  ignored ? el('p', { class: 'note' }, t(`Erkannt, aber nicht gefiltert: ${ignored}`, `Recognised but not filtered: ${ignored}`)) : '');
}

function render() {
  if (failed) { $('#fehler').textContent = t('Die Wortlisten konnten nicht geladen werden. Bitte laden Sie die Seite neu.', 'The word lists could not be loaded. Please reload the page.'); $('#fehler').hidden = false; }
  if (!data) { bench?.relabel($('#text').value, [], [], 0); return; }
  showQuestions(); showRecord(); showSearch();
}
$('#text').addEventListener('input', () => { if (data) { answers = {}; showQuestions(); showRecord(); } });
$('#examples').replaceChildren(...EXAMPLES.map((x) => el('button', { class: 'btn', type: 'button', lang: 'en', onclick: () => { $('#text').value = x; answers = {}; if (data) { showQuestions(); showRecord(); } } }, x)));
$('#los').addEventListener('click', () => {
  if (!data) return;
  const found = result(), missing = required.filter((f) => !found[f]).length;
  showRecord();
  bench?.play(['organism', 'tissue', 'disease', 'collection_date', 'geographic_location'].filter((k) => found[k]).map((k) => found[k]), missing, mark);
});
onLanguage(render);
fetch('data.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { data = d; [query] = Object.keys(d.searches); }).catch(() => { failed = true; }).then(render);
