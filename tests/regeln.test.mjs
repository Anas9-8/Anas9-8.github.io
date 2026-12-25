// The page has to say exactly what the UiPath robot wrote into its lists.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NICHT_LESBAR, lesen, pruefen } from '../rechnungen/regeln.js';

const { listen, rechnungen } = JSON.parse(readFileSync(new URL('../rechnungen/daten.json', import.meta.url), 'utf8'));
/** A very small XML reader, just enough for these files. A file that breaks off gives null. */
function oeffnen(xml) {
  const wurzel = { kinder: [] }, weg = [wurzel];
  for (const [, ende, name, text] of xml.matchAll(/<(\/?)([\w:]+)[^>]*>([^<]*)/g)) {
    if (ende) weg.pop();
    else { const knoten = { name: name.split(':').pop(), text, kinder: [] }; weg.at(-1).kinder.push(knoten); weg.push(knoten); }
  }
  return weg.length === 1 && xml.trim().endsWith('>') ? wurzel.kinder[0] : null;
}
const ergebnisse = [];
for (const { datei, xml } of rechnungen) {
  const wurzel = oeffnen(xml), f = wurzel && lesen(wurzel, listen.felder, (knoten, name) => knoten.kinder.find((k) => k.name === name), (knoten) => knoten.text);
  ergebnisse.push({ datei, ...(f ? pruefen(f, listen, ergebnisse) : NICHT_LESBAR) });
}

test('the twelve invoices give the same reasons as the UiPath run', () => {
  assert.deepEqual(ergebnisse.map((r) => r.gruende.map((g) => g.de).join(' | ')), [
    '', '', 'Pflichtangabe fehlt: Leistungsdatum', 'Rechnungs-Nr gibt es schon | Betrag ist höher als die offene Bestellung', 'Beträge stimmen nicht: Netto plus Steuer muss Brutto sein', '',
    'IBAN ist anders als beim Lieferanten gespeichert', 'Betrag ist höher als die offene Bestellung', 'Über 1000 Euro: Freigabe nötig', 'Lieferant ist nicht bekannt | IBAN fehlt oder ist ungültig | Keine passende Bestellung',
    'Rechnung ist nicht an uns gerichtet | Keine passende Bestellung', 'Datei ist nicht lesbar']);
});
test('the official checker accepts ten invoices, also the forged one', () => {
  assert.equal(rechnungen.filter((r) => r.offiziell).length, 10);
  assert.equal(rechnungen.find((r) => r.datei === '07_neue_iban.xml').offiziell, true);
});
test('the person gets the telephone number from the own list, not the one on the forged invoice', () => {
  const i = rechnungen.findIndex((r) => r.datei === '07_neue_iban.xml'), aufDerRechnung = rechnungen[i].xml.match(/<cbc:Telephone>([^<]*)/)[1];
  assert.equal(ergebnisse[i].telefon, listen.lieferanten.find((l) => l.Name === 'Muster Bürobedarf GmbH').Telefon);
  assert.notEqual(ergebnisse[i].telefon, aufDerRechnung);
});
