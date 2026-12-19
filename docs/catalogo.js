/* 🧰 Catalogo strumenti (v239, dalla «quarta lista» di ChatGPT: Tool Manager / Tool Registry): una scheda per ogni strumento dell'app
   (IA online, modelli sul telefono, bot, fonti di dati, pannelli) con: cosa fa, dove gira, se serve una chiave, costo, stato adesso, cosa usare se si rompe.
   Le prove NON consumano richieste delle IA: controllano solo che la chiave ci sia e che i dati dei bot siano freschi. Le chiavi non si mostrano mai. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const raw = (k) => { try { const v = localStorage.getItem(k); if (v == null) return ""; try { const j = JSON.parse(v); return typeof j === "string" ? j.trim() : (j ? String(j) : ""); } catch (e) { return String(v).trim(); } } catch (e) { return ""; } };
  const ORE = 3600e3;
  // chiave = chiave del telefono che serve; dato = file del bot con campo «aggiornato»; mod = pannello/oggetto che deve esistere; ore = massimo di età dei dati
  const T = [
    { g: "IA online", id: "gemini", n: "Gemini (Google)", f: "IA per documenti allegati e ricerca web; l'ultima del giro.", k: "ass_key", alt: "OpenRouter, Groq, Cohere" },
    { g: "IA online", id: "openrouter", n: "OpenRouter", f: "Modelli gratuiti a rotazione, prima IA quando aspetti tu (50 richieste al giorno).", k: "ass_okey", alt: "Groq, Cohere, Gemini" },
    { g: "IA online", id: "groq", n: "Groq", f: "IA molto veloce, circa 1000 richieste al giorno gratis.", k: "ass_gkey", alt: "OpenRouter, Cohere" },
    { g: "IA online", id: "cohere", n: "Cohere", f: "IA gratuita di riserva, funziona dal telefono.", k: "ass_ckey", alt: "Groq, OpenRouter" },
    { g: "IA online", id: "zai", n: "Z.ai (GLM)", f: "IA di riserva; passa dal ponte Cloudflare.", k: "ass_zkey", ponte: true, alt: "Cohere, Groq" },
    { g: "IA online", id: "kilo", n: "Kilo", f: "IA gratuita (gruppo EXTRA); passa dal ponte.", k: "ass_kkey", ponte: true, libera: true, alt: "Requesty, SEA-LION" },
    { g: "IA online", id: "requesty", n: "Requesty", f: "Router (gruppo EXTRA): usa solo modelli che l'elenco ufficiale dà a prezzo zero.", k: "ass_rkey", alt: "Kilo, SEA-LION" },
    { g: "IA online", id: "nvidia", n: "NVIDIA", f: "Modelli gratuiti (gruppo EXTRA); passa dal ponte.", k: "ass_nkey", ponte: true, alt: "Requesty, SEA-LION" },
    { g: "IA online", id: "clod", n: "CLōD", f: "IA gratuita senza carta (gruppo EXTRA), 50 richieste al giorno.", k: "ass_clkey", alt: "Vaaya, Kilo" },
    { g: "IA online", id: "vaaya", n: "Vaaya", f: "IA gratuita senza carta (gruppo EXTRA), 200 mila token al giorno.", k: "ass_vakey", alt: "CLōD, Kilo" },
    { g: "IA online", id: "sealion", n: "SEA-LION", f: "IA gratuita (gruppo EXTRA).", k: "ass_lkey", alt: "Requesty, Kilo" },
    { g: "Ricerca web", id: "tavily", n: "Tavily", f: "Ricerca web gratuita per i lavori automatici (fonti [W1]).", k: "ass_tkey", alt: "Jina, poi Gemini con web" },
    { g: "Ricerca web", id: "jina", n: "Jina", f: "Lettura e ricerca web di riserva.", k: "ass_jkey", alt: "Tavily, poi Gemini con web" },
    { g: "Ponte e H24", id: "ponte", n: "Ponte Cloudflare", f: "Il Worker che aggira i blocchi del browser e fa l'ufficio H24 e Telegram.", k: "ass_ponte", alt: "Le IA che non hanno bisogno del ponte" },
    { g: "Ponte e H24", id: "omni", n: "OmniRoute", f: "Router IA su un tuo indirizzo (facoltativo, non serve Termux).", k: "ass_wurl", facolt: true, alt: "Gruppo EXTRA" },
    { g: "Sul telefono", id: "locale", n: "IA sul telefono (modelli locali)", f: "Modelli scaricati sul telefono con la staffetta; funzionano senza rete e per i dati riservati.", mod: "Locale", alt: "Le IA online" },
    { g: "Sul telefono", id: "biblioteca", n: "Biblioteca", f: "Archivio dei tuoi PDF con ricerca e citazione di pagina, si riempie da sola.", mod: "BIBLIO", alt: "Norme" },
    { g: "Sul telefono", id: "scanner", n: "Scanner", f: "Foto di documenti raddrizzate e lette.", mod: "Scanner", alt: "Biblioteca" },
    { g: "Sul telefono", id: "norme", n: "Norme", f: "Ricerca nei testi di legge e cosa è cambiato.", mod: "Norme", alt: "Normattiva" },
    { g: "Sul telefono", id: "registro", n: "Registro e autonomia", f: "Diario sigillato delle azioni e livelli di autonomia.", mod: "Registro", alt: "—" },
    { g: "Sul telefono", id: "ricette", n: "Ricette", f: "Procedure che hanno funzionato, riusabili come modelli.", mod: "Ricette", alt: "Modelli di pratica" },
    { g: "Sul telefono", id: "fatti", n: "Fatti delle pratiche", f: "Dati con stato attuale o superato.", mod: "Fatti", alt: "Note della pratica" },
    { g: "Sul telefono", id: "pianifica", n: "Pianificazione", f: "Carico delle settimane, linea del tempo, rischi e ore di tutte le pratiche.", mod: "Pianifica", alt: "Bacheca e cronoprogramma di ogni pratica" },
    { g: "Sul telefono", id: "registri", n: "Registri del mestiere", f: "Diario di cantiere, non conformità, manutenzioni, garanzie, preventivi.", mod: "RegistriMestiere", alt: "Verbale di sopralluogo, Faldone" },
    { g: "Sul telefono", id: "regole", n: "Regole automatiche", f: "Avvisi «se succede X» su scadenze, pratiche ferme e novità, quando l'app è aperta.", mod: "Regole", alt: "Ufficio H24, sentinelle, Telegram" },
    { g: "Sul telefono", id: "cassaforte", n: "Cassaforte delle chiavi", f: "Cifra le chiavi delle IA con una parola d'ordine; chiusa, nel telefono non restano in chiaro.", mod: "Cassaforte", alt: "Chiavi in chiaro come prima" },
    { g: "Sul telefono", id: "rapporto", n: "Rapporto di zona", f: "Luogo, vincoli, piani, novità, sentenze e appalti di una pratica in un solo rapporto, con ciò che non è verificato.", mod: "Rapporto", alt: "Scheda completa della mappa" },
    { g: "Sul telefono", id: "contratti", n: "Contratti", f: "Scadenze, importi, durate e clausole da guardare in un contratto, sul telefono e senza IA; commento facoltativo dell'avvocato.", mod: "Contratti", alt: "Biblioteca" },
    { g: "Sul telefono", id: "famiglia", n: "Persona e famiglia", f: "Scadenze dei documenti, spese di casa con totale annuo, manutenzioni e viaggi con controllo del passaporto, sul telefono e senza IA.", mod: "Famiglia", alt: "Registri del mestiere" },
    { g: "Sul telefono", id: "incarichi", n: "Incarichi (cervello centrale)", f: "Un lavoro complesso diventa un piano a passi: Biblioteca, tecnici, sintesi del capo; riprende solo i passi non finiti.", mod: "Orchestra", alt: "Dossier a più tecnici" },
    { g: "Sul telefono", id: "cantiere", n: "Cantiere", f: "Voci e SAL con IVA e ritenuta, costi e margine, magazzino con avviso sotto scorta, documenti di sicurezza con scadenze.", mod: "Cantiere", alt: "Registri del mestiere" },
    { g: "Sul telefono", id: "gestoreia", n: "IA sul telefono", f: "Tutti i modelli che girano nel telefono: scaricati, spazio, velocità provata, usa/prova/togli e consiglio.", mod: "GestoreIA", alt: "Studio → Avvisi → IA sul telefono" },
    { g: "Sul telefono", id: "aspetto", n: "Aspetto", f: "Testo e densità separati per Home, Notizie, Studio, Cerca e Altro, angoli più o meno tondi, barra in basso con o senza scritte o più bassa; si vede subito e si ripristina con un tasto.", mod: "Aspetto", alt: "Impostazioni" },
    { g: "Sul telefono", id: "diagnosi", n: "Diagnosi delle funzioni", f: "Mostra funzione per funzione cosa va e cosa no (IA locale, voce, microfono, fotocamera, archivio, notifiche) e il ripiego che mantiene viva ogni funzione; si copia il rapporto per Claude.", mod: "Diagnosi", alt: "Diagnosi delle funzioni" },
    { g: "Sul telefono", id: "wiki", n: "Wiki della Biblioteca", f: "Collega documenti, norme citate, Comuni e pratiche; mostra le norme che mancano e scarica la pagina .md.", mod: "Wiki", alt: "Biblioteca dello studio" },
    { g: "Sul telefono", id: "backup", n: "Backup completo", f: "Un file .zip con pratiche, allegati, foto dei sopralluoghi e Biblioteca, con ripristino.", mod: "Backup", alt: "Copia di sicurezza dello Studio (.json)" },
    { g: "Sul telefono", id: "approvazioni", n: "Azioni da approvare", f: "Le proposte dei moduli automatici: approvi o rifiuti, tutto nel registro.", mod: "Approvazioni", alt: "Avvisi e notifiche" },
    { g: "Sul telefono", id: "missioni", n: "Missioni", f: "Controlli periodici sul web che ti avvisano solo se la novità è importante (max 4 al giorno).", mod: "Missioni", alt: "Regole automatiche" },
    { g: "Sul telefono", id: "tabelle", n: "Testo in tabella per Excel", f: "Incolli un elenco o una tabella: colonne trovate da sole, totali e file .csv per Excel.", mod: "Tabelle", alt: "Ricopiare a mano" },
    { g: "Sul telefono", id: "dossier", n: "Dossier a più tecnici", f: "Una domanda a 2-4 mestieri, poi la sintesi del capo (usa richieste all'IA solo quando lo chiedi).", mod: "Dossier", alt: "Chat con un tecnico" },
    { g: "Sul telefono", id: "confronto", n: "Confronto in tabella", f: "Da 2 a 4 opzioni fianco a fianco, con il valore migliore evidenziato.", mod: "Confronto", alt: "Confronto a mano" },
    { g: "Sul telefono", id: "finanza", n: "Profilo del cliente (investimenti)", f: "Orizzonte, rischio sopportabile, scorta e obiettivo: i tecnici dei soldi consigliano su misura e ogni risposta ha l'avvertenza fissa e il controllo delle cifre senza fonte.", mod: "Finanza", alt: "Scrivere i dati nella chat" },
    { g: "Sul telefono", id: "umore", n: "Umore delle notizie", f: "Quanto sono positive o negative le notizie della settimana per settore, contando le parole dei titoli (senza IA).", mod: "Umore", alt: "Leggere la rassegna" },
    { g: "Sul telefono", id: "regia", n: "Regia delle risposte", f: "Contatore ai tecnici, risposta rapida o approfondita, domande prima di consigliare, guida alle IA piccole e diagnosi dei lavori falliti.", mod: "Regia", alt: "Chat con un tecnico" },
    { g: "Sul telefono", id: "sopralluogo", n: "Sopralluogo a voce", f: "Detti le constatazioni sul posto e prepari la relazione, senza IA.", mod: "Sopralluogo", alt: "Appunti nella pratica" },
    { g: "Sul telefono", id: "offline", n: "Mappe senza internet", f: "Zone di satellite salvate sul telefono, con tetto di spazio e dettaglio scelti da te.", mod: "MappeOffline", alt: "Mappa online" },
    { g: "Sul telefono", id: "calcoli", n: "Calcolatori", f: "Più di cinquanta calcoli fiscali, edili e di cantiere, senza IA.", mod: "CALCOLI", alt: "Chiedere al tecnico (usa gli stessi calcoli)" },
    { g: "Dati dei bot", id: "news", n: "Notizie (rassegna)", f: "Notizie smistate per argomento.", dato: "news", ore: 30, alt: "Sentinelle" },
    { g: "Dati dei bot", id: "sentenze", n: "Sentenze TAR e CdS", f: "Sentenze amministrative aperte.", dato: "sentenze", ore: 72, alt: "Notizie" },
    { g: "Dati dei bot", id: "norme_bot", n: "Norme (testi di legge)", f: "Testi aggiornati ogni mattina dal corpus pubblico.", dato: "norme/indice", ore: 72, alt: "Normattiva" },
    { g: "Dati dei bot", id: "appalti", n: "Appalti ANAC", f: "Avvisi di lavori e servizi tecnici in Campania.", dato: "appalti", ore: 72, alt: "Notizie" },
    { g: "Dati dei bot", id: "carburanti", n: "Distributori MIMIT", f: "Prezzi dei carburanti per la mappa.", dato: "carburanti", ore: 72, alt: "—" },
    { g: "Dati dei bot", id: "sentinelle", n: "Sentinelle degli enti", f: "Controllo delle pagine di Comuni e enti ogni 3 ore.", dato: "sentinelle", ore: 30, alt: "Notizie" },
    { g: "Dati dei bot", id: "radar", n: "Radar tecnologie", f: "Progetti nuovi su GitHub, GitLab, Codeberg e Hugging Face.", dato: "radar", ore: 24 * 10, alt: "—" },
  ];
  const S = { prove: {}, msg: "", dati: {} };
  const haMod = (m) => { try { return !!window[m]; } catch (e) { return false; } };
  const eta = (ms) => { const h = Math.round(ms / ORE); return h < 1 ? "meno di un'ora fa" : h < 48 ? h + " ore fa" : Math.round(h / 24) + " giorni fa"; };

  // stato di una scheda: {s: ok|manca|vecchio|spento|non letto, t: testo}
  function stato(t) {
    if (t.k) {
      const v = raw(t.k);
      if (!v && window.Cassaforte && window.Cassaforte.stato() === "chiusa" && !t.libera && !t.facolt && /^ass_[a-z0-9]*key$/.test(t.k)) return { s: "spento", t: "Cassaforte chiusa: sblocca per usarla" };
      if (v) return { s: "ok", t: "Pronta: " + (t.k === "ass_ponte" || t.k === "ass_wurl" ? "indirizzo impostato" : "chiave presente") };
      if (t.libera) return { s: "ok", t: "Funziona anche senza chiave" };
      return { s: t.facolt ? "spento" : "manca", t: t.facolt ? "Non attivo (facoltativo)" : "Manca la chiave: non viene usata" };
    }
    if (t.mod) return haMod(t.mod) ? { s: "ok", t: "Caricato" } : { s: "manca", t: "Non caricato" };
    if (t.dato) {
      const d = S.dati[t.id];
      if (!d) return { s: "non letto", t: "Da controllare" };
      if (d.err) return { s: "manca", t: "Non si legge: " + d.err };
      const età = Date.now() - d.ts;
      return età > t.ore * ORE ? { s: "vecchio", t: "Dati fermi da " + eta(età) } : { s: "ok", t: "Aggiornato " + eta(età) };
    }
    return { s: "non letto", t: "" };
  }
  async function leggiDato(t) {
    try {
      const r = await fetch("data/" + t.dato + ".json?t=" + Date.now(), { cache: "no-store" });
      if (!r.ok) throw new Error("risposta " + r.status);
      const j = await r.json(), ts = Date.parse(j.aggiornato || "");
      if (!ts) throw new Error("senza data");
      S.dati[t.id] = { ts };
    } catch (e) { S.dati[t.id] = { err: String(e.message || e).slice(0, 60) }; }
  }
  async function provaTutti() {
    S.msg = "Controllo in corso…"; render();
    await Promise.all(T.filter((t) => t.dato).map(leggiDato));
    const R = riepilogo();
    S.msg = `Controllo fatto: ${R.ok} pronti, ${R.bad} da guardare.`;
    if (window.Registro) window.Registro.annota("catalogo", `Prova del catalogo: ${R.ok} pronti, ${R.bad} da guardare`);
    render();
  }
  function riepilogo() { let ok = 0, bad = 0, sp = 0; T.forEach((t) => { const s = stato(t).s; if (s === "ok") ok++; else if (s === "spento" || s === "non letto") sp++; else bad++; }); return { ok, bad, sp, tot: T.length }; }
  const ICONA = { ok: "✅", manca: "❌", vecchio: "⏳", spento: "⚪", "non letto": "⚪" };
  function render() {
    const o = $("#cat-ov"); if (!o) return;
    const R = riepilogo(), gruppi = [...new Set(T.map((t) => t.g))];
    const scheda = (t) => { const st = stato(t); return `<div class="bib-r"><b>${ICONA[st.s]} ${esc(t.n)}</b><br><span>${esc(t.f)}</span><br><small class="ass-nota">${esc(st.t)} · ${t.dato ? "bot, gira da solo" : t.mod ? "sul telefono" : "online"} · costo: zero${t.k && !t.libera && !t.facolt ? " · serve la chiave" : ""}${t.ponte ? " · passa dal ponte" : ""}<br>Se si rompe: ${esc(t.alt)}</small></div>`; };
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🧰 Catalogo strumenti</b><button class="mini" data-cat-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Tutto quello che l'app usa, con lo stato di adesso. Il controllo non consuma richieste delle IA: guarda se le chiavi ci sono e se i dati dei bot sono freschi. Le chiavi non si vedono mai.</p>
      <p><b>${R.ok}</b> pronti su ${R.tot}${R.bad ? ` · <b>${R.bad}</b> da guardare` : ""}${R.sp ? ` · ${R.sp} spenti o da controllare` : ""}</p>
      <button class="mini ass-si" data-cat-prova>Controlla tutto</button>${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}
      ${gruppi.map((g) => `<h3 class="bib-h">${esc(g)}</h3>${T.filter((t) => t.g === g).map(scheda).join("")}`).join("")}</div>`;
  }
  function apri() { let o = $("#cat-ov"); if (!o) { o = document.createElement("div"); o.id = "cat-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Catalogo strumenti"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; render(); provaTutti(); }
  function chiudi() { const o = $("#cat-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-catalogo]")) { apri(); return; }
    if (!b("#cat-ov")) return;
    if (b("[data-cat-x]")) { chiudi(); return; }
    if (b("[data-cat-prova]")) provaTutti();
  });
  window.Catalogo = { apri, chiudi, schede: T, stato, riepilogo, provaTutti };
})();
