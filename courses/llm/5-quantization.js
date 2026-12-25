import { h, box, live, bars, seg, slider, draw, T, btn, row } from '../../js/kit.js';
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const gauss = (n, seed) => { const r = rnd(seed); return Array.from({ length: n }, () => (r() + r() + r() + r() - 2) / 2); };
const WS = gauss(26, 77), W32 = gauss(32, 41).map(x => x * .6);
// symmetric rounding to 2^(b-1)-1 steps each side of zero
const snap = (w, b, m = Math.max(...w.map(Math.abs))) => { const L = 2 ** (b - 1) - 1; return w.map(x => Math.round(x / m * L) / L * m); };
const err = (a, b) => a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0) / a.length;
const gb = x => x < 10 ? x.toFixed(1) : Math.round(x).toLocaleString('en');
const SIZES = [1, 3, 8, 14, 32, 70, 120, 400];

export default { id: 'quantization', title: 'Quantization', blurb: 'Same model, fewer bits, fits on your laptop', color: 'gold', lessons: [
{ id: 'bits', title: 'What a number costs', mins: 3, blocks: [
  "<p>Each parameter is a number, and numbers take up <strong>bits</strong>, tiny on/off switches. More bits means a more precise number and a bigger file.</p><p><strong>Quantization</strong> stores a model's numbers with fewer bits. That's the whole idea. The rest is about doing it without breaking the model.</p>",
  { title: 'Flip the switches', hint: 'This is an 8-bit whole number (INT8). The first switch counts as −128 and the rest add up.', try(r) {
    const v = [0, 0, 1, 0, 1, 0, 1, 0], P = [-128, 64, 32, 16, 8, 4, 2, 1], g = box(r, 'bits'), n = r.appendChild(h('p', { class: 'big-n', 'aria-live': 'polite' })), l = live(r);
    const go = () => { n.textContent = String(v.reduce((s, b, i) => s + b * P[i], 0)).replace('-', '−'); l.textContent = '8 switches give 256 different values, from −128 to 127. 4 switches give only 16.'; };
    P.forEach((p, i) => { const s = h('span', {}, String(v[i])), b = h('button', { type: 'button', 'aria-pressed': String(!!v[i]), 'aria-label': `Bit worth ${p}`, onclick: () => { v[i] ^= 1; s.textContent = v[i]; b.setAttribute('aria-pressed', String(!!v[i])); go(); } }, s, h('small', {}, String(p).replace('-', '−'))); g.append(b); }); go(); } },
  "<p>Common formats, and the size of one parameter:</p><ul><li><strong>FP32</strong>: 32 bits, 4 bytes. Very precise.</li><li><strong>FP16 / BF16</strong>: 16 bits, 2 bytes. The usual starting point for LLMs.</li><li><strong>INT8</strong>: 8 bits, 1 byte.</li><li><strong>INT4</strong>: 4 bits, half a byte. Popular for running models at home.</li></ul>",
  { say: 'Handy shortcut: at 8 bits, billions of parameters equals gigabytes. An 8B model is about 8 GB. Halve the bits, halve the size.' },
  { more: ['FP16 against BF16', '<p>Both use 16 bits but spend them differently. <strong>FP16</strong> has 5 bits for range and 10 for detail. <strong>BF16</strong> has 8 for range and 7 for detail, so it covers the same range as FP32 but more coarsely. Training tends to prefer BF16 because very large or tiny values don’t overflow or vanish so easily.</p>'] } ],
  key: 'Quantization stores each parameter in fewer bits. At 8 bits, a model needs about 1 GB per billion parameters.',
  quiz: { q: 'Roughly how big is an 8B model stored at 4 bits?', a: ['About 4 GB', 'About 8 GB', 'About 32 GB'], why: '4 bits is half a byte, so 8 billion × 0.5 bytes ≈ 4 GB.' } },

{ id: 'rounding', title: 'Snapping to a grid', mins: 4, blocks: [
  "<p>With only 4 bits you get 16 possible values. So every weight must <strong>snap to the nearest allowed one</strong>, like measuring your height with a ruler that only marks every 10 cm.</p>",
  { title: 'Coarsen the ruler', hint: 'Top: original weights. Bottom: where they land. The slant of each line is the rounding error.', try(r) {
    const paint = draw(r, 156, 'Weights snapping to a coarser grid'), b = bars(r), l = live(r), m = Math.max(...WS.map(Math.abs)), X = v => 170 + v / m * 156;
    const go = n => { const q = snap(WS, n), L = 2 ** (n - 1) - 1, e = err(WS, q) / m; paint((L < 40 ? Array.from({ length: 2 * L + 1 }, (_, i) => `<path class="sl" d="M${X((i - L) / L * m)} 116v16"/>`).join('') : '<path class="sl" d="M14 124h312"/>') + WS.map((w, i) => `<path class="st" style="stroke-width:1.5;opacity:.5" d="M${X(w)} 34L${X(q[i])} 124"/><circle class="fm" cx="${X(w)}" cy="34" r="4"/><circle class="f" cx="${X(q[i])}" cy="124" r="5"/>`).join('') + T(170, 16, 'original weights', 'text-anchor="middle" class="sm"') + T(170, 152, 'stored weights', 'text-anchor="middle" class="sm"'));
      b([['File size', n / 16, `${Math.round(n / 16 * 100)}%`], ['Avg. error', e * 4, (e * 100).toFixed(1) + '%', true]]); l.textContent = n >= 7 ? 'You can barely see a change, and the file is around half the size of 16-bit.' : n >= 4 ? 'Small errors everywhere, but the overall pattern survives. This is the sweet spot for many models.' : 'Now very different weights share the same value, and real information is lost.'; };
    slider(r, { label: 'Bits per weight', min: 2, max: 8, value: 4, on: go }); go(4); } },
  { who: 'dibot', say: 'All those errors, and the model still works?' },
  "<p>Surprisingly well. Each output adds up thousands of weights, and small random errors tend to cancel out. As a rule of thumb, 8-bit is nearly indistinguishable, good 4-bit loses a little, and below about 3 bits quality usually drops fast.</p>",
  "<p>To turn a stored value back into a usable weight, you keep one extra number called the <strong>scale</strong>:</p><p><code>weight ≈ stored integer × scale</code></p>",
  { more: ['A worked example', '<p>Say the largest weight is 0.70 and we use signed 4-bit values from −7 to 7. The scale is 0.70 ÷ 7 = 0.10.</p><p>A weight of 0.33 becomes 0.33 ÷ 0.10 = 3.3, which rounds to <strong>3</strong>. Reading it back gives 3 × 0.10 = <strong>0.30</strong>, so the error is 0.03.</p><p>Some schemes also store a <strong>zero-point</strong>, an offset that helps when the values aren’t centred on zero.</p>'] } ],
  key: 'Each weight is rounded to the nearest allowed value, and a shared scale turns it back into a real number.',
  quiz: { q: 'With scale 0.10, a weight is stored as the integer 5. What value does the model use?', a: ['0.50', '5.0', '0.05'], why: 'Weight ≈ stored integer × scale, so 5 × 0.10 = 0.50.' } },

{ id: 'fit', title: 'Will it fit?', mins: 2, blocks: [
  "<p>To run well, a model's weights should fit in fast memory: a graphics card's <strong>VRAM</strong>, or shared memory on many laptops and phones. This is where quantization changes what you can do at home.</p>",
  { title: 'Fit calculator', try(r) {
    let s = 2, b = 16; const n = r.appendChild(h('p', { class: 'big-n' })), p = bars(r); const l = live(r);
    const go = () => { const w = SIZES[s] * b / 8, t = w * 1.2; n.textContent = `${gb(w)} GB of weights`; p([['Phone, 4 GB free', 4], ['Laptop, 12 GB free', 12], ['24 GB graphics card', 24], ['Server, 4 × 80 GB', 320]].map(([a, c]) => [a, t / c, t <= c ? 'fits' : 'too big', t <= c])); l.textContent = `Allowing about 20% extra for the KV cache and working space, plan for ${gb(t)} GB. Bars show how full each device would be.`; };
    slider(r, { label: 'Model size', min: 0, max: SIZES.length - 1, value: s, fmt: i => SIZES[i] + 'B parameters', on: v => { s = v; go(); } }); seg(r, { label: 'Bits per weight', value: b, options: [[16, '16-bit'], [8, '8-bit'], [4, '4-bit']], on: v => { b = v; go(); } }); go(); } },
  { who: 'tagbot', say: 'I went from “needs a server” to “runs on my laptop” by changing one button?!' },
  "<p>Pretty much, and it's often <strong>faster</strong> too. Generating text mostly means hauling weights out of memory, and there's now less to haul.</p><p>If you download a home-use model, you'll see names like <code>Q4_K_M</code> or <code>Q8_0</code>. The number after Q is roughly the bits per weight.</p>",
  { more: ['A bigger model at 4 bits, or a smaller one at 16?', '<p>If both take the same memory, the bigger model at 4 bits usually wins. A 4-bit 32B model and a 16-bit 8B model both need around 16 GB, and the 32B one is generally more capable. Below 4 bits, that advantage starts to shrink.</p>'] } ],
  key: 'Weights in GB ≈ billions of parameters × bits ÷ 8. Add some room for the KV cache.',
  quiz: { q: 'A 70B model at 16-bit needs about 140 GB. What about at 4-bit?', a: ['About 35 GB', 'About 70 GB', 'About 14 GB'], why: 'Going from 16 bits to 4 divides the size by four: 140 ÷ 4 = 35 GB.' } },

{ id: 'smart', title: 'Smarter ways to round', mins: 4, blocks: [
  "<p>Simple rounding has an enemy: the <strong>outlier</strong>. One unusually large weight stretches the ruler, so all the normal weights get squashed into just a few marks.</p>",
  { title: 'Defeat the outlier', hint: '32 weights at 4 bits. Add an outlier, then try giving each group of 8 its own ruler.', try(r) {
    let o = 'no', g = 'one'; seg(r, { label: 'Outlier', value: o, options: [['no', 'Normal weights'], ['yes', 'Add an outlier']], on: v => { o = v; go(); } }); seg(r, { label: 'Scale', value: g, options: [['one', 'One ruler'], ['many', 'Ruler per group']], on: v => { g = v; go(); } });
    const paint = draw(r, 170, 'Original weights as outlines and quantized weights filled'), l = live(r);
    const go = () => { const w = [...W32]; if (o === 'yes') w[20] = 3; const q = g === 'one' ? snap(w, 4) : [0, 8, 16, 24].flatMap(i => snap(w.slice(i, i + 8), 4)); const y = v => Math.max(-78, Math.min(78, v * 88)), ok = w.map((_, i) => i).filter(i => i !== 20), e = err(ok.map(i => w[i]), ok.map(i => q[i])), kept = ok.filter(i => q[i] !== 0).length;
      paint(`<path class="sl" d="M4 84h332"/>` + (g === 'many' ? [1, 2, 3].map(i => `<path class="sl" stroke-dasharray="4 4" d="M${10 + i * 80} 4v160"/>`).join('') : '') + w.map((v, i) => { const a = y(v), b = y(q[i]), R = (t, c, ww, dx) => `<rect class="${c}" x="${12 + i * 10 + dx}" y="${84 - Math.max(t, 0)}" width="${ww}" height="${Math.abs(t)}" rx="1"/>`; return R(a, 'fl', 8, 0) + R(b, 'f', 4, 2); }).join('') + (o === 'yes' ? T(204, 16, 'outlier', 'text-anchor="end" class="sm"') : ''));
      l.innerHTML = `Average error on the normal weights: <strong>${e.toFixed(3)}</strong>. ` + (o === 'no' ? 'The filled bars (stored) track the pale bars (original) well.' : g === 'one' ? `Only ${kept} of 31 normal weights are still above or below zero. The outlier used up the whole ruler.` : 'The damage is contained in the outlier’s own group.'); }; go(); } },
  "<p>Real methods build on ideas like that:</p><ul><li><strong>Per-group scales</strong> give each small block of weights its own ruler. Nearly everyone does this.</li><li><strong>GPTQ</strong> rounds weights in order and adjusts the remaining ones to make up for each error.</li><li><strong>AWQ</strong> runs sample text to find the weights that matter most, and protects them.</li><li><strong>Quantization-aware training (QAT)</strong> trains the model while pretending to round, so it learns to cope.</li></ul>",
  { who: 'dibot', say: "And GGUF? I see that everywhere." },
  "<p>GGUF is a <strong>file format</strong>, not a rounding method. It's the container used by llama.cpp and apps built on it, and it can hold many different quantization types.</p>",
  { more: ['After training or during it?', '<p>GPTQ and AWQ are <strong>post-training quantization</strong>: take a finished model and shrink it in minutes or hours. QAT needs more training, so it costs more, but it can hold up better at very low bit counts.</p><p>The KV cache can be quantized as well, which helps with long conversations.</p>'] } ],
  key: 'Outliers wreck simple rounding. Good methods use many small rulers and protect the weights that matter most.',
  quiz: { q: 'Why does one huge weight hurt simple quantization?', a: ['It stretches the scale, so normal weights fall onto just a few values', 'It takes more bits to store than the others', 'It makes the model’s answers longer'], why: 'All weights in a group share one scale. A wide range with few steps leaves big gaps around the normal weights.' } },
] };
