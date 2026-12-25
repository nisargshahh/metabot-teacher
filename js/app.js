import { h, clamp } from './kit.js';
import { stop } from './sound.js';
import { scene, faces, metabotFace } from './cast.js';

const $ = s => document.querySelector(s), view = $('#view'), root = document.documentElement;
const CACHE = 'metabot-teacher', DAY = 864e5, GAPS = [0, 1, 3, 7, 16, 35]; // days until a card returns
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('mt.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mt.' + k, JSON.stringify(v)); } catch { /* storage blocked: progress lasts this visit only */ } },
};
let done = store.get('done', {}), cards = store.get('cards', {}), courses = [], place = null, turn = 0;
const midnight = (d = 0) => { const t = new Date(); t.setHours(0, 0, 0, 0); return t.getTime() + d * DAY; };
const key = (c, ch, l) => `${c.id}/${ch.id}/${l.id}`;
const all = () => courses.flatMap(c => c.chapters.flatMap(ch => ch.lessons.map(l => ({ c, ch, l, k: key(c, ch, l) }))));
const due = () => all().filter(x => cards[x.k] && cards[x.k].due <= Date.now());

// ---------- theme
const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
function setTheme(t) { if (t) root.dataset.theme = t; else delete root.dataset.theme; store.set('theme', t); paintBar(); }
function paintBar() { $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--sky1').trim(); }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintBar);

// ---------- content
async function load() {
  courses = await (await fetch('courses/outline.json')).json(); // titles only, made by tools/release.mjs
  const ids = courses.flatMap(c => c.chapters.map(ch => c.id + '/' + ch.id)), seen = store.get('seen', null);
  if (!seen) store.set('seen', ids);
}
// Fetches a chapter's lessons the first time one of them is opened.
const full = async (c, ch) => {
  if (ch.full) return;
  const m = (await import(`../courses/${c.id}/${ch.file}`)).default;
  ch.lessons.forEach(l => Object.assign(l, m.lessons.find(x => x.id === l.id))); ch.full = true;
};
const sorry = (e, ch) => { console.error(e); return h('div', { class: 'page' }, h('p', { class: 'warn' }, `“${ch.title}” could not be opened. Try "Check for new chapters" in Settings, or close and reopen the app.`), h('a', { class: 'btn', href: '#/' }, 'Back to chapters')); };
const known = c => store.get('seen', []).some(s => s.startsWith(c.id + '/')); // has this course ever been opened?
const isNew = (c, ch) => known(c) && !store.get('seen', []).includes(c.id + '/' + ch.id);
const meet = c => { if (!known(c)) store.set('seen', [...store.get('seen', []), ...c.chapters.map(ch => c.id + '/' + ch.id)]); };
const see = (c, ch) => { if (isNew(c, ch)) store.set('seen', [...store.get('seen', []), c.id + '/' + ch.id]); };

// ---------- screens
function ring(p) { return `<svg class="ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><circle cx="24" cy="24" r="20" pathLength="100" stroke-dasharray="${p * 100} 100" ${p ? '' : 'opacity="0"'}/></svg>`; }
function home() {
  const c = courses.find(x => x.id === store.get('course', '')) || courses[0]; meet(c);
  const xs = all().filter(x => x.c === c), next = xs.find(x => !done[x.k]), n = xs.filter(x => done[x.k]).length;
  const hero = h('header', { class: 'hero', html: scene() });
  hero.append(h('button', { class: 'sun', type: 'button', 'aria-label': 'Switch between light and dark mode', onclick: () => setTheme(isDark() ? 'light' : 'dark') }));
  const page = h('div', { class: 'page home' });
  page.append(h('div', { class: 'courses', role: 'group', 'aria-label': 'Courses' }, courses.map(x => { const t = x.chapters.flatMap(ch => ch.lessons.map(l => key(x, ch, l))), d = t.filter(k => done[k]).length;
    return h('button', { type: 'button', style: `--c:var(--${x.color})`, 'aria-pressed': String(x === c), onclick: () => { store.set('course', x.id); home(); } }, h('span', { html: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${x.icon}"/></svg>` }), h('strong', {}, x.title), h('small', {}, known(x) ? `${d} of ${t.length}` : 'New')); })));
  page.append(h('div', { class: 'start', style: `--c:var(--${c.color})` },
    h('h1', {}, next ? (n ? 'Pick up where you left off' : c.hello) : 'You finished this course!'),
    next ? h('a', { class: 'btn main big', href: '#/l/' + next.k }, h('span', {}, next.l.title), h('small', {}, `${next.ch.title} · ${next.l.mins} min`)) : h('p', {}, 'Keep it fresh in Review, or check for new chapters in Settings.')));
  {
    const cn = c.chapters.flatMap(ch => ch.lessons.filter(l => done[key(c, ch, l)])).length, ct = c.chapters.flatMap(ch => ch.lessons).length;
    page.append(h('div', { class: 'ctitle' }, h('h2', {}, 'Chapters'), h('span', {}, `${cn} of ${ct} lessons`)));
    const list = h('ol', { class: 'chapters' });
    c.chapters.forEach((ch, i) => {
      const d = ch.lessons.filter(l => done[key(c, ch, l)]).length, open = (next && next.ch === ch) || (place?.c === c && place.open.includes(ch.id));
      const det = h('details', { style: `--c:var(--${ch.color})`, 'data-ch': ch.id, open, ontoggle: () => { if (det.open) see(c, ch); } },
        h('summary', {}, h('span', { class: 'num', html: ring(d / ch.lessons.length) + `<b>${d === ch.lessons.length ? '✓' : i + 1}</b>` }),
          h('span', { class: 'ct' }, h('strong', {}, ch.title), h('small', {}, ch.blurb)), isNew(c, ch) ? h('em', {}, 'New') : null),
        h('ul', {}, ch.lessons.map(l => h('li', {}, h('a', { href: '#/l/' + key(c, ch, l), class: done[key(c, ch, l)] ? 'done' : '' }, h('span', {}, l.title), h('small', {}, done[key(c, ch, l)] ? 'Done' : `${l.mins} min`))))));
      list.append(h('li', {}, det));
    });
    page.append(list);
  }
  view.replaceChildren(hero, page);
  if (place?.c !== c) place = null;
}

function quiz(x, onAnswer) {
  const q = x.l.quiz, order = q.a.map((_, i) => i).sort(() => Math.random() - .5);
  const out = h('div', { class: 'why', 'aria-live': 'polite' }), el = h('section', { class: 'quiz' }, h('h3', {}, q.q));
  const bs = order.map(i => h('button', { type: 'button', class: 'opt', onclick: e => {
    const ok = i === 0; bs.forEach((b, j) => { b.disabled = true; if (order[j] === 0) b.classList.add('right'); });
    if (!ok) e.currentTarget.classList.add('wrong');
    out.innerHTML = metabotFace(ok ? 'happy' : 'dizzy') + `<p><strong>${ok ? 'Exactly.' : 'Not quite.'}</strong> ${q.why}</p>`;
    onAnswer(ok);
  } }, q.a[i]));
  el.append(...bs, out); return el;
}
function grade(k, ok) {
  const b = ok ? Math.min((cards[k]?.box ?? 0) + 1, GAPS.length - 1) : 0;
  cards[k] = { box: b, due: ok ? midnight(GAPS[b]) : midnight(1) }; store.set('cards', cards); badge();
}
function badge() { const n = due().length, b = $('#due'); b.hidden = !n; b.textContent = n; b.setAttribute('aria-label', `${n} due`); }

async function lesson(k) {
  const cid = k.split('/')[0], xs = all().filter(x => x.c.id === cid), i = xs.findIndex(x => x.k === k); if (i < 0) return location.replace('#/');
  const x = xs[i], t = turn;
  try { await full(x.c, x.ch); } catch (e) { return t === turn && view.replaceChildren(sorry(e, x.ch)); }
  if (t !== turn) return; // moved on while it loaded
  store.set('course', cid); meet(x.c);
  const { ch, l } = x, next = xs[i + 1], n = ch.lessons.indexOf(l); see(x.c, ch);
  const bar = h('i'), art = h('article', { class: 'lesson', style: `--c:var(--${ch.color})` });
  art.append(h('header', { class: 'top' }, h('a', { href: '#/', class: 'back', 'aria-label': 'Back to chapters', html: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>' }), h('span', {}, `${ch.title} · ${n + 1} of ${ch.lessons.length}`), bar));
  const body = h('div', { class: 'body' }, h('h1', {}, l.title)); art.append(body);
  l.blocks.forEach(b => {
    if (typeof b === 'string') return body.append(h('div', { class: 'p', html: b }));
    if (b.say) return body.append(h('div', { class: 'say', html: faces[b.who || 'metabot'](b.mood) + `<p>${b.say}</p>` }));
    if (b.more) return body.append(h('details', { class: 'more' }, h('summary', {}, b.more[0]), h('div', { html: b.more[1] })));
    if (b.try) { const w = h('section', { class: 'lab' }, h('h3', {}, b.title), b.hint ? h('p', { class: 'hint', html: b.hint }) : null); body.append(w);
      try { b.try(w); } catch (e) { console.error(e); w.append(h('p', { class: 'warn' }, 'This interactive part failed to load.')); } }
  });
  body.append(h('aside', { class: 'key' }, h('h3', {}, 'Remember this'), h('p', { html: l.key })));
  if (l.links) body.append(h('section', { class: 'src' }, h('h2', {}, 'Sources and further reading'), h('ul', {}, l.links.map(([t, u, why]) => h('li', {}, h('a', { href: u, target: '_blank', rel: 'noopener' }, t), h('span', {}, why)))), h('p', { class: 'hint' }, 'These open in your browser and need internet.')));
  body.append(h('h2', {}, 'Quick check'), quiz(x, ok => { if (!cards[k]) grade(k, ok); }));
  const last = n === ch.lessons.length - 1;
  body.append(h('button', { type: 'button', class: 'btn main big', onclick: () => {
    done[k] = done[k] || Date.now(); if (!cards[k]) cards[k] = { box: 0, due: midnight(1) }; store.set('done', done); store.set('cards', cards);
    location.hash = last || !next ? '#/done/' + k : '#/l/' + next.k;
  } }, h('span', {}, last ? 'Finish chapter' : 'Done, next lesson'), last || !next ? null : h('small', {}, next.l.title)));
  view.replaceChildren(art);
  const sc = () => { if (!bar.isConnected) return removeEventListener('scroll', sc); bar.style.width = clamp(scrollY / Math.max(1, root.scrollHeight - innerHeight), 0, 1) * 100 + '%'; };
  addEventListener('scroll', sc, { passive: true });
}

function finished(k) {
  const xs = all().filter(x => x.c.id === k.split('/')[0]), i = xs.findIndex(x => x.k === k); if (i < 0) return location.replace('#/');
  const { c, ch } = xs[i], next = xs.slice(i + 1).find(x => !done[x.k]) || xs.find(x => !done[x.k]);
  view.replaceChildren(h('div', { class: 'page finish', style: `--c:var(--${ch.color})` }, h('div', { class: 'party', html: Array.from({ length: 14 }, (_, j) => `<i style="left:${4 + j * 7}%;animation-delay:${j * 37 % 9 / 12}s"></i>`).join('') + metabotFace('happy') }),
    h('h1', {}, `${ch.title}: done`), h('p', {}, 'Here is the whole chapter in your pocket.'),
    h('ul', { class: 'notes' }, ch.lessons.map(l => h('li', {}, h('strong', {}, l.title), h('p', { html: l.key })))),
    next ? h('a', { class: 'btn main big', href: '#/l/' + next.k }, h('span', {}, next.l.title), h('small', {}, next.ch.title)) : null,
    h('a', { class: 'btn', href: '#/' }, 'Back to chapters')));
}

function review() {
  const page = h('div', { class: 'page' }, h('h1', {}, 'Review')); view.replaceChildren(page);
  const q = due().sort((a, b) => cards[a.k].due - cards[b.k].due), total = q.length, spot = h('div'); page.append(spot);
  const step = async () => {
    const x = q.shift(), t = turn;
    if (!x) {
      const later = Object.values(cards).map(c => c.due).filter(d => d > Date.now()).sort((a, b) => a - b)[0];
      const days = later ? Math.round((new Date(later).setHours(0, 0, 0, 0) - midnight()) / DAY) : 0;
      spot.replaceChildren(h('div', { class: 'say', html: metabotFace('happy') + `<p>${total ? 'All done for today.' : Object.keys(cards).length ? 'Nothing is due today.' : 'Finish a lesson and its question comes back here just before you would forget it.'}${later ? ` Next question ${days <= 1 ? 'tomorrow' : `in ${days} days`}.` : ''}</p>` }));
      return;
    }
    try { await full(x.c, x.ch); } catch (e) { return t === turn && spot.replaceChildren(sorry(e, x.ch)); }
    if (t !== turn) return;
    const nx = h('button', { type: 'button', class: 'btn main', hidden: true, onclick: step }, q.length ? 'Next question' : 'Finish');
    spot.replaceChildren(h('p', { class: 'hint' }, `${total - q.length} of ${total} · ${x.l.title}`), quiz(x, ok => { grade(x.k, ok); nx.hidden = false; nx.focus(); }), nx, h('a', { class: 'link', href: '#/l/' + x.k }, 'Reread this lesson'));
  };
  step();
  const got = all().filter(x => done[x.k]);
  if (got.length) page.append(h('h2', {}, 'Pocket notes'));
  for (const c of courses) { const mine = got.filter(x => x.c === c); if (mine.length) page.append(h('details', { class: 'more', open: c.id === store.get('course', 'llm') }, h('summary', {}, `${c.title} (${mine.length})`), h('ul', { class: 'notes' }, mine.map(x => h('li', {}, h('a', { href: '#/l/' + x.k }, x.l.title), h('p', { html: x.l.key })))))); }
}

// ---------- getting new chapters
const url = p => new URL(p, document.baseURI).href;
const stored = async () => { try { return await (await (await caches.open(CACHE)).match(url('release.json')))?.json(); } catch { return null; } };
async function update(say) {
  if (!('caches' in window)) return say('Offline storage needs the installed app or an https address.');
  let rel;
  try { const r = await fetch(url('release.json') + '?fresh=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0; rel = await r.json(); }
  catch { return say("Can't reach your site right now. Everything you already have still works."); }
  const c = await caches.open(CACHE), old = await stored();
  const want = Object.keys(rel.files).filter(f => old?.files[f] !== rel.files[f]);
  if (old && !want.length && Object.keys(old.files).every(f => rel.files[f])) return say('You already have the latest chapters.');
  const got = [];
  try {
    const queue = [...want], fetchOne = async f => {
      say(`Downloading ${got.length + 1} of ${want.length}…`);
      const r = await fetch(url(f) + '?fresh=' + rel.files[f], { cache: 'no-store' }); if (!r.ok) throw new Error(f);
      const buf = await r.arrayBuffer(), sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(b => b.toString(16).padStart(2, '0')).join('');
      if (sum !== rel.files[f]) throw new Error('mismatch ' + f);
      got.push([f, new Response(buf, { headers: { 'content-type': r.headers.get('content-type') || 'text/plain' } })]);
    };
    await Promise.all(Array.from({ length: 6 }, async () => { try { while (queue.length) await fetchOne(queue.shift()); } catch (e) { queue.length = 0; throw e; } }));
    // Nothing stored is touched until every file has arrived intact.
    for (const [f, r] of got) await c.put(url(f), r);
    for (const f of Object.keys(old?.files || {})) if (!rel.files[f]) await c.delete(url(f));
    await c.put(url('release.json'), new Response(JSON.stringify(rel), { headers: { 'content-type': 'application/json' } }));
  } catch (e) { console.error(e); return say('The update did not finish, so nothing was changed. If you just pushed it, wait a few minutes and try again.'); }
  say('Updated. Reloading…'); setTimeout(() => { location.hash = '#/'; location.reload(); }, 700);
}

function settings() {
  const msg = h('p', { class: 'live', 'aria-live': 'polite' }), say = t => { msg.textContent = t; };
  const get = h('button', { type: 'button', class: 'btn main', onclick: async () => { get.disabled = true; say('Checking…'); await update(say); get.disabled = false; } }, 'Check for new chapters');
  const status = h('p', { class: 'hint' }, 'Checking offline storage…');
  stored().then(r => { status.textContent = r ? `Saved on this device and ready offline. Version ${r.version}.` : 'Not saved offline yet. Open the app from its https address and give it a few seconds.'; });
  const cur = store.get('theme', null), theme = h('div', { class: 'seg', role: 'group', 'aria-label': 'Appearance' }, [[null, 'Match phone'], ['light', 'Light'], ['dark', 'Dark']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(cur === v), onclick: e => { setTheme(v); [...theme.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, t)));
  const wipe = h('button', { type: 'button', class: 'btn', onclick: () => { if (confirm('Erase all finished lessons and review history on this device?')) { done = {}; cards = {}; store.set('done', done); store.set('cards', cards); badge(); wipe.textContent = 'Progress erased'; } } }, 'Erase my progress');
  view.replaceChildren(h('div', { class: 'page' }, h('h1', {}, 'Settings'), h('section', {}, h('h2', {}, 'Chapters'), status, get, msg), h('section', {}, h('h2', {}, 'Appearance'), theme), h('section', {}, h('h2', {}, 'Progress'), h('p', { class: 'hint' }, 'Your progress is stored only on this device.'), wipe)));
}

function route() {
  stop(); turn++;
  // Coming back to the chapter list, you land where you left it.
  const list = $('.home .chapters'); if (list) place = { c: courses.find(x => x.id === store.get('course', '')) || courses[0], y: scrollY, open: [...list.querySelectorAll('details[open]')].map(d => d.dataset.ch) };
  const p = decodeURIComponent(location.hash.slice(2)), tab = p === 'review' || p === 'settings' ? p : 'learn';
  const deep = p.startsWith('l/'); document.body.classList.toggle('reading', deep);
  document.querySelectorAll('#tabs a').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === tab));
  if (deep) lesson(p.slice(2)); else if (p.startsWith('done/')) finished(p.slice(5)); else if (p === 'review') review(); else if (p === 'settings') settings(); else home();
  scrollTo(0, !deep && $('.home') ? place?.y ?? 0 : 0); badge();
}
paintBar(); history.scrollRestoration = 'manual';
load().then(() => { addEventListener('hashchange', route); route(); }).catch(e => { console.error(e); view.innerHTML = '<p class="boot">The lessons could not be opened. Connect to the internet once and reload.</p>'; });
if ('serviceWorker' in navigator && !location.search.includes('nosw')) { navigator.serviceWorker.register('sw.js').catch(console.error); navigator.storage?.persist?.(); }
