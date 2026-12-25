// Service worker: l'app si apre anche offline con le ultime notizie salvate.
const VERSIONE = "v461";
// librerie pesanti (lettore documenti): non cambiano tra le versioni, si scaricano una volta sola
const VENDOR = "vendor-ocr-5.1.1";
const SHELL = ["./", "italiano.js", "index.html", "registro-repo.json", "prestazioni.js", "modo-modifica.js", "conferma-elimina.js", "style.css", "app.js", "lettura.js", "voce-piper.js", "diagnosi.js", "nativo.js", "aspetto.js", "pressione.js", "notifiche.js", "gesti.js", "schermate.js", "popup.js", "scelte.js", "icone-mie.js", "layout.js", "funzioni.js", "nascosti.js", "indietro.js", "motore.js", "widget.js", "qui-funzioni.js", "trascina.js", "azioni-app.js", "collegati.js", "modifica.js", "penna.js", "link.js", "modelli.js", "calcoli.js", "calcoli2.js", "guide.js", "attrezzi.js", "pdf-doc.js", "difesa.js", "significato.js", "figure.js", "novita-operative.js", "ass-modelli.js", "ass-voce.js", "ass-telegram.js", "ass-colloquio.js", "ass-riserve.js", "ass-parcella-norme.js", "ass-buongiorno.js", "ass-studio-giorno.js", "ass-faldone.js", "ass-competenze.js", "ass-cache-orari.js", "ass-bacheca.js", "ass-cervelli.js", "ass-pratica-calcoli.js", "ass-barra-chat.js", "ass-cervelli2.js", "ass-ufficio-h24.js", "ass-prezzario.js", "ass-controlli.js", "ass-istruzioni-frasi.js", "ass-cervello-pallini.js", "assistenti.js", "ponte-codice.js", "mappa.js", "geo.js", "whisper.js", "locale.js", "ui.js", "altro.js", "tinte.js", "polso.js", "home.js", "comandi.js", "theme.js", "icone.js", "schede.js", "rete.js", "sentinelle.js", "verifiche.js", "biblioteca.js", "scanner.js", "piattaforma.js", "radar.js", "guarda.js", "guarda-mani.js", "misura-pdf.js", "norme.js", "registro.js", "ricette.js", "pratica-note.js", "appunti-veloci.js", "pronto.js", "mappa-gis.js", "mappa-ui.js", "mappa-attrezzi.js", "mappa-gesti.js", "mappa-mia.js", "mappa-strumenti.js", "vendor/proj4/proj4.js", "mappa-catasto.js", "mappa-catasto-tel.js", "mappa-dividi.js", "lettore-office.js", "cestino.js", "monitor.js", "fatti.js", "finanza.js", "umore.js", "regia.js", "catalogo.js", "pianifica.js", "registri.js", "regole.js", "cassaforte.js", "rapporto.js", "offline.js", "sopralluogo.js", "confronto.js", "dossier.js", "tabelle.js", "missioni.js", "backup.js", "wiki.js", "gestore-ia.js", "cantiere.js", "orchestra.js", "ricerca.js", "contratti.js", "famiglia.js", "eventi.js", "approvazioni.js", "bim.js", "visore.js", "prezzario.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];

// ⚡ v228: i file dell'app si salvano col loro numero di versione (es. app.js?v=228), lo stesso che chiede index.html:
// così all'apertura si prendono dal telefono invece di riscaricarli ogni volta (prima: 2 MB a ogni apertura).
const NUM = VERSIONE.slice(1);
const conV = (f) => (/\.(js|css)$/.test(f) ? f + "?v=" + NUM : f);
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSIONE).then((c) => c.addAll(SHELL.map((f) => new Request(conV(f), { cache: "reload" })))).then(() => self.skipWaiting()));
});
// «dati» = ultima copia delle notizie e degli altri file dei bot: l'app la mostra subito all'apertura e senza rete
// v372: si cancellano SOLO le copie delle versioni vecchie dell'app (v123…). Tutto il resto (modelli IA locali «webllm/*», mappe, dati, vendor) resta: prima un aggiornamento cancellava i modelli scaricati
// v460: una libreria aggiornata nella STESSA cartella restava vecchia per sempre sul telefono (la copia salvata vince sulla rete),
// magari mescolata ai file nuovi. Qui la versione di quelle cartelle: quando cambia si butta la copia vecchia e si riscarica al primo uso.
// Le cartelle con la versione nel nome (ocr-7.0.0, xlsx-0.20.3, bim-…) non servono: «null» = cartella non più usata, si libera lo spazio.
const LIBRERIE = { piper: "ort-1.31.1", wllama: "4.1.0", pdf: "6.5.438", ocr: null, "xlsx-0.18.5": null };
async function rinnovaLibrerie() {
  const c = await caches.open(VENDOR), chiavi = await c.keys();
  for (const [nome, ver] of Object.entries(LIBRERIE)) {
    const segno = new URL("vendor/" + nome + "/__versione", self.registration.scope).href, m = await c.match(segno);
    if (m && ver && (await m.text()) === ver) continue;
    await Promise.all(chiavi.filter((r) => r.url.includes("/vendor/" + nome + "/")).map((r) => c.delete(r)));
    if (ver) await c.put(segno, new Response(ver));
  }
}
self.addEventListener("activate", (e) => {
  e.waitUntil(rinnovaLibrerie().catch(() => {}));
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => /^v\d+$/.test(k) && k !== VERSIONE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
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
  const u = new URL(req.url);
  // dati dei bot: sempre dalla rete (notizie fresche); l'ultima copia buona resta in «dati» con l'indirizzo SENZA ?t=…
  // (prima ogni apertura ne salvava una copia nuova da 4-5 MB e il telefono si riempiva)
  if (u.pathname.includes("/data/")) {
    const chiave = u.origin + u.pathname;
    e.respondWith(fetch(req).then((res) => {
      if (res.ok && res.status === 200) { const copy = res.clone(); e.waitUntil(caches.open("dati").then((c) => c.put(chiave, copy)).catch(() => {})); }
      return res;
    }).catch(() => caches.open("dati").then((c) => c.match(chiave)).then((m) => m || new Response("{}", { headers: { "content-type": "application/json" } }))));
    return;
  }
  // file dell'app con il numero di versione: prima dal telefono (non cambiano finché non esce una versione nuova)
  if (u.searchParams.has("v")) {
    e.respondWith(caches.open(VERSIONE).then((c) => c.match(req).then((m) => m || fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }))));
    return;
  }
  // la pagina e il resto: dalla rete per avere sempre la versione nuova, ma se la rete è lentissima (segnale debole)
  // dopo 4 s si apre la copia sul telefono invece di restare bianchi; la rete intanto aggiorna la copia
  const rete = fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSIONE).then((c) => c.put(req, copy)); }
    return res;
  });
  const copia = () => caches.match(req).then((m) => m || (req.mode === "navigate" ? caches.match("index.html") : null));
  e.respondWith(new Promise((ok, no) => {
    let fatto = false;
    const t = setTimeout(() => copia().then((m) => { if (m && !fatto) { fatto = true; ok(m); } }), 4000);
    rete.then((r) => { if (!fatto) { fatto = true; clearTimeout(t); ok(r); } }).catch(() => copia().then((m) => { if (fatto) return; fatto = true; clearTimeout(t); m ? ok(m) : no(new Error("offline")); }));
  }));
});
