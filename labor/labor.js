// Virtual Lab: a protocol written as normal text is carried out step by step in the room. Built in: a plasmid miniprep after the handbook of the manufacturer.
import { $, el, lang, onLanguage, t, table } from '../assets/site.js';
import { createTour } from '../assets/tour.js';
import { gel } from './gel.js';
import { createLens } from './lupe.js';
import { FEHLER, GELUNGEN, PHASEN, QUELLE, alsText, zeilen } from './miniprep.js';
import { parseProtocol } from './protokoll.js';
import { CAMERA, PLACES, createProtocolScene } from './szene.js';

const BEISPIEL = { de: '100 µl Wasser vorlegen\n5 µl DNA zugeben\nVortexen\n30 min auf Eis inkubieren\n30 s bei 42 °C erhitzen\n900 µl Nährmedium zugeben und 4 mal invertieren', en: 'Add 100 µl water\nAdd 5 µl DNA\nVortex\nIncubate on ice for 30 min\nHeat at 42 °C for 30 s\nAdd 900 µl medium and invert 4 times' };
const ZEICHEN = {                                         // small line drawings, 20 x 20
  add: 'M12.5 3l4.5 4.5M14.8 5.2l-7 7-1.6 4.6 4.6-1.6 7-7M5 18.2h.1', transfer: 'M3 6h9m-3-3 3 3-3 3M17 14H8m3-3-3 3 3 3', spin: 'M10 3a7 7 0 1 1-6.4 4.2M3 3v4.5h4.5M10 10h.1', discard: 'M4 6h12M8 6V4h4v2M5.5 6l1 11h7l1-11', newtube: 'M7 3h6M8 3v8l2 6 2-6V3', invert: 'M5 8a5.5 5.5 0 0 1 10-1M15 3v4h-4M15 12a5.5 5.5 0 0 1-10 1M5 17v-4h4', vortex: 'M4 5h12M6 9h8M8 13h4M10 17h.1', resuspend: 'M10 2v10M7 5l3-3 3 3M7 9l3 3 3-3M5 15c2 3 8 3 10 0', wait: 'M10 3a7 7 0 1 0 .1 0M10 6.5V10l2.5 2', note: 'M10 4v7M10 15h.1', unknown: 'M7 7a3 3 0 1 1 4 2.8c-.8.4-1 1-1 2M10 15.5h.1',
  tisch: 'M3 9h14M5 9v8M15 9v8M7 9V5h3v4', offen: 'M13.5 4.7A6.3 6.3 0 1 0 16 9.500M12 8l5-5M13.500 3H17v3.500', magnet: 'M5 3v7a5 5 0 0 0 10 0V3M5 7h3M12 7h3M8 3v7a2 2 0 0 0 4 0V3M5 3h3M12 3h3', tropfen: 'M10 3c3 4 5 6 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9z', gel: 'M4 3h12v14H4zM7 6h2M7 9h2M12 9h2M12 13h2' };
const VERB = { add: ['Zugeben', 'Add'], transfer: ['Übertragen', 'Transfer'], spin: ['Zentrifuge', 'Centrifuge'], discard: ['Verwerfen', 'Discard'], newtube: ['Neues Röhrchen', 'New tube'], invert: ['Invertieren', 'Invert'], vortex: ['Vortexen', 'Vortex'], resuspend: ['Resuspendieren', 'Resuspend'], wait: ['Warten', 'Wait'], note: ['Hinweis', 'Note'], unknown: ['Unbekannt', 'Unknown'] };
const PHASENZEICHEN = ['resuspend', 'offen', 'spin', 'magnet', 'tropfen', 'newtube'].map((n) => ZEICHEN[n]);
const gross = (s) => s[0].toUpperCase() + s.slice(1), hier = (w) => w[t('de', 'en')], beide = (paar) => t(...paar);

const lupe = createLens($('#lupe'));
let eigenes = null, fehler = null, protokoll, lines, phasen, at = 0, naechster = null, einzeln = false, eins = false, lauf = 0, szene = null;   // eigenes: text of the visitor, null: the built-in miniprep. at: number of the current step. einzeln: the visitor asked for one step, eins: so it is shown alone

/** Reads the protocol again and puts the tools on the bench. */
function laden() {
  lines = eigenes === null ? zeilen(fehler) : null; protokoll = parseProtocol(eigenes ?? alsText(lang(), fehler)); const { steps } = protokoll;
  if (lines) phasen = PHASEN.map((p, i) => ({ name: beide(p.name), fach: beide(p.fach), icon: PHASENZEICHEN[i], steps: lines.flatMap((z, n) => (z.phase === i ? [n] : [])) }));
  else {                                                  // an own protocol: at most seven stops, so the map stays readable
    const viele = Math.ceil(steps.length / 7); phasen = Array.from({ length: Math.ceil(steps.length / viele) || 0 }, (_, i) => { const n = Array.from({ length: Math.min(viele, steps.length - i * viele) }, (_, k) => i * viele + k); return { name: viele === 1 ? beide(VERB[steps[i].action]) : `${n[0] + 1}–${n.at(-1) + 1}`, icon: ZEICHEN[steps[n[0]].action], steps: n }; });
  }
  at = Math.min(at, Math.max(0, steps.length - 1));
  szene?.build(protokoll, lines ? { startPellet: true, neutral: false, look: lines.map((z) => z.farbe), zusatz: { PE: fehler === 'ethanol' ? t('Ethanol fehlt', 'no ethanol') : '✓ Ethanol' } } : null);
  $('.side').hidden = !lines; zeigeFehler(); zeigeText(); tour.draw();
}

// ---- The room ----
const stationVon = (n) => phasen.findIndex((p) => p.steps.includes(n)) + 1;
/** What the panel says about one step. */
function schritt(n) {
  const s = protokoll.steps[n], z = lines?.[n]; if (!s) return { title: '', text: '' };
  const text = z ? beide(z.warum) : s.action === 'unknown' ? t('Diesen Schritt kann das Labor nicht zeigen. Bitte im Original lesen.', 'The laboratory cannot show this step. Please read it in the original.') : s.action === 'note' ? t('Ein Hinweis, keine Handlung.', 'A note, not an action.') : t('So sieht dieser Schritt am Labortisch aus.', 'This is what the step looks like at the bench.');
  return { count: `${t('Schritt', 'Step')} ${n + 1} ${t('von', 'of')} ${protokoll.steps.length}${z ? ` · ${beide(PHASEN[z.phase].fach)}` : ''}`, title: gross(s.text), text,
    fact: z?.falsch ? ['bad', t('Hier passiert der Fehler', 'This is where the mistake happens')] : s.warnings.length ? ['warn', s.warnings.map(hier).join(' ')] : null,
    link: z ? [t(`Original: Schritt ${z.buch[0]}, Seite ${z.buch[1]}`, `Original: step ${z.buch[0]}, page ${z.buch[1]}`), QUELLE.seite(z.buch[1])] : null };
}
function stationen() {
  if (!protokoll.steps.length) return [{ name: t('Überblick', 'Overview'), icon: ZEICHEN.tisch, title: t('Noch keine Schritte', 'No steps yet'), text: t('Schreiben Sie unten ein Protokoll, einen Schritt pro Zeile.', 'Write a protocol below, one step per line.') }];
  const unbekannt = protokoll.unknown, [titel, satz] = fehler ? FEHLER[fehler].ergebnis : GELUNGEN;
  return [
    lines ? { name: t('Überblick', 'Overview'), icon: ZEICHEN.tisch, title: t('Wie holt man DNA aus Bakterien?', 'How do you get DNA out of bacteria?'), text: t(`Bakterien tragen kleine Ringe aus DNA. Hier holen wir sie heraus, in ${lines.length} Schritten. Mengen und Zeiten stehen im Handbuch des Herstellers.`, `Bacteria carry small rings of DNA. Here we take them out, in ${lines.length} steps. Amounts and times come from the handbook of the manufacturer.`), link: [t('Quelle: QIAGEN-Handbuch, Seite 26', 'Source: QIAGEN handbook, page 26'), QUELLE.seite(26)] }
      : { name: t('Überblick', 'Overview'), icon: ZEICHEN.tisch, title: t('Ihr Protokoll', 'Your protocol'), text: t(`${protokoll.steps.length} Schritte, ungefähr ${protokoll.minutes} Minuten. Auf dem Tisch steht nur, was Ihr Text braucht.`, `${protokoll.steps.length} steps, about ${protokoll.minutes} minutes. The bench only holds what your text needs.`), fact: unbekannt ? ['warn', t(`Nicht darstellbar: ${unbekannt}`, `Cannot be shown: ${unbekannt}`)] : ['ok', t('Alles verstanden', 'Everything understood')] },
    ...phasen.map((p) => ({ name: p.name, icon: p.icon, ...schritt(p.steps.includes(at) ? at : p.steps[0]) })),
    ...(lines ? [{ name: t('Ergebnis', 'Result'), icon: ZEICHEN.gel, count: t('Ergebnis auf dem Gel', 'Result on the gel'), title: beide(titel), text: beide(satz), fact: [fehler ? (fehler === 'nass' ? 'warn' : 'bad') : 'ok', fehler ? beide(FEHLER[fehler].name) : t('Ohne Fehler gearbeitet', 'Done without a mistake')], screen: gel(fehler ? FEHLER[fehler].schaden : null, [beide(titel), beide(satz)]),
      link: fehler ? [t(`Original: Seite ${FEHLER[fehler].seiten.join(' und ')}`, `Original: pages ${FEHLER[fehler].seiten.join(' and ')}`), QUELLE.seite(FEHLER[fehler].seiten.at(-1))] : [t('Original: Abbildung 7, Seite 45', 'Original: figure 7, page 45'), QUELLE.seite(45)] }] : []),
  ];
}
/** Names over the tools. A click goes to the first step that uses the tool. */
function werkzeuge() {
  const erster = (test) => protokoll.steps.findIndex(test), ding = ([x, z], y, name, n) => (n < 0 ? null : { at: [x, 0.9 + y, z], name, go: () => gehe(n) }), { devices } = protokoll, mit = (d, ...rest) => (devices.includes(d) ? ding(...rest) : null);
  return [ding([PLACES.bottles[0] + 0.1, PLACES.bottles[1]], 0.09, t('Flüssigkeiten', 'Liquids'), erster((s) => s.action === 'add')), mit('p1000', [0.29, -0.08], 0.36, t('Pipette', 'Pipette'), erster((s) => s.pipette === 'p1000')) ?? mit('p200', [0.34, -0.08], 0.36, t('Pipette', 'Pipette'), erster((s) => s.pipette)),
    ding(PLACES.tube, 0.11, t('Röhrchen', 'Tube'), erster((s) => ['resuspend', 'invert', 'vortex', 'wait', 'add'].includes(s.action))), mit('centrifuge', PLACES.centrifuge, 0.3, t('Zentrifuge', 'Centrifuge'), erster((s) => s.action === 'spin')), mit('waste', PLACES.waste, 0.13, t('Abfall', 'Waste'), erster((s) => s.action === 'discard')),
    mit('vortex', PLACES.vortex, 0.16, 'Vortexer', erster((s) => s.action === 'vortex')), mit('ice', PLACES.ice, 0.17, t('Eis', 'Ice'), erster((s) => s.where === 'ice')), mit('heatblock', PLACES.heatblock, 0.15, t('Heizblock', 'Heating block'), erster((s) => s.where === 'block'))].filter(Boolean);
}
function gehe(n) { naechster = n; einzeln = true; return tour.go(stationVon(n)); }
const phase = () => phasen[tour.station - 1];
/** Shows the steps of a station one after another and leaves time to read. allein: only this step. laut: this step is read aloud too, if the visitor wants that. */
async function spiele(k, allein = eins, laut = false) {
  const mein = ++lauf, { steps } = phase();
  for (let n = k; n < steps.length; n++) {
    at = steps[n]; zeigeLupe(); tour.draw(); const text = schritt(at), lesen = new Promise((ok) => setTimeout(ok, 1500 + 42 * (text.title + text.text).length)), stimme = laut || n > k ? tour.read() : null;
    if (!(await szene.play(at)) || mein !== lauf || allein || n === steps.length - 1) return; await lesen; await stimme; if (mein !== lauf) return;
  }
}
const tour = createTour($('#lab'), { room: 'labor', cameras: () => [CAMERA.all, ...phasen.map(() => CAMERA.tube), CAMERA.all], stations: stationen, places: werkzeuge,
  words: () => (!lines ? { name: 'Virtual Lab', question: t('Ihr Protokoll in 3D', 'Your protocol in 3D'), hint: t(`${protokoll.steps.length} Schritte, ungefähr ${protokoll.minutes} Minuten`, `${protokoll.steps.length} steps, about ${protokoll.minutes} minutes`) } : { name: t('Virtual Lab, ein Protokoll zum Zuschauen', 'Virtual Lab, a protocol to watch'), question: t('Wo ist die DNA geblieben?', 'Where did the DNA go?'), hint: t('Eine Flasche ohne Haken, und das Röhrchen bleibt leer.', 'One bottle without a tick, and the tube stays empty.') }),
  before(i) { lauf++; eins = einzeln; einzeln = false; if (phasen[i - 1]) at = naechster ?? phasen[i - 1].steps[0]; naechster = null; zeigeLupe(i); },
  show(i) { if (phasen[i - 1]) return spiele(phasen[i - 1].steps.indexOf(at)); return szene.show(i ? protokoll.steps.length : 0); },
  inner(way) { const p = phase(), k = p ? p.steps.indexOf(at) + way : -1; if (p && k >= 0 && k < p.steps.length) return () => spiele(k, true, true); einzeln = true; if (way < 0 && phasen[tour.station - 2]) naechster = phasen[tour.station - 2].steps.at(-1); return null; } });

function zeigeLupe(station = tour.station) {
  const z = phasen[station - 1] ? lines?.[at] : null; $('#lens').hidden = !z; if (z) $('#inside').textContent = beide(lupe.show(z.lupe, z.schaden));
}
/** Three mistakes to choose from. The chosen one starts where it happens. In front of the result only the result changes. */
function zeigeFehler() {
  $('#fehlerwahl').replaceChildren(...[null, ...Object.keys(FEHLER)].map((f) => el('button', { type: 'button', 'data-fehler': f ?? 'keiner', 'aria-pressed': String(f === fehler), onclick: () => { fehler = f; laden(); $(`#fehlerwahl [data-fehler="${f ?? 'keiner'}"]`).focus({ preventScroll: true }); if (tour.station === phasen.length + 1) tour.go(tour.station); else if (f) gehe(FEHLER[f].zeile); else tour.go(0); } }, f ? beide(FEHLER[f].name) : t('Alles richtig', 'Everything right'))));
}

// ---- Everything as text ----
function zeigeText() {
  const { steps, liquids, minutes, unknown } = protokoll, mini = !!lines, knopf = (n) => el('button', { type: 'button', onclick: () => { gehe(n); $('#lab').scrollIntoView(); } }, gross(steps[n].text)), warnung = (s) => s.warnings.map(hier).join(' ');
  $('#title').textContent = mini ? t(`Alle ${steps.length} Schritte, mit Quelle`, `All ${steps.length} steps, with their source`) : t('Alle Schritte Ihres Protokolls', 'All steps of your protocol'); $('#quelle').hidden = !mini; $('#privat').hidden = mini;
  $('#facts').replaceChildren(...[[t('Schritte', 'Steps'), steps.length], [t('Dauer, geschätzt', 'Time, estimated'), `${minutes} min`], [t('Nicht darstellbar', 'Cannot be shown'), unknown]].map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, String(b)))));
  $('#material').replaceChildren(liquids.length ? table([t('Flüssigkeit', 'Liquid'), t('Menge', 'Amount')], liquids.map((l) => [l.name, `${l.volume.toLocaleString(t('de-DE', 'en-GB'))} µl`])) : el('p', { class: 'empty' }, t('Keine Flüssigkeit gefunden.', 'No liquid found.')));
  const punkt = (n) => el('li', {}, el('span', { class: 'nr' }, `${n + 1}.`), knopf(n), el('p', {}, mini ? beide(lines[n].warum) : [beide(VERB[steps[n].action]), warnung(steps[n])].filter(Boolean).join('. ')));
  $('#steps').replaceChildren(...(mini ? phasen.map((p) => { const stellen = [...new Map(p.steps.map((n) => [lines[n].buch.join(), lines[n].buch])).values()]; return el('section', { class: 'phase' }, el('h3', {}, p.name, el('small', {}, p.fach)), el('p', { class: 'buch' }, t('Handbuch: ', 'Handbook: '), ...stellen.flatMap(([nr, seite], i) => [i ? ', ' : '', el('a', { href: QUELLE.seite(seite), target: '_blank', rel: 'noopener' }, t(`Schritt ${nr}, Seite ${seite}`, `step ${nr}, page ${seite}`))])), el('ol', {}, ...p.steps.map(punkt))); })
    : steps.length ? [el('ol', { class: 'liste' }, ...steps.slice(0, 200).map((_, n) => punkt(n)))] : [el('p', { class: 'empty' }, t('Noch kein Schritt.', 'No step yet.'))]));
  const offen = steps.map((s, n) => [n, s]).filter(([, s]) => s.action === 'unknown' || s.warnings.length);
  $('#found').replaceChildren(...(steps.length ? [el('p', {}, t(`${steps.length - unknown} von ${steps.length} Schritten kann das Labor zeigen.`, `The laboratory can show ${steps.length - unknown} of ${steps.length} steps.`)), offen.length ? el('ul', {}, ...offen.slice(0, 40).map(([n, s]) => el('li', {}, el('b', {}, `${n + 1}. ${gross(s.text)}: `), s.action === 'unknown' ? t('nicht darstellbar', 'cannot be shown') : warnung(s)))) : el('p', { class: 'tag ok' }, t('Keine Lücken gefunden', 'No gaps found'))] : [el('p', { class: 'empty' }, t('Noch kein Schritt erkannt.', 'No step recognised yet.'))]));
}
function neues(text) { eigenes = text; fehler = null; at = 0; laden(); tour.go(0); if (protokoll.steps.length) $('#lab').scrollIntoView(); }
$('#build').addEventListener('click', () => neues($('#text').value));
$('#sample').addEventListener('click', () => { $('#text').value = BEISPIEL[lang()]; neues($('#text').value); });
$('#reset').addEventListener('click', () => { $('#text').value = alsText(lang()); neues(null); });
onLanguage(() => { if (eigenes === null) $('#text').value = alsText(lang(), fehler); laden(); zeigeLupe(); });

$('#text').value = alsText(lang()); laden();
await tour.start(async (lab) => { szene = await createProtocolScene(lab, tour.frame); laden(); });
