import { h, live, slider, seg, steps, draw, T, node, arrow, wiki, btn, row } from '../../js/kit.js';
import { code, tabs, pm, guide, sq, big, num } from './g.js';
import * as V from './v.js';
export default { id: 'first', title: 'Your first kernel', blurb: 'Launch a thousand threads, move data, catch errors', color: 'teal', lessons: [
{ id: 'data-parallel', title: 'Think in data parallelism', mins: 4, blocks: [
  '<p>Suppose you turn a colour photo grey. Each grey pixel depends only on the same pixel in the original. No pixel needs to know about another, so you could do all ten million at the same time.</p><p>That’s <strong>data parallelism</strong>: the same operation on many pieces of data independently. The alternative, <strong>task parallelism</strong>, runs <em>different</em> jobs at once, such as decoding video while playing audio. GPUs live off the first kind, because it grows with the size of your data.</p>',
  { title: 'Spot the independence', hint: 'Can every loop iteration run at the same time?', try(r) { const Q = [['c[i] = a[i] + b[i];', true, 'Each output uses only its own inputs.'], ['x[i] = x[i-1] * 2;', false, 'Each step needs the previous result. (Though this one has a closed form!)'], ['sum += a[i];', false, 'Every iteration updates the same variable. It can be parallelised, but only by restructuring it into a reduction (chapter 7).'], ['out[i] = (in[i-1]+in[i]+in[i+1])/3;', true, 'It reads neighbours, but writes to a different array. Reading shared data is harmless.'], ['hist[color[i]]++;', false, 'Two iterations may hit the same bin at the same time. You need atomic operations (chapter 7).'], ['y[i] = slow_function(x[i]);', true, 'Fine, as long as the function has no side effects.']]; let i = 0, ok = 0; const p = h('pre', {}, h('code')), l = live(r), q = row(r); r.insertBefore(p, l); const show = () => { p.firstChild.textContent = 'for (i = …)\n  ' + Q[i][0]; }; const ans = v => { const [, a, w] = Q[i]; if (v === a) ok++; l.innerHTML = `<strong>${v === a ? 'Right.' : 'Not quite.'}</strong> ${a ? 'Independent.' : 'Not independent as written.'} ${w}`; i = (i + 1) % Q.length; setTimeout(() => {}, 0); nx.hidden = false; y.disabled = n.disabled = true; }; const y = btn(q, 'Independent', () => ans(true), 'main'), n = btn(q, 'Not independent', () => ans(false)), nx = btn(q, 'Next', () => { show(); l.textContent = ''; nx.hidden = true; y.disabled = n.disabled = false; }); nx.hidden = true; show(); } },
  '<p>The test to apply: <strong>if I shuffled the loop iterations into random order, would I still get the same answer?</strong> If yes, it’s ready for a GPU.</p>',
  { more: ['But floating-point sums…', '<p>Shuffling a sum of floats changes the answer in the last few digits, because every addition rounds. Usually that’s acceptable, but it means your GPU result may not match the CPU one bit for bit. Chapter 9 has a lesson on it.</p>'] } ],
  links: [pm(2, '§2.1, pp. 23–27', 'Colour-to-grey conversion as the running example.'), wiki('Data_parallelism', 'Compared with task parallelism.')],
  key: 'If loop iterations can run in any order with the same result, they’re data parallel, and that’s exactly what GPUs want.',
  quiz: { q: 'Which loop is safe to run fully in parallel as written?', a: ['b[i] = a[i] * a[i]', 'a[i] = a[i-1] + 1', 'total = total + a[i]'], why: 'Squaring element i touches nothing that another iteration writes. The other two depend on earlier iterations.' } },

{ id: 'vecadd', title: 'Hello, thousand threads', mins: 6, blocks: [
  '<p>Here is the “hello world” of GPU computing: adding two lists. First on a CPU:</p>' + code(`
void add(const float* a, const float* b,
         float* c, int n) {
  for (int i = 0; i < n; i++)
    c[i] = a[i] + b[i];
}`) + '<p>On the GPU, <strong>the loop disappears</strong>. You write what happens for <em>one</em> element, and launch one thread per element. That function is called a <strong>kernel</strong>.</p>' + code(`
__global__ void add(const float* a,
      const float* b, float* c, int n) {
  // which element is mine?
  int i = blockIdx.x * blockDim.x
        + threadIdx.x;
  if (i < n)
    c[i] = a[i] + b[i];
}`),
  '<ul><li><code>__global__</code> marks a function that runs on the GPU and is launched from the CPU.</li><li><code>blockIdx</code>, <code>blockDim</code> and <code>threadIdx</code> are filled in by the hardware. Every thread sees different values, which is how identical code does different work.</li><li><code>if (i &lt; n)</code> protects the end of the array, as you’ll see below.</li></ul>',
  { title: 'Who does what?', hint: 'Threads come in blocks. Tap through the threads to see each one work out its own element.', try(r) { let t = 5, B = 4; const n = 10, w = draw(r, 118, 'Threads mapped to array elements'), l = live(r); const go = () => { const G = Math.ceil(n / B), W = 300 / (G * B); let s = ''; for (let g = 0; g < G; g++) { s += `<rect x="${18 + g * B * W}" y="22" width="${B * W - 4}" height="38" rx="7" class="sl"/>` + T(18 + g * B * W + (B * W - 4) / 2, 15, 'block ' + g, 'text-anchor="middle" class="sm"'); for (let k = 0; k < B; k++) s += sq(21 + (g * B + k) * W, 28, W - 6, 26, g * B + k === t ? 'f' : 'fl', k); } for (let i = 0; i < n; i++) s += sq(21 + i * W, 84, W - 6, 26, i === t ? 'f' : 'fb', i); s += arrow(18 + (t + .5) * W, 58, 18 + (t + .5) * W, t < n ? 82 : 74, 'on'); w(s); const b = Math.floor(t / B), k = t % B; l.innerHTML = `blockIdx.x = ${b}, threadIdx.x = ${k}<br><strong>i = ${b} × ${B} + ${k} = ${t}</strong>${t < n ? '' : `. That’s past the end (n = ${n}), so the <code>if</code> makes this thread do nothing.`}`; }; const s = slider(r, { label: 'Thread', min: 0, max: 11, value: t, on: v => { t = Math.min(v, Math.ceil(n / B) * B - 1); go(); } }); seg(r, { label: 'Block size', value: 4, options: [[2, 'Blocks of 2'], [4, 'Blocks of 4'], [6, 'Blocks of 6']], on: v => { B = v; s.set(t); } }); go(); } },
  V.grid3,
  '<h2>Launching it</h2><p>The CPU starts the kernel with triple angle brackets: how many blocks, then how many threads in each.</p>' + code(`
int block = 256;
int blocks = (n + block - 1) / block; // round up
add<<<blocks, block>>>(d_a, d_b, d_c, n);`) + '<p>With n = 1,000 that’s 4 blocks of 256, so 1,024 threads. The last 24 have nothing to do, which is why the <code>if</code> is there.</p>',
  { who: 'tagbot', say: 'A thousand threads? My laptop dies at fifty.' },
  '<p>GPU threads aren’t like CPU threads. Creating them takes a few clock cycles because the hardware does it, and switching between them is free. You’re expected to launch thousands or millions, each doing a tiny amount of work.</p>' ],
  links: [pm(2, '§2.3 and §2.5, pp. 28–40', 'The vector-addition kernel explained line by line.'), guide('See “Kernels” and “Thread Hierarchy”.'), ['Compiler Explorer', 'https://godbolt.org/', 'Compile CUDA in your browser and see the GPU instructions it becomes.']],
  key: 'A kernel is the body of your loop. Each thread computes its own index with blockIdx × blockDim + threadIdx, and checks it’s in range.',
  quiz: { q: 'With blocks of 256 threads, which element does thread 10 of block 3 handle?', a: ['778', '266', '2,563'], why: '3 × 256 + 10 = 778.' } },

{ id: 'device-memory', title: 'Two memories, one bridge', mins: 5, blocks: [
  '<p>A typical graphics card has its own memory, separate from your computer’s. The CPU can’t simply hand over an array. You reserve space on the card, copy the data over, compute, and copy the result back.</p>',
  { title: 'A complete GPU program, step by step', try(r) { const box2 = (on, w) => node(10, 40, 138, 96, 'Host (CPU)', on === 0 ? 'on' : '', 'a, b, c') + node(192, 40, 138, 96, 'Device (GPU)', on === 1 ? 'on' : '', w); steps(r, 150, 'Moving data between host and device', i => box2([0, 1, 1, 1, 0, 1][i], ['empty', 'd_a, d_b, d_c', 'filled', 'computing…', 'result ready', 'empty again'][i]) + (i === 2 ? arrow(150, 78, 190, 78, 'on') : i === 4 ? arrow(190, 100, 150, 100, 'on') : i === 3 ? arrow(150, 88, 190, 88, 'on') : '') + T(170, 24, ['1. Start on the CPU', '2. cudaMalloc', '3. cudaMemcpy, to device', '4. Launch the kernel', '5. cudaMemcpy, back to host', '6. cudaFree'][i], 'text-anchor="middle" class="b"'), ['Your arrays start in ordinary host memory.', 'Reserve space on the device. You get back an address that only makes sense on the GPU.', 'Copy the inputs across the bus.', 'Threads run on the device and use device memory only.', 'Copy just the result back.', 'Give the device memory back.']); } },
  code(`
float *d_a, *d_b, *d_c;
size_t bytes = n * sizeof(float);
cudaMalloc(&d_a, bytes);
cudaMalloc(&d_b, bytes);
cudaMalloc(&d_c, bytes);

cudaMemcpy(d_a, a, bytes,
           cudaMemcpyHostToDevice);
cudaMemcpy(d_b, b, bytes,
           cudaMemcpyHostToDevice);

add<<<(n + 255) / 256, 256>>>(d_a, d_b, d_c, n);

cudaMemcpy(c, d_c, bytes,
           cudaMemcpyDeviceToHost);
cudaFree(d_a); cudaFree(d_b); cudaFree(d_c);`),
  { say: 'Prefix device pointers with d_ and you’ll save hours. Using a device pointer on the CPU usually crashes, and the compiler won’t warn you.' },
  '<h2>The bridge is narrow</h2>',
  { title: 'Is the trip worth it?', hint: 'Compare copying time with computing time for adding two lists of floats.', try(r) { const out = big(r); let k = 1; const go = () => { const f = v => v >= 1 ? v.toFixed(1) + ' ms' : (v * 1000).toFixed(0) + ' µs'; const n = 1e8, copy = 3 * n * 4 / 25e9 * 1000, comp = Math.max(3 * n * 4 / 1500e9, n * k / 19.5e12) * 1000; out(`${(copy / comp).toFixed(copy / comp < 10 ? 1 : 0)} : 1`, `Copying takes ${f(copy)}, computing takes ${f(comp)}. ` + (copy > comp * 3 ? 'The bus dominates. Not worth sending over for this alone.' : copy > comp ? 'Getting there.' : 'Now the GPU’s work dwarfs the trip.')); }; slider(r, { label: 'Operations per element', min: 0, max: 5, step: .5, value: 0, fmt: v => num(10 ** v), on: v => { k = 10 ** v; go(); } }); go(); r.append(h('p', { class: 'hint' }, '100 million elements. Assumes 25 GB/s over the bus, 1,500 GB/s of GPU memory bandwidth and 19.5 trillion operations per second.')); } },
  '<p>So: copy once, do <strong>many</strong> kernels’ worth of work on the device, then copy back once. Vector addition alone is a terrible use of a GPU. It’s just the simplest one to read.</p>',
  { more: ['Isn’t there an easier way?', '<p>Yes: <code>cudaMallocManaged</code> gives one pointer valid on both sides and moves data automatically. Chapter 10 covers it. Learn the explicit way first, because the copies still happen, and knowing where they are is half of performance work.</p>'] } ],
  links: [pm(2, '§2.4, pp. 31–35', 'Allocation and transfer functions.'), guide('See “Memory Management” in the runtime chapter.'), wiki('PCI_Express', 'The bus between CPU and GPU, with speeds by version.')],
  key: 'Allocate, copy in, launch, copy out, free. The bus is far slower than GPU memory, so keep data on the device between kernels.',
  quiz: { q: 'You run 50 kernels in a row on the same data. When should you copy it?', a: ['Once before the first and once after the last', 'Before and after every kernel', 'Never; the GPU reads host memory for free'], why: 'Device memory keeps its contents between kernels. Copying each time could easily take longer than the kernels.' } },

{ id: 'functions', title: 'Host, device and global', mins: 4, blocks: [
  '<p>One CUDA file holds code for two different processors. Three keywords say who runs what:</p><div class="tw"><table><tr><th>Keyword</th><th>Runs on</th><th>Called from</th></tr><tr><td><code>__global__</code></td><td>device</td><td>host (starts many threads)</td></tr><tr><td><code>__device__</code></td><td>device</td><td>device code</td></tr><tr><td><code>__host__</code></td><td>host</td><td>host (this is the default)</td></tr></table></div><p>Use <code>__host__ __device__</code> together and the compiler builds both versions, so a small helper works on either side.</p>' + code(`
__host__ __device__ float square(float x) {
  return x * x;
}

__global__ void squares(float* v, int n) {
  int i = blockIdx.x * blockDim.x
        + threadIdx.x;
  if (i < n) v[i] = square(v[i]);
}`),
  '<h2>How it gets compiled</h2>',
  { title: 'From one file to two processors', try(r) { steps(r, 214, 'Compilation steps', i => node(95, 6, 150, 40, 'app.cu', i === 0 ? 'on' : '') + arrow(170, 48, 170, 62) + node(95, 64, 150, 40, 'nvcc', i === 1 ? 'on' : '') + arrow(140, 106, 90, 126) + arrow(200, 106, 250, 126) + node(10, 128, 150, 40, 'Host code', i === 2 ? 'on' : '') + node(180, 128, 150, 40, 'PTX', i === 3 ? 'on' : '') + T(85, 190, 'normal C++ compiler', 'text-anchor="middle" class="sm"') + arrow(255, 170, 255, 182) + T(255, 200, 'machine code for your GPU', `text-anchor="middle" class="${i === 4 ? 'ct' : 'sm'}"`), ['You write one .cu file containing both kinds of function.', 'nvcc separates host functions from device functions.', 'Host code goes to your ordinary compiler: gcc, clang or Visual Studio.', 'Device code becomes PTX, an assembly language for a generic NVIDIA GPU.', 'PTX is turned into real machine code either now, or by the driver when the program runs. That’s how old programs can work on GPUs released later.']); } },
  code(`
nvcc -O3 app.cu -o app
./app`),
  { more: ['What you can use inside a kernel', '<p>Most of C++: templates, classes, lambdas, even recursion and <code>printf</code>. What you can’t do is call ordinary host functions, use the C++ standard library in general, throw exceptions or open files. NVIDIA’s <strong>libcu++</strong> offers device-ready versions of many standard types.</p><p><code>printf</code> inside a kernel is a wonderful debugging tool. Just limit it to one thread, or you’ll get a million lines.</p>'] } ],
  links: [pm(2, '§2.6–2.7, pp. 40–43', 'Calling kernels and the compilation flow.'), ['CUDA Core Compute Libraries', 'https://nvidia.github.io/cccl/', 'Home of libcu++, Thrust and CUB.'], ['CUDA samples', 'https://github.com/NVIDIA/cuda-samples', 'Official example programs to build and pick apart.']],
  key: '__global__ launches from the host, __device__ is called by device code, and combining __host__ __device__ builds both.',
  quiz: { q: 'You want a helper function callable from inside a kernel only. Which keyword?', a: ['__device__', '__global__', '__host__'], why: '__global__ functions are launched with <<< >>> as grids of threads. Helpers called by those threads are __device__.' } },

{ id: 'errors', title: 'Errors and timing, done right', mins: 5, blocks: [
  '<p>GPU programs love to fail silently. A bad pointer in a kernel doesn’t crash on the spot. The kernel dies, later calls return errors nobody reads, and you get an array of zeros. So check everything, from day one:</p>' + code(`
#define CHECK(call) do {                     \\
  cudaError_t e = (call);                    \\
  if (e != cudaSuccess) {                    \\
    fprintf(stderr, "%s:%d %s\\n", __FILE__,  \\
      __LINE__, cudaGetErrorString(e));      \\
    exit(1);                                 \\
  } } while (0)

CHECK(cudaMalloc(&d_a, bytes));
add<<<blocks, 256>>>(d_a, d_b, d_c, n);
CHECK(cudaGetLastError());      // bad launch?
CHECK(cudaDeviceSynchronize()); // crashed?`),
  '<h2>Launches don’t wait</h2><p>A kernel launch is <strong>asynchronous</strong>: the CPU drops the request in a queue and moves on immediately. Most beginners’ first benchmark therefore reports a kernel that takes 5 microseconds. They timed the launch.</p>',
  { title: 'Time it properly', try(r) { const w = draw(r, 120, 'Timeline of host and device'), l = live(r); const go = k => { const end = k ? 262 : 82; w(T(6, 36, 'Host', 'class="sm"') + T(6, 82, 'Device', 'class="sm"') + sq(54, 20, 26, 26, 'f', 'go') + (k ? sq(84, 20, 176, 26, 'fl', 'wait') : sq(84, 20, 60, 26, 'fl', 'next')) + sq(82, 64, 178, 28, 'f', 'kernel runs') + `<path d="M54 104H${end}" class="st"/><path d="M54 98v12M${end} 98v12" class="st"/>` + T((54 + end) / 2 + (k ? 0 : 90), k ? 118 : 109, k ? 'measured: correct' : 'measured: far too short', 'text-anchor="middle" class="ct"')); l.textContent = k ? 'cudaDeviceSynchronize() blocks the host until all queued work has finished.' : 'Without waiting, the clock stops while the kernel is still running.'; }; seg(r, { label: 'Method', value: 0, options: [[0, 'Naive'], [1, 'With synchronise']], on: go }); go(0); } },
  code(`
cudaDeviceSynchronize();   // finish earlier work
auto t0 = now();
add<<<blocks, 256>>>(d_a, d_b, d_c, n);
cudaDeviceSynchronize();   // wait for this one
auto t1 = now();`) + '<p>Run it several times and ignore the first: the first CUDA call includes setting up the GPU, which can take a good fraction of a second.</p>',
  { who: 'dibot', say: 'But my program worked without synchronising.' },
  '<p>Because an ordinary <code>cudaMemcpy</code> back to the host waits for earlier kernels first. You were being saved by accident.</p>',
  { more: ['When something is wrong', '<ul><li>Set the environment variable <code>CUDA_LAUNCH_BLOCKING=1</code> to make launches wait, so errors point to the right line.</li><li>Run your program under <code>compute-sanitizer</code>. It finds out-of-bounds accesses and, with <code>--tool racecheck</code>, races in shared memory.</li><li>Compile with <code>-g -G</code> for debug information. It’s very slow, so never benchmark that build.</li><li>Test with awkward sizes: 0, 1, 255, 257, and something enormous.</li></ul>'] } ],
  links: [guide('See “Error Checking” and “Asynchronous Concurrent Execution”.'), ['cuda-gdb', 'https://docs.nvidia.com/cuda/cuda-gdb/', 'NVIDIA’s debugger for kernels.'], pm(2, '§2.4, pp. 31–35', 'Includes the advice to check returned errors.')],
  key: 'Check every CUDA call, and remember that launches return immediately. Synchronise before you stop the clock.',
  quiz: { q: 'Your kernel seems to take 4 microseconds regardless of data size. What’s likely?', a: ['You timed the launch, not the kernel', 'The GPU is extremely fast', 'The kernel used one thread'], why: 'Launches are asynchronous. Without a synchronise, you only measured putting the request in the queue.' } },
] };
