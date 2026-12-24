// Finds sample details in a sentence. Translated from biosamples-mcp's src/nlp_parser.py: word lists, no AI model.
const hasWord = (word, text) => new RegExp(`(?<![\\p{L}\\p{N}_])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}_])`, 'u').test(text);
export const REQUIRED = ['organism', 'taxon_id', 'tissue', 'collection_date'];

export function parse(text, words) {
  const lower = text.toLowerCase();
  const found = {};
  const organism = Object.keys(words.organisms).find((w) => hasWord(w, lower));
  if (organism) [found.organism, found.taxon_id] = words.organisms[organism];
  const tissue = words.tissues.find((w) => hasWord(w, lower));
  if (tissue) found.tissue = tissue;
  const disease = words.diseases.find((w) => hasWord(w.toLowerCase(), lower));
  if (disease) found.disease = disease;
  const year = /\b((?:19|20)\d{2})\b/.exec(text);
  if (year) found.collection_date = year[1];
  const place = Object.keys(words.countries).find((w) => (w === 'us' ? hasWord('US', text) : hasWord(w, lower)));
  if (place) found.geographic_location = words.countries[place];
  const age = /\b(\d+)[- ]year/.exec(lower);
  if (age) found.age = age[1];
  if (/\bfemale\b/.test(lower)) found.sex = 'female';
  else if (/\bmale\b/.test(lower)) found.sex = 'male';
  return { found, missing: REQUIRED.filter((f) => !found[f]) };
}
