// The site's copy for use without a connection (the public site only: app.js registers it on the site's own host, never inside claude.ai).
// Start-up files are kept at install; everything else (the Bible, the Martyrology, the Mass) is kept as it is opened.
// A file is answered from the copy and refreshed behind it, so a new publication reaches the reader at the next opening.
// VERSION is set by tools/site_sync.sh at each publication; a new version clears the start-up files, but not the books already opened (BOOKS).
const VERSION = '202612230031-7126335';
const CACHE = 'oficio-' + VERSION, BOOKS = 'oficio-livros';
const isBook = u => /\/data\/(bible|martyr|missa|sobre\/[st])|\/(fonts|img)\//.test(u);
const CORE = ['data/sobre/index.json', './', 'index.html', 'app.js', 'engine.js', 'office.js', 'arte.js', 'glossario.js', 'intencoes.js', 'ligacoes.js', 'penitencia.js', 'motivos.js', 'rezar.js', 'callista.js', 'data/imagens.json', 'data/festas.json', 'bible.js', 'export.js', 'fonts.css', 'emblem.svg', 'pattern.svg',
  'manifest.webmanifest', 'icon-192.png', 'data/ordinary.json', 'data/propers.json', 'data/hymns.json', 'data/lectionary.json',
  'data/psalter.json', 'data/sanctorale.json', 'data/pt.json', 'data/devotions.json', 'data/meditations.json', 'data/no/lect.json'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const books = await caches.open(BOOKS);
    for (const k of (await caches.keys()).filter(k => k.startsWith('oficio-') && k !== CACHE && k !== BOOKS)) {
      const old = await caches.open(k);   // the books kept by an earlier version pass over before it is cleared
      for (const q of await old.keys()) if (isBook(q.url) && !(await books.match(q))) { const x = await old.match(q); if (x) await books.put(q, x); }
      await caches.delete(k);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const key = r.mode === 'navigate' ? new Request('./') : r;
  e.respondWith(caches.open(isBook(r.url) ? BOOKS : CACHE).then(async c => {
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(r).then(res => { if (res && res.ok) c.put(key, res.clone()); return res; }).catch(() => hit);
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
