import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { band, loadForest } from '../healthalliance/forest.js';
const read = (p) => readFileSync(new URL(p, import.meta.url));
test('browser model gives the same score as scikit-learn for 300 random patients', () => {
  const bin = read('../healthalliance/forest.bin');
  const predict = loadForest(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength), JSON.parse(read('../healthalliance/model.json')));
  const cases = JSON.parse(read('healthalliance_cases.json'));
  assert.equal(cases.length, 300);
  for (const [a, b, c, d, e, p, label] of cases) {
    const got = predict([a, b, c, d, e]);
    assert.ok(Math.abs(got - p) < 2e-6, `${[a, b, c, d, e]}: ${got} instead of ${p}`);
    assert.equal(band(got), label);
  }
});
