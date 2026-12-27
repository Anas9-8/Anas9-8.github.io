// The building on the start page: three floors by the river, two rooms on each floor and one more on the roof. Behind every glass front is the real room of one project.
// Each room was photographed through its glass front. Here the photograph is put back onto walls, floor and ceiling of a room with the real size,
// and the bench with its equipment stands in front of it. So the view into the room changes when the visitor moves, as in reality.
import { inRoom } from './assets/lab.js';
import { createMotion } from './assets/kit.js';
import { paintQuestion } from './assets/wall.js';
import { onLanguage, t } from './assets/site.js';

const BASE = new URL('./assets/rooms/haus/', import.meta.url), FONT = 'Archivo, system-ui, sans-serif';
const WIDE = 7.5, HIGH = 3, GLASS = -1.35;                    // size of a glass front and its place behind the edge of the balcony, in metres
const ROOF = 6, PLACE = (i) => (i === ROOF ? { x: -5.35, floor: 11 } : { x: i % 2 ? 5.35 : -5.35, floor: 7.5 - 3.5 * Math.floor(i / 2) });   // from top left to bottom right, the seventh room stands on the roof on the left, the name on the right
/** Camera for one room: a little from the side of the entrance, so that the depth of the room is visible. */
export const viewOf = (i) => { const { x, floor } = PLACE(i); return [[x * 0.72, floor + 1.75, 7], [x, floor + 1.72, GLASS], [9.9, 4.7], 42]; };
const PHONE = Math.min(innerWidth, innerHeight) < 600, SLIM = PHONE || innerWidth < 1100, TALL = PHONE ? 1.32 : 1.2;   // height of a sign in metres. A phone has room for the name alone, but larger
/** Where the link "click here" stands: outside, beside the window, so that the room stays visible. On a phone or tablet the building fills the screen, there it stands small in the outer corner. */
export const doorOf = (i) => { const { x, floor } = PLACE(i); const out = Math.sign(x); return SLIM ? { at: [out * 9.25, floor + 0.95, 0.1], side: -out } : { at: [out * 9.5, floor + 1.25, 0], side: out, loose: true }; };
export const OVERVIEW = [[2.2, 2.6, 22], [0, 6.5, 0], PHONE ? [19.2, 14.8] : SLIM ? [20.4, 15.2] : [22.6, 16.3], 42];

const SHOW = `uniform sampler2D map, later; uniform float day, power; vec4 at(vec2 p) { return mix(texture2D(map, p), texture2D(later, p), day) * vec4(vec3(power), 1.0); }`;
const END = '\n#include <colorspace_fragment>\n}';

/** projects: [{ dir, sign: [de, en], words() }] in the order of the rooms. */
export async function createHouse(lab, projects) {
  const { T, info } = lab, m = createMotion(lab), sizes = await fetch(new URL('rooms.json', BASE)).then((r) => r.json()), loader = new T.TextureLoader(), small = matchMedia('(max-width: 900px), (pointer: coarse)').matches ? '_small' : '';
  const picture = async (name) => { const map = await lab.picture(new URL(`${name}${small}.webp`, BASE).href); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; return map; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 16; return [c, map]; };
  const flat = (w, h, material) => new T.Mesh(new T.PlaneGeometry(w, h), material);

  const plate = new T.MeshBasicMaterial({ color: '#0f1417', toneMapped: false });
  const rooms = await Promise.all(projects.map(async (project, i) => {
    const { dir } = project, { min, max, screen: [sx, sy, sz, sw, sh], cut } = sizes[dir], W = max[0] - min[0], H = max[1], deep = sizes.glass - min[2], far = sizes.dist, scale = Math.max(HIGH / H, WIDE / W), { x, floor } = PLACE(i);
    const [wall, things] = await Promise.all([picture(dir), picture(`${dir}_da`)]), group = new T.Group(), day = { value: 0 }, power = { value: 0.04 };
    group.scale.setScalar(scale); group.position.set(x, floor + (H * scale) / 2, GLASS - 0.06); group.userData.index = i + 1;
    // walls, floor and ceiling. The camera that took the picture stood `far` metres in front of the glass.
    const box = new T.BoxGeometry(W, H, deep).translate(0, 0, -deep / 2); box.setIndex([...box.index.array].filter((_, k) => k < 24 || k > 29));
    const back = new T.ShaderMaterial({ side: T.BackSide, toneMapped: false, uniforms: { map: { value: wall }, later: { value: wall }, day, power, open: { value: new T.Vector3(W, H, far) } },
      vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 p; uniform vec3 open; ${SHOW} void main() { gl_FragColor = vec4(at(p.xy * open.z / (open.z - p.z) / open.xy + 0.5).rgb, 1.0);${END}` });
    // the bench with everything on it, cut out, in the middle of the room
    const away = sizes.glass - 0.25, grow = (far + away) / far, front = new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { map: { value: things }, later: { value: things }, day, power },
      vertexShader: 'varying vec2 p; void main() { p = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 p; ${SHOW} void main() { gl_FragColor = at(p);${END}` });
    const bench = flat((cut[2] - cut[0]) * W * grow, (cut[3] - cut[1]) * H * grow, front); bench.position.set(((cut[0] + cut[2]) / 2 - 0.5) * W * grow, (0.5 - (cut[1] + cut[3]) / 2) * H * grow, -away); bench.renderOrder = 2;
    // the screen on the wall asks the question of the project
    const [paper, map] = canvas(1920, Math.round((1920 * sh) / sw)), face = flat(sw, sh, new T.MeshBasicMaterial({ map, toneMapped: false })); face.position.set(sx - (min[0] + max[0]) / 2, sy - H / 2, sz - sizes.glass + 0.012); face.renderOrder = 1;
    group.add(new T.Mesh(box, back), face, bench); lab.equipment.add(group);
    // name of the project in large glowing letters on a board as wide as the window
    const [board, glow] = canvas(PHONE ? 1024 : 2048, Math.round(((PHONE ? 1024 : 2048) * TALL) / WIDE)), letters = flat(WIDE, TALL, new T.MeshBasicMaterial({ map: glow, transparent: true, toneMapped: false })), sign = new T.Group(); letters.position.z = 0.04;
    sign.add(new T.Mesh(new T.BoxGeometry(WIDE + 0.1, TALL, 0.07), plate), letters); sign.position.set(x, floor + HIGH + 0.5 - TALL / 2, 0.06); sign.userData.index = i + 1; lab.equipment.add(sign);
    return { group, sign, letters, day, power, face, back, front, on: 0, hover: 0, dir, paint() { paintQuestion(paper, { ...project.words(), hint: '' }, '#58d6b0'); map.needsUpdate = true; write(board, project.sign); glow.needsUpdate = true; } };
  }));

  /** Glowing letters, the explanation stands below. On a phone every name is as high as possible, a long one a little narrower. Otherwise all names have the same size. */
  function write(board, [name, de, en]) {
    const c = board.getContext('2d'), unit = board.width / WIDE, say = (n) => t(n[0], n[1] ?? n[0]), bold = (size) => { c.font = `760 ${size * unit}px ${FONT}`; }, long = (n) => c.measureText(say(n)).width / unit;
    bold(1); const size = PHONE ? Math.min(1, 6.7 / long(name) / 0.84) : Math.min(0.7, 7.1 / Math.max(...projects.map((p) => long(p.sign[0]))));
    c.clearRect(0, 0, board.width, board.height); c.textBaseline = 'middle'; c.textAlign = 'center'; c.shadowColor = 'rgba(255,214,150,.7)'; c.shadowBlur = 0.05 * unit; c.fillStyle = '#fff6e6';
    bold(size); c.fillText(say(name), board.width / 2, board.height * (PHONE ? 0.53 : 0.36), (PHONE ? 6.7 : 7.2) * unit); if (PHONE) return;
    c.font = `600 ${0.38 * unit}px ${FONT}`; c.fillStyle = '#ffdca6'; c.fillText(t(de, en), board.width / 2, board.height * 0.815);
  }
  // what the house stands for, beside the name on the roof
  const [slogan, sloganMap] = canvas(2048, 150), slogans = flat(10.3, 0.754, new T.MeshBasicMaterial({ map: sloganMap, transparent: true, toneMapped: false })); slogans.position.set(3.95, 11.6, -0.62); lab.equipment.add(slogans);
  function paint() {
    rooms.forEach((r) => r.paint()); const c = slogan.getContext('2d'); c.clearRect(0, 0, 2048, 150); c.shadowBlur = 0; c.fillStyle = '#14181a'; c.beginPath(); c.roundRect(4, 4, 2040, 142, 22); c.fill(); c.font = `680 98px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffdca6'; c.shadowColor = 'rgba(255,200,120,.7)'; c.shadowBlur = 18; [t('Labor', 'Laboratory'), t('Daten', 'Data'), t('Automatisierung', 'Automation')].forEach((w, k) => c.fillText(w, [300, 868, 1548][k], 80)); sloganMap.needsUpdate = true; lab.touch();
  }

  // glass: mirrors a little of the evening sky
  const pane = inRoom(new T.MeshStandardMaterial({ color: '#c8d8e4', metalness: 1, roughness: 0.04, transparent: true, opacity: 0.085, depthWrite: false }));
  projects.forEach((_, i) => { const { x, floor } = PLACE(i), g = flat(WIDE, HIGH, pane); g.position.set(x, floor + HIGH / 2, GLASS + 0.02); g.renderOrder = 4; lab.equipment.add(g); });
  // two trees beside the house, photographed in the evening and by day
  const treeDay = { value: 0 }, treePower = { value: 1 }, tree = new T.ShaderMaterial({ transparent: true, toneMapped: false, alphaTest: 0.02, side: T.DoubleSide, uniforms: { map: { value: null }, later: { value: null }, day: treeDay, power: treePower },
    vertexShader: 'varying vec2 p; void main() { p = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 p; ${SHOW} void main() { gl_FragColor = at(p); if (gl_FragColor.a < 0.3) discard;${END}` });
  const crown = await loader.loadAsync(new URL('tree.webp', BASE).href); crown.colorSpace = T.SRGBColorSpace; crown.anisotropy = 8; tree.uniforms.map.value = tree.uniforms.later.value = crown;
  const trees = [[-15.2, -2.6, 1], [15.4, -4.2, -1]].map(([x, z, way]) => { const o = flat(12.35, 10.15, tree); o.geometry.translate(0.35, 5.02, 0); o.position.set(x, 0, z); o.scale.x = way; lab.equipment.add(o); return o; });

  // The lift in the glass stairs hall rides to the floor of the chosen project
  const metal = inRoom(new T.MeshStandardMaterial({ color: '#8d9499', metalness: 1, roughness: 0.3 })), warm = new T.MeshBasicMaterial({ color: '#ffe9c8', toneMapped: false }), wood = new T.MeshBasicMaterial({ color: '#8a5a34', toneMapped: false }), lift = new T.Group();
  const part = (w, h, d, x, y, z, mat) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); lift.add(o); };
  part(1.7, 0.1, 1.2, 0, 0.05, 0, metal); part(1.7, 0.12, 1.2, 0, 2.45, 0, metal); part(1.5, 0.03, 1, 0, 2.375, 0, warm); part(1.6, 1, 0.03, 0, 0.6, -0.55, wood); part(1.6, 0.04, 0.05, 0, 1.12, -0.5, metal); for (const x of [-0.83, 0.83]) for (const z of [-0.57, 0.57]) part(0.05, 2.4, 0.05, x, 1.25, z, metal);
  lift.position.set(0, FLOOR(2), -2.05); lab.equipment.add(lift);
  function FLOOR(i) { return 7.5 - 3.5 * i; }

  let day = 0, asked = false, ready = false;
  /** The pictures of the day arrive the first time somebody wants daylight. */
  async function wake() {
    asked = true; try {
      const [crownDay, ...all] = await Promise.all([lab.picture(new URL('tree_tag.webp', BASE).href), ...rooms.flatMap(({ dir }) => [picture(`${dir}_tag`), picture(`${dir}_da_tag`)])]); crownDay.colorSpace = T.SRGBColorSpace;
      for (const map of [crownDay, ...all]) { lab.renderer.initTexture(map); await new Promise((ok) => requestAnimationFrame(ok)); }   // one per picture, so nothing stands still
      tree.uniforms.later.value = crownDay;
      rooms.forEach((r, i) => { r.back.uniforms.later.value = all[2 * i]; r.front.uniforms.later.value = all[2 * i + 1]; }); ready = true;
    } catch (e) { console.warn('No pictures of the day:', e); }
  }
  let before = '';
  lab.tick((dt) => {
    const { sun, ceiling, city, accent } = lab.state, k = 1 - Math.exp(-dt * 5); if (sun > 0 && !asked) wake(); const wanted = ready ? Math.min(1, sun) : 0; day += (wanted - day) * k; if (Math.abs(wanted - day) < 0.002) day = wanted;
    const light = (0.4 + 0.72 * Math.min(1.2, ceiling)) * (1 - 0.1 * day);
    for (const r of rooms) { const goal = r.hover ? 1.12 : 1; r.glow = (r.glow ?? 0) + (goal - (r.glow ?? 0)) * k; if (Math.abs(goal - r.glow) < 0.004) r.glow = goal; r.day.value = day; r.power.value = Math.max(0.04, r.on * light * r.glow); r.face.material.color.setScalar(Math.min(1, r.on * (1 - 0.2 * day))); r.letters.material.opacity = Math.min(1, 0.25 + r.on) * (1 - 0.1 * day); }
    treeDay.value = day; treePower.value = day + (1 - day) * (0.3 + 0.34 * Math.min(1.5, accent) + 0.3 * city);
    trees.forEach((o) => { o.rotation.y = Math.atan2(lab.camera.position.x - o.position.x, lab.camera.position.z - o.position.z) * 0.8; });
    const now = [day, ...rooms.map((r) => r.power.value), treePower.value].map((v) => v.toFixed(3)).join(); if (now !== before) { before = now; lab.touch(); }
  });
  onLanguage(paint); await document.fonts.load(`760 80px Archivo`); paint();

  return { parts: [...rooms.flatMap((r) => [r.group, r.sign])], hover(i) { rooms.forEach((r, k) => { r.hover = k + 1 === i; }); },
    /** Evening falls: one room after the other switches its light on. */
    async wakeUp() { const order = [3, 0, 5, 6, 1, 4, 2]; await m.play(async () => { await m.wait(0.35); for (const i of order) { m.tween(0.5, (e, x) => { rooms[i].on = x < 0.25 ? x * 2.4 : x < 0.4 ? 0.25 : e; }).catch(() => {}); await m.wait(0.24); } await m.wait(0.6); }); rooms.forEach((r) => { r.on = 1; }); },
    show: (i) => m.play(async () => { rooms.forEach((r) => { r.on = Math.max(r.on, 0.999); }); const to = FLOOR(i === ROOF + 1 ? 0 : i ? Math.floor((i - 1) / 2) : 2), from = lift.position.y; if (Math.abs(to - from) > 0.01) await m.tween(0.9 + Math.abs(to - from) / 3, (e) => { lift.position.y = from + (to - from) * e; }); }) };
}
