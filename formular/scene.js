// The form machine: inbox, scanner, rule checker, two trays and the audit screen.
import { THREE, FONT, createStage, makeKit, setLamp, write } from '../assets/stage.js';
import { t } from '../assets/site.js';
import { FELDER, REGELN } from './regeln.js';

const GREEN = '#27a567', AMBER = '#f0a01e', OFF = '#8d94a8', RED = '#d23c30';
const BELT = 1.06;                                   // height of the belt surface
export const VIEWS = {
  all: { target: [0, 0.95, 0.35], from: [0.16, 0.46, 1], w: 12.6, h: 5.6 },
  inbox: { target: [-5.1, 1, 0], from: [-0.15, 0.95, 1], w: 4.4, h: 3 },
  read: { target: [-2.6, 1.3, 0.1], from: [-0.25, 0.75, 1], w: 4.6, h: 3.2 },
  check: { target: [0.35, 1.85, 0.4], from: [0.05, 0.28, 1], w: 4.4, h: 3.1 },
  decide: { target: [2.9, 0.95, 1.2], from: [0.25, 0.85, 1], w: 5.4, h: 3.8 },
  output: { target: [4.3, 1.75, -0.2], from: [0.1, 0.42, 1], w: 5.6, h: 4 },
};

export function buildMachine(kit) {
  const { mat, box, cyl, at, group, picture, lamp } = kit, root = new THREE.Group();
  root.add(at(box(14.2, 0.3, 6.2, mat.bench, 0.05), 0, 0.15, 0.4));

  // Belt with rollers, rails and legs
  root.add(at(box(8.3, 0.14, 1.62, mat.rubber, 0.07), -0.55, BELT - 0.08, 0));
  for (const z of [-0.89, 0.89]) root.add(at(box(8.5, 0.24, 0.1, mat.steel, 0.03), -0.55, BELT - 0.08, z));
  for (const x of [-4.68, 3.58]) { const r = cyl(0.12, 1.66, mat.brushed); r.rotation.x = Math.PI / 2; root.add(at(r, x, BELT - 0.08, 0)); }
  for (const x of [-4.1, -0.9, 3.05]) for (const z of [-0.82, 0.82]) root.add(at(cyl(0.06, 0.66, mat.brushed), x, 0.6, z), at(cyl(0.13, 0.05, mat.rubber), x, 0.32, z));

  const tray = (color, x, y, z) => root.add(at(group(at(box(1.5, 0.07, 1.8, color, 0.03), 0, 0, 0), at(box(0.07, 0.3, 1.8, color, 0.03), -0.75, 0.13, 0), at(box(0.07, 0.3, 1.8, color, 0.03), 0.75, 0.13, 0), at(box(1.5, 0.3, 0.07, color, 0.03), 0, 0.13, -0.87)), x, y, z));
  const stand = (x, z, h) => root.add(at(box(1.1, h, 1.3, mat.shell, 0.06), x, 0.3 + h / 2, z));
  stand(-5.75, 0, 0.62); tray(mat.blue, -5.75, 0.95, 0);
  stand(5.05, 0, 0.4); tray(mat.green, 5.05, 0.73, 0);
  stand(2.55, 2.25, 0.4); tray(mat.amber, 2.55, 0.73, 2.25);

  // Scanner: a bridge with a light bar over the belt
  const beam = lamp('#bcd7ff');
  for (const z of [-1.06, 1.06]) root.add(at(box(0.8, 1.15, 0.22, mat.shell, 0.07), -2.6, 0.87, z));
  root.add(at(box(0.95, 0.42, 2.4, mat.shell, 0.12), -2.6, 1.6, 0), at(box(0.99, 0.09, 2.42, mat.blue, 0.03), -2.6, 1.72, 0), at(box(0.12, 0.05, 1.6, beam, 0.02), -2.6, 1.375, 0));
  const ray = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.32), new THREE.MeshBasicMaterial({ color: '#9cc4ff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  ray.rotation.y = Math.PI / 2; root.add(at(ray, -2.6, 1.22, 0));

  // Checker: a housing with nine lamps, one for each rule
  for (const z of [-1.1, 1.1]) root.add(at(box(2.9, 0.98, 0.2, mat.shell, 0.06), 0.35, 0.79, z));
  root.add(at(box(3.1, 1.5, 2.44, mat.shell, 0.14), 0.35, 2.18, 0), at(box(3.14, 0.1, 2.48, mat.blue, 0.03), 0.35, 1.52, 0));
  const board = picture(2.76, 1.2, 1104, 480, (c, w, h) => {
    c.fillStyle = '#20263f'; c.fillRect(0, 0, w, h);
    REGELN.forEach(([de, en], i) => {
      const x = 84 + (i % 3) * 356, y = 82 + Math.floor(i / 3) * 154, words = t(de, en).replace(' €', '\u00a0€').split(' '), cut = words.length > 2 ? Math.ceil(words.length / 2) : words.length;
      write(c, words.slice(0, cut).join(' '), x, y + (words.length > 2 ? 2 : 11), 262, `650 33px ${FONT}`, '#f2f4fb');
      write(c, words.slice(cut).join(' '), x, y + 40, 262, `650 33px ${FONT}`, '#f2f4fb');
    });
  });
  root.add(at(board, 0.35, 2.2, 1.225));
  const lamps = REGELN.map((_, i) => {
    const m = lamp(OFF), b = new THREE.Mesh(new THREE.SphereGeometry(0.066, 24, 16), m);
    b.scale.z = 0.55; root.add(at(b, 0.35 - 1.38 + (46 + (i % 3) * 356) / 400, 2.8 - (82 + Math.floor(i / 3) * 154) / 400, 1.24)); return m;
  });

  // Small details: air slots, screws, feet, cable, a name plate
  for (let i = 0; i < 9; i++) root.add(at(box(0.9, 0.018, 0.05, mat.dark, 0.008), 0.35, 2.93, -0.75 + i * 0.13));
  for (const x of [-1.06, 1.76]) for (const y of [0.42, 1.18]) { const s = cyl(0.035, 0.02, mat.steel); s.rotation.x = Math.PI / 2; root.add(at(s, x, y, 1.205)); }
  for (const x of [-2.9, -2.3]) for (const z of [-1.18, 1.18]) { const s = cyl(0.03, 0.02, mat.steel); s.rotation.x = Math.PI / 2; root.add(at(s, x, 0.55, z)); }
  const plate = picture(0.72, 0.2, 360, 100, (c, w, h) => { c.fillStyle = '#2d3a94'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; write(c, t('LESEN', 'READ'), w / 2, 70, 330, `700 58px ${FONT}`, '#fff'); });
  root.add(at(plate, -2.6, 1.55, 1.215));
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[1.9, 0.5, -1], [2.6, 0.33, -1.9], [3.5, 0.33, -2.1], [4.4, 0.34, -1.75]].map((p) => new THREE.Vector3(...p))), 40, 0.03, 10), mat.rubber);
  cable.castShadow = true; root.add(cable);

  root.add(...kit.screws([[-1.0, 1.7, 1.225], [1.7, 1.7, 1.225], [-1.0, 2.8, 1.225], [1.7, 2.8, 1.225]]), kit.seam(3, 0.008, 0.35, 1.62, 1.223));
  // Pusher for unclear forms, and the stamp for the person who decides
  const pusher = at(group(at(box(0.9, 0.16, 0.08, mat.amber, 0.03), 0, 0, 0), (() => { const r = cyl(0.035, 0.5, mat.steel); r.rotation.x = Math.PI / 2; return at(r, 0, 0, -0.28); })()), 2.55, BELT + 0.12, -0.92);
  root.add(pusher, at(box(0.5, 0.34, 0.42, mat.dark, 0.05), 2.55, BELT + 0.1, -1.3));
  const stamp = at(group(at(cyl(0.17, 0.1, mat.dark), 0, 0.05, 0), at(cyl(0.06, 0.34, mat.wood, 0.08), 0, 0.27, 0), at(kit.ball(0.11, mat.wood), 0, 0.47, 0)), 3.75, 0.3, 2.35);
  root.add(stamp);

  // Screen with the audit log
  const lines = [];
  const screen = picture(2.7, 1.52, 1080, 608, (c, w, h) => {
    c.fillStyle = '#111629'; c.fillRect(0, 0, w, h);
    write(c, 'Audit-Log', 44, 74, 600, `700 46px ${FONT}`, '#fff');
    if (!lines.length) write(c, t('Noch keine Einträge', 'No entries yet'), 44, 160, 900, `400 36px ${FONT}`, '#aab2d0');
    lines.slice(-9).forEach(([file, color, text], i) => {
      c.fillStyle = color; c.beginPath(); c.arc(58, 124 + i * 53, 11, 0, 7); c.fill();
      write(c, file, 86, 136 + i * 53, 470, `500 32px ${FONT}`, '#eef1fb'); write(c, text, 580, 136 + i * 53, 460, `400 32px ${FONT}`, '#aab2d0');
    });
  }, true);
  root.add(at(kit.monitor(2.7, 1.52, screen), 4.5, 2.32, -1.6));

  const relabel = () => { board.draw(); plate.draw(); screen.draw(); };
  relabel();
  return { root, beam, ray, lamps, pusher, stamp, lines, relabel };
}

/** One sheet of paper with the real values of the form printed on it. */
function makeSheet(kit, felder, wrong = new Set()) {
  const page = kit.picture(1.06, 1.42, 636, 852, (c, w, h, marks) => {
    c.fillStyle = '#fffefb'; c.fillRect(0, 0, w, h); c.fillStyle = '#2d3a94'; c.fillRect(0, 0, w, 88);
    write(c, t('Bestellformular', 'Order form'), 36, 58, 560, `700 40px ${FONT}`, '#fff');
    if (!felder) {                                   // damaged file: nothing readable, only broken blocks
      for (let i = 0; i < 90; i++) { c.fillStyle = ['#d9dce6', '#aeb4c6', '#f1c9c4'][i % 3]; c.fillRect((i * 97) % 560 + 30, 120 + (i * 61) % 690, 20 + (i * 37) % 120, 10 + (i * 13) % 18); }
      return;
    }
    FELDER.forEach((name, i) => {
      const y = 112 + i * 80;
      c.fillStyle = marks.has(name) ? '#fdecc8' : '#f3f5fa'; c.beginPath(); c.roundRect(30, y, 576, 68, 8); c.fill();
      if (marks.has(name)) { c.strokeStyle = AMBER; c.lineWidth = 5; c.stroke(); }
      write(c, name, 46, y + 26, 540, `600 21px ${FONT}`, '#555b78'); write(c, felder[name] || '–', 46, y + 56, 540, `600 28px ${FONT}`);
    });
  });
  page.draw(wrong); page.rotation.x = -Math.PI / 2; page.position.y = 0.011;
  const sheet = kit.group(kit.box(1.06, 0.018, 1.42, kit.mat.paper, 0.004), page); sheet.mark = (m) => page.draw(m);
  return sheet;
}

export function createScene(host) {
  const stage = createStage(host, { home: VIEWS.all, room: { w: 14.2, d: 6.2, z: 0.4 } });
  if (!stage) return null;
  const kit = makeKit({ real: stage.fine }), m = buildMachine(kit); stage.scene.add(m.root);
  const sheets = new THREE.Group(); stage.scene.add(sheets);
  let green = 0, amber = 0, round = 0; const waiting = new Map();
  const turn = (n) => ((n * 7) % 5 - 2) * 0.025;     // sheets never lie perfectly straight
  const stack = new THREE.Group(); stage.scene.add(stack);
  for (let i = 0; i < 9; i++) { const s = kit.box(1.06, 0.018, 1.42, kit.mat.paper, 0.004); s.position.set(-5.75, 1 + i * 0.02, 0); s.rotation.y = turn(i); stack.add(s); }

  const move = (o, to, seconds, lift = 0) => { const a = o.position.clone(), b = new THREE.Vector3(...to), r = o.rotation.y; return stage.tween(seconds, (k) => { o.position.lerpVectors(a, b, k); o.position.y += Math.sin(k * Math.PI) * lift; o.rotation.y = r * (1 - k); }); };
  const lampsOff = () => m.lamps.forEach((l) => setLamp(l, OFF, false));
  lampsOff();

  // Printed text needs the site font. Draw it again as soon as that is loaded.
  document.fonts.load(`700 20px ${FONT}`).then(() => { m.relabel(); stage.redraw(); }).catch(() => {});

  return {
    stage,
    relabel() { m.relabel(); stage.redraw(); },
    clear() { round++; sheets.clear(); waiting.clear(); m.lines.length = 0; green = amber = 0; host.dataset.green = host.dataset.amber = 0; lampsOff(); m.ray.material.opacity = 0; m.relabel(); stage.redraw(); },
    /** Sends one checked form through the machine. `speed` 1 is calm, 3 is fast. Follows the sheet with the camera if asked. */
    async process({ datei, felder, ok, gruende, falsch }, { speed = 1, follow = false, onStep = () => {} } = {}) {
      const mine = round, gone = () => mine !== round, s = 1 / speed, fly = (v) => { if (follow) stage.fly(v, 1.1, false); };
      const sheet = makeSheet(kit, felder); sheet.position.set(-5.75, 1.2, 0); sheets.add(sheet);
      onStep(1); fly(VIEWS.inbox); if (follow) await stage.wait(0.9); if (gone()) return;
      await move(sheet, [-4.1, BELT + 0.012, 0], 0.7 * s, 0.35); if (gone()) return;
      onStep(2); fly(VIEWS.read); setLamp(m.beam, felder ? '#bcd7ff' : RED); m.ray.material.color.set(felder ? '#9cc4ff' : RED);
      await move(sheet, [-3.2, BELT + 0.012, 0], 0.5 * s); if (gone()) return;
      m.ray.material.opacity = 0.5; await move(sheet, [-2, BELT + 0.012, 0], 1.3 * s); m.ray.material.opacity = 0; if (gone()) return;
      onStep(3); fly(VIEWS.check); lampsOff(); await move(sheet, [0.35, BELT + 0.012, 0], 0.8 * s); if (gone()) return;
      const broken = new Set(gruende.map((g) => g.regel));
      for (let i = 0; i < 9; i++) { if (felder) setLamp(m.lamps[i], broken.has(i + 1) ? AMBER : GREEN); await stage.wait(0.16 * s); if (gone()) return; }
      if (follow) await stage.wait(0.7);
      sheet.mark(falsch); onStep(4); fly(VIEWS.decide);
      await move(sheet, [2.55, BELT + 0.012, 0], 0.8 * s); if (gone()) return;
      if (ok) await this.toGreen(sheet, s);
      else {
        const y = 0.78 + amber++ * 0.022, home = m.pusher.position.z;
        const push = stage.tween(0.35 * s, (k) => { m.pusher.position.z = home + 0.42 * Math.sin(k * Math.PI); });
        await Promise.all([push, move(sheet, [2.55, y, 2.25], 0.7 * s, 0.25)]); sheet.rotation.y = turn(amber); waiting.set(datei, sheet); host.dataset.amber = waiting.size;
      }
      if (gone()) return;
      this.log(datei, ok ? 'OK' : 'PRUEFEN'); onStep(5); fly(ok ? VIEWS.output : VIEWS.decide);
    },
    async toGreen(sheet, s = 1) { host.dataset.green = green + 1; const y = 0.78 + green++ * 0.022, n = green; await move(sheet, [5.05, y, 0], 0.8 * s, 0.3); sheet.rotation.y = turn(n); },
    log(file, status) {
      const [color, text] = { OK: [GREEN, t('in der Liste', 'recorded')], PRUEFEN: [AMBER, t('zum Menschen', 'to a person')], FREIGEGEBEN: [GREEN, t('freigegeben', 'approved')], ABGELEHNT: [RED, t('zurückgewiesen', 'sent back')] }[status];
      m.lines.push([file, color, text]); m.relabel(); stage.redraw();
    },
    /** The person has decided: stamp the sheet, then move it to the green tray or away. */
    async decide(datei, yes) {
      const sheet = waiting.get(datei), mine = round; waiting.delete(datei); host.dataset.amber = waiting.size; this.log(datei, yes ? 'FREIGEGEBEN' : 'ABGELEHNT');
      if (!sheet) return;
      if (yes) {
        const from = m.stamp.position.clone(), over = [2.55, 1.5, 2.25], y = sheet.position.y;
        await move(m.stamp, over, 0.45, 0.3); await move(m.stamp, [2.55, y + 0.01, 2.25], 0.16); await move(m.stamp, over, 0.2);
        move(m.stamp, from.toArray(), 0.5, 0.2); if (mine === round) await this.toGreen(sheet);
      } else { await stage.tween(0.6, (k) => { sheet.position.set(2.55, 1.2 - k * 0.5, 2.25 + k * 2.2); sheet.scale.setScalar(1 - k * 0.98); }); sheets.remove(sheet); }
    },
  };
}
