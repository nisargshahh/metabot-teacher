// Shared by the GPU chapters: code listings, textbook citations and little grids.
import { h, box, seg } from '../../js/kit.js';
const KW = /\b(__global__|__device__|__host__|__shared__|__constant__|__kernel|__global|__local|__private|__constant|kernel|global|local|constant|void|int|float|double|unsigned|char|size_t|const|for|while|if|else|return|extern|struct|auto|bool|static|long|import|from|def|do)\b/g;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const kw = s => esc(s).replace(KW, '<b>$1</b>');
export const paint = src => src.replace(/^\n|\s+$/g, '').split('\n').map(l => {
  const t = l.trimStart(); if (t.startsWith('# ')) return `<i>${esc(l)}</i>`;
  let k = l.indexOf('//'); if (k < 0) k = l.indexOf('  # ');
  return (t[0] === '#' ? esc(k < 0 ? l : l.slice(0, k)) : kw(k < 0 ? l : l.slice(0, k))) + (k < 0 ? '' : `<i>${esc(l.slice(k))}</i>`);
}).join('\n');
export const code = (src, cap = '') => `<pre tabindex="0"${cap ? ` aria-label="${cap}"` : ''}><code>${paint(src)}</code></pre>`;
// The same thing in several languages: { CUDA: src, HIP: src, ... }
export function tabs(root, sets, note = {}) {
  const names = Object.keys(sets), pre = h('pre', { tabindex: '0' }, h('code')), p = h('p', { class: 'hint' });
  const go = k => { pre.firstChild.innerHTML = paint(sets[k]); p.innerHTML = note[k] || ''; p.hidden = !note[k]; };
  seg(root, { label: 'Language', value: names[0], options: names.map(n => [n, n]), on: go }); root.append(pre, p); go(names[0]);
}
// Citations of the course textbook, linked to each chapter's page.
const CH = { 1: ['00006-9', 'Introduction'], 2: ['00014-8', 'Heterogeneous data parallel computing'], 3: ['00004-5', 'Multidimensional grids and data'], 4: ['00003-3', 'Compute architecture and scheduling'], 5: ['00018-5', 'Memory architecture and data locality'], 6: ['00016-1', 'Performance considerations'], 7: ['00008-2', 'Convolution'], 8: ['00017-3', 'Stencil'], 9: ['00015-X', 'Parallel histogram'], 10: ['00023-9', 'Reduction'], 11: ['00022-7', 'Prefix sum (scan)'], 12: ['00025-2', 'Merge'], 13: ['00019-7', 'Sorting'], 14: ['00010-0', 'Sparse matrix computation'], 15: ['00011-2', 'Graph traversal'], 16: ['00024-0', 'Deep learning'], 17: ['00012-4', 'Iterative MRI reconstruction'], 18: ['00009-4', 'Electrostatic potential map'], 19: ['00002-1', 'Parallel programming and computational thinking'], 20: ['00007-0', 'Programming a heterogeneous computing cluster'], 21: ['00001-X', 'CUDA dynamic parallelism'], 22: ['00013-6', 'Advanced practices and future evolution'] };
export const pm = (n, where, why) => [`Hwu, Kirk & El Hajj, ch. ${n}: ${CH[n][1]}`, 'https://doi.org/10.1016/B978-0-323-91231-0.' + CH[n][0], `Course textbook, ${where}. ${why}`];
export const pmA = (where, why) => ['Hwu, Kirk & El Hajj, Appendix A: Numerical considerations', 'https://shop.elsevier.com/books/programming-massively-parallel-processors/hwu/978-0-323-91231-0', `Course textbook, ${where}. ${why}`];
export const guide = why => ['CUDA Programming Guide', 'https://docs.nvidia.com/cuda/cuda-programming-guide/', why];
export const best = why => ['CUDA C++ Best Practices Guide', 'https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/', why];
export const limits = why => ['CUDA compute capabilities', 'https://docs.nvidia.com/cuda/cuda-programming-guide/05-appendices/compute-capabilities.html', why];
export const hip = why => ['HIP documentation', 'https://rocm.docs.amd.com/projects/HIP/en/latest/', why];
// One square: cls f = coloured, fl = grey, fb = empty.
export const sq = (x, y, w, hh, cls = 'fb', t = '', extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${Math.min(4, w / 5)}" class="${cls}" ${cls === 'fb' ? 'style="stroke:var(--line);stroke-width:1.5"' : ''} ${extra}/>${t === '' ? '' : `<text x="${x + w / 2}" y="${y + hh / 2 + 4.5}" text-anchor="middle"${cls === 'f' || cls === 'neg' ? ' style="fill:var(--on)"' : ''}>${t}</text>`}`;
export const num = n => Math.round(n).toLocaleString('en');
export const big = root => { const a = h('p', { class: 'big-n' }), b = h('p', { class: 'live', 'aria-live': 'polite' }); root.append(a, b); return (x, y) => { a.textContent = x; b.innerHTML = y; }; };
export { box };
