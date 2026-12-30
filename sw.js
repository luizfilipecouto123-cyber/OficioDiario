// The site's copy for use without a connection (the public site only: app.js registers it on the site's own host, never inside claude.ai).
// Two caches. CACHE, one for each version: the start-up files, all of the same publication, never renewed one by one.
// BOOKS, one for all versions: the Bible, the Martyrology, the Mass, the pages "Sobre", the letters and the PDF library, kept as they are opened or by "Keep for prayer without a connection" (guardar.js).
// A new version (VERSION is set by tools/site_sync.sh at each publication) is prepared beside the one in use: it takes from the copy what did not change, fetches what did (data/livros.json,
// the list of the files with their fingerprints), and with it the kept books that changed. If anything is missing it does not enter, and the reader goes on with all he had; the next visit
// takes it up where it stopped. Once whole it waits: it enters at the next opening, when no page of the version before is open, so that old pages never read new data.
const VERSION = '202612301546-2903bbe';
const CACHE = 'oficio-' + VERSION, BOOKS = 'oficio-livros';
const isBook = u => /\/data\/(bible|martyr|missa|sobre\/[st])|\/(fonts|img|vendor)\//.test(u);
const CORE = ['data/sobre/index.json', './', 'index.html', 'app.js', 'engine.js', 'office.js', 'arte.js', 'glossario.js', 'intencoes.js', 'depois.js', 'tom.js', 'tradicoes.js', 'ligacoes.js', 'penitencia.js', 'op.js', 'motivos.js', 'rezar.js', 'costumes.js', 'callista.js', 'contas.js', 'guardar.js', 'regra.js', 'catec.js', 'data/catec.json', 'santos.js', 'grupo.js', 'livreto.js', 'imagem.js', 'data/frases.json', 'canto.js', 'ouvir.js', 'data/canto.json', 'data/tempos.json', 'data/livros.json', 'data/imagens.json', 'data/festas.json', 'data/tradicoes.json', 'data/costumes.json', 'data/tons.json', 'data/contas.json', 'bible.js', 'export.js', 'fonts.css', 'emblem.svg', 'pattern.svg',
  'manifest.webmanifest', 'icon-192.png', 'data/ordinary.json', 'data/propers.json', 'data/hymns.json', 'data/lectionary.json',
  'data/psalter.json', 'data/sanctorale.json', 'data/pt.json', 'data/devotions.json', 'data/meditations.json', 'data/guer.json', 'data/no/lect.json'];
const LIST = 'data/livros.json', TAG = 'x-oficio';   // TAG: the fingerprint, written on each file kept
const base = () => new URL('./', location.href).href, path = u => decodeURI(u.split(/[?#]/)[0].slice(base().length));
const print = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 12);
const tagOf = async res => res.headers.get(TAG) || print(await res.clone().arrayBuffer());   // a copy kept before there were fingerprints is read
const kept = (b, tag, type) => new Response(b, { headers: { 'Content-Type': type || 'application/octet-stream', [TAG]: tag } });
// a file from the network, as the list gives it. Asked anew, the address carries the version, so that no copy on the way answers for an older publication; if it still differs, it is taken as it is
async function net(f, want) {
  const get = async q => { const r = await fetch(f + '?v=' + q, { cache: 'reload' }); if (!r.ok) throw new Error(f + ' ' + r.status); const b = await r.arrayBuffer(); return [b, await print(b), r.headers.get('Content-Type')]; };
  // what the page has just asked for is in the browser's own cache: if it is the listed one, it is not fetched twice
  if (want) try { const r = await fetch(f), b = r.ok && await r.arrayBuffer(); if (b && await print(b) === want) return kept(b, want, r.headers.get('Content-Type')); } catch (e) {}
  let x = await get(VERSION); if (want && x[1] !== want) x = await get(VERSION + '-2');
  return kept(...x);
}
async function each(L, n, fn) { const Q = L.slice(); await Promise.all(Array.from({ length: n }, async () => { while (Q.length) await fn(Q.shift()); })); }

async function prepare() {
  const c = await caches.open(CACHE), books = await caches.open(BOOKS), listed = await net(LIST), L = await listed.clone().json();
  const olds = await Promise.all((await caches.keys()).filter(k => k.startsWith('oficio-') && k !== CACHE && k !== BOOKS).map(k => caches.open(k)));
  await each(CORE.filter(f => f !== LIST), 6, async f => {
    const want = (L[f === './' ? 'index.html' : f] || [])[0];
    for (const o of [c, ...olds]) { const x = await o.match(f); if (x && want && await tagOf(x) === want) { if (o !== c) await c.put(f, kept(await x.arrayBuffer(), want, x.headers.get('Content-Type'))); return; } }
    await c.put(f, await net(f, want));
  });
  // the books already kept, whichever version kept them: the changed ones come now and wait in CACHE; activate() puts them in their place
  const seen = new Set();
  for (const o of [books, ...olds]) for (const q of await o.keys()) {
    const f = path(q.url), want = (L[f] || [])[0]; if (!isBook(q.url) || !want || seen.has(f)) continue; seen.add(f);
    if (await tagOf(await o.match(q)) === want) continue;
    const w = await c.match(f); if (!w || await tagOf(w) !== want) await c.put(f, await net(f, want));
  }
  await c.put(LIST, listed);   // last: a version with its list is whole
  // the versions before this list was made renewed the files one by one, and had no way to let a new one in: it enters at once
  for (const o of olds) { const x = await o.match('app.js'); if (x && !x.headers.get(TAG)) return self.skipWaiting(); }
}
self.addEventListener('install', e => e.waitUntil(prepare()));
self.addEventListener('message', e => { if (e.data === 'entrar') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const books = await caches.open(BOOKS), c = await caches.open(CACHE);
    for (const q of await c.keys()) if (isBook(q.url)) { await books.put(path(q.url), await c.match(q)); await c.delete(q); }
    for (const k of (await caches.keys()).filter(k => k.startsWith('oficio-') && k !== CACHE && k !== BOOKS)) {
      const old = await caches.open(k);   // the books kept by an earlier version pass over before it is cleared
      for (const q of await old.keys()) if (isBook(q.url) && !(await books.match(path(q.url)))) { const x = await old.match(q); if (x) await books.put(path(q.url), x); }
      await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

let LISTED = null;
const listed = () => LISTED || (LISTED = caches.open(CACHE).then(c => c.match(LIST)).then(r => r ? r.json() : {}).catch(() => ({})));
// a new version whole and waiting, and no other page open: it enters now, and the page opens in it. Asked once, so that no page can turn in circles
let asked = false;
async function enter() {
  const w = self.registration.waiting; if (!w || asked) return null;
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (pages.length > 1 || pages.length && pages[0].visibilityState !== 'visible') return null;
  asked = true; w.postMessage('entrar');
  return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Ofício</title><style>html{background:#f7f3ec}@media(prefers-color-scheme:dark){html{background:#171311}}</style><script>let n=0;const r=()=>{if(!n++)location.reload()};navigator.serviceWorker.addEventListener("controllerchange",r);setTimeout(r,1500)</script>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
async function answer(e, r) {
  if (r.mode === 'navigate') { const x = await enter().catch(() => null); if (x) return x; }
  const book = isBook(r.url), c = await caches.open(book ? BOOKS : CACHE), key = r.mode === 'navigate' ? './' : path(r.url) || './', hit = await c.match(key);
  if (!hit) {
    const res = await fetch(r).catch(async err => {   // without a connection, a picture kept in another size serves
      const m = /^img\/(.+)-\d+\.\w+$/.exec(key); if (m) for (const q of await c.keys()) if (path(q.url).startsWith('img/' + m[1] + '-')) return c.match(q);
      throw err;
    });
    if (res.ok && res.type === 'basic' && res.status === 200) { const y = res.clone(); e.waitUntil(y.arrayBuffer().then(async b => c.put(key, kept(b, await print(b), y.headers.get('Content-Type')))).catch(() => {})); }
    return res;
  }
  // a kept book that is not the one of this version (it was kept by an older one) is fetched again behind the answer, and changed only for the right one
  if (book) { const tag = tagOf(hit); e.waitUntil((async () => {
    const want = ((await listed())[key] || [])[0]; if (!want || await tag === want) return;
    const n = await net(key, want); if (n.headers.get(TAG) === want) await c.put(key, n);
  })().catch(() => {})); }
  return hit;
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !r.url.startsWith(base()) || r.headers.get('x-guardar') || u.pathname.endsWith('/sw.js') || r.url.startsWith(base() + 'sedes/')) return;   // guardar.js fetches and keeps by itself
  e.respondWith(answer(e, r));
});
