// Browser checks with a real browser: node tests/browser.mjs [base address] [only checks whose name contains this].
// Needs Playwright. PW: path of the playwright package. CHANNEL: for example msedge. SHOTS: folder for pictures.
import { mkdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(process.env.PW ? pathToFileURL(`${process.env.PW}/index.mjs`).href : 'playwright');
const base = process.argv[2] ?? 'http://localhost:4173', only = process.argv[3] ?? '', shots = process.env.SHOTS; if (shots) mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHANNEL, args: process.env.CHANNEL ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let failed = 0, passed = 0; const jobs = [];
const visit = (name, path, options, steps) => { if (`${name} ${steps.map((s) => s[0]).join(' ')}`.includes(only)) jobs.push([name, path, options, steps]); };

async function open(name, path, options, steps) {
  const context = await browser.newContext({ viewport: { width: options.width ?? 1366, height: options.height ?? 768 }, locale: 'de-DE', reducedMotion: options.motion ? 'no-preference' : 'reduce', hasTouch: Boolean(options.phone), isMobile: Boolean(options.phone) });
  // Test of devices without 3D: the drawing surface simply is not available
  if (options.no3d) await context.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...a) { return kind.startsWith('webgl') ? null : get.call(this, kind, ...a); }; });
  const page = await context.newPage(), problems = []; page.setDefaultTimeout(20000);
  page.on('pageerror', (e) => problems.push(e.message)); page.on('console', (m) => m.type() === 'error' && !options.block && !options.no3d && problems.push(m.text()));
  const step = async (title, fn) => { if (!`${name}: ${title}`.includes(only) && !name.includes(only)) return; try { await fn(page, context); if (problems.length) throw new Error(`console: ${problems.splice(0).join('; ')}`); passed++; console.log(`ok    ${name}: ${title}`); } catch (e) { failed++; console.log(`FAIL  ${name}: ${title}\n      ${e.message.split('\n').slice(0, 4).join('\n      ')}`); } };
  try { if (options.block) await page.route(options.block, (r) => r.abort()); await page.goto(base + path, { waitUntil: 'commit', timeout: 90000 }); await page.waitForFunction((s) => document.querySelector('.lab')?.dataset.status === s, options.no3d || options.fails ? 'failed' : 'ready', { timeout: 180000 }); }
  catch (e) { failed++; console.log(`FAIL  ${name}: page opens\n      ${e.message.split('\n')[0]} ${problems.join('; ')}`); await context.close(); return; }
  for (const [title, fn] of steps) await step(title, fn);
  await context.close();
}
const equal = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: got ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); };
const wait = async (read, good, what, seconds = 10) => { let got; for (let i = 0; i < seconds * 10; i++) { got = await read(); if (good(got)) return got; await new Promise((ok) => setTimeout(ok, 100)); } throw new Error(`${what}, got ${JSON.stringify(got)?.slice(0, 200)}`); };
const has = (p, sel, text) => wait(() => p.locator(sel).first().innerText(), (s) => s.includes(text), `${sel} should contain "${text}"`);
const station = (p, n, seconds) => wait(() => p.evaluate(() => [document.querySelector('.lab').dataset.station ?? document.querySelector('.lab').dataset.step, document.querySelector('.lab').dataset.moving]), (s) => s[0] === String(n) && s[1] === 'no', `station ${n}`, seconds);
const noOverflow = async (p) => equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, 'page wider than screen');
/** The 3D picture, made small: 32 x 32 points, red, green, blue one after the other. */
const picture = async (p) => { const png = (await p.locator('.view').screenshot()).toString('base64'); return p.evaluate(async (d) => { const i = new Image(); i.src = `data:image/png;base64,${d}`; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 32, 32); return [...g.getImageData(0, 0, 32, 32).data].filter((_, k) => k % 4 < 3); }, png); };
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, change = (a, b) => mean(a.map((x, i) => Math.abs(x - b[i]))), green = (a) => mean(a.filter((_, k) => k % 3 === 1)) / mean(a.filter((_, k) => k % 3 === 0));
const camera = (p) => p.evaluate(() => window.lab.camera.position.toArray().map((v) => Math.round(v * 1000) / 1000));
/** The visitor's own choice is folded up at first. */
const unfold = async (p) => { if (!(await p.evaluate(() => document.querySelector('.side').open))) await p.click('.side summary'); };
const goTo = async (p, i) => { await p.click(`.route [data-i="${i}"]`); await station(p, i); };

// ---- A phone shows the same screen as a computer ----
const phones = (name, path) => { for (const [width, height] of [[390, 844], [390, 664], [360, 640], [844, 390]]) visit(`${name} phone ${width}x${height}`, path, { width, height, phone: true }, [['the whole screen is visible at every stop', async (p) => {
  const stops = await p.locator('.route .stop').count();
  for (let i = 0; i < stops; i++) {
    await p.click(`.route [data-i="${i}"]`); await station(p, i, 60); await p.waitForTimeout(250);
    const wrong = await p.evaluate(() => {
      const box = (s) => { const e = document.querySelector(s); if (!e || !e.offsetWidth) return null; const b = e.getBoundingClientRect(); return { s, l: b.left, r: b.right, t: b.top, b: b.bottom }; }, all = ['header.top', '.desk', '.lens', '.pad', '.side', '.now', '.route'].map(box).filter(Boolean), bad = [];
      for (const e of all) if (e.l < -1 || e.t < -1 || e.r > innerWidth + 1 || e.b > innerHeight + 1) bad.push(`${e.s} outside the screen`);
      all.forEach((x, k) => all.slice(k + 1).forEach((y) => { if (Math.min(x.r, y.r) - Math.max(x.l, y.l) > 2 && Math.min(x.b, y.b) - Math.max(x.t, y.t) > 2) bad.push(`${x.s} covers ${y.s}`); }));
      for (const s of ['#prev', '#play', '#next', '.now h2', ...(document.body.querySelector('.curtain') && document.querySelector('.now .open').offsetWidth ? ['.now .open'] : [])]) { const b = document.querySelector(s).getBoundingClientRect(), n = document.querySelector('.now').getBoundingClientRect(); if (b.top < n.top - 1 || b.bottom > n.bottom + 1) bad.push(`${s} is cut off`); }
      const map = document.querySelector('.route').getBoundingClientRect(), names = [...document.querySelectorAll('.route text')].map((e) => ({ n: e.textContent, b: e.getBoundingClientRect() })); for (const { n, b } of names) if (b.left < map.left - 1 || b.right > map.right + 1) bad.push(`name ${n} is cut off`);
      names.forEach((x, k) => names.slice(k + 1).forEach((y) => { if (Math.min(x.b.right, y.b.right) - Math.max(x.b.left, y.b.left) > 1 && Math.min(x.b.bottom, y.b.bottom) - Math.max(x.b.top, y.b.top) > 3) bad.push(`names ${x.n} and ${y.n} overlap`); }));
      const now = document.querySelector('.now').getBoundingClientRect(), pad = document.querySelector('.pad').getBoundingClientRect(), block = pad.height > pad.width, free = innerWidth < innerHeight ? (block ? now : pad).top - document.querySelector('.desk').getBoundingClientRect().bottom : innerWidth - now.right; if (innerWidth < innerHeight && block && pad.right > innerWidth * 0.3) bad.push('the arrows take too much width'); if (free < innerHeight * 0.13) bad.push(`only ${Math.round(free)} pixels left for the room`);
      return bad; });
    equal(wrong, [], `stop ${i}`);
  }
  await noOverflow(p); await p.click('#lang'); await noOverflow(p);
}]]); };

// ---- What every 3D room has to do ----
const room = (stops, steps = false) => [
  ['starts in the evening, the light changes everything', async (p) => {
    equal(await p.getAttribute('[data-mood=abend]', 'aria-pressed'), 'true', 'evening is chosen'); await p.waitForTimeout(700); const evening = await picture(p), look = (good, what) => wait(async () => { const now = await picture(p); return { good: good(now), brightness: Math.round(mean(now)), change: Math.round(change(now, evening)), evening: Math.round(mean(evening)) }; }, (r) => r.good, what);
    await p.click('[data-mood=tag]'); await look((now) => mean(now) > mean(evening) && change(now, evening) > 10, 'day is brighter');
    await p.click('[data-mood=nacht]'); await look((now) => mean(now) < mean(evening) && change(now, evening) > 5, 'night is darker');
    await p.click('[data-mood=abend]'); await look((now) => change(now, evening) < 1, 'evening again');
    await p.click('.desk .more'); await p.click('[data-colour="#2ee6a6"]'); await look((now) => green(now) > green(evening) * 1.03, 'green light');
    await p.locator('.desk input[name=ceiling]').fill('1.5'); await p.click('.desk .more'); equal(await p.locator('.desk input').count(), 0, 'sliders are folded up again'); await p.click('[data-mood=abend]');
  }],
  ['the view moves by buttons, keys and dragging', async (p) => {
    let old = await camera(p); const moved = async (what) => { await p.waitForTimeout(600); const now = await camera(p); if (JSON.stringify(now) === JSON.stringify(old)) throw new Error(`${what} does not move the view`); old = now; };
    for (const n of [1, 2, 4, 6]) { await p.click(`.pad button:nth-child(${n})`); await moved(`button ${n}`); }
    await p.focus('.view canvas'); await p.keyboard.press('ArrowLeft'); await moved('arrow key'); const b = await p.locator('.view canvas').boundingBox(), x = b.x + b.width * 0.62, y = b.y + b.height * 0.3; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 120, y + 40, { steps: 6 }); await p.mouse.up(); await moved('dragging');
    const plus = await p.locator('.pad button').first().boundingBox(), far = () => p.evaluate(() => window.lab.camera.position.distanceTo(window.lab.controls.target)), from = await far(); await p.mouse.move(plus.x + 9, plus.y + 9); await p.mouse.down(); await wait(far, (d) => d < from * 0.7, 'a pressed button keeps moving'); await p.mouse.up();
  }],
  ['the map leads to every stop, the ends are closed', async (p) => {
    equal(await p.locator('.route .stop').count(), stops, 'stops');
    for (let i = 1; i < stops; i++) { if (steps) await p.click(`.route [data-i="${i}"]`); else await p.click('#next'); await station(p, i, steps ? 60 : 10); if ((await p.innerText('#do')).length < 4) throw new Error(`station ${i} has no title`); }
    equal(await p.isDisabled('#next'), true, 'next at the end'); await p.focus('.route [data-i="0"]'); await p.keyboard.press('Enter'); await station(p, 0); equal(await p.isDisabled('#prev'), true, 'back at the start');
  }],
];
/** Pictures per second are different on every computer. What must be true everywhere: no jolt on the way, and a new wish is taken over in flight. */
const glide = (name, path) => visit(`${name} motion`, path, { motion: true }, [['the camera glides, also when the visitor changes his mind', async (p) => {
    await station(p, 0, 30); await p.waitForTimeout(1500); const way = await p.evaluate(async () => { const { camera } = window.lab, list = [], click = (i) => document.querySelector(`.stop[data-i="${i}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })), begin = performance.now(); let second = false; click(1);
      await new Promise((ok) => { const f = (t) => { list.push([t - begin, ...camera.position]); if (!second && t - begin > 700) { second = true; click(3); } if (t - begin > 3200) ok(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); return list; });
    const speed = way.slice(1).map((x, i) => Math.hypot(...[1, 2, 3].map((k) => x[k] - way[i][k])) / Math.max(4, x[0] - way[i][0])), top = Math.max(...speed), whole = Math.hypot(...[1, 2, 3].map((k) => Math.max(...way.map((x) => x[k])) - Math.min(...way.map((x) => x[k]))));
    if (!(whole > 0.1)) throw new Error('the camera does not move'); const start = speed.filter((_, i) => way[i + 1][0] < 100); if (!start.length) start.push(0);   // the first tenth of a second if (Math.max(...start) > top * 0.6) throw new Error(`starts with a jolt: ${start}, top ${top}`); if (speed.at(-1) > top * 0.1) throw new Error('does not come to rest');
  }], ['the view follows the hand at once, like in a game, and never swings back', async (p) => {
    await goTo(p, 0); await p.waitForTimeout(2500); const b = await p.locator('.view canvas').boundingBox(), y = b.y + b.height * 0.45, mid = b.x + b.width * 0.62, need = path === '/' ? 8 : 15, way = () => p.evaluate(() => { const d = window.lab.camera.getWorldDirection(new window.lab.T.Vector3()); return Math.atan2(d.x, -d.z) * 57.2958; });
    const first = await way(); await p.mouse.move(mid, y); for (const x of [200, -200, 0]) await p.mouse.move(mid + x, y, { steps: 8 }); await p.waitForTimeout(700); let still = await way(); await wait(async () => { await p.waitForTimeout(150); const now = await way(), rests = Math.abs(now - still) < 0.01; still = now; return rests; }, (r) => r, 'the view comes to rest', 3); const start = await way();   // hand and view have found together
    const sweep = async (from, by) => { let last = await way(), wrong = 0; for (let k = 1; k <= 12; k++) { await p.mouse.move(from + (by * k) / 12, y); await p.waitForTimeout(25); const now = await way(); if ((now - last) * Math.sign(by) < -0.02) wrong++; last = now; } equal(wrong, 0, 'pictures that turn against the hand'); await p.waitForTimeout(450); return way(); };
    const right = await sweep(mid, 250); if (right - start < need) throw new Error(`250 pixels to the right turn only ${right - start} degrees`); await p.waitForTimeout(900); if (Math.abs((await way()) - right) > 0.3) throw new Error('the view goes on or back alone');
    const back = await sweep(mid + 250, -250); if (Math.abs(back - start) > 0.5) throw new Error(`the way back ends ${back - start} degrees beside the start`); const left = await sweep(mid, -250); if (start - left < need) throw new Error(`250 pixels to the left turn only ${start - left} degrees`);
    const n = await p.locator('.now h2').boundingBox(); await p.mouse.move(n.x + 20, n.y + 10, { steps: 12 }); await p.waitForTimeout(900); if ((await way()) > left + 0.5) throw new Error('the view swings back over the panel');
    await p.mouse.move(mid, y, { steps: 12 }); await p.waitForTimeout(700); if (Math.abs((await way()) - start) > 0.5) throw new Error(`the same place shows another view after the panel: ${(await way()) - start} degrees`);
    await goTo(p, 0); await wait(way, (w) => Math.abs(w - first) < 0.3, 'a click on the map leads back to the first view');
  }], ['who reaches for a button does not drag the room along', async (p) => {
    const way = () => p.evaluate(() => { const d = window.lab.camera.getWorldDirection(new window.lab.T.Vector3()); return [Math.atan2(d.x, -d.z) * 57.2958, Math.asin(d.y) * 57.2958]; }), apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), v = await p.locator('.view canvas').boundingBox(), from = [v.x + v.width * 0.6, v.y + v.height * 0.45];
    for (const button of ['[data-mood=nacht]', '#play', '.pad button:nth-child(5)']) {
      await goTo(p, 0); await p.waitForTimeout(2200); await p.mouse.move(from[0] - 8, from[1]); await p.waitForTimeout(300); await p.mouse.move(...from, { steps: 4 }); await p.waitForTimeout(600); const start = await way(), b = await p.locator(button).boundingBox(), to = [b.x + b.width / 2, b.y + b.height / 2], begin = performance.now(); let lost = 0;   // with a stall of 120 ms on the way, as on a busy computer
      for (let u = 0; u < 1; u = (performance.now() - begin - lost) / 600) { const k = u ** 3 * (10 - 15 * u + 6 * u * u); await p.mouse.move(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k); await new Promise((ok) => setTimeout(ok, 6)); if (!lost && u > 0.5) { lost = 120; await new Promise((ok) => setTimeout(ok, lost)); } }
      await p.mouse.move(...to); await p.waitForTimeout(600); const there = await way(); if (apart(there, start) > 9) throw new Error(`the way to ${button} turns the view by ${apart(there, start)} degrees`); await p.mouse.move(to[0] + 6, to[1] + 3, { steps: 4 }); await p.waitForTimeout(400); if (apart(await way(), there) > 0.1) throw new Error(`the view turns under ${button}`);
    }
  }], ['the wheel moves closer, at the outer end the page scrolls', async (p) => {
    await goTo(p, 0); await p.waitForTimeout(2200); const far = () => p.evaluate(() => window.lab.camera.position.distanceTo(window.lab.controls.target)), b = await p.locator('.view canvas').boundingBox(); await p.mouse.move(b.x + b.width * 0.6, b.y + b.height * 0.4);
    const a = await far(); await p.mouse.wheel(0, -300); await wait(far, (d) => d < a * 0.85, 'closer'); equal(await p.evaluate(() => scrollY), 0, 'page stays'); for (let i = 0; i < 7; i++) { await p.waitForTimeout(500); await p.mouse.wheel(0, 300); } await wait(() => p.evaluate(() => scrollY), (y) => y > 100, 'page scrolls'); await p.evaluate(() => scrollTo(0, 0));
  }], ...(path === '/' ? [] : [['one can walk through the room, and never into a table or a wall', async (p) => {
    await goTo(p, 0); await p.waitForTimeout(2200); const place = () => p.evaluate(() => { const c = window.lab.camera.position; return [c.x, c.y, c.z, window.lab.free(c.x, c.z)]; }), far = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), start = await place(); let last = start;
    const hold = async (key, ms) => { await p.keyboard.down(key); await p.waitForTimeout(ms); await p.keyboard.up(key); await p.waitForTimeout(900); const now = await place(); if (!now[3]) throw new Error(`${key} ends inside a thing: ${now}`); const way = far(now, last); last = now; return way; };
    if (!(await hold('a', 1500) > 0.8)) throw new Error('A does not walk to the side'); for (const key of ['w', 'd', 's', 'w']) await hold(key, 2500); const rest = await place(); await p.waitForTimeout(500); if (far(await place(), rest) > 0.01) throw new Error('goes on alone');
    await goTo(p, 0); await wait(async () => far(await place(), start), (d) => d < 0.02, 'the map leads back to the overview');
    const floor = await p.evaluate(() => { const { T, camera, info, free } = window.lab, r = document.querySelector('.view canvas').getBoundingClientRect(); for (let y = r.top + 60; y < r.bottom; y += 14) for (let x = r.left + 20; x < r.right; x += 24) { if (document.elementFromPoint(x, y)?.tagName !== 'CANVAS') continue; const q = window.lab.pick(x, y); if (q && q.y < 0.05 && free(q.x, q.z) && Math.hypot(q.x - camera.position.x, q.z - camera.position.z) > 0.5) return [x, y, q.x, q.z]; } return null; });
    if (floor) { await p.mouse.click(floor[0], floor[1]); await wait(place, (c) => Math.hypot(c[0] - floor[2], c[2] - floor[3]) < 0.45, 'a click on the floor walks there'); }
    await goTo(p, 0); await p.evaluate(() => { const i = document.createElement('input'); i.id = 'probe'; document.querySelector('.now').append(i); }); await p.waitForTimeout(2200); const still = await place(); await p.focus('#probe'); await p.keyboard.type('was da'); await p.waitForTimeout(500); if (far(await place(), still) > 0.01) throw new Error('writing in a field walks'); equal(await p.inputValue('#probe'), 'was da', 'text in the field'); await p.evaluate(() => document.querySelector('#probe').remove());
  }], ['the arrows carry the letters W A S D and walk', async (p) => {
    equal((await p.locator('.pad .walk kbd').allInnerTexts()).join(''), 'WASD', 'letters'); await goTo(p, 0); await p.waitForTimeout(2200); const place = () => p.evaluate(() => { const c = window.lab.camera.position; return [c.x, c.z]; }), way = async (what) => { const a = await place(); await what(); await p.waitForTimeout(700); const b = await place(); return [b[0] - a[0], b[1] - a[1]]; };
    const press = (key, ms) => async () => { const b = await p.locator(`.pad [data-key=${key}]`).boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.waitForTimeout(ms); equal(await p.locator('.pad .walk[data-on]').count(), 1, 'the pressed button lights up'); await p.mouse.up(); };
    if (!((await way(press('KeyA', 600)))[0] < -0.4)) throw new Error('A does not walk left'); if (!((await way(press('KeyD', 600)))[0] > 0.4)) throw new Error('D does not walk right'); if (!((await way(press('KeyS', 400)))[1] > 0.2)) throw new Error('S does not walk back'); if (!((await way(press('KeyW', 400)))[1] < -0.2)) throw new Error('W does not walk ahead');
    if (!((await way(() => p.locator('.pad [data-key=KeyA]').press('Enter')))[0] < -0.1)) throw new Error('Enter on the button does not walk'); await p.keyboard.down('d'); await p.waitForTimeout(150); equal(await p.locator('.pad [data-key=KeyD][data-on]').count(), 1, 'the key lights up its button'); await p.keyboard.up('d'); await p.waitForTimeout(400); equal(await p.locator('.pad .walk[data-on]').count(), 0, 'nothing stays pressed');
  }], ['the button for the next station stays where it is', async (p) => { await p.setViewportSize({ width: 1536, height: 730 }); const go = async (i) => { await p.click(`.route [data-i="${i}"]`); await station(p, i, 60); }; await go(1); await p.waitForTimeout(300); const at = async () => Math.round((await p.locator('#next').boundingBox()).y), first = await at(); for (const i of [2, 3, 4]) { await go(i); await p.waitForTimeout(200); if (Math.abs((await at()) - first) > 2) throw new Error(`station ${i}: ${await at()} instead of ${first}`); } await p.setViewportSize({ width: 1366, height: 768 }); }], ['the last station leads to the next room', async (p) => { await p.locator('.stop').last().dispatchEvent('click'); await wait(() => p.isVisible('.further'), (v) => v, 'next room'); if (!/\/(rechnungen|labor|aria|dokumente|biosamples|healthalliance|plan-to-package)\/$/.test(await p.getAttribute('.further', 'href'))) throw new Error('wrong address'); const [x, y] = await p.evaluate(() => [document.querySelector('.further').getBoundingClientRect().bottom, document.querySelector('.now').getBoundingClientRect().bottom]); if (x > y) throw new Error('button is cut off'); }]])]);
const plan = ['the plan can be downloaded in both languages', async (p) => {
  for (const l of ['de', 'en']) { const f = await p.request.get(new URL(`prozess.${l}.bpmn`, p.url()).href); equal(f.status(), 200, `plan ${l}`); if (!(await f.text()).includes('BPMN/20100524/MODEL')) throw new Error('no BPMN 2.0'); }
  await p.locator('#bauplan').scrollIntoViewIfNeeded(); await wait(() => p.evaluate(() => [...document.querySelectorAll('#bauplan img')].filter((i) => i.offsetWidth && i.complete && i.naturalWidth > 100).length), (n) => n === 1, 'one visible plan');
}];
const english = (text) => ['English and back', async (p) => { await goTo(p, 0); await p.click('#lang'); await has(p, '#do', text); await noOverflow(p); equal(await p.locator('.de:visible').count(), 0, 'German words on the English page'); await p.click('#lang'); equal(await p.locator('.en:visible').count(), 0, 'English words on the German page'); }];
const small = (name, path, act) => { for (const [width, height, phone] of [[390, 844, true], [320, 640, true], [820, 1180, false]]) visit(`${name} ${width} px`, path, { width, height, phone }, [['fits and works', async (p) => { await noOverflow(p); if (act) await act(p); await noOverflow(p); if (shots) await p.screenshot({ path: `${shots}/${name}-${width}.png`, fullPage: true }); await p.click('#lang'); await noOverflow(p); }]]); };
const without3d = (name, path, act) => visit(`${name} without 3D`, path, { no3d: true }, [['says so, texts and results still work', async (p) => { await has(p, '.load', '3D-Bild läuft auf diesem Gerät nicht'); await act(p); }]]);

// ---- Home ----
const back = async (p) => { await p.goBack(); await p.waitForFunction(() => document.querySelector('.lab')?.dataset.status === 'ready', null, { timeout: 60000 }); };
/** Middle of a window of the building on the screen. */
const windowAt = (p, i, up = 0) => p.evaluate(([n, up]) => { const { T, camera } = window.lab, v = new T.Vector3(n % 2 ? -5.35 : 5.35, n === 7 ? 12.5 + up : 9 + up - 3.5 * Math.floor((n - 1) / 2), up ? 0.1 : -1.35).project(camera), r = document.querySelector('.view canvas').getBoundingClientRect(); return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]; }, [i, up]);
visit('home', '/', {}, [...room(8), ['a click on a window goes into its room, from the overview and from the window', async (p) => {
    const back = async () => { await p.goBack(); await p.waitForFunction(() => document.querySelector('.lab')?.dataset.status === 'ready', null, { timeout: 60000 }); };
    await goTo(p, 0); await p.waitForTimeout(400); await p.mouse.click(...(await windowAt(p, 4))); await p.waitForURL('**/dokumente/'); await back();
    await goTo(p, 4); equal(await p.getAttribute('.now .open', 'href'), './dokumente/', 'link'); await p.waitForTimeout(400); await p.mouse.click(...(await windowAt(p, 4))); await p.waitForURL('**/dokumente/'); await back();
  }], ['the name on the building goes in too, and the story says that one can click', async (p) => {
    await goTo(p, 0); await has(p, '.now .fact', 'Ein Projekt anklicken und eintreten'); await p.waitForTimeout(400); await p.mouse.click(...(await windowAt(p, 6, 1.4))); await p.waitForURL('**/healthalliance/'); await back(p); await goTo(p, 0); await p.waitForTimeout(400); await p.mouse.click(...(await windowAt(p, 7))); await p.waitForURL('**/plan-to-package/'); await p.goBack(); await p.waitForFunction(() => document.querySelector('.lab')?.dataset.status === 'ready', null, { timeout: 60000 });
  }], ['every window has a button that goes straight into its room', async (p) => {
    const read = () => p.evaluate(() => { const v = document.querySelector('.view').getBoundingClientRect(); return [...document.querySelectorAll('.tags button')].map((b) => { const r = b.getBoundingClientRect(); return { word: b.lastChild.textContent, seen: r.left >= v.left && r.right <= v.right && r.top >= v.top && r.bottom <= v.bottom && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('button') === b, high: r.height }; }); });
    await goTo(p, 0); await p.waitForTimeout(400); const all = await read(); equal(all.length, 7, 'buttons'); for (const b of all) { equal(b.word, 'Hier klicken', 'word'); if (!b.seen || b.high < 24) throw new Error(`not in sight or too small: ${JSON.stringify(all)}`); }
    await p.click('#lang'); equal((await read()).map((b) => b.word).join(), Array(7).fill('Click here').join(), 'English'); await p.click('#lang');
    await p.locator('.tags button').nth(2).click(); await p.waitForURL('**/aria/'); await p.goBack(); await p.waitForFunction(() => document.querySelector('.lab')?.dataset.status === 'ready', null, { timeout: 60000 });
  }], ['every inner link opens, every picture loads', async (p) => {
    const links = await p.locator('a[href^="./"]').evaluateAll((a) => [...new Set(a.map((x) => x.href))]); if (links.length < 7) throw new Error(`only ${links.length} links`); for (const l of links) equal((await p.request.get(l)).status(), 200, l);
    equal(await p.locator('.list img').evaluateAll(async (list) => { for (const i of list) { i.loading = 'eager'; await i.decode(); } return list.length; }), 7, 'pictures');
  }], ['the old address of the first automation project still works', async (p) => { await p.goto(`${base}/formular/`); await p.waitForURL('**/rechnungen/'); await p.goto(`${base}/`); }],
  ['language stays on the next page, back button works', async (p) => { await p.click('#lang'); await has(p, '#projekte h2', 'All projects'); await p.goto(`${base}/aria/`); equal(await p.evaluate(() => document.documentElement.lang), 'en', 'language'); await p.goBack(); await has(p, '#projekte h2', 'All projects'); }]]);
visit('home tour', '/', { motion: true }, [['runs alone and can be stopped', async (p) => { await wait(() => p.evaluate(() => document.querySelector('.lab').dataset.moving), (m) => m === 'no', 'lights are on'); await p.click('#play'); await wait(() => p.evaluate(() => Number(document.querySelector('.lab').dataset.station)), (n) => n >= 1, 'first stop'); await p.click('#play'); const at = await p.evaluate(() => document.querySelector('.lab').dataset.station); await p.waitForTimeout(4000); equal(await p.evaluate(() => document.querySelector('.lab').dataset.station), at, 'station after stop'); }]]);
glide('home', '/');
for (const [width, height] of [[1366, 768], [1024, 768], [820, 1180], [768, 1024], [390, 844], [390, 664], [375, 553], [360, 640], [320, 568], [844, 390]]) visit(`home signs ${width}x${height}`, '/', { width, height, phone: width < 1000 }, [['every name and every button is in sight, none covers another', async (p) => {
  await goTo(p, 0); await p.waitForTimeout(600);
  equal(await p.evaluate(() => {
    const { T, camera } = window.lab, c = document.querySelector('.view canvas').getBoundingClientRect(), px = (x, y) => { const v = new T.Vector3(x, y, 0.1).project(camera); return [c.left + ((v.x + 1) / 2) * c.width, c.top + ((1 - v.y) / 2) * c.height]; }, bad = [];
    const panels = ['header.top', '.desk', '.pad', '.now', '.route'].map((s) => [s, document.querySelector(s).getBoundingClientRect()]), buttons = [...document.querySelectorAll('.tags button')].map((e, i) => [`button ${i + 1}`, e.getBoundingClientRect()]), hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    const names = [...Array(7).keys()].map((i) => { const x = i % 2 ? 5.35 : -5.35, y = (i === 6 ? 11 : 7.5 - 3.5 * Math.floor(i / 2)) + 2.5, p = [px(x - 3.4, y), px(x + 3.4, y), px(x - 3.4, y + 0.7), px(x + 3.4, y + 0.7)], [h, v] = [0, 1].map((k) => p.map((q) => q[k])); return [`name ${i + 1}`, { left: Math.min(...h), right: Math.max(...h), top: Math.min(...v), bottom: Math.max(...v) }]; });
    [...names, ...buttons].forEach(([n, a], k, all) => { for (const [m, b] of [...panels, ...all.slice(k + 1)]) if (hit(a, b)) bad.push(`${m} covers ${n}`); if (a.left < 0 || a.right > innerWidth) bad.push(`${n} outside`); }); return bad.join(', '); }), '', 'signs'); }]]);
phones('home', '/'); small('home', '/', async (p) => { await p.click('#next'); await station(p, 1); }); without3d('home', '/', (p) => p.click('.list a.btn.primary'));

// ---- ARIA ----
const verdict = (p, cls) => wait(() => p.getAttribute('#urteil', 'class'), (c) => c?.includes(cls), `verdict ${cls}`);
const lage = async (p, name) => { await unfold(p); await p.click(`[data-lage=${name}]`); };
visit('aria', '/aria/', {}, [...room(7), plan,
  ['situations give the right colour', async (p) => { for (const [name, cls] of [['ok', 'pass'], ['sprung', 'fail'], ['patienten', 'warning']]) { await lage(p, name); await verdict(p, cls); } }],
  ['patient average: no error, no alarm; larger error, earlier alarm', async (p) => { await lage(p, 'patienten'); await p.fill('#shift', '0'); await verdict(p, 'pass'); await p.fill('#shift', '3'); await verdict(p, 'warning'); await has(p, '#fehlerwert', '3,0'); }],
  ['own values, all three verdicts', async (p) => { await lage(p, 'eigene'); for (const [text, cls] of [['0,4 -0,2 0,9', 'pass'], ['0 0 2,5', 'warning'], ['1,1 1,2 1,3 1,4', 'fail'], ['999999 -999999', 'fail'], ['1', 'pass']]) { await p.fill('#vals', text); await p.click('#eigene button'); await verdict(p, cls); } }],
  ['empty, wrong and too many values', async (p) => { for (const [text, msg] of [['', 'mindestens eine Zahl'], ['1 zwei 3', '„zwei“ ist keine Zahl'], ['1 '.repeat(5000), 'höchstens 200']]) { await p.fill('#vals', text); await p.click('#eigene button'); await has(p, '#valerr', msg); } }],
  ['all 72 series can be opened', async (p) => { equal(await p.locator('#reihe option').count(), 73, 'choices'); for (const i of [1, 36, 72]) { await p.locator('#reihe').selectOption({ index: i }); await wait(() => p.locator('#tabelle tbody tr').count(), (n) => n === 30, 'rows'); } }], english('analyser')]);
visit('aria data missing', '/aria/', { block: '**/*.json' , fails: true }, [['explains it, own values still work', async (p) => { await has(p, '#fehler', 'nicht geladen'); await lage(p, 'eigene'); await p.fill('#vals', '4'); await p.click('#eigene button'); await verdict(p, 'fail'); }]]);
glide('aria', '/aria/');
phones('aria', '/aria/'); small('aria', '/aria/', async (p) => { await lage(p, 'sprung'); await verdict(p, 'fail'); }); without3d('aria', '/aria/', async (p) => { await lage(p, 'sprung'); await verdict(p, 'fail'); });

// ---- Invoices ----
const field = (name) => `[id="f-${name}"]`, all = async (p) => { await p.click('#alle'); await has(p, '#summe', '9 warten'); }, own = (p, name, text) => p.setInputFiles('#datei', { name, mimeType: 'text/xml', buffer: Buffer.from(text) });
const choose = async (p, i) => { await unfold(p); await p.click(`#wahl [data-form="${i}"]`); await station(p, 3); };
visit('invoices', '/rechnungen/', {}, [...room(7), plan,
  ['twelve invoices: three to book, nine to a person', async (p) => { await all(p); await has(p, '#summe', '3 bereit zum Buchen'); equal(await p.locator('#ergebnis tbody tr').count(), 3, 'to book'); equal(await p.locator('.case').count(), 9, 'cases'); equal(await p.locator('#log tbody tr').count(), 12, 'log'); }],
  ['approve, stop the fraud, refuse, download, reset', async (p) => {
    equal(await p.locator('[aria-label^="Freigeben"]').count(), 2, 'only two may be approved'); await p.click('[aria-label="Freigeben: 09_ueber_1000_euro.xml"]'); await has(p, '#summe', '4 bereit zum Buchen, 8 warten'); await has(p, '#log', 'Freigegeben');
    await p.click('[aria-label$="anrufen: 07_neue_iban.xml"]'); await has(p, '#log', 'Betrug gestoppt'); await has(p, '#pruefliste', 'unser Konto ist dasselbe'); await has(p, '#summe', '7 warten');
    const [file] = await Promise.all([p.waitForEvent('download'), p.click('#csv')]); equal(file.suggestedFilename(), 'Ergebnis.csv', 'file name');
    while (await p.locator('[aria-label^="Nicht bezahlen"]').count()) await p.locator('[aria-label^="Nicht bezahlen"]').first().click(); await has(p, '#summe', 'alles entschieden'); await p.click('#reset'); await has(p, '#ergebnis', 'Noch leer');
  }],
  ['double click does not duplicate anything', async (p) => { await p.dblclick('#alle'); await has(p, '#summe', '9 warten'); equal(await p.locator('#ergebnis tbody tr').count(), 3, 'results'); equal(await p.locator('#log tbody tr').count(), 12, 'log'); await p.dblclick('[aria-label="Freigeben: 09_ueber_1000_euro.xml"]'); await has(p, '#log', 'Freigegeben'); equal(await p.locator('#log tbody tr').count(), 13, 'log after decision'); }],
  ['tricking the robot: IBAN, sum, number, code as input', async (p) => {
    await p.selectOption('#vorlage', { index: 0 }); await has(p, '#urteil', 'Darf gebucht werden'); const iban = await p.inputValue(field('IBAN')), brutto = await p.inputValue(field('Brutto'));
    await p.fill(field('IBAN'), 'DE00 0000 0000 0000 0000 00'); await has(p, '#urteil', 'IBAN'); equal(await p.getAttribute(field('IBAN'), 'aria-invalid'), 'true', 'IBAN is marked'); await p.fill(field('IBAN'), iban); await has(p, '#urteil', 'Darf gebucht werden');
    await p.fill(field('Brutto'), 'viel'); await has(p, '#urteil', 'Zum Menschen'); await p.fill(field('Brutto'), brutto); await p.fill(field('Rechnungs-Nr'), ''); await has(p, '#urteil', 'Zum Menschen'); await p.fill(field('Rechnungs-Nr'), '<img src=x onerror=alert(1)>'); await has(p, '#urteil', 'Darf gebucht werden'); equal(await p.locator('img[src=x]').count(), 0, 'code stays text');
    await p.fill(field('Empfänger'), 'x'.repeat(200)); equal((await p.inputValue(field('Empfänger'))).length, 60, 'length'); await p.click('#los'); await station(p, 3);
  }],
  ['own file: right, wrong format, damaged, too large', async (p) => {
    const { rechnungen } = await (await p.request.get(`${base}/rechnungen/daten.json`)).json(); await own(p, 'meine.xml', rechnungen[0].xml); await has(p, '#gelesen', 'Das hat der Roboter gelesen'); equal(await p.isHidden('#dateifehler'), true, 'message');
    for (const [name, text, msg] of [['a.xml', '', 'keine lesbare XRechnung'], ['b.xml', '<html></html>', 'keine lesbare XRechnung'], ['c.xml', rechnungen[0].xml.slice(0, 900), 'keine lesbare XRechnung'], ['d.xml', `<!DOCTYPE x [<!ENTITY a "b">]>${rechnungen[0].xml}`, 'keine lesbare XRechnung'], ['e.xml', 'x'.repeat(1_100_000), 'größer als 1 MB']]) { await own(p, name, text); await has(p, '#dateifehler', msg); }
  }],
  ['every invoice can be watched, also the damaged one', async (p) => { equal(await p.locator('#wahl button').count(), 12, 'invoices'); for (let i = 0; i < 12; i++) { await choose(p, i); if ((await p.innerText('.now .fact')).length < 5) throw new Error(`invoice ${i} shows no result`); } await choose(p, 6); await goTo(p, 5); await has(p, '#do', 'Das ist die Fälschung'); }],
  ['the comparison shows ten accepted by the official checker', async (p) => { equal(await p.locator('#vergleich tbody tr').count(), 12, 'rows'); equal(await p.locator('#vergleich td:nth-child(2) .ok').count(), 10, 'accepted'); equal(await p.locator('#vergleich td:nth-child(3) .ok').count(), 3, 'to book'); }], english('forged'),
  ['keyboard only, reload starts clean', async (p) => { await p.reload(); await has(p, '#ergebnis', 'Noch leer'); await p.focus('#alle'); await p.keyboard.press('Enter'); await has(p, '#summe', '9 warten'); await p.focus('[aria-label="Freigeben: 09_ueber_1000_euro.xml"]'); await p.keyboard.press('Space'); await has(p, '#summe', '4 bereit'); }]]);
visit('invoices moving', '/rechnungen/', { motion: true }, [['reset in the middle', async (p) => { await p.click('#alle'); await p.waitForTimeout(1200); await p.click('#reset'); await has(p, '#ergebnis', 'Noch leer'); await p.waitForTimeout(1200); await has(p, '#ergebnis', 'Noch leer'); }]]);
visit('invoices data missing', '/rechnungen/', { block: '**/daten.json', fails: true }, [['explains it', (p) => has(p, '#fehler', 'konnten nicht geladen')]]);
glide('invoices', '/rechnungen/');
phones('invoices', '/rechnungen/'); small('invoices', '/rechnungen/', all); without3d('invoices', '/rechnungen/', all);

// ---- HealthAlliance ----
const place = (p) => p.innerText('#wer');
visit('health', '/healthalliance/', {}, [...room(7), plan,
  ['six people, duties stay when calls run out', async (p) => { await unfold(p); equal(await p.locator('#wahl button').count(), 6, 'people'); const duties = async () => p.locator('#faelle').innerText(); await p.fill('#capacity', '0'); const none = await duties(); await p.fill('#capacity', '6'); const six = await duties(); if (none === six) throw new Error('capacity changes nothing'); await p.fill('#capacity', '2'); }],
  ['the decision can be made inside the scene and taken back', async (p) => {
    await unfold(p); await p.click('#wahl [data-id=A]'); await goTo(p, 5); await p.locator('.now .extra button').first().click(); await has(p, '.now .fact', 'Angerufen'); await has(p, '#fall-A', 'Angerufen'); await p.click('.now .extra button'); await station(p, 5);
    await p.locator('.now .extra button').nth(1).click(); await has(p, '#fall-A', 'Tochter hilft zu Hause'); await p.click('.now .extra button'); equal(await p.locator('.now .extra button').count(), 2, 'choices after undo');
  }],
  ['more stays give a higher score', async (p) => { const score = async () => parseFloat((await place(p)).match(/Wert ([\d,]+)/)[1].replace(',', '.')); await p.fill('#stays', '0'); const low = await score(); await p.fill('#stays', '10'); const high = await score(); if (!(high > low + 0.05)) throw new Error(`low ${low}, high ${high}`); }],
  ['keyboard moves a slider', async (p) => { const old = Number(await p.inputValue('#age')); await p.focus('#age'); await p.keyboard.press('ArrowRight'); equal(await p.innerText('output[for=age]'), String(old + 1), 'age'); }],
  ['three medicines need a plan, two do not', async (p) => { await p.fill('#medicines', '2'); const two = await p.innerText('#faelle'); await p.fill('#medicines', '3'); const three = await p.innerText('#faelle'); if (two === three) throw new Error('the rule for the medication plan does nothing'); }],
  ['stated quality matches the recorded test', async (p) => { await p.locator('#share button').filter({ hasText: '20' }).click(); await has(p, '#t1', '34'); if (await p.locator('#d1 .on').count() !== 34 && await p.locator('#d1 .on').count() !== 35) throw new Error('dots'); }], english('call')]);
visit('health model missing', '/healthalliance/', { block: '**/forest.bin', fails: true }, [['explains it', async (p) => { await has(p, '#fehler', 'nicht geladen'); await has(p, '#faelle', 'Pflichten gelten trotzdem'); }]]);
glide('health', '/healthalliance/');
phones('health', '/healthalliance/'); small('health', '/healthalliance/', async (p) => { await unfold(p); await p.fill('#capacity', '4'); }); without3d('health', '/healthalliance/', async (p) => { await p.fill('#stays', '10'); await has(p, '#wer', 'Wert'); });

// ---- Plan to Package ----
const zipped = async (p) => { const [file] = await Promise.all([p.waitForEvent('download'), p.click('#laden')]), path = await file.path(), data = readFileSync(path).toString('latin1'); return { name: file.suggestedFilename(), data }; };
visit('archive', '/plan-to-package/', {}, [...room(8), plan,
  ['questions are answered in the scene until the package is ready', async (p) => {
    await unfold(p); await p.locator('#wahl button').nth(0).click(); await station(p, 3); await p.click('.route [data-i="4"]'); await station(p, 4); for (const text of ['no', 'od600: optical density, no unit']) { await p.fill('#schnell', text); await p.keyboard.press('Enter'); await station(p, 4); }
    await p.locator('.now .frage button', { hasText: 'CC-BY-4.0' }).click(); await station(p, 4); await p.fill('#schnell', '0000-0002-1825-0097'); await p.keyboard.press('Enter'); await station(p, 4); await p.locator('.now .frage button', { hasText: 'Beispiel' }).click(); await station(p, 5);
    await has(p, '#do', 'Etikett'); await has(p, '.now .fact', 'Alle zehn'); const z = await zipped(p); equal(z.name, 'research-package.zip'); for (const n of ['ro-crate-metadata.json', 'dmp.json', 'fair-report.md', 'messungen/wachstum_30.csv']) if (!z.data.includes(n)) throw new Error(`${n} is missing`); }],
  ['real data: the label points to Zenodo', async (p) => { await unfold(p); await p.locator('#wahl button').nth(1).click(); await has(p, '#name', 'TREC'); const z = await zipped(p); equal(z.name, 'ro-crate-metadata.json'); const g = JSON.parse(z.data)['@graph']; equal(g.filter((x) => x['@id'].startsWith('https://zenodo.org/records/15830268/files/')).length, 5, 'files'); }],
  ['folders with mistakes get no package', async (p) => { for (const [i, text] of [[2, 'Personendaten'], [4, 'nicht da']]) { await unfold(p); await p.locator('#wahl button').nth(i).click(); await has(p, '#ergebnis', text); equal(await p.isVisible('#laden'), false, 'package'); } }],
  ['practice: marks are counted, reasons are shown', async (p) => { await p.click('#pruefen'); await has(p, '#punkte', '2 von 8 richtig'); for (const n of ['README.md', 'messungen/wachstum_30_kopie.csv', 'messungen/wachstum_39.csv', 'messungen/proben.csv', 'bilder/hefe_39.pdf', 'neu/notiz_final_v2.txt']) await p.locator('.file label', { hasText: n }).locator('input').check(); await p.click('#pruefen'); await has(p, '#punkte', '8 von 8 richtig'); await p.click('#neu'); equal(await p.locator('.file input:checked').count(), 0, 'marks'); }],
  ['own files: compared here, wrong input is explained', async (p) => {
    await p.click('#formular .btn.primary'); equal(await p.isVisible('#name'), true); await p.fill('#titel', '<b>Test</b>'); await p.click('#formular .btn.primary'); await has(p, '#meldung', 'wählen');
    await p.setInputFiles('#einzeln', [{ name: 'werte.csv', mimeType: 'text/csv', buffer: Buffer.from('id,email\n1,a@example.org\n') }]); await p.click('#formular .btn.primary'); await has(p, '#name', '<b>Test</b>'); await has(p, '#fragen', 'email');
    await p.fill('#text', 'Two small tables that were made for this test only.'); await p.fill('#worte', 'test'); await p.fill('#person', 'Josiah Carberry'); await p.fill('#orcid', '0000-0002-1825-0097'); await p.selectOption('#lizenz', 'CC0-1.0'); await p.fill('#archiv', 'Zenodo');
    await p.setInputFiles('#einzeln', [{ name: 'werte.csv', mimeType: 'text/csv', buffer: Buffer.from('id,ph\n1,7.2\n') }, { name: 'README.md', mimeType: 'text/markdown', buffer: Buffer.from('id: number of the sample\nph: pH value, no unit') }]); await p.click('#formular .btn.primary'); await wait(() => p.isVisible('#laden'), Boolean, 'package'); const z = await zipped(p); if (!z.data.includes('werte.csv')) throw new Error('own file is missing');
    await p.setInputFiles('#planfile', { name: 'plan.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await p.click('#formular .btn.primary'); await has(p, '#meldung', 'RDA'); }], english('folder')]);
visit('archive examples missing', '/plan-to-package/', { block: '**/beispiele.json', fails: true }, [['explains it', (p) => has(p, '#fehler', 'nicht geladen')]]);
glide('archive', '/plan-to-package/'); phones('archive', '/plan-to-package/');
{ const act = async (p) => { await p.click('#pruefen'); await has(p, '#punkte', 'von 8'); }; small('archive', '/plan-to-package/', act); without3d('archive', '/plan-to-package/', act); }

// ---- biosamples ----
visit('bio', '/biosamples/', {}, [...room(7), plan,
  ['asks for what is missing, then the record is complete', async (p) => { await p.fill('#satz', 'human liver, cirrhosis'); await wait(() => p.locator('#fragen label').count(), (n) => n >= 2, 'questions'); equal(await p.isVisible('#datensatz'), false, 'record'); await p.fill('#satz', 'human liver, cirrhosis, collected 2024 in Germany'); await wait(() => p.isVisible('#datensatz'), Boolean, 'record'); await p.click('#datensatz summary'); await has(p, '#datensatz pre', 'cirrhosis'); }],
  ['the questions can be answered inside the scene', async (p) => {
    await unfold(p); await p.locator('#wahl button').nth(1).click(); await station(p, 3); for (const [text, left] of [['2023-13', 'Datum, Land'], ['2023-06', 'Offen: Land'], ['Deutschland', 'Vollständig']]) { await p.fill('#schnell', text); await p.keyboard.press('Enter'); await has(p, '.now .fact', left); await station(p, 3); }
    await has(p, '#felder', '2023-06'); await p.click('#next'); await station(p, 4); await has(p, '#do', 'Etikett wird gedruckt');
  }],
  ['checklist for people asks for age and sex', async (p) => { const old = await p.locator('#fragen label').count(); await p.check('#mensch'); await wait(() => p.locator('#fragen label').count(), (n) => n > old, 'more questions'); await p.uncheck('#mensch'); }],
  ['empty, code and very long text', async (p) => { await p.fill('#satz', ''); await wait(() => p.locator('#fragen label').count(), (n) => n >= 3, 'questions'); await p.fill('#satz', '<script>alert(1)</script> human'); await has(p, '#felder', 'Homo sapiens'); await p.locator('#satz').evaluate((n) => { n.value = 'human '.repeat(20000); n.dispatchEvent(new Event('input')); }); await has(p, '#felder', 'Homo sapiens'); }],
  ['archive numbers are labelled as recorded', async (p) => { await has(p, '#zahl', '50 von 50'); await has(p, '#archiv', 'aufgezeichnet'); equal(await p.locator('#archiv tbody tr').count(), 3, 'rows'); }],
  ['every example can be watched', async (p) => { await unfold(p); const n = await p.locator('#wahl button').count(); for (let i = 0; i < n; i++) { await p.locator('#wahl button').nth(i).click(); await wait(() => p.locator('#wahl [aria-pressed=true]').count(), (c) => c === 1, 'chosen'); } await p.click('#los'); await station(p, 1); }], english('tube')]);
visit('bio words missing', '/biosamples/', { block: '**/data.json', fails: true }, [['explains it', (p) => has(p, '#fehler', 'nicht geladen')]]);
glide('bio', '/biosamples/');
phones('bio', '/biosamples/'); small('bio', '/biosamples/', async (p) => { await p.fill('#satz', 'mouse brain'); await has(p, '#felder', 'Mus musculus'); }); without3d('bio', '/biosamples/', async (p) => { await p.fill('#satz', 'mouse brain'); await has(p, '#felder', 'Mus musculus'); });

// ---- Documents ----
visit('docs', '/dokumente/', {}, [...room(7), plan,
  ['every story question shows its recorded answer', async (p) => { await unfold(p); await has(p, '.side', 'Aufgezeichnete Antworten'); const n = await p.locator('#wahl button').count(); equal(n, 5, 'questions'); for (let i = 0; i < n; i++) { await p.locator('#wahl button').nth(i).click(); if ((await p.inputValue('#antwort')).length < 2) throw new Error(`question ${i} has no answer`); } }],
  ['an invented number is found', async (p) => { await unfold(p); await p.locator('#wahl button').first().click(); await verdict(p, 'ok').catch(() => verdict(p, 'pass')); const text = await p.inputValue('#antwort'); await p.fill('#antwort', text.replace('30', '45')); await has(p, '#urteil', '45'); await p.fill('#antwort', ''); if (!(await p.innerText('#urteil')).length) throw new Error('empty answer: no message'); }],
  ['the day decides which version counts', async (p) => { await p.fill('#frage', 'Röhrchen gebrochen'); await p.fill('#tag', '2026-09-30'); await has(p, '#treffer', '10 Minuten'); await p.fill('#tag', '2026-10-01'); await has(p, '#treffer', '30 Minuten'); await p.fill('#frage', 'xyz'); await wait(() => p.innerText('#treffer'), (s) => !s.includes('Minuten') && s.length > 5, 'nothing found'); }],
  ['the table shows all questions, also the wrong ones', async (p) => { const n = await p.locator('#tabelle tbody tr').count(), right = Number((await p.innerText('#stand')).match(/(\d+) von/)[1]); if (n < 14) throw new Error(`${n} rows`); equal(await p.locator('#tabelle tbody tr').filter({ hasText: 'nein' }).count(), n - right, 'wrong answers in the table'); }], english('leafing')]);
visit('docs recording missing', '/dokumente/', { block: '**/answers.json', fails: true }, [['explains it', (p) => has(p, '#fehler', 'nicht geladen')]]);
glide('docs', '/dokumente/');
phones('docs', '/dokumente/'); small('docs', '/dokumente/'); without3d('docs', '/dokumente/', async (p) => { await p.fill('#frage', 'Kalibrierung'); await has(p, '#treffer', '12 Monate'); });

// ---- Virtual Lab ----
const build = async (p, text) => { await p.fill('#text', text); await p.click('#build'); };
visit('labor', '/labor/', {}, [...room(9, true), plan,
  ['every step shows its page in the handbook and plays to its end', async (p) => {
    await goTo(p, 0); for (let i = 1; i <= 21; i++) { await p.click('#next'); await has(p, '.now .count', `Schritt ${i} von 21`); await wait(() => p.evaluate(() => document.querySelector('.lab').dataset.moving), (m) => m === 'no', `step ${i} ends`); const link = await p.getAttribute('.now .open', 'href'); if (!/qiagen\.com.+#page=2[67]$/.test(link)) throw new Error(`step ${i} links to ${link}`); }
    await p.click('#next'); await station(p, 7); await has(p, '#do', 'Sauber');
  }],
  ['three mistakes change the result', async (p) => { await unfold(p); for (const [name, step, title] of [['vortex', 4, 'Verschmutzt'], ['ethanol', 14, 'fast leer'], ['nass', 17, 'Sieht gut aus']]) { await goTo(p, 0); await p.click(`[data-fehler=${name}]`); await has(p, '.now .count', `Schritt ${step} von`); await has(p, '.now .fact', 'Hier passiert der Fehler'); await goTo(p, 7); await has(p, '#do', title); } await p.click('[data-fehler=keiner]'); await has(p, '#do', 'Sauber'); }],
  ['all steps as text, a click shows the step', async (p) => { equal(await p.locator('#steps li').count(), 21, 'steps'); equal(await p.locator('#steps .phase').count(), 6, 'phases'); await p.locator('#steps li button').nth(9).click(); await has(p, '.now .count', 'Schritt 10 von 21'); }],
  ['own protocol, unknown step is named', async (p) => { await build(p, '200 µl Wasser zugeben\nVortexen für 10 s\nGel unter UV-Licht fotografieren'); await station(p, 0); await has(p, '.now .fact', 'Nicht darstellbar: 1'); await has(p, '#found', 'Gel unter UV-Licht'); equal(await p.isVisible('.side'), false, 'mistakes belong to the miniprep'); await goTo(p, 1); await goTo(p, 3); }],
  ['empty, code and very long protocol', async (p) => { await build(p, ''); await has(p, '#found', 'Noch kein Schritt erkannt'); await build(p, '<img src=x onerror=alert(1)>\nAdd 10 µl water'); await has(p, '#found', '1 von 2'); equal(await p.locator('img[src=x]').count(), 0, 'code stays text'); await build(p, 'Add 1 µl water\n'.repeat(1300)); await has(p, '#facts', '1300'); }],
  ['example and miniprep buttons', async (p) => { await p.click('#sample'); await has(p, '#facts', '7'); await p.click('#reset'); await has(p, '#facts', '21'); equal(await p.locator('.route .stop').count(), 9, 'stops'); }], english('DNA')]);
glide('labor', '/labor/');
phones('labor', '/labor/'); small('labor', '/labor/', async (p) => { await p.click('#next'); await station(p, 1); }); without3d('labor', '/labor/', async (p) => { equal(await p.locator('#steps li').count(), 21, 'steps as text'); });

// ---- The band under the room: a first visitor must see that the program itself is below ----
for (const path of ['/', '/rechnungen/', '/labor/', '/aria/', '/dokumente/', '/biosamples/', '/healthalliance/', '/plan-to-package/']) visit(`below ${path}`, path, { width: 1536, height: 730 }, [['the way to try it is in the first screen', async (p) => {
  const seen = await p.locator('.echt a.go').boundingBox(); if (!seen || seen.y + seen.height > 730) throw new Error(`button not in the first screen: ${JSON.stringify(seen)}`);
  const tall = () => p.evaluate(() => Math.round(document.querySelector('.lab').getBoundingClientRect().height)), before = await tall();
  await p.click('.echt [data-gross]'); await wait(tall, (h) => h > before + 60, 'the room should fill the screen'); await p.click('.echt [data-gross]'); await wait(tall, (h) => h === before, 'the room should be small again');
  const to = await p.getAttribute('.echt a.go', 'href'); await p.click('.echt a.go'); await wait(() => p.evaluate((q) => Math.round(document.querySelector(q).getBoundingClientRect().top), to), (y) => y < 200, `${to} should be on the screen`);
}]]);
for (const path of ['/', '/aria/', '/plan-to-package/']) visit(`below phone ${path}`, path, { width: 360, height: 640, phone: true }, [['the head line leads down to the program', async (p) => {
  const b = await p.locator('header.top a.try').boundingBox(); if (!b || b.y + b.height > 80 || b.x + b.width > 360) throw new Error(`button not in the head line: ${JSON.stringify(b)}`);
  const to = await p.getAttribute('header.top a.try', 'href'); await p.tap('header.top a.try'); await wait(() => p.evaluate((q) => Math.round(document.querySelector(q).getBoundingClientRect().top), to), (y) => y < 200, `${to} should be on the screen`); await noOverflow(p);
}]]);
visit('below aria values', '/aria/', {}, [['typed values below the room get a verdict', async (p) => {
  await p.fill('#probewerte', '0,1 -0,2 0,3'); await p.click('#probe button'); await has(p, '#urteil', 'Gerät darf messen'); await p.fill('#probewerte', '3,5'); await p.click('#probe button'); await has(p, '#urteil', 'Gerät gestoppt'); await p.fill('#probewerte', 'abc'); await p.click('#probe button'); await has(p, '#urteil', 'keine Zahl');
}]]);

for (const job of jobs) await open(...job);
await browser.close();
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
