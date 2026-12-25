// The same rules as src/checker.py and src/registry.py in sovereign-document-agent. No AI. tests/dokumente.test.mjs compares both.
const NUMBER_WORDS = { zwei: '2', drei: '3', vier: '4', fünf: '5', zehn: '10', zwölf: '12', zwanzig: '20', dreißig: '30' };
const words = (text) => new Set(text.toLowerCase().match(/[\p{L}\p{N}_]{4,}/gu) ?? []);
function numbers(text) {
  const low = text.toLowerCase(), found = new Set((low.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replaceAll(',', '.')));
  for (const w of low.match(/[\p{L}\p{N}_]+/gu) ?? []) if (NUMBER_WORDS[w]) found.add(NUMBER_WORDS[w]);
  return found;
}
/** Numbers in the answer that are in none of the passages. */
export function unsupportedNumbers(answer, passages) { const known = new Set(passages.flatMap((p) => [...numbers(p.text)])); return [...numbers(answer)].filter((n) => !known.has(n)).sort(); }

/** Position of the passage that shares most numbers and words with the answer, or null. */
export function bestPassage(answer, passages) {
  const w = words(answer), n = numbers(answer), both = (a, b) => [...a].filter((x) => b.has(x)).length, points = passages.map((p) => 3 * both(n, numbers(p.text)) + both(w, words(p.text))), top = Math.max(0, ...points);
  return top > 0 ? points.indexOf(top) : null;
}
/** Which version of each document counts on this day (ISO date). A version that starts later does not count yet. */
export function validVersions(documents, day) { const valid = {}; for (const d of documents) if (d.valid_from <= day) valid[d.doc_id] = Math.max(d.version, valid[d.doc_id] ?? 0); return valid; }

const SMALL = new Set('eine einen einem einer eines der die das den dem des und oder ich mich mein meine wie was wann wer wem wo welche welcher welches muss müssen darf soll sollte kann ist sind war wird werden wurde hat haben im in am an auf aus bei mit nach von vor zu zum zur für nicht noch es man mache machen lange oft viel viele groß'.split(' '));
/** Plain keyword search without AI: shares of words, counted by their beginning ("Röhrchens" finds "Röhrchen"). */
export function keywordSearch(question, documents, day) {
  const asked = [...new Set(question.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [])].filter((w) => !SMALL.has(w)).map((w) => w.slice(0, Math.max(4, w.length - 2))), valid = validVersions(documents, day);
  const hits = documents.filter((d) => valid[d.doc_id] === d.version).flatMap((d) => d.passages.map((p) => { const body = `${p.section} ${p.text}`.toLowerCase(), title = d.title.toLowerCase(); return { ...p, doc: d, score: asked.reduce((s, w) => s + (body.includes(w) ? 2 : 0) + (title.includes(w) ? 1 : 0), 0) }; }));
  return hits.filter((h) => h.score >= 2).sort((a, b) => b.score - a.score).slice(0, 2);
}
