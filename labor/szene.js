// Shows the steps of a protocol with real-size tools. Everything visible follows from the parsed steps: volumes, levels, times and devices.
import { clear, inRoom } from '../assets/lab.js';

const TOP = 0.9;                                                    // height of the bench
export const PLACES = {                                             // where the tools stand: x to the right, z towards the visitor
  tube: [0, 0.27], rack: [-0.17, 0.2], bottles: [-0.36, 0.03], tips1000: [0.2, 0.06], tips200: [0.2, 0.17], waste: [0.33, 0.1],
  centrifuge: [0.62, -0.06], vortex: [-0.52, 0.06], ice: [-0.72, -0.12], heatblock: [-0.52, -0.2], timer: [0.06, 0.15],
};
// [camera, looks at, area in metres that has to be visible]
export const CAMERA = {
  all: [[0.22, 1.6, 2.4], [0, 1.3, -0.4], [2.95, 1.42], 50], tube: [[0.03, 0.99, 0.4], [0, 0.968, 0.27], [0.062, 0.082]], bottles: [[-0.14, 1.12, 0.5], [-0.2, 0.985, 0.12], [0.52, 0.24]],
  centrifuge: [[0.42, 1.42, 0.56], [0.58, 1.06, -0.03], [0.5, 0.42]], waste: [[0.28, 1.16, 0.62], [0.28, 0.99, 0.1], [0.42, 0.32]], vortex: [[-0.4, 1.14, 0.46], [-0.5, 1.02, 0.08], [0.3, 0.3]], ice: [[-0.55, 1.3, 0.36], [-0.71, 1.0, -0.1], [0.34, 0.28]], heatblock: [[-0.38, 1.27, 0.3], [-0.52, 1.0, -0.18], [0.34, 0.28]],
};
const LOOK = { water: ['#9fd0ea', 0.5], cells: ['#c9ab62', 0.9], lysed: ['#d8c88f', 0.6], flakes: ['#f2efe4', 0.9], clear: ['#b7d6e4', 0.45], dna: ['#8cc4f5', 0.55] };
const PALETTE = ['#8cc7e8', '#e9a7b8', '#a8d8a0', '#ecc27a', '#b9a7e6', '#7fd0c4', '#e8a07a', '#9fb3c8'];

/** Real shape of a 1.5 ml tube: a cone up to about 470 µl, then a cylinder. Returns the level in metres. */
export function level(volume) {
  const r0 = 1.2, r1 = 4.5, H = 16.5, cone = (Math.PI * H * (r0 * r0 + r0 * r1 + r1 * r1)) / 3;
  if (volume >= cone) return (H + (Math.min(volume, 1500) - cone) / (Math.PI * r1 * r1) + 0.8) / 1000;
  let low = 0, high = H; for (let i = 0; i < 24; i++) { const h = (low + high) / 2, r = r0 + ((r1 - r0) * h) / H; ((Math.PI * h * (r0 * r0 + r0 * r + r * r)) / 3 < volume) ? (low = h) : (high = h); }
  return (low + 0.8) / 1000;
}

/** frame(view, seconds): moves the camera to a view with [from, to, size]. */
export async function createProtocolScene(lab, frame) {
  const { T, equipment } = lab, tools = (await new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder).loadAsync(new URL('../assets/lab/tools.glb', import.meta.url).href)).scene, node = (n) => tools.getObjectByName(n), stage = new T.Group(); equipment.add(stage);
  const looks = { t_clear: { opacity: 0.1, roughness: 0.05 }, t_smoke: { opacity: 0.38, roughness: 0.05 }, t_frost: { opacity: 0.62, roughness: 0.4 } }, made = new Map();
  tools.traverse((o) => {
    if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
    const m = o.material; if (!made.has(m.name)) { const l = looks[m.name]; made.set(m.name, (l ? clear : inRoom)(l ? new T.MeshPhysicalMaterial({ color: m.color, transparent: true, depthWrite: false, side: T.DoubleSide, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.3, ...l }) : m)); }
    o.material = made.get(m.name); if (looks[m.name]) { o.renderOrder = 3; o.castShadow = m.name === 't_frost'; }
  });
  const place = (name, [x, z], y = TOP) => { const o = node(name).clone(true); o.position.set(x, y, z); stage.add(o); return o; };
  const liquidMaterial = (colour, opacity) => inRoom(new T.MeshPhysicalMaterial({ color: colour, transparent: true, opacity, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 }));

  // Text on labels and displays
  function sign(w, h, px = 256) {
    const c = document.createElement('canvas'); c.width = px; c.height = Math.round((px * h) / w); const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, toneMapped: false })); let old = '';
    return { mesh, write(lines, { back = '#0b1216', ink = '#dff6ff' } = {}) { const key = lines.join('|') + back; if (key === old) return; old = key; g.fillStyle = back; g.fillRect(0, 0, c.width, c.height); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((line, i) => { let size = (c.height / lines.length) * (i ? 0.5 : 0.62); do { g.font = `600 ${size}px Archivo, sans-serif`; size *= 0.92; } while (g.measureText(line).width > c.width * 0.9 && size > 8); g.fillText(line, c.width / 2, (c.height * (i + 0.5)) / lines.length); }); t.needsUpdate = true; } };
  }
  const label = (text, note) => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#f7f7f3'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#1f6f8b'; g.fillRect(0, 0, 512, 34); g.fillStyle = '#16232b'; g.textAlign = 'center'; g.textBaseline = 'middle'; let size = 104; do { g.font = `700 ${size}px Archivo, sans-serif`; size -= 4; } while (g.measureText(text).width > 270 && size > 20); g.fillText(text, 256, note ? 118 : 146); if (note) { g.font = '700 48px Archivo, sans-serif'; g.fillStyle = note.startsWith('✓') ? '#0d6b4c' : '#b3261e'; g.fillText(note, 256, 206); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return new T.Mesh(new T.CylinderGeometry(0.0227, 0.0227, 0.034, 48, 1, true, -1.35, 2.7), inRoom(new T.MeshStandardMaterial({ map: t, roughness: 0.6 }))); };

  // A vessel with a liquid whose level follows the volume
  function vessel(name) {
    const o = node(name).clone(true), group = new T.Group(); group.add(o); stage.add(group);
    const fill = new T.Mesh(new T.PlaneGeometry(0.001, 0.001), liquidMaterial(LOOK.water[0], 0.4)); fill.renderOrder = 1; group.add(fill);
    const pellet = new T.Mesh(new T.SphereGeometry(0.0021, 24, 16), inRoom(new T.MeshStandardMaterial({ color: '#e9e0c6', roughness: 0.9 }))); pellet.scale.set(1, 1.5, 0.8); pellet.position.set(0, 0.0032, -0.0004); pellet.visible = false; group.add(pellet);
    let shown = -1; const v = { group, body: o, fill, pellet, volume: 0,
      set(volume, look) { v.volume = volume; const h = level(volume); if (Math.abs(h - shown) > 0.00005) { shown = h; fill.geometry.dispose(); const top = Math.min(h, 0.0173), r = (y) => 0.0011 + (0.0034 * Math.max(0, y - 0.0008)) / 0.0165, pts = [new T.Vector2(0, 0.0008), new T.Vector2(r(0.0008), 0.0009), new T.Vector2(r(top), top)]; if (h > 0.0173) pts.push(new T.Vector2(0.0045, h)); const R = pts.at(-1).x; pts.push(new T.Vector2(R * 0.86, h - 0.0003), new T.Vector2(0, h - 0.00045)); fill.geometry = new T.LatheGeometry(pts, 40); } fill.visible = volume > 1; if (look) { fill.material.color.set(look[0]); fill.material.opacity = look[1]; } } };
    return v;
  }
  const flakes = new T.InstancedMesh(new T.IcosahedronGeometry(0.00042, 0), inRoom(new T.MeshStandardMaterial({ color: '#fbf8ee', roughness: 0.95 })), 150), seeds = Array.from({ length: 150 }, () => [Math.random(), Math.random() * 6.28, Math.random(), Math.random()]); flakes.visible = false; flakes.frustumCulled = false;

  let world = null, plan = null, looksAfter = null;
  /** Puts exactly the tools on the bench that this protocol needs. */
  function build(protocol, details) {
    stage.clear(); plan = protocol; looksAfter = details; const need = new Set(protocol.devices); const w = { need, bottles: new Map() };
    place('rack', PLACES.rack); w.timer = place('timer', PLACES.timer); w.timer.rotation.y = 0.25; w.clock = sign(0.054, 0.024); w.clock.mesh.position.set(0, 0.0345, 0.0212); w.clock.mesh.rotation.x = -0.425; w.timer.add(w.clock.mesh);
    for (const n of ['tips1000', 'tips200', 'waste', 'vortex', 'ice', 'heatblock']) if (need.has(n)) w[n] = place(n, PLACES[n]);
    if (w.ice) { const crumbs = new T.InstancedMesh(new T.IcosahedronGeometry(0.0085, 0), inRoom(new T.MeshPhysicalMaterial({ color: '#e6f4fb', roughness: 0.12, transparent: true, opacity: 0.82, clearcoat: 1 })), 170), d = new T.Object3D(); for (let i = 0; i < 170; i++) { const a = i * 2.4, r = Math.sqrt(i / 170) * 0.083; d.position.set(Math.cos(a) * r, 0.108 + Math.sin(i * 7.1) * 0.006, Math.sin(a) * r); d.rotation.set(i, i * 2, 0); d.scale.setScalar(0.7 + ((i * 37) % 10) / 14); d.updateMatrix(); crumbs.setMatrixAt(i, d.matrix); } w.ice.add(crumbs); }
    if (w.heatblock) { w.heat = sign(0.12, 0.032); w.heat.mesh.position.set(0, 0.0732, 0.0983); w.heat.mesh.rotation.x = -0.62; w.heatblock.add(w.heat.mesh); w.heat.write(['37 °C']); }
    if (need.has('centrifuge')) { w.centrifuge = place('centrifuge', PLACES.centrifuge); w.centrifuge.rotation.y = -0.18; w.lid = w.centrifuge.getObjectByName('centrifuge_lid'); w.rotor = w.centrifuge.getObjectByName('rotor'); w.panel = sign(0.22, 0.05, 512); w.panel.mesh.position.set(0, 0.1384, 0.181); w.panel.mesh.rotation.x = -0.905; w.centrifuge.add(w.panel.mesh); w.panel.write(['0 rpm', '0:00']); w.lid.rotation.x = -1.25; w.balance = vessel('tube'); }
    protocol.liquids.slice(0, 10).forEach(({ name }, i) => { const b = place('bottle', [PLACES.bottles[0] + (i % 5) * 0.052, PLACES.bottles[1] - Math.floor(i / 5) * 0.06]); const kurz = name.replace(/^(?:Puffer|Buffer)\s+/i, ''), short = label(kurz, details?.zusatz?.[kurz]); short.position.y = 0.032; b.add(short); const colour = details?.neutral === false ? '#d9e9ef' : PALETTE[i % PALETTE.length]; const fill = new T.Mesh(new T.CylinderGeometry(0.0208, 0.0208, 0.046, 40), liquidMaterial(colour, 0.55)); fill.position.y = 0.0265; b.add(fill); b.colour = colour; b.cap = b.getObjectByName('bottle_cap'); w.bottles.set(name, b); });
    const holder = new T.Group(), steel = made.get('t_steel'), piece = (geometry, x, y, z = 0) => { const m = new T.Mesh(geometry, steel); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; holder.add(m); return m; };
    piece(new T.CylinderGeometry(0.019, 0.0195, 0.005, 64), 0, 0.0025); piece(new T.CylinderGeometry(0.0014, 0.0014, 0.072, 20), 0, 0.038, -0.0125); piece(new T.TorusGeometry(0.0061, 0.0008, 16, 64), 0, 0.0685).rotation.x = Math.PI / 2; piece(new T.CylinderGeometry(0.0009, 0.0009, 0.007, 16), 0, 0.0685, -0.0094).rotation.x = Math.PI / 2; holder.position.set(hero[0], TOP, hero[2]); stage.add(holder);
    w.tube = vessel('tube'); w.tube.group.add(flakes); w.column = vessel('column'); w.below = vessel('collection'); w.fresh = vessel('tube');
    for (const n of ['p1000', 'p200']) if (need.has(n)) { w[n] = place(n, [n === 'p1000' ? 0.29 : 0.34, -0.08]); const drop = new T.Mesh(new T.CylinderGeometry(n === 'p1000' ? 0.0028 : 0.0021, 0.0005, 0.04, 20), liquidMaterial('#8cc7e8', 0.6)); drop.position.y = 0.0205; drop.visible = false; w[n].add(drop); w[n].drop = drop; w[n].tip = w[n].getObjectByName(`${n}_tip`); w[n].plunger = w[n].getObjectByName(`${n}_plunger`); w[n].press = w[n].plunger.position.y; w[n].home = [w[n].position.x, TOP + 0.13, w[n].position.z]; w[n].position.y = TOP + 0.13; w[n].tip.visible = false; const stand = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, 0.27, 20), made.get('t_steel')); stand.position.set(w[n].position.x, TOP + 0.135, w[n].position.z - 0.03); const arm = new T.Mesh(new T.BoxGeometry(0.012, 0.006, 0.03), made.get('t_grey')); arm.position.set(w[n].position.x, TOP + 0.262, w[n].position.z - 0.016); const foot = new T.Mesh(new T.CylinderGeometry(0.032, 0.034, 0.008, 40), made.get('t_grey')); foot.position.set(w[n].position.x, TOP + 0.004, w[n].position.z - 0.03); for (const o of [stand, arm, foot]) { o.castShadow = true; stage.add(o); } }
    world = w; rest(0);
  }
  const hero = [PLACES.tube[0], TOP + 0.04, PLACES.tube[1]], back = [PLACES.rack[0] + 0.06, TOP + 0.0052, PLACES.rack[1] + 0.017];
  const mode = (i) => { const s = plan.steps.slice(0, i); return s.some((x) => x.to === 'column' || x.action === 'newtube') ? 'column' : 'tube'; };
  const lookAt = (i) => (looksAfter?.look?.[i - 1] ? LOOK[looksAfter.look[i - 1]] : null) ?? mixed(i);
  function mixed(i) { let sum = 0; const c = new T.Color(0, 0, 0); for (const s of plan.steps.slice(0, i)) { if (s.action === 'add' && s.to === 'tube') { const b = world.bottles.get(s.liquid); c.add(new T.Color(b?.colour ?? '#bcdcec').multiplyScalar(s.volume)); sum += s.volume; } } return sum ? [`#${c.multiplyScalar(1 / sum).getHexString()}`, 0.5] : LOOK.water; }
  /** The bench exactly as it is before step i. Used for jumping and after every animation, so the picture can never drift from the protocol. */
  function rest(i) {
    const w = world, after = i ? plan.steps[i - 1].after : { tube: 0, pellet: !!looksAfter?.startPellet, column: null, flow: 0 }, m = mode(i);
    for (const v of [w.tube, w.column, w.below, w.fresh]) { v.group.rotation.set(0, 0, 0); v.group.visible = false; v.pellet.visible = false; v.set(0); }
    flakes.visible = false; const lid = w.tube.body.getObjectByName('tube_lid'); lid.rotation.x = -2.1; w.freshLid = w.fresh.body.getObjectByName('tube_lid'); w.freshLid.rotation.x = -2.1;
    w.tube.group.visible = true; w.tube.group.position.set(...(m === 'tube' ? hero : back)); w.tube.set(after.tube, lookAt(i)); w.tube.pellet.visible = after.pellet; w.tube.pellet.material.color.set(looksAfter?.look && i > 5 ? '#f6f3ea' : '#dcc792'); w.tube.pellet.scale.set(1, looksAfter?.look && i > 5 ? 2.2 : 1.5, 0.8); flakes.visible = looksAfter?.look?.[i - 1] === 'flakes';
    if (m === 'column') { const last = plan.steps.slice(0, i).some((s) => s.action === 'newtube'), under = last ? w.fresh : w.below; w.column.group.visible = under.group.visible = true; under.group.position.set(...hero); w.column.group.position.set(hero[0], hero[1] + 0.0105, hero[2]); under.set(after.flow, last ? LOOK.dna : LOOK.clear); w.under = under; w.column.fill.visible = false; w.column.set(0); columnFill(after.column ?? 0); }
    for (const n of ['p1000', 'p200']) if (w[n]) { w[n].position.set(...w[n].home); w[n].rotation.set(0, 0, 0); w[n].tip.visible = w[n].drop.visible = false; w[n].plunger.position.y = w[n].press; }
    for (const b of w.bottles.values()) { b.cap.position.set(0, 0.073, 0); b.cap.visible = true; }
    if (w.centrifuge) { w.lid.rotation.x = -1.25; w.balance.group.visible = false; w.panel.write(['0 rpm', '0:00']); } w.clock.write(['0:00']);
  }
  function columnFill(volume, colour = LOOK.clear) { const f = world.column.fill; f.visible = volume > 1; if (!f.visible) return; const h = Math.min(0.0165, volume / 55000); f.geometry.dispose(); f.geometry = new T.CylinderGeometry(0.0039, 0.0039, h, 36); f.position.y = 0.0113 + h / 2; f.material.color.set(colour[0]); f.material.opacity = colour[1]; }

  // Small tools for movement. A token stops everything at once when the visitor jumps.
  let token = 0; const stopped = Symbol('stopped'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const tween = (seconds, step) => new Promise((ok, no) => { const mine = token; let t = 0; const off = lab.tick((dt) => { if (mine !== token) { off(); no(stopped); return; } t = calm.matches ? 1 : Math.min(1, t + dt / seconds); step(t * t * (3 - 2 * t), t); if (t === 1) { off(); ok(); } }); });
  const v3 = (p) => new T.Vector3(...p);
  const move = (o, to, seconds = 0.6, arc = 0) => { const a = o.position.clone(), b = v3(to); return tween(seconds, (e) => { o.position.lerpVectors(a, b, e); o.position.y += Math.sin(Math.PI * e) * arc; }); };
  const look = (name) => frame(CAMERA[name], 1.1);
  const clock = (min) => { const s = Math.round(min * 60); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:00` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const wobble = () => { const d = new T.Object3D(); return (time) => { const v = world.tube.volume, h = level(v); seeds.forEach(([a, b, c, e], i) => { const y = 0.0015 + a * Math.max(0, h - 0.003), r = (0.001 + 0.0032 * Math.min(1, y / 0.0165)) * Math.sqrt(c) * 0.95; d.position.set(Math.cos(b + time * 0.2 * e) * r, y + Math.sin(time * 0.6 + b) * 0.0004, Math.sin(b + time * 0.2 * e) * r); d.rotation.set(b, a * 6, time * e); d.scale.setScalar(0.6 + e * 1.3); d.updateMatrix(); flakes.setMatrixAt(i, d.matrix); }); flakes.instanceMatrix.needsUpdate = true; }; };
  const stir = wobble(); let floating = 0; lab.tick((dt, time) => { floating = flakes.visible ? floating + dt : 0; if (flakes.visible && floating < 4) stir(time); });   // after a while they hang still, as in the real tube

  async function pipette(s, source, colour, i) {
    const w = world, p = w[s.pipette], box = w[s.pipette === 'p1000' ? 'tips1000' : 'tips200'], tall = s.pipette === 'p1000' ? 0.071 : 0.051;
    look('waste'); await move(p, [box.position.x, TOP + 0.13, box.position.z], 0.7, 0.03); await move(p, [box.position.x, TOP + 0.075 - tall + 0.012, box.position.z], 0.35); p.tip.visible = true; await move(p, [box.position.x, TOP + 0.13, box.position.z], 0.4);
    const target = s.to === 'column' ? [hero[0], hero[1] + 0.03, hero[2]] : [hero[0], hero[1] + 0.03, hero[2]], from = s.to === 'column' ? w.column.colVolume ?? (i ? plan.steps[i - 1].after.column ?? 0 : 0) : i ? plan.steps[i - 1].after.tube : 0;
    for (let k = 0; k < s.strokes; k++) {
      look(source.camera); if (source.open) await source.open(); await move(p, [source.at[0], source.at[1] + 0.06, source.at[2]], 0.7, 0.04); await tween(0.2, (e) => { p.plunger.position.y = p.press - 0.012 * e; }); await move(p, source.at, 0.4);
      p.drop.visible = true; p.drop.material.color.set(colour); await tween(0.7, (e) => { p.plunger.position.y = p.press - 0.012 * (1 - e); p.drop.scale.set(0.35 + 0.65 * e, Math.max(0.03, e), 0.35 + 0.65 * e); p.drop.position.y = 0.0005 + 0.02 * Math.max(0.03, e); source.take?.((k + e) / s.strokes); }); await move(p, [source.at[0], source.at[1] + 0.07, source.at[2]], 0.4);
      look('tube'); await move(p, [target[0], target[1] + 0.045, target[2]], 0.7, 0.04); await move(p, target, 0.35);
      await tween(1.1, (e) => { p.plunger.position.y = p.press - 0.012 * e; const k2 = 1 - e; p.drop.visible = k2 > 0.02; p.drop.scale.set(0.35 + 0.65 * k2, Math.max(0.03, k2), 0.35 + 0.65 * k2); p.drop.position.y = 0.0005 + 0.02 * Math.max(0.03, k2); const part = (k + e) / s.strokes; if (s.to === 'column') columnFill(from + s.volume * part, LOOK.clear); else w.tube.set(from + s.volume * part, e > 0.5 ? lookAt(i + 1) : undefined); });
      await move(p, [target[0], target[1] + 0.05, target[2]], 0.35); p.plunger.position.y = p.press;
    }
    if (source.close) await source.close();
    if (w.waste) { await move(p, [w.waste.position.x, TOP + 0.13, w.waste.position.z], 0.6, 0.03); } p.tip.visible = false; await move(p, p.home, 0.6, 0.03);
  }
  const holding = () => { const w = world; return mode(plan.current) === 'column' ? [w.under.group, w.column.group] : [w.tube.group]; };
  async function carry(to, seconds = 0.8, arc = 0.06) { const parts = holding(), a = parts.map((p) => p.position.clone()), d = v3(to).sub(a[0]); await tween(seconds, (e) => parts.forEach((p, k) => { p.position.copy(a[k]).addScaledVector(d, e); p.position.y += Math.sin(Math.PI * e) * arc; })); }
  const lidOf = () => (mode(plan.current) === 'column' ? null : world.tube.body.getObjectByName('tube_lid'));
  const closeLid = async (shut) => { const l = lidOf(); if (l) await tween(0.35, (e) => { l.rotation.x = -2.1 * (shut ? 1 - e : e); }); };
  const settle = () => { const w = world; w.tube.pellet.material.color.set(looksAfter?.look ? '#f6f3ea' : '#dcc792'); };

  const DO = {
    async add(s, i) { const b = world.bottles.get(s.liquid) ?? [...world.bottles.values()][0]; if (!b) return; const at = [b.position.x, TOP + 0.02, b.position.z]; await pipette(s, { at, camera: 'bottles', open: () => tween(0.45, (e) => { b.cap.position.set(0.04 * e, 0.073 + Math.sin(e * Math.PI) * 0.035 - 0.073 * e, 0.012 * e); }), close: () => tween(0.4, (e) => { b.cap.position.set(0.04 * (1 - e), 0.073 * e + Math.sin(e * Math.PI) * 0.035, 0.012 * (1 - e)); }) }, b.colour, i); },
    async transfer(s, i) { const w = world; if (s.to === 'column') { w.column.group.visible = w.below.group.visible = true; w.under = w.below; await look('tube'); await move(w.tube.group, back, 0.7, 0.05); w.below.group.position.set(hero[0], hero[1] + 0.09, hero[2]); w.column.group.position.set(hero[0], hero[1] + 0.13, hero[2]); await Promise.all([move(w.below.group, hero, 0.6), move(w.column.group, [hero[0], hero[1] + 0.0105, hero[2]], 0.9)]); } const from = i ? plan.steps[i - 1].after.tube : 0; await pipette(s, { at: [back[0], back[1] + level(from) * 0.45 + 0.004, back[2]], camera: 'tube', take: (e) => w.tube.set(from - Math.min(from, s.volume) * e) }, LOOK.clear[0], i); },
    async resuspend(s, i) { const w = world, p = w.p1000 ?? w.p200; look('tube'); if (p) { p.tip.visible = true; await move(p, [hero[0], hero[1] + 0.07, hero[2]], 0.8, 0.04); await move(p, [hero[0], hero[1] + 0.012, hero[2]], 0.35); } const a = new T.Color(w.tube.fill.material.color), b = lookAt(i + 1), o = w.tube.fill.material.opacity, V = w.tube.volume; await tween(3.2, (e, t) => { const wave = Math.abs(Math.sin(t * Math.PI * 4)); if (p) { p.plunger.position.y = p.press - 0.012 * (1 - wave); p.drop.visible = wave > 0.05; p.drop.material.color.set(b[0]); p.drop.scale.set(0.35 + 0.65 * wave, Math.max(0.03, wave), 0.35 + 0.65 * wave); p.drop.position.y = 0.0005 + 0.02 * Math.max(0.03, wave); } w.tube.set(V * (1 - 0.35 * wave)); w.tube.fill.material.color.copy(a).lerp(new T.Color(b[0]), e); w.tube.fill.material.opacity = o + (b[1] - o) * e; w.tube.pellet.scale.setScalar(Math.max(0.01, 1 - e)); }); w.tube.pellet.visible = false; if (p) { p.drop.visible = false; await move(p, [hero[0], hero[1] + 0.09, hero[2]], 0.4); p.tip.visible = false; await move(p, p.home, 0.6, 0.03); } },
    async invert(s, i) { const w = world, n = s.times ?? 5; look('tube'); await closeLid(true); const parts = holding(), y = parts.map((p) => p.position.y); const target = lookAt(i + 1), a = w.tube.fill.material.color.clone(), o = w.tube.fill.material.opacity; await tween(Math.min(7, n * 0.95), (_, t) => { const turn = (1 - Math.cos(t * Math.PI * 2 * n)) / 2; parts.forEach((p, k) => { p.rotation.z = Math.PI * turn; p.position.y = y[k] + 0.036 * turn; }); w.tube.fill.position.y = 0; w.tube.fill.material.color.copy(a).lerp(new T.Color(target[0]), t); w.tube.fill.material.opacity = o + (target[1] - o) * t; flakes.visible = looksAfter?.look?.[i] === 'flakes' && t > 0.15; w.clock.write([`${Math.min(n, Math.floor(t * n) + 1)} / ${n}`]); }); await closeLid(false); },
    async vortex(s) { const w = world; look('vortex'); await closeLid(true); const at = [w.vortex.position.x, TOP + 0.127, w.vortex.position.z]; await carry(at, 0.9); const parts = holding(), p0 = parts.map((p) => p.position.clone()); await tween(2.4, (_, t) => parts.forEach((p, k) => { const a = t * 130; p.position.set(p0[k].x + Math.cos(a) * 0.0016, p0[k].y, p0[k].z + Math.sin(a) * 0.0016); w.clock.write([clock((s.minutes ?? 0.1) * t)]); })); look('tube'); await carry(hero, 0.9); await closeLid(false); },
    async spin(s, i) {
      const w = world, c = w.centrifuge, seconds = 5; look('centrifuge'); await closeLid(true);
      const slot = (k) => { const a = (k / 24) * Math.PI * 2 - w.rotor.rotation.y; return c.localToWorld(new T.Vector3(w.rotor.position.x + 0.0705 * Math.cos(a), w.rotor.position.y - 0.012, w.rotor.position.z - 0.0705 * Math.sin(-a))).toArray(); };
      w.rotor.rotation.y = 0; const mine = slot(6), other = slot(18); await carry(mine, 1.2, 0.12); const b = w.balance; b.group.visible = true; b.set(plan.steps[i].with === 'column' ? 600 : plan.steps[i].after.tube, ['#cfe3ee', 0.35]); b.body.getObjectByName('tube_lid').rotation.x = 0; b.group.position.set(other[0], other[1] + 0.14, other[2]); await move(b.group, other, 0.7);
      await tween(0.7, (e) => { w.lid.rotation.x = -1.25 * (1 - e); });
      const parts = [...holding(), b.group], rel = parts.map((p) => w.rotor.worldToLocal(p.position.clone())), full = s.speed?.value ?? 0, unit = s.speed?.unit ?? 'rpm', min = s.minutes ?? 0; let turn = 0;
      await tween(seconds, (_, t) => { const ramp = Math.min(1, t * 5, (1 - t) * 5); turn += ramp * 0.55; w.rotor.rotation.y = turn; w.rotor.updateWorldMatrix(true, false); parts.forEach((p, k) => p.position.copy(w.rotor.localToWorld(rel[k].clone()))); w.panel.write([full ? `${Math.round((full * ramp) / 100) * 100} ${unit}` : '? rpm', s.minutes === null ? '?' : clock(min * (1 - t))]); w.clock.write([s.minutes === null ? '?' : clock(min * t)]); });
      w.rotor.rotation.y = 0; w.rotor.updateWorldMatrix(true, false); parts.forEach((p, k) => p.position.copy(w.rotor.localToWorld(rel[k].clone())));
      const after = s.after; if (s.with === 'column') { columnFill(0); w.under.set(after.flow, w.under === w.fresh ? LOOK.dna : LOOK.clear); } else { w.tube.set(after.tube, lookAt(i + 1)); flakes.visible = false; w.tube.pellet.visible = true; w.tube.pellet.scale.set(1, 2.2, 0.8); settle(); }
      await tween(0.6, (e) => { w.lid.rotation.x = -1.25 * e; }); b.group.visible = false; look('tube'); await carry(hero, 1.2, 0.12); await closeLid(false); await tween(0.8, () => {});
    },
    async discard(s, i) { const w = world, flow = s.what === 'flow' && mode(i) === 'column', cup = flow ? w.under : w.tube, V = cup.volume; look('waste'); if (flow) await move(w.column.group, [hero[0] - 0.04, hero[1] + 0.05, hero[2]], 0.4); const over = [w.waste.position.x - 0.026, TOP + 0.142, w.waste.position.z]; await move(cup.group, over, 0.8, 0.04); await tween(0.9, (e) => { cup.group.rotation.z = -2.1 * e; cup.set(V * (1 - e)); }); await tween(0.4, (e) => { cup.group.rotation.z = -2.1 * (1 - e); }); look('tube'); await move(cup.group, hero, 0.8, 0.04); if (flow) await move(w.column.group, [hero[0], hero[1] + 0.0105, hero[2]], 0.45); },
    async newtube() { const w = world; look('tube'); await move(w.column.group, [hero[0], hero[1] + 0.06, hero[2]], 0.5); if (w.under) await move(w.under.group, [hero[0] - 0.12, hero[1] - 0.03, hero[2]], 0.6); w.fresh.group.visible = true; w.fresh.set(0); w.fresh.group.position.set(hero[0] + 0.1, hero[1] + 0.02, hero[2]); await move(w.fresh.group, hero, 0.7); w.column.group.visible = true; await move(w.column.group, [hero[0], hero[1] + 0.0105, hero[2]], 0.5); w.under = w.fresh; },
    async wait(s) { const w = world, where = s.where, home = where === 'bench' ? null : where === 'ice' ? [w.ice.position.x, TOP + 0.097, w.ice.position.z] : [w.heatblock.position.x + 0.0115, TOP + 0.093, w.heatblock.position.z - 0.0105]; if (home) { look(where === 'ice' ? 'ice' : 'heatblock'); await closeLid(true); if (w.heat) w.heat.write([`${s.celsius} °C`]); await carry(home, 1.1, 0.12); } else look('tube'); await tween(2.6, (_, t) => w.clock.write([s.minutes === null ? '?' : clock(s.minutes * t)])); if (home) { look('tube'); await carry(hero, 1.1, 0.12); await closeLid(false); } },
  };
  return {
    build, show(i) { token++; plan.current = i; rest(i); },
    /** Plays step i. Resolves to true when it was shown to the end, and false when the visitor jumped away. */
    async play(i) {
      token++; plan.current = i; rest(i); const s = plan.steps[i];
      try { if (DO[s.action]) await DO[s.action](s, i); else await tween(1.6, () => {}); rest(i + 1); return true; } catch (e) { if (e === stopped) return false; throw e; }
    },
  };
}
