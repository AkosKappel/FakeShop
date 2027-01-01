// Makes the shop work offline and keeps product photos for repeat visits.
// scripts/precache.js fills in the version and the file list after each build.
const VERSION = 'dev';
const FILES = [];
const SHOP = `shop-${VERSION}`;
const IMAGES = 'images';
const MAX_IMAGES = 300;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHOP)
      // Past the browser's own cache, which can still hold the page of the previous build.
      .then((cache) =>
        cache.addAll(
          FILES.map((file) => new Request(file, { cache: 'no-cache' }))
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name !== SHOP && name !== IMAGES)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Servers may send `Vary: Origin`, which would hide saved files from requests that set the header.
const fromCache = (request) => caches.match(request, { ignoreVary: true });

async function networkFirst(request, fallback) {
  try {
    return await fetch(request);
  } catch {
    return (await fromCache(fallback)) ?? Response.error();
  }
}

async function saveImage(url, response) {
  const cache = await caches.open(IMAGES);
  await cache.put(url, response);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, -MAX_IMAGES).map((key) => cache.delete(key)));
}

async function productImage(event) {
  const { url } = event.request;
  const saved = await fromCache(url);
  if (saved) return saved;
  // Asking with CORS lets the worker see whether the request worked, and stops the browser from
  // counting every photo as several megabytes of storage, as it does for opaque responses.
  const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
  if (response.ok) {
    // A full disk must not break the photo itself.
    event.waitUntil(saveImage(url, response.clone()).catch(() => {}));
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (request.mode === 'navigate') {
    // Every page is the same app, so the saved home page can open any address.
    event.respondWith(networkFirst(request, './'));
  } else if (url.hostname === 'cdn.dummyjson.com') {
    event.respondWith(productImage(event));
  } else if (url.origin === self.location.origin) {
    // Built files are named after their content, so a saved one is never outdated.
    event.respondWith(
      url.pathname.includes('/assets/')
        ? fromCache(request).then((saved) => saved ?? fetch(request))
        : networkFirst(request, request)
    );
  }
});
