/* Pothole watch service worker.
 *
 * - Caches the app shell and the model files (/model/**) so detection works offline.
 * - Only handles same-origin GET requests: Firebase API calls and map tiles are
 *   cross-origin and are never cached here.
 * - Bump CACHE_VERSION whenever the list of cached files changes.
 */
const CACHE_VERSION = 1;
const CACHE_NAME = `pothole-cache-v${CACHE_VERSION}`;

const SHELL_URLS = [
  "/",
  "/detect",
  "/map",
  "/history",
  "/report",
  "/login",
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
];

const MODEL_JSON = "/model/pothole_web_model/model.json";

/** model.json lists its weight shards; cache them all with it. */
async function modelUrls() {
  try {
    const response = await fetch(MODEL_JSON, { cache: "no-cache" });
    if (!response.ok) return [];
    const manifest = await response.json();
    const base = MODEL_JSON.slice(0, MODEL_JSON.lastIndexOf("/") + 1);
    const shards = (manifest.weightsManifest || []).flatMap((group) =>
      (group.paths || []).map((path) => base + path),
    );
    return [MODEL_JSON, ...shards];
  } catch {
    return [];
  }
}

async function precache() {
  const cache = await caches.open(CACHE_NAME);
  const urls = [...SHELL_URLS, ...(await modelUrls())];
  // One missing file must not break the whole install.
  await Promise.allSettled(urls.map((url) => cache.add(url)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names.filter((name) => name.startsWith("pothole-cache-") && name !== CACHE_NAME).map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

function isCacheFirst(url) {
  return (
    url.pathname.startsWith("/model/") ||
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/tfjs-wasm/") ||
    url.pathname.startsWith("/icons/")
  );
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

/** Pages: try the network, fall back to the cached copy, then to the home page. */
async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = (await cache.match(request, { ignoreSearch: true })) || (await cache.match("/"));
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Cross-origin (Firebase, Google Maps, OSM tiles): let the browser handle it.
  if (url.origin !== self.location.origin) return;
  // Firebase Auth helper pages and Next.js internals must never be cached.
  if (url.pathname.startsWith("/__/") || url.pathname.startsWith("/_next/webpack-hmr")) return;

  if (isCacheFirst(url)) {
    event.respondWith(cacheFirst(request));
  } else if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
  }
});
