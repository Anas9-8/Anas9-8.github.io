// The browser must give the same answers as the Python code in biosamples-mcp. tests/make_biosamples.py wrote them down.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createParser } from '../biosamples/parser.js';

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const { describe } = createParser(read('../biosamples/data.json'));
for (const { given, status, details, questions, record } of read('./biosamples_cases.json')) {
  test(given[0] || '(empty)', () => {
    const r = describe(...given);
    assert.equal(r.status, status); assert.deepEqual(r.details, details); assert.deepEqual(r.questions.map((q) => [q.field, q.reason]), questions); assert.deepEqual(r.record, record);
  });
}
