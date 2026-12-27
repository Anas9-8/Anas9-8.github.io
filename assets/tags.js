// Names over the things in a room, large enough to read. A click walks there. The map at the bottom does the same for keyboard and screen reader.
import { el } from './site.js';

/** places(): [{ n?, at: [x, y, z], name, go, gap?, middle?, side? }], n is the number of the station, gap the distance to the thing in pixels, middle: right on the point, side: begins at the point and runs to the left (-1) or right (1), loose: may leave the picture together with the thing. Returns { draw, show }. */
export function createTags(view, lab, places) {
  const { T, camera, renderer } = lab, box = el('div', { class: 'tags', 'aria-hidden': 'true' }), point = new T.Vector3(), canvas = renderer.domElement; let list = [];
  view.append(box); const sizes = new Map(); new ResizeObserver(() => sizes.clear()).observe(view);   // asking the page for sizes in every picture is slow
  const sizeOf = (tag) => { let s = sizes.get(tag); if (!s) { s = [tag.offsetWidth, tag.offsetHeight]; if (s[0]) sizes.set(tag, s); } return s; };
  lab.tick(() => {
    if (box.hidden) return; const strolling = 'walked' in view.dataset, taken = [], width = canvas.clientWidth, height = canvas.clientHeight;
    [...box.children].forEach((tag, i) => {
      point.set(...list[i].at).project(camera); const [w, h] = sizeOf(tag), foot = ((1 - point.y) / 2) * height, over = ((point.x + 1) / 2) * width; let x, y = list[i].middle || list[i].side ? foot - h / 2 : foot - h - (list[i].gap ?? 18);
      // If two names would overlap, the later one moves sideways as far as its line allows, or up
      const free = () => taken.every((r) => x >= r.x + r.w + 8 || r.x >= x + w + 8 || y >= r.y + r.h + 8 || r.y >= y + h + 8), place = () => (list[i].side ? [list[i].side < 0 ? 1 : 0] : [0.5, 0.82, 0.18]).some((part) => { x = over - w * part; if (!list[i].loose && !strolling) x = Math.max(6, Math.min(width - w - 6, x)); return free(); });
      for (let up = 0; !place() && up < 30; up++) y -= 8;
      taken.push({ x, y, w, h }); const old = tag.off, dx = x - over, dy = y - foot; tag.off = old ? [old[0] + (dx - old[0]) * 0.25, old[1] + (dy - old[1]) * 0.25] : [dx, dy]; if (Math.hypot(dx - tag.off[0], dy - tag.off[1]) < 0.5) tag.off = [dx, dy]; x = over + tag.off[0]; y = foot + tag.off[1];   // a name that makes room slides, it does not hop
      tag.style.transform = `translate(${x}px, ${y}px)`; tag.style.setProperty('--line', `${Math.max(10, foot - y - h)}px`); tag.style.setProperty('--at', `${over - x}px`); tag.classList.toggle('away', point.z > 1);
    });
  });
  // A click on a thing opens its station, a click on the floor or a wall walks there
  if (!lab.info.outside) {
    let down = null; canvas.addEventListener('pointerdown', (e) => { down = e.button ? null : [e.clientX, e.clientY, e.timeStamp]; });
    canvas.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || e.timeStamp - down[2] > 600) return; down = null; const p = lab.pick(e.clientX, e.clientY); if (!p) return;
      const best = p.y > 0.3 && !box.hidden ? list.map((s) => [point.set(...s.at).distanceTo(p), s]).sort((a, b) => a[0] - b[0])[0] : null; if (best && best[0] < 0.4) best[1].go(); else lab.walkTo(p);
    });
  }
  return { draw() { list = places(); sizes.clear(); box.replaceChildren(...list.map((p) => el('button', { type: 'button', tabindex: -1, onclick: p.go }, ...(p.n ? [el('i', {}, String(p.n))] : []), el('span', {}, p.name)))); }, show(on) { box.hidden = !on; } };
}
