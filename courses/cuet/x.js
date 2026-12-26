// Shared parts of the CUET course: past-question runner, small games and the timed mock.
import { h, box, live, btn, row, seg, draw, T, bars } from '../../js/kit.js';
import a from './q2022a.js'; import b from './q2022b.js'; import c from './q2023.js'; import d from './q2024.js'; import e from './q2025.js'; import f from './q2026.js';
export const UNITS = ['', 'Social concepts', 'Economic concepts', 'Political concepts', 'Psychological concepts', 'Environment', 'Legal concepts', 'Reform, movements, social work', 'Social change', 'Sustainable technology'];
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
export const PAPERS = { a, b, 23: c, 24: d, 25: e, 26: f };
export const ALL = Object.entries(PAPERS).flatMap(([p, x]) => x.q.map(([n, u, q, o, why]) => ({ id: `${p}:${n}`, p, y: x.y, n, u, q, o, why, key: x.key })));
const BY = Object.fromEntries(ALL.map(x => [x.id, x]));
const mix = L => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; };
export const tagOf = x => `${x.y}${x.p === 'a' ? ' (11 Sept)' : x.p === 'b' ? ' (12 Sept)' : ''} · Q${x.n} · Unit ${ROMAN[x.u]} · ${x.key === 'official' ? 'NTA final key' : 'worked answer'}`;
export const refs = (...R) => R.flatMap(r => { const [p, n] = r.split(':'); return n.trim().split(/\s+/).map(k => { const x = BY[`${p}:${k}`]; if (!x) throw Error('No past question ' + p + ':' + k); return x; }); });
const show = (w, x, on, picked) => {
  const order = mix(x.o.map((_, i) => i)), why = h('p', { class: 'live', 'aria-live': 'polite' });
  const bs = order.map(i => h('button', { type: 'button', class: 'opt', onclick: ev => { bs.forEach((y, j) => { y.disabled = true; if (!order[j]) y.classList.add('right'); }); if (i) ev.currentTarget.classList.add('wrong'); why.innerHTML = `<strong>${i ? 'Not quite.' : 'Right.'}</strong> ${x.why}`; on(!i); } }, x.o[i]));
  w.replaceChildren(h('p', { class: 'hint' }, tagOf(x)), h('p', {}, h('strong', {}, x.q)), ...bs, why);
};
// One question at a time, then a score and another go at the missed ones.
export function run(root, list, shuffle = true) {
  const w = box(root), r = row(root), n = h('span', { class: 'count', 'aria-live': 'polite' }), next = h('button', { type: 'button', class: 'btn main' }, 'Next'); r.append(n, next);
  let L, i, good, miss;
  const start = X => { L = shuffle ? mix(X) : X; i = good = 0; miss = []; step(); };
  const step = () => { next.hidden = false; next.textContent = 'Skip'; n.textContent = `${i + 1} of ${L.length}`; const x = L[i]; show(w, x, ok => { ok ? good++ : miss.push(x); next.textContent = i === L.length - 1 ? 'See score' : 'Next'; }); };
  next.onclick = () => { if (next.textContent === 'Skip') miss.push(L[i]); if (++i < L.length) return step(); end(); };
  const end = () => { next.hidden = true; n.textContent = ''; const m = miss; w.replaceChildren(h('p', { class: 'big-n' }, `${good} of ${L.length}`), h('p', {}, m.length ? 'Try the missed ones again until none are left.' : 'All right. Come back in a few days to check it stuck.')); const q = row(w); if (m.length) btn(q, `Redo ${m.length} missed`, () => start(m), 'main'); btn(q, 'Start over', () => start(list)); };
  start(list); return { start };
}
export const P = (...R) => { const L = refs(...R); return { title: L.length > 1 ? `Past questions: ${L.length}` : 'Past question', hint: 'Really asked in CUET PG, in our own words. Pick, then read why.', pyq: L, try: r => run(r, L) }; };
export const unitAll = u => ({ title: `Every Unit ${ROMAN[u]} question so far`, hint: `${ALL.filter(x => x.u === u).length} questions from 2022 to 2026, shuffled.`, try: r => run(r, ALL.filter(x => x.u === u)) });
// Tap the partner of each prompt.
export const match = (title, pairs, hint = 'Tap the partner of the word in bold.') => ({ title, hint, try(r) {
  const o = h('p', { class: 'big-n', style: 'font-size:22px' }), g = box(r, 'pads'), s = live(r); r.insertBefore(o, g); let L, i, bad;
  g.style.gridTemplateColumns = 'repeat(auto-fit,minmax(min(100%,130px),1fr))';
  const ask = () => { o.textContent = L[i][0]; };
  const go = () => { L = mix(pairs); i = bad = 0; s.textContent = ''; g.replaceChildren(...mix(pairs).map(p => h('button', { type: 'button', style: 'font-size:15px', onclick: ev => { const b = ev.currentTarget;
    if (p[1] !== L[i][1]) { bad++; s.innerHTML = `Not ${p[1]}: that is <strong>${p[0]}</strong>.`; return; }
    b.disabled = true; b.classList.add('hot'); s.innerHTML = `<strong>${L[i][0]}</strong>: ${L[i][1]}.${L[i][2] ? ' ' + L[i][2] : ''}`; if (++i < L.length) ask(); else { o.textContent = 'All matched'; s.append(` ${bad ? bad + ' slip' + (bad > 1 ? 's' : '') : 'No slips'}.`); const q = row(s); btn(q, 'Again', go); } } }, p[1]))); ask(); };
  go();
} });
// Tap events from earliest to latest.
export const order = (title, items, hint = 'Tap them from earliest to latest.') => ({ title, hint, try(r) {
  const g = box(r), ol = h('ol', { class: 'notes', style: 'padding-left:1.4em' }), s = live(r); r.insertBefore(ol, s); const D = items.map((x, i) => [...x, i]); let k;
  const go = () => { k = 0; ol.replaceChildren(); s.textContent = ''; g.replaceChildren(...mix(D).map(x => h('button', { type: 'button', class: 'opt', onclick: ev => { if (x.at(-1) !== k) { s.innerHTML = `Not yet. Something comes before <strong>${x[0]}</strong>.`; return; } ev.currentTarget.remove(); ol.append(h('li', { style: 'padding:8px 0' }, h('strong', {}, x[1]), ' ' + x[0])); s.textContent = ''; if (++k === D.length) { s.textContent = 'In order. '; btn(s, 'Again', go); } } }, x[0]))); };
  go();
} });
// Put each item in a bin.
export const sort = (title, bins, items, hint = 'Where does it belong?') => ({ title, hint, try(r) {
  const o = h('p', { class: 'paper' }), g = box(r, 'pads'), s = live(r); r.insertBefore(o, g); let L, i, good; g.style.gridTemplateColumns = 'repeat(auto-fit,minmax(min(100%,120px),1fr))';
  const ask = () => { o.innerHTML = `<strong>${L[i][0]}</strong>`; };
  const go = () => { L = mix(items); i = good = 0; s.textContent = `1 of ${L.length}`; g.hidden = false; ask(); };
  bins.forEach((b, k) => g.append(h('button', { type: 'button', style: 'font-size:15px', onclick: () => { const x = L[i], ok = x[1] === k; good += ok; const t = `${ok ? 'Yes' : 'No'}: “${x[0]}” is <strong>${bins[x[1]]}</strong>.${x[2] ? ' ' + x[2] : ''}`; if (++i < L.length) { ask(); s.innerHTML = t; } else { g.hidden = true; o.innerHTML = `<strong>${good} of ${L.length}</strong>`; s.innerHTML = t + ' '; btn(s, 'Again', go); } } }, b)));
  go();
} });
// A deck of cards that turn over.
export const cards = (title, L, hint = 'Say the answer first, then turn the card.') => ({ title, hint, try(r) {
  const p = h('button', { type: 'button', class: 'paper', style: 'display:block;width:100%;border:0;min-height:120px;text-align:center;font-size:18px', 'aria-live': 'polite' }), q = row(r); r.insertBefore(p, q); let D = mix(L), i = 0, up = false;
  const n = h('span', { class: 'count' }), paint = () => { p.innerHTML = up ? `<small>${D[i][0]}</small><br><strong>${D[i][1]}</strong>` : `<strong>${D[i][0]}</strong>`; n.textContent = `${i + 1} of ${D.length}`; };
  p.onclick = () => { up = !up; paint(); }; btn(q, 'Turn', () => { up = !up; paint(); }); q.append(n); btn(q, 'Next', () => { up = false; if (++i === D.length) { D = mix(L); i = 0; } paint(); }, 'main'); paint();
} });
// Buttons that swap a drawing and its caption: [button, svg, caption]
export const views = (title, H, label, L, hint = 'Tap through them.') => ({ title, hint, try(r) { const go = i => { d(L[i][1]); o.innerHTML = L[i][2]; }; seg(r, { label, options: L.map((x, i) => [i, x[0]]), value: 0, on: go }); const d = draw(r, H, label), o = live(r); go(0); } });
export const tb = (head, ...rows) => `<div class="tw" tabindex="0"><table><tr>${head.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(R => `<tr>${R.map((x, i) => `<td>${i ? x : `<strong>${x}</strong>`}</td>`).join('')}</tr>`).join('')}</table></div>`;
export const ul = (...L) => `<ul>${L.map(x => `<li>${x}</li>`).join('')}</ul>`;
// How many questions each unit has had.
export function weight(r) {
  let y = 'all'; const o = live(r), go = v => { y = v; const L = ALL.filter(x => x.p !== '25' && (v === 'all' || String(x.y) === v)), n = UNITS.map((_, u) => L.filter(x => x.u === u).length), top = Math.max(...n); d(n.slice(1).map((k, i) => [`${ROMAN[i + 1]} ${UNITS[i + 1].split(/[ ,]/)[0]}`, k / top, `${Math.round(k / L.length * 75)}`, k === top])); o.innerHTML = `Share of a 75-question paper, from <strong>${L.length}</strong> real questions.`; };
  seg(r, { label: 'Year', options: [['all', 'All'], ['2022', '2022'], ['2023', '2023'], ['2024', '2024'], ['2026', '2026']], value: 'all', on: go }); const d = bars(r); r.append(o); go('all');
}
// Browse by paper or unit.
export function browse(r) {
  let p = '26', u = 0; const s = h('select', { class: 'txt', 'aria-label': 'Unit', onchange: () => { u = +s.value; go(); } }, h('option', { value: 0 }, 'All units'), UNITS.slice(1).map((t, i) => h('option', { value: i + 1 }, `Unit ${ROMAN[i + 1]}: ${t}`)));
  seg(r, { label: 'Paper', options: [['26', '2026'], ['25', '2025'], ['24', '2024'], ['23', '2023'], ['b', '2022 (2)'], ['a', '2022 (1)'], ['*', 'All']], value: p, on: v => { p = v; go(); } }); r.append(s); const w = box(r);
  const go = () => { w.replaceChildren(); const L = ALL.filter(x => (p === '*' || x.p === p) && (!u || x.u === u)); if (!L.length) return w.append(h('p', {}, 'No questions from this unit in this paper.')); run(w, L, false); }; go();
}
// The whole paper against the clock: +4 right, −1 wrong, 0 blank.
const KEY = 'mt.cuetmock';
export function mock(r) {
  const w = box(r); let S, tick; const save = () => { try { localStorage[KEY] = JSON.stringify(S); } catch {} };
  const mm = t => `${Math.max(0, t / 60 | 0)}:${String(Math.max(0, Math.floor(t % 60))).padStart(2, '0')}`;
  const home = () => { clearInterval(tick); w.replaceChildren(h('p', {}, '75 questions, 90 minutes. You can leave and come back: the clock keeps running, as in the hall.')); const q = row(w);
    [['mix', 'Mixed paper'], ['26', '2026 paper'], ['24', '2024 paper'], ['23', '2023 paper'], ['b', '2022 second'], ['a', '2022 first']].forEach(([k, t], i) => btn(q, t, () => begin(k), i ? '' : 'main')); btn(q, 'Short: 15 in 18 min', () => begin('short')); };
  const begin = k => { let L; if (k === 'mix' || k === 'short') { const N = k === 'mix' ? 75 : 15; const seen = new Set(); L = mix(ALL).filter(x => !seen.has(x.q) && seen.add(x.q)).slice(0, N); } else L = ALL.filter(x => x.p === k); S = { q: L.map(x => [x.id, mix([0, 1, 2, 3])]), a: {}, m: {}, i: 0, end: Date.now() + (k === 'short' ? 18 : 90) * 6e4 }; save(); paper(); };
  const paper = () => { clearInterval(tick); const clock = h('strong', { role: 'timer' }), top = h('div', { class: 'row' }, clock, h('span', { class: 'count' })), body = box(w), q = h('div', { class: 'row' }), pal = h('div', { class: 'chips' }); w.replaceChildren(top, body, q, h('details', { class: 'more' }, h('summary', {}, 'All questions'), pal));
    const go = i => { S.i = Math.max(0, Math.min(S.q.length - 1, i)); save(); draw1(); w.scrollIntoView({ block: 'start' }); };
    const back = btn(q, 'Back', () => go(S.i - 1)), mark = btn(q, 'Mark', () => { S.m[S.i] = !S.m[S.i]; save(); draw1(); }), next = btn(q, 'Next', () => go(S.i + 1), 'main'), hand = btn(q, 'Submit', () => { if (hand.dataset.sure) return finish(); hand.dataset.sure = 1; hand.textContent = 'Tap again to submit'; setTimeout(() => { delete hand.dataset.sure; hand.textContent = 'Submit'; }, 4e3); });
    const draw1 = () => { const [id, ord] = S.q[S.i], x = BY[id]; top.lastChild.textContent = `${S.i + 1} of ${S.q.length} · ${Object.keys(S.a).length} answered`; body.replaceChildren(h('p', {}, h('strong', {}, x.q)), ...ord.map(k => { const on = S.a[S.i] === k; return h('button', { type: 'button', class: 'opt', 'aria-pressed': String(on), style: on ? 'border-color:var(--c);box-shadow:inset 0 0 0 2px var(--c)' : '', onclick: () => { on ? delete S.a[S.i] : S.a[S.i] = k; save(); draw1(); } }, x.o[k]); })); back.disabled = !S.i; next.disabled = S.i === S.q.length - 1; mark.textContent = S.m[S.i] ? 'Marked ★' : 'Mark'; pal.replaceChildren(...S.q.map((_, i) => h('button', { type: 'button', class: 'chip' + (S.a[i] != null ? ' hot' : ''), 'aria-label': `Question ${i + 1}${S.a[i] != null ? ', answered' : ''}${S.m[i] ? ', marked' : ''}`, onclick: () => go(i) }, `${i + 1}${S.m[i] ? '★' : ''}`))); };
    const sec = () => { if (!w.isConnected) return clearInterval(tick); const t = (S.end - Date.now()) / 1e3; clock.textContent = mm(t); if (t <= 0) finish(); }; draw1(); clock.textContent = mm((S.end - Date.now()) / 1e3); tick = setInterval(sec, 500); };
  const finish = () => { clearInterval(tick); const R = S.q.map(([id], i) => ({ x: BY[id], a: S.a[i] })), good = R.filter(z => z.a === 0).length, bad = R.filter(z => z.a > 0).length, blank = R.length - good - bad; try { localStorage.removeItem(KEY); } catch {}
    w.replaceChildren(h('p', { class: 'big-n' }, `${good * 4 - bad} of ${R.length * 4}`), h('p', {}, `${good} right (+${good * 4}), ${bad} wrong (−${bad}), ${blank} blank.`)); const B = bars(w); B(UNITS.slice(1).map((t, i) => { const U = R.filter(z => z.x.u === i + 1), g = U.filter(z => z.a === 0).length; return [`${ROMAN[i + 1]} ${t.split(/[ ,]/)[0]}`, U.length ? g / U.length : 0, U.length ? `${g}/${U.length}` : 'none']; }));
    const m = R.filter(z => z.a !== 0).map(z => z.x), q = row(w), v = box(w); if (m.length) btn(q, `Review ${m.length} missed`, () => { v.replaceChildren(); run(v, m, false); }, 'main'); btn(q, 'New paper', home); };
  try { S = JSON.parse(localStorage[KEY] || 'null'); if (S && !S.q.every(z => BY[z[0]])) S = null; } catch { S = null; }
  if (S && S.end > Date.now()) paper(); else if (S) finish(); else home();
}
// Small drawing helpers
export const mid = (x, y, s, a = '') => T(x, y, s, `text-anchor="middle" ${a}`);
export const chainV = (L, on = -1) => L.map(([t, s], i) => `<g class="node ${i === on ? 'on' : ''}"><rect x="40" y="${6 + i * 56}" width="260" height="42" rx="9"/>${mid(170, (s ? 24 : 32) + i * 56, t)}${s ? mid(170, 40 + i * 56, s, i === on ? '' : 'class="sm"') : ''}</g>${i < L.length - 1 ? `<path class="arrow" d="M170 ${49 + i * 56}v11" marker-end="url(#ar)"/>` : ''}`).join('');
export const pyramid = (L, on = -1) => { const n = L.length, H = 220 / n; return L.map((t, i) => { const y = 6 + i * H, a = 24 + i * (146 - 24) / (n - 1), z = 24 + (i + 1) * (146 - 24) / (n - 1); return `<path d="M${170 - a} ${y}H${170 + a}L${170 + Math.min(z, 168)} ${y + H - 4}H${170 - Math.min(z, 168)}z" class="${i === on ? 'f' : 'fl'}"/>${mid(170, y + H / 2 + 3, t, i === on ? 'style="fill:var(--on);font-weight:700"' : '')}`; }).join(''); };
// Sources used again and again
export const SYL = ['CUET PG 2027 syllabus, Social Work HUQP21 (NTA)', 'https://nta.gov.in/uploads/CUET_PG_2027_Syllabus_HUQP_21_a6ad55b2f8.pdf', 'The official topic list this course follows'];
export const NCERT = (why, t = 'NCERT textbooks') => [t, 'https://ncert.nic.in/textbook.php', why];
export const COI = why => ['Constitution of India (Legislative Department)', 'https://legislative.gov.in/constitution-of-india/', why];
export const CODE = why => ['India Code', 'https://www.indiacode.nic.in/', why];
