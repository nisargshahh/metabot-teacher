import { h, live, slider, seg, steps, draw, T, node, arrow, wiki, bars, btn, row } from '../../js/kit.js';
import { code, tabs, pm, sq, big, num } from './g.js';
import * as V from './v.js';
const OMPI = why => ['Open MPI documentation', 'https://docs.open-mpi.org/en/v5.0.x/', why];
const LLNL = ['MPI tutorial (Lawrence Livermore)', 'https://hpc-tutorials.llnl.gov/mpi/', 'A thorough free course from a national lab.'];
const MT = ['MPI Tutorial', 'https://mpitutorial.com/tutorials/', 'Short, friendly lessons with runnable code.'];
export default { id: 'cluster', title: 'MPI and OpenMP: clusters', blurb: 'From one GPU to a room full of computers', color: 'green', lessons: [
{ id: 'mpi-intro', title: 'MPI: many programs, one job', mins: 5, blocks: [
  '<p>When one computer isn’t enough, you connect many. They don’t share memory, so they have to send each other messages. The standard way is <strong>MPI</strong>, the Message Passing Interface. It has run nearly every supercomputer simulation since 1994.</p><p>MPI is a specification. <strong>Open MPI</strong> and <strong>MPICH</strong> are two free implementations of it. (<em>OpenMP</em>, with a P, is something else entirely. We’ll get there.)</p><p>The idea: start the <strong>same program many times</strong>. Each copy is a <strong>rank</strong> with its own number and its own memory.</p>' + code(`
#include <mpi.h>
#include <stdio.h>

int main(int argc, char** argv) {
  MPI_Init(&argc, &argv);
  int rank, size;
  MPI_Comm_rank(MPI_COMM_WORLD, &rank);
  MPI_Comm_size(MPI_COMM_WORLD, &size);
  printf("I am %d of %d\\n", rank, size);
  MPI_Finalize();
}`) + code(`
mpicc hello.c -o hello
mpirun -np 4 ./hello`),
  { title: 'Run it', hint: 'Press Run several times and look at the order.', try(r) { let n = 4; const p = h('pre', {}, h('code')), l = live(r); r.insertBefore(p, l); slider(r, { label: 'Ranks', min: 1, max: 8, value: n, on: v => { n = v; run(); } }); const run = () => { const a = Array.from({ length: n }, (_, i) => i).sort(() => Math.random() - .5); p.firstChild.textContent = `$ mpirun -np ${n} ./hello\n` + a.map(i => `I am ${i} of ${n}`).join('\n'); l.textContent = n > 1 ? 'Every rank runs the same code. The order varies, because nobody waits for anybody.' : 'A single rank.'; }; const q = row(r); btn(q, 'Run', run, 'main'); run(); } },
  '<p>Sound familiar? A rank uses its number to decide which part of the work is its own, exactly as a GPU thread uses <code>threadIdx</code>. This style is called <strong>SPMD</strong>: single program, multiple data.</p>',
  { title: 'Split the work', hint: 'Which items belong to which rank?', try(r) { let n = 20, p = 4; const w = draw(r, 80, 'Items split over ranks'), l = live(r); const go = () => { const st = k => Math.floor(k * n / p); const c = 324 / n; let s = ''; for (let k = 0; k < p; k++) { for (let i = st(k); i < st(k + 1); i++) s += sq(8 + i * c, 10, c - 2, 34, k % 2 ? 'fl' : 'f'); s += T(8 + (st(k) + st(k + 1)) / 2 * c, 64, 'r' + k, 'text-anchor="middle" class="sm"'); } w(s); l.innerHTML = `Rank r takes items <code>r*n/size</code> up to <code>(r+1)*n/size</code>. Sizes: ${Array.from({ length: p }, (_, k) => st(k + 1) - st(k)).join(', ')}.`; }; slider(r, { label: 'Items', min: 8, max: 30, value: n, on: v => { n = v; go(); } }); slider(r, { label: 'Ranks', min: 1, max: 8, value: p, on: v => { p = v; go(); } }); go(); } },
  { more: ['The state of MPI today', '<p>Version 5.0 of the standard was approved in June 2025. Its headline feature is a <strong>standard ABI</strong>: a program compiled once can run with any compliant implementation, where previously you had to recompile. MPICH 5 supports it, and Open MPI is adding it in its next major series.</p>'] } ],
  links: [MT, OMPI('Installing, compiling and running.'), ['MPI Forum', 'https://www.mpi-forum.org/docs/', 'The official standard, free to download.'], pm(20, '§20.2–20.3, pp. 450–455', 'MPI for GPU programmers.')],
  key: 'MPI starts many copies of one program. Each has a rank and private memory, and they cooperate only through messages.',
  quiz: { q: 'What do two MPI ranks share automatically?', a: ['Nothing: each has its own memory', 'All global variables', 'Only arrays'], why: 'Even on the same computer they’re separate processes. Data moves only when you send it.' } },

{ id: 'mpi-p2p', title: 'Send, receive, and deadlock', mins: 6, blocks: [
  '<p>A message is like a parcel: contents, amount, type, address, and a label (the <strong>tag</strong>).</p>' + code(`
if (rank == 0)
  MPI_Send(buf, n, MPI_FLOAT, 1, 42,
           MPI_COMM_WORLD);        // to rank 1
else if (rank == 1)
  MPI_Recv(buf, n, MPI_FLOAT, 0, 42,
           MPI_COMM_WORLD,         // from rank 0
           MPI_STATUS_IGNORE);`) + '<p>Both calls <strong>block</strong>. Receive waits for the message to arrive. Send waits until it’s safe to reuse your buffer, which for a large message usually means until the other side has started receiving.</p>',
  { title: 'Swap two values', hint: 'Both ranks want to exchange large arrays. Which version survives?', try(r) { const D = { a: ['Send, then receive', 'MPI_Send(...);\nMPI_Recv(...);', 0, '<strong>Deadlock.</strong> Both are stuck in Send, each waiting for the other to receive. Worst of all, small messages often work, because MPI buffers them. It fails when your problem grows.'], b: ['Take turns', 'if (rank % 2 == 0) { Send; Recv; }\nelse               { Recv; Send; }', 1, 'Works. When one sends, the other is receiving. But only one direction moves at a time.'], c: ['Sendrecv', 'MPI_Sendrecv(out, n, MPI_FLOAT, other, 0,\n             in,  n, MPI_FLOAT, other, 0,\n             MPI_COMM_WORLD, MPI_STATUS_IGNORE);', 1, 'Works, and is the simplest. MPI handles both directions safely.'], d: ['Non-blocking', 'MPI_Irecv(in,  ..., &req[0]);\nMPI_Isend(out, ..., &req[1]);\n// ...do useful work here...\nMPI_Waitall(2, req, MPI_STATUSES_IGNORE);', 1, 'Works, and you can compute in the meantime. Don’t touch the buffers until Waitall returns.'] }; const w = draw(r, 96, 'Two ranks exchanging data'), p = h('pre', {}, h('code')), l = live(r); r.insertBefore(p, l); const go = k => { const [, c, ok, t] = D[k]; w(node(10, 22, 90, 50, 'Rank 0', ok ? 'on' : '') + node(240, 22, 90, 50, 'Rank 1', ok ? 'on' : '') + (ok ? arrow(104, 38, 236, 38, 'on') + (k === 'b' ? `<path d="M236 58L104 58" class="arrow" stroke-dasharray="5 5"/>` + T(170, 78, 'afterwards', 'text-anchor="middle" class="sm"') : arrow(236, 58, 104, 58, 'on')) : arrow(104, 38, 150, 38, 'on') + arrow(236, 58, 190, 58, 'on') + T(170, 53, '✕', 'text-anchor="middle" class="ct"'))); p.firstChild.textContent = c; l.innerHTML = t; }; seg(r, { label: 'Version', value: 'a', options: Object.entries(D).map(([k, v]) => [k, v[0]]), on: go }); go('a'); } },
  '<h2>What a message costs</h2><p>Time ≈ <strong>latency</strong> + size ÷ <strong>bandwidth</strong>. The first part is a fixed fee per message, so one large message beats many small ones.</p>',
  { title: 'One parcel or a thousand?', hint: 'Sending 4 MB over a fast network: 2 µs latency, 25 GB/s.', try(r) { const o = big(r); const go = e => { const k = 10 ** e, t = k * 2 + 4e6 / 25e3; o(t < 1000 ? t.toFixed(0) + ' µs' : (t / 1000).toFixed(1) + ' ms', `${num(k)} message${k > 1 ? 's' : ''} of ${num(4e6 / k)} bytes. ${(k * 2 / t * 100).toFixed(0)}% of the time is latency.`); }; slider(r, { label: 'Messages', min: 0, max: 5, value: 0, fmt: v => num(10 ** v), on: go }); go(0); r.append(h('p', { class: 'hint' }, 'Assumes the messages go one after another.')); } } ],
  links: [MT, LLNL, pm(20, '§20.4, pp. 455–462', 'Point-to-point messages with halo data.'), wiki('Deadlock_(computer_science)', 'Four conditions for getting stuck.', 'Deadlock')],
  key: 'Two ranks that both send first can deadlock. Use MPI_Sendrecv or non-blocking calls, and prefer few large messages.',
  quiz: { q: 'A swap with Send then Recv works for 100 floats but hangs for 1 million. Why?', a: ['Small messages were buffered, large ones wait for a receiver', 'MPI has a size limit', 'The network is broken'], why: 'The code was always wrong. Buffering hid the deadlock until messages got big.' } },

{ id: 'mpi-collective', title: 'Everyone together', mins: 5, blocks: [
  '<p>Some conversations involve the whole group. MPI calls these <strong>collectives</strong>, and every rank must take part.</p>',
  { title: 'See each one', try(r) { const C = { Bcast: ['One rank gives everyone the same data.', [['A', '', '', ''], ['A', 'A', 'A', 'A']]], Scatter: ['One rank deals out pieces.', [['ABCD', '', '', ''], ['A', 'B', 'C', 'D']]], Gather: ['One rank collects a piece from each.', [['A', 'B', 'C', 'D'], ['ABCD', '', '', '']]], Reduce: ['Combine everyone’s number, here by adding. One rank gets the answer.', [['1', '2', '3', '4'], ['10', '', '', '']]], Allreduce: ['The same, but everyone gets the answer. The workhorse of AI training.', [['1', '2', '3', '4'], ['10', '10', '10', '10']]], Alltoall: ['Each rank sends a different piece to every other. The most demanding on the network.', [['a1a2a3a4', 'b1b2b3b4', 'c1c2c3c4', 'd1d2d3d4'], ['a1b1c1d1', 'a2b2c2d2', 'a3b3c3d3', 'a4b4c4d4']]] }; const w = draw(r, 150, 'Collective operation'), l = live(r); const go = k => { const [t, [a, b]] = C[k]; const R = (y, v, hot) => v.map((x, i) => sq(12 + i * 81, y, 73, 34, x ? (hot ? 'f' : 'fl') : 'fb', x)).join(''); w([0, 1, 2, 3].map(i => T(48 + i * 81, 14, 'rank ' + i, 'text-anchor="middle" class="sm"')).join('') + R(22, a, 0) + arrow(170, 62, 170, 90, 'on') + R(98, b, 1)); l.innerHTML = `<code>MPI_${k}</code> ${t}`; }; seg(r, { label: 'Operation', value: 'Bcast', options: Object.keys(C).map(k => [k, k]), on: go }); go('Bcast'); } },
  code(`
float mine = local_error(), worst;
MPI_Allreduce(&mine, &worst, 1, MPI_FLOAT,
              MPI_MAX, MPI_COMM_WORLD);
if (worst < 1e-5f) break; // all stop together`),
  '<p>Why not simply loop over sends? Because the library is smarter. A broadcast to 1,024 ranks doesn’t need 1,023 turns. Each rank that has the data passes it on, so the number of informed ranks doubles every step:</p>',
  { title: 'Loop or tree?', try(r) { const b = bars(r), l = live(r); const go = e => { const p = 2 ** e; b([['One by one', 1, num(p - 1) + ' steps'], ['Tree', e / (p - 1), e + ' steps', true]]); l.textContent = `${num(p)} ranks: the tree is ${((p - 1) / e).toFixed(1)}× quicker. It’s our reduction tree, turned upside down.`; }; slider(r, { label: 'Ranks', min: 1, max: 12, value: 6, fmt: v => num(2 ** v), on: go }); go(6); } },
  { who: 'tagbot', say: 'What if one rank forgets to call it?' },
  '<p>Then the others wait forever. A classic mistake is putting a collective inside <code>if (rank == 0)</code>.</p>',
  { more: ['AI training in one call', '<p>To train a neural network on many GPUs, each one processes different examples and works out its own corrections (gradients). An Allreduce averages them, and all copies of the model stay identical. For big arrays, a <strong>ring</strong> algorithm is used: each GPU passes chunks to its neighbour, so all links are busy the entire time. NCCL and RCCL specialise in this.</p>'] } ],
  links: [MT, LLNL, ['NCCL documentation', 'https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/', 'Collectives designed for GPUs.'], pm(20, '§20.6, p. 470', 'MPI collective communication.')],
  key: 'Broadcast, scatter, gather, reduce, allreduce, alltoall. Every rank must call them, and trees or rings make them fast.',
  quiz: { q: 'Every rank has an error value, and all need to know the largest. Which call?', a: ['MPI_Allreduce with MPI_MAX', 'MPI_Reduce with MPI_SUM', 'MPI_Bcast'], why: 'Reduce would tell only one rank. Allreduce gives everyone the result.' } },

{ id: 'halo', title: 'Halo exchange: hide the waiting', mins: 6, blocks: [
  '<p>Back to the heat plate. Split it into slabs, one per rank and GPU. Cells at a slab’s edge need neighbours that live on another machine. So each rank keeps a copy of its neighbours’ edge rows: the <strong>halo</strong> (or ghost cells). After every step, the halos must be refreshed.</p>',
  { title: 'Swap the edges', try(r) { const w0 = 24; steps(r, 176, 'Halo exchange', i => [0, 1].map(k => { const X = 14 + k * 172; return T(X + 70, 14, 'Rank ' + k, 'text-anchor="middle" class="b"') + Array.from({ length: 6 }, (_, c) => { const halo = k ? c === 0 : c === 5, edge = k ? c === 1 : c === 4, inner = !halo && !edge; const cls = i === 0 ? (halo ? 'fb' : 'fl') : i === 1 ? (edge ? 'f' : halo ? 'fb' : 'fl') : i === 2 ? (halo || edge ? 'f' : 'fl') : inner ? 'f' : 'fl'; return sq(X + c * w0 - 2, 26, w0 - 3, 96, cls); }).join(''); }).join('') + (i === 2 ? arrow(124, 134, 188, 134, 'on') + arrow(216, 150, 152, 150, 'on') : '') + T(170, 170, ['empty columns are halos', 'edges first', 'copy edges into halos', 'interior at the same time'][i], 'text-anchor="middle" class="sm"'), ['Each slab has its own cells plus one halo column for its neighbour’s data. (A stencil reaching 4 cells out needs 4.)', '<strong>Stage 1:</strong> compute the edge cells first. They’re few, so this is quick.', '<strong>Stage 2:</strong> send the new edges to the neighbours’ halos…', '…and <strong>meanwhile</strong> the GPU computes the large interior, which needs no halo. The communication time disappears behind it.']); } },
  V.halo3,
  '<p>That’s the trick behind nearly every large simulation. In code, two streams keep the GPU busy while messages travel:</p>' + code(`
// one time step
edges<<<be, 256, 0, s_edge>>>(out, in, ...);
interior<<<bi, 256, 0, s_in>>>(out, in, ...);

cudaMemcpyAsync(h_send, d_edge, hb,
                cudaMemcpyDeviceToHost, s_edge);
cudaStreamSynchronize(s_edge);

MPI_Sendrecv(h_send, m, MPI_FLOAT, right, 0,
             h_recv, m, MPI_FLOAT, left, 0,
             MPI_COMM_WORLD, MPI_STATUS_IGNORE);
// ...and the same in the other direction...

cudaMemcpyAsync(d_halo, h_recv, hb,
                cudaMemcpyHostToDevice, s_edge);
cudaDeviceSynchronize();
swap(in, out);`),
  { title: 'How far can you scale?', hint: 'A 1024³ grid cut into slabs. Compare waiting with overlapping.', try(r) { const b = bars(r), l = live(r); const go = e => { const p = 2 ** e, comp = 40 / p, com = p > 1 ? .9 : 0, a = comp + com, o = Math.max(comp, com + .1 * comp); b([['Wait for halos', 40 / a / p, (40 / a).toFixed(1) + '×'], ['Overlap', 40 / o / p, (40 / o).toFixed(1) + '×', true]]); l.innerHTML = `${p} GPU${p > 1 ? 's' : ''}: ${comp.toFixed(2)} ms computing, ${com.toFixed(1)} ms exchanging. Bars show efficiency. ` + (com + .1 * comp > comp ? 'The exchange now takes longer than the computing, so even overlapping can’t hide it.' : p > 1 ? 'Overlapping hides the exchange entirely.' : ''); }; slider(r, { label: 'GPUs', min: 0, max: 7, value: 3, fmt: v => 2 ** v, on: go }); go(3); r.append(h('p', { class: 'hint' }, 'Illustrative: 40 ms per step on one GPU, 0.9 ms per exchange, edges are 10% of the work.')); } },
  '<p>Speeding up a fixed problem like this is <strong>strong scaling</strong>, and it always hits a wall. Growing the problem along with the machine is <strong>weak scaling</strong>, and that’s how the largest machines are really used.</p><p>Cutting into cubes rather than slabs also helps: the surface to exchange shrinks compared with the volume.</p>' ],
  links: [pm(20, '§20.3–20.5, pp. 452–470', 'A 25-point stencil on a cluster, with the two-stage scheme.'), ['Multi-GPU programming models', 'https://github.com/NVIDIA/multi-gpu-programming-models', 'This very solver in many variations.'], wiki('Scalability', 'Strong and weak scaling.')],
  key: 'Compute the edges first, exchange them while the interior runs. Overlap hides communication until the slabs get too thin.',
  quiz: { q: 'Why are edge cells computed before the interior?', a: ['So they can be sent while the interior is being computed', 'They’re more accurate that way', 'The interior depends on them in the same step'], why: 'Within one step all cells use only old values. The order is purely to overlap communication with computation.' } },

{ id: 'gpu-aware', title: 'GPU-aware MPI, and running it', mins: 6, blocks: [
  '<p>In the last lesson, data went GPU → host → network → host → GPU. A <strong>GPU-aware</strong> MPI lets you pass device pointers directly:</p>' + code(`
// d_edge and d_halo are GPU pointers!
MPI_Sendrecv(d_edge, m, MPI_FLOAT, right, 0,
             d_halo, m, MPI_FLOAT, left, 0,
             MPI_COMM_WORLD, MPI_STATUS_IGNORE);`),
  { title: 'Shorten the trip', try(r) { const w = draw(r, 120, 'Message path'), l = live(r); const go = k => { const N = ['GPU', 'Host', 'NIC', 'NIC', 'Host', 'GPU']; w(N.map((t, i) => node(4 + i * 57, 40, 46, 40, t, k && (i === 1 || i === 4) ? 'dim' : 'on')).join('') + (k ? `<path d="M27 38C27 8 141 8 141 34" class="arrow on" marker-end="url(#ar)"/>` + `<path d="M164 60h11" class="arrow on"/>` + `<path d="M198 38C198 8 312 8 312 34" class="arrow on" marker-end="url(#ar)"/>` : [0, 1, 2, 3, 4].map(i => `<path d="M${50 + i * 57} 60h11" class="arrow on"/>`).join('')) + T(84, 104, 'machine 1', 'text-anchor="middle" class="sm"') + T(256, 104, 'machine 2', 'text-anchor="middle" class="sm"')); l.textContent = k ? 'With GPUDirect RDMA, the network card (NIC) reads GPU memory itself. Host memory is skipped at both ends.' : 'Without it, your code copies to host memory and back, on both machines.'; }; seg(r, { label: 'Path', value: 0, options: [[0, 'Ordinary MPI'], [1, 'GPU-aware']], on: go }); go(0); } },
  '<p><strong>Make sure your GPU has finished</strong> writing the data before you call MPI. MPI knows nothing about your streams.</p>',
  '<h2>Is mine GPU-aware?</h2><p>Many default installations aren’t, and passing a device pointer then usually crashes. Check:</p>' + code(`
ompi_info --parsable --all | \\
  grep mpi_built_with_cuda_support:value
ucx_info -v  # look for --with-cuda or rocm`) + '<p>Or ask from code, with Open MPI’s extension:</p>' + code(`
#include <mpi-ext.h>
#if defined(MPIX_CUDA_AWARE_SUPPORT)
  int ok = MPIX_Query_cuda_support();
#endif
// for AMD: MPIX_Query_rocm_support()`) + '<p>For GPUs, Open MPI works best on top of <strong>UCX</strong>, a communication library that must itself be built with <code>--with-cuda</code> or <code>--with-rocm</code>.</p>',
  '<h2>One rank per GPU</h2><p>The usual arrangement. Each rank needs its number <em>within its own machine</em> to choose a GPU:</p>' + code(`
MPI_Comm node;
MPI_Comm_split_type(MPI_COMM_WORLD,
    MPI_COMM_TYPE_SHARED, 0,
    MPI_INFO_NULL, &node);
int local, gpus;
MPI_Comm_rank(node, &local);
cudaGetDeviceCount(&gpus);
cudaSetDevice(local % gpus);`),
  { title: 'Who gets which GPU?', try(r) { let n = 2, g = 4; const w = draw(r, 116, 'Ranks on machines'), l = live(r); const go = () => { const W = 324 / n; let s = ''; for (let m = 0; m < n; m++) { s += `<rect x="${8 + m * W}" y="8" width="${W - 6}" height="100" rx="10" class="sl"/>` + T(8 + m * W + (W - 6) / 2, 26, n > 3 ? 'pc' + m : 'machine ' + m, 'text-anchor="middle" class="sm"'); const c = (W - 14) / g; for (let i = 0; i < g; i++) s += sq(12 + m * W + i * c, 34, c - 2, 30, 'f', c > 13 ? m * g + i : '') + sq(12 + m * W + i * c, 70, c - 2, 30, 'fl', c > 13 ? i : ''); } w(s); l.innerHTML = `<code>mpirun -np ${n * g} --map-by ppr:${g}:node ./app</code><br>Top: rank. Bottom: its GPU (the local rank).`; }; slider(r, { label: 'Machines', min: 1, max: 4, value: n, on: v => { n = v; go(); } }); slider(r, { label: 'GPUs in each', min: 1, max: 4, value: g, on: v => { g = v; go(); } }); go(); } },
  { more: ['On a real cluster', '<p>You rarely log in to the machines that do the work. You submit a job script to a scheduler, most often <strong>Slurm</strong>:</p>' + code(`
#!/bin/bash
#SBATCH --nodes=2
#SBATCH --ntasks-per-node=4
#SBATCH --gpus-per-node=4
#SBATCH --time=00:30:00
srun ./app`)] } ],
  links: [['Open MPI: CUDA', 'https://docs.open-mpi.org/en/v5.0.x/tuning-apps/networking/cuda.html', 'Building, checking and running with NVIDIA GPUs.'], ['Open MPI: ROCm', 'https://docs.open-mpi.org/en/v5.0.x/tuning-apps/networking/rocm.html', 'The same for AMD GPUs.'], ['An introduction to CUDA-aware MPI', 'https://developer.nvidia.com/blog/introduction-cuda-aware-mpi/', 'NVIDIA’s explanation with diagrams.'], pm(20, '§20.7, p. 471', 'CUDA-aware MPI in the stencil example.')],
  key: 'GPU-aware MPI takes device pointers directly. Check your build supports it, run one rank per GPU, and pick the GPU by local rank.',
  quiz: { q: 'Why choose the GPU by local rank rather than global rank?', a: ['GPU numbers start at 0 again on each machine', 'Global ranks are random', 'MPI forbids it'], why: 'Rank 5 may be the second process on machine 1, whose GPUs are numbered 0 to 3.' } },

{ id: 'openmp', title: 'OpenMP: parallel in one line', mins: 6, blocks: [
  '<p><strong>OpenMP</strong> is for one computer whose cores share memory. You keep your normal loop and add a comment-like instruction, a <strong>directive</strong>. Compilers that don’t understand it ignore it.</p>' + code(`
#pragma omp parallel for
for (int i = 0; i < n; i++)
  c[i] = a[i] + b[i];`) + code(`
gcc -fopenmp add.c -o add
OMP_NUM_THREADS=8 ./add`),
  '<p>Shared memory means races are back. A sum needs a <code>reduction</code>, which gives each thread a private copy and merges them at the end. (You know this pattern!)</p>',
  { title: 'Break it, then fix it', hint: 'A simulation of threads adding up 1 to 100. The right answer is 5,050.', try(r) { let m = 'bad'; const D = { bad: '#pragma omp parallel for\nfor (int i = 1; i <= 100; i++)\n  sum += i;', red: '#pragma omp parallel for reduction(+:sum)\nfor (int i = 1; i <= 100; i++)\n  sum += i;', ato: '#pragma omp parallel for\nfor (int i = 1; i <= 100; i++) {\n  #pragma omp atomic\n  sum += i;\n}' }; const p = h('pre', {}, h('code')), l = live(r); r.insertBefore(p, l); const go = () => { p.firstChild.textContent = D[m]; let s = 5050; if (m === 'bad') { s = 0; const th = Array.from({ length: 4 }, (_, t) => ({ i: 1 + t * 25, e: 25 + t * 25, r: null })); while (th.some(t => t.i <= t.e)) { const t = th[Math.random() * 4 | 0]; if (t.i > t.e) continue; if (t.r === null) t.r = s; else { s = t.r + t.i++; t.r = null; } } } l.innerHTML = m === 'bad' ? `This run: <strong>${num(s)}</strong>. Updates were lost. Run it again.` : m === 'red' ? '<strong>5,050</strong>, every time, with hardly any waiting.' : '<strong>5,050</strong>, but all threads queue for every single addition. Often slower than one thread.'; }; seg(r, { label: 'Version', value: m, options: [['bad', 'Naive'], ['red', 'Reduction'], ['ato', 'Atomic']], on: v => { m = v; go(); } }); const q = row(r); btn(q, 'Run', go, 'main'); go(); } },
  V.fork,
  '<h2>And on the GPU</h2><p>Since version 4.0, the same approach can <strong>offload</strong> loops to a GPU from any vendor:</p>' + code(`
#pragma omp target teams distribute \\
        parallel for map(to: a[0:n], b[0:n]) \\
                     map(from: c[0:n])
for (int i = 0; i < n; i++)
  c[i] = a[i] + b[i];`),
  { title: 'Decode the directive', try(r) { const D = [['target', 'Run this on the device.'], ['teams', 'Create groups of threads, like blocks.'], ['distribute', 'Share the iterations among the teams.'], ['parallel for', 'Share each team’s part among its threads.'], ['map(to: …)', 'Copy in before starting.'], ['map(from: …)', 'Copy out when finished. Use tofrom for both.']]; const p = h('div', { class: 'pads' }), l = live(r); r.insertBefore(p, l); p.style.gridTemplateColumns = 'repeat(auto-fit,minmax(min(100%,110px),1fr))'; const go = i => { [...p.children].forEach((b, j) => b.classList.toggle('hot', i === j)); l.innerHTML = `<code>${D[i][0]}</code>: ${D[i][1]}`; }; D.forEach((d, i) => p.append(h('button', { type: 'button', style: 'font-size:15px', onclick: () => go(i) }, d[0]))); go(0); } },
  '<p>Copying on every loop would be ruinous, so keep data on the GPU across several loops:</p>' + code(`
#pragma omp target data map(tofrom: u[0:n]) \\
                        map(alloc: v[0:n])
{
  for (int t = 0; t < steps; t++) {
    // several target loops, no copying between
  }
}`) + '<p>You give up some control and often some speed compared with CUDA. In exchange you get code that still looks like the original, and can be converted one loop at a time.</p>',
  { more: ['OpenACC, and combining it all', '<p><strong>OpenACC</strong> is a similar set of directives aimed at accelerators from the start: <code>#pragma acc parallel loop</code>. It’s common in older scientific codes.</p><p>Big applications mix levels: <strong>MPI</strong> between machines, <strong>OpenMP</strong> across the CPU cores in each, and <strong>CUDA, HIP or offloading</strong> on the GPUs. This is often called “MPI + X”.</p>'] } ],
  links: [['OpenMP specifications', 'https://www.openmp.org/specifications/', 'The standard, reference cards and examples.'], ['OpenMP tutorial (Lawrence Livermore)', 'https://hpc-tutorials.llnl.gov/openmp/', 'Free and thorough, on CPU threading.'], wiki('OpenACC', 'The related directive standard.')],
  key: 'OpenMP adds parallelism through directives. Use reduction for sums, target to offload to a GPU, and target data to avoid repeated copies.',
  quiz: { q: 'What’s the difference between Open MPI and OpenMP?', a: ['Open MPI sends messages between processes, OpenMP splits loops over threads', 'They’re two names for one thing', 'OpenMP is the newer version of Open MPI'], why: 'One implements the message-passing standard for clusters. The other is a set of directives for shared memory and offloading.' } },
] };
