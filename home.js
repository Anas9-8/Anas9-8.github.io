// Start page: a building in the evening. Behind every lit window is the real room of one project.
import { $, onLanguage, t } from './assets/site.js';
import { createTour } from './assets/tour.js';
import { createHouse, OVERVIEW, doorOf, viewOf } from './house.js';

/** In the order of the rooms, from top left to bottom right, the last one on the roof. sign: name and explanation in glowing letters above the window. */
const PROJECTS = [
  { dir: 'rechnungen', name: ['Rechnungseingang', 'Invoice intake'], sign: [['Rechnungseingang', 'Invoice intake'], 'UiPath und n8n', 'UiPath and n8n'], icon: 'M5 2h10v16l-2.500-1.500L10 18l-2.500-1.500L5 18zM8 6h4M8 9h4M8 12h2',
    question: ['Welche Rechnung ist gefälscht?', 'Which invoice is forged?'], text: ['Ein Software-Roboter liest elektronische Rechnungen, prüft sie mit neun Regeln und ruft einen Menschen, wenn etwas nicht stimmt. Gebaut in UiPath und in n8n, mit demselben Ergebnis.', 'A software robot reads electronic invoices, checks them with nine rules and calls a person when something is wrong. Built in UiPath and in n8n, with the same result.'], who: ['Für jede Firma, die Rechnungen bekommt', 'For every company that receives invoices'] },
  { dir: 'labor', name: ['Virtual Lab'], sign: [['Virtual Lab'], 'ein Protokoll in 3D', 'a protocol in 3D'], icon: 'M7 2h6M8 2v5L4 16a1.5 1.5 0 0 0 1.4 2h9.2a1.5 1.5 0 0 0 1.4-2L12 7V2M6 12h8',
    question: ['Wo ist die DNA geblieben?', 'Where did the DNA go?'], text: ['Ein bekanntes Laborprotokoll zum Zuschauen, 21 Schritte, jeder mit Seite im Handbuch. Drei Fehler kann man selbst auslösen und sehen, was sie anrichten.', 'A well-known laboratory protocol to watch, 21 steps, each with its page in the handbook. You can cause three mistakes yourself and see what they do.'], who: ['Für das Einarbeiten neuer Kollegen', 'For training new colleagues'] },
  { dir: 'aria', name: ['ARIA'], sign: [['ARIA'], 'Laborgeräte überwachen', 'watching lab analysers'], icon: 'M3 16V8l3-4h11v12zM6 8h5v4H6zM14 8h1M14 11h1',
    question: ['Darf dieses Gerät heute messen?', 'May this analyser measure today?'], text: ['Ein Gerät kann falsch messen, ohne dass es jemand merkt. ARIA prüft Kontrollproben und Patientenwerte und erklärt jeden Stopp.', 'An analyser can be wrong without anyone noticing. ARIA checks control samples and patient values and explains every stop.'], who: ['Für Kliniklabore und Gerätehersteller', 'For hospital laboratories and device makers'] },
  { dir: 'dokumente', name: ['Document Agent'], sign: [['Document Agent'], 'Antworten mit Beleg', 'answers with proof'], icon: 'M5 2h7l3 3v13H5zM8 8h4M8 11h4M8 14h2',
    question: ['Woher weiß die KI das?', 'How does the AI know that?'], text: ['Sie fragen in eigenen Worten. Ein kleines Sprachmodell auf dem eigenen Rechner antwortet nur aus gültigen Anweisungen und zeigt die genaue Stelle.', 'You ask in your own words. A small language model on your own computer answers only from valid instructions and shows the exact passage.'], who: ['Für alle mit geregelten Dokumenten', 'For everyone with controlled documents'] },
  { dir: 'biosamples', name: ['biosamples'], sign: [['biosamples'], 'Proben richtig beschreiben', 'describing samples properly'], icon: 'M7 3h6M8 3v11a2 2 0 0 0 4 0V3M8 9h4',
    question: ['Was ist in diesem Röhrchen?', 'What is in this tube?'], text: ['Eine Probe ohne Datum und Land kann später niemand mehr gut nutzen. Hier wird aus einem Satz eine ganze Beschreibung, und jede Lücke fällt sofort auf.', 'A sample without date and country is hard to use later. Here one sentence becomes a full description, and every gap shows at once.'], who: ['Für Forschung und Biobanken', 'For research and biobanks'] },
  { dir: 'healthalliance', name: ['HealthAlliance'], sign: [['HealthAlliance'], 'nach dem Krankenhaus', 'after hospital'], icon: 'M10 17S3 12.6 3 7.8A3.8 3.8 0 0 1 10 6a3.8 3.8 0 0 1 7 1.8C17 12.6 10 17 10 17M7 10h2l1-2 1.5 4 1-2H14',
    question: ['Wen ruft das Team zuerst an?', 'Whom does the team call first?'], text: ['Ein Modell sortiert nur die Reihenfolge der Anrufe. Welche Hilfe jemand braucht, sagen feste Regeln. Ein Übungsprojekt, kein Medizinprodukt.', 'A model only sorts the order of the calls. Fixed rules say which help someone needs. A practice project, not a medical device.'], who: ['Für das Entlassmanagement im Krankenhaus', 'For discharge management in hospitals'] },
  { dir: 'plan-to-package', name: ['Plan to Package'], sign: [['Plan to Package'], 'Forschungsdaten prüfen', 'checking research data'], icon: 'M3 7l7-4 7 4v7l-7 4-7-4zM3 7l7 4 7-4M10 11v7',
    question: ['Passt der Ordner zum Plan?', 'Does the folder match the plan?'], text: ['Am Anfang eines Forschungsprojekts steht ein Datenplan, am Ende ein voller Ordner. Zehn Regeln vergleichen beide, fragen nach Lücken und packen ein fertiges Datenpaket mit FAIR-Bericht.', 'A research project starts with a data plan and ends with a full folder. Ten rules compare both, ask about gaps and pack a finished data package with a FAIR report.'], who: ['Für Forschungsinstitute und Datenarchive', 'For research institutes and data archives'] },
].map((p) => ({ ...p, words: () => ({ name: say(p.name), question: say(p.question) }) }));
const say = (pair) => t(pair[0], pair[1] ?? pair[0]), page = (i) => `./${PROJECTS[i - 1].dir}/`;
let house = null, building = null, first = true;
/** While somebody looks at a window, the room behind it is fetched already, one file after the other. Not when the visitor wants to save data. */
const PARTS = { rechnungen: 'rechnungen', labor: 'tools', aria: 'aria', dokumente: 'docs', biosamples: 'bio', healthalliance: 'klinik', 'plan-to-package': 'plan' }, fetched = new Set(); let ask = 0;
async function prepare(i) {
  const mine = ++ask; if (!i || navigator.connection?.saveData) return; const { dir } = PROJECTS[i - 1], end = matchMedia('(max-width: 900px), (pointer: coarse)').matches ? '_small' : '', at = `./assets/rooms/${dir}/`;
  await new Promise((ok) => setTimeout(ok, 1200));
  for (const file of [`./${dir}/warten.webp`, page(i), `${at}light.json`, `${at}room.glb`, `./assets/lab/${PARTS[dir]}.glb`, ...['city', 'ceiling', 'accent'].flatMap((g) => [`${at}light_${g}${end}.webp`, `${at}pano_${g}.webp`]), `${at}night${end}.webp`]) {
    if (mine !== ask) return; if (fetched.has(file)) continue; fetched.add(file); try { await (await fetch(file, { priority: 'low' })).arrayBuffer(); } catch { fetched.delete(file); }
  }
}

const tour = createTour($('#lab'), { room: 'haus', plan: false, cameras: [OVERVIEW, ...PROJECTS.map((_, i) => viewOf(i))], places: () => PROJECTS.map((_, i) => ({ ...doorOf(i), n: '→', name: t('Hier klicken', 'Click here'), go: () => enter(i + 1, building) })),
  show: async (i) => { prepare(i); if (first) { first = false; await house.wakeUp(); } return house.show(i); },
  stations: () => [
    { name: t('Überblick', 'Overview'), icon: 'M3 10l7-6 7 6M5 9v7h10V9', title: t('Ich kenne das Labor und baue Systeme, die Arbeit abnehmen.', 'I know the laboratory, and I build systems that take work off people.'),
      text: t('Anas Haj Naeif, Biotechnologischer Assistent, heute zuständig für Prozessautomatisierung an einer Universität.', 'Anas Haj Naeif, biotechnology assistant, now responsible for process automation at a university.'),
      fact: ['way', t('Ein Projekt anklicken und eintreten', 'Click a project and walk in')] },
    ...PROJECTS.map((p, i) => ({ count: `${t('Projekt', 'Project')} ${i + 1} ${t('von', 'of')} ${PROJECTS.length}`, name: say(p.name), short: say(p.name).replace('Document Agent', t('Dokumente', 'Documents')).replace('Plan to Package', 'Plan'), icon: p.icon, title: say(p.question), text: say(p.text), fact: ['who', say(p.who)], link: [t('In den Raum gehen', 'Enter the room'), page(i + 1)] }))] });

const curtain = $('.curtain'), calm = matchMedia('(prefers-reduced-motion: reduce)');
/** Flies through the window, then opens the page of the project. */
async function enter(i, lab) {
  if (lab && !calm.matches) { const [, to] = viewOf(i - 1); curtain.style.backgroundImage = `linear-gradient(rgba(8,14,18,.25),rgba(8,14,18,.25)),url(${PROJECTS[i - 1].dir}/warten.webp)`; curtain.classList.add('on'); await Promise.race([lab.focus([to[0], to[1], 0.95], [to[0], to[1] - 0.1, -4], 0.95), new Promise((ok) => setTimeout(ok, 1300))]); }
  location.href = page(i);
}
addEventListener('pageshow', (e) => { curtain.classList.remove('on'); if (e.persisted) tour.go(tour.station); });
tour.start(async (lab) => {
  building = lab; house = await createHouse(lab, PROJECTS);
  const { T, camera, renderer } = lab, canvas = renderer.domElement, ray = new T.Raycaster(), mouse = new T.Vector2();
  const hit = (e) => { const r = canvas.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(mouse, camera); let o = ray.intersectObjects(house.parts, true)[0]?.object; while (o && !o.userData.index) o = o.parent; return o?.userData.index ?? 0; };
  let down = null, last = 0;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const i = hit(e); if (i) enter(i, lab); });
  canvas.addEventListener('pointermove', (e) => { if (e.buttons || e.timeStamp - last < 60) return; last = e.timeStamp; const i = hit(e); house.hover(i); $('#lab').toggleAttribute('data-pointing', i > 0); });
  canvas.addEventListener('pointerleave', () => house.hover(0));
  $('.now .open').addEventListener('click', (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || !tour.station) return; e.preventDefault(); enter(tour.station, lab); });
});
tour.draw();
