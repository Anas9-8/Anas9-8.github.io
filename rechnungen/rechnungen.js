// Incoming invoices in the browser: the same twelve files, lists and nine rules as in the UiPath robot and in n8n.
import { $, download, el, lang, onLanguage, t, table } from '../assets/site.js';
import { createTour } from '../assets/tour.js';
import { NICHT_LESBAR, lesen, pruefen } from './regeln.js';
import { EN, cameras, createInvoiceScene, euro, grund } from './scene.js';

const FELD_DER_REGEL = { 2: 'Empfänger', 3: 'USt-IdNr', 4: 'Rechnungs-Nr', 5: 'Brutto', 6: 'IBAN', 7: 'IBAN', 8: 'Bestell-Nr', 9: 'Brutto' };
const ZUM_AENDERN = ['Rechnungs-Nr', 'Empfänger', 'USt-IdNr', 'Bestell-Nr', 'Netto', 'Steuer', 'Brutto', 'IBAN'];
// what a person does now; the most important reason comes first
const TUN = [
  [7, 'Den Lieferanten anrufen, mit der Nummer aus der eigenen Liste.', 'Call the supplier, using the number from our own list.'],
  [3, 'Diese Firma kennt hier niemand. Ohne Bestellung nicht bezahlen.', 'Nobody here knows this company. Do not pay without an order.'],
  [2, 'Die Rechnung gehört einer anderen Firma. Zurückschicken.', 'The invoice belongs to another company. Send it back.'],
  [0, 'Den Absender bitten, die Datei noch einmal zu schicken.', 'Ask the sender to send the file again.'],
  [4, 'Diese Rechnung war schon da. Nicht zweimal bezahlen.', 'This invoice was here before. Do not pay twice.'],
  [1, 'Eine richtige Rechnung verlangen. Sonst bekommt die Firma die Umsatzsteuer vielleicht nicht zurück.', 'Ask for a correct invoice. Otherwise the company may not get its VAT back.'],
  [5, 'Eine richtige Rechnung verlangen. Die Summe stimmt nicht.', 'Ask for a correct invoice. The total is wrong.'],
  [6, 'Nach dem richtigen Konto fragen.', 'Ask for the correct account.'],
  [8, 'Im Einkauf fragen, ob mehr bestellt wurde.', 'Ask the purchasing team whether more was ordered.'],
  [9, 'Die Leitung liest die Rechnung und gibt sie frei.', 'A manager reads the invoice and approves it.'],
];
const tun = (r) => { const [, de, en] = TUN.find(([regel]) => r.gruende.some((g) => g.regel === regel)); return t(de, en); };
const hat = (r, regel) => r.gruende.some((g) => g.regel === regel);

let listen = null, faelle = [], wahl = 0, eigene = null, gesehen = new Set();

/** Opens the XML. Anything that is not an invoice gives null: a damaged file, another format, or a file with its own document type. */
function oeffnen(xml) {
  if (xml.includes('<!DOCTYPE')) return null;
  const seite = new DOMParser().parseFromString(xml, 'application/xml'), wurzel = seite.documentElement;
  if (seite.querySelector('parsererror') || wurzel.localName !== 'Invoice') return null;
  return lesen(wurzel, listen.felder, (knoten, name) => [...knoten.children].find((k) => k.localName === name), (knoten) => knoten.textContent);
}
/** Checks one invoice and adds what the page needs: the raw text and the fields that have to be marked. */
function pruefe(datei, xml, felder, frueher) {
  const r = felder ? pruefen(felder, listen, frueher) : NICHT_LESBAR, falsch = new Set(r.gruende.map((g) => FELD_DER_REGEL[g.regel]));
  if (felder && hat(r, 1)) for (const zeile of listen.felder) if (zeile.Pflicht === 'ja' && !felder[zeile.Feld]) falsch.add(zeile.Feld);
  return { ...r, datei, xml, falsch, telefonRechnung: xml.match(/<cbc:Telephone>([^<]*)/)?.[1] ?? '' };
}
const aktuell = () => ({ ...(eigene ?? faelle[wahl]), alle: faelle, nummer: eigene ? -1 : wahl });
const firma = (r) => r.felder?.Verkäufer.replace(/ (GmbH|KG|UG|AG)$/, '') || r.datei;

// ---- The office ----
/** One short explanation per station, in words that need no technical knowledge. */
function geschichte(w) {
  const fund = hat(w, 7);
  return [
    [t('Eine dieser Rechnungen ist gefälscht', 'One of these invoices is forged'), t('Jeden Tag kommen Rechnungen an. Ein Roboter prüft jede, bevor Geld fließt. Unten rechts liegen zwölf Stück. Finden Sie die Fälschung?', 'Invoices arrive every day. A robot checks each one before any money is paid. Twelve of them are at the bottom right. Can you find the forgery?')],
    [t('Eine Rechnung kommt an', 'An invoice arrives'), t('Eine E-Rechnung ist kein Papier und kein Bild, sondern Text für Computer. Rechts sehen Sie die echte Datei. Menschen lesen so etwas ungern. Für einen Roboter ist es ideal.', 'An e-invoice is no paper and no picture. It is text for computers. On the right you see the real file. People do not like reading this. For a robot it is ideal.')],
    [t('Der Roboter liest', 'The robot reads'), w.felder ? t('Er nimmt sich 17 Angaben: wer, an wen, wofür, wie viel, auf welches Konto. Das Blatt ist nur für unsere Augen gezeichnet.', 'It takes 17 details: who, to whom, for what, how much, to which account. The sheet is drawn only for our eyes.')
      : t('Diese Datei bricht mittendrin ab. Der Roboter bleibt nicht stehen. Er notiert sie und nimmt die nächste.', 'This file breaks off in the middle. The robot does not stop. It makes a note and takes the next one.')],
    [t('Neun Fragen an jede Rechnung', 'Nine questions for every invoice'), t('Ist sie für uns? Kennen wir die Firma? Gehört ihr dieses Konto? Ein Haken heißt gut, ein Kreuz heißt: hier stimmt etwas nicht.', 'Is it for us? Do we know the company? Is this its account? A tick means good, a cross means: something is wrong here.')],
    w.ok ? [t('Grüner Korb: darf gebucht werden', 'Green tray: may be booked'), t('Alle neun Antworten sind gut. Die Rechnung geht weiter, und niemand muss etwas abtippen.', 'All nine answers are good. The invoice moves on, and nobody has to retype anything.')]
      : [t('Gelber Korb: ein Mensch sieht hin', 'Yellow tray: a person takes a look'), t('Der Roboter rät nicht und bezahlt nichts. Er legt die Rechnung zur Seite und schreibt den Grund dazu.', 'The robot does not guess and pays nothing. It puts the invoice aside and writes down the reason.')],
    w.ok ? [t('Fertig zum Buchen', 'Ready to book'), t('Eine Zeile steht in der Liste für die Buchhaltung: Firma, Betrag, Konto, Kostenart. Das Audit-Log merkt sich, was wann passiert ist.', 'One line is in the list for the accounting department: company, amount, account, type of cost. The audit log records what happened and when.')]
      : fund ? [t('Gefunden: Das ist die Fälschung', 'Found: this is the forgery'), t(`Auf der Rechnung steht ein neues Konto. Wer jetzt die Telefonnummer von der Rechnung wählt (${w.telefonRechnung}), spricht vielleicht mit dem Betrüger. Der Roboter gibt die Nummer aus der eigenen Liste: ${w.telefon}.`, `The invoice names a new account. Whoever calls the number on the invoice (${w.telefonRechnung}) may be talking to the fraudster. The robot gives the number from our own list: ${w.telefon}.`)]
        : [t('Das macht jetzt ein Mensch', 'A person does this now'), tun(w)],
  ];
}
const NAMEN = [['Überblick', 'Overview', 'M3 10l7-6 7 6M5 9v7h10V9'], ['Posteingang', 'Inbox', 'M3 5h14v10H3zM3 5l7 6 7-6'], ['Lesen', 'Read', 'M3 6V3h3M14 3h3v3M17 14v3h-3M6 17H3v-3M3 10h14'],
  ['Neun Regeln', 'Nine rules', 'M3 5l2 2 3-4M3 13l2 2 3-4M11 5h6M11 13h6'], ['Entscheiden', 'Decide', 'M10 17v-6M10 11L4 4M10 11l6-7M4 8V4h4M16 8V4h-4'], ['Mensch', 'Person', 'M10 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 17c0-4 2-6 6-6s6 2 6 6']];
const ORTE = [null, [-0.98, 1.17, -0.17], [-0.36, 1.2, -0.05], [0.14, 1.46, -0.17], [0.87, 1.0, 0.05], [1.36, 1.03, -0.02]];   // where the names stand in the room
let buero = null;
const tour = createTour($('#lab'), { room: 'rechnungen', cameras: () => cameras(aktuell()), show: (i) => buero.show(i, aktuell()),
  words: () => ({ name: t('Rechnungseingang mit UiPath und n8n', 'Incoming invoices with UiPath and n8n'), question: t('Welche Rechnung ist gefälscht?', 'Which invoice is forged?'), hint: t('Das offizielle Prüfprogramm lässt sie durch. Der Roboter nicht.', 'The official checker lets it pass. The robot does not.') }),
  stations: () => {
    if (!faelle.length) return NAMEN.map(([de, en, icon]) => ({ name: t(de, en), icon, title: '', text: '' }));
    const w = aktuell(), ergebnis = [w.ok ? 'ok' : hat(w, 7) ? 'bad' : 'warn', w.ok ? t('Alles richtig', 'All correct') : w.gruende.map(grund).join(' · ')];
    return geschichte(w).map(([title, text], i) => ({ name: i === 5 && w.ok ? t('Buchen', 'Book') : t(NAMEN[i][0], NAMEN[i][1]), icon: NAMEN[i][2], at: ORTE[i], title, text, fact: i >= 3 ? ergebnis : null }));
  } });

/** Shows the chosen invoice everywhere: in the office, in the list of twelve and in the form. */
function zeige() {
  const w = aktuell(); $('#lab').dataset.result = w.ok ? 'ok' : 'ask'; buero?.paint(w);
  $('#wahl').replaceChildren(...faelle.map((r, i) => el('button', { type: 'button', 'data-form': i, 'aria-pressed': String(!eigene && i === wahl), onclick: () => { gesehen.add(i); waehle(i); $(`#wahl [data-form="${i}"]`).focus({ preventScroll: true }); tour.go(3); } },
    el('span', {}, firma(r)), r.felder ? el('small', {}, euro(r.felder.Brutto)) : null, gesehen.has(i) ? el('i', { class: r.ok ? 'ok' : 'warn', 'aria-label': r.ok ? t('in Ordnung', 'all fine') : t('zum Menschen', 'to a person') }, r.ok ? '✓' : '!') : null)));
  tour.draw();
}
function waehle(i) { wahl = i; eigene = null; formular(); zeige(); }

// ---- Try to trick the robot ----
const vorlage = () => (faelle[wahl].felder ? wahl : 0);                                             // an unreadable file cannot be changed
const imFormular = () => eigene ?? faelle[vorlage()];
function formular() {
  const f = imFormular().felder;
  $('#vorlage').replaceChildren(...faelle.flatMap((r, i) => (r.felder ? [el('option', { value: i, selected: i === vorlage() }, `${firma(r)}, ${r.felder['Rechnungs-Nr']}`)] : [])));
  $('#felder').replaceChildren(...ZUM_AENDERN.map((name) => el('div', {}, el('label', { for: `f-${name}` }, t(name, EN[name] ?? name)), el('input', { id: `f-${name}`, maxlength: 60, value: f[name] ?? '', oninput: geaendert }))));
  urteil();
}
function geaendert() {
  const w = imFormular(), felder = { ...w.felder };
  for (const name of ZUM_AENDERN) felder[name] = document.getElementById(`f-${name}`).value.trim();
  eigene = pruefe(t('Ihre Rechnung', 'Your invoice'), w.xml, felder, faelle.slice(0, vorlage())); urteil(); zeige();
}
function urteil() {
  const w = imFormular();
  for (const name of ZUM_AENDERN) document.getElementById(`f-${name}`).setAttribute('aria-invalid', String(w.falsch.has(name)));
  $('#urteil').replaceChildren(el('span', { class: `tag ${w.ok ? 'ok' : 'warn'}` }, w.ok ? t('✓ Darf gebucht werden', '✓ May be booked') : t('! Zum Menschen', '! To a person')),
    w.ok ? el('p', {}, t('Der Roboter findet keinen Fehler.', 'The robot finds no mistake.')) : el('ul', {}, ...w.gruende.map((g) => el('li', {}, grund(g)))));
}
const melde = (text) => { $('#dateifehler').hidden = !text; $('#dateifehler').textContent = text; };
/** An invoice of the visitor. It is read in the browser and never sent anywhere. */
async function eigeneDatei(datei) {
  melde(''); $('#gelesen').replaceChildren(); if (!datei) return;
  if (datei.size > 1_000_000) { melde(t('Die Datei ist größer als 1 MB. Das ist für diese Seite zu viel.', 'The file is larger than 1 MB. That is too much for this page.')); return; }
  const xml = (await datei.text()).replace(/^\uFEFF/, ''), felder = oeffnen(xml);
  if (!felder) { melde(t('Das ist keine lesbare XRechnung im Format UBL. Der Roboter würde sie einem Menschen geben.', 'This is no readable XRechnung in UBL format. The robot would hand it to a person.')); return; }
  eigene = pruefe(datei.name.slice(0, 40), xml, felder, []); formular(); zeige();
  $('#gelesen').replaceChildren(el('p', {}, t('Das hat der Roboter gelesen:', 'This is what the robot read:')), table([t('Angabe', 'Detail'), t('Inhalt', 'Content')], listen.felder.map(({ Feld }) => [t(Feld, EN[Feld] ?? Feld), felder[Feld] || '–'])));
}

// ---- All twelve invoices ----
let laeuft = false, lauf = null, nummer = 0;                                                       // lauf: { ok: [], offen: [], log: [] }
const STATUS = { OK: ['ok', 'OK', 'OK'], PRUEFEN: ['warn', 'Zum Menschen', 'To a person'], FREIGEGEBEN: ['ok', 'Freigegeben', 'Approved'], ABGELEHNT: ['bad', 'Nicht bezahlt', 'Not paid'], BETRUG: ['bad', 'Betrug gestoppt', 'Fraud stopped'] };
const marke = (status) => el('span', { class: `tag ${STATUS[status][0]}` }, t(STATUS[status][1], STATUS[status][2]));
const protokoll = (r, status) => lauf.log.push({ zeit: new Date(), datei: r.datei, status, gruende: r.gruende });

async function starte() {
  if (laeuft) return;
  laeuft = true; const dieser = ++nummer; lauf = { ok: [], offen: [], log: [] }; zeigeLauf();
  for (const r of faelle) {
    await new Promise((ok) => setTimeout(ok, 250));                                                 // slow enough to follow with the eyes
    if (dieser !== nummer) return;                                                                  // the visitor pressed reset
    (r.ok ? lauf.ok : lauf.offen).push({ ...r }); protokoll(r, r.ok ? 'OK' : 'PRUEFEN'); zeigeLauf();
  }
  laeuft = false; zeigeLauf();
}
function entscheide(fall, status) {
  if (fall.status) return;                                                                          // a double click decides only once
  fall.status = status; if (status === 'FREIGEGEBEN') lauf.ok.push(fall);
  protokoll(fall, status); zeigeLauf(); $('#summe').focus({ preventScroll: true });                   // keeps keyboard users in place after the button is gone
}
function knoepfe(fall) {
  if (hat(fall, 7)) return [['BETRUG', t(`${fall.telefon} anrufen`, `Call ${fall.telefon}`)]];
  return [fall.gruende.every((g) => g.regel === 8 || g.regel === 9) ? ['FREIGEGEBEN', t('Freigeben', 'Approve')] : null, ['ABGELEHNT', t('Nicht bezahlen', 'Do not pay')]].filter(Boolean);
}
const leer = (de, en) => el('p', { class: 'empty' }, t(de, en));

function zeigeLauf() {
  $('#alle').disabled = laeuft || !faelle.length; $('#csv').disabled = laeuft || !lauf?.ok.length; $('#reset').disabled = !lauf;
  if (!lauf) {
    $('#summe').textContent = ''; $('#ergebnis').replaceChildren(leer('Noch leer. Starten Sie den Roboter.', 'Still empty. Start the robot.'));
    $('#pruefliste').replaceChildren(leer('Noch keine Fälle.', 'No cases yet.')); $('#log').replaceChildren(leer('Noch keine Einträge.', 'No entries yet.')); return;
  }
  const wartend = lauf.offen.filter((f) => !f.status).length;
  $('#summe').textContent = `${lauf.ok.length} ${t('bereit zum Buchen,', 'ready to book,')} ${laeuft ? t(`${wartend} zum Menschen, der Roboter arbeitet noch.`, `${wartend} to a person, the robot is still working.`) : wartend ? t(`${wartend} warten auf Sie.`, `${wartend} waiting for you.`) : t('alles entschieden.', 'everything is decided.')}`;
  $('#ergebnis').replaceChildren(table([t('Lieferant', 'Supplier'), t('Nummer', 'Number'), t('Kostenart', 'Type of cost'), t('Betrag', 'Amount')], lauf.ok.map((r) => [firma(r), el('span', { class: 'nowrap' }, r.felder['Rechnungs-Nr']), r.kostenart, el('span', { class: 'nowrap' }, euro(r.felder.Brutto))])));
  $('#pruefliste').replaceChildren(...lauf.offen.map((fall) => el('div', { class: 'case' }, el('b', {}, fall.felder ? `${firma(fall)}, ${euro(fall.felder.Brutto)}` : fall.datei), el('p', {}, fall.gruende.map(grund).join(' · ')),
    fall.status === 'BETRUG' ? el('p', { class: 'why' }, t(`„Nein, unser Konto ist dasselbe wie immer.“ ${euro(fall.felder.Brutto)} bleiben hier.`, `“No, our account is the same as always.” ${euro(fall.felder.Brutto)} stay here.`)) : el('p', { class: 'why' }, tun(fall)),
    fall.status ? marke(fall.status) : el('div', { class: 'row' }, ...knoepfe(fall).map(([status, text]) => el('button', { class: 'btn', type: 'button', onclick: () => entscheide(fall, status), 'aria-label': `${text}: ${fall.datei}` }, text))))));
  $('#log').replaceChildren(table([t('Zeit', 'Time'), t('Datei', 'File'), 'Status', t('Grund', 'Reason')], lauf.log.map((z) => [z.zeit.toLocaleTimeString(lang()), z.datei, marke(z.status), z.gruende.map(grund).join(' · ')])));
}
/** The secret of this project: a formally correct invoice can still be a forgery. */
function vergleich() {
  const gut = (ja, de, en) => el('span', { class: `tag ${ja ? 'ok' : 'warn'}` }, t(de, en));
  $('#vergleich').replaceChildren(table([t('Rechnung', 'Invoice'), t('Offizielles Prüfprogramm', 'Official checker'), t('Roboter', 'Robot')], faelle.map((r) => [r.felder ? `${firma(r)}, ${euro(r.felder.Brutto)}` : r.datei,
    r.offiziell ? gut(true, 'angenommen', 'accepted') : gut(false, 'abgelehnt', 'rejected'), el('span', {}, r.ok ? gut(true, 'buchen', 'book') : gut(false, 'Mensch', 'person'), ' ', r.gruende.map(grund).join(' · '))])));
}

$('#vorlage').addEventListener('change', (e) => waehle(Number(e.target.value)));
$('#form').addEventListener('submit', (e) => { e.preventDefault(); $('#lab').scrollIntoView(); tour.go(3); });
$('#datei').addEventListener('change', (e) => eigeneDatei(e.target.files[0]));
const feld = $('#ablage');
for (const name of ['dragover', 'dragleave', 'drop']) feld.addEventListener(name, (e) => { e.preventDefault(); feld.classList.toggle('on', name === 'dragover'); if (name === 'drop') eigeneDatei(e.dataTransfer.files[0]); });
$('#alle').addEventListener('click', starte);
$('#reset').addEventListener('click', () => { nummer++; laeuft = false; lauf = null; zeigeLauf(); });
$('#csv').addEventListener('click', () => {
  const zeile = ({ felder: f, kostenart }) => [f['Rechnungs-Nr'], f.Rechnungsdatum, f.Verkäufer, f['Bestell-Nr'], kostenart, f.Netto, f.Steuer, f.Brutto, f.IBAN, f.Fällig].join(';');
  download('Ergebnis.csv', ['Rechnungs-Nr;Rechnungsdatum;Lieferant;Bestell-Nr;Kostenart;Netto EUR;Steuer EUR;Brutto EUR;IBAN;Fällig', ...lauf.ok.map(zeile)].join('\r\n'));
});

const FEHLER = ['Die Rechnungen konnten nicht geladen werden. Prüfen Sie die Verbindung und laden Sie die Seite neu.', 'The invoices could not be loaded. Check your connection and reload the page.'];
let kaputt = false;
async function start() {
  const antwort = await fetch('daten.json'); if (!antwort.ok) throw new Error(`HTTP ${antwort.status}`);
  const daten = await antwort.json(); listen = daten.listen;
  for (const { datei, xml, offiziell } of daten.rechnungen) faelle.push({ ...pruefe(datei, xml, oeffnen(xml), faelle), offiziell });
  gesehen.add(0); formular(); zeige(); zeigeLauf(); vergleich();
}
start().then(() => tour.start(async (lab) => { buero = await createInvoiceScene(lab); buero.paint(aktuell()); }), (error) => {
  console.warn(error); kaputt = true; $('#fehler').textContent = t(...FEHLER); $('#fehler').hidden = false; tour.fail(FEHLER);
});
onLanguage(() => { if (kaputt) { $('#fehler').textContent = t(...FEHLER); return; } if (faelle.length) { formular(); zeige(); zeigeLauf(); vergleich(); } });
