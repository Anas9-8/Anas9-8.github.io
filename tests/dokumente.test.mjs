// The browser must judge answers exactly like the Python code. tests/make_dokumente.py wrote the expected results.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { bestPassage, keywordSearch, unsupportedNumbers, validVersions } from '../dokumente/pruefen.js';

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url))), { passages, cases } = read('./dokumente_cases.json'), documents = read('../dokumente/documents.json');
for (const c of cases) test(`check: ${c.answer || '(empty)'}`, () => { assert.deepEqual(unsupportedNumbers(c.answer, passages), c.unsupported); assert.equal(bestPassage(c.answer, passages), c.best); });
test('the valid version depends on the day', () => { assert.equal(validVersions(documents, '2026-09-30')['SOP-012'], 1); assert.equal(validVersions(documents, '2026-10-01')['SOP-012'], 2); assert.equal(validVersions(documents, '2020-01-01')['SOP-012'], undefined); });
test('the keyword search only reads valid versions', () => {
  const find = (q, day) => keywordSearch(q, documents, day)[0];
  assert.match(find('Röhrchen gebrochen, wie lange warten?', '2026-12-24').text, /30 Minuten/); assert.match(find('Röhrchen gebrochen, wie lange warten?', '2026-09-01').text, /10 Minuten/);
  assert.equal(find('Wann wird die Pipette kalibriert?', '2026-12-24').doc.doc_id, 'SOP-021'); assert.equal(find('Wo parke ich mein Fahrrad?', '2026-12-24'), undefined); assert.equal(find('', '2026-12-24'), undefined);
});
