// The light switch and the arrow pad that belong to every room.
import { el, onLanguage, t } from './site.js';
import { MOODS } from './lab.js';

const NAMES = { abend: ['Abend', 'Evening'], nacht: ['Nacht', 'Night'], tag: ['Tag', 'Day'] };
const SLIDERS = { sun: ['Tageslicht', 'Daylight', 1.5], ceiling: ['Decke', 'Ceiling', 1.5], accent: ['Lichtleisten', 'Light strips', 2] }, HOUSE = { ceiling: ['In den Räumen', 'In the rooms', 1.5], accent: ['Schrift, Lampen', 'Sign and lamps', 2] };   // the building has other lamps than a room
const COLOURS = [['#ffffff', 'Weiß', 'White'], ['#ffb36b', 'Bernstein', 'Amber'], ['#ff5f8f', 'Rosa', 'Pink'], ['#4f7dff', 'Blau', 'Blue'], ['#2ee6a6', 'Grün', 'Green']];

export function createDesk(view, lab) {
  const desk = el('section', { class: 'desk pane' }), pad = el('div', { class: 'pad pane', role: 'group' }); view.append(desk, pad);
  const evening = { ...lab.state }, sliders = lab.info.outside ? { ...SLIDERS, ...HOUSE } : SLIDERS; let mood = 'abend', open = false;
  function change(values, name = '') { lab.setLight(values); mood = name; update(); }
  function update() {
    for (const b of desk.querySelectorAll('[data-mood]')) b.setAttribute('aria-pressed', b.dataset.mood === mood);
    for (const b of desk.querySelectorAll('[data-colour]')) b.setAttribute('aria-pressed', b.dataset.colour === lab.state.colour);
    for (const i of desk.querySelectorAll('input')) i.value = lab.state[i.name];
  }
  /** One step for a click. Whoever keeps the button pressed keeps moving. */
  function step(...args) {
    let timer = 0, held = false; const stop = () => { clearInterval(timer); timer = 0; };
    return { onclick: () => { if (!held) lab.nudge(...args); held = false; }, onpointerdown: (e) => { if (e.button) return; held = false; stop(); timer = setInterval(() => { held = true; lab.nudge(...args); }, 330); }, onpointerup: stop, onpointerleave: stop, onpointercancel: stop, oncontextmenu: (e) => e.preventDefault() };
  }
  const ways = el('p', { class: 'ways' }); view.append(ways);
  const held = new Set(), WAYS = { KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] }, ARROWS = { ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD' }, stop = () => { if (held.size) { held.clear(); go(); } };
  function go() { lab.walk(...[...held].reduce((s, k) => [s[0] + WAYS[k][0], s[1] + WAYS[k][1]], [0, 0])); for (const n of pad.querySelectorAll('.walk')) n.toggleAttribute('data-on', held.has(n.dataset.key)); }
  /** Walks as long as the button is pressed, one short click is one step. */
  function stroll(key) {
    let since = 0; const end = () => { if (!since) return; const rest = Math.max(0, 330 - (performance.now() - since)); since = 0; setTimeout(() => { if (!since && held.delete(key)) go(); }, rest); }, start = () => { since = performance.now(); held.add(key); go(); };
    return { onpointerdown: (e) => { if (!e.button) start(); }, onpointerup: end, onpointerleave: end, onpointercancel: end, oncontextmenu: (e) => e.preventDefault(), onclick: (e) => { if (!e.detail) { start(); end(); } } };   // detail 0: pressed with the keyboard
  }
  function draw() {
    ways.textContent = matchMedia('(prefers-reduced-motion: reduce)').matches ? t('Umsehen: ziehen oder Pfeile. Näher: Mausrad', 'Look around: drag or arrows. Closer: mouse wheel') : lab.info.outside ? t('Umsehen: Maus bewegen. Näher: Mausrad', 'Look around: move the mouse. Closer: mouse wheel') : t('Gehen: W A S D oder Boden anklicken', 'Walk: W A S D or click the floor');
    desk.setAttribute('aria-label', t('Licht', 'Light')); desk.toggleAttribute('data-open', open);
    desk.replaceChildren(
      el('div', { class: 'moods' }, ...Object.entries(NAMES).map(([id, n]) => el('button', { type: 'button', 'data-mood': id, onclick: () => change({ ...MOODS[id], ...(id === 'abend' ? evening : { colour: evening.colour }) }, id) }, t(...n))),
        el('button', { type: 'button', class: 'more', 'aria-expanded': String(open), onclick: () => { open = !open; draw(); desk.querySelector('.more').focus(); } }, open ? t('Zu', 'Close') : t('Regler', 'Adjust'))),
      ...(open ? [...Object.entries(sliders).map(([id, n]) => el('label', {}, t(n[0], n[1]), el('input', { type: 'range', name: id, min: 0, max: n[2], step: 0.05, oninput: (e) => change({ [id]: Number(e.target.value) }) }))),
        el('div', { class: 'colours' }, ...COLOURS.map(([c, de, en]) => el('button', { type: 'button', 'data-colour': c, style: `--c:${c}`, 'aria-label': t(de, en), title: t(de, en), onclick: () => change({ colour: c, accent: Math.max(lab.state.accent, 1.2), ...(c !== '#ffffff' && lab.state.sun > 0.4 ? { sun: 0.15 } : {}) }) })))] : []));
    pad.setAttribute('aria-label', t('Ansicht bewegen', 'Move the view'));
    const b = (sign, de, en, ...args) => el('button', { type: 'button', 'aria-label': t(de, en), title: t(de, en), ...step(...args) }, sign);
    if (!lab.info.outside) {   // in a room the arrows walk, and each one carries the key that does the same
      const w = (sign, letter, de, en) => el('button', { type: 'button', class: 'walk', 'data-key': `Key${letter}`, 'aria-label': t(de, en), title: `${t(de, en)}: ${t('Taste', 'key')} ${letter}`, ...stroll(`Key${letter}`) }, el('span', {}, sign), el('kbd', {}, letter));
      pad.setAttribute('aria-label', t('Gehen und Zoom', 'Walk and zoom')); pad.replaceChildren(b('+', 'Näher', 'Closer', 0, 0, 1), w('↑', 'W', 'Vorwärts gehen', 'Walk forward'), b('−', 'Weiter weg', 'Further away', 0, 0, -1), w('←', 'A', 'Nach links gehen', 'Walk left'), w('↓', 'S', 'Rückwärts gehen', 'Walk back'), w('→', 'D', 'Nach rechts gehen', 'Walk right')); update(); return;
    }
    pad.replaceChildren(b('+', 'Näher', 'Closer', 0, 0, 1), b('↑', 'Von oben', 'From above', 0, 1), b('−', 'Weiter weg', 'Further away', 0, 0, -1), b('←', 'Nach links', 'To the left', -1, 0), b('↓', 'Von vorn', 'From the front', 0, -1), b('→', 'Nach rechts', 'To the right', 1, 0));
    update();
  }
  onLanguage(draw); draw();
  if (!lab.info.outside) {
    addEventListener('keydown', (e) => { if (!WAYS[e.code] || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select,[contenteditable]') || lab.renderer.domElement.getBoundingClientRect().bottom < 200) return; e.preventDefault(); held.add(e.code); go(); });
    addEventListener('keyup', (e) => { const key = ARROWS[e.key] ?? e.code; if (held.has(key)) setTimeout(() => { if (held.delete(key)) go(); }, ARROWS[e.key] ? 200 : 0); }); addEventListener('blur', stop); document.addEventListener('visibilitychange', stop);
  }
  lab.renderer.domElement.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], '+': [0, 0, 1], '-': [0, 0, -1] }[e.key]; if (!lab.info.outside && ARROWS[e.key]) { e.preventDefault(); if (!e.repeat) { held.add(ARROWS[e.key]); go(); } return; } if (k) { e.preventDefault(); lab.nudge(...k); } });
}
