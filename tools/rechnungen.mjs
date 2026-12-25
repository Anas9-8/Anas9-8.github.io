// Copies the invoices, the lists, the rules and the answer of the official checker from the project invoice-intake-automation into the page.
// Run: node tools/rechnungen.mjs ../invoice-intake-automation
import { copyFileSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const [quelle = '../invoice-intake-automation'] = process.argv.slice(2), ziel = new URL('../rechnungen/', import.meta.url);
const text = (pfad) => readFileSync(`${quelle}/${pfad}`, 'utf8').replace(/^\uFEFF/, '');
function liste(pfad) { const [kopf, ...zeilen] = text(pfad).split(/\r?\n/).filter(Boolean).map((zeile) => zeile.split(';')); return zeilen.map((zeile) => Object.fromEntries(kopf.map((name, i) => [name, zeile[i]]))); }

const DATEN = 'uipath/Data', offiziell = liste('docs/offizielle_pruefung.csv');
const daten = {
  listen: { felder: liste(`${DATEN}/0_Listen/Felder.csv`), lieferanten: liste(`${DATEN}/0_Listen/Lieferanten.csv`), bestellungen: liste(`${DATEN}/0_Listen/Bestellungen.csv`) },
  rechnungen: readdirSync(`${quelle}/${DATEN}/1_Eingang`).sort().map((datei) => ({ datei, offiziell: offiziell.find((zeile) => zeile.Datei === datei)['Offizielles Prüfprogramm'] === 'angenommen', xml: text(`${DATEN}/1_Eingang/${datei}`) })),
};
writeFileSync(new URL('daten.json', ziel), `${JSON.stringify(daten)}\n`); copyFileSync(`${quelle}/regeln.js`, new URL('regeln.js', ziel));
console.log(daten.rechnungen.length, 'invoices,', daten.rechnungen.filter((r) => r.offiziell).length, 'accepted by the official checker');
