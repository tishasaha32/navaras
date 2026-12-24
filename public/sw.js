/*
 * The installed app's service worker. It only steps in when a page can't be reached, showing
 * offline.html; everything else goes to the network as usual, so visitors never see old content.
 * Change CACHE when offline.html or the logo changes.
 */
const CACHE = "navaras-offline-v1";
const OFFLINE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([OFFLINE, "/icons/icon-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith("navaras-offline-") && key !== CACHE) await caches.delete(key);
      // Lets the page request start without waiting for this worker to wake up.
      await self.registration.navigationPreload?.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          return (await event.preloadResponse) || (await fetch(event.request));
        } catch {
          return (await caches.match(OFFLINE)) || Response.error();
        }
      })(),
    );
  } else if (new URL(event.request.url).pathname === "/icons/icon-192.png") {
    // The offline page's logo.
    event.respondWith(fetch(event.request).catch(async () => (await caches.match("/icons/icon-192.png")) || Response.error()));
  }
});
