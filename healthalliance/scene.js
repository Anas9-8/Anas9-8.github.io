// Going home from hospital: patient files, the fixed checklist, 100 lamps for 100 decision trees, the list and the telephone.
import { createMotion, loadEquipment, screen } from '../assets/kit.js';
import { inRoom } from '../assets/lab.js';
import { lang, t } from '../assets/site.js';
import { STEPS } from './followup.js';

// where the camera stands, where it looks, and how many metres (width, height) have to be visible
export const CAMERAS = [
  [[0.5, 1.66, 2.6], [0.25, 1.42, -0.4], [3.5, 1.75], 50], [[-1.02, 1.62, 0.86], [-1.02, 0.94, 0.1], [0.34, 0.5]], [[-0.67, 1.52, 0.42], [-0.68, 0.905, 0.1], [0.27, 0.325]],
  [[-0.24, 1.22, 0.6], [-0.24, 1.135, -0.12], [0.42, 0.45]], [[0.35, 1.29, 0.6], [0.32, 1.24, -0.16], [0.7, 0.43]], [[0.88, 1.5, 0.62], [0.87, 0.96, 0.02], [0.4, 0.34]]];
const FONT = 'Archivo, system-ui, sans-serif', word = (pair) => pair[lang() === 'de' ? 0 : 1];
const num = (n) => n.toLocaleString(lang() === 'de' ? 'de-DE' : 'en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function put(c, s, x, y, size, { bold, color = '#1a2233', max, align = 'left' } = {}) { c.font = `${bold ? 700 : 400} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = align; c.fillText(s, x, y, max); }
function wrap(c, s, x, y, width, size, line, o) { c.font = `${o?.bold ? 700 : 400} ${size}px ${FONT}`; let row = ''; for (const w of s.split(' ')) { if (row && c.measureText(`${row} ${w}`).width > width) { put(c, row, x, y, size, o); y += line; row = w; } else row = row ? `${row} ${w}` : w; } put(c, row, x, y, size, o); return y + line; }
const clean = (canvas, color) => { const c = canvas.getContext('2d'); c.fillStyle = color; c.fillRect(0, 0, canvas.width, canvas.height); return c; };

function drawLabel(canvas, p, chosen) { const c = clean(canvas, chosen ? '#ffe08a' : '#f7f6f1'); put(c, word(p.name), 24, 98, 78, { bold: true }); put(c, `${p.age} ${t('Jahre', 'years')}`, canvas.width - 24, 94, 58, { align: 'right', color: '#3a465a' }); }

/** The required steps on paper. shown: how many of the five lines are filled in already. */
function drawDuties(canvas, w, shown = 5) {
  const c = clean(canvas, '#f7f6f1'), W = canvas.width; put(c, t('Vor der Entlassung', 'Before going home'), 36, 92, 74, { bold: true, max: W - 72 }); put(c, `${word(w.person.name)}, ${t('erfundene Person', 'invented person')}`, 36, 146, 38, { color: '#4a5366' });
  Object.entries(STEPS).forEach(([id, [de, en, source]], i) => {
    const y = 184 + i * 164, need = w.steps.includes(id), done = i < shown; c.strokeStyle = '#6c7688'; c.lineWidth = 5; c.strokeRect(36, y, 64, 64);
    if (done && need) { c.strokeStyle = '#137a50'; c.lineWidth = 11; c.beginPath(); c.moveTo(46, y + 32); c.lineTo(64, y + 54); c.lineTo(104, y - 8); c.stroke(); }
    const color = done && !need ? '#98a0ae' : '#1a2233', end = wrap(c, t(de, en), 126, y + 42, W - 146, 47, 51, { bold: need, color }); put(c, done && !need ? t('hier nicht nötig', 'not needed here') : `${t('Rahmenvertrag', 'Agreement')} ${source}`, 126, end - 8, 34, { color: '#4a5366' });
  });
  c.fillStyle = '#e6ecff'; c.fillRect(0, canvas.height - 116, W, 116); put(c, t('Der Computer ändert hier nichts.', 'The computer changes nothing here.'), 36, canvas.height - 44, 45, { bold: true, color: '#26337f', max: W - 72 });
}

function drawBoard(canvas, w, lit = 1) { const c = clean(canvas, '#0c151f'); put(c, t('100 Bäume stimmen ab', '100 trees vote'), 26, 78, 50, { bold: true, color: '#eaf2f7' }); put(c, lit < 1 ? '…' : num(w.score), canvas.width - 26, 88, 82, { bold: true, color: '#ffd27a', align: 'right' }); }

/** The list for today. shown: the calls appear one after the other. */
function drawList(canvas, w, shown = 6) {
  const c = clean(canvas, '#0c151f'), W = canvas.width; c.fillStyle = '#132231'; c.fillRect(0, 0, W, 84); put(c, t('Wen rufen wir zuerst an?', 'Whom do we call first?'), 36, 57, 42, { bold: true, color: '#eaf2f7' }); put(c, t(`${w.capacity} Anrufe möglich`, `${w.capacity} calls possible`), W - 36, 56, 32, { color: '#9db2c0', align: 'right' });
  w.list.forEach(({ p, score, call, decision }, i) => {
    const y = 102 + i * 100, on = i < shown; c.fillStyle = p.id === w.person.id ? '#24425a' : '#14222f'; c.beginPath(); c.roundRect(24, y, W - 48, 90, 12); c.fill(); if (!on) return;
    put(c, `${i + 1}`, 52, y + 60, 40, { bold: true, color: '#9db2c0' }); put(c, word(p.name), 106, y + 60, 42, { bold: true, color: '#fff' }); c.fillStyle = '#26384a'; c.fillRect(300, y + 30, 380, 30); c.fillStyle = '#ffb84d'; c.fillRect(300, y + 30, 380 * score, 30); put(c, num(score), 704, y + 58, 34, { color: '#ffd27a' });
    const [text, color] = decision === 'called' ? [t('angerufen', 'called'), '#8be3b4'] : decision === 'skipped' ? [t('nicht nötig, begründet', 'not needed, reason noted'), '#9db2c0'] : call ? [t('Anruf anbieten', 'Offer a call'), '#8be3b4'] : [t('kein freier Anruf', 'no call left'), '#7f93a3']; put(c, text, W - 50, y + 58, 34, { bold: true, color, align: 'right', max: 420 });
  });
}
function drawPhone(canvas, w, ringing) { const c = clean(canvas, ringing ? '#c9f2df' : '#cfd9d6'); put(c, ringing ? word(w.person.name) : t('Bereit', 'Ready'), 24, 92, 66, { bold: true, color: '#10231d', max: canvas.width - 48 }); if (ringing) put(c, t('Wie geht es zu Hause?', 'How are things at home?'), 24, 158, 42, { color: '#10231d', max: canvas.width - 48 }); }

export async function createClinicScene(lab, count) {
  const { T } = lab, part = await loadEquipment(lab, 'klinik.glb'), m = createMotion(lab), display = (name, w, h, paper) => screen(lab, part(`screen_${name}`), w, h, { paper });
  const files = Array.from({ length: count }, (_, k) => ({ part: part(`file${k}`), label: display(`file${k}`, 640, 176, true) }));
  files.forEach((f, k) => { f.part.attach(part(`screen_file${k}`)); f.home = f.part.position.clone(); });
  const duties = display('duties', 800, 1132, true), board = display('board', 792, 120), list = display('list', 1272, 720), phone = display('phone', 480, 216), handset = part('handset'), handsetHome = handset.position.clone();
  // one lamp per tree: green means "will stay at home", red means "will come back"
  const lamps = new T.InstancedMesh(new T.SphereGeometry(0.0105, 20, 14), new T.MeshBasicMaterial({ toneMapped: false }), 100), place = new T.Matrix4(), color = new T.Color(), low = new T.Color('#1fb57a'), mid = new T.Color('#ffc14a'), high = new T.Color('#ff4d3a'), dark = new T.Color('#1b252c');
  for (let i = 0; i < 100; i++) lamps.setMatrixAt(i, place.makeScale(1, 1, 0.55).setPosition(-0.24 - 0.135 + (i % 10) * 0.03, 0.9 + 0.34 - Math.floor(i / 10) * 0.0305, -0.1035)); lab.equipment.add(lamps);
   // digits on the telephone keys
  const pad = document.createElement('canvas'); pad.width = 312; pad.height = 336; [...'123456789*0#'].forEach((s, i) => put(pad.getContext('2d'), s, 52 + (i % 3) * 104, 58 + Math.floor(i / 3) * 84, 46, { bold: true, align: 'center' }));
  const map = new T.CanvasTexture(pad); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; const digits = new T.Mesh(new T.PlaneGeometry(0.078, 0.084), inRoom(new T.MeshStandardMaterial({ map, transparent: true, roughness: 0.6 }))); digits.rotation.x = 0.34 - Math.PI / 2; digits.position.set(0.894, 0.9468, 0.0585); lab.equipment.add(digits);
  const light = (w, n = 100) => { for (let i = 0; i < 100; i++) { const v = w.votes[i]; lamps.setColorAt(i, i >= n ? dark : v < 0.5 ? color.lerpColors(low, mid, v * 2) : color.lerpColors(mid, high, v * 2 - 1)); } lamps.instanceColor.needsUpdate = true; };
  const show = (s, draw, ...a) => { draw(s.canvas, ...a); s.update(); }, index = (w) => Math.max(0, w.people.findIndex((p) => p.id === w.person.id));
  const out = (f) => [f.home.x + 0.02, f.home.y + 0.045, f.home.z + 0.05];
  function rest(w) {
    files.forEach((f, k) => { const mine = k === index(w); show(f.label, drawLabel, w.people[k], mine); f.part.position.set(...(mine ? out(f) : f.home.toArray())); });
    show(duties, drawDuties, w); show(board, drawBoard, w); light(w); show(list, drawList, w); handset.position.copy(handsetHome); show(phone, drawPhone, w, false);
  }
  return {
    paint: rest,
    show: (i, w) => m.play(async () => {
      rest(w); const mine = files[index(w)];
      if (i === 1) { mine.part.position.copy(mine.home); await m.wait(1); await m.move(mine.part, out(mine), 0.9, 0.05); }
      if (i === 2) { show(duties, drawDuties, w, 0); await m.wait(1.2); for (let k = 1; k <= 5; k++) { show(duties, drawDuties, w, k); await m.wait(0.55); } }
      if (i === 3) { show(board, drawBoard, w, 0); light(w, 0); await m.wait(1); await m.tween(2.6, (_, x) => light(w, Math.floor(x * 100))); light(w); show(board, drawBoard, w); }
      if (i === 4) { show(list, drawList, w, 0); await m.wait(1); for (let k = 1; k <= 6; k++) { show(list, drawList, w, k); await m.wait(0.4); } }
      if (i === 5) { await m.wait(0.8); if (w.mine.decision === 'called') { show(phone, drawPhone, w, true); await m.move(handset, [handsetHome.x, handsetHome.y + 0.16, handsetHome.z + 0.03], 0.9); } }
    }),
  };
}
