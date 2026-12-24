// Browser checks: node tests/browser.mjs [base address]. Needs Playwright.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(process.env.PW_DIR ? `${process.env.PW_DIR}/` : import.meta.url)('playwright');
const base = process.argv[2] ?? 'http://localhost:4173';
const only = process.argv[3] ?? '';      // run only checks whose name contains this text
const shots = process.env.SHOTS; if (shots) mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...(process.env.CHROMIUM_ARGS?.split('|') ?? [])] });
let failed = 0;

async function check(name, path, fn, options = {}) {
  const context = await browser.newContext({ viewport: options.viewport ?? { width: 1280, height: 900 }, locale: 'de-DE', reducedMotion: options.motion ? 'no-preference' : 'reduce' });
  // Test of devices without 3D: the drawing surface simply is not available
  if (options.no3d) await context.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...a) { return kind.startsWith('webgl') ? null : get.call(this, kind, ...a); }; });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !options.block && !options.no3d && problems.push(m.text()));
  page.setDefaultTimeout(15000);
  try {
    if (options.block) await page.route(options.block, (r) => r.abort());
    await page.goto(base + path, { waitUntil: 'networkidle' });
    await fn(page);
    if (problems.length) throw new Error(`console: ${problems.join('; ')}`);
    console.log(`ok    ${name}`);
  } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message.split('\n').slice(0, 4).join('\n      ')}`); }
  await context.close();
}
const equal = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: got ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); };
const has = async (page, sel, text) => { let got = ''; for (let i = 0; i < 60; i++) { got = await page.locator(sel).innerText(); if (got.includes(text)) return; await page.waitForTimeout(100); } throw new Error(`${sel} should contain "${text}", got "${got.slice(0, 200)}"`); };
const shows = async (page, key, value) => { let got; for (let i = 0; i < 60; i++) { got = await page.evaluate((k) => document.querySelector('#stage').dataset[k], key); if (got === String(value)) return; await page.waitForTimeout(100); } throw new Error(`3D scene: ${key} is ${got}, expected ${value}`); };
const noOverflow = async (page) => equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, 'page wider than screen');
const F = '/formular/', A = '/aria/';
const field = (name) => `[id="f-${name}"]`;
const jobs = [];
const add = (...args) => args[0].includes(only) && jobs.push(args);

add('form: normal path, ten forms give 3 and 7', F, async (p) => {
  await p.click('#alle'); await has(p, '#summe', '3 in der Ergebnisliste, 7 warten');
  equal(await p.locator('#ergebnis tbody tr').count(), 3, 'results'); equal(await p.locator('.case').count(), 7, 'cases');
});
add('form: approve, send back, download, reset', F, async (p) => {
  await p.click('#alle'); await has(p, '#summe', '7 warten');
  await p.click('[aria-label="Freigeben 05_ueber_1000_euro.xlsx"]'); await has(p, '#summe', '4 in der Ergebnisliste, 6 warten'); await has(p, '#log', 'Freigegeben');
  await p.click('[aria-label="Zurückweisen 03_fehlende_email.xlsx"]'); await has(p, '#summe', '4 in der Ergebnisliste, 5 warten');
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('#csv')]); equal(file.suggestedFilename(), 'Ergebnis.csv', 'file name');
  while (await p.locator('[aria-label^="Zurückweisen"]').count()) await p.locator('[aria-label^="Zurückweisen"]').first().click();
  await has(p, '#summe', 'alles entschieden'); await p.click('#reset'); await has(p, '#ergebnis', 'Noch leer');
});
add('form: double click does not duplicate anything', F, async (p) => {
  await p.dblclick('#alle'); await has(p, '#summe', '3 in der Ergebnisliste, 7 warten'); equal(await p.locator('#ergebnis tbody tr').count(), 3, 'results'); equal(await p.locator('#log tbody tr').count(), 10, 'log');
  await p.dblclick('[aria-label="Freigeben 05_ueber_1000_euro.xlsx"]'); await has(p, '#log', 'Freigegeben'); equal(await p.locator('#log tbody tr').count(), 11, 'log after decision');
});
add('form: empty form', F, async (p) => { await p.selectOption('#tray', '-1'); await has(p, '#urteil', 'Pflichtfeld fehlt: Formular-Nr, Datum'); equal(await p.locator('[aria-invalid=true]').count(), 8, 'marked fields'); });
add('form: wrong format and code as input stay harmless', F, async (p) => {
  await p.fill(field('Menge'), 'viele'); await has(p, '#urteil', 'Menge ist keine ganze Zahl');
  await p.fill(field('Artikel'), '<img src=x onerror=alert(1)>'); await has(p, '#urteil', 'Kategorie ist unklar');
});
add('form: very long input is cut at 200 characters', F, async (p) => { await p.fill(field('Name'), ''); await p.locator(field('Name')).pressSequentially('x'.repeat(230)); equal((await p.inputValue(field('Name'))).length, 200, 'length'); });
add('form: damaged file is explained', F, async (p) => { await p.selectOption('#tray', '9'); await has(p, '#felder', 'beschädigt'); await has(p, '#urteil', 'nicht lesbar'); });
add('form: reload starts clean, language stays', F, async (p) => {
  await p.click('#alle'); await p.click('#lang'); await has(p, '#summe', '3 in the result list'); await p.reload(); await has(p, 'h1', 'Check order forms'); await has(p, '#ergebnis', 'Still empty');
});
add('form: keyboard only', F, async (p) => { await p.focus('#alle'); await p.keyboard.press('Enter'); await has(p, '#summe', '3 in'); await p.focus('[aria-label="Freigeben 05_ueber_1000_euro.xlsx"]'); await p.keyboard.press('Space'); await has(p, '#summe', '4 in'); });
add('aria: starts with a stopped series and steps through all 19', A, async (p) => {
  const seen = new Set();
  for (let i = 0; i < 19; i++) { await has(p, '#verdict', 'Stoppen'); seen.add(await p.innerText('#ctitle')); await p.click('#next'); }
  equal(seen.size, 19, 'different series');
});
add('aria: filters change the chart', A, async (p) => {
  await p.selectOption('#t', 'Glucose'); await p.selectOption('#i', 'COBAS-C501-03'); await p.selectOption('#l', 'L3'); await has(p, '#ctitle', 'Glucose L3, COBAS-C501-03'); equal(await p.locator('#chart circle').count(), 30, 'points');
});
add('aria: a broken rule highlights its points', A, async (p) => { const b = p.locator('#rules button:enabled').last(); await b.click(); equal(await p.locator('#rules [aria-pressed=true]').count(), 1, 'pressed'); });
add('aria: tooltip', A, async (p) => { await p.hover('#chart svg'); await has(p, '.tip', 'SD'); await has(p, '.tip', '°C'); });
add('aria: own values, all three verdicts', A, async (p) => {
  for (const [text, verdict] of [['0,4 -0,2 0,9', 'Freigeben'], ['0 0 2,5', 'Beobachten'], ['1,1 1,2 1,3 1,4', 'Stoppen']]) { await p.fill('#vals', text); await p.click('#ownform button'); await has(p, '#verdict', verdict); }
  equal(await p.isVisible('#condcard'), false, 'conditions hidden for own values');
});
add('aria: empty, wrong, too many and extreme values', A, async (p) => {
  for (const [text, msg] of [['', 'mindestens eine Zahl'], ['1 zwei 3', '„zwei“ ist keine Zahl'], ['1 '.repeat(5000), 'höchstens 200']]) { await p.fill('#vals', text); await p.click('#ownform button'); await has(p, '#valerr', msg); }
  await p.fill('#vals', '999999 -999999'); await p.click('#ownform button'); await has(p, '#verdict', 'Stoppen'); equal(await p.locator('#chart circle').count(), 2, 'points');
  await p.fill('#vals', '1'); await p.click('#ownform button'); await has(p, '#verdict', 'Freigeben');
});
add('aria: data file missing', A, async (p) => { await has(p, '#fehler', 'konnten nicht geladen'); await p.click('#ownform button'); await has(p, '#ctitle', 'eigenen Werte'); }, { block: '**/data.json' });
add('back button returns from ARIA to the forms', F, async (p) => { await p.goto(base + A); await p.goBack(); await has(p, 'h1', 'Bestellformulare'); });
const H = '/healthalliance/', B = '/biosamples/', D = '/dokumente/';
add('health: examples move the score, all bands stay plausible', H, async (p) => {
  await p.click('#low'); const low = parseFloat((await p.innerText('.score')).replace(',', '.')); await p.click('#high'); const high = parseFloat((await p.innerText('.score')).replace(',', '.'));
  if (!(low < 0.6 && high > low + 0.1)) throw new Error(`low ${low}, high ${high}`); equal(await p.locator('#whatif .now').count(), 1, 'marked bar');
});
add('health: keyboard moves a slider', H, async (p) => { await p.focus('#age'); await p.keyboard.press('ArrowRight'); equal(await p.innerText('output[for=age]'), '66', 'age'); });
add('health: stated quality matches the recorded test', H, async (p) => { await has(p, '#t1', '17 richtig, 83 falscher Alarm'); await has(p, '#t2', '47 erkannt, 53 übersehen'); equal(await p.locator('#d1 .on').count(), 17, 'dots'); });
add('health: model file missing', H, async (p) => { await has(p, '#fehler', 'konnte nicht geladen'); }, { block: '**/forest.bin' });
add('health: reload keeps working', H, async (p) => { await p.click('#high'); await p.reload(); await p.waitForSelector('.score'); });
add('bio: asks for the missing year and completes the record', B, async (p) => {
  await has(p, '#status', 'fehlt 1 Pflichtangabe'); await p.fill('#ask-collection_date', '20'); await has(p, '#status', 'fehlt 1'); await p.fill('#ask-collection_date', '2024'); await has(p, '#status', 'Bereit'); await has(p, '#record', 'cirrhosis');
});
add('bio: nothing recognised, answers by choice', B, async (p) => {
  await p.click('text=sample delivered yesterday'); await has(p, '#status', '3 Pflichtangaben'); await p.selectOption('#ask-organism', 'Mus musculus'); await has(p, '#record', '10090'); await p.selectOption('#ask-tissue', 'liver'); await has(p, '#status', 'fehlt 1');
});
add('bio: empty, code and very long text', B, async (p) => {
  await p.fill('#text', ''); await has(p, '#status', '3 Pflichtangaben'); await p.fill('#text', '<script>alert(1)</script> human'); await has(p, '#record', 'Homo sapiens');
  await p.fill('#text', ''); await p.locator('#text').evaluate((n) => { n.value = 'human '.repeat(20000); n.dispatchEvent(new Event('input')); }); await has(p, '#record', 'Homo sapiens');
});
add('bio: recorded searches are labelled and switch', B, async (p) => { await has(p, 'body', 'Aufgezeichnete Demo'); await p.click('#searches >> text=rat brain'); await has(p, '#results', 'Rattus norvegicus'); equal(await p.locator('#results tbody tr').count(), 6, 'rows'); });
add('bio: word lists missing', B, async (p) => { await has(p, '#fehler', 'nicht geladen'); }, { block: '**/data.json' });
add('docs: every recorded question shows an answer', D, async (p) => {
  const n = await p.locator('#questions button').count(); equal(n, 14, 'questions'); await has(p, 'body', 'Aufgezeichnete Demo');
  for (let i = 0; i < n; i++) { await p.locator('#questions button').nth(i).click(); if ((await p.innerText('#answer .say')).length < 2) throw new Error(`question ${i} has no answer`); }
});
add('docs: recording missing', D, async (p) => { await has(p, '#fehler', 'nicht geladen'); }, { block: '**/data.json' });
// ---- The 3D scenes must show the same result as the rules ----
add('form 3D: all ten sheets lie in the right tray', F, async (p) => { await p.click('#alle'); await has(p, '#summe', '7 warten'); await shows(p, 'green', 3); await shows(p, 'amber', 7);
  await p.click('[aria-label="Freigeben 05_ueber_1000_euro.xlsx"]'); await shows(p, 'green', 4); await shows(p, 'amber', 6); await p.click('#reset'); await shows(p, 'green', 0); });
add('form 3D: every single form reaches the tray of its decision', F, async (p) => {
  let green = 0, amber = 0;
  for (let i = 0; i < 10; i++) { await p.selectOption('#tray', String(i)); const ok = (await p.innerText('#urteil')).includes('Ergebnisliste'); ok ? green++ : amber++; await p.click('#los'); await shows(p, ok ? 'green' : 'amber', ok ? green : amber); await p.waitForSelector('#los:enabled'); }
  equal([green, amber], [3, 7], 'green and amber');
});
add('form 3D: moving picture, reset in the middle', F, async (p) => { await p.click('#alle'); await p.waitForTimeout(2500); await p.click('#reset'); await has(p, '#ergebnis', 'Noch leer'); await p.waitForTimeout(1500); await shows(p, 'green', 0); await has(p, '#ergebnis', 'Noch leer'); }, { motion: true });
add('aria 3D: signal light and balls match the verdict', A, async (p) => {
  for (const [text, light, balls] of [['0,4 -0,2 0,9', 'PASS', 3], ['0 0 2,5', 'WARNING', 3], ['1,1 1,2 1,3 1,4', 'FAIL', 4], ['999999 -999999', 'FAIL', 2]]) { await p.fill('#vals', text); await p.click('#ownform button'); await shows(p, 'light', light); await shows(p, 'balls', balls); }
  await p.click('#measure'); await shows(p, 'light', 'FAIL');
});
add('health 3D: needle shows the score, 100 trees vote', H, async (p) => { for (const id of ['#low', '#high']) { await p.click(id); await shows(p, 'needle', await p.innerText('.score')); } await shows(p, 'trees', 100); });
add('bio 3D: only a complete tube goes into the box', B, async (p) => { await p.click('#los'); await shows(p, 'tube', 'waiting'); await p.fill('#ask-collection_date', '2024'); await p.click('#los'); await shows(p, 'tube', 'box'); await p.click('#searches >> text=rat brain'); await shows(p, 'lifted', 6); });
add('docs 3D: the screen shows the recorded answer', D, async (p) => { for (const i of [0, 7, 13]) { await p.locator('#questions button').nth(i).click(); await shows(p, 'answer', await p.innerText('#answer .say')); } });
const N = '/';
add('home: all five projects by button, keyboard and round the table', N, async (p) => {
  const seen = new Set(); for (let i = 0; i < 5; i++) { seen.add(await p.locator('.pick:not([hidden]) a').getAttribute('href')); await p.click('#more'); } equal(seen.size, 5, 'projects');
  await p.click('#prev'); await has(p, '.pick:not([hidden])', 'Bestellformulare'); await p.focus('#tabs button'); await p.keyboard.press('Enter'); await has(p, '.pick:not([hidden])', 'Laborgerät');
});
add('home: every inner link opens, every picture loads', N, async (p) => {
  const links = await p.locator('a[href^="./"]').evaluateAll((a) => [...new Set(a.map((x) => x.href))]); for (const l of links) equal((await p.request.get(l)).status(), 200, l);
  equal(await p.locator('.list img').evaluateAll(async (list) => { for (const i of list) { i.loading = 'eager'; await i.decode(); } return list.length; }), 5, 'pictures');
});
add('home: English everywhere', N, async (p) => { await p.click('#lang'); await has(p, 'h1', 'I know how lab data'); await p.click('.pick:not([hidden]) a'); await has(p, 'h1', 'Can the lab analyser'); });
for (const [name, path, act] of [['form', F, async (p) => { await p.click('#los'); await p.click('#alle'); await has(p, '#summe', '7 warten'); }], ['aria', A, async (p) => { await p.click('#next'); await has(p, '#verdict', 'Stoppen'); }], ['health', H, async (p) => { await p.click('#high'); await has(p, '#answer', 'Hoch'); }], ['bio', B, async (p) => { await p.click('#los'); await has(p, '#record', 'Homo sapiens'); }], ['docs', D, async (p) => { await p.locator('#questions button').nth(1).click(); await has(p, '#answer', '15.03.2024'); }], ['home', N, async (p) => { await p.click('#more'); await has(p, '.pick:not([hidden])', 'Probendaten'); }]]) add(`${name}: works without 3D`, path, act, { no3d: true });
for (const [name, path] of [['form', F], ['aria', A], ['health', H], ['bio', B], ['docs', D], ['home', N]]) {
  for (const width of [320, 390, 768, 1280]) add(`${name}: fits ${width} px`, path, async (p) => {
    if (path === F) await p.click('#alle'); await noOverflow(p); if (shots) await p.screenshot({ path: `${shots}/${name}-${width}.png`, fullPage: true });
    await p.click('#lang'); await noOverflow(p);
  }, { viewport: { width, height: 850 } });
}
// Two pages at a time keeps the run short without overloading a small laptop.
await Promise.all([0, 1].map(async () => { while (jobs.length) await check(...jobs.shift()); }));
await browser.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
