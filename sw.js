// The site's copy for use without a connection (the public site only: app.js registers it on the site's own host, never inside claude.ai).
// Start-up files are kept at install; everything else (the Bible, the Martyrology, the Mass) is kept as it is opened.
// A file is answered from the copy and refreshed behind it, so a new publication reaches the reader at the next opening.
// VERSION is set by tools/site_sync.sh at each publication; a new version clears the old copy.
const VERSION = '202612220325-1de6448';
const CACHE = 'oficio-' + VERSION;
const CORE = ['data/sobre/index.json', './', 'index.html', 'app.js', 'engine.js', 'office.js', 'arte.js', 'data/imagens.json', 'bible.js', 'export.js', 'fonts.css', 'emblem.svg', 'pattern.svg',
  'manifest.webmanifest', 'icon-192.png', 'data/ordinary.json', 'data/propers.json', 'data/hymns.json', 'data/lectionary.json',
  'data/psalter.json', 'data/sanctorale.json', 'data/pt.json', 'data/devotions.json', 'data/meditations.json', 'data/no/lect.json'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('oficio-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const key = r.mode === 'navigate' ? new Request('./') : r;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(r).then(res => { if (res && res.ok) c.put(key, res.clone()); return res; }).catch(() => hit);
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
