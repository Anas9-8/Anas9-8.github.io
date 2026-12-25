import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { firstAlarm, movingAverage, withError } from '../aria/patients.js';
const day = JSON.parse(readFileSync(new URL('../aria/day.json', import.meta.url)));

test('the browser raises every alarm at the same patient as Python', () => {
  for (const [shift, expected] of day.alarms) assert.equal(firstAlarm(movingAverage(withError(day.values, day.start, shift), day.plan), day.plan), expected ?? -1, `shift ${shift}`);
});
test('extreme results are left out and too few patients give no average', () => {
  assert.deepEqual(movingAverage([139, 140, 200, 141, 142], { window: 3, low: 125, high: 155 }), [null, null, null, 140, 141]);
});
