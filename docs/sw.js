// Service worker: l'app si apre anche offline con le ultime notizie salvate.
const VERSIONE = "v227";
// librerie pesanti (lettore documenti): non cambiano tra le versioni, si scaricano una volta sola
const VENDOR = "vendor-ocr-5.1.1";
const SHELL = ["./", "index.html", "style.css", "app.js", "link.js", "modelli.js", "calcoli.js", "guide.js", "attrezzi.js", "assistenti.js", "mappa.js", "geo.js", "whisper.js", "locale.js", "ui.js", "theme.js", "icone.js", "schede.js", "rete.js", "sentinelle.js", "verifiche.js", "bim.js", "visore.js", "prezzario.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSIONE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSIONE && k !== VENDOR && k !== "condivisi" && k !== "prezzario-dati" && k !== "mappa-offline").map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// 📤 v214: «Condividi → Super Agente» (Web Share Target). Android manda qui i file e i testi condivisi da WhatsApp, Gmail, Galleria…
// Si mettono da parte nella cache «condivisi» (restano sul telefono) e si apre l'app, che li propone per la pratica giusta.
self.addEventListener("fetch", (e) => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== "POST" || u.origin !== location.origin || !u.pathname.endsWith("/condividi")) return;
  e.respondWith((async () => {
    try {
      const f = await req.formData(), c = await caches.open("condivisi"), t = Date.now();
      const testo = [f.get("title"), f.get("text"), f.get("url")].filter((x) => typeof x === "string" && x.trim()).join("\n").slice(0, 4000);
      let i = 0;
      for (const x of f.getAll("file")) {
        if (!x || typeof x === "string" || !x.size) continue;
        await c.put(new Request("./condivisi/" + t + "-" + i++), new Response(x, { headers: { "content-type": x.type || "application/octet-stream", "x-nome": encodeURIComponent(x.name || "file"), "x-testo": encodeURIComponent(testo.slice(0, 1500)) } }));
      }
      if (!i && testo) await c.put(new Request("./condivisi/" + t + "-t"), new Response(testo, { headers: { "content-type": "text/plain;charset=utf-8", "x-nome": encodeURIComponent("Testo condiviso"), "x-testo": "" } }));
    } catch (err) { /* se qualcosa va storto si apre comunque l'app */ }
    return Response.redirect(new URL("./?vai=condivisi", location.href).href, 303);
  })());
});
// 📥 v221: zona della mappa salvata per il cantiere senza internet (satellite Esri)
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/")) return;
  // prima la copia salvata (in cantiere il segnale è spesso debole), altrimenti la rete
  e.respondWith(caches.open("mappa-offline").then((c) => c.match(req.url)).then((m) => m || fetch(req)).catch(() => fetch(req)));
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
