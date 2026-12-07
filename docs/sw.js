// Service worker: l'app si apre anche offline con le ultime notizie salvate.
const VERSIONE = "v201";
// librerie pesanti (lettore documenti): non cambiano tra le versioni, si scaricano una volta sola
const VENDOR = "vendor-ocr-5.1.1";
const SHELL = ["./", "index.html", "style.css", "app.js", "link.js", "modelli.js", "calcoli.js", "guide.js", "attrezzi.js", "assistenti.js", "mappa.js", "whisper.js", "locale.js", "ui.js", "theme.js", "icone.js", "schede.js", "rete.js", "sentinelle.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSIONE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSIONE && k !== VENDOR).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.url.includes("/vendor/")) {
    e.respondWith(caches.open(VENDOR).then((c) => c.match(req).then((m) => m || fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }))));
    return;
  }
  const isData = req.url.includes("/data/");
  e.respondWith(
    fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(VERSIONE).then((c) => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then((m) => m || (isData ? new Response("{}", { headers: { "content-type": "application/json" } }) : caches.match("index.html"))))
  );
});
