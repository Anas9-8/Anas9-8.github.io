// The same cases as tests/test_followup.py in the HealthAlliance repository.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { orderCalls, requiredSteps } from '../healthalliance/followup.js';

const cases = JSON.parse(readFileSync(new URL('./followup_cases.json', import.meta.url)));
test('required steps follow only from facts', () => { for (const [facts, expected] of cases.steps) assert.deepEqual(requiredSteps(...facts), expected); });
test('calls go to the highest scores until the capacity is used', () => { for (const [given, expected] of cases.calls) assert.deepEqual(orderCalls(...given), expected); });
