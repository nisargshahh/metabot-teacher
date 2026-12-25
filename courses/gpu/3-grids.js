import { h, live, slider, seg, steps, draw, T, arrow, wiki, bars, btn, row } from '../../js/kit.js';
import { code, pm, guide, sq, big, num } from './g.js';
import * as V from './v.js';
export default { id: 'grids', title: 'Grids and images', blurb: 'Two dimensions, blurs and matrix multiplication', color: 'violet', lessons: [
{ id: 'row-major', title: 'Flattening two dimensions', mins: 4, blocks: [
  '<p>Memory is one long street of numbered houses. It has no rows or columns. When you store a picture or matrix, you must decide how to lay it out on that street.</p><p>C and CUDA programs usually use <strong>row-major</strong> order: the whole first row, then the whole second row. Fortran and MATLAB use <strong>column-major</strong>.</p><p class="paper">index = row × width + column</p>',
  { title: 'Find the house number', hint: 'Tap any cell.', try(r) { let R = 1, C = 2, o = 'r'; const W = 5, H = 4, w = draw(r, 208, 'A 4 by 5 array and its layout in memory'), l = live(r); const at = (y, x) => o === 'r' ? y * W + x : x * H + y; const go = () => { let s = ''; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) s += `<g data-i="${y * W + x}" style="cursor:pointer">` + sq(75 + x * 38, 6 + y * 34, 34, 30, y === R && x === C ? 'f' : (o === 'r' ? y === R : x === C) ? 'fl' : 'fb', at(y, x)) + '</g>'; for (let i = 0; i < W * H; i++) s += sq(8 + i * 16.200, 168, 14.500, 24, i === at(R, C) ? 'f' : (o === 'r' ? Math.floor(i / W) === R : Math.floor(i / H) === C) ? 'fl' : 'fb'); s += T(8, 160, 'In memory:', 'class="sm"'); w(s).querySelectorAll('[data-i]').forEach(g => g.addEventListener('click', () => { const i = +g.dataset.i; R = Math.floor(i / W); C = i % W; go(); })); l.innerHTML = o === 'r' ? `Row ${R}, column ${C}: ${R} × ${W} + ${C} = <strong>${at(R, C)}</strong>` : `Row ${R}, column ${C}: ${C} × ${H} + ${R} = <strong>${at(R, C)}</strong>`; }; seg(r, { label: 'Order', value: 'r', options: [['r', 'Row-major'], ['c', 'Column-major']], on: v => { o = v; go(); } }); go(); } },
  V.unroll,
  '<p>Why not just write <code>a[row][col]</code>? The compiler needs to know the width in advance to do that sum for you. With sizes only known at run time, you do it yourself.</p><p>Three dimensions add one more layer:</p><p class="paper">index = (plane × height + row) × width + column</p>',
  { say: 'Notice that neighbours in a row are next-door in memory, but neighbours in a column are a whole row apart. That fact will decide how fast your kernels run in chapter 6.' } ],
  links: [pm(3, '§3.2, pp. 51–58', 'Row-major and column-major layouts.'), wiki('Row-_and_column-major_order', 'Which languages use which.', 'Row- and column-major order')],
  key: 'Multidimensional arrays are flattened. In row-major order, index = row × width + column, and row neighbours sit side by side.',
  quiz: { q: 'A row-major matrix has width 400. Where’s row 20, column 10?', a: ['8,010', '4,020', '230'], why: '20 × 400 + 10 = 8,010.' } },

{ id: 'cover', title: 'Tiling a picture with blocks', mins: 5, blocks: [
  '<p>Grids and blocks can have up to three dimensions, described by a <code>dim3</code>. For a picture, two is natural: one thread per pixel.</p>' + code(`
__global__ void grey(uchar3* in, uchar* out,
                     int w, int h) {
  int x = blockIdx.x * blockDim.x + threadIdx.x;
  int y = blockIdx.y * blockDim.y + threadIdx.y;
  if (x < w && y < h) {
    uchar3 p = in[y * w + x];
    out[y * w + x] =
      0.21f * p.x + 0.72f * p.y + 0.07f * p.z;
  }
}

dim3 block(16, 16);
dim3 grid((w + 15) / 16, (h + 15) / 16);
grey<<<grid, block>>>(d_in, d_out, w, h);`) + '<p>Pictures rarely divide evenly into blocks, so the blocks hang over the edges. Those extra threads must do nothing.</p>',
  { title: 'Cover the picture', hint: 'Change the picture size and see how many threads are wasted.', try(r) { let W = 76, H = 62, B = 16; const w = draw(r, 220, 'Blocks covering an image'), l = live(r); const go = () => { const gx = Math.ceil(W / B), gy = Math.ceil(H / B), k = Math.min(300 / (gx * B), 205 / (gy * B)); let s = `<rect x="10" y="8" width="${W * k}" height="${H * k}" class="f" opacity=".3"/>`; for (let y = 0; y < gy; y++) for (let x = 0; x < gx; x++) s += `<rect x="${10 + x * B * k}" y="${8 + y * B * k}" width="${B * k}" height="${B * k}" style="fill:none;stroke:var(--ink);stroke-width:1.2"/>`; w(s + `<rect x="10" y="8" width="${W * k}" height="${H * k}" class="st"/>`); const t = gx * gy * B * B, u = W * H; l.innerHTML = `${gx} × ${gy} = <strong>${gx * gy} blocks</strong>, ${num(t)} threads for ${num(u)} pixels. ${t === u ? 'A perfect fit.' : `${num(t - u)} threads (${((1 - u / t) * 100).toFixed(1)}%) have nothing to do.`}`; }; slider(r, { label: 'Width', min: 20, max: 128, value: W, on: v => { W = v; go(); } }); slider(r, { label: 'Height', min: 20, max: 96, value: H, on: v => { H = v; go(); } }); seg(r, { label: 'Block', value: 16, options: [[8, '8 × 8'], [16, '16 × 16'], [32, '32 × 32']], on: v => { B = v; go(); } }); go(); } },
  '<p>For a real photo, say 4,000 pixels wide, the overhang is a rounding error. For tiny data it can be most of the work.</p>',
  { who: 'tagbot', say: 'Why is green multiplied by 0.72? That seems unfair to blue.' },
  '<p>Human eyes are most sensitive to green and least to blue. A plain average would make blue skies look too bright.</p>',
  { more: ['The order of dimensions', '<p><code>dim3 block(x, y, z)</code> lists x first, but when we index memory we write the highest dimension first: <code>z</code>, then <code>y</code>, then <code>x</code>. Mixing them up is a classic bug, and it often goes unnoticed because square test images still look right. Always test with a non-square picture.</p><p>Limits: a block can have at most 1,024 threads in total, so 32 × 32 is the largest square.</p>'] } ],
  links: [pm(3, '§3.1–3.2, pp. 47–58', 'Analyses a 62 × 76 picture covered by 16 × 16 blocks, the starting size above.'), wiki('Grayscale', 'Where the colour weights come from.')],
  key: 'Use 2D blocks for 2D data. Round the grid up, and let out-of-range threads do nothing.',
  quiz: { q: 'How many 16 × 16 blocks cover a 100 × 50 picture?', a: ['28', '20', '19.5'], why: '100 ÷ 16 rounds up to 7, and 50 ÷ 16 rounds up to 4. 7 × 4 = 28.' } },

{ id: 'blur', title: 'Blur: reading your neighbours', mins: 5, blocks: [
  '<p>Greyscale was easy: one pixel in, one pixel out. To blur, each thread averages a whole <strong>window</strong> of pixels around its own.</p>' + code(`
int sum = 0, count = 0;
for (int dy = -R; dy <= R; dy++)
  for (int dx = -R; dx <= R; dx++) {
    int yy = y + dy, xx = x + dx;
    if (yy >= 0 && yy < h &&
        xx >= 0 && xx < w) {
      sum += in[yy * w + xx];
      count++;
    }
  }
out[y * w + x] = sum / count;`),
  { title: 'Blur a tiny picture', hint: 'The picture is recomputed exactly as the kernel above would.', try(r) { const N = 14, img = Array.from({ length: N * N }, (_, i) => { const x = i % N - 6.5, y = Math.floor(i / N) - 6.5, d = Math.hypot(x, y); return d < 6.4 && !(Math.hypot(Math.abs(x) - 2.500, y + 2) < 1.2) && !(y > 1 && y < 3.600 && Math.abs(Math.hypot(x, y - .3) - 3) < .8) ? 1 : 0; }); const w = draw(r, 200, 'Original and blurred picture'), l = live(r); const go = R => { const out = img.map((_, i) => { const x = i % N, y = Math.floor(i / N); let s = 0, c = 0; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (x + a >= 0 && x + a < N && y + b >= 0 && y + b < N) { s += img[(y + b) * N + x + a]; c++; } return s / c; }); const p = (d, X) => d.map((v, i) => `<rect x="${X + i % N * 11}" y="${24 + Math.floor(i / N) * 11}" width="11.300" height="11.300" class="f" opacity="${(.06 + v * .94).toFixed(3)}"/>`).join(''); w(T(8, 16, 'Input') + T(178, 16, 'Output') + p(img, 8) + p(out, 178)); const n = (2 * R + 1) ** 2; l.textContent = `Radius ${R}: each thread reads ${n} pixel${n > 1 ? 's' : ''} to write 1. A 10-megapixel photo would need ${num(n * 10)} million reads.`; }; slider(r, { label: 'Radius', min: 0, max: 4, value: 1, on: go }); go(1); } },
  '<p>Two important habits show up here:</p><ul><li><strong>Read from one array, write to another.</strong> If you blurred in place, some threads would read pixels that others had already changed, and the result would depend on luck.</li><li><strong>Check bounds when reading too.</strong> A pixel in the corner has only four real neighbours in a 3 × 3 window, so we count how many we used.</li></ul>',
  { say: 'Neighbouring threads read almost the same pixels. With a 9 × 9 window, each pixel gets fetched 81 times. Remember that waste. We’ll fix it in chapter 7.' } ],
  links: [pm(3, '§3.3, pp. 58–62', 'The image-blur kernel and its edge cases.'), wiki('Box_blur', 'The maths of the simplest blur.'), wiki('Kernel_(image_processing)', 'Other windows: sharpen, edge detection and more.', 'Image-processing kernels')],
  key: 'A thread may read many inputs, but write to a separate output. Reads need bounds checks as much as writes.',
  quiz: { q: 'Why not blur the picture in place?', a: ['Threads would read pixels others have already blurred', 'It would use too much memory', 'The GPU can’t write to its input'], why: 'Threads run in no particular order, so some neighbours would be old and some new. That’s a race condition.' } },

{ id: 'matmul', title: 'Matrix multiplication', mins: 6, blocks: [
  '<p>If you learn one kernel, learn this one. Neural networks, physics and graphics all lean on it. Each output cell is a <strong>dot product</strong>: walk along a row of A and down a column of B, multiply pairs, add them up.</p>',
  { title: 'Follow one thread', try(r) { let i = 1, j = 2; const n = 4, A = [2, 0, 1, 3, 1, 2, 0, 1, 0, 1, 4, 2, 3, 1, 1, 0], B = [1, 2, 0, 1, 0, 1, 3, 2, 2, 0, 1, 1, 1, 1, 2, 0], w = draw(r, 262, 'Matrix multiplication'), l = live(r); let k = 0; const c = 29; const go = () => { let s = T(150 + 58, 14, 'B', 'text-anchor="middle" class="b"') + T(16, 200, 'A', 'class="b"') + T(276, 200, 'C'); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { s += sq(150 + x * c, 20 + y * c, 26, 26, x === j ? (y === k ? 'f' : 'fl') : 'fb', B[y * n + x]) + sq(28 + x * c, 142 + y * c, 26, 26, y === i ? (x === k ? 'f' : 'fl') : 'fb', A[y * n + x]) + `<g data-i="${y * n + x}" style="cursor:pointer">` + sq(150 + x * c, 142 + y * c, 26, 26, y === i && x === j ? 'f' : 'fb', y === i && x === j ? '?' : '') + '</g>'; } w(s).querySelectorAll('[data-i]').forEach(g => g.addEventListener('click', () => { i = Math.floor(g.dataset.i / n); j = g.dataset.i % n; k = 0; go(); })); const t = Array.from({ length: k + 1 }, (_, q) => `${A[i * n + q]}×${B[q * n + j]}`), v = Array.from({ length: k + 1 }, (_, q) => A[i * n + q] * B[q * n + j]).reduce((a, b) => a + b); l.innerHTML = `C[${i}][${j}] = ${t.join(' + ')} ${k < n - 1 ? '+ …' : ''}<br><strong>${k < n - 1 ? 'so far' : 'total'}: ${v}</strong>`; }; const q = row(r); btn(q, 'Next k', () => { k = (k + 1) % n; go(); }, 'main'); r.append(h('p', { class: 'hint' }, 'Tap a cell of C to follow a different thread.')); go(); } },
  V.cube,
  code(`
__global__ void matmul(const float* A,
    const float* B, float* C, int n) {
  int row = blockIdx.y * blockDim.y + threadIdx.y;
  int col = blockIdx.x * blockDim.x + threadIdx.x;
  if (row < n && col < n) {
    float sum = 0;
    for (int k = 0; k < n; k++)
      sum += A[row * n + k] * B[k * n + col];
    C[row * n + col] = sum;
  }
}`),
  '<p>The two outer loops over rows and columns became the grid. The inner loop over <code>k</code> stays inside each thread.</p>',
  { title: 'Count the cost', try(r) { const o = big(r); const go = e => { const n = 2 ** e, f = 2 * n ** 3, t = Math.max(f / 19.5e12, f * 4 / 1555e9), g = f / 19.5e12; const u = s => s >= 1 ? s.toFixed(1) + ' s' : s >= 1e-3 ? (s * 1e3).toFixed(1) + ' ms' : (s * 1e6).toFixed(1) + ' µs'; o(u(t), `for ${num(n)} × ${num(n)}, limited by memory. If data arrived instantly it would be ${u(g)}, about 50× faster.`); }; slider(r, { label: 'Matrix size', min: 7, max: 14, value: 12, fmt: v => num(2 ** v), on: go }); go(12); r.append(h('p', { class: 'hint' }, 'NVIDIA A100 peak figures: 19,500 GFLOPS and 1,555 GB/s, with every value fetched from global memory.')); } },
  '<p>That 50× gap is the plot of chapter 5. This simple kernel is correct, parallel, and spends 98% of its potential waiting for data.</p>',
  { more: ['In real projects', '<p>Never ship your own matrix multiplication. <strong>cuBLAS</strong> on NVIDIA and <strong>rocBLAS</strong> on AMD have been tuned for years. We study it because the tricks that make it fast work almost everywhere.</p>'] } ],
  links: [pm(3, '§3.4, pp. 62–66', 'The basic matrix-multiplication kernel.'), ['cuBLAS', 'https://docs.nvidia.com/cuda/cublas/', 'What you should call in real code.'], wiki('Matrix_multiplication_algorithm', 'Other algorithms, including Strassen’s.')],
  key: 'One thread per output cell, each doing a dot product. It’s perfectly parallel, but starved of data.',
  quiz: { q: 'In the GPU version, what happened to the three nested loops?', a: ['The two outer ones became threads; the inner one stayed', 'All three became threads', 'The inner one became threads; the outer ones stayed'], why: 'Rows and columns of the output are independent. The k loop accumulates into one sum, so each thread keeps it.' } },
] };
