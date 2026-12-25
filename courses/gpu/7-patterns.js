import { h, live, slider, seg, steps, draw, T, arrow, wiki, bars, btn, row } from '../../js/kit.js';
import { code, pm, guide, best, sq, big, num } from './g.js';
import * as V from './v.js';
export default { id: 'patterns', title: 'Patterns I: neighbours and totals', blurb: 'Convolution, stencils, histograms, reductions', color: 'pink', lessons: [
{ id: 'convolution', title: 'Convolution and constant memory', mins: 6, blocks: [
  '<p><strong>Convolution</strong> is blur, generalised. Slide a small window of weights (the <strong>filter</strong>) over the data. Each output is the weighted sum of what’s under the window. Different weights blur, sharpen, find edges, or form the layers of an image-recognition network.</p>',
  { title: 'Slide the filter', try(r) { const x = [1, 2, 3, 4, 8, 8, 8, 2, 1, 1], F = { blur: [1, 1, 1], edge: [-1, 0, 1], sharp: [-1, 3, -1] }; let f = 'blur', p = 3; const w = draw(r, 168, 'One-dimensional convolution'), l = live(r); const go = () => { const k = F[f], y = x.map((_, i) => i && i < 9 ? k[0] * x[i - 1] + k[1] * x[i] + k[2] * x[i + 1] : ''); w(T(10, 16, 'Input', 'class="sm"') + x.map((v, i) => sq(10 + i * 32, 22, 29, 28, Math.abs(i - p) < 2 ? 'fl' : 'fb', v)).join('') + k.map((v, i) => sq(10 + (p - 1 + i) * 32, 66, 29, 28, 'f', v)).join('') + arrow(24 + p * 32, 98, 24 + p * 32, 122, 'on') + y.map((v, i) => sq(10 + i * 32, 126, 29, 28, i === p ? 'f' : 'fb', i <= p ? v : '')).join('')); l.innerHTML = `${k.map((v, i) => `${v} × ${x[p - 1 + i]}`).join(' + ')} = <strong>${y[p]}</strong>`; }; seg(r, { label: 'Filter', value: f, options: [['blur', 'Sum'], ['edge', 'Edges'], ['sharp', 'Sharpen']], on: v => { f = v; go(); } }); slider(r, { label: 'Position', min: 1, max: 8, value: p, on: v => { p = v; go(); } }); go(); } },
  '<h2>Put the filter in constant memory</h2><p>Every thread reads the same few weights, and nobody changes them. That’s precisely what <strong>constant memory</strong> is for: a small, read-only space with its own cache.</p>' + code(`
#define R 4
__constant__ float f[2 * R + 1];

__global__ void conv(const float* x,
                     float* y, int n) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  if (i < R || i >= n - R) return;
  float sum = 0;
  for (int j = -R; j <= R; j++)
    sum += f[j + R] * x[i + j];
  y[i] = sum;
}

// on the host, before launching:
cudaMemcpyToSymbol(f, h_f, sizeof(h_f));`) + '<p>All threads of a warp want the same weight at the same moment, so one cache access can be broadcast to all 32. In effect, filter reads vanish from your memory traffic, and that alone roughly doubles arithmetic intensity.</p>',
  '<h2>Halo cells</h2><p>To tile a convolution, a block loads its own inputs <em>plus</em> the neighbours that the window reaches at the edges. Those extras are called <strong>halo</strong> cells.</p>',
  { title: 'Is tiling worth it?', hint: 'A 2D filter over square tiles. Without tiling, each output reads the entire window.', try(r) { let R = 2, B = 16; const o = big(r); const go = () => { const k = (2 * R + 1) ** 2, load = (B + 2 * R) ** 2, x = B * B * k / load; o(x.toFixed(1) + '× less traffic', `The tile loads ${num(load)} values, of which ${num(load - B * B)} (${((1 - B * B / load) * 100).toFixed(0)}%) are halo. Without tiling: ${num(B * B * k)} loads. The ceiling for huge tiles is ${k}×.`); }; slider(r, { label: 'Filter radius', min: 1, max: 8, value: R, on: v => { R = v; go(); } }); slider(r, { label: 'Tile width', min: 2, max: 7, value: 4, fmt: v => 2 ** v, on: v => { B = 2 ** v; go(); } }); go(); } },
  '<p>Small tiles with wide filters spend most of their loads on halos. Hence: make tiles as large as shared memory allows.</p>' ],
  links: [pm(7, '§7.2–7.5, pp. 156–170', 'Constant memory, halo cells and two tiled versions.'), wiki('Convolution', 'The mathematics and more pictures.'), wiki('Kernel_(image_processing)', 'A gallery of filters.', 'Image-processing kernels')],
  key: 'Convolution is a sliding weighted sum. Put filters in constant memory, and tile the input with halo cells around the edge.',
  quiz: { q: 'Why does a filter suit constant memory?', a: ['It’s small, read-only and read by every thread', 'It’s large and changes often', 'Constant memory is the biggest'], why: 'One cached value can be broadcast to an entire warp. Constant memory is limited to 64 KB and can’t be written by kernels.' } },

{ id: 'stencil', title: 'Stencils: simulating the world', mins: 6, blocks: [
  '<p>Weather, heat, sound and fluids are simulated by chopping space into a grid and updating every cell from its neighbours, over and over. That neighbour pattern is a <strong>stencil</strong>. It looks like a convolution, but it’s usually 3D and only reaches along the axes, like a plus sign.</p>',
  { title: 'Watch heat spread', hint: 'A real five-point stencil. Tap the plate to add heat.', try(r) { const N = 22; let g = Array(N * N).fill(0), n = 0, id = 0; const w = draw(r, 300, 'Heat on a plate'), l = live(r); g[8 * N + 6] = g[8 * N + 7] = g[14 * N + 15] = 1; const show = () => { w(`<g class="hp">${g.map((v, i) => `<rect x="${16 + i % N * 14}" y="${Math.floor(i / N) * 13.600}" width="14.300" height="13.900" class="f" opacity="${(.06 + .94 * Math.min(1, Math.sqrt(v))).toFixed(3)}"/>`).join('')}</g>`).querySelector('.hp').addEventListener('click', e => { const i = [...e.currentTarget.children].indexOf(e.target); if (i >= 0) { const x = i % N, y = Math.floor(i / N); if (x > 0 && y > 0 && x < N - 1 && y < N - 1) g[i] = 1; show(); } }); l.textContent = `Step ${n}. Every cell became a mix of itself and its four neighbours, all at once.`; }; const step = () => { const o = g.slice(); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; o[i] = g[i] + .2 * (g[i - 1] + g[i + 1] + g[i - N] + g[i + N] - 4 * g[i]); } g = o; n++; }; const q = row(r); btn(q, 'One step', () => { step(); show(); }, 'main'); btn(q, '20 steps', () => { for (let i = 0; i < 20; i++) step(); show(); }); btn(q, 'Clear', () => { g = Array(N * N).fill(0); g[10 * N + 10] = 1; n = 0; show(); }); show(); } },
  V.star7,
  code(`
// 7-point stencil in 3D: one cell of one sweep
out[IDX(z,y,x)] = c0 * in[IDX(z,y,x)]
  + c1 * (in[IDX(z,y,x-1)] + in[IDX(z,y,x+1)]
        + in[IDX(z,y-1,x)] + in[IDX(z,y+1,x)]
        + in[IDX(z-1,y,x)] + in[IDX(z+1,y,x)]);`) + '<p>After each sweep, swap the <code>in</code> and <code>out</code> pointers and launch again. No copying needed.</p>',
  '<h2>Why stencils need different tricks</h2><p>A 3 × 3 × 3 convolution uses each loaded cell 27 times. A 7-point stencil uses it only 7 times, so tiling pays back less. In 3D the halo also gets relatively bigger: an 8 × 8 × 8 tile holds 512 cells, and its six faces need another 384.</p>',
  '<p>The remedy is to <strong>march through z</strong>. Each thread handles a whole column of cells, moving up one layer at a time:</p>',
  { title: 'Three layers in motion', try(r) { steps(r, 170, 'Marching through layers', i => [0, 1, 2, 3, 4].map(z => { const k = z - i, on = k === 0 || k === 1 || k === 2; return sq(110, 134 - z * 32, 120, 26, k === 1 ? 'f' : on ? 'fl' : 'fb', 'layer ' + z) + (on ? T(100, 151 - z * 32, ['register', 'shared memory', 'register'][k], `text-anchor="end" class="${k === 1 ? 'ct' : 'sm'}"`) : ''); }).join('') + T(240, 152 - (i + 1) * 32, '← computing', 'class="sm"'), ['To compute layer 1, you need layers 0, 1 and 2.', 'Moving up: layer 1 becomes “below”, 2 becomes “current”, and only layer 3 is loaded.', 'Again, one new load per cell. Every layer is loaded exactly once.']); } },
  '<p>The current layer needs its left, right, front and back neighbours, which belong to other threads, so it goes in shared memory. The layers above and below are needed only at the thread’s own position, so they can stay in <strong>registers</strong>. That’s <strong>register tiling</strong>.</p>' ],
  links: [pm(8, '§8.1–8.5, pp. 174–188', 'Stencils, coarsening in z and register tiling.'), ['Finite difference methods in CUDA', 'https://developer.nvidia.com/blog/finite-difference-methods-cuda-cc-part-1/', 'A worked 3D example from NVIDIA.'], wiki('Finite_difference_method', 'Where the weights come from.')],
  key: 'Stencils update each cell from its axis neighbours. In 3D, march through layers: one in shared memory, those above and below in registers.',
  quiz: { q: 'Why can the layers above and below live in registers?', a: ['Each thread needs them only at its own position', 'They’re smaller than the other layers', 'They never change'], why: 'Registers are private to a thread. The plus-shaped stencil needs z-neighbours only directly above and below.' } },

{ id: 'atomics', title: 'Histograms and the lost update', mins: 6, blocks: [
  '<p>Counting how many pixels have each brightness looks trivial: <code>bins[v]++</code>. But that’s three steps in disguise: <strong>read</strong>, <strong>add</strong>, <strong>write</strong>. If two threads interleave, one update vanishes.</p>',
  { title: 'Lose a count', hint: 'Two threads both add 1 to a counter that holds 5. Choose who moves next.', try(r) { let s; const w = draw(r, 130, 'Two threads updating one counter'), l = live(r), q = row(r); const A = ['read', 'add', 'write']; const go = () => { w([0, 1].map(t => T(56 + t * 228, 18, 'Thread ' + 'AB'[t], 'text-anchor="middle" class="b"') + A.map((a, i) => sq(16 + t * 228, 26 + i * 33, 80, 28, s.p[t] > i ? 'f' : 'fb', i === 0 && s.p[t] > 0 ? `read ${s.r0[t]}` : i === 2 && s.p[t] > 2 ? `write ${s.r[t]}` : a)).join('')).join('') + T(170, 52, 'counter', 'text-anchor="middle" class="sm"') + sq(140, 60, 60, 42, 'fl', s.m)); a.disabled = s.p[0] > 2; b.disabled = s.p[1] > 2; l.innerHTML = s.p[0] + s.p[1] < 6 ? 'Both threads should bring the total to 7.' : s.m === 7 ? '<strong>7. Correct</strong>, because one finished before the other began. Now try alternating.' : '<strong>6. One update was lost.</strong> Both read 5, so both wrote 6.'; }; const mv = t => () => { const k = s.p[t]++; if (k === 0) s.r0[t] = s.r[t] = s.m; else if (k === 1) s.r[t]++; else s.m = s.r[t]; go(); }; const a = btn(q, 'Move A', mv(0), 'main'), b = btn(q, 'Move B', mv(1), 'main'); const z = () => { s = { p: [0, 0], r: [0, 0], r0: [0, 0], m: 5 }; go(); }; btn(q, 'Reset', z); z(); } },
  '<p>An <strong>atomic operation</strong> does all three steps as one unbreakable unit. Others hitting the same address must wait.</p>' + code(`
__global__ void histogram(const unsigned char* v,
                  unsigned int* bins, int n) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  if (i < n)
    atomicAdd(&bins[v[i]], 1);
}`) + '<p>There’s a family of them: <code>atomicMin</code>, <code>atomicMax</code>, <code>atomicExch</code> (swap) and <code>atomicCAS</code> (compare-and-swap), from which you can build any other.</p>',
  '<h2>Correct, but painfully slow</h2><p>Atomics on the same address happen strictly one at a time. The textbook’s example: a memory system that could deliver 32 billion values per second manages just <strong>2.5 million</strong> atomic updates per second on a single DRAM address, because each needs a 200-cycle read and a 200-cycle write.</p>',
  { title: 'Everyone wants the same bin', try(r) { let L = 400, k = 1; const o = big(r); const go = () => { const x = 1e9 / L * k, d = 1e8 / x; o((x >= 1e9 ? (x / 1e9).toFixed(1) + ' billion' : (x / 1e6).toFixed(1) + ' million') + ' updates/s', `Counting 100 million values would take ${d >= 1 ? d.toFixed(1) + ' s' : (d * 1000).toFixed(0) + ' ms'}.`); }; seg(r, { label: 'Where', value: 400, options: [[400, 'DRAM'], [40, 'L2 cache'], [4, 'Shared']], on: v => { L = v; go(); } }); slider(r, { label: 'Bins hit evenly', min: 0, max: 8, value: 0, fmt: v => 2 ** v, on: v => { k = 2 ** v; go(); } }); go(); r.append(h('p', { class: 'hint' }, 'At 1 GHz, with illustrative costs of 400, 40 and 4 cycles per update. Shared memory is also separate for each block, which multiplies its rate further.')); } },
  '<p>Modern GPUs do atomics in the L2 cache, which helps a lot. The next lesson avoids the fight altogether.</p>' ],
  links: [pm(9, '§9.1–9.3, pp. 192–200', 'Race conditions and the throughput calculation.'), guide('See “Atomic Functions”.'), wiki('Race_condition', 'Including some that did real harm.')],
  key: 'x++ is read, add, write. When threads share a target, use atomics. They’re correct, but updates to one address go one at a time.',
  quiz: { q: 'Two threads run bins[3]++ without atomics on a bin holding 5. What can it hold afterwards?', a: ['6 or 7', 'Always 7', 'Always 6'], why: 'It depends on timing. If their steps overlap you lose one. That’s why races are hard to find by testing.' } },

{ id: 'privatise', title: 'Private copies beat queues', mins: 4, blocks: [
  '<p>If a hundred people must count ballots, you don’t have them shout numbers at one person with a pencil. Each counts a pile privately, and the totals are added at the end. That’s <strong>privatisation</strong>.</p>' + code(`
__shared__ unsigned int mine[256];
// (first set mine[] to zero, then a barrier)

for (int i = start; i < n; i += stride)
  atomicAdd(&mine[v[i]], 1);  // fast, on-chip
__syncthreads();

// merge: one global atomic per bin
if (threadIdx.x < 256 && mine[threadIdx.x] > 0)
  atomicAdd(&bins[threadIdx.x],
            mine[threadIdx.x]);`),
  { title: 'Count the slow updates', hint: '16 million values, 256 bins.', try(r) { const b = bars(r), l = live(r); const go = e => { const B = 2 ** e, n = 2 ** 24, m = B * 256; const lg = v => Math.log2(v) / 24; b([['No copies', 1, '16.8M'], [`${num(B)} copies`, lg(m), m >= 1e6 ? (m / 1e6).toFixed(1) + 'M' : num(m), true]]); l.innerHTML = `Global atomics fall from 16.8 million to at most ${num(m)}: <strong>${num(n / m)}× fewer</strong>. ${e > 12 ? 'With so many blocks, merging is no longer cheap. Coarsen: fewer blocks, each reading more.' : ''}`; }; slider(r, { label: 'Blocks', min: 4, max: 16, value: 8, fmt: v => num(2 ** v), on: go }); go(8); r.append(h('p', { class: 'hint' }, 'Bars use a logarithmic scale.')); } },
  '<p>Two supporting ideas:</p><ul><li><strong>Coarsening:</strong> launch only as many blocks as fit on the GPU, and let each thread loop over many values. Fewer private copies means less merging.</li><li><strong>How to share out the input:</strong> threads should take <em>interleaved</em> elements (0, 256, 512, …) so that each warp reads neighbours and coalesces. Giving each thread its own contiguous chunk is good on a CPU, bad here.</li></ul>',
  { more: ['Aggregation: when the data repeats', '<p>A photo of a clear sky hits the same bin over and over. A thread can notice that the new value equals the last one, and just bump a private counter in a register. It performs the atomic only when the value changes.</p><p>That adds branches and registers, so it pays only when long runs are common. On random data it’s slower.</p>'] },
  { say: 'The pattern goes far beyond histograms. Whenever many threads fight over an output, ask whether each could have its own copy first.' } ],
  links: [pm(9, '§9.4–9.6, pp. 200–208', 'Privatisation, partitioning and aggregation.'), ['CUB', 'https://nvidia.github.io/cccl/', 'Contains a tuned device-wide histogram.']],
  key: 'Give each block a private copy in shared memory, then merge once. Contention nearly disappears.',
  quiz: { q: 'On a GPU, how should threads of a block divide the input?', a: ['Interleaved, so neighbours read neighbouring elements', 'One long contiguous chunk each', 'Randomly'], why: 'Interleaving puts 32 adjacent elements in a warp’s hands at once, so the loads coalesce.' } },

{ id: 'reduction', title: 'Reduction: a knockout tournament', mins: 6, blocks: [
  '<p>A <strong>reduction</strong> boils many values down to one: a sum, maximum, or average. One after another, N values need N − 1 steps. But a tennis tournament with 1,024 players takes only 10 rounds, because matches run in parallel. Same trick.</p>',
  { title: 'Run the tournament', try(r) { const x = [3, 1, 7, 0, 4, 1, 6, 3]; let op = 'sum', i = 0; const w = draw(r, 172, 'Reduction tree'), l = live(r); const go = () => { const f = { sum: (a, b) => a + b, max: Math.max }[op], L = [x]; while (L.at(-1).length > 1) L.push(L.at(-1).reduce((a, v, k) => (k % 2 ? a[a.length - 1] = f(a.at(-1), v) : a.push(v), a), [])); let s = ''; L.forEach((v, d) => { const k = 320 / v.length; v.forEach((q, j) => { const cx = 10 + (j + .5) * k; if (d && d <= i) s += [-1, 1].map(e => `<path d="M${cx + e * k / 4} ${d * 46 - 12}L${cx} ${d * 46 + 2}" class="arrow${d === i ? ' on' : ''}"/>`).join(''); s += sq(cx - 16, 4 + d * 46, 32, 28, d === i ? 'f' : d < i ? 'fl' : 'fb', d <= i ? q : ''); }); }); w(s); l.textContent = i ? `Step ${i}: ${8 >> i} operation${8 >> i > 1 ? 's' : ''} at once.${i === 3 ? ' Done in 3 steps instead of 7.' : ''}` : 'Eight values. Press Next step.'; }; seg(r, { label: 'Operation', value: op, options: [['sum', 'Sum'], ['max', 'Maximum']], on: v => { op = v; go(); } }); const q = row(r); btn(q, 'Next step', () => { i = (i + 1) % 4; go(); }, 'main'); go(); } },
  '<p>This only works if grouping doesn’t matter: (a + b) + c must equal a + (b + c). Such operations are <strong>associative</strong>. Sums, products, max and min qualify. Subtraction doesn’t. (Floating-point sums <em>almost</em> do.)</p>',
  '<h2>Who does the adding?</h2><p>The obvious version keeps partial sums where they are, so the active threads drift apart: 0, 2, 4, then 0, 4, 8, … Every warp stays busy with mostly switched-off lanes. Packing results to the left keeps the active threads together:</p>',
  { title: 'Spread out or packed?', hint: '256 values, 128 threads in 4 warps. Colour marks threads doing useful work.', try(r) { let m = 0, st = 1; const w = draw(r, 92, 'Active threads'), l = live(r); const go = () => { const act = 128 >> st, on = i => m ? i < act : i % (1 << st) === 0; let W = 0; for (let k = 0; k < 4; k++) if (Array.from({ length: 32 }, (_, i) => on(k * 32 + i)).some(Boolean)) W++; w(Array.from({ length: 128 }, (_, i) => `<rect x="${10 + i % 32 * 10}" y="${4 + (i >> 5) * 22}" width="8" height="17" rx="2" class="${on(i) ? 'f' : 'fl'}"/>`).join('')); let tot = 0; for (let s = 0; s < 8; s++) { const a = 128 >> s; tot += m ? Math.ceil(a / 32) : s < 5 ? 4 : 128 >> s; } l.innerHTML = `Step ${st + 1}: ${act} useful threads in ${W} running warp${W > 1 ? 's' : ''}. Over all 8 steps, <strong>${(255 / (tot * 32) * 100).toFixed(0)}%</strong> of lanes do useful work.`; }; seg(r, { label: 'Layout', value: 0, options: [[0, 'Spread out'], [1, 'Packed']], on: v => { m = v; go(); } }); slider(r, { label: 'Step', min: 1, max: 7, value: 1, fmt: v => v + 1, on: v => { st = v; go(); } }); go(); } },
  code(`
// packed reduction inside one block
for (int s = blockDim.x / 2; s > 0; s /= 2) {
  if (threadIdx.x < s)
    buf[threadIdx.x] += buf[threadIdx.x + s];
  __syncthreads();
}`),
  { more: ['The whole recipe for big inputs', '<ol><li>Coarsen: each thread first adds up its own share of elements, one after another. No synchronising.</li><li>Combine the threads’ sums within a block with the packed tree in shared memory.</li><li>Each block adds its result to one global total with a single atomic, or writes it out for another round.</li></ol><p>Or write one line with Thrust: <code>thrust::reduce(v.begin(), v.end())</code>.</p>'] } ],
  links: [pm(10, '§10.2–10.8, pp. 213–231', 'The same analysis. It estimates 35% for the spread-out version; counting all eight steps, as above, gives 30%.'), wiki('Reduction_operator', 'Which operations qualify.'), ['Thrust', 'https://nvidia.github.io/cccl/', 'Ready-made reductions.']],
  key: 'Reduce in a tree: log₂N steps instead of N. Pack active threads together so whole warps can rest.',
  quiz: { q: 'How many tree steps to find the maximum of 1,024 values?', a: ['10', '512', '1,023'], why: 'Each step halves the number of candidates, and 2¹⁰ = 1,024.' } },
] };
