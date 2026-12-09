/* لوحة التحكم — أوفلاين */
const CACHE = 'refaay-admin-v11';
const SHELL = [
  './', './3ngq8t.html', './receipt-design.js', './manifest-admin.webmanifest',
  './icon-admin-192.png', './icon-admin-512.png', './icon-admin-maskable-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const f of SHELL) { try { await c.add(new Request(f, {cache: 'reload'})); } catch (err) {} }
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let u; try { u = new URL(req.url); } catch (err) { return; }
  if (u.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try { const r = await fetch(req); if (r && r.ok) c.put(req, r.clone()); return r; }
      catch (err) { const hit = (await c.match(req, {ignoreSearch: true})) || (await c.match('./3ngq8t.html')); if (hit) return hit; throw err; }
    })());
    return;
  }
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, {ignoreSearch: true});
    if (hit) { fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); }).catch(() => {}); return hit; }
    try { const r = await fetch(req); if (r && r.ok) c.put(req, r.clone()); return r; } catch (err) { throw err; }
  })());
});
