import { h, box, live, bars, btn, row, seg, slider, softmax, pick, draw, T, clamp } from '../../js/kit.js';
import { metabotFace } from '../../js/cast.js';

const NOUNS = [['robot', .4], ['cat', .35], ['battery', .25]];
const NEXT = { the: [['door', .42], ['box', .27], ['fridge', .19], ['portal', .12]], opening: [['and', .55], ['slowly', .3], ['.', .15]], slowly: [['and', .6], ['.', .4]], and: [['found', .5], ['smiled', .3], ['fell', .2]], found: [['a', .7], ['nothing', .3]], a: [['tiny', .45], ['sleeping', .35], ['golden', .2]], tiny: NOUNS, sleeping: NOUNS, golden: NOUNS, end: [['.', .7], ['and', .3]] };
const after = w => NEXT[w] || (['door', 'box', 'fridge', 'portal'].includes(w) ? NEXT.opening : NEXT.end);

const VOCAB = 'the and ing er un believ able straw berry robot meta bot learn token ization iz ation is are was in on of to a i you it that my with for not hello world how what why do does play ed ly s es re pre dis tion ment ness ful less qu ant um comput ation al act model lang uage large hap py good morn night cat dog red blue one two three love like eat pizza code program class func return print import data train smart small big think brain'.split(' ');
const cut = s => { const out = []; for (const w of s.match(/ ?[^\s]+|\s+/g) || []) { let i = 0; const lo = w.toLowerCase();
  while (i < w.length) { const sp = w[i] === ' ' && i + 1 < w.length ? 1 : 0; let n = 1;
    for (let k = Math.min(12, w.length - i - sp); k > 1; k--) if (VOCAB.includes(lo.substr(i + sp, k))) { n = k; break; }
    out.push(w.substr(i, sp + n)); i += sp + n; } } return out; };
const idOf = t => { let x = 7; for (const c of t) x = (x * 31 + c.codePointAt(0)) % 9973; return x + 100; };

const DAYS = [['Monday', .9, .2, 1], ['Tuesday', .1, .9, 0], ['Wednesday', .8, .7, 1], ['Thursday', .2, .1, 0]];

const W = ['I', 'am', 'Metabot', '.', 'hungry', 'flying', 'a', 'robot', 'banana'];
const Z = { I: { am: 4, 'a': .5, robot: .3 }, am: { Metabot: 3, hungry: 2.1, a: 1.9, flying: 1.2, banana: -.5 }, Metabot: { '.': 3, am: .8, flying: .7 }, '.': { I: 3.5, a: 1.2, Metabot: 1 }, hungry: { '.': 3, robot: 1 }, flying: { '.': 2.4, robot: 1.4, banana: 1 }, a: { robot: 2.6, banana: 1.6, hungry: 1.3, flying: 1 }, robot: { '.': 3, am: .5 }, banana: { '.': 2.6, robot: 1 } };

export default { id: 'next-word', title: 'The next-word machine', blurb: 'What an LLM really does, one token at a time', color: 'blue', lessons: [
{ id: 'predict', title: 'It only guesses the next word', mins: 3, blocks: [
  "<p>A large language model (LLM) is a program that does one job: given some text, <strong>estimate what comes next</strong>. It doesn't write a paragraph in one go. It guesses a word, sticks it on the end, reads everything again, and guesses the next one.</p><p>Every essay, joke and block of code you've seen from a chatbot came out of that loop.</p>",
  { title: 'You be the dice', hint: 'The bars are the model’s guesses. Tap one to add it, then watch the guesses change.', try(r) {
    const p = box(r, 'paper'), opts = box(r), rr = row(r); let s;
    const draw = () => { p.textContent = s.join(' ').replace(/ \./g, '.'); const last = s.at(-1); opts.replaceChildren();
      if (last === '.' || s.length > 16) { opts.append(h('p', {}, `The loop ran ${s.length - 3} times to finish that sentence.`)); return; }
      after(last).forEach(([w, q]) => { const b = h('button', { type: 'button', class: 'opt', onclick: () => { s.push(w); draw(); } }, h('strong', {}, w), ` · ${Math.round(q * 100)}%`); b.style.background = `linear-gradient(to right,var(--pan2) ${q * 100}%,var(--bg) 0)`; opts.append(b); }); };
    const reset = () => { s = ['Metabot', 'opened', 'the']; draw(); };
    btn(rr, 'Pick for me', () => { const o = after(s.at(-1)); if (s.at(-1) !== '.' && s.length <= 16) { s.push(o[pick(o.map(x => x[1]))][0]); draw(); } }, 'main'); btn(rr, 'Start over', reset); reset(); } },
  { who: 'tagbot', say: "So you're basically the autocomplete on my phone?" },
  "<p>Same job, wildly different skill. To guess the next word <em>well</em>, you need a lot more than spelling. Think about finishing these:</p><ul><li>“The capital of Japan is …” needs a fact.</li><li>“17 + 25 = …” needs arithmetic.</li><li>“She slammed the door because she was …” needs some sense of people.</li></ul><p>Nobody programs those skills in. They get pushed into the model because they make its guesses better.</p>",
  { more: ['The formal version', '<p>An LLM computes <code>P(next token | all previous tokens)</code>: a probability for every entry in its vocabulary. Feeding each output back in as input is called <strong>autoregressive generation</strong>.</p>'] } ],
  key: 'An LLM outputs probabilities for the next piece of text. Writing is just that guess, repeated in a loop.',
  quiz: { q: 'You ask a chatbot for a 200-word story. What does the model compute at each step?', a: ['Probabilities for the next token, given all the text so far', 'The whole story at once, then prints it slowly', 'The closest matching story in a database'], why: 'The word-by-word typing effect is real: each token depends on the ones before it, so they come out in sequence.' } },

{ id: 'tokens', title: 'Tokens: how text gets chopped', mins: 3, blocks: [
  "<p>A model can't read letters. It works on numbers, so text is first cut into chunks called <strong>tokens</strong>, and each chunk has an ID in a fixed list.</p><p>Common words are usually a single token. Rare words get split into pieces, like building an odd shape out of standard Lego.</p>",
  { title: 'Chop something up', hint: 'Type anything. This is a toy tokenizer with about 100 chunks, so it splits more than a real one, whose list usually has tens or hundreds of thousands.', try(r) {
    const i = h('input', { class: 'txt', value: 'unbelievable strawberry robot', 'aria-label': 'Text to tokenize', autocomplete: 'off', maxlength: 80 }); r.append(i); const c = box(r, 'chips'), l = live(r);
    const go = () => { const t = cut(i.value); c.replaceChildren(...t.map(x => h('span', { class: 'chip' }, x.replace(/ /g, '␣'), h('small', {}, idOf(x))))); l.textContent = `${i.value.length} characters became ${t.length} tokens. The model only sees the small numbers.`; };
    i.addEventListener('input', go); const q = row(r); ['the robot is learning', 'tokenization', 'zxqwv'].forEach(w => btn(q, w, () => { i.value = w; go(); })); go(); } },
  "<p>Notice that the space <code>␣</code> belongs to the token after it. So “robot” and “␣robot” can be two different entries.</p>",
  { say: "That's why I struggle to count the r's in strawberry! I see “straw” and “berry”, not ten letters.", mood: 'shock' },
  "<p>Exactly. Tokens explain several odd things about chatbots:</p><ul><li><strong>Spelling is hard.</strong> Letters are hidden inside chunks.</li><li><strong>Pricing and limits are in tokens.</strong> In English, one token is about four characters, or three-quarters of a word.</li><li><strong>Some languages cost more.</strong> Text that was rare in the tokenizer’s data gets split into more pieces.</li></ul>",
  { more: ['How the list of chunks is made', '<p>The usual method is <strong>byte-pair encoding</strong> (BPE). Start with single bytes. Find the pair that appears together most often, glue it into a new token, and repeat until the list is as big as you want. Frequent words end up whole and rare ones stay in parts.</p>'] } ],
  key: 'Text is cut into tokens, each with an ID number. The model never sees letters, only those IDs.',
  quiz: { q: 'Why might an LLM miscount the letters in a word?', a: ['It receives chunks with ID numbers, not individual letters', 'It was never shown that word', 'Counting is blocked for safety'], why: 'The letters are hidden inside tokens. Models can memorise or work out spellings, but they never see them directly.' } },

{ id: 'parameters', title: 'Parameters: billions of tiny knobs', mins: 4, blocks: [
  "<p>When people say “a 7B model”, they mean it has <strong>7 billion parameters</strong>. A parameter (or <em>weight</em>) is one number inside the model, and you can think of it as a knob.</p><p>Each knob decides how strongly one signal affects another. Alone it means nothing. Set together, they make the model behave.</p>",
  { title: 'Train a two-knob brain', hint: 'This one decides whether Metabot takes an umbrella. Turn both knobs until all four days are right.', try(r) {
    let a = .5, b = 1.5; const c = box(r, 'chips'), l = live(r);
    const go = () => { let ok = 0; c.replaceChildren(...DAYS.map(([d, x, y, w]) => { const s = a * x + b * y - 1, u = s > 0, g = u === !!w; ok += g; return h('span', { class: 'chip' + (g ? ' hot' : ''), style: 'flex:1 1 44%' }, `${g ? '✓' : '✗'} ${d}`, h('small', {}, `cloud ${x}, wind ${y}`), h('small', {}, `${u ? 'takes it' : 'leaves it'}, should ${w ? 'take' : 'leave'}`)); }));
      l.innerHTML = ok === 4 ? '<strong>All four right.</strong> You just trained a neuron: clouds matter, wind mostly doesn’t.' : `${ok} of 4 right. Which knob should matter more for rain?`; };
    slider(r, { label: 'How much clouds matter', min: 0, max: 3, step: .1, value: a, fmt: v => v.toFixed(1), on: v => { a = v; go(); } }); slider(r, { label: 'How much wind matters', min: 0, max: 3, step: .1, value: b, fmt: v => v.toFixed(1), on: v => { b = v; go(); } }); go(); } },
  "<p>You did <code>clouds × knob₁ + wind × knob₂</code> and checked whether it passed a threshold. That's an artificial neuron. An LLM is the same idea with billions of knobs, and an algorithm turns them instead of your thumb.</p>",
  { who: 'tagbot', say: "So where's the file with all the facts in it?" },
  "<p>There isn't one. A downloaded model is mostly a giant list of numbers plus a small amount of code to run them. “Paris is in France” isn't stored in a row somewhere. It's smeared across many knobs, which is why facts can come out slightly wrong.</p>",
  { more: ['Is bigger always better?', '<p>More parameters give a model more capacity, but training data and method matter just as much. A well-trained small model can beat a badly trained large one. Size also costs memory and speed, which is why chapters 5 and 6 exist.</p>'] } ],
  key: 'Parameters are the learned numbers inside a model. Knowledge is spread across them, not stored as a list of facts.',
  quiz: { q: 'What does the “8B” in a model’s name usually mean?', a: ['It has about 8 billion learned numbers', 'It was trained on 8 billion words', 'It needs 8 GB of storage'], why: 'B counts parameters. The file size depends on how many bits each one uses, as you’ll see in the quantization chapter.' } },

{ id: 'temperature', title: 'Temperature: the chaos dial', mins: 4, blocks: [
  "<p>The model gives you probabilities, but something still has to choose. Always taking the top word is safe and can be dull. Rolling dice gives variety, and sometimes nonsense.</p><p><strong>Temperature</strong> sets how adventurous that dice roll is.</p>",
  { title: 'Fix a stuck Metabot', hint: 'Set the temperature low, tap Speak, and see what happens. Then give him a smack.', try(r) {
    let temp = .1; const top = h('div', { class: 'say', html: metabotFace('happy') }), sp = h('p', {}, 'I am…'); top.append(sp); r.append(top);
    r.append(h('p', { class: 'hint' }, 'After “I am”, the next word is:')); const paint = bars(r), l = live(r);
    const P = (w, t) => { const o = Object.entries(Z[w]); const p = t < .05 ? o.map((_, i) => +(i === o.reduce((m, x, j) => x[1] > o[m][1] ? j : m, 0))) : softmax(o.map(x => x[1]), t); return [o.map(x => x[0]), p]; };
    const show = () => { const [w, p] = P('am', temp), m = Math.max(...p); paint(w.map((x, i) => [x, p[i], null, p[i] === m])); };
    const s = slider(r, { label: 'Temperature', min: 0, max: 2, step: .1, value: temp, fmt: v => v.toFixed(1), on: v => { temp = v; show(); } }), q = row(r);
    const speak = () => { const o = ['I']; while (o.length < 16) { const [w, p] = P(o.at(-1), temp); o.push(w[pick(p)]); } const t = o.join(' ').replace(/ \./g, '.'), loop = (t.match(/I am Metabot\./g) || []).length > 2; sp.textContent = t; top.querySelector('svg').outerHTML = metabotFace(loop ? 'dizzy' : 'happy'); l.textContent = loop ? 'He’s stuck in a loop: the safest word leads straight back to the same sentence.' : temp > 1.4 ? 'Lively, but falling apart. Unlikely words now get picked a lot.' : 'Some variety and still mostly sensible.'; };
    btn(q, 'Speak', speak, 'main'); btn(q, 'Smack him', () => { s.set(.9); speak(); const f = top.querySelector('svg'); f.classList.add('smack'); }); show(); } },
  "<p>Repetition loops like that are a real problem when a model always takes its top choice. A bit of randomness knocks it out.</p><ul><li><strong>Near 0:</strong> almost always the top word. Good for extracting data and for code.</li><li><strong>Around 0.7 to 1:</strong> natural and varied. Good for chat and writing.</li><li><strong>Well above 1:</strong> the odds flatten out and it starts to ramble.</li></ul>",
  { more: ['What the dial does to the numbers', '<p>The model really outputs a raw score for each token, called a <strong>logit</strong>. A function called <strong>softmax</strong> turns scores into probabilities, and temperature divides the scores first: <code>softmax(scores / T)</code>. A small T stretches the gaps between scores, and a large T squashes them.</p><p>You’ll also meet <strong>top-p</strong>: keep only the likeliest tokens that together reach, say, 90%, and roll the dice among those.</p>'] } ],
  key: 'Temperature reshapes the odds before the dice roll: low is focused and repeatable, high is varied and riskier.',
  quiz: { q: 'You want a model to pull dates out of invoices the same way each time. Which temperature?', a: ['Close to 0', 'About 1', 'As high as possible'], why: 'You want the most likely answer, not a creative one. Low temperature doesn’t make it correct, only consistent.' } },
] };
