// Writes the process of every project as a real BPMN 2.0 file and as a picture. Both come from the same data in prozesse.mjs.
// node tools/bpmn.mjs [project]   ->   <project>/prozess.de.bpmn, prozess.de.svg, prozess.en.bpmn, prozess.en.svg, prozess.json
import { mkdirSync, writeFileSync } from 'node:fs';
import { PROZESSE } from './prozesse.mjs';

const COL = 186, LANE = 178, HEAD = 48, LEFT = 64, TASK = [152, 96], EVENT = 40, GATE = 58, JOIN = 38, DATA = [42, 52], FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const TAG = { task: 'task', service: 'serviceTask', script: 'scriptTask', rules: 'businessRuleTask', user: 'userTask', send: 'sendTask', xor: 'exclusiveGateway', join: 'exclusiveGateway', start: 'startEvent', message: 'startEvent', timer: 'startEvent', end: 'endEvent', file: 'dataObjectReference', store: 'dataStoreReference' };
const isTask = (n) => ['task', 'service', 'script', 'rules', 'user', 'send'].includes(n.type), isData = (n) => n.type === 'file' || n.type === 'store', isEvent = (n) => ['start', 'message', 'timer', 'end'].includes(n.type);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\n/g, '&#10;');

/** Places every element on a grid: at = [column, lane, shift down in pixels]. */
function layout(p, l) {
  const heights = p.lanes.map((x) => x[2] ?? LANE), tops = heights.map((_, i) => heights.slice(0, i).reduce((a, b) => a + b, 0)), places = Object.values(p.nodes).map((n) => n.at[0]), first = Math.min(...places), cols = Math.max(...places) - first + 1;
  const width = LEFT + cols * COL + 14, height = heights.reduce((a, b) => a + b, 0), nodes = {};
  for (const [id, n] of Object.entries(p.nodes)) {
    const [w, h] = isTask(n) ? TASK : isData(n) ? DATA : n.type === 'xor' ? [GATE, GATE] : n.type === 'join' ? [JOIN, JOIN] : [EVENT, EVENT], cx = LEFT + 8 + (n.at[0] - first + 0.5) * COL, cy = HEAD + tops[n.at[1]] + heights[n.at[1]] / 2 + (n.at[2] ?? 0);
    nodes[id] = { id, ...n, name: n.text?.[l] ?? '', x: cx - w / 2, y: cy - h / 2, w, h, cx, cy };
  }
  const flows = p.flows.map(([from, to, label, way], i) => { const a = nodes[from], b = nodes[to]; if (!a || !b) throw new Error(`flow ${from} ${to}`); return { id: `flow_${i + 1}`, a, b, label: label ? label[l] : '', points: route(a, b, way) }; });
  const links = Object.values(nodes).filter(isData).flatMap((d) => d.of.map((id, i) => { const q = nodes[id], write = d.write?.includes(id), points = straight(d, q); return { id: `link_${d.id}_${i + 1}`, data: d, task: q, write, points: write ? points.reverse() : points }; }));
  return { ...p, title: p.title[l], pool: p.pool[l], width, height: height + HEAD, heights, tops, nodes, flows, links, l };
}
const side = (n, s) => ({ r: [n.x + n.w, n.cy], l: [n.x, n.cy], t: [n.cx, n.y], b: [n.cx, n.y + n.h] })[s];
/** Right-angled way from one element to the next. way: which sides to use, for example "bl" leaves below and arrives from the left. */
function route(a, b, way) {
  const down = b.cy > a.cy + 6, up = b.cy < a.cy - 6; way ??= !down && !up ? 'rl' : a.type === 'xor' ? (b.cx > a.cx + 20 ? (down ? 'bl' : 'tl') : down ? 'bt' : 'tb') : 'rl';
  const [s, e] = [side(a, way[0]), side(b, way[1])], far = way.length > 2 ? Number(way.slice(2)) : 0;
  if (way === 'lr' || way === 'll') return Math.abs(s[1] - e[1]) < 1 ? [s, e] : [s, [(s[0] + e[0]) / 2, s[1]], [(s[0] + e[0]) / 2, e[1]], e];
  if (way.startsWith('rl')) { if (Math.abs(s[1] - e[1]) < 1) return [s, e]; const m = far ? s[0] + far : (s[0] + e[0]) / 2; return [s, [m, s[1]], [m, e[1]], e]; }
  if (way.startsWith('bl') || way.startsWith('tl') || way.startsWith('br') || way.startsWith('tr')) return [s, [s[0], e[1]], e];
  if (way.startsWith('rt') || way.startsWith('rb') || way.startsWith('lb') || way.startsWith('lt')) return [s, [e[0], s[1]], e];
  if (way.startsWith('bb') || way.startsWith('tt')) { const y = s[1] + (way[0] === 'b' ? 1 : -1) * (far || 26); return [s, [s[0], y], [e[0], y], e]; }
  if (Math.abs(s[0] - e[0]) < 1) return [s, e]; const m = (s[1] + e[1]) / 2; return [s, [s[0], m], [e[0], m], e];
}
function straight(d, q) { const above = d.cy < q.cy - 30, below = d.cy > q.cy + 30; if (Math.abs(d.cx - q.cx) < 60 && (above || below)) return above ? [[d.cx, d.y + d.h], [d.cx, q.y]] : [[d.cx, d.y], [d.cx, q.y + q.h]]; return d.cx < q.cx ? [[d.x + d.w, d.cy], [q.x, d.cy < q.y || d.cy > q.y + q.h ? q.cy : d.cy]] : [[d.x, d.cy], [q.x + q.w, d.cy < q.y || d.cy > q.y + q.h ? q.cy : d.cy]]; }

// ---------- BPMN 2.0 ----------
function xml(m, key) {
  const box = (x, y, w, h) => `<dc:Bounds x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(w)}" height="${Math.round(h)}"/>`, way = (pts) => pts.map(([x, y]) => `<di:waypoint x="${Math.round(x)}" y="${Math.round(y)}"/>`).join('');
  const all = Object.values(m.nodes), inLane = m.lanes.map((_, i) => all.filter((n) => n.at[1] === i));
  const body = all.map((n) => {
    if (isData(n)) return n.type === 'file' ? `<bpmn:dataObjectReference id="${n.id}" name="${esc(n.name)}" dataObjectRef="${n.id}_object"/><bpmn:dataObject id="${n.id}_object"/>` : `<bpmn:dataStoreReference id="${n.id}" name="${esc(n.name)}"/>`;
    const flow = m.flows.filter((f) => f.b === n).map((f) => `<bpmn:incoming>${f.id}</bpmn:incoming>`).join('') + m.flows.filter((f) => f.a === n).map((f) => `<bpmn:outgoing>${f.id}</bpmn:outgoing>`).join('');
    const links = m.links.filter((x) => x.task === n), reads = links.filter((x) => !x.write), extra = n.type === 'message' ? `<bpmn:messageEventDefinition id="${n.id}_message"/>` : n.type === 'timer' ? `<bpmn:timerEventDefinition id="${n.id}_timer"/>` : '';
    const doc = n.about ? `<bpmn:documentation>${esc(n.about[m.l])}</bpmn:documentation>` : '';
    return `<bpmn:${TAG[n.type]} id="${n.id}"${n.name ? ` name="${esc(n.name)}"` : ''}>${doc}${flow}${reads.map((x) => `<bpmn:property id="${x.id}_place" name="__targetRef_placeholder"/>`).join('')}${reads.map((x) => `<bpmn:dataInputAssociation id="${x.id}"><bpmn:sourceRef>${x.data.id}</bpmn:sourceRef><bpmn:targetRef>${x.id}_place</bpmn:targetRef></bpmn:dataInputAssociation>`).join('')}${links.filter((x) => x.write).map((x) => `<bpmn:dataOutputAssociation id="${x.id}"><bpmn:targetRef>${x.data.id}</bpmn:targetRef></bpmn:dataOutputAssociation>`).join('')}${extra}</bpmn:${TAG[n.type]}>`;
  });
  const shapes = all.map((n) => `<bpmndi:BPMNShape id="${n.id}_di" bpmnElement="${n.id}"${n.type === 'xor' || n.type === 'join' ? ' isMarkerVisible="true"' : ''}>${box(n.x, n.y, n.w, n.h)}${isTask(n) || !n.name ? '' : `<bpmndi:BPMNLabel>${box(n.cx - 62, n.type === 'xor' ? n.y - 34 : n.y + n.h + 4, 124, 30)}</bpmndi:BPMNLabel>`}</bpmndi:BPMNShape>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" id="definitions_${key}" targetNamespace="https://anas9-8.github.io/${key}">
<bpmn:collaboration id="collaboration_${key}"><bpmn:participant id="pool_${key}" name="${esc(m.pool)}" processRef="process_${key}"/></bpmn:collaboration>
<bpmn:process id="process_${key}" name="${esc(m.title)}" isExecutable="false">
<bpmn:laneSet id="lanes_${key}">${m.lanes.map((x, i) => `<bpmn:lane id="lane_${i + 1}" name="${esc(x[m.l])}">${inLane[i].filter((n) => !isData(n)).map((n) => `<bpmn:flowNodeRef>${n.id}</bpmn:flowNodeRef>`).join('')}</bpmn:lane>`).join('')}</bpmn:laneSet>
${body.join('\n')}
${m.flows.map((f) => `<bpmn:sequenceFlow id="${f.id}"${f.label ? ` name="${esc(f.label)}"` : ''} sourceRef="${f.a.id}" targetRef="${f.b.id}"/>`).join('\n')}
</bpmn:process>
<bpmndi:BPMNDiagram id="diagram_${key}"><bpmndi:BPMNPlane id="plane_${key}" bpmnElement="collaboration_${key}">
<bpmndi:BPMNShape id="pool_${key}_di" bpmnElement="pool_${key}" isHorizontal="true">${box(4, HEAD, m.width - 8, m.height - HEAD)}</bpmndi:BPMNShape>
${m.lanes.map((_, i) => `<bpmndi:BPMNShape id="lane_${i + 1}_di" bpmnElement="lane_${i + 1}" isHorizontal="true">${box(34, HEAD + m.tops[i], m.width - 38, m.heights[i])}</bpmndi:BPMNShape>`).join('\n')}
${shapes.join('\n')}
${m.flows.map((f) => `<bpmndi:BPMNEdge id="${f.id}_di" bpmnElement="${f.id}">${way(f.points)}${f.label ? `<bpmndi:BPMNLabel>${box(...labelBox(f))}</bpmndi:BPMNLabel>` : ''}</bpmndi:BPMNEdge>`).join('\n')}
${m.links.map((x) => `<bpmndi:BPMNEdge id="${x.id}_di" bpmnElement="${x.id}">${way(x.points)}</bpmndi:BPMNEdge>`).join('\n')}
</bpmndi:BPMNPlane></bpmndi:BPMNDiagram>
</bpmn:definitions>
`;
}
/** The word on an arrow stands next to its first piece. */
function labelBox(f) { const [[x, y], [u, v]] = f.points, w = f.label.length * 8 + 8; return Math.abs(y - v) < 1 ? [u > x ? x + 5 : x - w - 5, y - 22, w, 18] : [x + 6, v > y ? y + 6 : y - 24, w, 18]; }

// ---------- picture ----------
const INK = '#14242e', LINE = '#33474f', SOFT = '#5b6d76', LANES = ['#e8f1f8', '#e9f6ef', '#fdf3e1', '#f3edf9'], EDGE = ['#2f6f9f', '#1f7a56', '#a8650c', '#6b4a9c'];
const ICON = { service: 'M8 1.6l1 2 2.2-.5.6 2.2 2.1.7-.6 2.1 1.5 1.6-1.7 1.4.4 2.2-2.2.3-.8 2-2-.9-2 .9-.8-2-2.2-.3.4-2.2L1.800 9.700l1.500-1.600-.600-2.100 2.100-.700.600-2.200 2.200.500zM8.300 6.100a2.500 2.500 0 1 0 .100 0', script: 'M4 2h9c-2 2.500 1 4 0 7s-1 3-2.500 5h-9c2-2.500-.8-4 0-7S2.500 4 4 2zM5 5.500h5M4.600 8h5M4.800 10.500h5', rules: 'M1.500 3h13v10h-13zM1.500 6h13M1.500 9.500h13M5.500 6v7', user: 'M8 8.200a3 3 0 1 0-.1 0M2 15c0-3.600 2.600-5.600 6-5.600s6 2 6 5.600z', send: 'M1.500 3.500h13v9h-13zM1.500 3.500l6.500 5 6.500-5' };
const text = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.size ?? 15}" font-weight="${o.weight ?? 600}" fill="${o.fill ?? INK}" text-anchor="${o.anchor ?? 'middle'}"${o.extra ?? ''}>${esc(s)}</text>`;
/** Breaks a name into lines. A line break in the data starts a new line; a part in brackets names the file or tool. */
function lines(name, max) { return name.split('\n').flatMap((part) => { const out = ['']; for (const w of part.split(' ')) { const last = out[out.length - 1]; if (last && (last + ' ' + w).length > max) out.push(w); else out[out.length - 1] = last ? `${last} ${w}` : w; } return out.map((s) => [s, part.startsWith('(')]); }); }
function drawNode(n) {
  const colour = EDGE[n.at[1] % 4];
  if (isTask(n)) {
    const rows = lines(n.name, 17), size = 15, step = 17.5, y0 = n.cy - ((rows.length - 1) * step) / 2 + 5 + 7;
    return `<g><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="10" fill="#fff" stroke="${colour}" stroke-width="2.200"/>${ICON[n.type] ? `<path d="${ICON[n.type]}" transform="translate(${n.x + 7} ${n.y + 6}) scale(1.05)" fill="none" stroke="${colour}" stroke-width="1.300" stroke-linejoin="round"/>` : ''}${rows.map(([s, tool], i) => text(n.cx, (y0 + i * step).toFixed(1), s.replace(/[()]/g, ''), tool ? { size: 13, weight: 500, fill: SOFT } : { size })).join('')}</g>`;
  }
  if (n.type === 'join') return `<path d="M${n.cx} ${n.y}L${n.x + n.w} ${n.cy}L${n.cx} ${n.y + n.h}L${n.x} ${n.cy}zM${n.cx - 5} ${n.cy - 5}l10 10m0-10l-10 10" fill="#fff" stroke="${colour}" stroke-width="2" stroke-linejoin="round"/>`;
  if (n.type === 'xor') return `<g><path d="M${n.cx} ${n.y}L${n.x + n.w} ${n.cy}L${n.cx} ${n.y + n.h}L${n.x} ${n.cy}z" fill="#fff" stroke="${colour}" stroke-width="2.200" stroke-linejoin="round"/><path d="M${n.cx - 8} ${n.cy - 9}l16 18m0-18l-16 18" stroke="${colour}" stroke-width="3.400" stroke-linecap="round"/>${lines(n.name, 18).map(([s], i, a) => (n.label === 'below' ? text(n.cx, n.y + n.h + 17 + i * 17, s) : n.label === 'right' ? text(n.x + n.w + 6, n.cy + 5 + (i - (a.length - 1) / 2) * 17, s, { anchor: 'start' }) : text(n.cx, n.y - 8 - (a.length - 1 - i) * 17, s))).join('')}</g>`;
  if (isEvent(n)) { const r = n.w / 2, end = n.type === 'end'; return `<g><circle cx="${n.cx}" cy="${n.cy}" r="${r}" fill="#fff" stroke="${end ? '#9b2c22' : '#1f7a56'}" stroke-width="${end ? 5 : 2.400}"/>${n.type === 'message' ? `<path d="M${n.cx - 10} ${n.cy - 7}h20v14h-20zl10 8 10-8" fill="none" stroke="#1f7a56" stroke-width="1.700" stroke-linejoin="round"/>` : n.type === 'timer' ? `<circle cx="${n.cx}" cy="${n.cy}" r="12" fill="none" stroke="#1f7a56" stroke-width="1.600"/><path d="M${n.cx} ${n.cy - 8}v8l6 4" fill="none" stroke="#1f7a56" stroke-width="1.800" stroke-linecap="round"/>` : ''}${lines(n.name, 19).map(([s], i, a) => (n.label === 'right' ? text(n.x + n.w + 10, n.cy + 5 + (i - (a.length - 1) / 2) * 17, s, { anchor: 'start' }) : text(n.cx, n.y + n.h + 18 + i * 17, s))).join('')}</g>`; }
  const c = SOFT, shape = n.type === 'file' ? `<path d="M${n.x} ${n.y}h${n.w - 12}l12 12v${n.h - 12}h-${n.w}zM${n.x + n.w - 12} ${n.y}v12h12" fill="#fff" stroke="${c}" stroke-width="1.700" stroke-linejoin="round"/>` : `<path d="M${n.x - 4} ${n.y + 8}v${n.h - 14}c0 9 ${n.w + 8} 9 ${n.w + 8} 0v-${n.h - 14}M${n.x - 4} ${n.y + 8}c0 9 ${n.w + 8} 9 ${n.w + 8} 0s-${n.w + 8}-9-${n.w + 8} 0z" fill="#fff" stroke="${c}" stroke-width="1.700"/>`;
  const rows = lines(n.name, 20); return `<g>${shape}${n.label === 'right' ? rows.map(([s], i) => text(n.x + n.w + 9, n.cy + 5 + (i - (rows.length - 1) / 2) * 15, s, { size: 13, weight: 500, fill: SOFT, anchor: 'start' })).join('') : rows.map(([s], i) => text(n.cx, n.y + n.h + 15 + i * 15, s, { size: 13, weight: 500, fill: SOFT })).join('')}</g>`;
}
function curve(points) {      // soft corners
  let d = `M${points[0].map((v) => v.toFixed(1))}`;
  for (let i = 1; i < points.length; i++) { const p = points[i], q = points[i + 1], o = points[i - 1]; if (!q) { d += `L${p.map((v) => v.toFixed(1))}`; break; } const cut = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(9, l / 2) / l; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }, u = cut(p, o), v = cut(p, q); d += `L${u.map((x) => x.toFixed(1))}Q${p.map((x) => x.toFixed(1))} ${v.map((x) => x.toFixed(1))}`; }
  return d;
}
function svg(m) {
  const lane = (i) => `<rect x="34" y="${HEAD + m.tops[i]}" width="${m.width - 38}" height="${m.heights[i]}" fill="${LANES[i % 4]}" stroke="#b9c8cf"/><rect x="34" y="${HEAD + m.tops[i]}" width="30" height="${m.heights[i]}" fill="${EDGE[i % 4]}"/>${text(0, 0, m.lanes[i][m.l], { fill: '#fff', size: 14.500, extra: ` transform="translate(54 ${HEAD + m.tops[i] + m.heights[i] / 2}) rotate(-90)"` })}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.width} ${m.height + 4}" width="${m.width}" height="${m.height + 4}" font-family="${FONT}" role="img" aria-label="${esc(m.title)}">
<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${LINE}"/></marker><marker id="o" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M1 1L9 5L1 9" fill="none" stroke="${SOFT}" stroke-width="1.600"/></marker></defs>
<rect width="100%" height="100%" rx="12" fill="#fff"/>${text(16, 29, m.title, { size: 21, weight: 700, anchor: 'start' })}
<rect x="4" y="${HEAD}" width="30" height="${m.height - HEAD}" fill="${INK}"/>${text(0, 0, m.pool, { fill: '#fff', size: 14.500, extra: ` transform="translate(24 ${HEAD + (m.height - HEAD) / 2}) rotate(-90)"` })}
${m.lanes.map((_, i) => lane(i)).join('\n')}
${m.links.map((x) => `<path d="${curve(x.points)}" fill="none" stroke="${SOFT}" stroke-width="1.600" stroke-dasharray="2 4" stroke-linecap="round" marker-end="url(#o)"/>`).join('\n')}
${m.flows.map((f) => `<path d="${curve(f.points)}" fill="none" stroke="${LINE}" stroke-width="2" marker-end="url(#a)"/>`).join('\n')}
${Object.values(m.nodes).map(drawNode).join('\n')}
${m.flows.filter((f) => f.label).map((f) => { const [x, y, w] = labelBox(f); return `<rect x="${x}" y="${y}" width="${w}" height="19" rx="5" fill="#fff" opacity=".9"/>${text(x + w / 2, y + 14, f.label, { size: 13.500, weight: 700, fill: LINE })}`; }).join('\n')}
</svg>
`.replace(/(\d\.\d*?[1-9])0+(?=[^\d])/g, '$1').replace(/(\d)\.0+(?=[^\d])/g, '$1');
}
/** Way of the light over the picture: the points of the main path as parts of width and height, with the name of each station. */
function path(m) { const f = (a, b) => m.flows.find((x) => x.a.id === a && x.b.id === b); return m.main.flatMap((id, i) => { const n = m.nodes[id], next = m.main[i + 1], stop = [n.cx / m.width, n.cy / (m.height + 4), n.id]; if (!next) return [stop]; const q = f(id, next); if (!q) throw new Error(`main path ${id} ${next}`); return [stop, ...q.points.map(([x, y]) => [x / m.width, y / (m.height + 4)])]; }).map((p) => [+p[0].toFixed(4), +p[1].toFixed(4), ...p.slice(2)]); }

export function build(key) {
  const p = PROZESSE[key], out = {};
  for (const [l, lang] of [[0, 'de'], [1, 'en']]) { const m = layout(p, l); out[`prozess.${lang}.bpmn`] = xml(m, key); out[`prozess.${lang}.svg`] = svg(m); if (!l) out['prozess.json'] = JSON.stringify({ width: m.width, height: m.height + 4, path: path(m) }); }
  return out;
}
if (process.argv[1]?.endsWith('bpmn.mjs')) for (const key of process.argv[2] ? [process.argv[2]] : Object.keys(PROZESSE)) { const dir = new URL(`../${key}/`, import.meta.url); mkdirSync(dir, { recursive: true }); for (const [name, text] of Object.entries(build(key))) writeFileSync(new URL(name, dir), text); console.log('written', key); }
