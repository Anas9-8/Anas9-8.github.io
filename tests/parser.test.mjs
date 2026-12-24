import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '../biosamples/parser.js';
const data = JSON.parse(readFileSync(new URL('../biosamples/data.json', import.meta.url)));
test('browser parser agrees with the Python parser', () => {
  assert.equal(data.cases.length, 13);
  for (const c of data.cases) { const r = parse(c.text, data.words); assert.deepEqual(r.found, c.extracted, c.text); assert.deepEqual(r.missing, c.missing, c.text); }
});
