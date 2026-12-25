/* Service worker — Al-Irchâd (généré par tools/pwa.py : ne pas modifier à la main) */
'use strict';
const VERSION = '40dcfa44aa69';
const CACHE = 'irchad-' + VERSION;
const ASSETS = [
  "./",
  "01-introduction.html",
  "02-croyance-islamique.html",
  "03-fondements.html",
  "04-foi-en-allah.html",
  "05-moyens-du-chirk.html",
  "06-types-chirk-majeur.html",
  "07-annulatifs.html",
  "08-pratiques.html",
  "09-chirk-mineur.html",
  "10-patience.html",
  "11-expressions.html",
  "12-noms-attributs.html",
  "13-methode-sunna.html",
  "14-anges.html",
  "15-livres.html",
  "16-messagers.html",
  "17-particularites-prophete.html",
  "18-karamat.html",
  "19-signes-heure.html",
  "20-jour-dernier.html",
  "21-epreuve-tombe.html",
  "22-resurrection.html",
  "23-destin.html",
  "24-allegeance-desaveu.html",
  "25-innovations.html",
  "404.html",
  "index.html",
  "manifest.webmanifest",
  "sommaire.html",
  "assets/app.js",
  "assets/style.css",
  "assets/icons/apple-touch-icon.png",
  "assets/icons/favicon-32.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-192.png",
  "assets/icons/icon-maskable-512.png",
  "fonts/amiri-arabic-400-italic.woff2",
  "fonts/amiri-arabic-400-normal.woff2",
  "fonts/amiri-arabic-700-normal.woff2",
  "fonts/amiri-latin-400-italic.woff2",
  "fonts/amiri-latin-400-normal.woff2",
  "fonts/amiri-latin-700-normal.woff2",
  "fonts/amiri-latin-ext-400-italic.woff2",
  "fonts/amiri-latin-ext-400-normal.woff2",
  "fonts/amiri-latin-ext-700-normal.woff2",
  "fonts/amiri-quran-arabic-400-normal.woff2",
  "fonts/amiri-quran-latin-400-normal.woff2",
  "fonts/cormorant-garamond-latin-500-normal.woff2",
  "fonts/cormorant-garamond-latin-600-normal.woff2",
  "fonts/cormorant-garamond-latin-700-normal.woff2",
  "fonts/cormorant-garamond-latin-ext-500-normal.woff2",
  "fonts/cormorant-garamond-latin-ext-600-normal.woff2",
  "fonts/cormorant-garamond-latin-ext-700-normal.woff2",
  "fonts/fonts.css",
  "fonts/ibm-plex-sans-latin-400-normal.woff2",
  "fonts/ibm-plex-sans-latin-500-normal.woff2",
  "fonts/ibm-plex-sans-latin-600-normal.woff2",
  "fonts/ibm-plex-sans-latin-ext-400-normal.woff2",
  "fonts/ibm-plex-sans-latin-ext-500-normal.woff2",
  "fonts/ibm-plex-sans-latin-ext-600-normal.woff2",
  "fonts/literata-latin-ext-opsz-italic.woff2",
  "fonts/literata-latin-ext-opsz-normal.woff2",
  "fonts/literata-latin-opsz-italic.woff2",
  "fonts/literata-latin-opsz-normal.woff2"
];

async function tell(msg) {
  const list = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
  list.forEach(function (c) { c.postMessage(msg); });
}

function keyOf(u) { return new URL(u, self.registration.scope).pathname; }

async function missing(cache) {
  const keys = await cache.keys();
  const have = new Set(keys.map(function (r) { return new URL(r.url).pathname; }));
  return ASSETS.filter(function (a) { return !have.has(keyOf(a)); });
}

async function status() {
  const cache = await caches.open(CACHE);
  const todo = await missing(cache);
  return { type: 'offline-progress', done: ASSETS.length - todo.length, total: ASSETS.length, version: VERSION };
}

// Download every file that is not cached yet: a few at a time, each one retried,
// and one failure never blocks the others. Called at install AND at every visit,
// so a file that failed once (bad network, file missing on the server…) is fetched again later.
let filling = null;
function fill() {
  if (filling) return filling;
  filling = (async function () {
    const cache = await caches.open(CACHE);
    const todo = await missing(cache);
    let done = ASSETS.length - todo.length;
    tell({ type: 'offline-progress', done: done, total: ASSETS.length, version: VERSION });
    const queue = todo.slice();
    async function worker() {
      while (queue.length) {
        const url = queue.shift();
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const res = await fetch(new Request(url, { cache: 'reload' }));
            if (res && res.ok) { await cache.put(url, res); done++; break; }
          } catch (e) { /* network error: try again */ }
          await new Promise(function (r) { setTimeout(r, 600 * (attempt + 1)); });
        }
        tell({ type: 'offline-progress', done: done, total: ASSETS.length, version: VERSION });
      }
    }
    await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
    tell(await status());
  })().finally(function () { filling = null; });
  return filling;
}

self.addEventListener('install', function (event) {
  event.waitUntil(fill().then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    const names = await caches.keys();
    await Promise.all(names.filter(function (n) { return n.indexOf('irchad-') === 0 && n !== CACHE; })
      .map(function (n) { return caches.delete(n); }));
    await self.clients.claim();
    tell(await status());
  })());
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'offline-status') {
    event.waitUntil(status().then(function (st) {
      if (event.source) event.source.postMessage(st);
      if (st.done < st.total) return fill();
    }));
  }
});

// cache first, then network (URL parameters ignored); what is fetched online is added to the cache
self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async function () {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true, ignoreVary: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (e) {
      if (req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') !== -1) {
        return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
      }
      return Response.error();
    }
  })());
});
