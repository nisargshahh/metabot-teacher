import { h, live, slider, seg, steps, draw, T, node, arrow, wiki, bars, btn, row } from '../../js/kit.js';
import { code, tabs, sq, big, num } from './g.js';
const GUIDE = ['OpenCL Guide', 'https://github.com/KhronosGroup/OpenCL-Guide', 'Khronos’s friendly introduction, with samples.'];
const API = why => ['OpenCL API specification', 'https://registry.khronos.org/OpenCL/specs/unified/html/OpenCL_API.html', why];
const CL = why => ['OpenCL C specification', 'https://registry.khronos.org/OpenCL/specs/unified/html/OpenCL_C.html', why];
export default { id: 'opencl', title: 'OpenCL: one code, any chip', blurb: 'GPUs, CPUs and FPGAs from every maker', color: 'gold', lessons: [
{ id: 'cl-model', title: 'New words, old friends', mins: 5, blocks: [
  '<p>Your phone, an Intel laptop, an AMD card and an FPGA board all differ. <strong>OpenCL</strong> is an open standard that covers all of them. It’s run by the Khronos Group, an industry consortium, and it dates from 2008.</p><p>The price of covering everything is that you must ask what’s available, and nothing is assumed. But the ideas are ones you already know:</p>',
  { title: 'Translate the vocabulary', hint: 'Tap a CUDA word.', try(r) { const D = [['Thread', 'Work-item', 'One instance of the kernel.'], ['Block', 'Work-group', 'Work-items that can synchronise and share local memory.'], ['Grid', 'NDRange', 'All the work-items in one launch. Its size counts work-items, not groups!'], ['SM', 'Compute unit', 'Runs work-groups. On a CPU device this is usually a core.'], ['Shared memory', 'Local memory', 'Careful: “local” means something different in CUDA.'], ['Local memory', 'Private memory', 'Belongs to a single work-item. Includes registers.'], ['Warp', 'Sub-group', 'An optional feature in OpenCL.'], ['Stream', 'Command queue', 'You always create it yourself.']]; const p = h('div', { class: 'pads' }), l = live(r); r.insertBefore(p, l); p.style.gridTemplateColumns = 'repeat(auto-fit,minmax(min(100%,110px),1fr))'; const go = i => { [...p.children].forEach((b, j) => b.classList.toggle('hot', i === j)); l.innerHTML = `${D[i][0]} → <strong>${D[i][1]}</strong>. ${D[i][2]}`; }; D.forEach((d, i) => p.append(h('button', { type: 'button', style: 'font-size:15px', onclick: () => go(i) }, d[0]))); go(0); } },
  '<h2>The platform model</h2><p>A <strong>platform</strong> is one vendor’s OpenCL installation. Each has <strong>devices</strong>, each device has <strong>compute units</strong>, and each compute unit has <strong>processing elements</strong>. One computer may offer several platforms at once.</p>',
  { title: 'Look around a machine', try(r) { const w = draw(r, 178, 'OpenCL platforms and devices'), l = live(r); const go = k => { w(node(120, 4, 100, 34, 'Host', 'on') + arrow(145, 40, 86, 62, k < 2 ? 'on' : '') + arrow(195, 40, 254, 62, k === 2 ? 'on' : '') + node(14, 64, 140, 34, 'Platform A', k < 2 ? 'on' : 'dim') + node(186, 64, 140, 34, 'Platform B', k === 2 ? 'on' : 'dim') + arrow(60, 100, 42, 124, k === 0 ? 'on' : '') + arrow(110, 100, 126, 124, k === 1 ? 'on' : '') + arrow(256, 100, 256, 124, k === 2 ? 'on' : '') + node(6, 126, 74, 44, 'CPU', k === 0 ? 'on' : 'dim', '16 units') + node(88, 126, 76, 44, 'Small GPU', k === 1 ? 'on' : 'dim', '96 units') + node(186, 126, 140, 44, 'Graphics card', k === 2 ? 'on' : 'dim', '60 units')); l.textContent = ['The CPU itself can be a device. Handy for testing on a machine without a GPU.', 'The GPU built into the processor shares the computer’s main memory, so copying can often be skipped.', 'A separate card from a different maker appears under its own platform. You can use all of them in a single program.'][k]; }; seg(r, { label: 'Device', value: 0, options: [[0, 'CPU'], [1, 'Built-in'], [2, 'Card']], on: go }); go(0); } },
  { say: 'Run clinfo in a terminal to list every platform and device on your own computer. Compute-unit counts can’t be compared between makers.' } ],
  links: [GUIDE, ['OpenCL home page', 'https://www.khronos.org/opencl/', 'News, versions and conformant products.'], API('“The OpenCL Architecture” is chapter 3.')],
  key: 'Work-items form work-groups inside an NDRange. OpenCL’s “local” memory is CUDA’s “shared” memory.',
  quiz: { q: 'What’s the OpenCL equivalent of a CUDA block?', a: ['A work-group', 'A work-item', 'An NDRange'], why: 'Work-items are threads and the NDRange is the entire grid.' } },

{ id: 'cl-host', title: 'The host program, step by step', mins: 7, blocks: [
  '<p>OpenCL’s host code is famous for being long. Each step is simple, though, and you write it once.</p>',
  { title: 'Eight steps to a result', try(r) { const S = [['Find a device', `clGetPlatformIDs(1, &plat, NULL);\nclGetDeviceIDs(plat, CL_DEVICE_TYPE_GPU,\n               1, &dev, NULL);`, 'Ask which platforms exist, then for a GPU on the first one. A real program checks them all.'], ['Create a context', `cl_context ctx = clCreateContext(\n  NULL, 1, &dev, NULL, NULL, &err);`, 'The container that owns your buffers and programs.'], ['Create a queue', `cl_command_queue q =\n  clCreateCommandQueueWithProperties(\n    ctx, dev, NULL, &err);`, 'Like a stream: commands run in order, unless you ask for out-of-order.'], ['Create buffers', `cl_mem A = clCreateBuffer(ctx,\n  CL_MEM_READ_ONLY | CL_MEM_COPY_HOST_PTR,\n  bytes, a, &err);\ncl_mem C = clCreateBuffer(ctx,\n  CL_MEM_WRITE_ONLY, bytes, NULL, &err);`, 'Buffers are handles, not pointers. You can copy the data in right here.'], ['Build the program', `cl_program p = clCreateProgramWithSource(\n  ctx, 1, &source, NULL, &err);\nclBuildProgram(p, 1, &dev, "", NULL, NULL);\ncl_kernel k = clCreateKernel(p, "add", &err);`, 'The kernel is a piece of text, compiled while your program runs, for the device it found.'], ['Set arguments', `clSetKernelArg(k, 0, sizeof(cl_mem), &A);\nclSetKernelArg(k, 1, sizeof(cl_mem), &B);\nclSetKernelArg(k, 2, sizeof(cl_mem), &C);`, 'One call for each parameter, by position.'], ['Launch', `size_t global = 1024, local = 64;\nclEnqueueNDRangeKernel(q, k, 1, NULL,\n  &global, &local, 0, NULL, NULL);`, '1,024 work-items in groups of 64. Pass NULL for local to let the driver decide.'], ['Read the result', `clEnqueueReadBuffer(q, C, CL_TRUE, 0,\n  bytes, c, 0, NULL, NULL);`, 'CL_TRUE makes it wait until the data has arrived.']]; const t = h('p', { style: 'font-weight:700' }), p = h('pre', {}, h('code')), l = live(r); r.insertBefore(t, l); r.insertBefore(p, l); let i = 0; const q = row(r); const go = () => { t.textContent = `${i + 1}. ${S[i][0]}`; p.firstChild.textContent = S[i][1]; l.textContent = S[i][2]; c.textContent = `${i + 1} of 8`; }; btn(q, 'Back', () => { i = (i + 7) % 8; go(); }); const c = h('span', { class: 'count' }); q.append(c); btn(q, 'Next', () => { i = (i + 1) % 8; go(); }, 'main'); go(); } },
  { who: 'dibot', say: 'It compiles the kernel while the program is running?' },
  '<p>Yes. That’s how one program can run on a chip that didn’t exist when it was written. The downsides are a slower start and compile errors that your users might meet. So always print the <strong>build log</strong> if building fails:</p>' + code(`
size_t len;
clGetProgramBuildInfo(p, dev,
  CL_PROGRAM_BUILD_LOG, 0, NULL, &len);
char* log = malloc(len);
clGetProgramBuildInfo(p, dev,
  CL_PROGRAM_BUILD_LOG, len, log, NULL);
puts(log);`) + '<p>To avoid shipping source text, you can compile in advance to <strong>SPIR-V</strong>, a portable intermediate form.</p>',
  { title: 'Global is not “number of blocks”', hint: 'CUDA counts blocks. OpenCL counts work-items. A classic porting bug.', try(r) { let g = 1024, l0 = 64; const o = big(r); const go = () => { o(`${num(g / l0)} groups`, `OpenCL: global = ${num(g)}, local = ${l0}. The same launch in CUDA is <code>&lt;&lt;&lt;${g / l0}, ${l0}&gt;&gt;&gt;</code>.`); }; slider(r, { label: 'Global size', min: 8, max: 14, value: 10, fmt: v => num(2 ** v), on: v => { g = 2 ** v; go(); } }); slider(r, { label: 'Local size', min: 4, max: 8, value: 6, fmt: v => 2 ** v, on: v => { l0 = 2 ** v; go(); } }); go(); } },
  { more: ['Less typing', '<p>The official C++ wrapper, <code>opencl.hpp</code>, shrinks all this considerably, and Python’s <strong>PyOpenCL</strong> shrinks it to about ten lines. Both are good for learning.</p>'] } ],
  links: [GUIDE, API('Every function used here.'), ['PyOpenCL', 'https://documen.tician.de/pyopencl/', 'OpenCL from Python.']],
  key: 'Device, context, queue, buffers, program, arguments, launch, read. Kernels are compiled at run time, so print the build log.',
  quiz: { q: 'CUDA’s <<<16, 128>>> becomes which OpenCL sizes?', a: ['global 2048, local 128', 'global 16, local 128', 'global 128, local 16'], why: 'Global size counts all work-items: 16 groups × 128.' } },

{ id: 'cl-kernel', title: 'Writing OpenCL kernels', mins: 6, blocks: [
  '<p>Kernels are written in OpenCL C, a dialect of C with a few additions. Compare:</p>',
  { title: 'Side by side', hint: 'A sum within each group, using on-chip memory.', try(r) { tabs(r, { CUDA: `
__global__ void group_sum(
    const float* x, float* out) {
  __shared__ float t[256];
  int l = threadIdx.x;
  int i = blockIdx.x * blockDim.x + l;
  t[l] = x[i];
  __syncthreads();
  for (int s = blockDim.x / 2; s > 0; s /= 2) {
    if (l < s) t[l] += t[l + s];
    __syncthreads();
  }
  if (l == 0) out[blockIdx.x] = t[0];
}`, OpenCL: `
__kernel void group_sum(
    __global const float* x,
    __global float* out,
    __local float* t) {
  int l = get_local_id(0);
  int i = get_global_id(0);
  t[l] = x[i];
  barrier(CLK_LOCAL_MEM_FENCE);
  for (int s = get_local_size(0) / 2; s > 0; s /= 2) {
    if (l < s) t[l] += t[l + s];
    barrier(CLK_LOCAL_MEM_FENCE);
  }
  if (l == 0) out[get_group_id(0)] = t[0];
}` }, { CUDA: 'Shared memory is declared inside the kernel.', OpenCL: 'Here local memory is a parameter. The host reserves it with <code>clSetKernelArg(k, 2, 256 * sizeof(float), NULL)</code>: a size, but no data.' }); } },
  '<h2>What’s different</h2><ul><li><strong>Every pointer states its address space:</strong> <code>__global</code>, <code>__local</code>, <code>__constant</code> or <code>__private</code>.</li><li><strong>You ask functions</strong> for your position. Handy: <code>get_global_id(0)</code> gives the overall index directly.</li><li><strong>Dimensions are 0, 1, 2</strong> instead of x, y, z.</li><li><strong>Vector types are built in:</strong> <code>float4 v; v.xyz * 2.0f</code>.</li></ul>',
  { title: 'Which call gives what?', hint: 'Pick one work-item out of 16, in groups of 4.', try(r) { const w = draw(r, 60, 'Sixteen work-items'), g = h('div', { class: 'tw' }); const go = i => { w(Array.from({ length: 16 }, (_, k) => sq(8 + k * 19.500 + (k >> 2) * 4, 12, 17.500, 32, k === i ? 'f' : k >> 2 === i >> 2 ? 'fl' : 'fb', k)).join('')); g.innerHTML = `<table>${[['get_global_id(0)', i], ['get_local_id(0)', i % 4], ['get_group_id(0)', i >> 2], ['get_global_size(0)', 16], ['get_local_size(0)', 4], ['get_num_groups(0)', 4]].map(([a, b]) => `<tr><td><code>${a}</code></td><td><strong>${b}</strong></td></tr>`).join('')}</table>`; }; slider(r, { label: 'Work-item', min: 0, max: 15, value: 6, on: go }); r.append(g); go(6); } },
  { more: ['Atomics and barriers', '<p>The simple atomics look familiar: <code>atomic_add(&amp;bins[v], 1)</code>. OpenCL 2.0 added a second set modelled on C11, with explicit memory ordering.</p><p><code>barrier</code> takes a flag saying which memory must be up to date afterwards: <code>CLK_LOCAL_MEM_FENCE</code>, <code>CLK_GLOBAL_MEM_FENCE</code>, or both. As in CUDA, a barrier reaches only your own group.</p>'] } ],
  links: [CL('The kernel language, with all built-in functions.'), GUIDE, ['Compiler Explorer', 'https://godbolt.org/', 'Try OpenCL C and CUDA in the browser and see the machine code.']],
  key: 'OpenCL C is C plus address spaces and get_…() functions. Local memory is often passed in as an argument with only a size.',
  quiz: { q: 'What does __local mean in an OpenCL kernel?', a: ['On-chip memory shared by a work-group', 'Memory private to one work-item', 'The host’s memory'], why: 'It corresponds to CUDA’s __shared__. Memory for one work-item is __private.' } },

{ id: 'cl-portable', title: 'Portable code, portable speed?', mins: 5, blocks: [
  '<p>OpenCL promises that a correct kernel will <strong>run</strong> anywhere. It doesn’t promise it’ll be <strong>fast</strong> anywhere. The best layout for a GPU can be the worst for a CPU.</p>',
  { title: 'Same kernel, different taste', try(r) { const b = bars(r), l = live(r); const D = { gpu: [.95, .3, .85], cpu: [.35, .9, .5] }; const go = k => { b([['Neighbours in parallel', D[k][0], D[k][0] > .8 ? 'fast' : 'slow', D[k][0] > .8], ['One long run per item', D[k][1], D[k][1] > .8 ? 'fast' : 'slow', D[k][1] > .8], ['Copying to local memory', D[k][2], k === 'gpu' ? 'helps' : 'wasted', false]]); l.textContent = k === 'gpu' ? 'A GPU wants adjacent work-items to touch adjacent data, and on-chip memory is a real help.' : 'A CPU core wants to walk through memory on its own. It has no separate local memory, so copying data there is pure overhead.'; }; seg(r, { label: 'Device', value: 'gpu', options: [['gpu', 'GPU'], ['cpu', 'CPU']], on: go }); go('gpu'); r.append(h('p', { class: 'hint' }, 'A schematic comparison, not a measurement.')); } },
  '<p>So portable programs <strong>ask</strong> and adapt: query the preferred work-group multiple, local memory size and number of compute units, then pass tuning constants as compiler options such as <code>-DTILE=16</code>.</p>' + code(`
clGetKernelWorkGroupInfo(k, dev,
  CL_KERNEL_PREFERRED_WORK_GROUP_SIZE_MULTIPLE,
  sizeof(size_t), &m, NULL);  // often 32 or 64`),
  '<h2>Versions: read this before you choose</h2><p>OpenCL 2.0 added many features, but some vendors never implemented them. So <strong>OpenCL 3.0</strong> (2020) reset the rules: everything in 1.2 is required, and everything newer is optional and must be queried. Practical advice: write for 1.2, and check before using more.</p>',
  '<h2>SYCL: the modern relative</h2><p><strong>SYCL</strong> is another Khronos standard: ordinary C++ in a single source file, with kernels as lambdas and data movement worked out for you. Intel’s oneAPI is built on it, and open-source AdaptiveCpp supports several vendors.</p>' + code(`
sycl::queue q;
float* c = sycl::malloc_shared<float>(n, q);
q.parallel_for(n, [=](sycl::id<1> i) {
  c[i] = a[i] + b[i];
}).wait();`),
  { more: ['So who uses OpenCL?', '<p>It’s strongest where CUDA can’t go: phones, embedded chips, FPGAs and integrated graphics, and in applications that must work on whatever the customer owns, such as photo and video editors. For machine learning and supercomputing, CUDA, HIP and SYCL dominate. Apple, which started OpenCL, now recommends its own Metal instead.</p><p>No GPU at all? <strong>PoCL</strong> runs OpenCL on an ordinary CPU, which makes it ideal for practice.</p>'] } ],
  links: [['PoCL', 'https://portablecl.org/', 'A free OpenCL implementation for CPUs and more.'], ['SYCL', 'https://www.khronos.org/sycl/', 'The standard and its implementations.'], ['AdaptiveCpp', 'https://github.com/AdaptiveCpp/AdaptiveCpp', 'Open-source SYCL for several vendors.'], API('Appendices list what’s optional in 3.0.')],
  key: 'OpenCL guarantees that code runs, not that it runs fast. Target 1.2, query the device, and tune by parameters. SYCL offers the same reach in modern C++.',
  quiz: { q: 'What did OpenCL 3.0 change?', a: ['Most features added after 1.2 became optional', 'It dropped support for CPUs', 'It replaced kernels with SYCL'], why: 'That made it realistic for every vendor to conform. You now query for optional features.' } },
] };
