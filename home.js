// Home page: all five machines stand on one round laboratory table that turns.
import { $, t, onLanguage } from './assets/site.js';
import { THREE, createStage, join, makeKit } from './assets/stage.js';

const NAMES = ['aria', 'biosamples', 'healthalliance', 'dokumente', 'formular'];      // the order of the story: lab, data, automation
const RADIUS = 8.6, SCALE = 0.44, STEP = (Math.PI * 2) / NAMES.length;
const tabs = [...document.querySelectorAll('#tabs button')], cards = [...document.querySelectorAll('.pick')];
let current = 0, angle = 0;

const stage = createStage($('#stage'), { home: { target: [innerWidth > 860 ? -1.15 : 0, 0.75, RADIUS - 0.4], from: [0, 0.36, 1], w: 7.2, h: innerWidth > 860 ? 4.8 : 3 }, light: [-6, 14, 16], reach: 15 });
const world = new THREE.Group();

if (stage) {
  stage.controls.enabled = false;            // here the table turns, not the camera
  stage.scene.add(world);
  const kit = makeKit({ real: false });
  world.add(kit.at(kit.cyl(RADIUS + 3.1, 0.24, kit.std('#7f8a9b', 0.55), RADIUS + 3.2, 96), 0, -0.13, 0), kit.at(kit.cyl(RADIUS + 3.16, 0.07, kit.mat.blue, RADIUS + 3.16, 96), 0, -0.2, 0));
  // The colours of pH paper as a glass column in the middle, the sign of this site
  ['#d6402f', '#ec7a2c', '#f2b632', '#c9cf3f', '#5fae4e', '#2f8f80', '#2f62ad', '#4b3a94'].forEach((c, i) => world.add(kit.at(kit.cyl(0.95, 0.5, kit.std(c, 0.15, 0, { clearcoat: 1 })), 0, 0.3 + i * 0.53, 0)));
  const machines = [];
  const relabel = () => { machines.forEach((m) => m.home()); stage.redraw(); };
  Promise.all([document.fonts.load('700 20px Archivo').catch(() => {}), ...NAMES.map((n) => import(`./${n}/scene.js`))]).then(([, ...parts]) => {
    parts.forEach((part, i) => {
      const m = part.buildMachine(kit), place = new THREE.Group();
      m.root.scale.setScalar(SCALE); place.add(kit.at(m.root, 0, -0.05, RADIUS)); place.rotation.y = i * STEP; place.userData.index = i; world.add(place);
      m.place = place; m.home = () => (part.preview ? part.preview(m) : m.relabel?.()); machines.push(m);
    });
    relabel(); machines.forEach((m) => join(m.root)); onLanguage(relabel);
    $('#stage').classList.add('ready');
    stage.pick(machines.map((m) => m.place), (o) => { if (o.userData.index === current) location.href = `./${NAMES[current]}/`; else show(o.userData.index); });
  }).catch(() => $('#stage').classList.add('no3d'));

  // Swipe or drag to the side: next or previous project
  let x0 = null;
  stage.canvas.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  addEventListener('pointerup', (e) => { if (x0 != null && Math.abs(e.clientX - x0) > 45) show(current + (e.clientX < x0 ? 1 : -1)); x0 = null; });
}

function show(i) {
  const n = NAMES.length; let turn = ((i - current) % n + n) % n; if (turn > n / 2) turn -= n;
  current = ((i % n) + n) % n; angle -= turn * STEP; const to = angle, start = world.rotation.y;
  tabs.forEach((b, k) => b.setAttribute('aria-pressed', String(k === current)));
  cards.forEach((c, k) => { c.hidden = k !== current; });
  const mine = (show.id = (show.id ?? 0) + 1);
  stage?.tween(1.1, (k) => { if (mine === show.id) world.rotation.y = start + (to - start) * k; });
}
tabs.forEach((b, i) => b.addEventListener('click', () => show(i)));
$('#prev').addEventListener('click', () => show(current - 1));
$('#more').addEventListener('click', () => show(current + 1));
show(0);
