// The random forest as a real forest: 100 little trees, each one is a decision tree of the trained model.
import { THREE, FONT, createStage, makeKit, write } from '../assets/stage.js';
import { t } from '../assets/site.js';

export const VIEWS = {
  all: { target: [0, 0.95, 0.2], from: [0.12, 0.55, 1], w: 13.6, h: 5.6 },
  input: { target: [-5.4, 1.3, 0.3], from: [0.05, 0.35, 1], w: 3.6, h: 3 },
  data: { target: [-5.2, 1, -0.6], from: [-0.25, 0.7, 1], w: 4.6, h: 3.4 },
  forest: { target: [-0.4, 0.9, 0], from: [-0.1, 0.62, 1], w: 7, h: 4.6 },
  record: { target: [4.9, 1.9, -0.9], from: [-0.1, 0.25, 1], w: 4, h: 3 },
  output: { target: [4.9, 1.05, 1], from: [0, 0.45, 1], w: 4, h: 3 },
};
const LOW = new THREE.Color('#2c9a63'), MID = new THREE.Color('#f0a01e'), HIGH = new THREE.Color('#d23c30');

export function buildMachine(kit) {
  const { mat, box, cyl, at, group, picture, std } = kit, root = new THREE.Group();
  root.add(at(box(14.4, 0.3, 6, mat.bench, 0.05), 0, 0.15, 0.1));

  // Training data: a stack of record discs. In front of it the card with the five details of the invented person
  for (let i = 0; i < 7; i++) root.add(at(cyl(0.82, 0.15, i % 2 ? mat.brushed : mat.blue), -5.5, 0.4 + i * 0.17, -1.4));
  const card = picture(2.1, 1.9, 840, 760, (c, W, H, rows = []) => {
    c.fillStyle = '#fffefb'; c.fillRect(0, 0, W, H); c.fillStyle = '#2d3a94'; c.fillRect(0, 0, W, 124); write(c, t('Erfundene Person', 'Invented person'), 40, 82, 760, `700 54px ${FONT}`, '#fff');
    rows.forEach(([name, value], i) => { write(c, name, 40, 210 + i * 116, 540, `500 46px ${FONT}`, '#555b78'); c.textAlign = 'right'; write(c, value, 800, 210 + i * 116, 240, `700 52px ${FONT}`); c.textAlign = 'left'; });
  });
  const board = group(at(box(2.2, 2, 0.08, mat.dark, 0.04), 0, 0, -0.045), card); board.rotation.x = -0.22;
  root.add(at(board, -5.4, 1.4, 0.9), at(box(1.3, 0.12, 0.8, mat.dark, 0.04), -5.4, 0.36, 0.85));

  // The forest bed with 10 × 10 trees
  root.add(at(box(6.2, 0.26, 4.4, mat.shell, 0.1), -0.4, 0.43, 0), at(box(5.9, 0.06, 4.1, std('#5c4a3c', 0.95), 0.03), -0.4, 0.56, 0));
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.045, 1, 10), std('#7a5a40', 0.85), 100);
  // Leaves: a ball with an uneven surface, so the crowns look like bushes and not like marbles
  const leaves = new THREE.IcosahedronGeometry(1, kit.real ? 5 : 2), pos = leaves.attributes.position, p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i); const bump = 1 + 0.09 * Math.sin(p.x * 6 + p.y * 3) * Math.sin(p.y * 7 + p.z * 5) + 0.035 * Math.sin(p.z * 23 + p.x * 19) * Math.sin(p.y * 21); pos.setXYZ(i, p.x * bump, p.y * bump, p.z * bump); }
  leaves.computeVertexNormals();
  const crowns = new THREE.InstancedMesh(leaves, std('#ffffff', 0.85), 300);
  for (const x of [trunks, crowns]) { x.castShadow = x.receiveShadow = true; x.frustumCulled = false; root.add(x); }
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  /** votes: 100 numbers from 0 to 1. A higher vote makes the tree taller and changes its colour. */
  function grow(votes) {
    votes.forEach((v, i) => {
      const x = -0.4 - 2.6 + (i % 10) * 0.578 + ((i * 37) % 10 - 4.5) * 0.012, z = -1.72 + Math.floor(i / 10) * 0.382 + ((i * 53) % 10 - 4.5) * 0.01, h = 0.28 + v * 1.15;
      dummy.position.set(x, 0.59 + h / 2, z); dummy.scale.set(1, h, 1); dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
      if (v < 0.45) color.lerpColors(LOW, MID, v / 0.45); else color.lerpColors(MID, HIGH, Math.min((v - 0.45) / 0.35, 1));
      [[0, 0, 0, 0.23], [0.09, 0.12, 0.04, 0.17], [-0.08, 0.17, -0.05, 0.16]].forEach(([dx, dy, dz, r], n) => {
        dummy.position.set(x + dx, 0.62 + h + dy, z + dz); dummy.scale.setScalar(r); dummy.updateMatrix(); crowns.setMatrixAt(i * 3 + n, dummy.matrix); crowns.setColorAt(i * 3 + n, color);
      });
    });
    trunks.instanceMatrix.needsUpdate = crowns.instanceMatrix.needsUpdate = crowns.instanceColor.needsUpdate = true;
  }
  grow(Array.from({ length: 100 }, (_, i) => 0.3 + ((i * 29) % 17) / 50));

  // Dial with a needle for the average, and the screen that records every answer
  const face = picture(2.5, 1.55, 1000, 620, (c, W, H, text = '', word = '') => {
    c.fillStyle = '#fdfdfb'; c.fillRect(0, 0, W, H);
    for (const [a, b, col] of [[0, 0.3, '#27a567'], [0.3, 0.6, '#f0a01e'], [0.6, 1, '#d23c30']]) { c.strokeStyle = col; c.lineWidth = 58; c.beginPath(); c.arc(500, 450, 330, Math.PI * (1 + a) + 0.012, Math.PI * (1 + b) - 0.012); c.stroke(); }
    c.textAlign = 'center'; write(c, '0', 170, 520, 80, `600 44px ${FONT}`, '#555b78'); write(c, '1', 830, 520, 80, `600 44px ${FONT}`, '#555b78');
    write(c, `${text}  ${word}`, 500, 590, 640, `700 66px ${FONT}`); c.textAlign = 'left';
  });
  const needle = at(group(at(box(0.05, 0.76, 0.03, mat.dark, 0.012), 0, 0.36, 0), (() => { const k = cyl(0.09, 0.06, mat.steel); k.rotation.x = Math.PI / 2; return k; })()), 0, -0.35, 0.05);
  const dial = group(at(box(2.66, 1.71, 0.16, mat.blue, 0.07), 0, 0, -0.09), face, needle); dial.rotation.x = -0.3;
  root.add(at(dial, 4.9, 1.2, 1.2), at(box(1.6, 0.16, 1, mat.dark, 0.05), 4.9, 0.38, 1.1));
  const lines = [], log = picture(2.9, 1.6, 1160, 640, (c, W, H) => {
    c.fillStyle = '#111629'; c.fillRect(0, 0, W, H); write(c, t('Jede Antwort wird gespeichert', 'Every answer is recorded'), 44, 78, 1070, `700 46px ${FONT}`, '#fff');
    lines.slice(-7).forEach(([a, b], i) => { write(c, a, 44, 160 + i * 66, 700, `400 38px ${FONT}`, '#aab2d0'); write(c, b, 770, 160 + i * 66, 360, `600 38px ${FONT}`, '#eef1fb'); });
  }, true);
  root.add(at(kit.monitor(2.9, 1.6, log), 4.9, 2.4, -1.5));
  const point = (p) => { needle.rotation.z = Math.PI / 2 - Math.PI * p; };
  point(0.4); card.draw(); face.draw(); log.draw();
  return { root, card, face, log, lines, grow, point };
}

export function createScene(host) {
  const stage = createStage(host, { home: VIEWS.all, room: { w: 14.4, d: 6, z: 0.1 } });
  if (!stage) return null;
  const kit = makeKit({ real: stage.fine }), m = buildMachine(kit); stage.scene.add(m.root);
  let now = Array(100).fill(0), score = 0, id = 0, last = null;
  const draw = () => { if (!last) return; m.card.draw(last.rows); m.face.draw(last.text, last.word); m.log.draw(); stage.redraw(); };
  document.fonts.load(`700 20px ${FONT}`).then(() => { if (last) draw(); else { m.card.draw(); m.face.draw(); m.log.draw(); stage.redraw(); } }).catch(() => {});
  return {
    stage,
    /** Lets every tree move to its own vote and the needle to the average. */
    show(next) {
      last = next; draw(); host.dataset.needle = next.text; host.dataset.trees = next.votes.length; const mine = ++id, from = now.slice(), s0 = score;
      return stage.tween(0.55, (k) => { if (mine !== id) return; now = next.votes.map((v, i) => from[i] + (v - from[i]) * k); score = s0 + (next.score - s0) * k; m.grow(now); m.point(score); });
    },
    record(a, b) { m.lines.push([a, b]); m.log.draw(); stage.redraw(); },
  };
}

/** A resting example for the home page: only the drawing, no calculated person. */
export function preview(m) { m.card.draw([[t('Alter', 'Age'), '…'], [t('Aufenthalte', 'Stays'), '…'], [t('Diagnosen', 'Diagnoses'), '…'], [t('Medikamente', 'Medications'), '…']]); m.face.draw(); m.log.draw(); }
