import { h, live, slider, seg, steps, draw, T, node, arrow, wiki, bars, btn, row } from '../../js/kit.js';
import { code, tabs, pm, guide, best, sq, big, num } from './g.js';
export default { id: 'advanced', title: 'Advanced CUDA', blurb: 'Streams, unified memory, libraries, many GPUs', color: 'teal', lessons: [
{ id: 'streams', title: 'Streams: do things at once', mins: 6, blocks: [
  '<p>So far we’ve copied in, computed, copied out, one after another. But a GPU has separate hardware for copying in each direction and for running kernels. While one batch computes, the next could already be arriving.</p><p>A <strong>stream</strong> is a queue of work. Within a stream, things run in order. Different streams may overlap.</p>',
  { title: 'Overlap the batches', try(r) { let S = 1; const w = draw(r, 150, 'Timeline with streams'), l = live(r); const go = () => { const N = 4, d = [2, 3, 2], free = [0, 0, 0], st = Array(S).fill(0); const ops = []; for (let b = 0; b < N; b++) { const s = b % S; let t = st[s]; d.forEach((len, e) => { t = Math.max(t, free[e]); ops.push([b, e, t, len]); t += len; free[e] = t; }); st[s] = t; } const end = Math.max(...free), k = 264 / 28; w(['Copy in', 'Kernel', 'Copy out'].map((t, i) => T(56, 30 + i * 40, t, 'text-anchor="end" class="sm"')).join('') + ops.map(([b, e, t, n]) => sq(64 + t * k, 10 + e * 40, n * k - 1.500, 30, b % 2 ? 'fl' : 'f', b + 1)).join('') + `<path d="M${64 + end * k} 4V130" class="st"/>` + T(Math.min(64 + end * k, 290), 145, `${end} units`, 'text-anchor="middle" class="ct"')); l.innerHTML = S === 1 ? 'One stream: 4 batches take 28 units. Two of the three engines are always idle.' : `${S} streams: ${end} units, <strong>${(28 / end).toFixed(1)}× faster</strong>, with no change to the kernel.`; }; seg(r, { label: 'Streams', value: 1, options: [[1, '1 stream'], [2, '2 streams'], [3, '3 streams']], on: v => { S = v; go(); } }); go(); } },
  code(`
cudaStream_t s[2];
cudaStreamCreate(&s[0]);
cudaStreamCreate(&s[1]);

for (int b = 0; b < batches; b++) {
  cudaStream_t q = s[b % 2];
  cudaMemcpyAsync(d_in[b % 2], in + b * n, bytes,
                  cudaMemcpyHostToDevice, q);
  work<<<blocks, 256, 0, q>>>(d_in[b % 2],
                              d_out[b % 2], n);
  cudaMemcpyAsync(out + b * n, d_out[b % 2], bytes,
                  cudaMemcpyDeviceToHost, q);
}
cudaDeviceSynchronize();`),
  '<h2>Pinned memory</h2><p>For this to work, the host buffers must be <strong>pinned</strong> (page-locked): the operating system promises not to move them. The copy hardware can then read them directly without involving the CPU. Pinned copies are also faster in general.</p>' + code(`
float* in;
cudaMallocHost(&in, bytes);   // instead of malloc
...
cudaFreeHost(in);`) + '<p>Don’t pin everything. It takes memory away from the rest of the system and is slow to allocate.</p>',
  { more: ['Events: precise timing and dependencies', '<p>An <strong>event</strong> is a marker you drop into a stream. Record one before and one after a kernel, and <code>cudaEventElapsedTime</code> gives the GPU’s own measurement in milliseconds. <code>cudaStreamWaitEvent</code> makes one stream wait for a marker in another, so you can build whole graphs of dependent work without blocking the CPU.</p>'] } ],
  links: [pm(20, '§20.5, pp. 462–470', 'Pinned memory and streams, used to hide communication.'), guide('See “Asynchronous Concurrent Execution”.'), best('“Asynchronous and Overlapping Transfers with Computation”.')],
  key: 'A stream is an ordered queue. Several streams let copies and kernels overlap. Use pinned host memory for asynchronous copies.',
  quiz: { q: 'What do you need for truly asynchronous host–device copies?', a: ['Pinned host memory', 'Shared memory', 'Two GPUs'], why: 'The copy engine reads host memory directly, so those pages must not be moved or swapped out meanwhile.' } },

{ id: 'unified', title: 'Unified memory: one pointer', mins: 5, blocks: [
  '<p>Tired of paired pointers? <strong>Unified memory</strong> gives you one that works on both sides. Data moves to whoever touches it, one page at a time.</p>' + code(`
float* a;
cudaMallocManaged(&a, bytes);

for (int i = 0; i < n; i++) a[i] = i; // on CPU
scale<<<blocks, 256>>>(a, n);         // on GPU
cudaDeviceSynchronize();              // wait!
printf("%f", a[0]);                   // on CPU
cudaFree(a);`),
  { title: 'Watch pages move', hint: 'Touch data from either side.', try(r) { let at = Array(8).fill(0), n = 0; const w = draw(r, 130, 'Pages of unified memory'), l = live(r), q = row(r); const go = m => { w([0, 1].map(s => `<rect x="${6 + s * 168}" y="24" width="160" height="96" rx="10" class="sl"/>` + T(86 + s * 168, 17, s ? 'GPU memory' : 'CPU memory', 'text-anchor="middle" class="b"') + at.map((v, i) => sq(15 + s * 168 + i % 4 * 37, 34 + (i >> 2) * 40, 32, 34, v === s ? 'f' : 'fb', v === s ? i : '')).join('')).join('')); l.innerHTML = m + ` Pages moved in total: <strong>${n}</strong>.`; }; const mv = (s, list, t) => () => { const k = list.filter(i => at[i] !== s).length; list.forEach(i => { at[i] = s; }); n += k; go(`${t} ${k ? `${k} page fault${k > 1 ? 's' : ''}, each stalling the work.` : 'Everything was already there.'}`); }; const A = [0, 1, 2, 3, 4, 5, 6, 7]; btn(q, 'GPU uses all', mv(1, A, 'Kernel ran.'), 'main'); btn(q, 'CPU reads page 0', mv(0, [0], 'CPU read one value.')); btn(q, 'CPU uses all', mv(0, A, 'CPU loop ran.')); go('All data starts on the CPU.'); } },
  '<h2>Convenient, not free</h2><p>Data still crosses the bus. If the CPU and GPU take turns with the same page, it bounces back and forth (<strong>thrashing</strong>). You can move data ahead of time and get most of the speed back:</p>' + code(`
cudaMemPrefetchAsync(a, bytes, gpu);
cudaMemAdvise(a, bytes,
              cudaMemAdviseSetReadMostly, gpu);`),
  '<p>Good uses: prototypes, complicated linked data structures, and data larger than GPU memory. For steady high-performance loops, explicit copies are still easier to predict.</p>',
  { more: ['The road to one memory', '<p>The steps along the way: <strong>zero-copy</strong> memory (2009) let kernels read pinned host memory over the bus, slowly. A <strong>unified address space</strong> (2011) meant no address was used twice. Page-faulting hardware (Pascal, 2016) made on-demand movement possible.</p><p>Some newer systems, such as NVIDIA’s Grace Hopper and AMD’s MI300A, connect CPU and GPU so tightly that either can use the other’s memory directly. MI300A goes furthest: both share the same physical memory, so there’s nothing to copy.</p><p>On Windows, unified memory works in a more limited way, and the CPU mustn’t touch managed data while a kernel is running.</p>'] } ],
  links: [pm(22, '§22.1, pp. 500–505', 'From zero-copy to unified memory.'), guide('See “Unified Memory”.'), ['HIP unified memory', 'https://rocm.docs.amd.com/projects/HIP/en/latest/', 'AMD’s version, with a table of what each GPU supports.']],
  key: 'Managed memory works from both sides, but pages still travel. Prefetch what you know you’ll need, and avoid ping-pong.',
  quiz: { q: 'A program alternates between CPU and GPU on the same managed array thousands of times. What happens?', a: ['Pages bounce back and forth, and it’s slow', 'Both read it at full speed', 'It crashes'], why: 'Each side’s access pulls the pages over again. Do all the work on one side, or restructure.' } },

{ id: 'libraries', title: 'Don’t write that kernel', mins: 5, blocks: [
  '<p>After ten chapters of writing kernels, here’s the professional’s secret: <strong>most of the time, don’t</strong>. Experts have spent years tuning the common ones for every GPU generation.</p>',
  { title: 'Find your library', try(r) { const D = { math: [['Dense matrices', 'cuBLAS', 'rocBLAS'], ['Solving equations', 'cuSOLVER', 'rocSOLVER'], ['Sparse matrices', 'cuSPARSE', 'rocSPARSE'], ['Fourier transforms', 'cuFFT', 'rocFFT'], ['Random numbers', 'cuRAND', 'rocRAND']], pat: [['Sort, scan, reduce (easy)', 'Thrust', 'rocThrust'], ['The same, inside kernels', 'CUB', 'rocPRIM / hipCUB']], ai: [['Neural networks', 'cuDNN', 'MIOpen'], ['Fast inference', 'TensorRT', 'MIGraphX'], ['Data tables', 'cuDF', 'limited']], sys: [['GPU to GPU', 'NCCL', 'RCCL'], ['Images', 'NPP, nvJPEG', 'RPP, rocJPEG']] }; const g = h('div', { class: 'tw' }); const go = k => { g.innerHTML = `<table><tr><th>Job</th><th>NVIDIA</th><th>AMD</th></tr>${D[k].map(a => `<tr>${a.map((c, i) => `<td>${i ? '<code>' + c + '</code>' : c}</td>`).join('')}</tr>`).join('')}</table>`; }; seg(r, { label: 'Area', value: 'math', options: [['math', 'Maths'], ['pat', 'Patterns'], ['ai', 'AI and data'], ['sys', 'Other']], on: go }); r.append(g); go('math'); } },
  '<h2>Thrust: the C++ standard library on a GPU</h2>',
  { title: 'Three levels of effort', hint: 'Sum of squares, three ways.', try(r) { tabs(r, { Thrust: `
thrust::device_vector<float> v(h.begin(),
                               h.end());
float s = thrust::transform_reduce(
  v.begin(), v.end(),
  [] __device__ (float x) { return x * x; },
  0.0f, thrust::plus<float>());`, CuPy: `
import cupy as cp
v = cp.asarray(h)        # to the GPU
s = float((v * v).sum()) # kernels made for you`, PyTorch: `
import torch
v = torch.tensor(h, device="cuda")
s = (v * v).sum().item()` }, { Thrust: 'Compile with <code>--extended-lambda</code>. The vector’s constructor does the copying.', CuPy: 'NumPy’s interface, running on the GPU. Also works on AMD (experimental support).', PyTorch: 'Not only for neural networks. On AMD the device is still called "cuda".' }); } },
  '<h2>When to write your own</h2><ul><li>No library does what you need.</li><li>You’d chain several library calls, each sweeping through memory. One fused kernel can load data once.</li><li>You know something special about your data that a general library can’t.</li></ul><p>Even then, look for a middle way. In Python, <code>cupy.ElementwiseKernel</code>, Numba and Triton let you write just the inner formula.</p>' ],
  links: [['CUDA Core Compute Libraries', 'https://nvidia.github.io/cccl/', 'Thrust, CUB and libcu++.'], ['CuPy', 'https://docs.cupy.dev/en/stable/', 'NumPy and SciPy on GPUs.'], ['ROCm documentation', 'https://rocm.docs.amd.com/en/latest/', 'AMD’s libraries, all listed.'], pm(16, '§16.5, pp. 385–387', 'Using cuDNN rather than writing layers yourself.')],
  key: 'Reach for a library first: BLAS, FFT, Thrust, cuDNN or CuPy. Write kernels when none fits or when fusing steps saves memory traffic.',
  quiz: { q: 'You need to sort 100 million integers on the GPU. What first?', a: ['Call thrust::sort', 'Write a radix sort kernel', 'Copy them back and use the CPU'], why: 'A tuned library sort will almost certainly beat your first ten attempts.' } },

{ id: 'dynamic', title: 'Kernels that launch kernels', mins: 4, blocks: [
  '<p>Some problems reveal their work as they go. Zooming into a fractal, only the boundary needs detail. Simulating a flame, only the front does. You can’t know in advance how many threads to launch.</p><p>With <strong>dynamic parallelism</strong>, a thread that discovers more work launches a new grid itself, without returning to the CPU.</p>',
  { title: 'Refine where it matters', hint: 'A quadtree splits a square only if it holds too many points.', try(r) { const rnd = (s => () => (s = s * 48271 % 2147483647) / 2147483647)(7), P = Array.from({ length: 90 }, (_, i) => i < 60 ? [60 + rnd() * 55, 30 + rnd() * 50] : [rnd() * 200, rnd() * 200]); const w = draw(r, 208, 'Quadtree'), l = live(r); const go = cap => { let boxes = [], launches = 0, dep = 0; const f = (x, y, s, pts, d) => { dep = Math.max(dep, d); if (pts.length <= cap || d > 5) return boxes.push([x, y, s]); launches++; const m = s / 2; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => f(x + a * m, y + b * m, m, pts.filter(([p, q]) => (p >= x + m) === !!a && (q >= y + m) === !!b), d + 1)); }; f(0, 0, 200, P, 0); w(`<g transform="translate(70 4)">` + boxes.map(([x, y, s]) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" class="fb" style="stroke:var(--c);stroke-width:1.3"/>`).join('') + P.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.300" class="fm"/>`).join('') + '</g>'); l.textContent = `${boxes.length} squares, ${dep} levels deep, ${launches} launches. Detail appears only where points are crowded.`; }; slider(r, { label: 'Most points per square', min: 2, max: 40, value: 12, on: go }); go(12); } },
  code(`
__global__ void refine(Node* t, int depth) {
  if (blockIdx.x == 0 && threadIdx.x == 0
      && needs_detail(t) && depth < MAX)
    refine<<<4, 256>>>(t->children, depth + 1);
}`),
  '<h2>Use with care</h2><ul><li><strong>Launching costs time.</strong> If each thread starts a tiny grid, overhead swamps the work. Launch from one thread per block, and handle small jobs directly.</li><li><strong>Depth is limited</strong> (24 levels), and memory is reserved for pending launches.</li><li>A child doesn’t see its parent’s shared or local memory. Never pass pointers to those.</li></ul>',
  { say: 'Often a work list does the job better: collect new tasks in an array using a scan or an atomic counter, then launch one well-filled kernel over it. That’s what we did with BFS frontiers.' },
  { more: ['Elsewhere', '<p>HIP doesn’t support launching kernels from kernels, so code using it won’t port directly to AMD. OpenCL 2.0 has a similar feature, device-side enqueue, which became optional in version 3.0.</p>'] } ],
  links: [pm(21, '§21.1–21.5, pp. 476–492', 'Bézier curves, quadtrees and the pitfalls.'), guide('See “CUDA Dynamic Parallelism”.'), wiki('Quadtree', 'The data structure in the demo.')],
  key: 'Dynamic parallelism lets threads launch new grids where work appears. Launches aren’t free, so a frontier list is often better.',
  quiz: { q: 'What usually goes wrong with dynamic parallelism?', a: ['Too many tiny launches, so overhead dominates', 'Kernels can’t read global memory', 'It only works with one thread'], why: 'Every launch has a cost. Launch fewer, larger grids and do small tasks in place.' } },

{ id: 'multi-gpu', title: 'More than one GPU', mins: 5, blocks: [
  '<p>One program can drive several GPUs. You pick which one is current, and everything after that goes there:</p>' + code(`
int count;
cudaGetDeviceCount(&count);
for (int g = 0; g < count; g++) {
  cudaSetDevice(g);
  work<<<blocks, 256>>>(d_part[g], n / count);
}
for (int g = 0; g < count; g++) {
  cudaSetDevice(g);
  cudaDeviceSynchronize();
}`) + '<p>Launches don’t wait, so the first loop starts all GPUs and the second waits for them.</p>',
  { title: 'Does it scale?', hint: 'Each GPU computes its share, then swaps edges with its neighbours.', try(r) { let c = 10, x = 2; const b = bars(r), l = live(r); const go = () => { const t = g => c / g + (g > 1 ? x : 0), A = [1, 2, 4, 8]; b(A.map(g => [`${g} GPU${g > 1 ? 's' : ''}`, t(1) / t(g) / 8, (t(1) / t(g)).toFixed(1) + '×', g === 8])); const e = t(1) / t(8) / 8; l.innerHTML = `With 8 GPUs you get ${(e * 100).toFixed(0)}% efficiency. ${e > .8 ? 'Excellent.' : e > .5 ? 'Acceptable: communication is starting to show.' : 'Mostly waiting for communication. Use bigger problems or faster links.'}`; }; slider(r, { label: 'Compute time on one GPU', min: 2, max: 100, step: 2, value: c, fmt: v => v + ' ms', on: v => { c = v; go(); } }); slider(r, { label: 'Exchange time', min: 0, max: 5, step: .1, value: x, fmt: v => v.toFixed(1) + ' ms', on: v => { x = v; go(); } }); go(); } },
  '<h2>Shortcuts between GPUs</h2><ul><li><strong>Peer-to-peer:</strong> one GPU copies directly into another’s memory, skipping the CPU.</li><li><strong>NVLink</strong> (NVIDIA) and <strong>Infinity Fabric</strong> (AMD): direct links many times faster than the normal PCIe bus.</li><li><strong>GPUDirect RDMA:</strong> a network card reads and writes GPU memory directly, so GPUs in different computers can talk without a stop in host memory.</li></ul>',
  { title: 'Three routes', try(r) { const w = draw(r, 170, 'Data paths between GPUs'), l = live(r); const go = k => { const on = (a, b) => k === a ? 'on' : ''; w(node(10, 110, 90, 44, 'GPU 0', 'on') + node(240, 110, 90, 44, k === 2 ? 'Other PC' : 'GPU 1', 'on') + node(125, 14, 90, 44, k === 2 ? 'Network' : 'CPU', k === 1 ? 'dim' : 'on') + (k === 0 ? arrow(60, 108, 128, 62, 'on') + arrow(212, 62, 280, 108, 'on') : k === 1 ? arrow(102, 132, 238, 132, 'on') + T(170, 124, 'NVLink', 'text-anchor="middle" class="ct"') : arrow(60, 108, 128, 62, 'on') + arrow(212, 62, 280, 108, 'on'))); l.textContent = ['Through the host: two copies, and the CPU’s memory is in the way.', 'Peer-to-peer: one direct copy.', 'GPUDirect RDMA: the network card takes data straight from GPU memory and delivers it into the other machine’s GPU.'][k]; }; seg(r, { label: 'Route', value: 0, options: [[0, 'Via host'], [1, 'Peer-to-peer'], [2, 'RDMA']], on: go }); go(0); } },
  '<p>For the common group operations (everyone needs the sum, everyone needs a copy), use <strong>NCCL</strong> or AMD’s <strong>RCCL</strong>. They’re how large AI models are trained across thousands of GPUs. For anything beyond one computer, chapter 13 introduces MPI.</p>' ],
  links: [['Multi-GPU programming models', 'https://github.com/NVIDIA/multi-gpu-programming-models', 'The same solver written ten ways: threads, MPI, NCCL and more.'], ['GPUDirect', 'https://developer.nvidia.com/gpudirect', 'NVIDIA’s overview of the direct paths.'], wiki('NVLink', 'Speeds by generation.'), pm(22, '§22.3, pp. 508–510', 'Interconnects and bandwidth trends.')],
  key: 'Select a device, launch, repeat, then wait for all. Efficiency depends on compute time compared with exchange time.',
  quiz: { q: 'Compute takes 80 ms on one GPU, exchange 2 ms. What’s the time on 8 GPUs?', a: ['12 ms', '10 ms', '82 ms'], why: '80 ÷ 8 = 10 ms of computing, plus 2 ms of exchange: a 6.7× speedup rather than 8×.' } },
] };
