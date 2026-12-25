import { h, live, slider, seg, steps, draw, T, node, arrow, wiki, bars, btn, row } from '../../js/kit.js';
import { code, tabs, pm, guide, best, hip, sq, big, num } from './g.js';
import * as V from './v.js';
export default { id: 'project', title: 'Build something real', blurb: 'Free GPUs, one full project, cheat sheets', color: 'blue', lessons: [
{ id: 'setup', title: 'Get a GPU for free', mins: 5, blocks: [
  '<p>You can’t learn this by reading alone. The good news is that you don’t need to buy anything.</p>',
  { title: 'What do you have?', try(r) { const D = { none: ['No GPU', ['Open <strong>Google Colab</strong> in a browser.', 'Choose Runtime, then Change runtime type, and pick a GPU.', 'Run <code>!nvidia-smi</code> to see what you got.', 'Free sessions are limited in time and not guaranteed, so save your files elsewhere.']], nv: ['An NVIDIA GPU', ['Install a recent driver, then the <strong>CUDA Toolkit</strong>.', 'On Windows, you’ll also need Visual Studio’s C++ tools. Using WSL2 (Linux inside Windows) is often easier.', 'Check with <code>nvidia-smi</code> and <code>nvcc --version</code>.', 'Older card? CUDA 13 dropped the Maxwell, Pascal and Volta generations (roughly, cards from before 2018). Use toolkit 12.x for those.']], amd: ['An AMD GPU', ['Look up your model in ROCm’s compatibility list first.', 'On Linux, install <strong>ROCm</strong>. On Windows, try the HIP SDK.', 'Check with <code>rocminfo</code>.']], other: ['Intel, Apple or old', ['Intel: install the oneAPI toolkit and try <strong>SYCL</strong> or OpenCL.', 'Apple: use Metal, or Colab for CUDA.', 'Anything: <strong>PoCL</strong> runs OpenCL kernels on your CPU.']] }; const g = h('div'); const go = k => { g.innerHTML = `<ol>${D[k][1].map(x => `<li>${x}</li>`).join('')}</ol>`; }; seg(r, { label: 'Hardware', value: 'none', options: Object.entries(D).map(([k, v]) => [k, v[0]]), on: go }); r.append(g); go('none'); } },
  '<h2>Your first run in Colab</h2><p>Put this in one cell. The first line saves the cell as a file:</p>' + code(`
%%writefile hello.cu
#include <cstdio>
__global__ void hi() {
  printf("block %d thread %d\\n",
         blockIdx.x, threadIdx.x);
}
int main() {
  hi<<<2, 4>>>();
  cudaDeviceSynchronize();
}`) + '<p>And this in the next:</p>' + code(`
!nvcc hello.cu -o hello && ./hello`) + '<p>You should see eight lines in no particular order. Congratulations: that’s a GPU program.</p>',
  { more: ['It doesn’t compile?', '<ul><li><strong>nvcc: not found.</strong> Your session has no GPU, or the toolkit isn’t installed. Check the runtime type.</li><li><strong>Unsupported compiler version.</strong> Each toolkit supports only certain versions of gcc or Visual Studio. The release notes list them.</li><li><strong>No CUDA-capable device.</strong> The driver is missing or too old.</li><li><strong>File ends in .cpp.</strong> nvcc only looks for kernels in <code>.cu</code> files, unless you add <code>-x cu</code>.</li></ul>'] } ],
  links: [['Google Colab', 'https://colab.research.google.com/', 'Free notebooks with a GPU.'], ['CUDA samples', 'https://github.com/NVIDIA/cuda-samples', 'Dozens of official examples to build and change.'], ['ROCm examples', 'https://github.com/ROCm/rocm-examples', 'The AMD equivalent.']],
  key: 'A browser and Google Colab are enough to start. Compile .cu files with nvcc and check your GPU with nvidia-smi.',
  quiz: { q: 'How many lines does hi<<<2, 4>>>() print?', a: ['8', '4', '2'], why: '2 blocks × 4 threads, each printing once.' } },

{ id: 'capstone-cpu', title: 'Project 1: heat on a plate', mins: 6, blocks: [
  '<p>Time to build one program from start to finish. We’ll simulate heat spreading over a metal plate, first on the CPU, then better and better on a GPU. It uses a surprising share of what you’ve learned.</p><p>The rule: each step, every cell moves towards the average of its four neighbours.</p><p class="paper">new = old + k × (left + right + up + down − 4 × old)</p>',
  { title: 'Find the safe k', hint: 'Too large and the simulation explodes. Start it and move k.', try(r) { const N = 41; let k = .2, u; const w = draw(r, 150, 'Heat along the middle of the plate'), l = live(r); const reset = () => { u = Array.from({ length: N }, () => Array(N).fill(0)); u[20][20] = 1; for (let y = 18; y < 23; y++) for (let x = 18; x < 23; x++) u[y][x] = 1; }; let n = 0; const show = () => { const a = u[20], m = Math.max(...a.map(Math.abs)); w(`<path d="M10 75H330" class="sl"/><path d="M${a.map((v, i) => `${10 + i * 8} ${75 - Math.max(-68, Math.min(68, v * 60))}`).join('L')}" class="st"/>`); l.innerHTML = `Step ${n}, k = ${k.toFixed(2)}. Largest value: ${m > 1e4 ? m.toExponential(1) : m.toFixed(3)}. ${m > 1.2 ? '<strong>It’s exploding.</strong> k must be at most 0.25.' : 'Stable: heat spreads and fades.'}`; }; const step = c => { while (c--) { const v = u.map(x => x.slice()); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) v[y][x] = u[y][x] + k * (u[y][x - 1] + u[y][x + 1] + u[y - 1][x] + u[y + 1][x] - 4 * u[y][x]); u = v; n++; } show(); }; slider(r, { label: 'k', min: .05, max: .4, step: .01, value: k, fmt: v => v.toFixed(2), on: v => { k = v; n = 0; reset(); step(30); } }); const q = row(r); btn(q, '10 steps', () => step(10), 'main'); btn(q, 'Restart', () => { n = 0; reset(); show(); }); reset(); step(30); } },
  V.plate,
  '<h2>Version 0: the honest baseline</h2>' + code(`
#include <vector>
#include <utility>
#include <cstdio>

int main() {
  const int n = 1024, steps = 1000;
  const float k = 0.2f;
  std::vector<float> a(n * n, 0.0f);
  for (int y = 400; y < 600; y++)
    for (int x = 400; x < 600; x++)
      a[y * n + x] = 100.0f;
  std::vector<float> b = a;

  for (int t = 0; t < steps; t++) {
    #pragma omp parallel for
    for (int y = 1; y < n - 1; y++)
      for (int x = 1; x < n - 1; x++) {
        int i = y * n + x;
        b[i] = a[i] + k * (a[i - 1] + a[i + 1]
             + a[i - n] + a[i + n] - 4 * a[i]);
      }
    std::swap(a, b);
  }

  double sum = 0;
  for (float v : a) sum += v;
  printf("centre %.4f  total %.1f\\n",
         a[n / 2 * n + n / 2], sum);
}`) + '<p>Build it with <code>g++ -O3 -fopenmp heat.cpp -o heat</code>.</p><p>Notice what’s already in place:</p><ul><li>A <strong>fair baseline</strong>: optimised, and using every core.</li><li>A <strong>check</strong>: the centre temperature and the total. Heat can’t vanish while it’s far from the edges, so the total should stay at 200 × 200 × 100 = 4,000,000.</li></ul>',
  { say: 'Keep those two numbers. Every version you write must reproduce them, give or take rounding.' } ],
  links: [wiki('Heat_equation', 'The physics.'), wiki('Von_Neumann_stability_analysis', 'Where the limit of 0.25 comes from.'), pm(8, '§8.1, pp. 174–178', 'Stencils and why they appear in simulations.')],
  key: 'Start with a correct, optimised CPU version and a number you can check. It’s your reference for everything that follows.',
  quiz: { q: 'Why check the total heat?', a: ['It should stay constant, so a change reveals a bug', 'It makes the code faster', 'The GPU needs it'], why: 'Physical conservation laws make excellent free tests.' } },

{ id: 'capstone-gpu', title: 'Project 2: onto the GPU', mins: 7, blocks: [
  '<h2>Version 1: straight port</h2><p>The two loops over cells become the grid. The time loop stays on the host, because each step needs the previous one.</p>' + code(`
__global__ void heat(const float* a, float* b,
                     int n, float k) {
  int x = blockIdx.x * blockDim.x + threadIdx.x;
  int y = blockIdx.y * blockDim.y + threadIdx.y;
  if (x < 1 || y < 1 || x >= n - 1 || y >= n - 1)
    return;
  int i = y * n + x;
  b[i] = a[i] + k * (a[i - 1] + a[i + 1]
       + a[i - n] + a[i + n] - 4 * a[i]);
}`) + code(`
float *d_a, *d_b;
size_t bytes = n * n * sizeof(float);
cudaMalloc(&d_a, bytes);
cudaMalloc(&d_b, bytes);
cudaMemcpy(d_a, a.data(), bytes,
           cudaMemcpyHostToDevice);
cudaMemcpy(d_b, a.data(), bytes,
           cudaMemcpyHostToDevice);

dim3 block(32, 8);
dim3 grid((n + 31) / 32, (n + 7) / 8);
for (int t = 0; t < steps; t++) {
  heat<<<grid, block>>>(d_a, d_b, n, k);
  std::swap(d_a, d_b);
}
cudaMemcpy(a.data(), d_a, bytes,
           cudaMemcpyDeviceToHost);`) + '<p>Two details matter here. <code>d_b</code> gets the starting data too, because the kernel never writes the border cells. And the data goes over the bus just <strong>twice</strong>, rather than on every step.</p>',
  { title: 'Will the hardware be happy?', hint: 'Estimate the best case for one step on a 1024 × 1024 plate.', try(r) { let bw = 256, re = 6; const o = big(r); const go = () => { const by = 1048576 * 4 * re, us = by / bw / 1e3; o(`${us.toFixed(0)} µs per step`, `${re} floats moved per cell × 4 bytes × 1 million cells = ${(by / 1e6).toFixed(0)} MB, at ${num(bw)} GB/s. 1,000 steps: ${(us / 1000).toFixed(2)} s. ${re < 3 ? 'With perfect caching, each cell is read once and written once.' : 'With no caching at all, that’s 5 reads and 1 write.'}`); }; seg(r, { label: 'GPU', value: 256, options: [[256, 'Laptop'], [1000, 'Desktop'], [1555, 'A100']], on: v => { bw = v; go(); } }); seg(r, { label: 'Reuse', value: 6, options: [[6, 'None'], [2, 'Perfect']], on: v => { re = v; go(); } }); go(); } },
  '<h2>Version 2: apply the checklist</h2>',
  { title: 'Go through it', try(r) { const D = [['Coalescing', 'Good already: blocks are 32 wide along x, so each warp reads one row of neighbours.'], ['Occupancy', 'Fine. The kernel uses few registers and no shared memory.'], ['Divergence', 'Only the border blocks. Harmless.'], ['Reuse', 'Each value is wanted by five threads. The L1 and L2 caches catch much of this. Try a shared-memory tile with halos, then <strong>measure</strong>: for so small a stencil it may not pay.'], ['Coarsening', 'Not needed in 2D. In 3D, march through z.'], ['Copies', 'Kept to two. If you want to watch progress, copy a frame every 100 steps with a second stream.']]; const p = h('div', { class: 'pads' }), l = live(r); r.insertBefore(p, l); p.style.gridTemplateColumns = 'repeat(auto-fit,minmax(min(100%,110px),1fr))'; const go = i => { [...p.children].forEach((b, j) => b.classList.toggle('hot', i === j)); l.innerHTML = D[i][1]; }; D.forEach((d, i) => p.append(h('button', { type: 'button', style: 'font-size:15px', onclick: () => go(i) }, d[0]))); go(0); } },
  '<h2>Test like you mean it</h2><ul><li>Same centre and total as the CPU, within rounding?</li><li>Does it work when n isn’t a multiple of 32? Try 1,000 and 1,023.</li><li>Clean under <code>compute-sanitizer ./heat</code>?</li><li>Timed properly, with a synchronise before stopping the clock?</li></ul>' ],
  links: [guide('For every call used here.'), best('Once it works, this is your tuning manual.'), ['Finite difference methods in CUDA', 'https://developer.nvidia.com/blog/finite-difference-methods-cuda-cc-part-1/', 'The shared-memory tile version, in 3D.']],
  key: 'Port simply, check the numbers, keep data on the GPU between steps, then go through the checklist and measure each change.',
  quiz: { q: 'Why does d_b need the initial data as well?', a: ['The kernel never writes border cells, so they’d be rubbish after the swap', 'To double the speed', 'cudaMalloc requires it'], why: 'After swapping, d_b becomes the input. Its border must hold valid values.' } },

{ id: 'capstone-beyond', title: 'Project 3: every road from here', mins: 6, blocks: [
  '<p>The same kernel, five ways. Compare what changes and what doesn’t:</p>',
  { title: 'The Rosetta stone', try(r) { tabs(r, { CUDA: `
__global__ void heat(const float* a, float* b,
                     int n, float k) {
  int x = blockIdx.x * blockDim.x + threadIdx.x;
  int y = blockIdx.y * blockDim.y + threadIdx.y;
  if (x < 1 || y < 1 || x >= n-1 || y >= n-1)
    return;
  int i = y * n + x;
  b[i] = a[i] + k * (a[i-1] + a[i+1]
       + a[i-n] + a[i+n] - 4 * a[i]);
}`, HIP: `
#include <hip/hip_runtime.h>
// the kernel is exactly the same as in CUDA
hipMalloc(&d_a, bytes);
hipMemcpy(d_a, a, bytes,
          hipMemcpyHostToDevice);
heat<<<grid, block>>>(d_a, d_b, n, k);`, OpenCL: `
__kernel void heat(__global const float* a,
                   __global float* b,
                   int n, float k) {
  int x = get_global_id(0);
  int y = get_global_id(1);
  if (x < 1 || y < 1 || x >= n-1 || y >= n-1)
    return;
  int i = y * n + x;
  b[i] = a[i] + k * (a[i-1] + a[i+1]
       + a[i-n] + a[i+n] - 4 * a[i]);
}`, OpenMP: `
#pragma omp target teams distribute \\
        parallel for collapse(2)
for (int y = 1; y < n - 1; y++)
  for (int x = 1; x < n - 1; x++) {
    int i = y * n + x;
    b[i] = a[i] + k * (a[i-1] + a[i+1]
         + a[i-n] + a[i+n] - 4 * a[i]);
  }`, Python: `
import cupy as cp
c = a[1:-1, 1:-1]
b[1:-1, 1:-1] = c + k * (
    a[1:-1, :-2] + a[1:-1, 2:] +
    a[:-2, 1:-1] + a[2:, 1:-1] - 4 * c)
a, b = b, a` }, { CUDA: 'NVIDIA GPUs.', HIP: 'AMD and NVIDIA GPUs.', OpenCL: 'Almost anything. The formula hasn’t changed.', OpenMP: 'Any GPU your compiler supports. Wrap the time loop in a <code>target data</code> region.', Python: 'CuPy. Shortest by far, but each operation makes a temporary array.' }); } },
  '<h2>Then scale it up with MPI</h2><p>Give each rank a slab of rows plus one halo row above and below. After each step, exchange:</p>' + code(`
// row 0 and row m+1 are halos; 1..m are mine
int up   = rank > 0        ? rank - 1
                           : MPI_PROC_NULL;
int down = rank < size - 1 ? rank + 1
                           : MPI_PROC_NULL;
MPI_Sendrecv(d_b + n,           n, MPI_FLOAT,
             up, 0,
             d_b + (m + 1) * n, n, MPI_FLOAT,
             down, 0, MPI_COMM_WORLD,
             MPI_STATUS_IGNORE);
MPI_Sendrecv(d_b + m * n,       n, MPI_FLOAT,
             down, 1,
             d_b,               n, MPI_FLOAT,
             up, 1, MPI_COMM_WORLD,
             MPI_STATUS_IGNORE);`) + '<p>Sending to <code>MPI_PROC_NULL</code> does nothing, so the first and last ranks need no special case. This version needs GPU-aware MPI. Remember to wait for the kernel before calling it.</p>',
  { title: 'Which tool for you?', try(r) { const Q = { ai: ['PyTorch or JAX', 'Learn the framework. Your kernel knowledge will explain why some models are slow, and custom kernels are there if you need them.'], sci: ['CuPy first, then CUDA or HIP', 'Prototype with arrays. Move only the hot spots into kernels.'], old: ['OpenMP offload or OpenACC', 'Add directives loop by loop and keep one code base.'], app: ['OpenCL, SYCL, Vulkan or WebGPU', 'You don’t control the user’s hardware, so choose something that runs everywhere.'], hpc: ['MPI with CUDA, HIP or SYCL', 'Design for communication from day one.'] }; const l = live(r); seg(r, { label: 'Goal', value: 'ai', options: [['ai', 'AI'], ['sci', 'Science'], ['old', 'Old code'], ['app', 'An app'], ['hpc', 'Supercomputer']], on: k => go(k) }); const go = k => { l.innerHTML = `<strong>${Q[k][0]}.</strong> ${Q[k][1]}`; }; r.append(l); go('ai'); } },
  '<h2>Project ideas</h2><ul><li>Mandelbrot zoom: easy, beautiful, and full of divergence.</li><li>Image blur, then edge detection.</li><li>N-body gravity: a compute-bound classic.</li><li>Conway’s Game of Life on a huge grid.</li><li>A histogram four ways, with a graph of the timings.</li></ul>' ],
  links: [['CuPy', 'https://docs.cupy.dev/en/stable/', 'For the Python version.'], ['MPI Tutorial', 'https://mpitutorial.com/tutorials/', 'To get the cluster version running on your laptop.'], hip('To build for AMD.'), ['CUDA samples', 'https://github.com/NVIDIA/cuda-samples', 'Includes Mandelbrot and N-body.']],
  key: 'Languages differ mostly in wrapping. The parallel thinking, who computes what from which data, stays the same.',
  quiz: { q: 'What does MPI do when you send to MPI_PROC_NULL?', a: ['Nothing, and returns at once', 'Sends to all ranks', 'Crashes'], why: 'It’s a convenient “no neighbour here” so that edge ranks can run the same code.' } },

{ id: 'cheatsheet', title: 'The cheat sheet', mins: 5, blocks: [
  '<p>Everything on one page. Come back whenever you need it.</p>',
  { title: 'Translate anything', try(r) { const D = { Run: [['Thread index', 'threadIdx.x', 'threadIdx.x', 'get_local_id(0)'], ['Block index', 'blockIdx.x', 'blockIdx.x', 'get_group_id(0)'], ['Block size', 'blockDim.x', 'blockDim.x', 'get_local_size(0)'], ['Barrier', '__syncthreads()', '__syncthreads()', 'barrier(…)'], ['Warp size', 'warpSize (32)', 'warpSize (32 or 64)', 'query sub-group']], Memory: [['On-chip', '__shared__', '__shared__', '__local'], ['Read-only', '__constant__', '__constant__', '__constant'], ['Allocate', 'cudaMalloc', 'hipMalloc', 'clCreateBuffer'], ['Copy', 'cudaMemcpy', 'hipMemcpy', 'clEnqueueWriteBuffer / ReadBuffer'], ['One pointer', 'cudaMallocManaged', 'hipMallocManaged', 'clSVMAlloc (optional)']], Control: [['Launch', 'k<<<grid, block>>>()', 'k<<<grid, block>>>()', 'clEnqueueNDRangeKernel'], ['Queue', 'cudaStream_t', 'hipStream_t', 'cl_command_queue'], ['Wait', 'cudaDeviceSynchronize', 'hipDeviceSynchronize', 'clFinish'], ['Atomic add', 'atomicAdd', 'atomicAdd', 'atomic_add'], ['Last error', 'cudaGetLastError', 'hipGetLastError', 'return codes']], Tools: [['Compile', 'nvcc', 'hipcc', 'at run time'], ['Monitor', 'nvidia-smi', 'amd-smi', 'clinfo'], ['Debug', 'cuda-gdb, compute-sanitizer', 'rocgdb', 'vendor tools'], ['Profile', 'Nsight', 'rocprofv3', 'event timestamps']] }; const g = h('div', { class: 'tw' }); const go = k => { g.innerHTML = `<table>${D[k].map(a => `<tr><td><strong>${a[0]}</strong></td><td>${a.slice(1).map((c, i) => `<small>${['CUDA', 'HIP', 'OpenCL'][i]}</small> <code>${c.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code>`).join('<br>')}</td></tr>`).join('')}</table>`; }; seg(r, { label: 'Topic', value: 'Run', options: Object.keys(D).map(k => [k, k]), on: go }); r.append(g); go('Run'); } },
  '<h2>Numbers worth remembering</h2><ul><li>Warp: 32 threads (NVIDIA), 64 (AMD data-centre), 32 (most AMD gaming)</li><li>At most 1,024 threads per block in CUDA</li><li>Shared memory: tens of cycles. Global memory: hundreds.</li><li>A modern GPU needs roughly 50 operations per float loaded to be compute-bound</li><li>PCIe offers less than a tenth of the bandwidth of GPU memory</li></ul>',
  '<h2>Debugging in order</h2><ol><li>Check every return code.</li><li>Run <code>compute-sanitizer</code> for out-of-bounds access and races.</li><li>Shrink the problem: one block, then one thread.</li><li>Compare with the CPU version, element by element.</li><li>Still stuck? <code>printf</code> from one chosen thread.</li></ol>',
  { title: 'Final check', hint: 'Five quick questions from the whole course.', try(r) { const Q = [['Threads in a warp read down a column of a row-major matrix. Problem?', ['Poor coalescing', 'A deadlock'], 0], ['Kernel at 98% of peak memory bandwidth, still slow. Do what?', ['Add threads', 'Reuse data by tiling'], 1], ['1 << lane on an MI300X is…', ['a bug', 'fine'], 0], ['Two ranks both call MPI_Send first with big arrays. Result?', ['Deadlock', 'A fast swap'], 0], ['A kernel became 10× faster, but it was half the run time. Total speedup?', ['5×', 'About 1.8×'], 1]]; let i = 0, s = 0, done = false; const p = h('p', { class: 'paper' }), l = live(r); r.insertBefore(p, l); const q = row(r); const show = () => { p.textContent = i < 5 ? `${i + 1}. ${Q[i][0]}` : `${s} out of 5. ${s === 5 ? 'Outstanding.' : s > 2 ? 'Well done.' : 'Worth another look at the key points.'}`; q.replaceChildren(); if (i < 5) Q[i][1].forEach((a, k) => btn(q, a, () => { const ok = k === Q[i][2]; s += ok; l.textContent = ok ? 'Right!' : `Not quite: ${Q[i][1][Q[i][2]].toLowerCase()}.`; i++; show(); })); else btn(q, 'Try again', () => { i = s = 0; l.textContent = ''; show(); }, 'main'); }; show(); } },
  { say: 'You started with “what’s a GPU?” and can now plan a program for a cluster of them. Go and make something hot. Preferably a simulated plate.' } ],
  links: [['Programming Massively Parallel Processors, 4th edition', 'https://shop.elsevier.com/books/programming-massively-parallel-processors/hwu/978-0-323-91231-0', 'The textbook behind this course, by Hwu, Kirk and El Hajj. Its exercises are excellent.'], guide('The definitive reference.'), hip('AMD’s reference.'), ['OpenCL Guide', 'https://github.com/KhronosGroup/OpenCL-Guide', 'For everything else.'], ['Compiler Explorer', 'https://godbolt.org/', 'See the machine code your kernels become.']],
  key: 'Same ideas, different spellings. Measure, find the bottleneck, fix one thing, check the answer, repeat.',
  quiz: { q: 'What’s the first thing to do when a GPU program is slow?', a: ['Profile it', 'Rewrite it with shared memory', 'Buy a faster GPU'], why: 'Without measuring you’re guessing, and the bottleneck is usually somewhere unexpected.' } },
] };
