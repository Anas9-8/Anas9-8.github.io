import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluate, parseValues, withRuns } from '../aria/westgard.js';

const data = JSON.parse(readFileSync(new URL('../aria/data.json', import.meta.url)));

test('browser rules agree with the Python rules for all 72 series', () => {
  assert.equal(data.runs.length, 72);
  for (const run of withRuns(data.runs)) {
    const { status, hits } = evaluate(run.z, run.run);
    const rules = Object.keys(hits).filter((id) => id !== '1-2s').sort();
    assert.deepEqual({ status, rules }, { status: run.py.status, rules: [...run.py.rules].sort() }, `${run.i} ${run.t} ${run.l}`);
  }
});
test('each rule fires on a textbook example and stays silent just below it', () => {
  assert.equal(evaluate([0, 0, 2]).status, 'PASS');
  assert.equal(evaluate([0, 0, 2.1]).status, 'WARNING');
  assert.deepEqual(evaluate([0, 0, 3.1]).hits['1-3s'], [2]);
  assert.deepEqual(evaluate([0, 2.1, 2.2]).hits['2-2s'], [1, 2]);
  assert.equal(evaluate([0, 2.1, -2.2]).hits['2-2s'], undefined);
  assert.deepEqual(evaluate([0, 2.3], [[0, 1], [-2.2, 2.3]]).hits['R-4s'], [1]);
  assert.equal(evaluate([0, 2.3], [[0, 1], [-1.9, 2.3]]).hits['R-4s'], undefined);
  assert.equal(evaluate([2.3, -2.2]).hits['R-4s'], undefined);   // only inside one run, never from one run to the next
  assert.deepEqual(evaluate([1.1, 1.2, 1.3, 1.4]).hits['4-1s'], [0, 1, 2, 3]);
  assert.equal(evaluate(Array(9).fill(0.1)).status, 'PASS');
  assert.equal(evaluate(Array(10).fill(-0.1)).status, 'FAIL');
});
test('visitor input', () => {
  assert.deepEqual(parseValues('0,5 -1.2\n3').values, [0.5, -1.2, 3]);
  assert.equal(parseValues('  ').error, 'empty');
  assert.equal(parseValues('1 abc').error, 'format');
  assert.equal(parseValues('1 '.repeat(201)).error, 'many');
});
