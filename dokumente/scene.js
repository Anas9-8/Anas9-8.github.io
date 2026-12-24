// Documents, passages and a computer that is not connected to the internet.
import { THREE, FONT, createStage, makeKit, setLamp, write } from '../assets/stage.js';
import { t } from '../assets/site.js';

export const FILES = [['rechnung_2024_001.pdf', 'Rechnung', 'Invoice'], ['vertrag_dienstleistung_2024.pdf', 'Vertrag', 'Contract'], ['datenblatt_produkt_x200.pdf', 'Datenblatt', 'Data sheet'], ['acme_it_security_policy.pdf', 'Richtlinie', 'Policy']];
const COLORS = ['#2d3a94', '#2c9a63', '#b86a00', '#a3352b'], SLOT = (i) => [-0.75, 2.35 - i * 0.62, 0.42];
export const VIEWS = {
  all: { target: [0.1, 1.15, 0.1], from: [0.12, 0.42, 1], w: 14, h: 5.4 },
  input: { target: [-5, 1.2, 0.2], from: [-0.15, 0.4, 1], w: 4, h: 3 },
  split: { target: [-3, 1.4, 0.2], from: [-0.2, 0.4, 1], w: 6, h: 3.8 },
  search: { target: [-0.75, 1.6, 0.3], from: [-0.1, 0.18, 1], w: 4.2, h: 3.4 },
  answer: { target: [2.4, 1.3, 0.2], from: [-0.1, 0.3, 1], w: 4.4, h: 3.4 },
  output: { target: [4.9, 1.95, -0.2], from: [0.02, 0.14, 1], w: 4.3, h: 3.1 },
};

export function buildMachine(kit) {
  const { mat, box, cyl, at, group, picture, lamp, std } = kit, root = new THREE.Group();
  root.add(at(box(14.4, 0.3, 5, mat.bench, 0.05), 0, 0.15, 0.2));

  // Four documents in a stand
  root.add(at(box(2.6, 0.3, 2.6, mat.dark, 0.06), -5.2, 0.45, 0.1));
  const docs = FILES.map(([, de, en], i) => {
    const page = picture(1.7, 1.9, 680, 760, (c, W, H) => {
      c.fillStyle = '#fffefb'; c.fillRect(0, 0, W, H); c.fillStyle = COLORS[i]; c.fillRect(0, 0, W, 150); write(c, t(de, en), 40, 102, 600, `700 76px ${FONT}`, '#fff');
      c.fillStyle = '#cdd2e0'; for (let l = 0; l < 11; l++) c.fillRect(40, 200 + l * 48, 600 - ((l * 97 + i * 60) % 260), 16);
    });
    const doc = at(group(at(box(1.74, 1.94, 0.035, mat.paper, 0.008), 0, 0, -0.02), page), -5.45 + i * 0.17, 1.55 - i * 0.05, -0.75 + i * 0.52); doc.rotation.set(-0.16, 0.16, 0); root.add(doc); return page;
  });

  // Shelf with the three best passages
  root.add(at(box(3, 0.24, 1.1, mat.shell, 0.07), -0.75, 0.42, 0.2), at(box(2.9, 2.5, 0.12, mat.shell, 0.06), -0.75, 1.75, -0.1));
  for (let i = 0; i < 3; i++) root.add(at(box(2.7, 0.05, 0.42, mat.brushed, 0.015), -0.75, 2.05 - i * 0.62, 0.15));
  const head = picture(2.6, 0.26, 1040, 104, (c, W, H) => { c.fillStyle = '#e9ecf4'; c.fillRect(0, 0, W, H); write(c, t('Die drei besten Textstellen', 'The three best passages'), 14, 74, 1010, `700 60px ${FONT}`); }); root.add(at(head, -0.75, 2.84, -0.03));
  const eye = lamp('#ffd66b'), beam = at(box(2.6, 0.05, 0.05, eye, 0.02), -0.75, 2.62, 0.5); root.add(beam);

  // The computer: glass side, turning fan. The network cable lies unplugged in front of it
  root.add(at(box(1.5, 2, 1.9, mat.dark, 0.09), 2.35, 1.32, -0.1));
  const inside = lamp('#6fa3ff'), fan = at(group(...[0, 1, 2, 3, 4, 5, 6].map((i) => { const b = at(box(0.13, 0.36, 0.02, inside, 0.01), Math.sin(i * 0.898) * 0.25, Math.cos(i * 0.898) * 0.25, 0); b.rotation.set(0, 0.5, -i * 0.898); return b; }), (() => { const c = cyl(0.1, 0.06, mat.steel); c.rotation.x = Math.PI / 2; return c; })()), 2.35, 1.72, 0.88);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 16, 48), mat.steel); ring.castShadow = true;
  const name = picture(1.2, 0.46, 480, 184, (c, W, H) => { c.fillStyle = '#23283f'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; write(c, t('Eigener Rechner', 'Own computer'), W / 2, 74, 460, `700 54px ${FONT}`, '#fff'); write(c, t('ohne Internet', 'no internet'), W / 2, 146, 460, `500 50px ${FONT}`, '#c8d0ee'); });
  root.add(fan, at(ring, 2.35, 1.72, 0.87), at(name, 2.35, 0.78, 0.858));
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[5.9, 0.34, 1.9], [5, 0.34, 2.3], [4.2, 0.34, 1.7], [3.5, 0.34, 2.1], [2.95, 0.36, 1.9]].map((p) => new THREE.Vector3(...p))), 60, 0.045, 12), std('#e0a02a', 0.5)); cable.castShadow = true;
  const plug = at(box(0.3, 0.13, 0.17, mat.glass, 0.02), 2.8, 0.37, 1.86); plug.rotation.y = 0.35; root.add(cable, plug, at(box(0.16, 0.1, 0.13, mat.shell, 0.02), 2.85, 0.37, 1.88));

  // Screen with question and answer
  const screen = picture(3.2, 2, 1280, 800, (c, W, H, question = '', answer = '') => {
    c.fillStyle = '#111629'; c.fillRect(0, 0, W, H);
    const block = (text, y, size, weight, color, lines) => { c.font = `${weight} ${size}px ${FONT}`; let line = '', n = 0; for (const word of text.split(/\s+/)) { if (line && c.measureText(`${line} ${word}`).width > W - 110) { if (++n >= lines) { write(c, `${line} …`, 54, y, W - 100, `${weight} ${size}px ${FONT}`, color); return y; } write(c, line, 54, y, W - 100, `${weight} ${size}px ${FONT}`, color); line = word; y += size * 1.28; } else line = line ? `${line} ${word}` : word; } write(c, line, 54, y, W - 100, `${weight} ${size}px ${FONT}`, color); return y; };
    const y = block(question, 96, 50, 400, '#aab2d0', 3); block(answer, y + 116, 66, 700, '#ffffff', 5);
  }, true);
  root.add(at(kit.monitor(3.2, 2, screen), 5, 2.2, -0.5));
  root.add(at(kit.keyboard(), 4.75, 0.3, 1.05), at(kit.mouse(), 6.2, 0.31, 1.1), ...kit.slots(8, 0.9, 2.35, 1.22, 0.858, 0.03), ...kit.screws([[1.7, 2.2, 0.852], [3, 2.2, 0.852], [1.7, 0.45, 0.852], [3, 0.45, 0.852]]));
  const relabel = (question, answer) => { docs.forEach((d) => d.draw()); head.draw(); name.draw(); screen.draw(question, answer); };
  relabel();
  return { root, beam, eye, inside, fan, screen, relabel };
}

export function createScene(host) {
  const stage = createStage(host, { home: VIEWS.all, room: { w: 14.4, d: 5, z: 0.2 } });
  if (!stage) return null;
  const kit = makeKit({ real: stage.fine }), m = buildMachine(kit), strips = new THREE.Group(); stage.scene.add(m.root, strips);
  let last = [], id = 0, spin = 0;
  stage.tick = (dt) => { if (!spin) return false; m.fan.rotation.z -= dt * spin; return true; };
  const draw = () => { m.relabel(...last); stage.redraw(); };
  document.fonts.load(`700 20px ${FONT}`).then(draw).catch(() => {});
  function strip(source, text) {
    const n = Math.max(0, FILES.findIndex(([f]) => f === source));
    const face = kit.picture(2.5, 0.46, 1000, 184, (c, W, H) => { c.fillStyle = '#fffefb'; c.fillRect(0, 0, W, H); c.fillStyle = COLORS[n]; c.fillRect(0, 0, 26, H); write(c, t(FILES[n][1], FILES[n][2]), 56, 66, 900, `700 50px ${FONT}`, COLORS[n]); write(c, text.replace(/\s+/g, ' ').slice(0, 70), 56, 138, 920, `400 46px ${FONT}`); });
    face.draw(); const g = kit.group(kit.at(kit.box(2.54, 0.5, 0.05, kit.mat.paper, 0.01), 0, 0, -0.03), face); g.from = new THREE.Vector3(-5.2 + n * 0.17, 1.5, -0.4 + n * 0.5); return g;
  }
  return {
    stage,
    relabel(question, answer) { last = [question, answer]; draw(); },
    /** Shows the way of one recorded question: passages come from their real documents. */
    async play({ question, answer, excerpts }, { quick = false, onStep = () => {} } = {}) {
      const mine = ++id, gone = () => mine !== id, fly = (v) => !quick && stage.fly(v, 1.1, false);
      strips.clear(); spin = 0; setLamp(m.inside, '#6fa3ff', false); last = [question, quick ? answer : '']; draw();
      const list = excerpts.slice(0, 3).map((x) => strip(x.source, x.text));
      if (quick) { list.forEach((s, i) => { s.position.set(...SLOT(i)); strips.add(s); }); stage.redraw(); return; }
      onStep(1); fly(VIEWS.input); await stage.wait(1.5); if (gone()) return;
      onStep(2); fly(VIEWS.split); await stage.wait(0.7); if (gone()) return;
      await Promise.all(list.map(async (s, i) => { await stage.wait(i * 0.45); if (gone()) return; strips.add(s); const to = new THREE.Vector3(...SLOT(i)); await stage.tween(1.2, (k) => { s.position.lerpVectors(s.from, to, k); s.position.z += Math.sin(k * Math.PI) * 1.2; s.scale.setScalar(0.4 + 0.6 * k); }); })); if (gone()) return;
      onStep(3); fly(VIEWS.search); setLamp(m.eye, '#ffd66b'); await stage.tween(2, (k) => { m.beam.position.y = 2.62 - 1.6 * Math.sin(k * Math.PI); }, (x) => x); setLamp(m.eye, '#ffd66b', false); if (gone()) return;
      onStep(4); fly(VIEWS.answer); setLamp(m.inside, '#6fa3ff'); spin = 9; await stage.wait(2.4); if (gone()) return;
      onStep(5); fly(VIEWS.output); host.dataset.answer = answer; last = [question, answer]; draw(); await stage.wait(1.5); if (!gone()) { spin = 0; setLamp(m.inside, '#6fa3ff', false); stage.redraw(); }
    },
  };
}

/** A resting example for the home page, with one recorded answer. */
export function preview(m) { m.relabel('Wie hoch ist der Gesamtbetrag der Rechnung RE-2024-001?', '2.971,43 EUR'); }
