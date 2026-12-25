import assert from 'node:assert/strict';
import test from 'node:test';
import { alsText, FEHLER, PHASEN, QUELLE, ZEILEN, zeilen } from '../labor/miniprep.js';
import { parseProtocol, sentences } from '../labor/protokoll.js';

const EXPECTED = 'add resuspend add invert add invert spin transfer spin discard add spin discard add spin discard spin newtube add wait spin'.split(' ');
const pick = ({ action, volume, minutes, times, to, speed }) => ({ action, volume, minutes, times, to, speed: speed?.value });

test('the miniprep is understood completely and gives the same steps in both languages', () => {
  const a = parseProtocol(alsText('de')), b = parseProtocol(alsText('en'));
  assert.deepEqual(a.steps.map((s) => s.action), EXPECTED);
  assert.deepEqual(a.steps.map(pick), b.steps.map(pick));
  assert.deepEqual([a.warnings, b.warnings, a.unknown], [0, 0, 0]);
  assert.deepEqual(b.liquids, [['Buffer P1', 250], ['Buffer P2', 250], ['Buffer N3', 350], ['Buffer PB', 500], ['Buffer PE', 750], ['Buffer EB', 50]].map(([name, volume]) => ({ name, volume })));
  assert.deepEqual(a.steps[7].after.tube, 50);
});
test('every step has a reason, a phase and a page in the handbook', () => {
  let last = 0;
  for (const z of ZEILEN) {
    assert.ok(z.warum.every((w) => w.length > 10)); assert.ok(z.phase === last || z.phase === last + 1, `phase after ${z.de}`); last = z.phase;
    assert.ok([26, 27].includes(z.buch[1]), 'the protocol stands on pages 26 and 27'); assert.match(QUELLE.seite(z.buch[1]), /^https:\/\/www\.qiagen\.com\/.+#page=2[67]$/);
  }
  assert.equal(last, PHASEN.length - 1);
});
test('each mistake changes exactly one line and is still understood', () => {
  const right = ZEILEN.map((z) => z.de);
  for (const [name, f] of Object.entries(FEHLER)) {
    const wrong = zeilen(name), changed = wrong.filter((z) => z.de !== right[z.index]).map((z) => z.index), missing = right.filter((_, i) => !wrong.some((z) => z.index === i));
    assert.equal(changed.length + missing.length, 1, name); assert.equal(wrong.filter((z) => z.falsch).length, 1, 'one step is marked');
    assert.deepEqual([parseProtocol(alsText('de', name)).unknown, parseProtocol(alsText('en', name)).unknown], [0, 0], name);
    assert.ok(Object.keys(f.folgen).every((i) => Number(i) >= f.zeile), 'only later steps are affected');
  }
});
test('sentences: numbers with a point stay together, list numbers go away', () => {
  assert.deepEqual(sentences('1. Add 8.5 µl water. Spin 1 min at 13.000 rpm.\n2) Vortex'), ['Add 8.5 µl water', 'Spin 1 min at 13.000 rpm', 'Vortex']);
});
test('several steps in one sentence', () => {
  assert.deepEqual(parseProtocol('Add 100 µl water and vortex, then centrifuge for 30 s at 5000 x g').steps.map(pick).map((s) => [s.action, s.volume ?? s.minutes ?? null]), [['add', 100], ['vortex', null], ['spin', 0.5]]);
});
test('units and ranges', () => {
  const s = parseProtocol('Add 0.5 ml water\nIncubate for 30-60 s at 42 °C\nPlace on ice for 2 min\nCentrifuge 1 h at 17,900 x g').steps;
  assert.deepEqual([s[0].volume, s[1].minutes, s[1].where, s[2].where, s[3].minutes, s[3].speed], [500, 1, 'block', 'ice', 60, { value: 17900, unit: '× g' }]);
});
test('nothing is invented: unknown steps, missing values and warnings are reported', () => {
  const r = parseProtocol('Run the gel at 120 V\nDo not vortex the lysate\nCentrifuge\nAdd 2 ml water\nAdd 5 µl DNA');
  assert.deepEqual(r.steps.map((s) => s.action), ['unknown', 'note', 'spin', 'add', 'add']);
  assert.equal(r.unknown, 1); assert.equal(r.steps[2].warnings.length, 2);
  assert.match(r.steps[3].warnings[0].en, /overflows/); assert.match(r.steps[4].warnings[0].en, /P20/);
});
test('impossible orders are noticed', () => {
  assert.match(parseProtocol('Transfer the supernatant to the column').steps[0].warnings.map((w) => w.en).join(), /nothing in the tube/);
  assert.match(parseProtocol('Add 200 µl lysis buffer\nDiscard the supernatant').steps[1].warnings[0].en, /not centrifuged/);
});
test('side remarks are not steps', () => {
  assert.deepEqual(parseProtocol('Mix by inverting 4 times without vortexing\nOhne zu vortexen\nInkubieren bis zu 5 min').steps.map((s) => s.action), ['invert', 'note', 'wait']);
});
test('empty, strange and very long text never breaks', () => {
  assert.equal(parseProtocol('').steps.length, 0); assert.equal(parseProtocol('12345 !!! 😀').steps.length, 0);
  assert.equal(parseProtocol('Add 1 µl water\n'.repeat(3000)).steps.length, 3000);
});
