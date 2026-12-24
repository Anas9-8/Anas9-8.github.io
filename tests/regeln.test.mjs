import test from 'node:test';
import assert from 'node:assert/strict';
import { BEISPIELE, NICHT_LESBAR, pruefen } from '../formular/regeln.js';

const gut = BEISPIELE[0].felder;
const regeln = (aenderung, bekannt) => pruefen({ ...gut, ...aenderung }, bekannt).gruende.map((g) => g.regel);

test('ten sample forms give exactly the result of the UiPath run', () => {
  const bekannt = [];
  const ergebnis = BEISPIELE.map((b) => {
    if (!b.felder) return NICHT_LESBAR.gruende[0].de;
    const r = pruefen(b.felder, bekannt);
    bekannt.push(b.felder['Formular-Nr']);
    return r.ok ? `OK ${r.gesamt.toFixed(2)} ${r.kategorie}` : r.gruende.map((g) => g.de).join(' | ');
  });
  assert.deepEqual(ergebnis, [
    'OK 85.00 Chemikalie', 'OK 138.00 Verbrauchsmaterial', 'Pflichtfeld fehlt: E-Mail',
    'Menge ist keine ganze Zahl von 1 bis 500', 'Über 1000 Euro: Genehmigung nötig', 'Formular-Nr ist doppelt',
    'Kategorie ist unklar', 'Datum ist ungültig (erwartet JJJJ-MM-TT)', 'OK 85.20 Chemikalie', 'Datei ist nicht lesbar',
  ]);
});
test('limits are exact', () => {
  assert.deepEqual(regeln({ Menge: '500', Einzelpreis: '2' }), []);
  assert.deepEqual(regeln({ Menge: '500', Einzelpreis: '2,01' }), [8]);
  assert.deepEqual(regeln({ Menge: '501', Einzelpreis: '0.01' }), [6]);
  assert.deepEqual(regeln({ Menge: '0' }), [6]);
  assert.deepEqual(regeln({ Menge: '-5' }), [6]);
  assert.deepEqual(regeln({ Einzelpreis: '0' }), [7]);
});
test('leap years are handled', () => {
  assert.deepEqual(regeln({ Datum: '2028-02-29' }), []);
  assert.deepEqual(regeln({ Datum: '2026-02-29' }), [4]);
});
test('empty form names every required field once', () => {
  assert.deepEqual(pruefen({}).gruende.map((g) => g.regel), [1]);
});
test('wrong number format and known number', () => {
  assert.deepEqual(regeln({ 'Formular-Nr': 'ba-1' }), [2]);
  assert.deepEqual(regeln({}, ['BA-2026-001']), [3]);
});
