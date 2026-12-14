const CACHE_NAME = "mck-shell-v2.3";
const CACHE_NAME = "mck-shell-v2.4";
const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./kitchen_studio_app.js?v=2.4",
  "./manifest.json",
  "./icon.svg"
];


self.addEventListener("install", (ev) => {
  ev.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (ev) => {
  if (ev.request.method !== "GET") return;
  const url = new URL(ev.request.url);
  if (url.origin !== self.location.origin) return;

  ev.respondWith(
    fetch(ev.request)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(ev.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(ev.request).then((hit) => hit || caches.match("./index.html")))
  );
});
