/* Service worker Grand Theft Morávka: hra jede i bez signálu.
 * Šablona; build (vite.config.ts) doplní VERSION a seznam souborů PRECACHE. */
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const CACHE = `moravka-${VERSION}`;
const FONTS = 'moravka-fonts';
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Jersey+10&display=swap';
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

/** Písmo z Google Fonts: styl i soubory, ať se nápisy nerozpadnou offline. Když to nejde, nevadí. */
async function cacheFont() {
  try {
    const cache = await caches.open(FONTS);
    if (await cache.match(FONT_CSS)) return;
    const res = await fetch(FONT_CSS, { mode: 'cors' });
    if (!res.ok) return;
    const css = await res.clone().text();
    await cache.put(FONT_CSS, res);
    const urls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]);
    await Promise.all(urls.map((u) => fetch(u, { mode: 'cors' }).then((r) => (r.ok ? cache.put(u, r) : undefined))));
  } catch {
    /* bez písma se hra spustí taky, jen ošklivěji */
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => cacheFont())
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('moravka-') && k !== CACHE && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.open(FONTS).then(async (cache) => {
        const hit = await cache.match(req);
        const net = fetch(req)
          .then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(() => hit || Response.error());
        return hit || net;
      }),
    );
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Stránka: nejdřív síť (ať přijde nová verze), bez signálu uložená.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(CACHE).then((c) => c.put('./index.html', res.clone()));
          return res;
        })
        .catch(async () => (await caches.match('./index.html', { ignoreVary: true })) || (await caches.match('./', { ignoreVary: true })) || Response.error()),
    );
    return;
  }

  // Skripty, obrázky, ikony: z mezipaměti, jinak ze sítě a uložit.
  event.respondWith(
    caches.match(req, { ignoreSearch: true, ignoreVary: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
