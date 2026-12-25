// The office where invoices arrive: mailbox, robot, nine rules, two trays, telephone. It only shows; the verdict comes from regeln.js.
import { createMotion, loadEquipment, screen } from '../assets/kit.js';
import { lang, t } from '../assets/site.js';
import { REGELN } from './regeln.js';

// where the camera stands, where it looks, and how many metres (width, height) have to be visible
const MONITOR = [[0.17, 1.3, 0.62], [0.14, 1.245, -0.17], [0.7, 0.42]], PERSON = [[1.2, 1.42, 0.8], [1.2, 0.97, 0.02], [0.66, 0.38]];
export const cameras = (w) => [
  [[0.5, 1.66, 2.6], [0.25, 1.42, -0.4], [3.5, 1.75], 50], [[-0.98, 1.24, 0.7], [-0.98, 1.035, -0.08], [0.4, 0.27]], [[-0.5, 1.3, 0.85], [-0.47, 1.08, 0.02], [0.56, 0.4]],
  MONITOR, [[0.9, 1.5, 0.9], [0.87, 0.96, 0.03], [0.8, 0.42]], w?.ok ? MONITOR : PERSON];

const FONT = 'Archivo, system-ui, sans-serif', PAPER = [0.21, 0.297];
export const euro = (text) => (Number.isFinite(Number(text)) && text !== '' ? Number(text).toLocaleString(lang() === 'de' ? 'de-DE' : 'en-GB', { style: 'currency', currency: 'EUR' }) : text);
export const datum = (iso) => (/^\d{4}-\d\d-\d\d$/.test(iso) ? iso.split('-').reverse().join('.') : iso);
export const grund = (g) => (lang() === 'de' ? g.de : g.en);

function put(c, text, x, y, size, { bold, color = '#1a2233', max, align = 'left', font = FONT } = {}) {
  c.font = `${bold ? 700 : 400} ${size}px ${font}`; c.fillStyle = color; c.textAlign = align; c.fillText(text, x, y, max);
}
/** Writes text with line breaks and returns the next free line. */
function wrap(c, text, x, y, width, size, step, options) {
  c.font = `${options?.bold ? 700 : 400} ${size}px ${FONT}`; let row = '';
  for (const word of text.split(' ')) {
    if (row && c.measureText(`${row} ${word}`).width > width) { put(c, row, x, y, size, options); y += step; row = word; } else row = row ? `${row} ${word}` : word;
  }
  put(c, row, x, y, size, options); return y + step;
}
function clean(canvas, color) { const c = canvas.getContext('2d'); c.fillStyle = color; c.fillRect(0, 0, canvas.width, canvas.height); return c; }

/** The invoice as people would like to see it. The real file is only text. */
function drawSheet(canvas, w, checked) {
  const c = clean(canvas, '#fbfaf6'), W = canvas.width, f = w.felder;
  if (!f) {
    put(c, t('Die Datei bricht ab', 'The file breaks off'), 60, 150, 56, { bold: true, color: '#a3231b', max: W - 120 }); c.font = '26px monospace'; c.fillStyle = '#5b6478';
    w.xml.split('\n').slice(-22).forEach((line, i) => c.fillText(line.trimEnd().slice(0, 52), 60, 230 + i * 36)); return;
  }
  const colour = { DE123456709: '#1f5fa8', DE223344507: '#b3472a', DE334455600: '#0f7a68', DE445566700: '#7a4fa0' }[f['USt-IdNr']] ?? '#444b57';
  c.fillStyle = colour; c.fillRect(0, 0, W, 20); c.beginPath(); c.arc(104, 122, 46, 0, 7); c.fill(); put(c, f.Verkäufer.slice(0, 1), 104, 141, 56, { bold: true, color: '#fff', align: 'center' });
  put(c, f.Verkäufer, 172, 116, 38, { bold: true, max: W - 220 }); put(c, `${f['Anschrift Verkäufer']}, ${f['USt-IdNr']}`, 172, 158, 25, { color: '#5b6478', max: W - 220 });
  const box = (name, value, x, y, width, size = 36) => {
    const bad = checked && w.falsch.has(name); if (bad) { c.fillStyle = '#fde2dd'; c.strokeStyle = '#c22c20'; c.lineWidth = 6; c.beginPath(); c.roundRect(x - 14, y - size - 32, width + 28, size + 52, 10); c.fill(); c.stroke(); }
    put(c, t(name, EN[name] ?? name), x, y - size - 1, 28, { color: '#4a5366', max: width }); put(c, value || '–', x, y, size, { bold: true, max: width, color: bad ? '#a3231b' : '#1a2233' });
  };
  put(c, t('Rechnung', 'Invoice'), 58, 262, 58, { bold: true });
  box('Rechnungs-Nr', f['Rechnungs-Nr'], 58, 356, 320); box('Rechnungsdatum', datum(f.Rechnungsdatum), 420, 356, 320); box('Empfänger', f.Empfänger, 58, 462, 320); box('Bestell-Nr', f['Bestell-Nr'], 420, 462, 320);
  box('Leistung', `${f.Menge} × ${f.Leistung}`, 58, 568, 320); box('Leistungsdatum', datum(f.Leistungsdatum), 420, 568, 320);
  c.fillStyle = '#d5d9e0'; c.fillRect(58, 612, W - 116, 3);
  box('Netto', euro(f.Netto), 420, 700, 320); box('Steuer', `${euro(f.Steuer)}  (${f.Steuersatz} %)`, 420, 796, 320); box('Brutto', euro(f.Brutto), 420, 900, 320, 52);
  c.fillStyle = '#d5d9e0'; c.fillRect(58, 942, W - 116, 3); box('IBAN', f.IBAN.replace(/(.{4})/g, '$1 ').trim(), 58, 1032, W - 116, 38);
  put(c, `${t('Fragen? Telefon', 'Questions? Telephone')} ${w.telefonRechnung}`, 58, 1098, 30, { color: '#4a5366' });
}
export const EN = { 'Rechnungs-Nr': 'Invoice number', Rechnungsdatum: 'Invoice date', Leistungsdatum: 'Delivery date', Verkäufer: 'Supplier', 'Anschrift Verkäufer': 'Address of supplier', 'USt-IdNr': 'VAT number', Empfänger: 'Addressed to',
  'Anschrift Empfänger': 'Address of customer', Leistung: 'Goods', Menge: 'Quantity', Netto: 'Net', Steuersatz: 'Tax rate', Steuer: 'Tax', Brutto: 'Total', 'Bestell-Nr': 'Order number', Fällig: 'Due' };

/** The mailbox: on the left all invoices, on the right the chosen file as it really is. */
function drawMail(canvas, w) {
  const c = clean(canvas, '#f4f6f8'), W = canvas.width, H = canvas.height, left = 520; c.fillStyle = '#12263a'; c.fillRect(0, 0, W, 78);
  put(c, t('Posteingang: Rechnungen', 'Inbox: invoices'), 32, 53, 36, { bold: true, color: '#fff' }); put(c, w.datei, W - 32, 52, 28, { color: '#a9c3d6', align: 'right', max: 520 });
  w.alle.forEach((r, i) => {
    const y = 88 + i * 58, on = i === w.nummer; c.fillStyle = on ? '#cfe6ff' : i % 2 ? '#fff' : '#f9fafb'; c.fillRect(0, y, left, 58);
    if (on) { c.fillStyle = '#1769c2'; c.fillRect(0, y, 10, 58); }
    put(c, r.felder?.Verkäufer ?? r.datei, 30, y + 38, 27, { bold: on, max: 330 }); put(c, r.felder ? euro(r.felder.Brutto) : '?', left - 20, y + 38, 27, { align: 'right', bold: on });
  });
  c.fillStyle = '#0e1822'; c.fillRect(left, 78, W - left, H - 78); c.save(); c.beginPath(); c.rect(left, 78, W - left - 10, H - 78); c.clip();
  const lines = w.xml.split('\n').filter((l) => /<cbc:(ID|IssueDate|DueDate|RegistrationName|CompanyID|ActualDeliveryDate|TaxExclusiveAmount|TaxInclusiveAmount|Name|StreetName)[ >]|PayeeFinancialAccount/.test(l)).map((l) => l.trim()).slice(0, 17);
  lines.forEach((line, i) => {
    const [, open, value, close] = line.match(/^((?:<[^>]*>)+)([^<]*)(.*)$/) ?? [null, line, '', '']; c.font = '24px Consolas, monospace'; c.textAlign = 'left'; let x = left + 26; const y = 124 + i * 40;
    for (const [part, colour] of [[open.replace(/ [^>]*/g, ''), '#6fa8d8'], [value, '#ffe08a'], [close, '#6fa8d8']]) { c.fillStyle = colour; c.fillText(part, x, y); x += c.measureText(part).width; }
  });
  c.restore();
}

function head(canvas, title, note) {
  const c = clean(canvas, '#0c151f'), W = canvas.width; c.fillStyle = '#142536'; c.fillRect(0, 0, W, 84); put(c, title, 34, 57, 42, { bold: true, color: '#eaf2f7' }); put(c, note, W - 34, 55, 28, { color: '#9db2c0', align: 'right', max: 460 }); return c;
}
/** Nine rules, one after the other. */
function drawRules(canvas, w, shown = 9) {
  const c = head(canvas, t('Neun Regeln', 'Nine rules'), w.datei), W = canvas.width, H = canvas.height, broken = new Set(w.gruende.map((g) => g.regel)), dead = !w.felder, width = (W - 72) / 3;
  REGELN.forEach(([de, en], i) => {
    const x = 34 + (i % 3) * (width + 2), y = 104 + Math.floor(i / 3) * 128, done = i < shown, bad = dead ? i === 0 : broken.has(i + 1), off = !done || (dead && i > 0);
    c.fillStyle = off ? '#1a2a39' : bad ? '#8a2a1f' : '#14573f'; c.beginPath(); c.roundRect(x, y, width - 10, 116, 14); c.fill();
    put(c, off ? '·' : bad ? '✕' : '✓', x + 40, y + 74, 50, { bold: true, color: '#fff', align: 'center' });
    wrap(c, dead && i === 0 ? t('Datei ist lesbar', 'File can be read') : t(de, en), x + 76, y + 50, width - 100, 32, 38, { bold: true, color: off ? '#7f93a3' : '#fff' });
  });
  if (shown < 9) return; const top = 104 + 3 * 128 + 6; c.fillStyle = w.ok ? '#1d7a4c' : '#9a5a00'; c.fillRect(0, top, W, H - top);
  put(c, w.ok ? t('Darf gebucht werden', 'May be booked') : t('Ein Mensch muss hinsehen', 'A person has to look'), 34, top + 66, 54, { bold: true, color: '#fff', max: W - 68 });
  wrap(c, w.ok ? `${w.felder.Verkäufer}, ${euro(w.felder.Brutto)}` : w.gruende.map(grund).join(' · '), 34, top + 120, W - 68, 36, 44, { color: '#fff' });
}
/** The line for the accounting department. */
function drawBooking(canvas, w) {
  const c = head(canvas, t('Liste für die Buchhaltung', 'List for the accounting department'), 'Ergebnis.csv'), W = canvas.width, f = w.felder; let y = 158; if (!f) return;
  for (const [name, value] of [[t('Firma', 'Company'), f.Verkäufer], [t('Rechnung', 'Invoice'), f['Rechnungs-Nr']], [t('Kostenart', 'Type of cost'), w.kostenart], [t('Betrag', 'Amount'), euro(f.Brutto)], ['IBAN', f.IBAN]]) { put(c, name, 40, y, 36, { color: '#9db2c0' }); put(c, value, 330, y, 44, { bold: true, color: '#eaf2f7', max: W - 370 }); y += 78; }
  c.fillStyle = '#1d7a4c'; c.fillRect(0, canvas.height - 148, W, 148); put(c, t('✓ Bereit zum Buchen', '✓ Ready to book'), 40, canvas.height - 54, 56, { bold: true, color: '#fff' });
}
/** The face of the robot: it looks at the sheet, is content or has doubts. */
function drawFace(canvas, mood, look = 0) {
  const c = clean(canvas, '#05080c'), W = canvas.width, H = canvas.height; c.strokeStyle = c.fillStyle = { ok: '#5df0bf', ask: '#ffc04d' }[mood] ?? '#86e0ff'; c.lineWidth = 20; c.lineCap = 'round';
  for (const k of [-1, 1]) { c.beginPath(); if (mood === 'ok') { c.arc(W / 2 + k * 112, H * 0.5, 42, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); } else { c.ellipse(W / 2 + k * 112 + look * 36, H * 0.42, 30, 44, 0, 0, 7); c.fill(); } }
  c.beginPath(); if (mood === 'ok') c.arc(W / 2, H * 0.56, 54, Math.PI * 0.2, Math.PI * 0.8); else { c.moveTo(W / 2 - 34, H * (mood === 'ask' ? 0.8 : 0.77)); c.lineTo(W / 2 + 34, H * (mood === 'ask' ? 0.74 : 0.77)); } c.stroke();
}
function drawPhone(canvas, w) {
  const c = clean(canvas, '#cfe3d2'), W = canvas.width, call = w.gruende.some((g) => g.regel === 7);
  put(c, call ? t('Nummer aus eigener Liste', 'Number from own list') : w.ok ? '' : t('Nicht bezahlen', 'Do not pay'), W / 2, 70, 38, { bold: true, align: 'center', max: W - 24, color: '#12301b' });
  put(c, call ? w.telefon : w.ok ? t('Kein Anruf nötig', 'No call needed') : t('Erst klären', 'Clarify first'), W / 2, 160, call ? 74 : 56, { bold: true, align: 'center', max: W - 24, color: '#12301b' });
}

export async function createInvoiceScene(lab) {
  const { T } = lab, part = await loadEquipment(lab, 'rechnungen.glb'), m = createMotion(lab);
  const mail = screen(lab, part('screen_laptop'), 1280, 803), monitor = screen(lab, part('screen_check'), 1272, 720), phone = screen(lab, part('screen_phone'), 480, 216), face = screen(lab, part('screen_face'), 550, 330);
  const head_ = part('robot_head'), lamp = part('lamp_robot'), handset = part('handset'), stamp = part('stamp'), home = { stamp: stamp.position.clone(), handset: handset.position.clone() }; head_.attach(part('screen_face')); head_.attach(lamp);
  // the sheet: printed on the front, plain on the back
  const canvas = Object.assign(document.createElement('canvas'), { width: 800, height: 1132 }), map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  const sheet = new T.Group(), front = new T.Mesh(new T.PlaneGeometry(...PAPER), new T.MeshStandardMaterial({ map, roughness: 0.8 })), back = new T.Mesh(new T.PlaneGeometry(...PAPER), new T.MeshStandardMaterial({ color: '#eceae2', roughness: 0.85, side: T.BackSide }));
  front.castShadow = true; front.position.z = 0.0004; const ray = new T.Mesh(new T.PlaneGeometry(0.225, 0.007), new T.MeshBasicMaterial({ color: '#8fe6ff', transparent: true, opacity: 0.9, toneMapped: false })); ray.position.z = 0.002; ray.visible = false; sheet.add(front, back, ray); lab.equipment.add(sheet);
  const glow = new T.PointLight(0xaee6ff, 0, 0.5); lab.equipment.add(glow);

  const turn = (x, y = 0) => new T.Quaternion().setFromEuler(new T.Euler(x, y, 0)), FLAT = turn(-Math.PI / 2), UP = turn(-0.12, 0.32);
  const DESK = [-0.36, 0.905, 0.28], READ = [-0.62, 1.09, 0.1], TRAY = { ok: [0.72, 0.93, 0.05], ask: [1.02, 0.93, 0.05] };
  const at = (p, q) => { sheet.position.set(...p); sheet.quaternion.copy(q); sheet.scale.setScalar(1); };
  const go = (p, q, seconds, arc = 0) => { const a = sheet.position.clone(), b = new T.Vector3(...p), r = sheet.quaternion.clone(); return m.tween(seconds, (e) => { sheet.position.lerpVectors(a, b, e); sheet.position.y += Math.sin(Math.PI * e) * arc; sheet.quaternion.slerpQuaternions(r, q, e); }); };
  const paint = (w, checked) => { drawSheet(canvas, w, checked); map.needsUpdate = true; }, show = (s, draw, ...a) => { draw(s.canvas, ...a); s.update(); };
  const light = (mood) => lamp.traverse((o) => { if (o.isMesh) { o.material.emissive = new T.Color(mood === 'ok' ? '#19e58f' : mood === 'ask' ? '#ff9a1a' : '#5cc8ff'); o.material.emissiveIntensity = mood ? 2 : 0.3; } });
  function rest(i, w) {
    const mood = i < 3 ? '' : w.ok ? 'ok' : 'ask'; ray.visible = false; glow.intensity = 0; stamp.position.copy(home.stamp); handset.position.copy(home.handset); handset.rotation.set(0, 0, 0); head_.rotation.set(0, 0, 0); sheet.visible = i !== 1;
    if (i === 2) { at(READ, UP); head_.rotation.y = -0.75; } else if (i < 4) at(DESK, FLAT); else at(TRAY[w.ok ? 'ok' : 'ask'], FLAT); paint(w, i >= 3); show(face, drawFace, mood); light(mood); show(mail, drawMail, w); show(phone, drawPhone, w); if (i === 5 && w.ok) show(monitor, drawBooking, w); else show(monitor, drawRules, w);
  }
  return {
    paint(w) { rest(Number(document.querySelector('#lab').dataset.station ?? 0), w); },
    show: (i, w) => m.play(async () => {
      rest(i, w);
      if (i === 2) {
        // the invoice comes out of the laptop, the robot looks at it from top to bottom
        at([-0.98, 1.03, -0.09], turn(-0.3)); sheet.scale.setScalar(0.3); head_.rotation.y = 0; light(''); await m.wait(0.7);
        const a = sheet.position.clone(), b = new T.Vector3(...READ), q = sheet.quaternion.clone(); await m.tween(1.6, (e) => { sheet.position.lerpVectors(a, b, e); sheet.position.z += Math.sin(Math.PI * e) * 0.1; sheet.quaternion.slerpQuaternions(q, UP, e); sheet.scale.setScalar(0.3 + 0.7 * e); head_.rotation.y = -0.75 * e; });
        ray.visible = true; glow.position.set(READ[0] + 0.06, READ[1], READ[2] + 0.14); glow.intensity = 0.12;
        await m.tween(2.6, (_, k) => { ray.position.y = 0.14 - 0.28 * k; glow.position.y = READ[1] + 0.14 - 0.28 * k; const step = Math.round(Math.sin(k * 26)); if (step !== face.look) { face.look = step; show(face, drawFace, '', step); } });
        ray.visible = false; glow.intensity = 0; show(face, drawFace, '');
      }
      if (i === 3) { paint(w, false); show(monitor, drawRules, w, 0); await m.wait(1.3); const n = w.felder ? 9 : 1; for (let k = 1; k <= n; k++) { show(monitor, drawRules, w, k === n ? 9 : k); await m.wait(0.34); } paint(w, true); }
      if (i === 4) { at(DESK, FLAT); await m.wait(0.7); await go(TRAY[w.ok ? 'ok' : 'ask'], FLAT, 1.9, 0.32); }
      if (i === 5 && w.gruende.some((g) => g.regel === 7)) { await m.wait(1); await m.move(handset, [home.handset.x + 0.02, home.handset.y + 0.16, home.handset.z + 0.06], 1.1); await m.tween(0.5, (e) => { handset.rotation.z = 0.5 * e; }); }
    }),
    /** A person approved the invoice: the stamp comes down on the sheet. */
    stamp: () => m.play(async () => { await m.wait(0.6); await m.move(stamp, [1.02, 0.045, 0.03], 0.9, 0.14); await m.wait(0.25); await m.move(stamp, home.stamp.toArray(), 0.9, 0.14); }),
  };
}
