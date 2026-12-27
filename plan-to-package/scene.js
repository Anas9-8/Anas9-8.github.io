// The way of research data: the plan, the folder, ten rules, one question, the box with its label, the FAIR report.
import { createMotion, loadEquipment, screen } from '../assets/kit.js';
import { lang, t } from '../assets/site.js';
import { fair, question } from './pruefen.js';

// where the camera stands, where it looks, and how many metres (width, height) have to be visible
const MONITOR = [[0.09, 1.31, 0.66], [0.06, 1.235, -0.17], [0.78, 0.5]];
export const CAMERAS = [[[0.35, 1.66, 2.7], [0.02, 1.4, -0.4], [3.7, 1.8], 50], [[-1.2, 1.5, 0.5], [-1.28, 0.91, 0.05], [0.36, 0.35]], [[-0.68, 1.24, 0.7], [-0.68, 1.035, -0.08], [0.4, 0.27]], MONITOR, MONITOR, [[1.02, 1.36, 0.95], [0.98, 1.03, 0.1], [0.62, 0.42]], MONITOR];
const FONT = 'Archivo, system-ui, sans-serif', GOOD = '#14573f', BAD = '#8a2a1f', ASK = '#7a5200';

function put(c, s, x, y, size, { bold, color = '#1a2233', max, align = 'left' } = {}) { c.font = `${bold ? 700 : 400} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = align; c.fillText(s, x, y, max); }
/** Writes text with line breaks, at most `most` lines, and returns the next free line. */
function wrap(c, text, x, y, width, size, step, options = {}, most = 9) {
  c.font = `${options.bold ? 700 : 400} ${size}px ${FONT}`; const rows = ['']; for (const word of String(text).split(' ')) { const now = rows.at(-1); if (now && c.measureText(`${now} ${word}`).width > width) rows.push(word); else rows[rows.length - 1] = now ? `${now} ${word}` : word; }
  rows.slice(0, most).forEach((row, i) => put(c, i === most - 1 && rows.length > most ? `${row} …` : row, x, y + i * step, size, { ...options, max: width })); return y + Math.min(rows.length, most) * step;
}
const clean = (canvas, color) => { const c = canvas.getContext('2d'); c.fillStyle = color; c.fillRect(0, 0, canvas.width, canvas.height); return c; };
const field = (c, x, y, w, h, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, 14); c.fill(); };
const head = (canvas, title, note) => { const c = clean(canvas, '#0b1714'), W = canvas.width; c.fillStyle = '#123229'; c.fillRect(0, 0, W, 88); put(c, title, 34, 60, 46, { bold: true, color: '#eaf7f1', max: note ? W * 0.62 : W - 68 }); if (note) put(c, note, W - 34, 58, 32, { color: '#a5cdbd', align: 'right', max: W * 0.3 }); return c; };
export const setTitle = (d) => (lang() === 'de' ? d.title_de ?? d.title : d.title);
const SHORT = { 'text/csv': 'CSV', 'image/png': 'PNG', 'image/tiff': 'TIFF', 'application/json': 'JSON' };

/** The plan on paper: what was promised. */
function drawPlan(canvas, w) {
  const c = clean(canvas, '#fbfaf4'), W = canvas.width, { dmp } = w.plan; c.fillStyle = '#0f7a5b'; c.fillRect(0, 0, W, 18); put(c, t('Datenplan', 'Data plan'), 50, 104, 66, { bold: true }); put(c, t('Das ist versprochen:', 'This is promised:'), 50, 160, 36, { color: '#4a5366' });
  let y = 236; for (const d of dmp.dataset.slice(0, 3)) { c.strokeStyle = '#0f7a5b'; c.lineWidth = 5; c.strokeRect(50, y - 34, 38, 38); y = wrap(c, setTitle(d), 108, y, W - 150, 42, 48, { bold: true }, 2); put(c, `${t('Format', 'Format')}: ${(d.distribution?.[0]?.format ?? []).map((f) => SHORT[f] ?? f).join(', ')}`, 108, y - 2, 34, { color: '#4a5366', max: W - 150 }); y += 68; }
  const dist = dmp.dataset[0]?.distribution?.[0] ?? {}, rows = [[t('Lizenz', 'Licence'), dist.license?.[0] ? 'CC-BY-4.0' : ''], [t('Person', 'Person'), dmp.contact.name], [t('Archiv', 'Repository'), dist.host?.title]]; if (w.licence) rows[0][1] = w.licence;
  y = Math.max(y + 10, 640); for (const [name, value] of rows) { c.fillStyle = '#d9dfdc'; c.fillRect(50, y - 58, W - 100, 3); put(c, name, 50, y, 36, { color: '#4a5366' }); put(c, value || t('fehlt', 'missing'), 240, y, 42, { bold: true, max: W - 290, color: value ? '#1a2233' : '#a3231b' }); y += 84; }
}
/** The folder: every file with its size. */
function drawFolder(canvas, w, shown = 99) {
  const c = clean(canvas, '#f4f7f6'), W = canvas.width; c.fillStyle = '#123229'; c.fillRect(0, 0, W, 96); put(c, t('Der Ordner', 'The folder'), 34, 65, 50, { bold: true, color: '#fff' }); put(c, `${w.files.length} ${t('Dateien', 'files')}`, W - 34, 64, 38, { color: '#a5cdbd', align: 'right' });
  const list = w.files.slice(0, 8), high = Math.min(110, (canvas.height - 120) / list.length); list.forEach((f, i) => { if (i >= shown) return; const y = 108 + i * high; field(c, 24, y, W - 48, high - 10, '#fff'); const size = Math.min(44, high * 0.46); put(c, f.path, 56, y + high * 0.58, size, { bold: true, max: W * 0.7 }); put(c, f.size > 9999 ? `${Math.round(f.size / 1024)} KB` : `${f.size} B`, W - 54, y + high * 0.58, size * 0.85, { color: '#4a5366', align: 'right' }); });
}
/** Ten rules, two columns, large. */
function drawRules(canvas, w, shown = 10) {
  const open = w.results.filter((r) => !r.ok).length, c = head(canvas, t('Plan und Ordner im Vergleich', 'Plan and folder compared'), shown < 10 ? '' : open ? `${open} ${t('offen', 'open')}` : t('alles passt', 'all fine')), W = canvas.width, wide = (W - 60) / 2, high = (canvas.height - 108) / 5;
  w.results.forEach((r, i) => { const x = 24 + (i % 2) * (wide + 12), y = 102 + Math.floor(i / 2) * high, off = i >= shown; field(c, x, y, wide, high - 12, off ? '#172b25' : r.ok ? GOOD : r.ask ? ASK : BAD); put(c, off ? '·' : r.ok ? '✓' : r.ask ? '?' : '✕', x + 44, y + high / 2 + 12, 56, { bold: true, color: '#fff', align: 'center' }); wrap(c, t(r.de, r.en), x + 86, y + (r.de.length > 25 ? high / 2 - 12 : high / 2 + 8), wide - 100, 39, 44, { bold: true, color: off ? '#7f9c91' : '#fff' }, 2); });
}
/** One question, or what has to change in the files. */
function drawQuestion(canvas, w) {
  const q = question(w.results), stop = w.results.filter((r) => !r.ok && !r.ask), W = canvas.width, H = canvas.height;
  if (stop.length) { const c = head(canvas, t('Stopp: Das muss am Ordner geändert werden', 'Stop: the folder has to change')); let y = 116; for (const r of stop.slice(0, 4)) { field(c, 24, y, W - 48, 138, BAD); put(c, t(r.de, r.en), 52, y + 48, 40, { bold: true, color: '#fff', max: W - 110 }); wrap(c, t(r.why.de, r.why.en), 52, y + 92, W - 110, 31, 36, { color: '#ffe1db' }, 2); y += 150; } return; }
  const c = head(canvas, q ? t('Eine Frage an die Forscherin', 'A question for the researcher') : t('Keine Frage offen', 'No open question'));
  if (!q) { put(c, '✓', W / 2, 380, 220, { bold: true, color: '#5df0bf', align: 'center' }); put(c, t('Alles ist gesagt', 'Everything is said'), W / 2, 520, 66, { bold: true, color: '#fff', align: 'center' }); return; }
  field(c, 40, 130, W - 80, H - 290, ASK); wrap(c, t(q.de, q.en), 84, 220, W - 168, 60, 74, { bold: true, color: '#fff' }, 4); put(c, t('Das Programm rät nicht.', 'The program does not guess.'), 44, H - 70, 46, { bold: true, color: '#ffd27a' });
}
/** The label on the box. */
function drawLabel(canvas, w, printed = true) {
  const c = clean(canvas, w.done && printed ? '#fdfdfb' : '#e9e4d6'), W = canvas.width, H = canvas.height; if (!w.done || !printed) { put(c, w.done ? '…' : t('Noch kein Etikett', 'No label yet'), W / 2, H * 0.47, 78, { bold: true, align: 'center', color: '#8a3b00', max: W - 60 }); if (!w.done) put(c, `${w.results.filter((r) => !r.ok).length} ${t('Punkte sind offen', 'points are open')}`, W / 2, H * 0.72, 54, { align: 'center', color: '#5b5240' }); return; }
  c.fillStyle = '#0f7a5b'; c.fillRect(0, 0, W, 104); put(c, 'RO-Crate', 34, 76, 72, { bold: true, color: '#fff' }); put(c, t('Paket mit Etikett', 'package with label'), W - 34, 72, 40, { color: '#d7f5e8', align: 'right' });
  wrap(c, w.plan.dmp.title, 34, 176, W - 68, 50, 56, { bold: true }, 2); put(c, `${w.files.length} ${t('Dateien mit Prüfsumme', 'files with checksum')}`, 34, 312, 46); put(c, `${w.licence}  ·  ${w.plan.dmp.contact.name}`, 34, 376, 46, { max: W - 68 }); put(c, 'ro-crate-metadata.json', 34, 440, 40, { color: '#0f6a50', bold: true });
}
const FAIR = { F: ['Findable', 'auffindbar', 'can be found'], A: ['Accessible', 'zugänglich', 'can be opened'], I: ['Interoperable', 'verträglich', 'fits other programs'], R: ['Reusable', 'wiederverwendbar', 'can be used again'] };
function drawFair(canvas, w, shown = 4) {
  const c = head(canvas, t('FAIR-Bericht', 'FAIR report'), t('mit Gründen', 'with reasons')), W = canvas.width, high = (canvas.height - 108) / 4;
  fair(w.results).forEach((f, i) => { if (i >= shown) return; const y = 102 + i * high, bad = f.rules.filter((r) => !r.ok), reason = (bad[0] ?? f.rules[0]); field(c, 24, y, W - 48, high - 12, f.ok ? GOOD : ASK); put(c, f.letter, 84, y + high / 2 + 32, 108, { bold: true, color: '#fff', align: 'center' }); put(c, `${FAIR[f.letter][0]}: ${t(FAIR[f.letter][1], FAIR[f.letter][2])}`, 150, y + 58, 46, { bold: true, color: '#fff', max: W - 360 }); wrap(c, t(reason.why.de, reason.why.en), 150, y + 102, W - 340, 32, 35, { color: '#e6f6ef' }, 1); put(c, `${f.done}/${f.all}`, W - 56, y + high / 2 + 20, 68, { bold: true, color: '#fff', align: 'right' }); });
}

export async function createArchiveScene(lab) {
  const { T } = lab, part = await loadEquipment(lab, 'plan.glb'), m = createMotion(lab), display = (name, w, h, paper = false) => screen(lab, part(`screen_${name}`), w, h, { paper });
  const plan = display('plan', 640, 906, true), folder = display('laptop', 1180, 740), check = display('check', 1280, 720), label = display('label', 960, 480, true), lid = part('lid'), stamp = part('stamp'), closed = lid.position.clone(), rest0 = stamp.position.clone();
  const OPEN = [closed.x + 0.02, closed.y + 0.02, closed.z - 0.24], tilt = -1.15, box = [0.98, 1.12, 0], show = (s, draw, ...a) => { draw(s.canvas, ...a); s.update(); };
  const lidAt = (k) => { lid.position.set(closed.x + (OPEN[0] - closed.x) * k, closed.y + Math.sin(Math.PI * k) * 0.09 + (OPEN[1] - closed.y) * k, closed.z + (OPEN[2] - closed.z) * k); lid.rotation.x = tilt * k; };
  // the files as sheets of paper that fly from the laptop into the box
  const sheets = Array.from({ length: 6 }, () => { const canvas = Object.assign(document.createElement('canvas'), { width: 420, height: 300 }), map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; const mesh = new T.Mesh(new T.PlaneGeometry(0.2, 0.143), new T.MeshStandardMaterial({ map, roughness: 0.8, side: T.DoubleSide })); mesh.castShadow = true; mesh.visible = false; lab.equipment.add(mesh); return { canvas, map, mesh }; });
  function name(s, f) { const c = clean(s.canvas, '#fdfdfb'); c.fillStyle = f.kind === 'png' ? '#2b6cb0' : f.text != null ? '#8a5a00' : '#0f7a5b'; c.fillRect(0, 0, 420, 74); put(c, (f.kind || '?').toUpperCase(), 26, 55, 50, { bold: true, color: '#fff' }); wrap(c, f.path.split('/').pop().replaceAll('_', '_ '), 26, 138, 370, 42, 50, { bold: true }, 3); s.map.needsUpdate = true; }
  function rest(i, w) {
    show(plan, drawPlan, w); show(folder, drawFolder, w); if (i === 4) show(check, drawQuestion, w); else if (i === 6) show(check, drawFair, w); else show(check, drawRules, w); show(label, drawLabel, w);
    for (const s of sheets) s.mesh.visible = false; stamp.position.copy(rest0); lidAt(w.done && i >= 5 ? 0 : 1);
  }
  return {
    paint: (w) => rest(Number(document.querySelector('#lab').dataset.station ?? 0), w),
    show: (i, w) => m.play(async () => {
      rest(i, w);
      if (i === 2) { show(folder, drawFolder, w, 0); await m.wait(0.9); for (let k = 1; k <= Math.min(8, w.files.length); k++) { show(folder, drawFolder, w, k); await m.wait(0.28); } }
      if (i === 3) { show(check, drawRules, w, 0); await m.wait(1); for (let k = 1; k <= 10; k++) { show(check, drawRules, w, k); await m.wait(0.3); } }
      if (i === 5) {
        lidAt(1); show(label, drawLabel, w, !w.done); await m.wait(0.8); const list = w.files.slice(0, w.done ? sheets.length : 2);
        for (const [k, f] of list.entries()) { const s = sheets[k]; name(s, f); s.mesh.visible = true; s.mesh.rotation.set(-0.25, 0, 0); s.mesh.scale.setScalar(0.4); s.mesh.position.set(0.62, 1.18, 0.1); await m.tween(0.75, (e) => { s.mesh.position.set(0.62 + (box[0] - 0.62) * e, 1.18 + Math.sin(Math.PI * e) * 0.1 + 0.03 * e, 0.1 - 0.1 * e); s.mesh.scale.setScalar(0.4 + 0.6 * e); }); await m.wait(0.25); if (!w.done) break; await m.tween(0.45, (e) => { s.mesh.position.y = 1.21 - 0.25 * e; s.mesh.scale.setScalar(1 - 0.12 * e); }); s.mesh.visible = false; }
        if (w.done) { await m.tween(1, (e) => lidAt(1 - e)); await m.wait(0.3); show(label, drawLabel, w); }
      }
      if (i === 6) { show(check, drawFair, w, 0); await m.wait(0.8); for (let k = 1; k <= 4; k++) { show(check, drawFair, w, k); await m.wait(0.55); } }
    }),
  };
}
