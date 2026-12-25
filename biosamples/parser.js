// The same steps as src/parser.py and src/record.py in biosamples-mcp: word lists and simple rules, no AI model.
// tests/biosamples.test.mjs compares both with the answers of the Python code.
const EDGE = '[\\p{L}\\p{N}_]', whole = (s, flags = 'giu') => new RegExp(`(?<!${EDGE})(?:${s})(?!${EDGE})`, flags), plain = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const NEGATION = /(?<![\p{L}\p{N}_])(no|not|without|never|kein|keine|keinen|ohne|nicht)( (known|history of|signs of|bekannte|bekannten|any|have|has|had))? $/u;
const MISSING_VALUES = ['not collected', 'not provided', 'not applicable', 'restricted access'];
export const FIELDS = ['organism', 'material', 'collection_date', 'country', 'disease', 'sex', 'age'];
const ARCHIVE_NAMES = { organism: 'organism', material: 'tissue', disease: 'disease', sex: 'sex', age: 'age', collection_date: 'collection date', country: 'geographic location (country and/or sea)' };

export function createParser({ words, checklists }) {
  // Long expressions first: "lung cancer" is a disease, so it must not also count as the material "lung".
  const entries = ['organism', 'material', 'disease', 'country'].flatMap((field) => Object.entries(words[field]).flatMap(([value, info]) => (info.words ?? info).map((word) => ({ word, field, value })))).sort((a, b) => b.word.length - a.word.length);
  const realDate = (y, m, d) => { const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, x = new Date(`${iso}T00:00:00Z`); return !Number.isNaN(x.getTime()) && x.toISOString().slice(0, 10) === iso ? iso : null; };

  function findWords(text) {
    const lower = text.toLowerCase(), taken = new Set(), found = {};
    for (const { word, field, value } of entries) for (const m of lower.matchAll(whole(plain(word), 'gu'))) {
      const spot = Array.from(m[0], (_, i) => m.index + i); if (spot.some((i) => taken.has(i))) continue;
      spot.forEach((i) => taken.add(i)); if (field === 'disease' && NEGATION.test(lower.slice(0, m.index))) continue;
      found[field] ??= []; if (!found[field].some((h) => h.value === value)) found[field].push({ value, from: text.slice(m.index, m.index + m[0].length) });
    }
    return found;
  }
  function findDate(text) {
    let m; const give = (year, month, day) => { const iso = realDate(year, month, day ?? 1); return iso && { value: day ? iso : iso.slice(0, 7), from: m[0] }; };
    if (/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/.test(text)) return null;                 // 5/6/2023 can be read in two ways, so the program asks
    if ((m = /\b((?:19|20)\d\d)-(\d\d)-(\d\d)\b/.exec(text))) return give(m[1], m[2], m[3]);
    if ((m = /\b(\d{1,2})\.(\d{1,2})\.((?:19|20)\d\d)\b/.exec(text))) return give(m[3], m[2], m[1]);
    if ((m = whole(`(${Object.keys(words.months).join('|')}) ((?:19|20)\\d\\d)`, 'iu').exec(text))) return give(m[2], words.months[m[1].toLowerCase()]);
    if ((m = /\b((?:19|20)\d\d)-(\d\d)\b/.exec(text))) return give(m[1], m[2]);
    if ((m = /\b(\d{1,2})[./]((?:19|20)\d\d)\b/.exec(text))) return give(m[2], m[1]);
    return (m = /\b((?:19|20)\d\d)\b/.exec(text)) ? { value: m[1], from: m[0] } : null;
  }
  function parse(text) {
    const found = {}, unclear = {};
    for (const [field, hits] of Object.entries(findWords(text))) if (hits.length === 1) found[field] = hits[0]; else unclear[field] = hits.map((h) => h.value);
    if (found.organism) found.taxon_id = { value: words.organism[found.organism.value].taxon, from: found.organism.value };
    const day = findDate(text); if (day) found.collection_date = day;
    const age = whole('(\\d{1,3})[- ]?(?:years?|jahre|jährige[rn]?)', 'iu').exec(text); if (age) found.age = { value: age[1], from: age[0] };
    for (const [sex, list] of [['female', 'female|woman|weiblich|weibliche|frau|patientin|spenderin'], ['male', 'male|man|männlich|männliche|mann']]) {
      const m = whole(list, 'iu').exec(text); if (!m) continue;
      if (found.sex) { unclear.sex = ['female', 'male']; delete found.sex; } else found.sex = { value: sex, from: m[0] };
    }
    return { found, unclear };
  }
  /** Returns null if the value is fine, otherwise a short code for the problem. */
  function check(field, raw) {
    const value = String(raw).trim(); if (MISSING_VALUES.includes(value)) return null;
    if (field === 'collection_date') { if (!/^\d{4}(-\d\d(-\d\d)?)?$/.test(value)) return 'format'; const [y, m, d] = `${value}-01-01`.slice(0, 10).split('-'); if (!realDate(y, m, d)) return 'no_such_date'; if (value > new Date().toISOString().slice(0, 10)) return 'future'; }
    if (field === 'age' && !(/^\d+$/.test(value) && Number(value) <= 120)) return 'age';
    if (field === 'sex' && !['female', 'male'].includes(value)) return 'sex';
    if (field === 'organism' && !(value in words.organism)) return 'organism';
    return value ? null : 'empty';
  }
  /** One step of the conversation: sentence plus answers so far in, questions or the finished record out. */
  function describe(sentence, answers = {}, checklist = 'basic') {
    const { found, unclear } = parse(sentence), details = { ...found }, rules = checklists[checklist], questions = [];
    for (const [field, answer] of Object.entries(answers)) { const read = parse(String(answer)).found[field]; details[field] = { value: read ? read.value : String(answer).trim(), from: 'answer' }; }
    const organism = details.organism?.value; if (organism in words.organism) details.taxon_id = { value: words.organism[organism].taxon, from: organism };
    for (const field of FIELDS) {
      if (details[field]) { const problem = check(field, details[field].value); if (problem) questions.push({ field, reason: 'wrong', problem }); }
      else if (unclear[field]) questions.push({ field, reason: 'unclear', choice: unclear[field] });
      else if (rules.required.includes(field)) questions.push({ field, reason: 'missing' });
    }
    return { status: questions.length ? 'question' : 'ready', details, questions, record: questions.length ? null : build(details) };
  }
  return { parse, describe };
}

/** The record in the format of the archive. It is never sent from here. */
function build(details) {
  const value = Object.fromEntries(Object.entries(details).map(([field, d]) => [field, String(d.value)])), characteristics = {};
  for (const [field, name] of Object.entries(ARCHIVE_NAMES)) if (field in value) characteristics[name] = [{ text: value[field] }];
  if (value.taxon_id) characteristics.organism[0].ontologyTerms = [`http://purl.obolibrary.org/obo/NCBITaxon_${value.taxon_id}`];
  return { name: `${value.organism}, ${value.material}, ${value.collection_date}`, characteristics };
}
