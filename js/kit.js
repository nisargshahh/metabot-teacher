// Small building blocks the chapters use for their hands-on parts.
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter(k => k != null)); return e;
}
export const put = (root, ...k) => { root.append(...k); return k[0]; };
export const box = (root, cls = '') => put(root, h('div', { class: cls }));
export const live = root => put(root, h('p', { class: 'live', 'aria-live': 'polite' }));
export const softmax = (z, T = 1) => { const m = Math.max(...z), e = z.map(x => Math.exp((x - m) / T)), s = e.reduce((a, b) => a + b); return e.map(x => x / s); };
export const pct = p => p >= .995 ? '100%' : p > 0 && p < .01 ? '<1%' : Math.round(p * 100) + '%';
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const pick = p => { let r = Math.random(); for (let i = 0; i < p.length; i++) if ((r -= p[i]) <= 0) return i; return p.length - 1; };
// Shorthand for lesson sources: [title, address, what you'll find there]
export const wiki = (page, why, name) => [`${name || page.replace(/_/g, ' ')} (Wikipedia)`, 'https://en.wikipedia.org/wiki/' + page, why];
export const arx = (id, title, why) => [title, 'https://arxiv.org/abs/' + id, why];
let uid = 0;
export function slider(root, { label, min, max, step = 1, value, fmt = v => v, on }) {
  const id = 's' + ++uid, o = h('output', { for: id }), i = h('input', { type: 'range', id, min, max, step, value });
  const paint = () => { const v = +i.value; o.textContent = fmt(v); i.setAttribute('aria-valuetext', fmt(v)); i.style.setProperty('--p', (v - min) / (max - min) * 100 + '%'); };
  i.addEventListener('input', () => { paint(); on(+i.value); });
  put(root, h('div', { class: 'slider' }, h('label', { for: id }, label), o, i)); paint();
  return { get value() { return +i.value; }, set(v) { i.value = v; paint(); on(+i.value); } };
}
export function seg(root, { label, options, value, on }) {
  const g = h('div', { class: 'seg', role: 'group', 'aria-label': label });
  const set = v => { [...g.children].forEach((b, i) => b.setAttribute('aria-pressed', String(options[i][0] === v))); };
  options.forEach(([v, t]) => g.append(h('button', { type: 'button', onclick: () => { set(v); on(v); } }, t)));
  put(root, g); set(value); return { set };
}
export const btn = (root, text, onclick, cls = '') => put(root, h('button', { type: 'button', class: 'btn ' + cls, onclick }, text));
export const row = root => box(root, 'row');
// bars: rows of [label, 0..1 share, text?, highlight?]
export function bars(root) {
  const b = box(root, 'bars'); let n = -1;
  return rows => {
    if (rows.length !== n) { b.replaceChildren(...rows.map(() => h('div', {}, h('span'), h('i', {}, h('u')), h('b')))); n = rows.length; }
    rows.forEach(([l, v, t, hot], k) => { const [a, i, c] = b.children[k].children; a.textContent = l; i.firstChild.style.width = clamp(v, 0, 1) * 100 + '%'; c.textContent = t ?? pct(v); b.children[k].classList.toggle('hot', !!hot); });
  };
}
// A drawing that is redrawn from a string. Coordinates are 340 wide, close to a phone's real pixels.
export function draw(root, H, label) {
  const d = box(root, 'fig');
  return inner => { d.innerHTML = `<svg viewBox="0 0 340 ${H}" role="img" aria-label="${label}"><defs><marker id="ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0l8 4-8 4z" class="tip"/></marker></defs>${inner}</svg>`; return d; };
}
export const T = (x, y, s, a = '') => `<text x="${x}" y="${y}" ${a}>${s}</text>`;
export const node = (x, y, w, hh, s, cls = '', sub = '') => `<g class="node ${cls}"><rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="9"/>${T(x + w / 2, y + hh / 2 + (sub ? -2 : 5), s, 'text-anchor="middle"')}${sub ? T(x + w / 2, y + hh / 2 + 14, sub, 'text-anchor="middle" class="sm"') : ''}</g>`;
export const arrow = (x1, y1, x2, y2, cls = '') => `<path class="arrow ${cls}" d="M${x1} ${y1}L${x2} ${y2}" marker-end="url(#ar)"/>`;
// Step-through diagram: frame(i) returns svg, captions[i] explains it.
export function steps(root, H, label, frame, captions) {
  const paint = draw(root, H, label), cap = live(root), r = row(root); let i = 0;
  const back = btn(r, 'Back', () => go(i - 1)), dots = put(r, h('span', { class: 'count' })), next = btn(r, 'Next step', () => go(i === captions.length - 1 ? 0 : i + 1), 'main');
  function go(n) { i = clamp(n, 0, captions.length - 1); paint(frame(i)); cap.innerHTML = captions[i]; back.disabled = !i; next.textContent = i === captions.length - 1 ? 'Start again' : 'Next step'; dots.textContent = `${i + 1} of ${captions.length}`; }
  go(0);
}
