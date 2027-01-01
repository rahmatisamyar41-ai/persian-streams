const CACHE = "psdl-v74-google-review-preview";
const DATA = "psdl-data-v1";
const IMAGES = "psdl-images-v1";
const SHELL = [
  "./", "index.html", "manifest.webmanifest", "sw.js", "logo.png",
  "icon-192.png", "icon-512.png", "icon-maskable-512.png",
  "logos/imdb.png", "logos/tmdb.png", "logos/rt.png", "logos/meta.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  const keep = new Set([CACHE, DATA, IMAGES]);
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith("psdl-") && !keep.has(key)).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

async function trimCache(name, limit) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  if (keys.length > limit) {
    await Promise.all(keys.slice(0, keys.length - limit).map(key => cache.delete(key)));
  }
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (request.mode === "navigate") {
      event.respondWith(
        fetch(request).then(response => {
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE).then(cache => cache.put("index.html", copy)));
          }
          return response;
        }).catch(() => caches.match("index.html"))
      );
      return;
    }

    event.respondWith(
      fetch(request).then(response => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)).then(() => trimCache(CACHE, 90)));
        }
        return response;
      }).catch(() => caches.match(request, { ignoreSearch: true }).then(cached => cached || Response.error()))
    );
    return;
  }

  // TMDB artwork uses a bounded cache-first strategy: fast revisits and offline fallback,
  // without keeping an unlimited number of large images on mobile devices.
  if (url.hostname === "image.tmdb.org") {
    event.respondWith((async () => {
      const cache = await caches.open(IMAGES);
      const cached = await cache.match(request);
      const refresh = fetch(request).then(response => {
        if (response.ok || response.type === "opaque") {
          const copy = response.clone();
          event.waitUntil(cache.put(request, copy).then(() => trimCache(IMAGES, 140)));
        }
        return response;
      }).catch(() => cached || Response.error());
      if (cached) {
        event.waitUntil(refresh.then(() => undefined).catch(() => undefined));
        return cached;
      }
      return refresh;
    })());
    return;
  }

  if (url.hostname === "v3-cinemeta.strem.io") {
    // Catalog/meta: network first, last successful response while offline.
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(DATA).then(cache => cache.put(request, copy)).then(() => trimCache(DATA, 150)));
        }
        return response;
      }).catch(() => caches.match(request).then(cached => cached || Response.error()))
    );
  }
});
