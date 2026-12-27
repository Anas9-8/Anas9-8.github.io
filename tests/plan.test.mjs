import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { RULES, blocked, check, crate, facts, fair, orcidOk, pack, question, zip } from '../plan-to-package/pruefen.js';
const text = (s) => new TextEncoder().encode(s), all = JSON.parse(readFileSync(new URL('../plan-to-package/beispiele.json', import.meta.url), 'utf8')), get = (id) => all.find((e) => e.id === id);
const load = (e) => (e.real ? e.files : Promise.all(e.files.map(([p, s, coded]) => facts(p, coded ? new Uint8Array(Buffer.from(s, 'base64')) : text(s))))), open = (results) => results.filter((r) => !r.ok).map((r) => r.id);
const good = get('gut'), files = await load(good), copy = (x) => JSON.parse(JSON.stringify(x));

test('the model folder and the real TREC data pass all ten rules', async () => { assert.equal(RULES.length, 10); for (const e of [good, get('trec')]) assert.deepEqual(open(check(e.plan, await load(e))), []); });
test('the practice folder shows its mistakes and marks the right files', async () => {
  const r = check(get('training').plan, await load(get('training'))); assert.deepEqual(open(r), ['format', 'readable', 'private', 'planned', 'explained']);
  assert.deepEqual([...new Set(r.flatMap((x) => x.files))].sort(), ['bilder/hefe_39.pdf', 'messungen/proben.csv', 'messungen/wachstum_30_kopie.csv', 'messungen/wachstum_39.csv', 'neu/notiz_final_v2.txt']); });
test('a promised dataset that is missing cannot be answered away', async () => { const e = get('fehlt'), seen = await load(e), r = check(e.plan, seen, { there: 'is there', explained: 'x' }); assert.deepEqual(blocked(r).map((x) => x.id), ['there']); assert.throws(() => crate(e.plan, seen), /there/); });
test('one question after the other until nothing is open', async () => {
  const e = get('fragen'), seen = await load(e), answers = {}, asked = []; for (let q; (q = question(check(e.plan, seen, answers))); ) { assert.ok(!asked.includes(q.id), q.id); asked.push(q.id); answers[q.id] = e.answers[q.id]; }
  assert.deepEqual(asked, ['explained', 'licence', 'person', 'described']); assert.ok(crate(e.plan, seen, answers)); });
test('a useless answer leaves the question open', async () => { const e = get('fragen'), seen = await load(e); for (const [id, bad] of [['explained', 'no'], ['licence', 'free'], ['person', '0000-0002-1825-0098'], ['described', 'data']]) assert.ok(open(check(e.plan, seen, { ...e.answers, [id]: bad })).includes(id), id); });
test('check digit of the ORCID', () => { assert.ok(orcidOk('0000-0002-1825-0097')); assert.ok(orcidOk('https://orcid.org/0000-0002-1694-233X')); for (const bad of ['0000-0002-1825-0096', '', undefined, 'abc', '0000-0002-1825-00971']) assert.ok(!orcidOk(bad)); });
test('people in the data stop the package, by column name or by e-mail', async () => { for (const s of ['id,birth_date\n1,1964-01-01\n', 'id,note\n1,ask anna@example.org\n', 'id;Nachname\n1;Muster\n']) assert.ok(open(check(good.plan, [...files, await facts('messungen/x.csv', text(s))])).includes('private'), s); });
test('ordinary column names are not taken for people', async () => { for (const s of ['gene_name,value\nabc,1\n', 'surface,value\n1,1\n', 'filename,mailbox_count\na,1\n']) assert.ok(!open(check(good.plan, [...files, await facts('messungen/x.csv', text(s))])).includes('private'), s); });
test('tables: quotes, semicolons, byte order mark, comment lines, empty and torn files', async () => {
  const f = await facts('a.csv', text('\uFEFF# made by a device\r\n"name, long";b\r\n"x;y";2\r\n')); assert.deepEqual([f.columns, f.rows, f.broken], [['name, long', 'b'], 1, []]);
  assert.deepEqual((await facts('a.csv', text('# device\na,b\n1\n1,2\n\n1,2,3\n'))).broken, [3, 6]); const none = await facts('messungen/leer.csv', text('')); assert.ok(open(check(good.plan, [...files, none])).includes('readable')); });
test('plan and README must name the same licence', () => { const p = copy(good.plan); for (const d of p.dmp.dataset) d.distribution[0].license[0].license_ref = 'https://creativecommons.org/publicdomain/zero/1.0/'; assert.deepEqual(open(check(p, files)), ['licence']); assert.deepEqual(open(check(p, files, { licence: 'CC-BY-4.0' })), []); });
test('a plan with almost nothing in it does not break the program', () => { const r = check({ dmp: { dataset: [{ title: 'x' }] } }, []); assert.equal(r.length, 10); assert.ok(open(r).length >= 5); assert.ok(question(r)); });
test('every rule belongs to one letter of FAIR', () => { const f = fair(check(good.plan, files)); assert.equal(f.map((x) => x.letter).join(''), 'FAIR'); assert.equal(f.reduce((n, x) => n + x.all, 0), 10); });
test('the label names every file with its real checksum and all references exist', async () => {
  const c = crate(good.plan, files, {}, '2026-12-27'), g = c['@graph'], ids = new Set(g.map((x) => x['@id'])); assert.equal(ids.size, g.length); for (const f of files) assert.equal(g.find((x) => x['@id'] === f.path).sha256, f.sha256);
  (function walk(x) { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') { if (Object.keys(x).length === 1 && x['@id'] && x['@id'] !== 'https://w3id.org/ro/crate/1.1') assert.ok(ids.has(x['@id']), x['@id']); Object.values(x).forEach(walk); } })(g);
  assert.equal(files.find((f) => f.path === 'README.md').sha256, (await import('node:crypto')).createHash('sha256').update(good.files[0][1]).digest('hex')); });
test('the ZIP file has the right checksum and size', () => { const z = zip([['a/ü.txt', text('123456789')]]), v = new DataView(z.buffer); assert.equal(v.getUint32(14, true), 0xcbf43926); assert.equal(v.getUint32(22, true), 9); assert.equal(v.getUint32(z.length - 22, true), 0x06054b50); });
test('the package holds label, plan, report and every file once', async () => {
  const raw = good.files.map(([p, s, c]) => [p, c ? new Uint8Array(Buffer.from(s, 'base64')) : text(s)]), e = await pack(good.plan, files, [...raw, ['dmp.json', text('old')]], {}, '2026-12-27'), names = e.map(([p]) => p), g = JSON.parse(new TextDecoder().decode(e[0][1]))['@graph'];
  assert.deepEqual(names, ['ro-crate-metadata.json', 'dmp.json', 'fair-report.md', ...good.files.map(([p]) => p)]); for (const [p] of e.slice(1)) assert.ok(g.some((x) => x['@id'] === p), p); assert.match(new TextDecoder().decode(e[2][1]), /R: 5 of 5/); });
