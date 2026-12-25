// Moving and 3D pictures. Everything is drawn here, with no libraries, so it works offline.
import { h, box, draw, clamp } from './kit.js';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Runs fn(seconds since last frame) only while el is on screen. Return false from fn to stop.
export function loop(el, fn, fps = 60) {
  let on = false, seen = false, last = 0, id = 0;
  const tick = now => {
    id = 0; if (!on || !seen || !el.isConnected) return;
    if (now - last >= 1000 / fps - 3) { const dt = Math.min(.1, (now - last) / 1000); last = now; if (fn(dt) === false) on = false; }
    if (on) id = requestAnimationFrame(tick);
  };
  const kick = () => { if (on && seen && !id) { last = performance.now(); id = requestAnimationFrame(tick); } };
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; kick(); }).observe(el);
  return { start() { on = true; kick(); }, stop() { on = false; }, get on() { return on; } };
}

// Play / pause and a scrubber. on(t) gets 0..1.
export function clock(root, { secs = 5, repeat = true, auto = true, start = 0, label = 'Move through the animation', on }) {
  let t = start;
  const b = h('button', { type: 'button', class: 'play', onclick: () => run.on ? halt() : go() }), i = h('input', { type: 'range', min: 0, max: 1000, step: 1, value: 0, 'aria-label': label });
  const bar = box(root, 'clock slider'); bar.append(b, i);
  const show = () => { i.value = Math.round(t * 1000); i.style.setProperty('--p', t * 100 + '%'); on(t); };
  const face = () => { b.setAttribute('aria-label', run.on ? 'Pause' : 'Play'); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${run.on ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5l11 7-11 7z'}"/></svg>`; };
  const run = loop(bar, dt => { t += dt / secs; if (t >= 1) { if (repeat) t %= 1; else { t = 1; show(); run.stop(); face(); return false; } } show(); });
  const go = () => { if (t >= 1) t = 0; run.start(); face(); }, halt = () => { run.stop(); face(); };
  i.addEventListener('input', () => { halt(); t = i.value / 1000; show(); });
  show(); if (auto && !calm()) go(); else face();
  return { get t() { return t; }, play() { t = 0; show(); if (calm()) { t = 1; show(); } else go(); }, stop: halt, redraw: show, set(v) { t = v; show(); } };
}
// An animated drawing: frame(t) returns svg for t = 0..1.
export function film(root, H, label, frame, opt = {}) { const paint = draw(root, H, label); return clock(root, { ...opt, on: t => { paint(frame(t)); opt.on?.(t); } }); }

// A drawing with handles you can drag. pts are [x, y] in drawing units; paint(pts) returns svg.
export function drag(root, H, label, pts, paint, limit = p => p) {
  const show = draw(root, H, label + '. Drag the ringed points.'); let at = -1, last = 0;
  const redraw = () => { d = show(paint(pts) + pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="13" class="grip"/>`).join('')); }; let d; redraw();
  const spot = e => { const r = d.firstChild.getBoundingClientRect(), k = 340 / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  const near = p => { let b = -1, m = 34; pts.forEach((q, i) => { const s = Math.hypot(q[0] - p[0], q[1] - p[1]); if (s < m) { m = s; b = i; } }); return b; };
  const move = p => { pts[at] = limit([clamp(p[0], 4, 336), clamp(p[1], 4, H - 4)], at); redraw(); };
  d.addEventListener('pointerdown', e => { at = near(spot(e)); if (at >= 0) { last = at; d.setPointerCapture?.(e.pointerId); } });
  d.addEventListener('pointermove', e => { if (at >= 0) move(spot(e)); });
  for (const n of ['pointerup', 'pointercancel']) d.addEventListener(n, () => { at = -1; });
  d.addEventListener('touchstart', e => { if (near(spot(e.touches[0])) >= 0) e.preventDefault(); }, { passive: false }); // keep the page still while dragging
  d.tabIndex = 0; d.addEventListener('keydown', e => { const v = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]; if (!v) return; e.preventDefault(); at = last; move([pts[at][0] + v[0], pts[at][1] + v[1]]); at = -1; });
  return { redraw, pts };
}

// ---------- 3D
const rgb = s => { s = s.trim(); if (s[0] !== '#') return (s.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number); if (s.length === 4) s = '#' + [...s.slice(1)].map(c => c + c).join(''); return [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16)); };
export const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * clamp(t, 0, 1));
const sub = (a, b) => a.map((x, i) => x - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const n = Math.hypot(...a) || 1; return a.map(x => x / n); };
// space(root, { H, label, yaw, pitch, zoom }, s => { s.arrow(...); s.surface(...); }): z points up, keep things within about 2 of the middle, or say where the middle is with `at`.
export function space(root, { H = 260, label, yaw = -.6, pitch = .45, zoom = 1, at = [0, 0, 0], sway = true, hint = 'Drag sideways to turn it.' }, build) {
  const cv = h('canvas', { role: 'img', 'aria-label': label + '. Use the arrow keys to turn it.', tabindex: 0 }), wrap = box(root, 'space'); wrap.append(cv, h('p', { class: 'hint' }, hint));
  const g = cv.getContext('2d'); let W = 0, HH = 0, turn = 0, phase = 0, cols = {}, stamp = '';
  const col = c => { if (Array.isArray(c)) return c; return cols[c] ??= rgb(getComputedStyle(cv).getPropertyValue('--' + c) || '#888'); };
  const css = (c, a = 1) => `rgba(${col(c).map(Math.round)},${a})`;
  function paint() {
    if (!W || !cv.isConnected) return;
    const now = document.documentElement.dataset.theme + String(matchMedia('(prefers-color-scheme: dark)').matches); if (now !== stamp) { stamp = now; cols = {}; }
    const Y = yaw + turn, cy = Math.cos(Y), sy = Math.sin(Y), cp = Math.cos(pitch), sp = Math.sin(pitch), k = Math.min(W / 340 * 72, HH / 260 * 74) * zoom, D = 9;
    const P = ([x, y, z]) => { x -= at[0]; y -= at[1]; z -= at[2]; const a = x * cy - y * sy, b = x * sy + y * cy, d = b * cp - z * sp, u = z * cp + b * sp, f = k * D / (D + d); return [W / 2 + a * f, HH / 2 - u * f, d, f]; };
    const eye = unit([-sy * cp, -cy * cp, sp]), sun = unit([eye[0] - .5, eye[1] + .2, eye[2] + .9]), items = [], tags = [];
    const s = {
      col, mix: (a, b, t) => mix(col(a), col(b), t), P,
      line(a, b, c = 'mut', w = 1.5, { dash, a: al = 1, n = 6 } = {}) { if (dash) n = 1; const L = i => a.map((x, j) => x + (b[j] - x) * i / n); for (let i = 0; i < n; i++) { const p = P(L(i)), q = P(L(i + 1)); items.push([(p[2] + q[2]) / 2 - .02, () => { g.strokeStyle = css(c, al); g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); g.setLineDash([]); }]); } },
      path(ps, c = 'c', w = 2, o = {}) { for (let i = 1; i < ps.length; i++) s.line(ps[i - 1], ps[i], c, w, { n: 1, ...o }); },
      arrow(a, b, c = 'c', name = '', w = 3) { const len = Math.hypot(...sub(b, a)); if (len < .02) return; const back = b.map((x, i) => x + (a[i] - x) * Math.min(.5, .16 / len)); s.line(a, back, c, w); const p = P(b), q = P(a), an = Math.atan2(p[1] - q[1], p[0] - q[0]), r = 5 + w * 1.6; items.push([p[2] - .06, () => { g.fillStyle = css(c); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] - r * 1.7 * Math.cos(an - .42), p[1] - r * 1.7 * Math.sin(an - .42)); g.lineTo(p[0] - r * 1.7 * Math.cos(an + .42), p[1] - r * 1.7 * Math.sin(an + .42)); g.fill(); }]); if (name) s.text(b.map((x, i) => x + (x - a[i]) / (len || 1) * .2), name, c); },
      dot(p, r = 4, c = 'c', al = 1) { const q = P(p); items.push([q[2] - .03, () => { const R = r * q[3] / k; g.fillStyle = css(c, al); g.beginPath(); g.arc(q[0], q[1], R, 0, 7); g.fill(); if (R > 5) { g.fillStyle = `rgba(255,255,255,${.35 * al})`; g.beginPath(); g.arc(q[0] - R * .3, q[1] - R * .35, R * .32, 0, 7); g.fill(); } }]); },
      ball(p, r, c = 'c') { const q = P(p), R = r * q[3]; items.push([q[2], () => { const x = q[0], y = q[1], G = g.createRadialGradient(x - R * .4, y - R * .45, R * .1, x, y, R); G.addColorStop(0, css(mix(col(c), [255, 255, 255], .55))); G.addColorStop(.6, css(c)); G.addColorStop(1, css(mix(col(c), [0, 0, 0], .35))); g.fillStyle = G; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }]); },
      text(p, t, c = 'ink', size = 13) { const q = P(p); tags.push([q[0], q[1], String(t), c, size]); },
      poly(ps, c = 'c', al = 1, { edge, shade = true, ew = 1 } = {}) { const q = ps.map(P), n = unit(cross(sub(ps[1], ps[0]), sub(ps.at(-1), ps[0]))), l = Math.abs(n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2]); let C = col(c); if (shade) C = l > .6 ? mix(C, [255, 255, 255], (l - .6) * .55) : mix(C, [0, 0, 0], (.6 - l) * .6); items.push([q.reduce((x, y) => x + y[2], 0) / q.length, () => { g.beginPath(); q.forEach((r, i) => i ? g.lineTo(r[0], r[1]) : g.moveTo(r[0], r[1])); g.closePath(); g.fillStyle = css(C, al); g.fill(); if (edge || al === 1) { g.strokeStyle = edge ? css(edge, Math.min(1, al + .3)) : css(C); g.lineWidth = edge ? ew : .7; g.lineJoin = 'round'; g.stroke(); } }]); },
      // f(x, y) gives height; tint(z, x, y) a colour
      surface(f, { x = [-2, 2], y = [-2, 2], n = 22, tint = () => 'c', a = 1, grid = true } = {}) { const X = i => x[0] + (x[1] - x[0]) * i / n, Yy = i => y[0] + (y[1] - y[0]) * i / n, z = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => f(X(i), Yy(j)))); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = (z[i][j] + z[i + 1][j] + z[i + 1][j + 1] + z[i][j + 1]) / 4; const C = col(tint(v, (X(i) + X(i + 1)) / 2, (Yy(j) + Yy(j + 1)) / 2)); s.poly([[X(i), Yy(j), z[i][j]], [X(i + 1), Yy(j), z[i + 1][j]], [X(i + 1), Yy(j + 1), z[i + 1][j + 1]], [X(i), Yy(j + 1), z[i][j + 1]]], C, a, grid ? { edge: mix(C, col('bg'), .25), ew: .6 } : {}); } },
      box([x, y, z], [w, d, t], c = 'c', al = 1, edge) { const v = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [x + (i & 1 ? w : -w) / 2, y + (i & 2 ? d : -d) / 2, z + (i & 4 ? t : -t) / 2]); [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]].forEach(q => { const f = q.map(i => v[i]), m = [0, 1, 2].map(i => (f[0][i] + f[2][i]) / 2 - [x, y, z][i]); if (al === 1 && m[0] * eye[0] + m[1] * eye[1] + m[2] * eye[2] < -.01 * w) return; s.poly(f, c, al, { edge: edge || mix(col(c), col('bg'), .45) }); }); },
      ring(r, tilt = p => p, c = 'line', w = 1.2, n = 40, o = {}) { s.path(Array.from({ length: n + 1 }, (_, i) => tilt([r * Math.cos(i / n * 2 * Math.PI), r * Math.sin(i / n * 2 * Math.PI), 0])), c, w, o); },
      axes(L = 2, names = ['x', 'y', 'z'], neg = false) { [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((e, i) => { if (!names[i]) return; s.line(e.map(v => neg ? -v * L : 0), e.map(v => v * L), 'mut', 1.2, { a: .75 }); s.text(e.map(v => v * (L + .2)), names[i], 'mut', 12); }); },
      floor(L = 2, n = 4, z = 0) { for (let i = -n; i <= n; i++) { s.line([i * L / n, -L, z], [i * L / n, L, z], 'line', 1, { a: .8 }); s.line([-L, i * L / n, z], [L, i * L / n, z], 'line', 1, { a: .8 }); } },
    };
    const px = devicePixelRatio || 1; g.setTransform(px, 0, 0, px, 0, 0); g.clearRect(0, 0, W, HH); build(s);
    items.sort((a, b) => b[0] - a[0]).forEach(i => i[1]());
    const put = []; g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineJoin = 'round';
    for (let [x, y, t, c, size] of tags) { g.font = `600 ${size}px Plex, system-ui, sans-serif`; const w = g.measureText(t).width / 2 + 3; x = clamp(x, w, W - w); y = clamp(y, 9, HH - 9); for (let k = 0; k < 4 && put.some(o => Math.abs(o[0] - x) < o[2] + w && Math.abs(o[1] - y) < 14); k++) y = y > HH - 24 ? y - 15 : y + 15; put.push([x, y, w]); g.strokeStyle = css('pan', .9); g.lineWidth = 4; g.strokeText(t, x, y); g.fillStyle = css(c); g.fillText(t, x, y); }
  }
  new ResizeObserver(() => { const w = cv.clientWidth; if (!w) return; W = w; HH = Math.round(Math.min(H * w / 340, H * 1.45)); const px = devicePixelRatio || 1; cv.width = Math.round(W * px); cv.height = Math.round(HH * px); cv.style.height = HH + 'px'; paint(); }).observe(wrap);
  document.fonts?.ready.then(paint); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paint);
  // A slow sway shows the depth until you take over.
  const drift = loop(cv, dt => { phase += dt; turn = .22 * Math.sin(phase * .7); paint(); }, 30); if (sway && !calm()) drift.start();
  const mine = () => { if (drift.on) { drift.stop(); yaw += turn; turn = 0; } }; let from = null;
  cv.addEventListener('pointerdown', e => { mine(); from = [e.clientX, e.clientY, yaw, pitch]; cv.setPointerCapture?.(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!from) return; yaw = from[2] - (e.clientX - from[0]) * .011; pitch = clamp(from[3] + (e.clientY - from[1]) * .008, -.2, 1.5); paint(); });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { from = null; });
  cv.addEventListener('keydown', e => { const v = { ArrowLeft: [.15, 0], ArrowRight: [-.15, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (!v) return; e.preventDefault(); mine(); yaw += v[0]; pitch = clamp(pitch + v[1], -.2, 1.5); paint(); });
  return { redraw: () => { if (!drift.on) paint(); }, view(y, p) { mine(); yaw = y; pitch = p; paint(); }, el: cv };
}
