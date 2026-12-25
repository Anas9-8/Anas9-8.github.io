// Reads a laboratory protocol written as normal text and turns it into steps the 3D laboratory can show.
// Fixed word patterns, no AI model: the same text always gives the same steps. What is not understood is reported, never invented.

const num = (s) => Number(s.replace(',', '.'));
const has = (text, words) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})(?![\\p{L}\\p{N}])`, 'iu').test(text);
const say = (de, en) => ({ de, en });

const WORDS = {
  not: 'nicht|kein|keine|niemals|vermeiden|do not|don\'t|never|avoid',
  spin: '(?:ab)?zentrifugier(?:en|t|e)|abzentrifugieren|centrifug(?:e|ed|ing|ation)|spin(?: down)?|pelletieren|pelleted',
  discard: 'verwerfen|verwirf|weggießen|wegschütten|abgießen|discard|decant|pour off',
  supernatant: 'überstand|überstands|überstandes|supernatant|lysat|lysate',
  flow: 'durchfluss|flow-through|flowthrough|flow through',
  column: 'säule|spin-säule|spinsäule|säulchen|column|spin column',
  fresh: 'neues|neue|neuen|sauberes|sauberen|frisches|frischen|new|clean|fresh',
  vessel: 'röhrchen|tube|reaktionsgefäß|gefäß|eppi|microcentrifuge tube',
  invert: 'invertier(?:en|t|e)|umdrehen|über kopf|invert(?:ing|ed)?',
  vortex: 'vortex(?:en|t|ing|ed)?|kräftig mischen',
  resuspend: 'resuspendier(?:en|t|e)|resuspend(?:ed|ing)?|auf- und abpipettieren|pipette up and down|pipetting up and down',
  wait: 'inkubier(?:en|t|e)|stehen lassen|warten|ruhen lassen|erhitzen|erwärmen|abkühlen|auftauen|hitzeschock|incubat(?:e|ed|ion)|let stand|stand|wait|heat|heat shock|thaw|chill|cool|place on ice|rest',
  ice: 'auf eis|eis|on ice|ice',
  room: 'raumtemperatur|rt|room temperature',
  add: 'zugeben|dazugeben|hinzugeben|hinzufügen|geben|gib|pipettieren|zufügen|vorlegen|add|adding|pipette|apply|load|transfer|übertragen|überführen|auftragen',
};

/** One text line can hold several sentences. "13.000" and "8.5" are numbers, not sentence ends. */
export function sentences(text) {
  return text.split(/\r?\n/).flatMap((line) => line.replace(/^\s*(?:(?:schritt|step)\s*)?(?:\d{1,2}[.):]|[-*•])\s+/i, '')
    .replace(/\b(min|sek|sec|ca|max|z\. ?b|e\. ?g|approx|temp)\./gi, '$1').split(/(?<=[^\d\s])[.;](?:\s+|$)|(?<=\d)\.(?:\s+(?=\p{Lu})|$)|(?:,\s*|\s+)(?:dann|then|und dann|and then)\s+/u))
    .map((s) => s.trim().replace(/[.;]$/, '')).filter((s) => /\p{L}/u.test(s));
}

function amount(text) {
  const m = /(\d+(?:[.,]\d+)?)\s*(µl|μl|ul|microliters?|mikroliter|ml|milliliters?|milliliter)(?![\p{L}])/iu.exec(text); if (!m) return null;
  return { volume: Math.round(num(m[1]) * (/^m(?:l|illi)/i.test(m[2]) ? 1000 : 1) * 10) / 10, at: m.index, end: m.index + m[0].length };
}
function minutes(text) {
  let sum = 0, found = false;
  for (const m of text.matchAll(/(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|bis|to)\s*(\d+(?:[.,]\d+)?))?\s*(stunden?|std|hours?|hrs?|h|minuten?|minutes?|mins?|sekunden?|seconds?|secs?|sek|s)(?![\p{L}])/giu)) { found = true; sum += num(m[2] ?? m[1]) * (/^(?:st|h)/i.test(m[3]) ? 60 : /^s/i.test(m[3]) ? 1 / 60 : 1); }
  return found ? sum : null;
}
const celsius = (text) => { const m = /(-?\d+(?:[.,]\d+)?)\s*(?:°\s*c|grad|degrees)/iu.exec(text); return m ? num(m[1]) : has(text, WORDS.ice) ? 0 : has(text, WORDS.room) ? 22 : null; };
function speed(text) {
  const m = /(\d{1,3}(?:[., ]\d{3})+|\d+)\s*(?:x|×)\s*g(?![\p{L}])/iu.exec(text) ?? /(\d{1,3}(?:[., ]\d{3})+|\d+)\s*(rpm|u\/min|upm)/iu.exec(text);
  return m ? { value: Number(m[1].replace(/[., ]/g, '')), unit: m[2] ? 'rpm' : '× g' } : null;
}
/** The words between the amount and the next small word: "250 µl Buffer P1 to the tube" gives "Buffer P1". */
function liquid(text, a) {
  const rest = text.slice(a.end).replace(/^\s*(?:of|von|the|des|der|eiskaltes?|ice-cold)\s+/i, '').trim();
  const name = rest.split(/\s+(?:in|into|to|zu|zum|zur|auf|onto|on|ins|the|and|und|dazu|zugeben|dazugeben|hinzugeben|hinzufügen|zufügen|geben|pipettieren|vorlegen|add|per|pro|from|aus|übertragen|überführen|auftragen)(?![\p{L}])|[,(:]/iu)[0].trim();
  return name && name.length < 40 ? name : null;
}

function readOne(full) {
  // "until no clumps are left" and "without vortexing" describe the step, they are not steps themselves
  const text = full.replace(/[\s,]*(?<![\p{L}])(?:bis(?! zu | \d)|until|so that|sodass|damit|ohne|without)(?![\p{L}]).*$/iu, '');
  if (!text || has(text, WORDS.not)) return { action: 'note', text: full };
  const column = has(text, WORDS.column), a = amount(text), min = minutes(full), t = celsius(full), times = /(\d+)(?:\s*(?:-|–|bis|to)\s*(\d+))?\s*(?:x|×|mal|times)(?![\p{L}])(?!\s*g)/iu.exec(text);
  if (has(text, WORDS.discard)) return { action: 'discard', what: has(text, WORDS.flow) || column ? 'flow' : 'supernatant', text: full };
  if (column && !a && has(text, WORDS.fresh) && has(text, WORDS.vessel)) return { action: 'newtube', text: full };
  if (has(text, WORDS.supernatant) && (column || has(text, WORDS.vessel)) && !has(text, WORDS.spin)) return { action: 'transfer', to: column ? 'column' : 'tube', volume: a?.volume ?? null, text: full };
  if (a && has(text, WORDS.add)) return { action: 'add', volume: a.volume, liquid: liquid(text, a), to: column ? 'column' : 'tube', text: full };
  if (has(text, WORDS.resuspend)) return { action: 'resuspend', text: full };
  if (has(text, WORDS.spin)) return { action: 'spin', minutes: min, speed: speed(text), text: full };
  if (has(text, WORDS.vortex)) return { action: 'vortex', minutes: min, text: full };
  if (has(text, WORDS.invert)) return { action: 'invert', times: times ? Number(times[2] ?? times[1]) : null, text: full };
  if (has(text, WORDS.wait) || (has(text, WORDS.ice) && min)) return { action: 'wait', minutes: min, celsius: t, where: t === null ? 'bench' : t <= 8 ? 'ice' : t >= 28 ? 'block' : 'bench', text: full };
  return { action: 'unknown', text: full };
}
/** "Add 250 µl P1 and vortex": split at "and" only when both halves are steps on their own. */
function read(text) {
  for (const m of text.matchAll(/\s*,?\s+(?:und|and)\s+/gi)) {
    const left = readOne(text.slice(0, m.index)), right = readOne(text.slice(m.index + m[0].length));
    if (![left, right].some((s) => s.action === 'unknown' || s.action === 'note') && left.action !== right.action) return [left, ...read(text.slice(m.index + m[0].length))];
  }
  return [readOne(text)];
}

export const LIMITS = { tube: 1500, column: 800 };

/** Text in, steps out. Every step knows what is in the tube afterwards, and carries its warnings. */
export function parseProtocol(text) {
  const steps = sentences(text).flatMap(read), state = { tube: 0, pellet: false, column: null, flow: 0, liquids: [] };
  let clock = 0;
  for (const s of steps) {
    s.warnings = []; const warn = (de, en) => s.warnings.push(say(de, en));
    if (s.action === 'add') {
      if (!s.liquid) warn('Der Name der Flüssigkeit fehlt.', 'The name of the liquid is missing.');
      s.pipette = s.volume > 200 ? 'p1000' : 'p200'; s.strokes = Math.ceil(s.volume / 1000);
      if (s.volume < 20) warn('Unter 20 µl nimmt man eine kleinere Pipette (P20). Hier sehen Sie die P200.', 'Below 20 µl a smaller pipette (P20) is used. You see the P200 here.');
      if (s.to === 'column') { if (state.column === null) state.column = 0; if (s.volume > LIMITS.column) warn(`Mehr als ${LIMITS.column} µl passen nicht auf diese Säule.`, `More than ${LIMITS.column} µl do not fit on this column.`); state.column += s.volume; }
      else { state.tube += s.volume; if (state.tube > LIMITS.tube) warn(`Jetzt wären ${state.tube} µl im 1,5-ml-Röhrchen. Das läuft über.`, `The 1.5 ml tube would now hold ${state.tube} µl. It overflows.`); }
    }
    if (s.action === 'transfer') {
      if (s.volume === null) { s.volume = Math.min(state.tube, LIMITS.column); if (state.tube) warn(`Keine Menge angegeben. Gezeigt werden ${s.volume} µl.`, `No amount given. ${s.volume} µl are shown.`); }
      if (!state.tube) warn('Im Röhrchen ist noch nichts, was man übertragen könnte.', 'There is nothing in the tube yet to transfer.');
      else if (s.volume > state.tube) warn(`Im Röhrchen sind nur ${state.tube} µl.`, `The tube holds only ${state.tube} µl.`);
      if (!state.pellet) warn('Vorher wurde nicht zentrifugiert. Ohne das gibt es keinen klaren Überstand.', 'It was not centrifuged before. Without that there is no clear supernatant.');
      s.strokes = Math.max(1, Math.ceil(s.volume / 1000)); s.pipette = s.volume > 200 ? 'p1000' : 'p200'; state.tube = Math.max(0, state.tube - s.volume); if (s.to === 'column') state.column = (state.column ?? 0) + s.volume; else { state.tube = s.volume; state.pellet = false; }
    }
    if (s.action === 'spin') {
      if (s.minutes === null) warn('Die Zeit fehlt. Bitte im Protokoll nachsehen.', 'The time is missing. Please check the protocol.');
      if (!s.speed) warn('Die Drehzahl fehlt.', 'The speed is missing.');
      s.with = state.column === null ? 'tube' : 'column';
      if (s.with === 'column') { state.flow += state.column; state.column = 0; } else state.pellet = true;
    }
    if (s.action === 'discard') { if (s.what === 'flow') state.flow = 0; else { if (!state.pellet) warn('Vorher wurde nicht zentrifugiert. Der ganze Inhalt würde verloren gehen.', 'It was not centrifuged before. Everything would be lost.'); state.tube = 0; } }
    if (s.action === 'newtube') { if (state.column === null) state.column = 0; state.flow = 0; }
    if (s.action === 'wait' && s.minutes === null) warn('Die Zeit fehlt.', 'The time is missing.');
    if (s.action === 'wait' && s.celsius > 100) warn('Über 100 °C geht in diesem Röhrchen nicht.', 'More than 100 °C does not work in this tube.');
    if (['vortex', 'invert', 'resuspend'].includes(s.action)) { if (!state.tube) warn('Das Röhrchen ist leer.', 'The tube is empty.'); if (s.action !== 'resuspend' || state.tube) state.pellet = false; }
    s.start = clock; s.hands = { add: 0.5, transfer: 0.7, discard: 0.3, newtube: 0.3, invert: 0.2, vortex: 0.2, resuspend: 0.7 }[s.action] ?? 0; clock += (s.minutes ?? 0) + s.hands; s.after = { ...state };
  }
  const liquids = new Map(); for (const s of steps) if (s.action === 'add' && s.liquid) liquids.set(s.liquid, (liquids.get(s.liquid) ?? 0) + s.volume);
  return { steps, liquids: [...liquids].map(([name, volume]) => ({ name, volume })), minutes: Math.round(clock), devices: devices(steps), unknown: steps.filter((s) => s.action === 'unknown').length, warnings: steps.reduce((n, s) => n + s.warnings.length, 0) };
}
function devices(steps) {
  const d = new Set(); for (const s of steps) { if (s.pipette) { d.add(s.pipette); d.add(s.pipette === 'p1000' ? 'tips1000' : 'tips200'); } if (s.action === 'spin') d.add('centrifuge'); if (s.action === 'vortex') d.add('vortex'); if (s.action === 'wait' && s.where === 'ice') d.add('ice'); if (s.action === 'wait' && s.where === 'block') d.add('heatblock'); if (s.action === 'discard') d.add('waste'); if (s.to === 'column' || s.action === 'newtube') d.add('column'); }
  return [...d];
}
