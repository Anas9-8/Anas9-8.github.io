// Takes the preview picture og.jpg (1200 x 630) of every page: node tests/pictures.mjs [base address] [only this page].
// Needs Playwright. PW: path of the playwright package. CHANNEL: for example msedge.
// For the GitHub pages: SIZE=1920x840 PLATE=no LANG2=en OUT=folder writes <page>.jpg into that folder.
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const { env } = process, { chromium } = await import(env.PW ? pathToFileURL(`${env.PW}/index.mjs`).href : 'playwright');
const base = process.argv[2] ?? 'http://localhost:4173', only = process.argv[3], site = fileURLToPath(new URL('..', import.meta.url));
const [W, H] = (env.SIZE ?? '1200x630').split('x').map(Number), plate = env.PLATE !== 'no', english = env.LANG2 === 'en';
const ROOM = [[0.42, 1.62, 2.7], [0.12, 1.33, -0.4], [3.55, 1.72], 50];
// page, title, line below it, camera: [from, to, [width, height] in metres, angle of view]
const PAGES = [
  ['', 'Anas Haj Naeif', 'Labor, Daten, Automatisierung: sieben Projekte hinter sieben Fenstern', [[2.2, 2.6, 22], [0, 7, 0], [20.4, 15.8], 42]],
  ['rechnungen', 'Rechnungseingang', 'Welche Rechnung ist gefälscht? UiPath und n8n prüfen mit neun Regeln', ROOM],
  ['labor', 'Virtual Lab', 'Ein Laborprotokoll zum Zuschauen, jeder Schritt mit Quelle', ROOM],
  ['aria', 'ARIA', 'Darf dieses Gerät heute messen?', ROOM],
  ['dokumente', 'Document Agent', 'Woher weiß die KI das? Jede Antwort zeigt ihren Beleg', ROOM],
  ['biosamples', 'biosamples-mcp', 'Was ist in diesem Röhrchen?', ROOM],
  ['healthalliance', 'HealthAlliance', 'Wen ruft das Team nach der Entlassung zuerst an?', ROOM],
  ['plan-to-package', 'Plan to Package', 'Passt der Ordner zum Plan? Prüfen, nachfragen, verpacken', ROOM],
];
const STYLE = `.lab{height:${H}px!important}.view{position:fixed!important;inset:0!important;width:${W}px!important;height:${H}px!important;z-index:50}.view>:not(canvas),.now,.side,.route,.names,.lens,header{display:none!important}html{overflow:hidden}
.plate{position:fixed;z-index:60;left:0;right:0;bottom:0;padding:130px 48px 32px;background:linear-gradient(transparent,rgba(6,12,16,.92));color:#fff;font:700 58px/1.1 Archivo;letter-spacing:-.01em}.plate small{display:block;font:500 29px/1.35 Archivo;margin-top:8px;color:#dbe6ea}`;
const browser = await chromium.launch({ channel: env.CHANNEL, args: env.CHANNEL ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [path, title, line, camera] of PAGES) {
  if (only !== undefined && only !== (path || 'home')) continue;
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: 'reduce' }); if (english) await page.addInitScript(() => localStorage.setItem('lang', 'en'));
  await page.goto(`${base}/${path}`, { waitUntil: 'commit', timeout: 90000 }); await page.waitForFunction(() => document.querySelector('.lab')?.dataset.status === 'ready', null, { timeout: 180000 }); await page.waitForTimeout(1500);
  await page.addStyleTag({ content: STYLE });
  if (plate) await page.evaluate(([a, b]) => { const p = document.createElement('div'), s = document.createElement('small'); p.className = 'plate'; s.append(b); p.append(a, s); document.body.append(p); }, [title, line]);
  await page.waitForTimeout(1200); await page.evaluate(([c, w, h]) => { window.lab.frame(c, { left: 0, right: w, top: 0, bottom: h }, 0.01); }, [camera, W, plate ? H - 90 : H]);
  await page.waitForTimeout(1200); await page.waitForFunction(() => document.querySelector('.view').dataset.photo === 'ready', null, { timeout: 120000 });
  const file = env.OUT ? `${env.OUT}/${path || 'haus'}.jpg` : `${site}${path && `${path}/`}og.jpg`; mkdirSync(file.slice(0, file.lastIndexOf('/')), { recursive: true });
  await page.screenshot({ path: file, type: 'jpeg', quality: 88 }); console.log(`${path || 'home'} done`); await page.close();
}
await browser.close();
