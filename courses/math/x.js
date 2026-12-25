// Shared by the maths chapters: graph paper, small linear algebra, and links.
export const f = (v, d = 2) => { const s = (+v).toFixed(d).replace(/^-(0(\.0*)?)$/, '$1'); return s.replace('-', '−'); };
export const n0 = v => String(+(+v).toFixed(2)).replace('-', '−');
// plot({ x: [min, max], y: [min, max], H }) maps numbers to drawing units (340 wide) and draws curves.
export function plot({ x, y, H = 220, l = 30, r = 12, t = 12, b = 26 }) {
  const X = v => l + (v - x[0]) / (x[1] - x[0]) * (340 - l - r), Y = v => H - b - (v - y[0]) / (y[1] - y[0]) * (H - t - b), cl = v => Math.max(t - 8, Math.min(H, v));
  // The line lifts off wherever the curve leaves the picture
  const line = (pts, cls = 'st') => { let up = true, d = ''; for (const [a, c] of pts) { const v = Y(c); if (!(v > t - 8 && v < H - 2)) { up = true; continue; } d += (up ? 'M' : 'L') + X(a).toFixed(1) + ' ' + v.toFixed(1); up = false; } return `<path class="${cls}" d="${d}"/>`; };
  const sample = (g, a, c, n) => Array.from({ length: n + 1 }, (_, i) => { const v = a + (c - a) * i / n; return [v, g(v)]; });
  return { X, Y, line, ix: p => x[0] + (p - l) / (340 - l - r) * (x[1] - x[0]), iy: p => y[0] + (H - b - p) / (H - t - b) * (y[1] - y[0]),
    fn: (g, cls, a = x[0], c = x[1], n = 90) => line(sample(g, a, c, n), cls),
    area: (g, a, c, cls = 'wash', n = 60) => `<path class="${cls}" d="M${X(a)} ${Y(0)}${sample(g, a, c, n).map(([p, q]) => `L${X(p).toFixed(1)} ${cl(Y(q)).toFixed(1)}`).join('')}L${X(c)} ${Y(0)}Z"/>`,
    axes: ({ xt = [], yt = [], xl = '', yl = '', fx = n0, fy = n0 } = {}) => { const x0 = X(Math.max(x[0], Math.min(x[1], 0))), y0 = Y(Math.max(y[0], Math.min(y[1], 0))); return `<path class="sl" d="M${l} ${y0}H${340 - r}M${x0} ${t}V${H - b}"/>` + xt.map(v => `<text class="sm" text-anchor="middle" x="${X(v)}" y="${Math.min(H - 6, y0 + 15)}">${fx(v)}</text>`).join('') + yt.map(v => `<text class="sm" text-anchor="end" x="${Math.max(22, x0 - 5)}" y="${Y(v) + 4}">${fy(v)}</text>`).join('') + (xl ? `<text class="sm" text-anchor="end" x="${340 - r}" y="${y0 - 6}">${xl}</text>` : '') + (yl ? `<text class="sm" x="${Math.min(300, x0 + 6)}" y="${t + 6}">${yl}</text>` : ''); },
    dot: (a, c, cls = 'f', R = 5) => `<circle class="${cls}" cx="${X(a).toFixed(1)}" cy="${cl(Y(c)).toFixed(1)}" r="${R}"/>`,
    seg: (a, c, d, e, cls = 'sm2') => `<path class="${cls}" d="M${X(a).toFixed(1)} ${cl(Y(c)).toFixed(1)}L${X(d).toFixed(1)} ${cl(Y(e)).toFixed(1)}"/>` };
}
// An arrow in any colour class (st, s2, s3, s4)
export const vec = (x1, y1, x2, y2, cls = 'st', w = 3) => { const L = Math.hypot(x2 - x1, y2 - y1); if (L < 2) return ''; const a = Math.atan2(y2 - y1, x2 - x1), r = Math.min(11, L), p = s => `${(x2 - r * Math.cos(a + s)).toFixed(1)} ${(y2 - r * Math.sin(a + s)).toFixed(1)}`, F = { st: 'f', s2: 'f2', s3: 'f3', s4: 'f4', sm2: 'fm' }[cls]; return `<path class="${cls}" style="stroke-width:${w}" d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${(x2 - r * .7 * Math.cos(a)).toFixed(1)} ${(y2 - r * .7 * Math.sin(a)).toFixed(1)}"/><path class="${F}" d="M${x2.toFixed(1)} ${y2.toFixed(1)}L${p(.45)}L${p(-.45)}Z"/>`; };
export const erf = x => { const t = 1 / (1 + .3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y; };
export const Phi = z => .5 * (1 + erf(z / Math.SQRT2)), pdf = (x, m = 0, s = 1) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
export const randn = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
// Same numbers every time, so a drawing doesn't jump about
export const seeded = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
export const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const table = (head, rows) => `<div class="tw"><table><tr>${head.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;
export const mml = (n, name, why) => [`Mathematics for Machine Learning, ch. ${n}: ${name}`, 'https://mml-book.github.io/', why + ' Free PDF.'];
export const dl = (slug, name, why) => [`Deep Learning (Goodfellow, Bengio, Courville): ${name}`, `https://www.deeplearningbook.org/contents/${slug}.html`, why];
export const b3 = (slug, name, why) => [`3Blue1Brown: ${name}`, 'https://www.3blue1brown.com/lessons/' + slug, why];
export const d2l = (path, name, why) => [`Dive into Deep Learning: ${name}`, 'https://d2l.ai/' + path, why];
export const mit = why => ['MIT 18.06 Linear Algebra (Gilbert Strang)', 'https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/', why];
export const s110 = why => ['Harvard Stat 110: Probability', 'https://stat110.hsites.harvard.edu/', why];
export const seeing = why => ['Seeing Theory (Brown University)', 'https://seeing-theory.brown.edu/', why];
