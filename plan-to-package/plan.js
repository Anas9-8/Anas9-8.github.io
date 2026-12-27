import { $, el, lang, onLanguage, t } from '../assets/site.js';
import { createTour } from '../assets/tour.js';
import { LICENCES, TYPES, check, crate, facts, fair, pack, question, zip } from './pruefen.js';
import { CAMERAS, createArchiveScene } from './scene.js';

const MOST = 300, LARGEST = 150e6;   // files and bytes a browser can handle well
let examples = null, failed = false, scene = null, chosen = 0, answers = {}, own = null;
const bytesOf = ([, text, coded]) => (coded ? Uint8Array.from(atob(text), (c) => c.charCodeAt(0)) : new TextEncoder().encode(text));
const now = () => (chosen < 0 ? own : examples[chosen]);

/** Everything the page and the room need to know about the chosen folder. */
function work() {
  const { plan, seen } = now(), results = check(plan, seen, answers), done = results.every((r) => r.ok); let licence = answers.licence;
  if (!licence) { const ref = plan.dmp.dataset.flatMap((d) => d.distribution ?? []).flatMap((x) => x.license ?? [])[0]?.license_ref; licence = Object.keys(LICENCES).find((k) => LICENCES[k] === ref || k === ref); }
  return { plan, files: seen, results, done, licence };
}

/** One short explanation per station, in words that need no knowledge about research data. */
function story(w) {
  const open = w.results.filter((r) => !r.ok), stop = open.filter((r) => !r.ask), q = question(w.results), n = open.length;
  return [
    [t('Passt der Ordner zum Plan?', 'Does the folder match the plan?'), t('Vor einer Reise schreibt man eine Packliste. Vor einem Forschungsprojekt schreibt man einen Datenplan. Am Ende vergleicht jemand Liste und Koffer. Genau das passiert hier.', 'Before a journey you write a packing list. Before a research project you write a data plan. In the end somebody compares list and suitcase. That is what happens here.')],
    [t('Der Plan: Was ist versprochen?', 'The plan: what was promised?'), t('Welche Daten entstehen, in welchem Format, wer ist verantwortlich, wer darf sie benutzen und wo werden sie aufbewahrt. In der Forschung heißt das Data Management Plan, kurz DMP.', 'Which data are made, in which format, who is responsible, who may use them and where they are kept. In research this is called a data management plan, DMP for short.')],
    [t('Der Ordner: Was ist wirklich da?', 'The folder: what is really there?'), t(`${w.files.length} Dateien. Das Programm öffnet jede, zählt Zeilen und Spalten und berechnet eine Prüfsumme, also einen Fingerabdruck der Datei.`, `${w.files.length} files. The program opens each one, counts rows and columns and calculates a checksum, a fingerprint of the file.`)],
    [n ? t(`${n} von 10 Punkten ${n === 1 ? 'ist' : 'sind'} offen`, `${n} of 10 points ${n === 1 ? 'is' : 'are'} open`) : t('Plan und Ordner passen zusammen', 'Plan and folder match'), t('Zehn feste Regeln. Grün passt. Gelb kann ein Mensch mit einem Satz klären. Bei Rot muss sich der Ordner ändern.', 'Ten fixed rules. Green is fine. Yellow can be settled by a person with one sentence. Red means the folder has to change.')],
    stop.length ? [t('Stopp, so nicht ins Archiv', 'Stop, not into the archive like this'), stop.slice(0, 2).map((r) => t(r.why.de, r.why.en)).join('. ').replaceAll('..', '.')] : q ? [t('Es fragt nach und rät nicht', 'It asks and does not guess'), t('Nur die Forscherin weiß es. Antworten Sie hier für sie.', 'Only the researcher knows. Answer here for her.')] : [t('Keine Frage offen', 'No open question'), t('Alles ist gesagt. Fehlt etwas, fragt das Programm nach und erfindet nichts.', 'Everything is said. If something is missing, the program asks and invents nothing.')],
    w.done ? [t('Das Paket bekommt sein Etikett', 'The package gets its label'), t('Dateien und Beschreibung kommen in eine Kiste. Das Etikett heißt RO-Crate. Menschen und Computer können es lesen, auch in zehn Jahren.', 'Files and description go into one box. The label is called RO-Crate. People and computers can read it, even in ten years.')] : [t('Die Kiste bleibt offen', 'The box stays open'), t('Solange ein Punkt offen ist, gibt es kein Etikett. So kommt nichts Halbfertiges ins Archiv.', 'As long as one point is open, there is no label. So nothing half-finished enters the archive.')],
    [t('Der FAIR-Bericht nennt Gründe', 'The FAIR report gives reasons'), t('FAIR heißt: auffindbar, zugänglich, verträglich und wiederverwendbar. Zu jedem Buchstaben steht, warum er grün oder gelb ist.', 'FAIR means findable, accessible, interoperable and reusable. For every letter it says why it is green or yellow.')],
  ];
}
const NAMES = [['Überblick', 'Overview', 'M3 10l7-6 7 6M5 9v7h10V9'], ['Plan', 'Plan', 'M5 3h10v14H5zM7.5 7l1 1 2-2M12 7.500h1M7.500 12l1 1 2-2M12 12.500h1'], ['Ordner', 'Folder', 'M2.500 5h5l2 2h8v9h-15z'], ['Vergleich', 'Compare', 'M10 3v14M4 6h12M4 6l-2 5h4zM16 6l-2 5h4z'], ['Nachfragen', 'Ask', 'M7 7a3 3 0 1 1 4 3c-1 .5-1 1-1 2M10 15.5h.1'], ['Paket', 'Package', 'M3 7l7-4 7 4v7l-7 4-7-4zM3 7l7 4 7-4M10 11v7'], ['FAIR', 'FAIR', 'M4 10l4 4 8-9']];
const PLACES = [null, [-1.28, 0.95, 0.1], [-0.68, 1.18, -0.05], [-0.1, 1.5, -0.17], [0.22, 1.5, -0.17], [0.98, 1.2, 0.1], [0.4, 1.32, -0.17]];   // where the names stand in the room
const tour = createTour($('#lab'), { room: 'plan-to-package', cameras: CAMERAS, show: (i) => scene.show(i, work()),
  words: () => ({ name: t('Plan to Package, vom Datenplan zum Datenpaket', 'Plan to Package, from data plan to data package'), question: t('Passt der Ordner zum Plan?', 'Does the folder match the plan?'), hint: t('Forschungsdaten prüfen, beschreiben und verpacken', 'Check, describe and pack research data') }), stations: () => {
    if (!examples) return NAMES.map((n) => ({ name: t(n[0], n[1]), icon: n[2], title: '', text: '' }));
    const w = work(), open = w.results.filter((r) => !r.ok), fact = open.length ? ['warn', `${t('Offen', 'Open')}: ${open.map((r) => t(r.de, r.en)).slice(0, 2).join(', ')}${open.length > 2 ? ` +${open.length - 2}` : ''}`] : ['ok', t('Alle zehn Regeln erfüllt', 'All ten rules met')], q = question(w.results), blocked = w.results.some((r) => !r.ok && !r.ask);
    return story(w).map(([title, text], i) => ({ name: t(NAMES[i][0], NAMES[i][1]), icon: NAMES[i][2], at: PLACES[i], title, text, fact: i >= 3 && i !== 4 ? fact : null, extra: i === 4 && q && !blocked ? ask(q, 'schnell', () => { tour.go(work().done ? 5 : 4); ($('#schnell') ?? $('#next')).focus({ preventScroll: true }); }) : null }));
  } });

/** One question with a field or with choices. Examples offer their own answer. */
function ask(q, id, after) {
  const give = (text) => { if (!text.trim()) return; answers[q.id] = text.trim(); render(); after(); }, input = el('input', { id, maxlength: 400, autocomplete: 'off' }), hint = now().answers?.[q.id];
  return el('form', { class: 'frage', onsubmit: (e) => { e.preventDefault(); if (input.value.trim()) give(input.value); else input.focus(); } }, el('label', { for: id }, t(q.de, q.en)), answers[q.id] ? el('p', { class: 'note' }, t('Diese Antwort reicht noch nicht.', 'This answer is not enough yet.')) : null,
    el('div', { class: 'row' }, ...(q.choices ? q.choices.map((c, i) => el('button', { type: 'button', class: 'btn', ...(i ? {} : { id }), onclick: () => give(c) }, c)) : [input, el('button', { class: 'btn' }, t('Antworten', 'Answer')), hint ? el('button', { type: 'button', class: 'btn', onclick: () => give(hint) }, t('Beispiel einsetzen', 'Use the example')) : null].filter(Boolean))));
}

function pick(i) { chosen = i; answers = {}; render(); }
const MISSING = ['Die Beispiele konnten nicht geladen werden. Prüfen Sie die Verbindung und laden Sie die Seite neu.', 'The examples could not be loaded. Check your connection and reload the page.'];
function render() {
  $('#fehler').hidden = !failed; if (failed) $('#fehler').textContent = t(...MISSING);
  $('#wahl').replaceChildren(...(examples ?? []).map((e, i) => el('button', { type: 'button', 'aria-pressed': String(i === chosen), onclick: () => { pick(i); $(`#wahl button:nth-child(${i + 1})`).focus({ preventScroll: true }); tour.go(3); } }, t(e.de, e.en))),
    el('button', { type: 'button', 'aria-pressed': String(chosen < 0), onclick: () => { $('#eigene').scrollIntoView(); $('#titel').focus({ preventScroll: true }); } }, t('Eigener Ordner …', 'Your own folder …')));
  words(); licences(); if (!examples) return;
  const w = work(); $('#lab').dataset.result = w.done ? 'complete' : 'open'; scene?.paint(w); tour.draw(); result(w); training();
}
const LETTER = { F: ['auffindbar', 'findable'], A: ['zugänglich', 'accessible'], I: ['verträglich', 'interoperable'], R: ['wiederverwendbar', 'reusable'] };
function result(w) {
  $('#name').textContent = chosen < 0 ? w.plan.dmp.title : t(now().de, now().en);
  $('#fair').replaceChildren(...fair(w.results).map((f) => el('div', { class: f.ok ? 'ok' : 'offen' }, el('b', {}, f.letter), el('span', {}, t(...LETTER[f.letter])), el('small', {}, `${f.done} ${t('von', 'of')} ${f.all} ${t('Regeln erfüllt', 'rules met')}`))));
  $('#regeln').replaceChildren(...w.results.map((r) => el('p', { class: r.ok ? 'ok' : r.ask ? 'ask' : 'bad' }, el('i', {}, r.ok ? '✓' : r.ask ? '?' : '✕'), el('b', {}, t(r.de, r.en)), el('span', {}, t(r.why.de, r.why.en)))));
  const stop = w.results.filter((r) => !r.ok && !r.ask), q = question(w.results);
  $('#fragen').replaceChildren(...stop.map((r) => el('p', { class: 'stopp' }, el('b', {}, `${t('Ordner ändern', 'Change the folder')}: `), t(r.why.de, r.why.en))), ...(q ? [ask(q, 'frage', () => ($('#frage') ?? $('#laden')).focus({ preventScroll: true }))] : []));
  $('#paket').hidden = !w.done; if (!w.done) return;
  const real = now().real; $('#etikett').textContent = JSON.stringify(crate(w.plan, w.files, answers), null, 2); $('#laden').textContent = real ? t('Etikett herunterladen (JSON)', 'Download the label (JSON)') : t('Paket herunterladen (ZIP)', 'Download the package (ZIP)');
  $('#laden-text').textContent = real ? t('Die Tabellen selbst bleiben bei Zenodo, das Etikett zeigt dorthin.', 'The tables themselves stay at Zenodo, the label points there.') : t('Mit allen Dateien, dem Plan, dem FAIR-Bericht und dem Etikett.', 'With all files, the plan, the FAIR report and the label.');
}
function save(name, type, bytes) { const a = el('a', { href: URL.createObjectURL(new Blob([bytes], { type })), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); }
$('#laden').addEventListener('click', async () => {
  const w = work(); if (now().real) { save('ro-crate-metadata.json', 'application/ld+json', new TextEncoder().encode(`${$('#etikett').textContent}\n`)); return; }
  save('research-package.zip', 'application/zip', zip(await pack(w.plan, w.files, await now().raw(), answers)));
});
$('#oben').addEventListener('click', () => { $('#lab').scrollIntoView(); tour.go(3); });

// ---- practice: find the files that must not enter the archive like this ----
let ticks = new Set(), judged = false;
function training() {
  const e = examples.find((x) => x.id === 'training'), results = check(e.plan, e.seen), why = new Map(); for (const r of results.filter((x) => !x.ok)) for (const p of r.files) why.set(p, [...(why.get(p) ?? []), t(r.why.de, r.why.en)]);
  const twin = new Map(); for (const f of e.seen) { if (twin.has(f.sha256)) why.set(f.path, [t(`Doppelt: derselbe Inhalt wie ${twin.get(f.sha256)}`, `Double: the same content as ${twin.get(f.sha256)}`)]); else twin.set(f.sha256, f.path); }
  why.set('neu/notiz_final_v2.txt', [t('Steht nicht im Plan. Niemand weiß, wozu sie gehört.', 'Not in the plan. Nobody knows what it belongs to.')]);
  const gap = results.find((r) => r.id === 'explained'); why.set('README.md', [t(`Erklärt nicht alle Spalten: ${gap.open[0]} fehlt`, `Does not explain all columns: ${gap.open[0]} is missing`)]);
  const opened = new Set([...document.querySelectorAll('#dateien details[open]')].map((d) => d.dataset.path));
  $('#dateien').replaceChildren(...e.files.map((f) => { const [path, text, coded] = f, bad = why.has(path), right = ticks.has(path) === bad, png = path.endsWith('.png'), box = el('input', { type: 'checkbox', checked: ticks.has(path), onchange: (ev) => { if (ev.target.checked) ticks.add(path); else ticks.delete(path); if (judged) { judged = false; $('#punkte').textContent = ''; training(); } } });
    const look = el('details', { 'data-path': path }, el('summary', {}, t('Ansehen', 'Open')), png ? el('img', { src: `data:image/png;base64,${text}`, alt: t('Mikroskopbild, erfunden', 'Microscope picture, invented') }) : el('pre', { tabindex: '0' }, coded ? t('PDF-Dokument', 'PDF document') : text)); look.open = opened.has(path);
    return el('div', { class: `file${judged ? (right ? ' right' : ' wrong') : ''}` }, el('label', {}, box, path), judged ? el('p', { class: 'grund' }, `${right ? '✓' : '✕'} ${bad ? why.get(path).join('; ') : t('Diese Datei ist in Ordnung', 'This file is fine')}`) : null, look); }));
  if (judged) { const n = e.files.filter(([p]) => ticks.has(p) === why.has(p)).length; $('#punkte').textContent = t(`${n} von ${e.files.length} richtig. ${n === e.files.length ? 'Sehr gut, genau so arbeitet ein Data Steward.' : 'Lesen Sie die Gründe und versuchen Sie es noch einmal.'}`, `${n} of ${e.files.length} right. ${n === e.files.length ? 'Very good, this is how a data steward works.' : 'Read the reasons and try again.'}`); }
}
$('#pruefen').addEventListener('click', () => { judged = true; training(); }); $('#neu').addEventListener('click', () => { ticks = new Set(); judged = false; $('#punkte').textContent = ''; training(); });

// ---- the visitor's own folder ----
function licences() { const s = $('#lizenz'), old = s.value; s.replaceChildren(el('option', { value: '' }, t('noch offen', 'still open')), ...Object.keys(LICENCES).map((k) => el('option', { value: k }, k))); s.value = old; }
const list = (text) => text.split(',').map((x) => x.trim()).filter(Boolean);
$('#formular').addEventListener('submit', async (e) => {
  e.preventDefault(); const say = (de, en) => { $('#meldung').textContent = t(de, en); $('#meldung').hidden = false; }, v = (id) => $(`#${id}`).value.trim(); $('#meldung').hidden = true;
  const folder = [...$('#ordner').files], given = folder.length ? folder : [...$('#einzeln').files]; if (!given.length) return say('Bitte wählen Sie einen Ordner oder Dateien aus.', 'Please choose a folder or files.');
  if (given.length > MOST || given.reduce((n, f) => n + f.size, 0) > LARGEST) return say('Zu groß für den Browser: höchstens 300 Dateien und 150 MB. Für mehr gibt es die Kommandozeile.', 'Too large for the browser: at most 300 files and 150 MB. For more there is the command line.');
  let plan; const file = $('#planfile').files[0];
  if (file) { try { plan = JSON.parse(await file.text()); if (!Array.isArray(plan.dmp?.dataset) || !plan.dmp.dataset.length) throw 0; plan.dmp.contact ??= {}; for (const d of plan.dmp.dataset) d.title ??= '?'; if (!plan.dmp.dataset.some((d) => given.some((f) => (f.webkitRelativePath.split('/').slice(1).join('/') || f.name).startsWith(d.dataset_id?.identifier ?? '\0')))) for (const d of plan.dmp.dataset) d.dataset_id = { identifier: './', type: 'other' }; } catch { return say('Diese Plan-Datei folgt nicht dem RDA-Standard (dmp.dataset fehlt).', 'This plan file does not follow the RDA standard (dmp.dataset is missing).'); } }
  else plan = { dmp: { title: v('titel'), description: v('text'), language: 'eng', created: new Date().toISOString(), modified: new Date().toISOString(), ethical_issues_exist: 'unknown', dmp_id: { identifier: 'own-plan', type: 'other' }, contact: { name: v('person'), contact_id: { identifier: v('orcid'), type: 'orcid' } }, dataset: [{ dataset_id: { identifier: './', type: 'other' }, title: v('titel'), keyword: list(v('worte')), personal_data: 'no', sensitive_data: 'no', distribution: [{ title: v('titel'), data_access: 'open', format: list(v('formate')).map((x) => TYPES[x.replace('.', '').toLowerCase()] ?? x), ...(v('lizenz') ? { license: [{ license_ref: LICENCES[v('lizenz')], start_date: new Date().toISOString().slice(0, 10) }] } : {}), ...(v('archiv') ? { host: { title: v('archiv') } } : {}) }] }] } };
  const path = (f) => f.webkitRelativePath.split('/').slice(1).join('/') || f.name, use = given.filter((f) => !/(^|\/)(\.|Thumbs\.db)/.test(path(f)) && path(f) !== 'ro-crate-metadata.json'), load = () => Promise.all(use.map(async (f) => [path(f), new Uint8Array(await f.arrayBuffer())]));
  try { own = { plan, raw: load, seen: await Promise.all((await load()).map(([p, b]) => facts(p, b))) }; } catch { return say('Eine Datei konnte nicht gelesen werden.', 'A file could not be read.'); }
  pick(-1); $('#ergebnis').scrollIntoView();
});
const WORDS = [['DMP', 'Data Management Plan: die Packliste für Forschungsdaten', 'Data management plan: the packing list for research data'], ['Metadaten', 'Daten über Daten, zum Beispiel wer, wann und in welcher Einheit', 'Data about data, for example who, when and in which unit', 'Metadata'], ['RO-Crate', 'Ein Ordner mit einem Etikett, das auch Computer lesen', 'A folder with a label that computers can read, too'], ['ORCID', 'Eine feste Nummer für eine Person in der Forschung', 'A permanent number for a person in research'], ['DOI', 'Eine feste Nummer für ein Dokument oder einen Datensatz', 'A permanent number for a document or a dataset'], ['Prüfsumme', 'Der Fingerabdruck einer Datei. Ändert sich ein Zeichen, ändert er sich auch.', 'The fingerprint of a file. If one character changes, it changes, too.', 'Checksum']];
function words() { $('#woerter').replaceChildren(...WORDS.map(([de, a, b, en]) => el('div', {}, el('dt', {}, t(de, en ?? de)), el('dd', {}, t(a, b))))); }

onLanguage(render);
fetch('beispiele.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(async (all) => {
  for (const e of all) { e.raw = async () => e.files.map((f) => [f[0], bytesOf(f)]); e.seen = e.real ? e.files : await Promise.all(e.files.map((f) => facts(f[0], bytesOf(f)))); } examples = all;
}).catch(() => { failed = true; }).then(() => { render(); if (failed) { tour.fail(MISSING); return; } tour.start(async (lab) => { scene = await createArchiveScene(lab); scene.paint(work()); }); });
