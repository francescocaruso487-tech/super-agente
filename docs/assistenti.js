/* Assistenti professionali: chat con IA (Google Gemini, chiave personale salvata solo sul telefono).
   Prima di rispondere cerca tra notizie, atti e bandi raccolti dall'app e li passa all'IA come aggiornamenti. */
(() => {
  const FIGURE = [
    { id: "commercialista", ic: "🧮", nome: "Commercialista", prof: ["commercialista", "tributarista", "revisore"],
      ruolo: "commercialista ed esperto fiscale: fisco di imprese, professionisti e privati, IVA, regimi (forfettario, ordinario), dichiarazioni, F24, scadenze fiscali, bonus e detrazioni edilizie, crediti d'imposta, contabilità, bilanci, società" },
    { id: "caf", ic: "🧾", nome: "Assistente CAF", prof: ["tributarista", "commercialista"],
      ruolo: "operatore esperto di CAF e patronato: 730, modello Redditi PF, ISEE, IMU, bonus per famiglie, assegno unico, detrazioni per spese sanitarie e casa, successioni semplici, RED, pratiche INPS, contratti di locazione e cedolare secca" },
    { id: "geometra", ic: "📐", nome: "Geometra", prof: ["geometra", "topografo", "valutatore", "dl"],
      ruolo: "geometra libero professionista: pratiche edilizie (CILA, CILAS, SCIA, permesso di costruire, SCA/agibilità), sanatorie e stato legittimo (Salva casa), catasto (DOCFA, PREGEO, volture, visure), rilievi, computi metrici, stime, successioni immobiliari, condominio, sicurezza in cantiere" },
    { id: "ingegnere", ic: "🏗️", nome: "Ingegnere", prof: ["ingegnere", "collaudatore", "dl", "certificatore", "energy"],
      ruolo: "ingegnere civile e strutturista: NTC 2018 e circolare 2019, sismica e deposito/autorizzazione al Genio Civile (in Campania), collaudi, direzione lavori, impianti, efficienza energetica (APE, Legge 10), antincendio, appalti pubblici e codice dei contratti" },
    { id: "architetto", ic: "🏛️", nome: "Architetto", prof: ["architetto"],
      ruolo: "architetto: progettazione, urbanistica, PUC e strumenti urbanistici, vincoli paesaggistici e autorizzazione paesaggistica, beni culturali, Testo unico edilizia, pratiche edilizie, superbonus e bonus edilizi" },
    { id: "perito", ic: "🔍", nome: "Perito / CTU", prof: ["perito", "valutatore", "impiantista"],
      ruolo: "perito estimatore, perito industriale e consulente tecnico (CTU/CTP): stime immobiliari, perizie giurate, accertamento tecnico, impianti (DM 37/08, dichiarazioni di conformità), sinistri e danni" },
    { id: "sicurezza", ic: "🦺", nome: "Sicurezza (CSE/RSPP)", prof: ["cse", "rspp", "capocantiere"],
      ruolo: "coordinatore della sicurezza e RSPP: D.Lgs 81/2008, PSC, POS, notifica preliminare, patente a crediti in edilizia, DUVRI, formazione obbligatoria, DVR, sanzioni" },
    { id: "lavoro", ic: "👔", nome: "Consulente del lavoro", prof: ["consulente_lavoro", "hr"],
      ruolo: "consulente del lavoro: contratti (CCNL edilizia e altri), assunzioni, buste paga, DURC, Cassa Edile, INPS, INAIL, licenziamenti, ammortizzatori, sanzioni" },
    { id: "avvocato", ic: "⚖️", nome: "Avvocato", prof: ["avvocato", "curatore", "condominio"],
      ruolo: "avvocato civilista e amministrativista: contratti, appalti privati, vizi e difformità, condominio, locazioni, recupero crediti, ricorsi al TAR contro atti comunali, abusi edilizi, responsabilità professionale, termini processuali" },
    { id: "notaio", ic: "✒️", nome: "Notaio", prof: ["notaio", "agente_imm", "mutui"],
      ruolo: "notaio: compravendite, conformità urbanistica e catastale negli atti, ipoteche e mutui, donazioni, successioni, costituzione di società, imposte di registro/ipotecarie/catastali, prima casa" },
  ];
  const STOP = new Set("il lo la i gli le un uno una di a da in con su per tra fra e o ma se che chi cui non come cosa quale quali quanto quando dove perché perche è sono ho hai ha abbiamo mi ti ci vi si del dello della dei degli delle al allo alla ai agli alle dal dallo dalla dai dagli dalle nel nello nella nei negli nelle sul sullo sulla sui sugli sulle col questo questa questi queste quello quella devo posso serve servono fare faccio può puo deve io tu lui lei noi voi loro mio mia suo sua più piu anche ancora già gia ogni tutto tutti tutte".split(" "));
  const K = { key: "ass_key", chat: "ass_chat", fig: "ass_fig", mod: "ass_modello" };
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const A = { fig: get(K.fig, "geometra"), chat: get(K.chat, {}), bozza: "", attesa: false, errore: "", impost: false };
  const API = "https://generativelanguage.googleapis.com/v1beta";
  const figura = () => FIGURE.find((f) => f.id === A.fig) || FIGURE[0];
  // ---------- archivio pratiche (solo su questo telefono) ----------
  const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let PR = get("ass_pratiche", null);
  const salvaLista = () => put("ass_pratiche", PR);
  if (!PR) {
    PR = [];
    for (const [fig, m] of Object.entries(A.chat || {})) if (m && m.length) { const id = nuovoId(); PR.push({ id, fig, titolo: "Prima conversazione", note: "", stato: "aperta", creata: Date.now(), agg: Date.now(), n: m.length, ult: (m[m.length - 2] || {}).t || "" }); put("ass_p_" + id, m); }
    salvaLista(); localStorage.removeItem(K.chat);
  }
  A.aperta = null; A.cache = {}; A.filtro = "aperta";
  const msgsDi = (id) => A.cache[id] || (A.cache[id] = get("ass_p_" + id, []));
  const msgs = () => (A.aperta ? msgsDi(A.aperta) : []);
  const pratica = (id) => PR.find((p) => p.id === id);
  const dataB = (t) => new Date(t).toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "2-digit" });
  const oggi = () => new Date().toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });

  // ---------- ricerca negli aggiornamenti dell'app ----------
  const radice = (w) => (w.length > 5 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w);
  const parole = (t) => [...new Set(String(t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").match(/[a-z0-9./]+/g) || [])]
    .filter((w) => (w.length > 2 || /\d/.test(w)) && !STOP.has(w)).map(radice);
  function cerca(domanda) {
    const q = parole(domanda + " " + msgs().filter((m) => m.r === "u").slice(-2).map((m) => m.t).join(" "));
    if (!q.length) return { news: [], atti: [], bandi: [] };
    const f = figura(), ora = Date.now();
    const punti = (testo, pesoTitolo, corpo) => {
      const tt = parole(testo), tb = parole(corpo || "");
      let s = 0;
      for (const w of q) { if (tt.some((x) => x.startsWith(w) || w.startsWith(x) && x.length > 3)) s += pesoTitolo; else if (tb.some((x) => x.startsWith(w))) s += 1; }
      return s;
    };
    const an = state.anteprime || {};
    const news = state.news.filter((n) => n.nicchia === "edilizia" || !n.nicchia).map((n) => {
      let s = punti(n.titolo, 3, `${n.sintesi || ""} ${(an[n.id] || {}).desc || ""}`);
      if (!s) return null;
      if ((n.prof || []).some((p) => f.prof.includes(p))) s += 1.5;
      if (n.normativa) s += 1;
      if (n.tipo === "ufficiale") s += 1;
      const eta = (ora - Date.parse(n.pubblicata || n.visto)) / 864e5;
      s += eta < 30 ? 1.5 : eta < 120 ? 0.5 : 0;
      return [s, n];
    }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 14).map((x) => x[1]);
    const atti = ((state.atti && state.atti.atti) || []).map((a) => [punti(a.titolo, 3, a.descr), a]).filter((x) => x[0] >= 3).sort((a, b) => b[0] - a[0]).slice(0, 5).map((x) => x[1]);
    const vuoleGare = /gar[ae]|band[oi]|appalt|affidament/i.test(domanda);
    const bandi = vuoleGare ? ((state.bandi && state.bandi.bandi) || []).map((b) => [punti(`${b.titolo} ${b.ente || ""}`, 3), b]).filter((x) => x[0] >= 3).sort((a, b) => b[0] - a[0]).slice(0, 5).map((x) => x[1]) : [];
    return { news, atti, bandi };
  }
  function contesto(t) {
    const an = state.anteprime || {}, r = [];
    t.news.forEach((n, i) => {
      const d = (an[n.id] || {}).desc || n.sintesi || "";
      r.push(`[N${i + 1}] ${String(n.pubblicata || n.visto || "").slice(0, 10)} · ${n.fonte_nome || ""}${n.tipo === "ufficiale" ? " (fonte ufficiale)" : ""}\nTitolo: ${n.titolo}\n${d ? "Contenuto: " + d.slice(0, 700) + "\n" : ""}`);
    });
    t.atti.forEach((a, i) => r.push(`[A${i + 1}] ${a.data || ""} · Gazzetta Ufficiale${a.serie ? " (" + a.serie + ")" : ""}\nTitolo: ${a.titolo}\n${a.descr ? "Descrizione: " + a.descr.slice(0, 500) + "\n" : ""}`));
    t.bandi.forEach((b, i) => r.push(`[B${i + 1}] Gara: ${b.titolo} · ${b.ente || ""} · scadenza ${b.scadenza || "?"}${b.importo ? " · importo " + b.importo : ""}`));
    return r.join("\n");
  }
  function istruzioni(f, ctx) {
    return `Sei un assistente esperto che lavora come ${f.ruolo}. Aiuti un professionista tecnico che lavora in provincia di Caserta (Campania), in Italia. Oggi è il ${oggi()}.

COME RISPONDERE
- Rispondi in italiano, in modo concreto e operativo, come un collega esperto: non limitarti a "rivolgiti a un professionista".
- Struttura: prima la risposta diretta in 1-3 frasi; poi i passaggi pratici numerati (cosa fare, in che ordine, quali moduli/pratiche, a quale ufficio, documenti da preparare, scadenze, costi e sanzioni quando li conosci); poi i riferimenti normativi precisi (legge, decreto, articolo, comma).
- Se mancano dati decisivi (es. tipo di immobile, regime fiscale, date, Comune), dai comunque la risposta per il caso più probabile e alla fine fai al massimo 2 domande per precisare.
- Considera le regole della Regione Campania e del Comune quando contano.

AGGIORNAMENTI DELL'APP
- Qui sotto trovi notizie e atti ufficiali recenti raccolti dall'app sull'argomento (N = notizie, A = atti in Gazzetta, B = gare). Sono PIÙ AGGIORNATI delle tue conoscenze: se contraddicono quello che sai, prevalgono loro, e dillo.
- Quando usi un aggiornamento citane il codice tra parentesi quadre, es. [N2] o [A1]. Non citare codici che non esistono.
- Ignora gli aggiornamenti non pertinenti.

ONESTÀ
- Non inventare mai numeri di articoli, importi, scadenze o nomi di moduli: se non sei sicuro, scrivi "da verificare".
- Se una regola potrebbe essere cambiata dopo le tue conoscenze e gli aggiornamenti non lo chiariscono, segnalalo.
- Chiudi con una riga "✅ Da verificare:" con 1-3 controlli concreti (es. testo vigente su Normattiva, regolamento edilizio del Comune, circolare dell'Agenzia delle Entrate).

${ctx ? "=== AGGIORNAMENTI DALL'APP ===\n" + ctx : "Nessun aggiornamento dell'app è pertinente a questa domanda: rispondi con le tue conoscenze e segnalalo."}`;
  }

  // ---------- chiamata a Gemini ----------
  async function modelli(key) {
    const c = get(K.mod, null);
    if (c && c.k === key.slice(-6) && Date.now() - c.t < 7 * 864e5) return c.lista;
    let r = await conTempo(`${API}/models?pageSize=200&key=${encodeURIComponent(key)}`, {}, 20000);
    if (r.status === 400 || r.status === 401 || r.status === 403) r = await conTempo(`${API}/models?pageSize=200`, { headers: { "x-goog-api-key": key } }, 20000);
    if (!r.ok) throw new Error(r.status === 400 || r.status === 401 || r.status === 403 ? "CHIAVE" : "Rete " + r.status);
    const d = await r.json();
    const ver = (n) => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [0, 0])[1]);
    const lista = (d.models || []).filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map((m) => m.name.replace("models/", ""))
      .filter((n) => /^gemini-\d/.test(n) && /flash|pro/.test(n) && !/image|tts|audio|live|embed|vision|robot|computer|nano|8b/.test(n))
      .sort((a, b) => ver(b) - ver(a) || (/pro/.test(a) ? -1 : 0) - (/pro/.test(b) ? -1 : 0) || (/lite/.test(a) ? 1 : 0) - (/lite/.test(b) ? 1 : 0) || (/preview|exp/.test(a) ? 1 : 0) - (/preview|exp/.test(b) ? 1 : 0));
    if (!lista.length) throw new Error("Nessun modello disponibile per questa chiave");
    put(K.mod, { k: key.slice(-6), t: Date.now(), lista });
    return lista;
  }
  const conTempo = (url, opz, ms) => {
    const c = new AbortController(); A.ctrl = c;
    const t = setTimeout(() => c.abort(), ms);
    return fetch(url, { ...opz, signal: c.signal }).catch((e) => { const x = new Error(e.name === "AbortError" ? (A.annullato ? "ANNULLATO" : "TEMPO") : e.message); x.stato = e.name === "AbortError" && !A.annullato ? 408 : 0; throw x; }).finally(() => clearTimeout(t));
  };
  const passo = (t) => { A.passo = t; aggiorna(); };
  async function chiama(key, modello, corpo) {
    const opz = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) };
    let r = await conTempo(`${API}/models/${modello}:generateContent?key=${encodeURIComponent(key)}`, opz, 90000);
    if (r.status === 401) r = await conTempo(`${API}/models/${modello}:generateContent`, { ...opz, headers: { ...opz.headers, "x-goog-api-key": key } }, 90000);
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error((d.error && d.error.message) || "Errore " + r.status); e.stato = r.status; throw e; }
    return d;
  }
  async function rispondi(domanda) {
    const key = get(K.key, "");
    const f = figura(), trovati = cerca(domanda);
    const storia = msgs().slice(-8).map((m) => ({ role: m.r === "u" ? "user" : "model", parts: [{ text: m.t }] }));
    const base = {
      systemInstruction: { parts: [{ text: istruzioni(f, contesto(trovati)) + ((pratica(A.aperta) || {}).note ? "\n\n=== DATI DELLA PRATICA (scritti dall'utente) ===\n" + pratica(A.aperta).note : "") }] },
      contents: [...storia, { role: "user", parts: [{ text: domanda }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 8192 },
    };
    passo("Collegamento a Google…");
    const lista = await modelli(key);
    const salta = get("ass_skip", {});
    // prima il modello migliore (anche "pro"), poi i flash: il piano gratuito può non includere i pro
    const ordine = [...lista.filter((m) => /flash/.test(m) && !/lite/.test(m)).slice(0, 2), ...lista.filter((m) => /pro/.test(m)).slice(0, 1), ...lista.filter((m) => /lite/.test(m)).slice(0, 1)].filter((m) => !(salta[m] > Date.now()));
    if (!ordine.length) ordine.push(...lista.slice(0, 2));
    let ultimo;
    for (const m of ordine) {
      for (const web of [false]) {
        if (A.annullato) throw new Error("ANNULLATO");
        try {
          passo(`Sto scrivendo la risposta (${m}${web ? ", con ricerca web" : ""})…`);
          const d = await chiama(key, m, web ? { ...base, tools: [{ google_search: {} }] } : base);
          const c = (d.candidates || [])[0] || {};
          const testo = ((c.content || {}).parts || []).map((p) => p.text || "").join("").trim();
          if (!testo) { ultimo = new Error(c.finishReason === "SAFETY" ? "Risposta bloccata dai filtri" : "Risposta vuota"); continue; }
          const webFonti = (((c.groundingMetadata || {}).groundingChunks) || []).map((g) => g.web).filter(Boolean).slice(0, 6);
          return { testo, modello: m, web: webFonti, trovati };
        } catch (e) {
          ultimo = e;
          if (e.message === "ANNULLATO") throw e;
          if (e.stato === 401 || (e.stato === 400 && /api key|API_KEY/i.test(e.message))) throw new Error("CHIAVE");
          if (web) { if (e.stato === 429 || e.stato === 400 || e.stato === 403) { put("ass_noweb", Date.now() + 6 * 36e5); continue; } }
          if (e.stato === 408) { salta[m] = Date.now() + 36e5; put("ass_skip", salta); }
          if (e.stato === 429 || e.stato === 404 || e.stato === 403) { salta[m] = Date.now() + (e.stato === 429 ? 36e5 : 7 * 864e5); put("ass_skip", salta); }
          break; // passa al modello successivo
        }
      }
    }
    throw ultimo || new Error("Nessuna risposta");
  }

  // ---------- testo formattato ----------
  function md(t, trovati) {
    const cit = (s) => s.replace(/\[([NAB])(\d+)\]/g, (x, k, i) => {
      const L = k === "N" ? trovati.news : k === "A" ? trovati.atti : trovati.bandi, o = L && L[i - 1];
      if (!o) return "";
      return k === "N" ? `<a class="ass-cit" data-anews="${esc(o.id)}">${k}${i}</a>` : `<a class="ass-cit" href="${esc(o.link)}" target="_blank" rel="noopener">${k}${i}</a>`;
    });
    const inl = (s) => cit(esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>").replace(/`([^`]+)`/g, "<code>$1</code>"));
    const out = []; let lista = null;
    const chiudi = () => { if (lista) { out.push(`</${lista}>`); lista = null; } };
    for (const r of t.split("\n")) {
      const l = r.trimEnd();
      let m;
      if ((m = l.match(/^#{1,4}\s+(.*)/))) { chiudi(); out.push(`<h4>${inl(m[1])}</h4>`); }
      else if ((m = l.match(/^\s*[-*•]\s+(.*)/))) { if (lista !== "ul") { chiudi(); out.push("<ul>"); lista = "ul"; } out.push(`<li>${inl(m[1])}</li>`); }
      else if ((m = l.match(/^\s*\d+[.)]\s+(.*)/))) { if (lista !== "ol") { chiudi(); out.push("<ol>"); lista = "ol"; } out.push(`<li>${inl(m[1])}</li>`); }
      else if (!l.trim()) chiudi();
      else { chiudi(); out.push(`<p>${inl(l)}</p>`); }
    }
    chiudi();
    return out.join("");
  }

  // ---------- interfaccia ----------
  function schermataChiave() {
    return `<div class="ass-box"><h3>🤖 Assistenti professionali</h3>
      <p>Fai domande a un commercialista, geometra, ingegnere, notaio… virtuale che conosce anche gli aggiornamenti raccolti dall'app. Usa l'IA gratuita di Google (Gemini): serve una tua chiave personale, gratis, una sola volta.</p>
      <ol><li>Apri <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener"><b>aistudio.google.com/apikey</b></a> con il tuo account Google.</li>
      <li>Tocca <b>Crea chiave API</b> (Create API key) e copiala.</li>
      <li>Incollala qui sotto e tocca Salva.</li></ol>
      <input id="ass-key" type="password" placeholder="Incolla la chiave (inizia con AQ. o AIza)" autocomplete="off">
      <button class="pop-btn" data-ass-salva>Salva la chiave</button>
      <p class="ass-nota">La chiave resta solo su questo telefono. Nel piano gratuito Google può usare le domande per migliorare i suoi servizi: non scrivere nomi, codici fiscali o dati personali dei clienti.</p>
      ${A.errore ? `<p class="ass-err">${esc(A.errore)}</p>` : ""}</div>`;
  }
  function render() {
    if (!get(K.key, "") || A.impost) return schermataChiave();
    const f = figura();
    const conta = (fid) => PR.filter((p) => p.fig === fid && p.stato === "aperta").length;
    let h = `<div class="ass-fig">${FIGURE.map((x) => `<button class="chip${x.id === f.id ? " on" : ""}" data-ass-fig="${x.id}">${x.ic} ${esc(x.nome)}${conta(x.id) ? ` <small>${conta(x.id)}</small>` : ""}</button>`).join("")}</div>`;
    return h + (A.aperta && pratica(A.aperta) ? renderPratica(f, pratica(A.aperta)) : renderStudio(f));
  }
  function renderStudio(f) {
    const mie = PR.filter((p) => p.fig === f.id).sort((a, b) => b.agg - a.agg);
    const ap = mie.filter((p) => p.stato === "aperta"), ar = mie.filter((p) => p.stato !== "aperta");
    const vis = A.filtro === "aperta" ? ap : ar;
    let h = `<div class="ass-studio"><div class="ass-st-top"><b>${f.ic} Studio ${esc(f.nome)}</b><button class="pop-btn" data-ass-nuovap>＋ Nuova pratica</button></div>`;
    if (A.nuova) h += `<div class="ass-nuova"><input id="ass-tit" type="text" placeholder="Cliente / oggetto (es. Rossi – CILA bagno)" autocomplete="off" value="${esc(A.nuovoTit || "")}"><button class="pop-btn" data-ass-crea>Apri cartella</button><button class="mini" data-ass-annn>Annulla</button></div>`;
    h += `<div class="ass-filt"><button class="chip${A.filtro === "aperta" ? " on" : ""}" data-ass-filt="aperta">📂 In corso <small>${ap.length}</small></button><button class="chip${A.filtro !== "aperta" ? " on" : ""}" data-ass-filt="arch">🗄️ Archiviate <small>${ar.length}</small></button></div>`;
    if (!vis.length) h += `<div class="ass-vuoto"><p>${A.filtro === "aperta" ? `Nessuna pratica in corso. Tocca <b>＋ Nuova pratica</b>: come in uno studio, ogni cliente o lavoro ha la sua cartella con tutta la conversazione.` : "Nessuna pratica archiviata."}</p></div>`;
    h += vis.map((p) => `<button class="ass-faldone" data-ass-apri="${p.id}"><span class="ass-ic">${p.stato === "aperta" ? "📁" : "🗄️"}</span><span class="ass-ft"><b>${esc(p.titolo)}</b><small>${esc((p.ult || "Nessuna domanda ancora").slice(0, 80))}</small><small>Aperta il ${dataB(p.creata)} · agg. ${dataB(p.agg)} · ${((q) => q === 1 ? "1 domanda" : q + " domande")(Math.floor((p.n || 0) / 2))}</small></span></button>`).join("");
    h += `</div><div class="ass-az"><button class="mini" data-ass-export>💾 Copia di sicurezza</button><label class="mini ass-imp">📥 Ripristina<input type="file" accept=".json,application/json" id="ass-import" hidden></label><button class="mini" data-ass-imp>🔑 Chiave</button></div>
      <p class="ass-nota">Le pratiche restano solo su questo telefono: fai ogni tanto una copia di sicurezza. Il nome della cartella non viene inviato all'IA; domande e dati della pratica sì, quindi niente codici fiscali o dati personali.</p>`;
    return h;
  }
  function renderPratica(f, p) {
    const M = msgs();
    let h = `<div class="ass-ph"><button class="mini" data-ass-studio>← Studio</button><b>📁 ${esc(p.titolo)}</b></div>
      <div class="ass-az"><button class="mini" data-ass-rin>✏️ Rinomina</button><button class="mini" data-ass-dati>📝 Dati pratica${p.note ? " ✓" : ""}</button><button class="mini" data-ass-arch>${p.stato === "aperta" ? "🗄️ Archivia" : "📂 Riapri"}</button><button class="mini" data-ass-del>🗑️ Elimina</button></div>`;
    if (A.dati) h += `<div class="ass-nuova"><textarea id="ass-note" rows="4" placeholder="Dati tecnici della pratica, validi per tutte le domande (es. appartamento 2° piano, Caserta, zona B, costruito 1978, regime forfettario…). Niente dati personali.">${esc(p.note || "")}</textarea><button class="pop-btn" data-ass-salvadati>Salva dati</button></div>`;
    h += `<div class="ass-chat">`;
    if (!M.length) h += `<div class="ass-vuoto"><p>Cartella pronta. Scrivi la prima domanda su questa pratica: la conversazione resta salvata qui.</p>
      ${esempi(f).map((e) => `<button class="ass-es" data-ass-es="${esc(e)}">${esc(e)}</button>`).join("")}</div>`;
    M.forEach((m, i) => {
      if (m.r === "u") h += `<div class="ass-u">${esc(m.t)}${m.d ? `<small class="ass-d">${dataB(m.d)}</small>` : ""}</div>`;
      else {
        const tr = m.tr || { news: [], atti: [], bandi: [] };
        const usati = tr.news.filter((_, k) => m.t.includes(`[N${k + 1}]`));
        h += `<div class="ass-a">${md(m.t, tr)}
          ${usati.length ? `<div class="ass-fonti"><b>📰 Aggiornamenti usati</b>${usati.map((n) => `<a data-anews="${esc(n.id)}">${esc(n.titolo.slice(0, 90))}</a>`).join("")}</div>` : ""}
          ${(m.web || []).length ? `<div class="ass-fonti"><b>🌐 Dal web</b>${m.web.map((w) => `<a href="${esc(w.uri)}" target="_blank" rel="noopener">${esc((w.title || w.uri).slice(0, 80))}</a>`).join("")}</div>` : ""}
          <div class="ass-piede"><small>${esc(m.mod || "")}</small><button class="mini" data-ass-copia="${i}">Copia</button></div></div>`;
      }
    });
    if (A.attesa && A.inPratica === p.id) h += `<div class="ass-u">${esc(A.inCorso || "")}</div><div class="ass-a ass-load">⏳ ${esc(A.passo || "Cerco negli aggiornamenti dell'app…")}<br><small>Può volerci fino a un minuto.</small> <button class="mini" data-ass-stop>Annulla</button></div>`;
    if (A.errore) h += `<p class="ass-err">${esc(A.errore)}</p>`;
    h += `</div><div class="ass-form"><textarea id="ass-in" rows="3" placeholder="Domanda per ${esc(f.nome.toLowerCase())} su questa pratica…">${esc(A.bozza)}</textarea>
      <button class="pop-btn" data-ass-invia ${A.attesa ? "disabled" : ""}>Invia</button></div>
      <p class="ass-nota">Risposte generate dall'IA: utili come primo parere, controlla sempre la norma vigente prima di firmare o presentare.</p>`;
    return h;
  }
  function esempi(f) {
    return ({
      commercialista: ["Quali detrazioni valgono nel 2026 per una ristrutturazione di prima casa?", "Forfettario: limiti e cause di esclusione per un geometra"],
      caf: ["Quali documenti servono per l'ISEE 2026?", "Come si detraggono nel 730 le spese per la caldaia?"],
      geometra: ["Che pratica serve per aprire una finestra in Campania?", "Come si sana una piccola difformità con il Salva casa?"],
      ingegnere: ["Quando serve l'autorizzazione sismica al Genio Civile in Campania?", "Cosa devo depositare per un intervento locale su una muratura?"],
      architetto: ["Serve l'autorizzazione paesaggistica per il cappotto termico?", "Cambio di destinazione d'uso da ufficio ad abitazione: cosa serve?"],
      perito: ["Come imposto una stima di un appartamento per una successione?", "Quando serve la dichiarazione di conformità dell'impianto elettrico?"],
      sicurezza: ["Quando è obbligatorio il PSC e il coordinatore?", "Patente a crediti: chi deve averla e come funziona?"],
      lavoro: ["Come assumo un operaio edile per 3 mesi?", "Cosa serve per avere il DURC regolare?"],
      avvocato: ["Il cliente non paga la parcella: quali passi posso fare?", "Ordinanza di demolizione: entro quanto si può fare ricorso?"],
      notaio: ["Si può vendere una casa con una piccola difformità catastale?", "Quali imposte paga chi compra la prima casa da privato?"],
    })[f.id] || [];
  }
  function aggiorna() { const box = $("#lista-novita"); if (box && state.vista === "assistenti") { box.innerHTML = render(); const c = box.querySelector(".ass-chat"); if (c && A.scorri) { A.scorri = false; const u = c.lastElementChild; if (u) u.scrollIntoView({ block: "start" }); } } }
  async function invia(testo) {
    testo = (testo || "").trim();
    const pid = A.aperta;
    if (!testo || A.attesa || !pid) return;
    A.errore = ""; A.bozza = ""; A.attesa = true; A.annullato = false; A.inCorso = testo; A.passo = ""; A.inPratica = pid;
    aggiorna();
    try {
      const r = await rispondi(testo);
      const M = msgsDi(pid);
      M.push({ r: "u", t: testo, d: Date.now() });
      M.push({ r: "a", t: r.testo, mod: r.modello, web: r.web, tr: { news: r.trovati.news.map((n) => ({ id: n.id, titolo: n.titolo })), atti: r.trovati.atti.map((a) => ({ titolo: a.titolo, link: a.link })), bandi: r.trovati.bandi.map((b) => ({ titolo: b.titolo, link: b.link })) } });
      if (M.length > 300) M.splice(0, M.length - 300);
      put("ass_p_" + pid, M);
      const p = pratica(pid); if (p) { p.agg = Date.now(); p.n = M.length; p.ult = testo; salvaLista(); }
      A.scorri = true;
    } catch (e) {
      if (A.aperta === pid) A.bozza = testo;
      A.errore = e.message === "CHIAVE" ? "Google non accetta la chiave. Controlla di averla copiata intera; se è appena creata aspetta 1-2 minuti e riprova." :
        e.message === "ANNULLATO" ? "" :
        e.message === "TEMPO" ? "Google non ha risposto in tempo. Riprova (a volte il servizio gratuito è lento)." :
        e.stato === 429 ? "Hai raggiunto il limite gratuito di Google per ora: riprova tra qualche minuto (o domani)." :
        /Failed to fetch|NetworkError/i.test(e.message) ? "Nessuna connessione: riprova quando sei online." : "Errore: " + e.message;
      if (e.message === "CHIAVE") A.impost = true;
    }
    A.attesa = false; A.inPratica = null;
    aggiorna();
  }
  function esporta() {
    const dati = { app: "Rassegna-assistenti", v: 1, data: new Date().toISOString(), pratiche: PR.map((p) => ({ ...p, messaggi: msgsDi(p.id) })) };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(dati)], { type: "application/json" }));
    a.download = `pratiche-assistenti-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  async function importa(file) {
    try {
      const d = JSON.parse(await file.text());
      if (!d || !Array.isArray(d.pratiche)) throw new Error();
      let n = 0;
      for (const p of d.pratiche) {
        if (!p.id || !p.fig || PR.some((x) => x.id === p.id)) continue;
        const { messaggi, ...meta } = p;
        put("ass_p_" + p.id, messaggi || []); PR.push(meta); n++;
      }
      salvaLista(); alert(`Ripristinate ${n} pratiche.`);
    } catch { alert("File non valido: scegli una copia di sicurezza delle pratiche."); }
    aggiorna();
  }

  window.renderAssistenti = render;
  document.addEventListener("input", (e) => { if (e.target.id === "ass-in") A.bozza = e.target.value; if (e.target.id === "ass-tit") A.nuovoTit = e.target.value; });
  document.addEventListener("change", (e) => { if (e.target.id === "ass-import" && e.target.files[0]) importa(e.target.files[0]); });
  document.addEventListener("keydown", (e) => { if (e.target.id === "ass-tit" && e.key === "Enter") { e.preventDefault(); const b = $("[data-ass-crea]"); if (b) b.click(); } });
  document.addEventListener("click", (e) => {
    const t = e.target;
    const fg = t.closest("[data-ass-fig]");
    if (fg) { A.fig = fg.dataset.assFig; put(K.fig, A.fig); A.errore = ""; A.aperta = null; A.nuova = false; A.dati = false; aggiorna(); return; }
    if (t.closest("[data-ass-nuovap]")) { A.nuova = true; A.nuovoTit = ""; aggiorna(); const i = $("#ass-tit"); if (i) i.focus(); return; }
    if (t.closest("[data-ass-annn]")) { A.nuova = false; aggiorna(); return; }
    if (t.closest("[data-ass-crea]")) {
      const tit = (($("#ass-tit") || {}).value || "").trim() || `Pratica del ${dataB(Date.now())}`;
      const p = { id: nuovoId(), fig: A.fig, titolo: tit.slice(0, 80), note: "", stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "" };
      PR.push(p); salvaLista(); A.nuova = false; A.aperta = p.id; A.bozza = ""; A.errore = ""; A.filtro = "aperta"; aggiorna(); window.scrollTo(0, 0); return;
    }
    const fi = t.closest("[data-ass-filt]");
    if (fi) { A.filtro = fi.dataset.assFilt; aggiorna(); return; }
    const ap = t.closest("[data-ass-apri]");
    if (ap) { A.aperta = ap.dataset.assApri; A.bozza = ""; A.errore = ""; A.dati = false; A.scorri = true; aggiorna(); return; }
    if (t.closest("[data-ass-studio]")) { A.aperta = null; A.errore = ""; A.dati = false; aggiorna(); window.scrollTo(0, 0); return; }
    if (t.closest("[data-ass-rin]")) { const p = pratica(A.aperta); const n = p && prompt("Nuovo nome della pratica", p.titolo); if (n && n.trim()) { p.titolo = n.trim().slice(0, 80); salvaLista(); aggiorna(); } return; }
    if (t.closest("[data-ass-dati]")) { A.dati = !A.dati; aggiorna(); return; }
    if (t.closest("[data-ass-salvadati]")) { const p = pratica(A.aperta); if (p) { p.note = (($("#ass-note") || {}).value || "").trim().slice(0, 2000); salvaLista(); } A.dati = false; aggiorna(); return; }
    if (t.closest("[data-ass-arch]")) { const p = pratica(A.aperta); if (p) { p.stato = p.stato === "aperta" ? "archiviata" : "aperta"; salvaLista(); A.filtro = p.stato === "aperta" ? "aperta" : "arch"; A.aperta = null; aggiorna(); } return; }
    if (t.closest("[data-ass-del]")) { const p = pratica(A.aperta); if (p && confirm(`Eliminare definitivamente la pratica "${p.titolo}" e tutta la conversazione?`)) { PR = PR.filter((x) => x.id !== p.id); salvaLista(); localStorage.removeItem("ass_p_" + p.id); delete A.cache[p.id]; A.aperta = null; aggiorna(); } return; }
    if (t.closest("[data-ass-export]")) { esporta(); return; }
    if (t.closest("[data-ass-salva]")) {
      const v = ($("#ass-key").value || "").replace(/\s+/g, "");
      if (!/^(AIza[\w-]{20,}|AQ\.[\w.-]{20,})$/.test(v)) { A.errore = "La chiave non sembra corretta: deve iniziare con AQ. oppure AIza (copiala intera, senza spazi)."; aggiorna(); return; }
      put(K.key, v); localStorage.removeItem(K.mod); A.impost = false; A.errore = ""; aggiorna(); return;
    }
    if (t.closest("[data-ass-invia]")) { invia(($("#ass-in") || {}).value); return; }
    const es = t.closest("[data-ass-es]");
    if (es) { invia(es.dataset.assEs); return; }
    if (t.closest("[data-ass-stop]")) { A.annullato = true; if (A.ctrl) A.ctrl.abort(); return; }
    if (t.closest("[data-ass-imp]")) { A.impost = true; aggiorna(); return; }
    const cp = t.closest("[data-ass-copia]");
    if (cp) { const m = msgs()[+cp.dataset.assCopia]; if (m && navigator.clipboard) navigator.clipboard.writeText(m.t.replace(/\[[NAB]\d+\]/g, "")); cp.textContent = "Copiato ✓"; return; }
    const an = t.closest("[data-anews]");
    if (an) { e.preventDefault(); const n = state.news.find((x) => x.id === an.dataset.anews); if (n) apriNews(n); }
  });
})();
