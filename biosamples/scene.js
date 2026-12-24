// From a sentence in a notebook to a labelled tube in the freezer box.
import { THREE, FONT, createStage, makeKit, setLamp, write } from '../assets/stage.js';
import { t } from '../assets/site.js';

const GREEN = '#27a567', AMBER = '#f0a01e', OFF = '#8d94a8', TUBE = [1.35, 0.52, 0.5];
export const VIEWS = {
  all: { target: [0.1, 0.95, 0.2], from: [0.12, 0.5, 1], w: 14, h: 5.4 },
  input: { target: [-4.9, 0.6, 0.6], from: [-0.1, 0.95, 1], w: 4.4, h: 3 },
  find: { target: [-1.6, 1.3, 0.2], from: [-0.15, 0.4, 1], w: 4.6, h: 3.2 },
  check: { target: [1.35, 1.7, 0.5], from: [0.05, 0.2, 1], w: 3.8, h: 3.4 },
  ask: { target: [1.35, 1.7, 0.5], from: [-0.35, 0.3, 1], w: 5, h: 3.8 },
  output: { target: [4.8, 0.9, 0.2], from: [0.1, 0.85, 1], w: 4.4, h: 3.4 },
};

export function buildMachine(kit) {
  const { mat, box, cyl, at, group, picture, lamp, std } = kit, root = new THREE.Group();
  root.add(at(box(14.2, 0.3, 5, mat.bench, 0.05), 0, 0.15, 0.3));

  // Open notebook with the sentence, and a pencil
  const page = picture(3, 2.1, 1200, 840, (c, W, H, text = '', hits = []) => {
    c.fillStyle = '#fffdf6'; c.fillRect(0, 0, W, H); c.fillStyle = '#dbe2f2'; for (let y = 210; y < H; y += 104) c.fillRect(0, y, W, 3);
    c.fillStyle = '#f0b9b2'; c.fillRect(96, 0, 4, H);
    c.font = `600 66px ${FONT}`; let x = 130, y = 190, line = 0;
    for (const word of text.split(/\s+/).filter(Boolean)) {
      const w = Math.min(c.measureText(word).width, W - 170); if (x + w > W - 30) { x = 130; y += 104; if (++line > 5) break; }
      if (hits.some((h) => h && word.toLowerCase().includes(h))) { c.fillStyle = '#ffe08a'; c.beginPath(); c.roundRect(x - 8, y - 62, w + 16, 80, 10); c.fill(); }
      write(c, word, x, y, W - 170, `600 66px ${FONT}`, '#22306f'); x += w + 24;
    }
  });
  page.rotation.x = -Math.PI / 2;
  const book = at(group(at(box(3.24, 0.1, 2.34, mat.blue, 0.04), 0, 0.05, 0), at(box(3.1, 0.12, 2.2, mat.paper, 0.02), 0, 0.12, 0), at(page, 0, 0.184, 0)), -4.95, 0.3, 0.6); book.rotation.y = 0.06;
  for (let i = 0; i < 12; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 10, 24), mat.steel); r.castShadow = true; r.rotation.y = Math.PI / 2; book.add(at(r, -1.4 + i * 0.255, 0.17, -1.12)); }
  root.add(book);
  const pencil = group(cyl(0.05, 1.5, mat.amber, 0.05, 6), at(cyl(0.05, 0.16, mat.wood, 0.008, 12), 0, 0.83, 0), at(cyl(0.052, 0.14, mat.steel), 0, -0.8, 0)); pencil.children[1].rotation.x = 0; pencil.rotation.set(0, 0.5, Math.PI / 2);
  root.add(at(pencil, -4.6, 0.36, 2.15));

  // Recogniser and label printer: word lists look like small drawers
  root.add(at(box(2.1, 1.5, 1.7, mat.shell, 0.13), -1.5, 1.05, 0), at(box(2.14, 0.09, 1.74, mat.blue, 0.03), -1.5, 0.5, 0), at(box(1.5, 0.06, 0.5, mat.dark, 0.02), -1.5, 1.79, 0));
  const drawers = picture(1.76, 0.98, 1056, 588, (c, W, H) => {
    c.fillStyle = '#20263f'; c.fillRect(0, 0, W, H);
    [['3', 'Organismen', 'organisms'], ['12', 'Gewebe', 'tissues'], ['11', 'Krankheiten', 'diseases']].forEach(([n, de, en], i) => { c.fillStyle = '#323a5c'; c.beginPath(); c.roundRect(26, 24 + i * 184, W - 52, 166, 16); c.fill(); write(c, n, 60, 136 + i * 184, 160, `700 86px ${FONT}`, '#fff'); write(c, t(de, en), 230, 130 + i * 184, 740, `500 72px ${FONT}`, '#c8d0ee'); });
  });
  const light = lamp(OFF); root.add(at(drawers, -1.5, 1.12, 0.856), at(cyl(0.12, 0.2, light), -0.72, 1.9, -0.5));

  root.add(...kit.screws([[-2.4, 0.66, 0.853], [-0.6, 0.66, 0.853]]), kit.seam(1.9, 0.008, -1.5, 1.7, 0.853), at(kit.bottle(1.35, '#cfe3ee'), 0.1, 0.3, -1.35), at(kit.bottle(1.05, '#b86a35'), -3, 0.3, -1.4), at(kit.bottle(0.85, '#5d8a6c'), -3.75, 0.3, -1.3));
  // One big sample tube with a curved label
  const canvas = document.createElement('canvas'); canvas.width = 1000; canvas.height = 700;
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.612, 0.612, 1.2, 64, 1, true, -1.12, 2.24), new THREE.MeshStandardMaterial({ map, roughness: 0.75 }));
  const tube = at(group(at(cyl(0.6, 1.9, mat.glass, 0.56), 0, 1.05, 0), at(cyl(0.53, 1.1, std('#e98d8d', 0.2, 0, { clearcoat: 1 }), 0.49), 0, 0.72, 0), at(cyl(0.66, 0.42, mat.blue), 0, 2.16, 0), at(label, 0, 1.12, 0)), ...TUBE);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832; tube.add(at(box(0.04, 0.38, 0.04, mat.blue, 0.015), Math.cos(a) * 0.66, 2.16, Math.sin(a) * 0.66)); }
  root.add(tube, at(cyl(0.95, 0.24, mat.dark), TUBE[0], 0.42, TUBE[2]), at(cyl(0.7, 0.3, mat.steel), TUBE[0], 0.45, TUBE[2]));
  function paintLabel(rows = []) {
    const c = canvas.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 1000, 700); c.fillStyle = '#2d3a94'; c.fillRect(0, 0, 1000, 26);
    rows.slice(0, 5).forEach(([name, value, missing], i) => { const y = 44 + i * 130; if (missing) { c.fillStyle = '#fdecc8'; c.fillRect(20, y, 960, 118); } write(c, name, 50, y + 42, 900, `500 38px ${FONT}`, '#555b78'); write(c, value, 50, y + 100, 900, `700 58px ${FONT}`, missing ? '#8a5300' : '#171b34'); });
    map.needsUpdate = true;
  }

  // Freezer box with places for tubes, slightly icy, with an open lid
  const ice = std('#cfe0f2', 0.55, 0, { clearcoat: 0.3 });
  root.add(at(box(3.3, 0.16, 3, ice, 0.05), 4.8, 0.4, 0.1));
  for (const x of [-1.6, 1.6]) root.add(at(box(0.12, 0.7, 3, ice, 0.04), 4.8 + x, 0.68, 0.1));
  for (const z of [-1.45, 1.45]) root.add(at(box(3.3, 0.7, 0.12, ice, 0.04), 4.8, 0.68, 0.1 + z));
  const lid = box(3.3, 0.14, 3, mat.blue, 0.05); lid.rotation.x = -1.95; root.add(at(lid, 4.8, 2.42, -1.98));
  const tubes = []; const caps = [mat.blue, mat.green, mat.amber, mat.red];
  for (let i = 0; i < 30; i++) { if (i === 14) continue; const g = at(group(at(cyl(0.16, 0.62, std('#f1f5fb', 0.2, 0, { clearcoat: 1 })), 0, 0.31, 0), at(cyl(0.18, 0.18, caps[(i * 7) % 4]), 0, 0.7, 0)), 4.8 - 1.28 + (i % 6) * 0.512, 0.48, 0.1 - 1.12 + Math.floor(i / 6) * 0.56); root.add(g); tubes.push(g); }
  const relabel = (text, hits, rows) => { page.draw(text, hits); drawers.draw(); paintLabel(rows); };
  relabel();
  return { root, tube, tubes, light, relabel, slot: [4.8 - 1.28 + 2 * 0.512, 0.48, 0.1] };
}

export function createScene(host) {
  const stage = createStage(host, { home: VIEWS.all, room: { w: 14.2, d: 5, z: 0.3 } });
  if (!stage) return null;
  const kit = makeKit({ real: stage.fine }), m = buildMachine(kit); stage.scene.add(m.root);
  const tiles = new THREE.Group(); stage.scene.add(tiles);
  let last = [], id = 0; const home = new THREE.Vector3(...TUBE);
  const draw = () => { m.relabel(...last); stage.redraw(); };
  document.fonts.load(`700 20px ${FONT}`).then(draw).catch(() => {});
  const reset = () => { id++; tiles.clear(); m.tube.position.copy(home); m.tube.scale.setScalar(1); };
  return {
    stage,
    relabel(text, hits, rows, missing) { last = [text, hits, rows]; reset(); setLamp(m.light, missing ? AMBER : GREEN); draw(); },
    /** Plays the way of one sentence. Every flying tile is a detail that was really found. */
    async play(found, missing, onStep) {
      reset(); const mine = id, gone = () => mine !== id, fly = (v) => stage.fly(v, 1.1, false);
      m.relabel(last[0], last[1], []); onStep(1); fly(VIEWS.input); await stage.wait(1.4); if (gone()) return;
      onStep(2); fly(VIEWS.find);
      await Promise.all(found.map(async (word, i) => {
        await stage.wait(0.35 + i * 0.4); if (gone()) return;
        const face = kit.picture(1.3, 0.34, 520, 136, (c, W, H) => { c.fillStyle = '#ffe08a'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; write(c, word, W / 2, 90, 480, `700 62px ${FONT}`); }); face.draw();
        const tile = kit.group(kit.at(kit.box(1.36, 0.4, 0.07, kit.mat.paper, 0.03), 0, 0, -0.04), face); tiles.add(tile);
        const a = new THREE.Vector3(-4.6 + i * 0.25, 0.7, 0.8), b = new THREE.Vector3(-1.5, 1.75, 0);
        await stage.tween(1.2, (k) => { tile.position.lerpVectors(a, b, k); tile.position.y += Math.sin(k * Math.PI) * 1.1; tile.scale.setScalar(k > 0.85 ? Math.max(0.01, (1 - k) / 0.15) : Math.min(1, k * 5 + 0.01)); }); tiles.remove(tile);
      })); if (gone()) return;
      onStep(3); fly(VIEWS.check); setLamp(m.light, missing ? AMBER : GREEN);
      for (let n = 1; n <= last[2].length; n++) { m.relabel(last[0], last[1], last[2].slice(0, n)); stage.redraw(); await stage.wait(0.28); if (gone()) return; }
      host.dataset.tube = missing ? 'waiting' : 'box'; if (missing) { onStep(4); fly(VIEWS.ask); return; }
      await stage.wait(1); if (gone()) return; onStep(5); fly(VIEWS.output);
      const to = new THREE.Vector3(...m.slot);
      await stage.tween(1.5, (k) => { if (gone()) return; m.tube.position.lerpVectors(home, to, k); m.tube.position.y += Math.sin(k * Math.PI) * 1.5; m.tube.scale.setScalar(1 - k * 0.7); });
    },
    /** A search lifts as many tubes as it has results. */
    async lift(count) { reset(); host.dataset.lifted = count; const mine = id; stage.fly(VIEWS.output); const up = m.tubes.filter((_, i) => (i * 11) % 29 < count); m.tubes.forEach((x) => { x.position.y = 0.48; });
      await stage.tween(0.9, (k) => { if (mine === id) up.forEach((x) => { x.position.y = 0.48 + k * 0.6; }); }); },
  };
}

/** A resting example for the home page. */
export function preview(m) {
  m.relabel('Mouse liver sample from 2021', ['mouse', 'liver', '2021'], [[t('Organismus', 'Organism'), 'Mus musculus'], [t('Gewebe', 'Tissue'), 'liver'], [t('Entnahme', 'Collected'), '2021']]); setLamp(m.light, GREEN);
}
