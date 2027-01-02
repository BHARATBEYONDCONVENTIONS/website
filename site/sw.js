// Offline support for the installed app. News must be fresh, so the network comes first
// and the saved copy is used only when there is no connection. Other sites are never touched.
const CACHE = "bbc-v133";
const SHELL = ["./", "style.css?v=66", "app.js?v=35", "pwa.js?v=4", "appbar.js?v=5", "reels.js?v=7", "preview.js?v=3", "newyear.js?v=2", "widgets.js?v=47", "manifest.webmanifest", "assets/logo-horizontal-light.svg",
  "assets/icon.svg", "assets/khabarmach.png", "assets/fonts/Mukta-ExtraBold.ttf", "data/videos.json", "data/social.json", "data/extras.json", "data/digest.json", "data/ticker.json", "data/polls.json"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(new Request(u, { cache: "reload" }))))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(e.request, { cache: "no-cache" });  // never a stale file beside a new one
      if (fresh.ok) e.waitUntil(cache.put(e.request, fresh.clone()));
      return fresh;
    } catch {
      return (await cache.match(e.request)) || (await cache.match(e.request, { ignoreSearch: true })) || (e.request.mode === "navigate" && (await cache.match("./"))) || Response.error();
    }
  })());
});
