// Florian Gitton Studio — service worker "réseau d'abord".
//
// Seules les pages PUBLIQUES et les fichiers statiques sont gardés en cache
// pour le mode hors ligne. Les pages privées (espace client, admin,
// connexion) et les données internes de Next.js ne sont jamais mises en
// cache : rien de personnel ne reste sur l'appareil après déconnexion.
const CACHE = "fgs-v2";
const SHELL = ["/", "/manifest.json", "/icons/icon-192.png", "/icons/icon-512.png"];
const PRIVATE_PREFIXES = ["/client", "/admin", "/account", "/login", "/register", "/api"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).catch(() => {})));
});

self.addEventListener("activate", (e) => {
  // Supprime les anciens caches (dont "fgs-v1", qui pouvait contenir des pages privées).
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (e) => {
  if (e.data === "fgs-clear-cache") e.waitUntil(caches.delete(CACHE));
});

function isCacheable(req) {
  if (req.method !== "GET") return false;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return false;
  if (PRIVATE_PREFIXES.some((p) => url.pathname === p || url.pathname.startsWith(p + "/"))) return false;
  // Requêtes internes des composants serveur Next.js (RSC)
  if (req.headers.get("RSC") || url.searchParams.has("_rsc")) return false;
  return true;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (!isCacheable(req)) return; // laissé au navigateur, sans cache
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy).catch(() => {}));
        }
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match("/")))
  );
});
