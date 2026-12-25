// Serves the whole app from storage. Only the "Check for new chapters" button replaces what is stored.
const CACHE = 'metabot-teacher';
const at = p => new URL(p, self.registration.scope).href;
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  if (!(await c.match(at('release.json')))) {
    const rel = await fetch(at('release.json'), { cache: 'no-store' });
    if (!rel.ok) throw new Error('no release.json');
    const { files } = await rel.clone().json();
    await c.addAll(Object.keys(files).map(f => new Request(at(f), { cache: 'reload' })));
    await c.put(at('release.json'), rel); // last: its presence means "everything is stored"
  }
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope) || u.searchParams.has('fresh')) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const key = e.request.mode === 'navigate' ? at('index.html') : u.origin + u.pathname;
    return (await c.match(key)) || fetch(e.request);
  })());
});
