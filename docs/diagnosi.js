/* 🩺 Diagnosi delle funzioni (v300): funzione per funzione mostra cosa va e cosa no in QUESTO ambiente (Chrome, app installata, guscio Android/APK),
   e per ogni cosa che manca dice quale ripiego la mantiene viva. Serve a passare all'APK senza perdere niente: la PWA resta finché
   da questa schermata non risulta che ogni funzione ha o la sua via o il suo ripiego. «Copia il rapporto» lo manda a Claude. Nessun dato esce. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const S = { R: null, corso: false, msg: "" };
  const lg = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const ambiente = () => {
    const cap = !!(window.Capacitor && (window.Capacitor.isNativePlatform ? window.Capacitor.isNativePlatform() : true)), ua = navigator.userAgent || "";
    const std = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone;
    return cap ? "App Android (guscio APK)" : /; wv\)/.test(ua) ? "Visore web dentro un'app (WebView)" : std ? "App installata dal browser (PWA)" : "Browser";
  };
  const SIMD = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);
  const perm = async (nome) => { try { return (await navigator.permissions.query({ name: nome })).state; } catch (e) { return ""; } };
  // ogni prova: { k: gruppo, n: nome, ok: bool, det: dettaglio, rip: ripiego se manca }
  async function prove() {
    const R = [], P = (k, n, ok, det, rip) => R.push({ k, n, ok: !!ok, det: det || "", rip: rip || "" });
    // — IA sul telefono
    let gpu = false, gdet = "WebGPU non disponibile";
    try { if (navigator.gpu) { const a = await navigator.gpu.requestAdapter(); gpu = !!a; gdet = a ? "scheda grafica raggiungibile" : "WebGPU presente ma senza scheda"; } } catch (e) { gdet = "errore: " + String(e.message || e).slice(0, 60); }
    P("IA sul telefono", "IA locale veloce (Qwen, Gemma, Phi sulla scheda grafica)", gpu, gdet, "I modelli girano comunque sul processore con wllama (più lenti); in alternativa l'IA di Gemini Nano nativa (onda 3).");
    let simd = false; try { simd = WebAssembly.validate(SIMD); } catch (e) { /* no */ }
    P("IA sul telefono", "Motore sul processore (modelli senza filtri, wllama)", !!window.WebAssembly && simd, simd ? "WebAssembly con SIMD" : "senza SIMD: molto lento", "IA online con la ricerca web, come oggi.");
    const gg = []; try { gg.push(...JSON.parse(lg("loc_gguf_ok") || "[]")); } catch (e) { /* vuoto */ }
    P("IA sul telefono", "Modelli senza filtri scaricati", true, gg.length ? gg.length + " scaricati" : "nessuno (si scaricano solo da «IA sul telefono → Usa»)", "");
    // — Voce
    const vs = ("speechSynthesis" in window) ? speechSynthesis.getVoices().filter((v) => /^it/i.test(v.lang)) : [];
    P("Voce", "Voce italiana del telefono", vs.length > 0, vs.length ? vs.length + " voci (" + (vs.some((v) => v.localService) ? "anche sul telefono" : "solo di rete") + ")" : ("speechSynthesis" in window ? "nessuna voce italiana" : "lettura a voce non disponibile"), "La voce migliore Piper (offline) sostituisce quella del telefono.");
    const opfs = !!(navigator.storage && navigator.storage.getDirectory);
    P("Voce", "Archivio privato per voci e modelli (OPFS)", opfs, opfs ? "disponibile" : "mancante", "Senza questo la voce Piper non si può installare: resta la voce del telefono.");
    const pi = window.VocePiper && window.VocePiper.installata && window.VocePiper.installata();
    P("Voce", "Voce migliore Piper installata", true, pi ? "installata: " + pi : "non scaricata (tasto «Scarica la voce migliore» nel lettore)", "");
    // — Dettatura
    const sr = !!(window.SpeechRecognition || window.webkitSpeechRecognition), mic = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia), pm = await perm("microphone");
    P("Dettatura", "Microfono della Home (riconoscimento vocale del browser)", sr, sr ? "disponibile" : "manca nel visore web", "Dettatura con Whisper sul telefono (già nell'app) oppure plugin nativo.");
    P("Dettatura", "Microfono per registrare (Whisper, riunioni)", mic, mic ? "permesso: " + (pm || "da chiedere") : "mancante", "Plugin nativo del microfono nel guscio.");
    // — Scanner e foto
    const pc = await perm("camera");
    P("Scanner e foto", "Fotocamera (Scanner, sopralluogo)", !!mic, mic ? "permesso: " + (pc || "da chiedere") : "mancante", "Il selettore di file dell'app apre la fotocamera di sistema.");
    P("Scanner e foto", "Scelta di file e PDF", true, "campo file standard", "");
    // — Dati
    let idb = false; try { idb = !!window.indexedDB; } catch (e) { /* no */ }
    P("Dati", "Archivio dei documenti e della Biblioteca (IndexedDB)", idb, idb ? "disponibile" : "mancante", "");
    let pers = false; try { pers = !!(navigator.storage && navigator.storage.persisted && await navigator.storage.persisted()) || !!(window.NativoApk && window.NativoApk.nativo); } catch (e) { /* no */ }
    P("Dati", "Archivio protetto (il telefono non lo cancella)", pers, pers ? "protetto" : "non protetto: tocca «Proteggi» in IA sul telefono" + (localStorage.getItem("apk_persist") === "0" ? " (nell'APK la richiesta automatica è stata rifiutata: la copia di sicurezza è il paracadute)" : ""), "Copia di sicurezza (.zip) regolare.");
    let q = ""; try { const e = await navigator.storage.estimate(); q = `${Math.round(e.usage / 1048576)} MB usati su ${Math.round(e.quota / 1073741824)} GB`; } catch (e) { /* no */ }
    P("Dati", "Spazio disponibile", !!q, q || "non misurabile", "");
    // — Offline e aggiornamenti
    P("Offline", "Funzionamento senza rete (Service Worker)", "serviceWorker" in navigator, ("serviceWorker" in navigator ? (navigator.serviceWorker.controller ? "attivo" : "registrato, parte al prossimo avvio") : "mancante"), "Nel guscio APK l'app si apre anche senza rete con la copia in memoria.");
    P("Offline", "Mappe senza internet", idb && ("caches" in window), "usa l'archivio dell'app", "");
    // — Avvisi e collegamento
    const nt = "Notification" in window, LN = window.NativoApk && window.NativoApk.disponibile("LocalNotifications");
    P("Avvisi", "Notifiche dell'app", nt || LN, LN ? "notifiche locali native del guscio (scadenze e agenda)" : nt ? "permesso: " + Notification.permission : "non disponibili nel visore", "Le notifiche ntfy e Telegram arrivano comunque (app separate). Nel guscio: notifiche locali native.");
    if (window.NativoApk && window.NativoApk.nativo) { try { await window.NativoApk.controllaApk(); } catch (e) { /* senza rete resta il dato di prima */ } const mio = localStorage.getItem("apk_mio") || "?", ult = localStorage.getItem("apk_ult"), nu = window.NativoApk.nuovoApk(); P("Telefono", "Versione nativa dell'APK (guscio)", !nu, `guscio ${mio}` + (ult ? ` · ultimo pubblicato ${ult}` : " · non riesco a leggere l'ultimo pubblicato") + (nu ? " · C'È UN APK NUOVO: Altro → Strumenti IA → Gestore IA → «Controlla se c'è un nuovo APK»" : " · aggiornato"), "Scarica l'APK nuovo dalla pagina Releases."); }
    if (window.NativoApk && window.NativoApk.nativo) { const ns = localStorage.getItem("apk_nano_stato") || (window.NativoApk.disponibile("GeminiNano") ? "controllo in corso" : "parte nativa assente: serve l'APK nuovo"), nok = /^(disponibile|da_scaricare|in_scarico)/.test(ns); P("IA sul telefono", "Gemini Nano di Android (AICore)", nok, (/NullPointer/.test(ns) ? "AICore non risponde alle app su questo telefono (errore interno di Android: Gemini Nano non è esposto ad app di terzi). Nessun danno: restano i modelli sul processore e sulla scheda grafica" : /^errore/.test(ns) ? ns + " — controlla che «Google AICore» sia aggiornato dal Play Store e riapri l'app" : ns).replace("da_scaricare", "da scaricare (si scarica da «IA sul telefono → Usa»)").replace("non_supportato", "non supportato da questo telefono"), "Restano i modelli sul processore e sulla scheda grafica."); }
    { const pen = window.Penna, largo = pen && pen.schermoLargo(), fine = pen && pen.haPenna(); P("Telefono", "Penna, tastiera e schermo largo (S Pen, DeX)", !!pen, pen ? [fine ? "penna o mouse" : "solo dito", largo ? "schermo largo attivo (Home a 2 colonne)" : "schermo normale", "scorciatoie: / o Ctrl+K, Alt+1…5, Esc"].join(" · ") : "modulo mancante", "Si usa il dito come sempre."); }
    P("Avvisi", "Posizione GPS (sopralluogo)", !!navigator.geolocation, navigator.geolocation ? "disponibile" : "mancante", "Posizione scelta sulla mappa.");
    P("Avvisi", "Condividere e incollare", !!(navigator.share || navigator.clipboard), [navigator.share ? "condividi" : "", navigator.clipboard ? "appunti" : ""].filter(Boolean).join(" + ") || "mancanti", "Copia manuale del testo.");
    P("Avvisi", "Ricevere file condivisi da altre app Android", true, "dichiarato nel manifest (share target)", "Nel guscio: ricezione nativa.");
    // — Dispositivo
    P("Telefono", "Memoria e processore", true, `${navigator.deviceMemory ? "≥ " + navigator.deviceMemory + " GB (stima del browser)" : "memoria non dichiarata"} · ${navigator.hardwareConcurrency || "?"} core`, "");
    return R;
  }
  const rapporto = () => { const R = S.R || []; return `Diagnosi funzioni · v${window.VERSIONE_APP || "?"} · ${ambiente()} · ${new Date().toLocaleString("it-IT")}\n` + R.map((x) => `${x.ok ? "OK " : "MANCA"} | ${x.k} | ${x.n} | ${x.det}${x.ok ? "" : " | ripiego: " + (x.rip || "nessuno")}`).join("\n"); };
  function render() {
    const o = $("#dg-ov"); if (!o) return; const R = S.R;
    let corpo = "";
    if (!R) corpo = `<p class="ass-nota">⏳ Controllo le funzioni…</p>`;
    else {
      const manca = R.filter((x) => !x.ok), senza = manca.filter((x) => !x.rip), gruppi = [...new Set(R.map((x) => x.k))];
      corpo = `<p class="ass-nota"><b>${esc(ambiente())}</b> · ${R.length - manca.length} funzioni vanno, ${manca.length} mancano${manca.length ? `, e <b>${manca.length - senza.length}</b> hanno un ripiego` : ""}${senza.length ? `, <b>${senza.length} senza ripiego</b>` : ""}.</p>`
        + gruppi.map((g) => `<h3 class="bib-h">${esc(g)}</h3>` + R.filter((x) => x.k === g).map((x) => `<div class="ass-comp"><span><b>${x.ok ? "✅" : "❌"} ${esc(x.n)}</b><small>${esc(x.det)}${x.ok || !x.rip ? "" : `<br>↪ Ripiego: ${esc(x.rip)}`}</small></span></div>`).join("")).join("");
    }
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🩺 Diagnosi delle funzioni</b><button class="mini" data-dg-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Mostra cosa funziona in questo ambiente e, dove manca qualcosa, quale ripiego mantiene viva la funzione. Prima di passare all'app Android si guarda qui.</p>${corpo}
      <div class="ass-az"><button class="mini" data-dg-ric>🔄 Ricontrolla</button><button class="mini" data-dg-copia${R ? "" : " disabled"}>📋 Copia il rapporto</button></div>${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}</div>`;
  }
  async function carica() { if (S.corso) return; S.corso = true; S.R = null; S.msg = ""; render(); try { S.R = await prove(); } catch (e) { S.R = []; S.msg = "Controllo interrotto: " + String(e.message || e).slice(0, 80); } S.corso = false; render(); }
  async function apri() { let o = $("#dg-ov"); if (!o) { o = document.createElement("div"); o.id = "dg-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Diagnosi delle funzioni"); document.body.appendChild(o); document.body.style.overflow = "hidden"; } render(); await carica(); }
  function chiudi() { const o = $("#dg-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-diagnosi]")) { apri(); return; }
    if (!b("#dg-ov")) return;
    if (b("[data-dg-x]")) { chiudi(); return; }
    if (b("[data-dg-ric]")) { await carica(); return; }
    if (b("[data-dg-copia]")) { const t = rapporto(); try { await navigator.clipboard.writeText(t); S.msg = "Rapporto copiato: incollalo a Claude."; } catch (x) { S.msg = "Non riesco a copiare da solo: seleziona il testo e copialo."; } render(); }
  });
  window.Diagnosi = { apri, chiudi, prove, rapporto, ambiente };
})();
