// Garde les fichiers fixes (scripts, polices) sur le téléphone et affiche une page claire hors connexion.
// Les pages et les données personnelles ne sont JAMAIS mises en cache ici.
const CACHE = "td-static-v1";
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.add("/hors-ligne.html"))); self.skipWaiting(); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.startsWith("/_next/static/"))
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; })));
  else if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(() => caches.match("/hors-ligne.html")));
});
