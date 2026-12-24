import { $, el, t, lang, onLanguage, download, table } from '../assets/site.js';
import { BEISPIELE, FELDER, NICHT_LESBAR, REGELN, pruefen } from './regeln.js';
import { connectSteps } from '../assets/stage.js';
import { VIEWS, createScene } from './scene.js';

const LABEL_EN = { 'Formular-Nr': 'Form number', Datum: 'Date', Name: 'Name', Abteilung: 'Department', 'E-Mail': 'E-mail', Artikel: 'Item', Menge: 'Quantity', Einzelpreis: 'Unit price in €', Bemerkung: 'Note (optional)' };
const LABEL_DE = { Einzelpreis: 'Einzelpreis in €', Bemerkung: 'Bemerkung (freiwillig)' };
const FELD_DER_REGEL = { 2: 'Formular-Nr', 3: 'Formular-Nr', 4: 'Datum', 5: 'E-Mail', 6: 'Menge', 7: 'Einzelpreis', 8: 'Einzelpreis', 9: 'Artikel' };
const grundText = (g) => (lang() === 'de' ? g.de : g.en);
const euro = (n) => n.toLocaleString(lang() === 'de' ? 'de-DE' : 'en-GB', { style: 'currency', currency: 'EUR' });

let auswahl = 0;                 // index of the chosen sample, or -1 for a blank form
let werte = { ...BEISPIELE[0].felder };

/** Form numbers of the forms that lie before the chosen one in the inbox. */
const vorher = (i) => BEISPIELE.slice(0, Math.max(0, i)).flatMap((b) => (b.felder ? [b.felder['Formular-Nr']] : []));

/** Checks one form and adds the names of the fields that have to be marked. */
function pruefe(felder, bekannt) {
  const r = felder ? pruefen(felder, bekannt) : NICHT_LESBAR, regeln = r.gruende.map((g) => g.regel);
  const falsch = FELDER.filter((n) => felder && ((regeln.includes(1) && n !== 'Bemerkung' && !felder[n].trim()) || regeln.some((x) => FELD_DER_REGEL[x] === n)));
  return { ...r, falsch: new Set(falsch) };
}

function zeigeAuswahl() {
  $('#tray').replaceChildren(...BEISPIELE.map((b, i) => el('option', { value: i, selected: i === auswahl }, b.datei)), el('option', { value: -1, selected: auswahl < 0 }, t('Leeres Formular', 'Blank form')));
  const kaputt = auswahl >= 0 && !BEISPIELE[auswahl].felder;
  $('#felder').replaceChildren(...(kaputt
    ? [el('p', { class: 'error full' }, t('Diese Datei ist beschädigt. Es gibt keine Felder zum Lesen.', 'This file is damaged. There are no fields to read.'))]
    : FELDER.map((name) => {
      const input = el('input', { id: `f-${name}`, maxlength: 200, value: werte[name], oninput: (e) => { werte[name] = e.target.value; zeigeUrteil(); } });
      return el('div', { class: ['E-Mail', 'Artikel', 'Bemerkung'].includes(name) ? 'full' : '' },
        el('label', { for: `f-${name}` }, t(LABEL_DE[name] ?? name, LABEL_EN[name])), input);
    })));
  zeigeUrteil();
}

function waehle(i) {
  auswahl = i;
  werte = { ...(BEISPIELE[i]?.felder ?? Object.fromEntries(FELDER.map((n) => [n, '']))) };
  zeigeAuswahl();
}
const aktuell = () => pruefe(auswahl >= 0 && !BEISPIELE[auswahl].felder ? null : werte, vorher(auswahl));

function zeigeUrteil() {
  const r = aktuell();
  $('#urteil').replaceChildren(
    el('span', { class: `tag ${r.ok ? 'ok' : 'warn'}` }, r.ok ? t('✓ In die Ergebnisliste', '✓ To the result list') : t('! Zum Menschen', '! To a person')),
    r.ok ? el('p', {}, `${r.kategorie}, ${euro(r.gesamt)}`) : el('ul', {}, ...r.gruende.map((g) => el('li', {}, grundText(g)))),
  );
  for (const name of FELDER) document.getElementById(`f-${name}`)?.setAttribute('aria-invalid', String(r.falsch.has(name)));
}

// ---- The 3D machine ----
const anlage = createScene($('#stage'));
const markiere = connectSteps(anlage?.stage, $('.steps'), Object.values(VIEWS));
let laeuft = false, schau = 0;

async function schickeEines() {
  if (laeuft) return;
  laeuft = true; knoepfe();
  const datei = auswahl < 0 ? t('Ihr Formular', 'Your form') : BEISPIELE[auswahl].datei;
  const kaputt = auswahl >= 0 && !BEISPIELE[auswahl].felder;
  await anlage?.process({ datei, ...aktuell(), felder: kaputt ? null : { ...werte } }, { follow: true, onStep: markiere });
  laeuft = false; knoepfe();
  const n = ++schau; await anlage?.stage.wait(2.5);
  if (n === schau && !laeuft) { anlage?.stage.fly(VIEWS.all, 1.6, false); markiere(0); }
}

// ---- Process all ten forms ----
let lauf = null, nummer = 0;     // lauf: { ok: [], offen: [], log: [] }

async function starte() {
  if (laeuft) return;
  laeuft = true; const dieser = ++nummer;
  lauf = { ok: [], offen: [], log: [] }; zeigeLauf();
  anlage?.clear(); anlage?.stage.fly(VIEWS.all); markiere(0);
  const bekannt = [];
  for (const { datei, felder } of BEISPIELE) {
    const r = pruefe(felder, bekannt);
    if (felder) bekannt.push(felder['Formular-Nr']);
    await anlage?.process({ datei, ...r, felder }, { speed: 3 });
    if (dieser !== nummer) return;              // the visitor pressed reset
    (r.ok ? lauf.ok : lauf.offen).push({ datei, ...r });
    protokoll(datei, r.ok ? 'OK' : 'PRUEFEN', r.gruende);
    zeigeLauf();
  }
  laeuft = false; zeigeLauf();
}
function knoepfe() { $('#alle').disabled = $('#los').disabled = laeuft; $('#csv').disabled = laeuft || !lauf?.ok.length; $('#reset').disabled = !lauf; }

const protokoll = (datei, status, gruende = []) => lauf.log.push({ zeit: new Date(), datei, status, gruende });

function entscheide(fall, freigeben) {
  if (fall.status) return;
  // The case stays in its place, so a double click cannot hit the next case by accident.
  fall.status = freigeben ? 'FREIGEGEBEN' : 'ABGELEHNT';
  if (freigeben) lauf.ok.push(fall);
  protokoll(fall.datei, fall.status, fall.gruende);
  anlage?.decide(fall.datei, freigeben);
  zeigeLauf();
  $('#summe').focus({ preventScroll: true });   // keep keyboard users in place after the button is gone
}

const leer = (de, en) => el('p', { class: 'empty' }, t(de, en));
const STATUS = { OK: ['ok', 'OK', 'OK'], PRUEFEN: ['warn', 'Zum Menschen', 'To a person'], FREIGEGEBEN: ['ok', 'Freigegeben', 'Approved'], ABGELEHNT: ['bad', 'Zurückgewiesen', 'Sent back'] };

function zeigeLauf() {
  knoepfe();
  if (!lauf) {
    $('#summe').textContent = '';
    $('#ergebnis').replaceChildren(leer('Noch leer. Starten Sie den Roboter.', 'Still empty. Start the robot.'));
    $('#pruefliste').replaceChildren(leer('Noch keine Fälle.', 'No cases yet.'));
    $('#log').replaceChildren(leer('Noch keine Einträge.', 'No entries yet.'));
    return;
  }
  const wartend = lauf.offen.filter((f) => !f.status).length;
  $('#summe').textContent = t(`${lauf.ok.length} in der Ergebnisliste, `, `${lauf.ok.length} in the result list, `)
    + (laeuft ? t(`${wartend} zur Prüfung, der Roboter arbeitet noch.`, `${wartend} for review, the robot is still working.`) : wartend ? t(`${wartend} warten auf Sie.`, `${wartend} waiting for you.`) : t('alles entschieden.', 'everything is decided.'));
  $('#ergebnis').replaceChildren(table([t('Nummer', 'Number'), t('Artikel', 'Item'), t('Gesamt', 'Total'), t('Kategorie', 'Category')],
    lauf.ok.map((r) => [el('span', { class: 'nowrap' }, r.felder['Formular-Nr']), r.felder.Artikel, el('span', { class: 'nowrap' }, euro(r.gesamt)), r.kategorie])));
  $('#pruefliste').replaceChildren(...lauf.offen.map((fall) => {
    // Only cases that need a yes or no can be approved. A form with wrong data has to be corrected first.
    const freigebbar = fall.gruende.every((g) => g.regel === 8 || g.regel === 9);
    return el('div', { class: 'case' }, el('b', {}, fall.datei), el('p', {}, fall.gruende.map(grundText).join(' | ')),
      fall.status ? el('span', { class: `tag ${STATUS[fall.status][0]}` }, t(STATUS[fall.status][1], STATUS[fall.status][2])) : el('div', { class: 'row' },
        freigebbar ? el('button', { class: 'btn', type: 'button', onclick: () => entscheide(fall, true), 'aria-label': `${t('Freigeben', 'Approve')} ${fall.datei}` }, t('Freigeben', 'Approve')) : null,
        el('button', { class: 'btn', type: 'button', onclick: () => entscheide(fall, false), 'aria-label': `${t('Zurückweisen', 'Send back')} ${fall.datei}` }, t('Zurückweisen', 'Send back')),
        freigebbar ? null : el('span', { class: 'note' }, t('Erst korrigieren, dann neu einreichen.', 'Needs a correction first.'))));
  }));
  $('#log').replaceChildren(table([t('Zeit', 'Time'), t('Datei', 'File'), 'Status', t('Grund', 'Reason')],
    lauf.log.map((z) => [z.zeit.toLocaleTimeString(lang()), z.datei, el('span', { class: `tag ${STATUS[z.status][0]}` }, t(STATUS[z.status][1], STATUS[z.status][2])), z.gruende.map(grundText).join(' | ')])));
}

$('#tray').addEventListener('change', (e) => waehle(Number(e.target.value)));
$('#form').addEventListener('submit', (e) => { e.preventDefault(); schickeEines(); });
$('#alle').addEventListener('click', starte);
$('#reset').addEventListener('click', () => { nummer++; laeuft = false; lauf = null; anlage?.clear(); zeigeLauf(); });
$('#csv').addEventListener('click', () => {
  const zeilen = lauf.ok.map((r) => [r.felder['Formular-Nr'], r.felder.Datum, r.felder.Name, r.felder.Abteilung, r.felder.Artikel, r.felder.Menge, r.gesamt.toFixed(2), r.kategorie].join(';'));
  download('Ergebnis.csv', ['Formular-Nr;Datum;Name;Abteilung;Artikel;Menge;Gesamt EUR;Kategorie', ...zeilen].join('\r\n'));
});
onLanguage(() => { zeigeAuswahl(); zeigeLauf(); anlage?.relabel(); });
zeigeAuswahl();
zeigeLauf();
