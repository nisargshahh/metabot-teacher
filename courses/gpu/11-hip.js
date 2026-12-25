import { h, live, slider, seg, steps, draw, T, node, arrow, wiki, bars, btn, row } from '../../js/kit.js';
import { code, tabs, hip, sq, big, num } from './g.js';
const HIPIFY = ['HIPIFY documentation', 'https://rocm.docs.amd.com/projects/HIPIFY/en/latest/', 'Both tools, with tables of every supported API call.'];
const PORT = ['HIP porting guide', 'https://rocm.docs.amd.com/projects/HIP/en/latest/how-to/hip_porting_guide.html', 'AMD’s advice, including warp-size pitfalls.'];
const SPECS = ['AMD GPU specifications', 'https://rocm.docs.amd.com/en/latest/reference/gpu-specs.html', 'Compute units, wavefront sizes and memory for every supported GPU.'];
export default { id: 'hip', title: 'HIP: the same ideas on AMD', blurb: 'Port CUDA code, and avoid the traps', color: 'red', lessons: [
{ id: 'hip-intro', title: 'CUDA with a different accent', mins: 5, blocks: [
  '<p>CUDA runs on NVIDIA GPUs only. AMD’s answer is <strong>HIP</strong>: a C++ dialect so close to CUDA that most code converts by changing names. It’s part of <strong>ROCm</strong>, AMD’s open-source GPU software. Several of the world’s fastest supercomputers, including Frontier and El Capitan, use AMD GPUs programmed largely this way.</p>',
  { title: 'Spot the difference', try(r) { tabs(r, { CUDA: `
#include <cuda_runtime.h>

__global__ void add(const float* a,
    const float* b, float* c, int n) {
  int i = blockIdx.x * blockDim.x
        + threadIdx.x;
  if (i < n) c[i] = a[i] + b[i];
}

cudaMalloc(&d_a, bytes);
cudaMemcpy(d_a, a, bytes,
           cudaMemcpyHostToDevice);
add<<<blocks, 256>>>(d_a, d_b, d_c, n);
cudaDeviceSynchronize();
cudaFree(d_a);`, HIP: `
#include <hip/hip_runtime.h>

__global__ void add(const float* a,
    const float* b, float* c, int n) {
  int i = blockIdx.x * blockDim.x
        + threadIdx.x;
  if (i < n) c[i] = a[i] + b[i];
}

hipMalloc(&d_a, bytes);
hipMemcpy(d_a, a, bytes,
          hipMemcpyHostToDevice);
add<<<blocks, 256>>>(d_a, d_b, d_c, n);
hipDeviceSynchronize();
hipFree(d_a);` }, { CUDA: 'Compile with <code>nvcc add.cu -o add</code>', HIP: 'Compile with <code>hipcc add.cpp -o add</code>. The kernel itself is identical.' }); } },
  '<p>Everything you’ve learned carries over: grids, blocks, barriers, shared memory, atomics, coalescing, streams. AMD’s documents use some different words:</p>',
  '<div class="tw"><table><tr><th>NVIDIA</th><th>AMD</th></tr><tr><td>Streaming multiprocessor (SM)</td><td>Compute unit (CU)</td></tr><tr><td>Warp</td><td>Wavefront (or wave)</td></tr><tr><td>Shared memory</td><td>Local data share (LDS)</td></tr><tr><td>Registers</td><td>Vector registers (VGPRs) and scalar registers (SGPRs)</td></tr><tr><td>Global memory</td><td>Global memory (usually HBM or GDDR)</td></tr></table></div>',
  { title: 'Same source, two roads', try(r) { const w = draw(r, 178, 'HIP compilation'), l = live(r); const go = k => { w(node(100, 6, 140, 38, 'app.cpp (HIP)', 'on') + arrow(170, 46, 170, 66, 'on') + node(120, 68, 100, 34, 'hipcc', 'on') + arrow(150, 104, 90, 130, k ? '' : 'on') + arrow(190, 104, 250, 130, k ? 'on' : '') + node(14, 132, 140, 38, 'AMD GPU', k ? 'dim' : 'on') + node(186, 132, 140, 38, 'NVIDIA GPU', k ? 'on' : 'dim')); l.innerHTML = k ? 'Set <code>HIP_PLATFORM=nvidia</code>. The hip calls turn into the matching cuda calls and nvcc does the rest, so you lose practically nothing.' : 'On AMD, the Clang compiler produces native code for your GPU, such as <code>gfx942</code>.'; }; seg(r, { label: 'Target', value: 0, options: [[0, 'AMD'], [1, 'NVIDIA']], on: go }); go(0); } },
  { more: ['One interesting extra: the scalar unit', '<p>In an AMD compute unit, values that are the same for the entire wavefront (a loop counter, an array’s address) are kept once in <strong>scalar registers</strong> and computed by a separate scalar unit. Only values that differ per lane use vector registers. The compiler decides this automatically.</p>'] } ],
  links: [hip('The complete documentation.'), ['ROCm examples', 'https://github.com/ROCm/rocm-examples', 'Small, complete HIP programs.'], ['HIP programming model', 'https://rocm.docs.amd.com/projects/HIP/en/latest/understand/programming_model.html', 'AMD’s explanation of the shared concepts.'], ['TOP500', 'https://www.top500.org/', 'The fastest supercomputers and what’s in them.']],
  key: 'HIP is nearly CUDA with hip in place of cuda. The same source can be built for AMD and NVIDIA GPUs.',
  quiz: { q: 'What does AMD call a warp?', a: ['A wavefront', 'A compute unit', 'A local data share'], why: 'A compute unit corresponds to an SM, and the local data share to shared memory.' } },

{ id: 'hipify', title: 'Converting code with HIPIFY', mins: 5, blocks: [
  '<p>You don’t have to rename things by hand. AMD provides two translators:</p><div class="tw"><table><tr><th></th><th>hipify-perl</th><th>hipify-clang</th></tr><tr><td>How</td><td>Searches and replaces text</td><td>Really parses the C++</td></tr><tr><td>Needs CUDA installed</td><td>No</td><td>Yes, the headers</td></tr><tr><td>Code must compile</td><td>No</td><td>Yes</td></tr><tr><td>Copes with complex macros</td><td>Sometimes not</td><td>Yes</td></tr><tr><td>Best for</td><td>Quick starts, small files</td><td>Large projects</td></tr></table></div>',
  { title: 'Hipify it', hint: 'A toy version of what hipify-perl does. Pick a snippet and convert it.', try(r) { const S = { Copy: 'cudaMemcpy(d, h, n * sizeof(float),\n           cudaMemcpyHostToDevice);', Errors: 'cudaError_t e = cudaGetLastError();\nif (e != cudaSuccess)\n  puts(cudaGetErrorString(e));', Library: '#include <cublas_v2.h>\ncublasHandle_t h;\ncublasCreate(&h);\ncublasSgemm(h, CUBLAS_OP_N, CUBLAS_OP_N, ...);', Assembly: 'asm volatile("mov.u32 %0, %%laneid;"\n             : "=r"(lane));' }; let k = 'Copy', done = false; const p = h('pre', {}, h('code')), l = live(r); r.insertBefore(p, l); const go = () => { p.firstChild.textContent = done ? S[k].replace('cublas_v2.h', 'hipblas/hipblas.h').replace(/CUBLAS_OP_N/g, 'HIPBLAS_OP_N').replace(/cublas/g, 'hipblas').replace(/cuda/g, 'hip') : S[k]; l.innerHTML = !done ? 'Original CUDA.' : k === 'Assembly' ? '<strong>Unchanged!</strong> Inline assembly (PTX) is specific to NVIDIA. You must rewrite it yourself, here with <code>__lane_id()</code> or plain C++.' : k === 'Library' ? 'Library calls are mapped too, to hipBLAS, which calls rocBLAS on AMD or cuBLAS on NVIDIA.' : 'Converted. Only the prefixes changed.'; }; seg(r, { label: 'Snippet', value: k, options: Object.keys(S).map(x => [x, x]), on: v => { k = v; done = false; go(); } }); const q = row(r); btn(q, 'Convert', () => { done = true; go(); }, 'main'); btn(q, 'Original', () => { done = false; go(); }); go(); } },
  '<h2>A sensible routine</h2><ol><li><strong>Look first.</strong> <code>hipify-perl --examine file.cu</code> reports what would change and what it doesn’t recognise.</li><li><strong>Convert.</strong> <code>hipify-perl --inplace file.cu</code> rewrites the file and keeps a backup.</li><li><strong>Fix the leftovers:</strong> inline assembly, <code>#ifdef __CUDACC__</code> checks, unsupported features.</li><li><strong>Build</strong> with hipcc and test.</li><li><strong>Tune.</strong> It runs, but the best block sizes may differ.</li></ol>',
  { who: 'tagbot', say: 'So do I now have to maintain two versions?' },
  '<p>You needn’t. Common choices: keep only the HIP version and build it for both vendors, or keep one source and hide the differences in a small header of macros. If you convert automatically during each build, you can carry on writing CUDA.</p>' + code(`
#if defined(__HIP_PLATFORM_AMD__)
  // AMD-only path
#elif defined(__HIP_PLATFORM_NVIDIA__)
  // NVIDIA-only path
#endif`) ],
  links: [HIPIFY, PORT, ['hipBLAS', 'https://rocm.docs.amd.com/projects/hipBLAS/en/latest/', 'A wrapper with one interface for both vendors.']],
  key: 'hipify-perl is quick text replacement, hipify-clang understands the code. Both leave inline assembly for you.',
  quiz: { q: 'Which part of a CUDA project won’t be converted automatically?', a: ['Inline PTX assembly', 'cudaMalloc calls', 'cuBLAS calls'], why: 'PTX is NVIDIA’s own instruction language, so there’s no mechanical translation.' } },

{ id: 'warp-size', title: 'The 64-lane surprise', mins: 5, blocks: [
  '<p>This is the biggest trap in porting. NVIDIA warps have 32 lanes. AMD’s data-centre GPUs (the CDNA family, like the MI300) use <strong>64</strong>. AMD’s gaming GPUs (RDNA) mostly use 32.</p><p>Ordinary code doesn’t care. Code that quietly assumed 32 breaks, sometimes without any error.</p>',
  { title: 'Find the bug', hint: 'Choose a line, then a GPU.', try(r) { const D = [['int lane = threadIdx.x % 32;', 'Lanes 32 to 63 get the numbers 0 to 31 again, so two threads think they’re the same lane.', 'int lane = threadIdx.x % warpSize;'], ['unsigned mask = __ballot(p);', 'A 32-bit mask can’t hold 64 answers. Half of them are cut off.', 'auto mask = __ballot(p); // 64 bits on HIP'], ['unsigned bit = 1 << lane;', 'Shifting a 32-bit number by 32 or more is undefined. Lanes 32 to 63 misbehave.', 'uint64_t bit = 1ull << lane;'], ['float warp_buf[32];', 'The array is too small, and half the lanes write past its end.', 'float warp_buf[64]; // the maximum']]; let i = 0, g = 64; const p = h('pre', {}, h('code')), l = live(r); r.insertBefore(p, l); const go = () => { p.firstChild.textContent = D[i][0]; l.innerHTML = g === 32 ? 'Works with 32 lanes. That’s why nobody noticed.' : `<strong>Broken.</strong> ${D[i][1]}<br>Better: <code>${D[i][2]}</code>`; }; seg(r, { label: 'Line', value: 0, options: D.map((_, j) => [j, 'Line ' + (j + 1)]), on: v => { i = v; go(); } }); seg(r, { label: 'GPU', value: 64, options: [[32, '32 lanes'], [64, '64 lanes']], on: v => { g = v; go(); } }); go(); } },
  '<p>Rule: never write 32 when you mean “the size of a warp”. Use <code>warpSize</code>. On AMD, treat it as a value known only at run time.</p>',
  '<h2>Performance changes too</h2>',
  { title: 'Divergence with wider warps', hint: 'Each thread takes a rare branch with this probability. The warp pays if anyone does.', try(r) { const b = bars(r), l = live(r); const go = p => { const f = n => 1 - (1 - p / 100) ** n; b([['32 lanes', f(32), (f(32) * 100).toFixed(0) + '%'], ['64 lanes', f(64), (f(64) * 100).toFixed(0) + '%', true]]); l.textContent = `Share of warps that must run the rare branch when ${p}% of threads need it.`; }; slider(r, { label: 'Threads that branch', min: .5, max: 20, step: .5, value: 2, fmt: v => v + '%', on: go }); go(2); } },
  '<p>Wider warps are more likely to contain one odd lane. Coalescing also happens over 64 threads, and block sizes should be multiples of 64. A block of 256 threads is four warps rather than eight.</p>',
  { more: ['A few real AMD numbers', '<p>The MI300X has 304 compute units and 192 GB of memory. Its successor MI355X has 256 compute units and 288 GB. The MI300X’s compute units have 64 KB of LDS each. MI355X raises this to 160 KB. So a kernel tuned to fill an A100’s shared memory may not fit on every AMD GPU: check before you port.</p>'] } ],
  links: [PORT, SPECS, ['HIP hardware implementation', 'https://rocm.docs.amd.com/projects/HIP/en/latest/understand/hardware_implementation.html', 'Compute units, wavefronts and LDS in detail.']],
  key: 'AMD data-centre GPUs have 64-lane warps. Use warpSize, 64-bit masks and block sizes that are multiples of 64.',
  quiz: { q: 'What’s wrong with 1 << lane on a 64-lane GPU?', a: ['It overflows 32 bits for lanes 32 and up', 'Lanes can’t be numbered', 'Shifts are slow on AMD'], why: 'The literal 1 is a 32-bit int. Use 1ull to get 64 bits.' } },

{ id: 'rocm', title: 'Building with ROCm', mins: 5, blocks: [
  '<p>A ROCm installation gives you a compiler, libraries and tools. Here’s how they line up with what you know:</p>',
  '<div class="tw"><table><tr><th>Task</th><th>CUDA</th><th>ROCm</th></tr><tr><td>Compile</td><td><code>nvcc</code></td><td><code>hipcc</code>, <code>amdclang++</code></td></tr><tr><td>See your GPU</td><td><code>nvidia-smi</code></td><td><code>amd-smi</code>, <code>rocminfo</code></td></tr><tr><td>Debug</td><td><code>cuda-gdb</code></td><td><code>rocgdb</code></td></tr><tr><td>Profile</td><td>Nsight Systems, Compute</td><td><code>rocprofv3</code>, ROCm Systems and Compute Profiler</td></tr><tr><td>Choose GPUs</td><td><code>CUDA_VISIBLE_DEVICES</code></td><td><code>ROCR_VISIBLE_DEVICES</code>, <code>HIP_VISIBLE_DEVICES</code></td></tr></table></div>',
  '<h2>roc or hip?</h2><p>Libraries come in two flavours, which confuses everyone at first:</p>',
  { title: 'Follow the call', try(r) { const w = draw(r, 178, 'Library layers'), l = live(r); const go = k => { w(node(110, 6, 120, 36, 'Your code', 'on') + arrow(170, 44, k === 'roc' ? 100 : 170, 66, 'on') + node(110, 68, 120, 36, 'hipBLAS', k === 'roc' ? 'dim' : 'on') + (k === 'roc' ? '' : arrow(150, 106, 92, 132, k === 'amd' ? 'on' : '') + arrow(190, 106, 248, 132, k === 'nv' ? 'on' : '')) + (k === 'roc' ? arrow(100, 66, 72, 130, 'on') : '') + node(10, 134, 130, 36, 'rocBLAS', k === 'nv' ? 'dim' : 'on') + node(200, 134, 130, 36, 'cuBLAS', k === 'nv' ? 'on' : 'dim')); l.innerHTML = { amd: '<strong>hip</strong>BLAS is a thin wrapper. On an AMD GPU it passes the call to rocBLAS.', nv: 'The same call on an NVIDIA GPU goes to cuBLAS. Your code doesn’t change.', roc: '<strong>roc</strong>BLAS is the actual implementation for AMD. Calling it directly gives you every feature, but only on AMD.' }[k]; }; seg(r, { label: 'Case', value: 'amd', options: [['amd', 'hip on AMD'], ['nv', 'hip on NVIDIA'], ['roc', 'roc directly']], on: go }); go('amd'); } },
  '<h2>Naming your GPU</h2><p>AMD code is compiled for an exact chip family, called a <strong>gfx target</strong>. Leave it out and hipcc builds for the GPU in your machine. To ship a program, list them all:</p>' + code(`
hipcc app.cpp -O3 -o app \\
  --offload-arch=gfx90a \\
  --offload-arch=gfx942 \\
  --offload-arch=gfx1100`) + '<p>If you see <em>“no binary for the GPU”</em> or a similar message, the program wasn’t built for that target. NVIDIA programs avoid this by including PTX, an intermediate form that the driver finishes compiling.</p><p>With CMake it’s a few lines:</p>' + code(`
cmake_minimum_required(VERSION 3.21)
project(app LANGUAGES CXX HIP)
add_executable(app main.hip)`),
  { more: ['Running on Windows, or other chips', '<p>ROCm’s main home is Linux, and support depends on the exact GPU, so check the compatibility list first. AMD also offers a HIP SDK for Windows.</p><p><strong>chipStar</strong> is an independent open-source project that runs HIP and CUDA programs on top of OpenCL or Intel’s Level Zero, which opens up still more hardware.</p>'] } ],
  links: [['ROCm documentation', 'https://rocm.docs.amd.com/en/latest/', 'Installation, compatibility and libraries.'], SPECS, ['chipStar', 'https://github.com/CHIP-SPV/chipStar', 'HIP and CUDA over OpenCL and Level Zero.']],
  key: 'roc libraries are AMD’s implementations, hip libraries are portable wrappers. Build for the gfx targets you’ll run on.',
  quiz: { q: 'You want one code base for AMD and NVIDIA. Which matrix library do you call?', a: ['hipBLAS', 'rocBLAS', 'cuBLAS'], why: 'hipBLAS forwards each call to rocBLAS or cuBLAS depending on the platform.' } },
] };
