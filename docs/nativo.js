/* v302 — Ponte con le funzioni native dell'APK (guscio Capacitor). Nel browser e nella PWA non fa nulla.
   Nell'APK la WebView non sa scaricare file creati dall'app (blob:) né aprire certi selettori: qui
   1) ogni «scarica» (link con download) salva il file nella memoria temporanea del telefono e apre il foglio «Condividi/Salva»
      di Android (Salva in File, Drive, WhatsApp…);
   2) i plugin nativi (selettore file, file, condividi) si chiamano con NativoApk.plugin(nome). */
(function () {
  const C = window.Capacitor, nativo = !!(C && C.isNativePlatform && C.isNativePlatform());
  const plugin = (n) => { try { if (!C) return null; if (C.isPluginAvailable && !C.isPluginAvailable(n)) return null; return (C.registerPlugin ? C.registerPlugin(n) : (C.Plugins || {})[n]) || null; } catch (e) { return null; } };
  const b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); };
  async function salva(href, nome) {
    const Fs = plugin("Filesystem"), Sh = plugin("Share"); if (!Fs || !Sh) throw new Error("mancano i pezzi nativi (reinstalla l'ultimo APK)");
    const blob = await (await fetch(href)).blob(), path = "scarichi/" + (nome || "file").replace(/[^\w.\- àèéìòù]/gi, "_"), PEZZO = 3 * 1024 * 1024; let uri = "";
    for (let o = 0, primo = true; o < blob.size || primo; o += PEZZO, primo = false) {
      const d = b64(new Uint8Array(await blob.slice(o, o + PEZZO).arrayBuffer()));
      if (primo) { const r = await Fs.writeFile({ path, data: d, directory: "CACHE", recursive: true }); uri = r.uri; } else await Fs.appendFile({ path, data: d, directory: "CACHE" });
    }
    await Sh.share({ title: nome, dialogTitle: "Salva o condividi «" + nome + "»", url: uri });
  }
  window.NativoApk = { nativo, plugin, salva, disponibile: (n) => !!plugin(n) };
  if (!nativo) return;

  // 🎙️ v440 dettatura nativa: la WebView di Android non ha il riconoscimento vocale del browser. Se l'APK ha il plugin nativo,
  // si crea qui un «SpeechRecognition» che lo usa, e tutta l'app (chat, Home, mappa, sopralluogo) detta senza altre modifiche.
  try {
    const SRp = plugin("SpeechRecognition");
    if (SRp && !window.SpeechRecognition && !window.webkitSpeechRecognition) {
      class SRNativo {
        constructor() { this.lang = "it-IT"; this.continuous = false; this.interimResults = true; this.onresult = this.onerror = this.onend = this.onstart = null; this._att = false; this._h = []; }
        _ev(n, e) { try { if (typeof this[n] === "function") this[n](e); } catch (x) { /* un errore del gestore non ferma la dettatura */ } }
        _ris(txt, fin) { const r = [{ transcript: txt, confidence: 0.9 }]; r.isFinal = fin; return { resultIndex: 0, results: [r] }; }
        async start() {
          if (this._att) return; this._att = true; const self = this;
          try {
            let p = await SRp.checkPermissions(); if (!p || p.speechRecognition !== "granted") p = await SRp.requestPermissions();
            if (!p || p.speechRecognition !== "granted") { this._ev("onerror", { error: "not-allowed" }); this._fine(); return; }
            this._h.push(await SRp.addListener("partialResults", (e) => { const t = (e && (e.accumulatedText || (e.matches || [])[0])) || ""; if (t && self.interimResults) self._ev("onresult", self._ris(t, false)); }));
            this._h.push(await SRp.addListener("error", (e) => { self._ev("onerror", { error: /no.?match|no.?speech|timeout/i.test(String(e && e.message || e)) ? "no-speech" : "network" }); }));
            this._ev("onstart", {});
            const r = await SRp.start({ language: this.lang || "it-IT", maxResults: 1, partialResults: true, popup: false, addPunctuation: true });
            const t = ((r && r.matches) || [])[0]; if (t) this._ev("onresult", this._ris(t, true));
          } catch (e) { this._ev("onerror", { error: /permission|denied/i.test(String(e && e.message)) ? "not-allowed" : "no-speech" }); }
          this._fine();
        }
        async _fine() { this._att = false; for (const h of this._h) { try { await h.remove(); } catch (e) { /* già tolto */ } } this._h = []; this._ev("onend", {}); }
        stop() { try { SRp.stop(); } catch (e) { /* già fermo */ } }
        abort() { try { SRp.forceStop ? SRp.forceStop({}) : SRp.stop(); } catch (e) { /* già fermo */ } }
      }
      window.SpeechRecognition = SRNativo; window.webkitSpeechRecognition = SRNativo; window.NativoApk.dettaturaNativa = true;
    }
  } catch (e) { /* senza il pezzo nativo resta la dettatura del browser o Whisper */ }

  // 📤 v309: «Condividi → Super Agente» anche nell'APK (WhatsApp, Gmail, Galleria, File…): i file arrivano dal plugin come copie nella cache,
  // si mettono nella stessa cache «condivisi» della PWA e si apre la schermata che li propone per la pratica giusta
  async function suCondiviso(ev) {
    const Fs = plugin("Filesystem"); if (!ev || !Fs) return;
    const testo = [ev.title].concat(ev.texts || []).filter((x) => typeof x === "string" && x.trim()).join("\n").slice(0, 4000);
    const c = await caches.open("condivisi"), t = Date.now(); let i = 0;
    for (const f of ev.files || []) {
      try {
        const path = /^[a-z]+:/i.test(f.uri) ? f.uri : "file://" + f.uri, r = await Fs.readFile({ path }), bin = atob(r.data), u = new Uint8Array(bin.length);
        for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k);
        await c.put(new Request("./condivisi/" + t + "-" + i++), new Response(new Blob([u], { type: f.mimeType || "application/octet-stream" }), { headers: { "content-type": f.mimeType || "application/octet-stream", "x-nome": encodeURIComponent(f.name || "file"), "x-testo": encodeURIComponent(testo.slice(0, 1500)) } }));
        try { await Fs.deleteFile({ path }); } catch (e) { /* la cache si pulisce da sola */ }
      } catch (e) { /* un file illeggibile non ferma gli altri */ }
    }
    if (!i && testo) await c.put(new Request("./condivisi/" + t + "-t"), new Response(testo, { headers: { "content-type": "text/plain;charset=utf-8", "x-nome": encodeURIComponent("Testo condiviso"), "x-testo": "" } }));
    if (i || testo) location.href = new URL("./?vai=condivisi", location.href).href;
  }
  window.NativoApk._condiviso = suCondiviso;
  try { const ST = plugin("CapacitorShareTarget"); if (ST && ST.addListener) ST.addListener("shareReceived", (ev) => { suCondiviso(ev).catch(() => {}); }); } catch (e) { /* senza condivisione nativa */ }
  // ✨ v310: Gemini Nano nel catalogo dei modelli sul telefono, solo se Android lo supporta (controllo vero con il plugin)
  setTimeout(async () => {
    const Pn = plugin("GeminiNano"); if (!Pn) return;
    try { const r = await Pn.stato(); localStorage.setItem("apk_nano_stato", r.stato + (r.msg ? ": " + r.msg : "")); if (r.stato !== "non_supportato" && r.stato !== "errore" && window.Locale && window.Locale.cat && !window.Locale.cat.some((x) => x.id === "nano:aicore")) window.Locale.cat.unshift({ id: "nano:aicore", nome: "✨ Gemini Nano (Android)", mb: 0, nano: true, nota: "Il modello di Google dentro Android: parte subito, consuma poco e non esce niente dal telefono. Risposte brevi (contesto piccolo)." }); } catch (e) { localStorage.setItem("apk_nano_stato", "errore: " + (String((e && e.message) || e).slice(0, 120) || "il plugin non ha risposto")); }
  }, 1500);
  // 🔗 v318: collegamenti dall'esterno (scorciatoie sull'icona, tasto nel pannello rapido): superagente://vai/<dove> → ?vai=<dove>
  const vaiA = (u) => { const m = String(u || "").match(/^superagente:\/\/vai\/([a-z0-9:_-]+)/i); if (m) location.href = new URL("./?vai=" + m[1], location.href).href; };
  try { const A = plugin("App"); if (A) { A.addListener("appUrlOpen", (e) => vaiA(e && e.url)); if (A.getLaunchUrl) A.getLaunchUrl().then((r) => { if (r && r.url) vaiA(r.url); }).catch(() => {}); } } catch (e) { /* senza collegamenti esterni */ }
  window.NativoApk._vai = vaiA;
  // 🔄 v306: avviso «c'è un nuovo APK»: il guscio ha un numero (versionCode = numero della costruzione); la pagina Releases dice qual è l'ultimo.
  // Le versioni dell'app web arrivano da sole (il guscio carica il sito): l'APK nuovo serve solo quando cambiano le parti native.
  const REPO = "francescocaruso487-tech/super-agente";
  window.NativoApk.nuovoApk = () => { try { return JSON.parse(localStorage.getItem("apk_nuovo") || "null"); } catch (e) { return null; } };
  window.NativoApk.controllaApk = async function () {
    const App = plugin("App"); if (!App) return null;
    const mio = +((await App.getInfo()).build || 0); let ult = null;
    for (const tag of ["apk", "apk-prova"]) {
      try { const r = await fetch(`https://api.github.com/repos/${REPO}/releases/tags/${tag}`); if (!r.ok) continue; const j = await r.json(), m = String(j.body || "").match(/guscio (\d+)/), a = (j.assets || []).find((x) => /\.apk$/.test(x.name)); if (m && a) { ult = { n: +m[1], url: a.browser_download_url, tag }; break; } } catch (e) { /* senza rete */ }
    }
    localStorage.setItem("apk_ctrl", String(Date.now())); localStorage.setItem("apk_mio", String(mio)); localStorage.setItem("apk_ult", ult ? String(ult.n) : "");
    if (ult && ult.n > mio) localStorage.setItem("apk_nuovo", JSON.stringify({ ...ult, mio })); else localStorage.removeItem("apk_nuovo");
    return window.NativoApk.nuovoApk();
  };
  window.NativoApk.scaricaApk = async function () { const n = window.NativoApk.nuovoApk(), B = plugin("Browser"); if (!n) return; if (B) await B.open({ url: n.url }); else window.open(n.url, "_blank"); };
  // si controlla all'apertura e ogni volta che si torna nell'app, al massimo ogni 20 minuti (v309: prima era ogni 6 ore e un controllo fatto troppo presto nascondeva l'APK nuovo)
  const controllaSeServe = () => { if (Date.now() - (+localStorage.getItem("apk_ctrl") || 0) > 3 * 6e4) window.NativoApk.controllaApk().then(() => { window.dispatchEvent(new Event("apk-nuovo")); }).catch(() => {}); };
  // v351: appena si apre l'app si confronta SUBITO la versione nativa installata con l'avviso salvato: se hai appena installato l'APK nuovo il banner sparisce da solo
  const sincronizzaApk = async () => { try { const App = plugin("App"); if (!App) return; const mio = +((await App.getInfo()).build || 0); localStorage.setItem("apk_mio", String(mio)); const n = window.NativoApk.nuovoApk(); if (n && n.n <= mio) { localStorage.removeItem("apk_nuovo"); window.dispatchEvent(new Event("apk-nuovo")); } } catch (e) { /* resta com'era */ } };
  sincronizzaApk().then(() => { localStorage.setItem("apk_ctrl", "0"); controllaSeServe(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) sincronizzaApk(); });
  setTimeout(controllaSeServe, 6000); document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(controllaSeServe, 1500); });
  // archivio protetto: nell'APK si chiede da soli, una volta per avvio (se il telefono rifiuta, lo diciamo nella Diagnosi)
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then((v) => { try { localStorage.setItem("apk_persist", v ? "1" : "0"); } catch (e) { /* pieno */ } }).catch(() => {}); } catch (e) { /* no */ }
  // widget e notifiche: la Home passa il riassunto dello studio (senza nomi di clienti) e qui diventa widget sulla schermata Home + promemoria locali
  let ultima = "";
  window.NativoApk.sincronizza = async function (S) {
    if (!S) return;
    const righe = [S.aperte + " pratiche aperte"].concat(S.scadute.length ? [S.scadute.length + " scadenze passate"] : [], S.settimana.slice(0, 4).map((c) => String(c.d || "").slice(5, 10).split("-").reverse().join("/") + (c.h ? " " + c.h : "") + " · " + String(c.t || "").slice(0, 48)));
    const sig = JSON.stringify([righe, S.settimana.map((c) => [c.d, c.h, c.t])]); if (sig === ultima) return; ultima = sig;
    const Pr = plugin("Preferences"); if (Pr) { try { await Pr.set({ key: "widget_testo", value: JSON.stringify({ titolo: "Il tuo studio", righe, agg: Date.now() }) }); } catch (e) { /* senza widget */ } }
    const LN = plugin("LocalNotifications"); if (!LN || localStorage.getItem("apk_notifiche") === "no") return;
    try {
      let pm = await LN.checkPermissions(); if (pm.display === "prompt" || pm.display === "prompt-with-rationale") pm = await LN.requestPermissions(); if (pm.display !== "granted") return;
      const pend = await LN.getPending(); if (pend.notifications && pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map((n) => ({ id: n.id })) });
      const ora = Date.now(), N = [];
      S.settimana.slice(0, 40).forEach((c, i) => {
        const [a, m, g] = String(c.d || "").split("-").map(Number); if (!a) return;
        const [hh, mm] = c.h ? String(c.h).split(":").map(Number) : [8, 0], quando = new Date(a, m - 1, g, hh || 8, mm || 0);
        if (c.h) quando.setHours(quando.getHours() - 1); // con l'ora: un'ora prima
        if (window.Notifiche) { if (!window.Notifiche.cfg().locali) return; const q2 = window.Notifiche.fuoriSilenzio(quando); quando.setTime(q2.getTime()); } // v347: orari silenziosi
        if (quando.getTime() > ora + 60000) N.push({ id: 1000 + i, title: "📅 Scadenza", body: String(c.t || "").slice(0, 80), schedule: { at: quando, allowWhileIdle: true } });
      });
      if (N.length) await LN.schedule({ notifications: N });
    } catch (e) { /* le notifiche restano quelle di ntfy/Telegram */ }
  };
  const orig = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute("download") && /^(blob:|data:)/.test(this.href)) {
      const href = this.href, nome = this.getAttribute("download") || "file";
      salva(href, nome).catch((e) => { const m = String((e && e.message) || e); if (!/cancel|dismiss/i.test(m)) alert("Non riesco a salvare «" + nome + "»: " + m); });
      return;
    }
    return orig.apply(this, arguments);
  };
})();

// 📐 v351 area sicura: con foro della fotocamera e barra di stato (One UI 9) l'app è a tutto schermo. Se la pagina non riceve i margini dal sistema (env = 0) si mette un margine di riserva in alto.
(function () {
  const r = document.documentElement;
  const misura = () => { const p = document.createElement("div"); p.style.cssText = "position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top,0px);visibility:hidden"; document.body.appendChild(p); const h = parseFloat(getComputedStyle(p).paddingTop) || 0; p.remove(); return h; };
  const applica = () => { try { const nat = window.NativoApk && window.NativoApk.nativo; if (!nat || !document.body) return; const h = misura(); r.style.setProperty("--sat", h >= 20 ? h + "px" : "36px"); r.classList.add("sat-ok"); } catch (e) { /* resta env() */ } };
  window.addEventListener("DOMContentLoaded", applica); window.addEventListener("resize", applica); window.addEventListener("orientationchange", () => setTimeout(applica, 300)); setTimeout(applica, 800);
})();
