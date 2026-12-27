#!/usr/bin/env node
// Plan to Package on the command line. Needs only Node 20 or newer, sends nothing.
//   node tools/plan-to-package.mjs <plan.json> <folder> [--answers answers.json] [--out package.zip]
//   node tools/plan-to-package.mjs --trec <folder with the files of doi.org/10.5281/zenodo.15830268>   writes what was seen in the real data into the examples
// Exit code: 0 package possible, 2 something is open, 1 wrong use.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { check, facts, fair, pack, question, zip } from '../plan-to-package/pruefen.js';

const args = process.argv.slice(2), option = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args.splice(i, 2)[1]; }, json = (file) => JSON.parse(readFileSync(file, 'utf8'));
const trec = option('--trec'), answers = option('--answers'), out = option('--out');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : e.isFile() ? [join(dir, e.name)] : []));
if (trec) {
  const file = new URL('../plan-to-package/beispiele.json', import.meta.url), all = json(file), real = all.find((e) => e.id === 'trec');
  real.files = await Promise.all(real.load.map(async ([name, url]) => { const f = await facts(name, readFileSync(join(trec, name))); if (f.columns) { f.width = f.columns.length; f.columns = f.columns.slice(0, 30); } return { ...f, url }; }));
  writeFileSync(file, `${JSON.stringify(all, null, 1)}\n`); console.log(real.files.map((f) => `${f.path}: ${f.size} bytes, ${f.rows ?? '-'} rows`).join('\n')); process.exit(0);
}
if (args.length !== 2) { console.error('node tools/plan-to-package.mjs <plan.json> <folder> [--answers answers.json] [--out package.zip]'); process.exit(1); }
const [planFile, folder] = args, plan = json(planFile), paths = walk(folder).filter((p) => !/(^|[\\/])(\.|Thumbs\.db)/.test(relative(folder, p))), bytes = paths.map((p) => readFileSync(p));
const files = await Promise.all(paths.map((p, i) => facts(relative(folder, p).split(sep).join('/'), bytes[i]))), given = answers ? json(answers) : {}, results = check(plan, files, given);
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'OPEN'} ${r.en}: ${r.why.en}`);
console.log(fair(results).map((f) => `${f.letter} ${f.done}/${f.all}`).join('   '));
const next = question(results); if (next) console.log(`Question (${next.id}): ${next.en}`);
if (results.some((r) => !r.ok)) process.exit(2);
if (out) { writeFileSync(out, zip(await pack(plan, files, files.map((f, i) => [f.path, new Uint8Array(bytes[i])]), given))); console.log(`written: ${out}`); }
