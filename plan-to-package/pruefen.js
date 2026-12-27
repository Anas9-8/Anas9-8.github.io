// Plan to Package: compares a data management plan with the files that are really there.
// Used by the web page and by the command line tool (tools/plan-to-package.mjs). No network, no AI: fixed rules only.
// The plan follows the "DMP Common Standard for machine-actionable DMPs" (RDA). The package is an RO-Crate 1.1.

/** Ten rules. `letter`: part of FAIR the rule belongs to. `ask`: a person can answer it with a sentence. Without `ask` the files themselves have to change. */
export const RULES = [
  { id: 'there', letter: 'R', de: 'Alles Versprochene ist da', en: 'Everything promised is there' },
  { id: 'format', letter: 'I', de: 'Formate wie im Plan', en: 'Formats as planned' },
  { id: 'readable', letter: 'I', de: 'Tabellen sind heil', en: 'Tables are intact' },
  { id: 'private', letter: 'A', de: 'Keine Personendaten', en: 'No personal data' },
  { id: 'planned', letter: 'R', de: 'Nichts Ungeplantes dabei', en: 'Nothing unplanned inside' },
  { id: 'explained', letter: 'R', de: 'Jede Spalte ist erklärt', en: 'Every column is explained', ask: true },
  { id: 'licence', letter: 'R', de: 'Lizenz ist klar', en: 'Licence is clear', ask: true },
  { id: 'person', letter: 'R', de: 'Person mit ORCID', en: 'Person with ORCID', ask: true },
  { id: 'described', letter: 'F', de: 'Beschreibung und Stichwörter', en: 'Description and keywords', ask: true },
  { id: 'place', letter: 'F', de: 'Ort der Veröffentlichung', en: 'Place of publication', ask: true },
];
export const LICENCES = { 'CC-BY-4.0': 'https://creativecommons.org/licenses/by/4.0/', 'CC0-1.0': 'https://creativecommons.org/publicdomain/zero/1.0/', 'CC-BY-SA-4.0': 'https://creativecommons.org/licenses/by-sa/4.0/', 'MIT': 'https://spdx.org/licenses/MIT' };
export const TYPES = { csv: 'text/csv', tsv: 'text/tab-separated-values', txt: 'text/plain', md: 'text/markdown', json: 'application/json', xml: 'application/xml', png: 'image/png', jpg: 'image/jpeg', tif: 'image/tiff', tiff: 'image/tiff', pdf: 'application/pdf', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', zip: 'application/zip' };
const README = /^(readme|liesmich|codebook|data_dictionary)\b/i, PRIVATE = /^(vor|nach|full_?|first_?|last_?|patient_?|sur)?name$|geburt|birth|^dob$|e-?mail|telefon|phone|adresse|address|versicher|insurance|^ssn$/i, MAIL = /[\w.+-]+@[\w-]+\.[a-z]{2,}/i;
const ending = (path) => (/\.([^./]+)$/.exec(path)?.[1] ?? '').toLowerCase(), base = (path) => path.split('/').pop();
const licenceOf = (text) => Object.keys(LICENCES).find((k) => String(text ?? '').replace(/\/$/, '').toLowerCase() === k.toLowerCase() || String(text ?? '').replace(/^http:/, 'https:').replace(/\/?$/, '/').toLowerCase() === LICENCES[k].replace(/\/?$/, '/').toLowerCase());

/** The last character of an ORCID is a check digit (ISO 7064, MOD 11-2). */
export function orcidOk(text) {
  const digits = String(text ?? '').replace(/^https?:\/\/orcid\.org\//, '').replaceAll('-', '').toUpperCase(); if (!/^\d{15}[\dX]$/.test(digits)) return false;
  const total = [...digits.slice(0, 15)].reduce((sum, d) => ((sum + Number(d)) * 2) % 11, 0), check = (12 - total) % 11; return digits[15] === (check === 10 ? 'X' : String(check));
}

/** One line of a table. Quotes may hide a separator. */
function cells(line, mark) {
  const out = []; let cell = '', quoted = false;
  for (let i = 0; i < line.length; i++) { const c = line[i]; if (c === '"') { if (quoted && line[i + 1] === '"') { cell += '"'; i++; } else quoted = !quoted; } else if (c === mark && !quoted) { out.push(cell.trim()); cell = ''; } else cell += c; }
  out.push(cell.trim()); return out;
}

/** What a machine can see in one file: size, checksum, columns, rows, damage. bytes: Uint8Array. */
export async function facts(path, bytes) {
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const kind = ending(path), file = { path, size: bytes.length, sha256: hash, kind };
  if (!['csv', 'tsv', 'txt', 'md', 'json'].includes(kind)) return file;
  const text = new TextDecoder().decode(bytes).replace(/^\uFEFF/, ''); if (README.test(base(path)) || kind === 'md') return { ...file, text };
  if (kind === 'csv' || kind === 'tsv') {
    const lines = text.split(/\r?\n/).map((l, i) => [l, i + 1]).filter(([l]) => l.trim() && !l.startsWith('#')), first = lines[0]?.[0] ?? '', mark = kind === 'tsv' ? '\t' : [',', ';'].sort((a, b) => cells(first, b).length - cells(first, a).length)[0];
    file.columns = first ? cells(first, mark) : []; file.rows = Math.max(0, lines.length - 1);
    file.broken = lines.slice(1).map(([l, n]) => [n, cells(l, mark).length]).filter(([, n]) => n !== file.columns.length).map(([n]) => n).slice(0, 5);
    file.mail = MAIL.test(text);
  }
  return file;
}

/** A table whose column names are all codes of the same shape (001-01, 001-02 …) is a matrix: explaining each code would help nobody. */
const matrix = (columns) => columns.length > 20 && new Set(columns.slice(1).map((c) => c.replace(/\d/g, '0'))).size <= 3;

/** Which promise a file belongs to: the plan names a folder or the beginning of a path. */
const promiseOf = (plan, path) => plan.dmp.dataset.find((d) => { const id = d.dataset_id?.identifier ?? ''; return id === './' || path.startsWith(id); });

/** Compares plan and files. answers: what the person added, by rule id. Returns ten results; ok false means open. */
export function check(plan, files, answers = {}) {
  const { dmp } = plan, sets = dmp.dataset, readme = files.filter((f) => f.text != null && README.test(base(f.path))), words = readme.map((f) => f.text).join('\n').toLowerCase(), data = files.filter((f) => !readme.includes(f)), out = [];
  const put = (id, ok, de, en, marked = []) => out.push({ ...RULES.find((r) => r.id === id), id, ok, why: { de, en }, files: marked, answered: Boolean(answers[id]) });
  const list = (a) => a.slice(0, 4).join(', ') + (a.length > 4 ? ' …' : '');

  const empty = sets.filter((d) => !data.some((f) => promiseOf(plan, f.path) === d && f.size));
  put('there', !empty.length, empty.length ? `Versprochen, aber nicht da: ${list(empty.map((d) => d.title))}` : `${sets.length} von ${sets.length} Datensätzen gefunden`, empty.length ? `Promised but missing: ${list(empty.map((d) => d.title))}` : `${sets.length} of ${sets.length} datasets found`);

  const wrong = data.filter((f) => { const d = promiseOf(plan, f.path), allowed = (d?.distribution ?? []).flatMap((x) => x.format ?? []); return allowed.length && !allowed.includes(TYPES[f.kind] ?? f.kind); });
  put('format', !wrong.length, wrong.length ? `Anderes Format als versprochen: ${list(wrong.map((f) => base(f.path)))}` : 'Alle Dateien haben das versprochene Format', wrong.length ? `Other format than promised: ${list(wrong.map((f) => base(f.path)))}` : 'All files have the promised format', wrong.map((f) => f.path));

  const torn = data.filter((f) => f.broken?.length || (f.columns && !f.rows) || !f.size);
  put('readable', !torn.length, torn.length ? torn.slice(0, 3).map((f) => (f.broken?.length ? `${base(f.path)}: Zeile ${f.broken.join(', ')} hat eine andere Zahl von Spalten` : `${base(f.path)} ist leer`)).join('; ') : 'Jede Zeile hat gleich viele Spalten',
    torn.length ? torn.slice(0, 3).map((f) => (f.broken?.length ? `${base(f.path)}: line ${f.broken.join(', ')} has a different number of columns` : `${base(f.path)} is empty`)).join('; ') : 'Every line has the same number of columns', torn.map((f) => f.path));

  const people = data.filter((f) => f.mail || f.columns?.some((c) => PRIVATE.test(c))), allowed = sets.some((d) => d.personal_data === 'yes');
  put('private', !people.length, people.length ? `${list(people.map((f) => base(f.path)))}: ${list(people.flatMap((f) => f.columns.filter((c) => PRIVATE.test(c)))) || 'E-Mail-Adresse'}. ${allowed ? 'Darf nicht öffentlich werden.' : 'Der Plan sagt: keine Personendaten.'}` : 'Keine Spalte sieht nach Personen aus',
    people.length ? `${list(people.map((f) => base(f.path)))}: ${list(people.flatMap((f) => f.columns.filter((c) => PRIVATE.test(c)))) || 'e-mail address'}. ${allowed ? 'Must not become public.' : 'The plan says: no personal data.'}` : 'No column looks like personal data', people.map((f) => f.path));

  const extra = data.filter((f) => !promiseOf(plan, f.path)), twins = data.filter((f, i) => data.findIndex((g) => g.sha256 === f.sha256) !== i), odd = [...new Set([...extra, ...twins])];
  put('planned', !odd.length, odd.length ? [extra.length && `Steht nicht im Plan: ${list(extra.map((f) => f.path))}`, twins.length && `Doppelt: ${list(twins.map((f) => base(f.path)))}`].filter(Boolean).join('; ') : 'Jede Datei gehört zu einem Datensatz im Plan',
    odd.length ? [extra.length && `Not in the plan: ${list(extra.map((f) => f.path))}`, twins.length && `Duplicate: ${list(twins.map((f) => base(f.path)))}`].filter(Boolean).join('; ') : 'Every file belongs to a dataset in the plan', odd.map((f) => f.path));

  const said = `${words}\n${String(answers.explained ?? '').toLowerCase()}`, has = (w) => said.split(/[^\p{L}\p{N}_.%°-]+/u).some((x) => x.replace(/[.-]+$/, '') === w.toLowerCase());
  const open = data.filter((f) => f.columns).flatMap((f) => (matrix(f.columns) ? (said.includes(base(f.path).toLowerCase()) ? [] : [base(f.path)]) : f.columns.filter((c) => c && !has(c)))), all = [...new Set(open)], unknown = all.length === 1 && String(answers.explained ?? '').trim().length >= 10 ? [] : all;   // one gap, one answer: the name need not be repeated
  put('explained', !unknown.length, unknown.length ? `Ohne Erklärung: ${list(unknown)}` : 'Die README erklärt alle Spalten', unknown.length ? `Without explanation: ${list(unknown)}` : 'The README explains all columns'); out.at(-1).open = unknown;

  const promised = [...new Set(sets.flatMap((d) => d.distribution ?? []).flatMap((x) => x.license ?? []).map((l) => licenceOf(l.license_ref)))], licence = licenceOf(answers.licence) ?? (promised.length === 1 ? promised[0] : undefined);
  const inFiles = Object.keys(LICENCES).filter((k) => words.includes(k.toLowerCase()) || words.includes(k.toLowerCase().replace(/-(?=\d)/, ' ').replace('cc-', 'cc '))), clash = !answers.licence && licence && inFiles.length && !inFiles.includes(licence);
  put('licence', Boolean(licence) && !clash, clash ? `Der Plan sagt ${licence}, die README sagt ${inFiles[0]}` : licence ? `${licence} gilt für alle Dateien` : 'Keine eindeutige Lizenz. Niemand weiß, was erlaubt ist.', clash ? `The plan says ${licence}, the README says ${inFiles[0]}` : licence ? `${licence} applies to all files` : 'No clear licence. Nobody knows what is allowed.');

  const orcid = answers.person ?? dmp.contact?.contact_id?.identifier, person = Boolean(dmp.contact?.name) && orcidOk(orcid);
  put('person', person, person ? `${dmp.contact.name} ist eindeutig erkennbar` : orcid ? 'Die ORCID hat eine falsche Prüfziffer' : `${dmp.contact?.name || 'Niemand'}: ORCID fehlt`, person ? `${dmp.contact.name} can be identified` : orcid ? 'The ORCID has a wrong check digit' : `${dmp.contact?.name || 'Nobody'}: ORCID is missing`);

  const about = String(answers.described ?? dmp.description ?? '').trim(), keys = [...new Set(sets.flatMap((d) => d.keyword ?? []))], full = about.length >= 40 && (keys.length > 0 || Boolean(answers.described));
  put('described', full, full ? 'Andere können verstehen, worum es geht' : about.length < 40 ? 'Die Beschreibung fehlt oder ist zu kurz' : 'Stichwörter fehlen', full ? 'Others can understand what this is about' : about.length < 40 ? 'The description is missing or too short' : 'Keywords are missing');

  const host = answers.place ?? sets.flatMap((d) => d.distribution ?? []).map((x) => x.host?.title).find(Boolean);
  put('place', Boolean(host), host ? `${host} vergibt eine dauerhafte Nummer (DOI)` : 'Der Plan nennt kein Archiv', host ? `${host} assigns a permanent number (DOI)` : 'The plan names no repository');
  return out;
}

/** The next thing a person can answer, or null. One question at a time. */
export function question(results) {
  const r = results.find((x) => !x.ok && x.ask); if (!r) return null;
  return { id: r.id, ...{
    explained: r.open?.length === 1 ? { de: `Was bedeutet die Spalte ${r.open[0]}? Bitte mit Einheit.`, en: `What does the column ${r.open[0]} mean? Please give the unit.` } : { de: `Was bedeuten diese Spalten: ${r.open?.slice(0, 6).join(', ')}? Bitte jede mit Namen und Einheit.`, en: `What do these columns mean: ${r.open?.slice(0, 6).join(', ')}? Please give name and unit.` },
    licence: { de: 'Unter welcher Lizenz dürfen andere die Daten benutzen?', en: 'Under which licence may others use the data?', choices: Object.keys(LICENCES).slice(0, 3) },
    person: { de: 'Wie lautet die ORCID der verantwortlichen Person?', en: 'What is the ORCID of the responsible person?' },
    described: { de: 'Worum geht es in diesen Daten? Bitte in ein bis zwei Sätzen.', en: 'What are these data about? One or two sentences, please.' },
    place: { de: 'In welchem Archiv sollen die Daten erscheinen?', en: 'In which repository will the data be published?', choices: ['Zenodo', 'BioImage Archive', 'BioStudies'] },
  }[r.id] };
}
/** Files have to change before a package may exist. */
export const blocked = (results) => results.filter((r) => !r.ok && !r.ask);
/** FAIR letters with their rules. A letter is only green when all its rules are. */
export const fair = (results) => ['F', 'A', 'I', 'R'].map((letter) => { const rules = results.filter((r) => r.letter === letter); return { letter, ok: rules.every((r) => r.ok), done: rules.filter((r) => r.ok).length, all: rules.length, rules }; });

/** The label on the box: ro-crate-metadata.json. Throws while anything is open, so nothing half-finished leaves the archive. */
export function crate(plan, files, answers = {}, date = new Date().toISOString().slice(0, 10)) {
  const results = check(plan, files, answers), open = results.filter((r) => !r.ok); if (open.length) throw new Error(`open: ${open.map((r) => r.id).join(', ')}`);
  const { dmp } = plan, orcid = `https://orcid.org/${String(answers.person ?? dmp.contact.contact_id.identifier).replace(/^https?:\/\/orcid\.org\//, '')}`, first = dmp.dataset.flatMap((d) => d.distribution ?? []), licence = licenceOf(answers.licence) ?? licenceOf(first.flatMap((x) => x.license ?? [])[0].license_ref), link = LICENCES[licence], host = answers.place ?? first.map((x) => x.host?.title).find(Boolean), where = first.map((x) => x.host?.url).find(Boolean);
  const id = (f) => f.url ?? encodeURI(f.path), folders = dmp.dataset.filter((d) => d.dataset_id.identifier.endsWith('/') && d.dataset_id.identifier !== './');
  const part = (f) => ({ '@id': id(f), '@type': 'File', name: base(f.path), contentSize: String(f.size), encodingFormat: TYPES[f.kind] ?? 'application/octet-stream', sha256: f.sha256, ...(f.columns ? { description: `${f.rows} rows, ${f.width ?? f.columns.length} columns` } : {}) });
  const inside = (d) => files.filter((f) => f.path.startsWith(d.dataset_id.identifier)), loose = files.filter((f) => !folders.some((d) => inside(d).includes(f)));
  return { '@context': ['https://w3id.org/ro/crate/1.1/context', { sha256: 'https://w3id.org/ro/terms/workflow-run#sha256' }], '@graph': [
    { '@id': 'ro-crate-metadata.json', '@type': 'CreativeWork', conformsTo: { '@id': 'https://w3id.org/ro/crate/1.1' }, about: { '@id': './' } },
    { '@id': './', '@type': 'Dataset', name: dmp.title, description: answers.described ?? dmp.description, datePublished: date, license: { '@id': link }, author: { '@id': orcid }, keywords: [...new Set(dmp.dataset.flatMap((d) => d.keyword ?? []))].join(', ') || dmp.title, publisher: { '@id': where ?? '#repository' }, hasPart: [...folders.map((d) => ({ '@id': d.dataset_id.identifier })), ...loose.map((f) => ({ '@id': id(f) }))], ...(answers.explained ? { variableMeasured: answers.explained } : {}) },
    ...folders.map((d) => ({ '@id': d.dataset_id.identifier, '@type': 'Dataset', name: d.title, description: d.description ?? d.title, hasPart: inside(d).map((f) => ({ '@id': id(f) })) })), ...files.map(part),
    { '@id': orcid, '@type': 'Person', name: dmp.contact.name }, { '@id': link, '@type': 'CreativeWork', name: licence, description: `Licence ${licence}` }, { '@id': where ?? '#repository', '@type': 'Organization', name: host, ...(where ? { url: where } : {}) } ] };
}

/** The FAIR report as text, German and English, with a reason for every rule. */
export const report = (plan, results) => `# FAIR report: ${plan.dmp.title}\n\nTen fixed rules of Plan to Package, not an official assessment.\n\n${fair(results).map((f) => `## ${f.letter}: ${f.done} of ${f.all}\n\n${f.rules.map((r) => `- ${r.ok ? '[x]' : '[ ]'} ${r.en}: ${r.why.en} / ${r.de}: ${r.why.de}`).join('\n')}`).join('\n\n')}\n`;

/** All entries of the finished package: label, plan, report and the files. raw: [path, Uint8Array]. */
export async function pack(plan, files, raw, answers = {}, date) {
  const OWN = ['ro-crate-metadata.json', 'dmp.json', 'fair-report.md'], text = (x) => new TextEncoder().encode(x), kept = files.filter((f) => !OWN.includes(f.path)), label = crate(plan, kept, answers, date);
  const added = [['dmp.json', text(`${JSON.stringify(plan, null, 2)}\n`), 'Data management plan (RDA DMP Common Standard)'], ['fair-report.md', text(report(plan, check(plan, kept, answers))), 'Ten rules with reasons']];
  for (const [path, bytes, description] of added) { const f = await facts(path, bytes); label['@graph'].push({ '@id': path, '@type': 'File', name: path, description, contentSize: String(f.size), encodingFormat: TYPES[f.kind], sha256: f.sha256 }); label['@graph'][1].hasPart.push({ '@id': path }); }
  return [['ro-crate-metadata.json', text(`${JSON.stringify(label, null, 2)}\n`)], ...added.map(([p, b]) => [p, b]), ...raw.filter(([p]) => !OWN.includes(p))];
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
/** A plain ZIP file without compression. entries: [path, Uint8Array]. */
export function zip(entries) {
  const enc = new TextEncoder(), parts = [], index = []; let at = 0;
  for (const [path, bytes] of entries) {
    const name = enc.encode(path); let crc = 0xffffffff; for (const b of bytes) crc = CRC[(crc ^ b) & 255] ^ (crc >>> 8); crc = (crc ^ 0xffffffff) >>> 0;
    const head = (sign, extra) => { const h = new DataView(new ArrayBuffer(extra ? 46 : 30)); let p = 0; const u16 = (v) => { h.setUint16(p, v, true); p += 2; }, u32 = (v) => { h.setUint32(p, v, true); p += 4; }; u32(sign); if (extra) u16(20); u16(20); u16(0x800); u16(0); u16(0); u16(0x21); u32(crc); u32(bytes.length); u32(bytes.length); u16(name.length); u16(0); if (extra) { u16(0); u16(0); u16(0); u32(0); u32(at); } return new Uint8Array(h.buffer); };
    index.push(head(0x02014b50, true), name); const local = head(0x04034b50); parts.push(local, name, bytes); at += local.length + name.length + bytes.length;
  }
  const size = index.reduce((n, a) => n + a.length, 0), end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
  const all = [...parts, ...index, new Uint8Array(end.buffer)], out = new Uint8Array(all.reduce((n, a) => n + a.length, 0)); let p = 0; for (const a of all) { out.set(a, p); p += a.length; } return out;
}
