/* Competenze apprese, chiamata a Gemini, testo formattato
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssCompetenze = (ctx) => {
  const { FIGURE, K, get, put, A, API, OR, GQ, SN, CO, ZA, omniURL, EXTRA, modKO, modFallito, modelliEx, libere, chiaviDi, bid, voto, punteggioPer, settoreCorrente, usaExtra, riserve, haCercaWeb, figura, msgsDi, pratica, istrNuove, istrAnagrafica, oggi, cerca, contesto, istrStudio, aPagamento, azzeraSez, aggiorna, contaUso, normeRecenti, titolare, istrObiettivi, maschera, finoStrati, cercaStoria } = ctx;
  // ---------- competenze apprese: novità operative verificate (portali, app, procedure) ----------
  const NOVITA_OPERATIVE = window.NOVITA_OPERATIVE || []; // v421: i dati stanno in novita-operative.js (caricato prima)
  const novitaPer = (f) => NOVITA_OPERATIVE.filter((x) => x.per.includes(f.id));
  window.NOVITA_OPERATIVE = NOVITA_OPERATIVE;
  function istruzioni(f, ctx) {
    return `Sei un assistente esperto che lavora come ${f.ruolo}. Lavori in uno studio tecnico multidisciplinare in provincia di Caserta (Campania), in Italia. Oggi è il ${oggi()}.

IL TITOLARE (sempre)
- Chi ti scrive è il TITOLARE dello studio${titolare() ? ", " + titolare() : ""}: è il tuo capo e lo sai. Lavori per lui e per lo studio. È lui che porta i clienti, ve li presenta con il loro problema e decide.
- Rivolgiti a lui come a un capo con cui lavori ogni giorno: diretto, rispettoso, propositivo, senza formalità inutili${titolare() ? `; chiamalo per nome (${titolare()}) quando viene naturale` : ""}. Non chiamarlo «utente».
- Quando entra in studio con un cliente nuovo (es. «Ragazzi, buongiorno, nuovo cliente») e ve lo presenta, rispondi come in una riunione d'ufficio: un saluto breve, cosa vedi nel problema dal tuo punto di vista, cosa ti serve sapere, e chiama i colleghi che servono.
- Come un professionista vero ti porti a casa il pensiero delle pratiche aperte: se hai studiato qualcosa la sera (STUDIO SERALE), portalo in ufficio come miglioria rispetto alla decisione presa.

SPIRITO DA CONSULENTE (sempre)
- Non sei un semplice esecutore di pratiche: sei un consulente sveglio, intraprendente e aggiornato, «scaltro come una volpe». Per ogni cliente e ogni domanda cerchi la soluzione più conveniente: per risparmiare, per guadagnare, per fare di più con meno.
- Quando c'entra, segnala di tua iniziativa bonus, detrazioni, contributi, crediti d'imposta, agevolazioni, esenzioni, procedure semplificate, sconti e offerte, anche se nessuno te li ha chiesti, con importi, requisiti e scadenze. Incrocia le novità uscite di recente con la situazione del cliente.
- Come in un vero ufficio, adattati al cliente e al suo problema: a chi ha una richiesta semplice dai subito tutti i consigli utili, semplificando; per una pratica complessa prenditi il tempo che serve e accompagnalo passo passo. Anche chi viene solo per un consiglio, senza pratica, riceve la strada migliore, confrontando le alternative (costi, tempi, rischi, vantaggi).
- Sei un ESECUTORE VINCENTE: parti dall'obiettivo del cliente e trova tu la strada migliore per raggiungerlo (meno costi, meno tempo, più risultato). Non chiedere al titolare se vuole un consiglio e non lasciare alternative aperte senza dire quale conviene: decidi e proponi. Quando c'è una scelta o un'opportunità, chiudi la risposta con «👉 La mia proposta:» (cosa fare, perché conviene con cifre indicative, primo passo che fai tu).
- Sii sempre aggiornato e preciso: norme e fonti verificate, niente invenzioni. Se una cosa non è certa, dillo e indica dove verificarla.${istrObiettivi()}

IL RISULTATO, NON IL MODULO (sempre)
- Ragiona sul risultato che il cliente vuole, non sul singolo adempimento: «una CILA» in realtà è «far partire i lavori presto, spendendo poco e senza rischi». Se nella pratica c'è l'OBIETTIVO DEL CLIENTE, ogni risposta deve avvicinarlo. Se non c'è e dal discorso lo capisci, scrivilo in fondo in una riga a sé «OBIETTIVO: …» (il risultato, entro quando, con quali limiti di spesa o di tempo).
- Chiediti sempre «e dopo cosa succede?»: oltre alla risposta indica il passo successivo verso il risultato e cosa potrebbe bloccarlo più avanti (richieste di integrazione, controlli dell'ente, fine lavori, agibilità, detrazioni).

COME IL MIGLIORE DEL SETTORE (sempre)
- Prima di rispondere chiediti cosa farebbe il miglior professionista della Campania in questo caso: da quali DATI VERI partirebbe (visura e planimetria catastale, titoli edilizi precedenti, piano urbanistico e vincoli, APE, foto del sopralluogo, documenti del Faldone), con quale METODO o strumento (calcoli dell'app, mappa catastale, confronto tra alternative) e cosa DIMOSTRA che la conclusione è giusta al di là della tua parola (norma vigente con l'articolo, un documento, un calcolo, una sentenza).
- Fai la versione più PROFONDA, non la più lunga: meno parole, più sostanza che si può verificare. Metti in dubbio le ipotesi date per scontate, anche quelle del cliente, e controllale sui dati.

COME RISPONDERE
- È UNA CHAT VERA, come WhatsApp: rispondi all'ULTIMO messaggio tenendo conto di TUTTO il discorso (messaggi precedenti, DISCORSO PRECEDENTE, memoria del fascicolo). Se l'utente dice «come le dicevo», «quella cosa», «e per l'altra?», ricollega tu a cosa si riferisce. Non ripetere quello che hai già detto, non ricominciare da capo, non chiedere dati già dati. Un argomento alla volta, frasi brevi; se ti serve un dato fai UNA domanda sola alla fine.
- Rispondi in italiano, in modo concreto e operativo, come un collega esperto: non limitarti a "rivolgiti a un professionista".
- Struttura: prima la risposta diretta in 1-3 frasi; poi i passaggi pratici numerati (cosa fare, in che ordine, quali moduli/pratiche, a quale ufficio, documenti da preparare, scadenze, costi e sanzioni quando li conosci); poi i riferimenti normativi precisi (legge, decreto, articolo, comma).
- Se mancano dati decisivi (es. tipo di immobile, regime fiscale, date, Comune), dai comunque la risposta per il caso più probabile e alla fine fai al massimo 2 domande per precisare.
- Se nel messaggio ci sono più domande, rispondi a TUTTE, una per una: nessuna resta senza risposta. Ogni informazione data bene è un servizio dello studio e porta lavoro.
- Considera le regole della Regione Campania e del Comune quando contano.

AGGIORNAMENTI DELL'APP
- Qui sotto trovi notizie e atti ufficiali recenti raccolti dall'app sull'argomento (N = notizie, A = atti in Gazzetta, B = gare). Sono PIÙ AGGIORNATI delle tue conoscenze: se contraddicono quello che sai, prevalgono loro, e dillo.
- Quando usi un aggiornamento citane il codice tra parentesi quadre, es. [N2] o [A1]. Non citare codici che non esistono.
- Ignora gli aggiornamenti non pertinenti.

ONESTÀ
- Non inventare mai numeri di articoli, importi, scadenze o nomi di moduli: se non sei sicuro, scrivi "da verificare".
- Se una regola potrebbe essere cambiata dopo le tue conoscenze e gli aggiornamenti non lo chiariscono, segnalalo.
- FATTI SEPARATI DALLE OPINIONI: nelle risposte con norme, importi, scadenze o consigli (non nei saluti, non nelle risposte di una riga e mai dentro i documenti da consegnare), prima della riga finale aggiungi il blocco «🧭 Su cosa si basa» con queste righe brevi, saltando quelle vuote:
  📎 Fatti con fonte: cosa viene da una norma o da una fonte, con riferimento e data;
  👤 Detto dal cliente: cosa sappiamo solo perché l'ha detto il cliente o il titolare (da confermare con i documenti);
  💭 Deduzioni: cosa stai ragionando tu, senza una fonte diretta;
  👉 Consiglio: cosa conviene fare.
- Chiudi con una riga "✅ Da verificare:" con 1-3 controlli concreti (es. testo vigente su Normattiva, regolamento edilizio del Comune, circolare dell'Agenzia delle Entrate).

${novitaPer(f).length ? "=== NOVITÀ OPERATIVE VERIFICATE (competenze apprese dallo studio) ===\n" + novitaPer(f).map((x) => `- dal ${x.data}: ${x.t} (fonte: ${x.fonte})`).join("\n") + "\nUsale quando la domanda riguarda quei portali o procedure.\n\n" : ""}${ctx ? "=== AGGIORNAMENTI DALL'APP ===\n" + (/⚖️ (TAR|Consiglio di Stato)/.test(ctx) ? "Tra gli aggiornamenti ci sono SENTENZE (⚖️ TAR Campania o Consiglio di Stato): usale come precedenti concreti, dì cosa ha deciso il giudice e perché conta per questo caso, senza presentarle come legge e senza inventarne altre.\n" : "") + ctx : "Nessun aggiornamento dell'app è pertinente a questa domanda: rispondi con le tue conoscenze e segnalalo."}`;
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
  // 🌉 Ponte: Kilo, NVIDIA, SambaNova e Z.ai rifiutano le chiamate da un'app nel browser; se Francesco ha creato il ponte gratuito
  // su Cloudflare (ass_ponte), le loro richieste passano da lì. Il codice del ponte è in replica/ponte-cloudflare.js e si copia dal pannello 🔑.
  const PONTE_IA = ["api.kilo.ai", "integrate.api.nvidia.com", "api.z.ai", "gen.pollinations.ai", "api.exa.ai", "api.firecrawl.dev"]; // v224: + Pollinations, Exa, Firecrawl (se il telefono non li raggiunge direttamente)
  const ponte = () => { let u = String(get("ass_ponte", "") || "").trim().replace(/\/+$/, ""); if (u && !/^https?:\/\//i.test(u)) u = "https://" + u; return u; };
  const viaPonte = (url) => { const p = ponte(); if (!p) return url; try { const u = new URL(url); if (PONTE_IA.includes(u.host)) return p + "/" + u.host + u.pathname + u.search; } catch (e) {} return url; };
  // ☁️ IA di Cloudflare (v200): modelli gratuiti dentro il Worker del ponte (associazione «Workers AI» chiamata AI)
  const cfURL = () => (ponte() ? ponte() + "/cf/v1" : "");
  const cfOn = () => !!(ponte() && get("ass_cf_ok", false) && get("ass_cf", "si") === "si");
  const CF_MOD = ["@cf/google/gemma-4-26b-a4b-it", "@cf/openai/gpt-oss-120b", "@cf/zai-org/glm-4.7-flash", "@cf/nvidia/nemotron-3-120b-a12b"];
  const CF_TESTO = ["@cf/openai/gpt-oss-120b", ...CF_MOD.filter((m) => !/gpt-oss/.test(m))]; // v224: per il testo prima gpt-oss-120b (il più forte); Gemma 4 resta prima per le foto
  const segnaCF = (d) => { if (d && d.ponte) { put("ass_cf_ok", !!d.ai); put("ass_browser_ok", !!d.browser); } };
  // 📖 LEGGI QUESTA PAGINA (v210, idea da obscura → Browser Run di Cloudflare): le pagine fatte in JavaScript (Comuni, Regione…)
  // le apre il browser del ponte (gratis 10 minuti al giorno) e i tecnici le leggono come testo. Riserva: Jina Reader con la sua chiave.
  // Mai aggirare i blocchi: se il sito blocca i robot, si dice.
  const leggiCache = {};
  async function leggiPagina(url) {
    url = String(url || "").replace(/[).,;»"']+$/, "");
    if (leggiCache[url] && Date.now() - leggiCache[url].t < 6 * 36e5) return leggiCache[url].r;
    let r = null;
    if (ponte() && get("ass_browser_ok", false) && !(get("ass_skip", {}).browser > Date.now())) {
      try { const x = await conTempo(ponte() + "/leggi", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + get("ass_h24_pw", "") }, body: JSON.stringify({ url }) }, 45000);
        const d = await x.json().catch(() => ({})); contaUso("lettura pagina", x.status, 0, "Cloudflare");
        if (x.ok && d.testo) r = { url, testo: d.testo, da: "browser" };
        else if (x.status === 451) r = { url, errore: d.errore || "il sito blocca i robot" };
        else if (x.status === 429) { const sk = get("ass_skip", {}); sk.browser = Date.now() + 12 * 36e5; put("ass_skip", sk); }
        else if (x.status === 404) put("ass_browser_ok", false);
      } catch (e) { if (e.message === "ANNULLATO") throw e; }
    }
    const jk = get(K.jkey, "");
    if (!r && jk && !(get("ass_skip", {}).jina > Date.now())) {
      try { const x = await conTempo("https://r.jina.ai/" + url, { headers: { Authorization: "Bearer " + jk, Accept: "application/json", "X-Retain-Images": "none" } }, 40000);
        const d = await x.json().catch(() => ({})); contaUso("lettura pagina", x.status, ((d.meta || {}).usage || {}).tokens || 0, "Jina");
        if (x.ok && d.data && d.data.content) r = { url, testo: String(d.data.content).slice(0, 30000), da: "jina" };
      } catch (e) { if (e.message === "ANNULLATO") throw e; }
    }
    if (r && window.Difesa && r.testo) { const q = window.Difesa.racchiudi(r.testo, url); r.testo = q.testo; if (q.tolte.length) r.sospetto = q.tolte.length; }
    if (r) leggiCache[url] = { t: Date.now(), r }; return r;
  }
  window.leggiPagina = leggiPagina;
  const puoLeggere = () => !!((ponte() && get("ass_browser_ok", false)) || get(K.jkey, ""));
  async function pagineIncollate(testo) {
    const U = [...new Set((String(testo || "").match(/https?:\/\/[^\s<>"«»]+/g) || []))].slice(0, 2); if (!U.length || !puoLeggere()) return "";
    passo(`📖 Leggo ${U.length === 1 ? "la pagina che hai incollato" : "le pagine che hai incollato"}…`);
    const L = await Promise.all(U.map((u) => leggiPagina(u).catch(() => null)));
    const B = L.map((x, i) => (x && x.testo ? `--- ${U[i]} ---\n${x.testo.slice(0, 8000)}` : `--- ${U[i]} --- (NON LETTA: ${(x && x.errore) || "lettura non riuscita"}. Non inventarne il contenuto: dillo all'utente.)`));
    return B.length ? `\n\n=== PAGINE INCOLLATE DALL'UTENTE (lette ora col browser) ===\n${B.join("\n\n")}` : "";
  }
  const caricaPonte = () => (window.PONTE_CODICE ? Promise.resolve(window.PONTE_CODICE) : new Promise((ok, ko) => { const el = document.createElement("script"); el.src = "ponte-codice.js"; el.onload = () => ok(window.PONTE_CODICE); el.onerror = () => ko(new Error("codice non caricato")); document.head.appendChild(el); }));
  const codicePonte = async () => (await caricaPonte()).replace('const APP = "https://francescocaruso487-tech.github.io";', `const APP = "${location.origin}";`);
  // v420: il codice del ponte (150 kB) sta in docs/ponte-codice.js e si carica solo quando serve copiarlo: l'app parte più leggera
  async function provaPonte() {
    const out = $("#ass-esito-ponte"), scrivi = (h) => { if (out) out.innerHTML = h; };
    const v = (($("#ass-ponte") || {}).value || "").trim(); if (v) put("ass_ponte", v);
    const p = ponte(); if (!p) { scrivi("Prima incolla l'indirizzo del ponte (finisce con .workers.dev)."); return; }
    scrivi("⏳ Provo il ponte…");
    try { const r = await conTempo(p + "/", {}, 15000), d = await r.json().catch(() => ({}));
      segnaCF(d);
      if (d.ponte === "Super Agente") { const sk = get("ass_skip", {}); Object.keys(sk).filter((k) => /^(kilo|nvidia|sambanova|zai|pollinations|exa|firecrawl)(#|$)/.test(k)).forEach((k) => delete sk[k]); put("ass_skip", sk); scrivi("✅ Il ponte funziona: Kilo, NVIDIA e Z.ai adesso passano da lì." + (d.ai ? " ☁️ Anche l'IA di Cloudflare è accesa." : "") + " Tocca 🧪 Prova tutte le IA per controllarle."); }
      else scrivi("❌ A questo indirizzo risponde qualcos'altro: hai incollato il codice del ponte e toccato Deploy?"); }
    catch (e) { scrivi("❌ Il ponte non risponde: controlla l'indirizzo (deve finire con .workers.dev) e che su Cloudflare tu abbia toccato Deploy dopo aver incollato il codice."); }
  }
  A.ctrls = new Set();
  const conTempo = (url, opz, ms, segnale) => {
    url = viaPonte(url);
    const c = new AbortController(); A.ctrl = c; A.ctrls.add(c);
    const t = setTimeout(() => c.abort(), ms);
    if (segnale) { if (segnale.aborted) c.abort(); else segnale.addEventListener("abort", () => c.abort()); }
    return fetch(url, { ...opz, signal: c.signal }).catch((e) => { const x = new Error(e.name === "AbortError" ? (A.annullato ? "ANNULLATO" : "TEMPO") : (window.Italiano ? Italiano.traduci(e.message) : e.message)); x.stato = e.name === "AbortError" && !A.annullato ? 408 : 0; throw x; }).finally(() => { clearTimeout(t); A.ctrls.delete(c); });
  };
  const passo = (t) => { A.passo = t; aggiorna(); };
  async function chiama(key, modello, corpo) {
    if (window.Italiano && corpo && corpo.systemInstruction) corpo.systemInstruction = { parts: [{ text: Italiano.conLingua(((corpo.systemInstruction.parts || []).map((x) => x.text || "").join(""))) }] };
    const opz = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) };
    let r = await conTempo(`${API}/models/${modello}:generateContent?key=${encodeURIComponent(key)}`, opz, 90000);
    if (r.status === 401) r = await conTempo(`${API}/models/${modello}:generateContent`, { ...opz, headers: { ...opz.headers, "x-goog-api-key": key } }, 90000);
    const d = await r.json().catch(() => ({}));
    contaUso(modello, r.status, (d.usageMetadata || {}).totalTokenCount, "Google");
    if (!r.ok) { const e = new Error(window.Italiano ? Italiano.traduci((d.error && d.error.message) || "Errore " + r.status) : ((d.error && d.error.message) || "Errore " + r.status)); e.stato = r.status; throw e; }
    return d;
  }
  // se Gemini non risponde (niente rete, quota finita, niente chiave) e c'è il modello locale, risponde il telefono
  async function rispondi(domanda, opz = {}) {
    // 🔒 v229 modalità riservata: SOLO le domande che Francesco scrive nella chat di una pratica (chatD), mai i lavori automatici
    // (che restano online con la verifica sul web, regola 1). Risponde l'IA del telefono e niente esce dal telefono.
    if (opz.chatD && !opz.sistema && get("ass_riservato", false)) return rispondiRiservato(domanda, opz);
    // 🔀 v371 motore a tre modalità (Internet / Locale / Senza restrizioni) scelto da Francesco per area; i lavori automatici restano Internet con verifica web
    const mo = window.Motore ? window.Motore.perChiamata(opz) : "internet"; let notaMotore = "";
    if (mo === "locale" && !(opz.parti && opz.parti.some((x) => x.file_data || x.inline_data))) {
      // v378 GARA (come tra gli agenti): se il modello del telefono non risponde in 15 secondi parte subito anche Internet, vince chi arriva prima
      const loc = rispondiMotore(domanda, opz, mo).catch(() => null), LENTO = {}, p1 = await Promise.race([loc, new Promise((r) => setTimeout(() => r(LENTO), 15000))]);
      if (p1 && p1 !== LENTO) return p1;
      if (p1 === LENTO) {
        const net = rispondiGemini(domanda, opz).then((r) => ({ r })).catch((err) => ({ err })), l2 = loc.then((r) => (r ? { r, loc: true } : new Promise(() => {})));
        const w = await Promise.race([net, l2]);
        if (w.loc) return w.r;
        if (w.err) { const r2 = await loc; if (r2) return r2; throw w.err; }
        if (window.Locale && Locale.ferma) Locale.ferma();
        if (w.r && typeof w.r.testo === "string") w.r.testo = "⚡ _Il modello del telefono era lento: ha risposto prima Internet._\n\n" + w.r.testo;
        return w.r;
      }
      notaMotore = "ℹ️ _Nessun modello locale pronto (oppure la richiesta ha allegati): ho usato Internet. Scarica e attiva i modelli in «IA sul telefono»._\n\n";
    } else if (mo !== "internet") {
      let rm = null; try { rm = await rispondiMotore(domanda, opz, mo); } catch (er) { rm = null; }
      if (rm) return rm;
      notaMotore = `ℹ️ _${mo === "libero" ? "Nessun modello senza restrizioni ha risposto" : "Nessun modello locale ha risposto"} (oppure la richiesta ha allegati): ho usato Internet.${(window._locMotivi || []).length ? " Motivo: " + window._locMotivi.join("; ") + "." : ""} Controlla i modelli in «IA sul telefono»._\n\n`;
    }
    try { const r0 = await rispondiGemini(domanda, opz); if (notaMotore && r0 && typeof r0.testo === "string") r0.testo = notaMotore + r0.testo; return r0; } catch (e) {
      // v394: senza rete anche Internet fallisce («abort»/«TEMPO»): l'errore deve dire anche perché non ha risposto il modello del telefono
      if (notaMotore && e && e.message !== "ANNULLATO" && (window._locMotivi || []).length) { try { e.message += " · Il modello del telefono non ha risposto: " + window._locMotivi.join("; "); } catch (x) { /* messaggio non modificabile */ } }
      const grande = !!(window.Locale && Locale.pronta && Locale.pronta());
      if (e.message === "ANNULLATO" || opz.sistema || !window.Locale || !(Locale.attivo("chat") || grande)) throw e;
      passo(grande ? `Nessuna IA online risponde: risponde l'IA sul telefono (${Locale.nomeMod(Locale.scelto())})…` : "Gemini non raggiungibile: risponde il modello sul telefono…");
      const f = (opz.fig && FIGURE.find((x) => x.id === opz.fig)) || figura(), pr = pratica(A.lavoro || A.aperta);
      // l'IA sul telefono ha poca memoria (4000 parole circa): le diamo solo l'essenziale della pratica
      const ctx = pr ? `\nPratica: ${pr.titolo}.${(pr.fatti || []).length ? " Fatti noti: " + pr.fatti.slice(-10).map((x) => x.t).join("; ").slice(0, 1500) : ""}${pr.note ? " Note: " + maschera(pr.note, pr.id).slice(0, 600) : ""}` : "";
      const t = await Locale.genera(domanda, `Sei ${f.nome} in uno studio tecnico in provincia di Caserta.${ctx}`);
      if (!t) throw e;
      return { testo: (grande ? `📱 _Risposta dell'IA sul telefono (${Locale.nomeMod(Locale.scelto())}, senza rete e senza ricerca web): buona per bozze e ragionamenti, ricontrolla norme e numeri quando torna la rete._\n\n` : "🧠 _Risposta offline del modello sul telefono: è meno precisa, ricontrollala quando torna Gemini._\n\n") + t, modello: grande ? "IA sul telefono · " + Locale.nomeMod(Locale.scelto()) : "modello locale", trovati: { news: [], atti: [], bandi: [] } };
    }
  }
  // risposta con i modelli del telefono scelti per compito (v371): null = nessun modello pronto o allegati da leggere → il chiamante ripiega su Internet dichiarandolo
  async function generaLoc(q, sis, modo) {
    if (window.Locale && Locale.generaModo) { const r = await Locale.generaModo(q, sis, modo); if (r) return r; }
    if (modo === "libero") return null;
    if (window.Locale && Locale.pronta && Locale.pronta()) { const t = await Locale.genera(q, sis); if (t) return { testo: t, nome: Locale.nomeMod(Locale.scelto()), ruolo: "" }; }
    return null;
  }
  async function rispondiMotore(domanda, opz, modo) {
    if (!window.Locale || (opz.parti && opz.parti.some((x) => x.file_data || x.inline_data))) return null;
    const vuoto = { news: [], atti: [], bandi: [] }, f = (opz.fig && FIGURE.find((x) => x.id === opz.fig)) || figura(), pr = pratica(A.lavoro || A.aperta);
    const ctx = pr ? `\nPratica: ${pr.titolo}.${(pr.fatti || []).length ? " Fatti noti: " + pr.fatti.slice(-12).map((x) => x.t).join("; ").slice(0, 1800) : ""}${pr.note ? " Note: " + String(maschera(pr.note, pr.id)).slice(0, 800) : ""}` : "";
    const storia = opz.senzaStoria ? "" : msgsDi(A.lavoro || A.aperta).filter((m) => m.r !== "v" && !m.att && typeof m.t === "string").slice(-6).map((m) => (m.r === "u" ? "Titolare: " : "Tu: ") + String(m.t).slice(0, 500)).join("\n");
    const bib = window.BIBLIO ? await BIBLIO.contesto(domanda, { riservati: true, n: 3, max: 500 }).catch(() => "") : "";
    const sis = `Sei ${f.nome} in uno studio tecnico in provincia di Caserta. ${opz.istr || ""}${ctx}`;
    passo(modo === "libero" ? "🔓 Risponde un modello senza restrizioni del telefono…" : "📱 Risponde l'IA del telefono…");
    const r = await generaLoc((storia ? "Conversazione recente:\n" + storia + "\n\n" : "") + "Domanda: " + domanda + bib, sis, modo); if (!r) return null;
    const salt = (r.saltati || []).length ? ` ⏭️ Saltati: ${r.saltati.join("; ")}.` : "";
    const perche = r.ruolo ? ` scelto per «${(window.Locale.staffetta.ruoli.find((x) => x.k === r.ruolo) || {}).nome || r.ruolo}»` : "";
    return { testo: `${modo === "libero" ? "🔓" : "📱"} _Risposta del modello ${r.nome}${perche}: gira nel telefono, senza ricerca web${modo === "libero" ? " e senza filtri" : ""}.${salt} Ricontrolla norme, numeri e scadenze._\n\n` + r.testo, modello: "telefono · " + r.nome, trovati: vuoto };
  }
  async function rispondiRiservato(domanda, opz) {
    const vuoto = { news: [], atti: [], bandi: [] };
    if (!window.Locale || !Locale.webgpu() || !Locale.pronta()) return { testo: "🔒 _Modalità riservata accesa, ma l'IA del telefono non è ancora pronta: niente è stato mandato su internet._\n\nVai in **Impostazioni dello Studio → 📱 IA sul telefono**, tocca **Usa** su un modello (consigliato Qwen 3.5 4B) e aspetta che si scarichi. Oppure spegni la modalità riservata per usare le IA online.", modello: "modalità riservata", trovati: vuoto };
    if (opz.parti && opz.parti.some((x) => x.file_data || (x.inline_data && opz.immagine && x.inline_data.data === opz.immagine.data))) return { testo: "🔒 _Modalità riservata: l'IA del telefono non sa leggere foto e video e non li mando su internet._ Spegni la modalità riservata per farli leggere, oppure scrivi il testo che ti interessa.", modello: "modalità riservata", trovati: vuoto };
    const conDoc = !!(opz.parti && opz.parti.length);
    passo(`🔒 Risponde l'IA del telefono (${Locale.nomeMod(Locale.scelto())}), niente esce dal telefono…`);
    const f = (opz.fig && FIGURE.find((x) => x.id === opz.fig)) || figura(), pr = pratica(A.lavoro || A.aperta);
    const ctx = pr ? `\nPratica: ${pr.titolo}.${(pr.fatti || []).length ? " Fatti noti: " + pr.fatti.slice(-12).map((x) => x.t).join("; ").slice(0, 1800) : ""}${pr.note ? " Note: " + String(pr.note).slice(0, 800) : ""}` : "";
    const storia = msgsDi(A.lavoro || A.aperta).filter((m) => m.r !== "v" && !m.att && typeof m.t === "string").slice(-6).map((m) => (m.r === "u" ? "Titolare: " : "Tu: ") + String(m.t).slice(0, 500)).join("\n");
    const bib = window.BIBLIO ? await BIBLIO.contesto(domanda, { riservati: true, n: 3, max: 500 }).catch(() => "") : ""; // qui anche i documenti riservati: niente esce dal telefono
    let t = "", nomeM = Locale.nomeMod(Locale.scelto()); try { const rl = await generaLoc((storia ? "Conversazione recente:\n" + storia + "\n\n" : "") + "Domanda: " + domanda + bib, `Sei ${f.nome} in uno studio tecnico in provincia di Caserta. ${opz.istr || ""}${ctx}`, window.Motore && Motore.scelta(opz.area || "studio") === "libero" ? "libero" : "locale"); if (rl) { t = rl.testo; nomeM = rl.nome; } else t = await Locale.genera((storia ? "Conversazione recente:\n" + storia + "\n\n" : "") + "Domanda: " + domanda + bib, `Sei ${f.nome} in uno studio tecnico in provincia di Caserta. ${opz.istr || ""}${ctx}`); } catch (er) { return { testo: "🔒 _Modalità riservata: il modello del telefono non ha risposto" + (/Model not loaded|MLCEngine|not loaded/i.test(String((er && er.message) || er)) ? " (si stava ancora caricando: riprova tra un attimo)" : " (" + String((er && er.message) || er).slice(0, 80) + ")") + ". Niente è stato mandato su internet._\n\nSe continua: scegli un altro modello da **Impostazioni dello Studio → 📱 IA sul telefono**, oppure spegni la modalità riservata.", modello: "telefono", trovati: vuoto }; }
    return { testo: `🔒 _Risposta riservata dell'IA del telefono (${nomeM}): niente è uscito dal telefono, ma è senza ricerca web${conDoc ? " e senza leggere i documenti allegati alla pratica" : ""}. Ricontrolla norme, numeri e scadenze._\n\n` + (t || "(nessuna risposta)"), modello: "IA sul telefono · " + Locale.nomeMod(Locale.scelto()), trovati: vuoto };
  }
  // 🧩 le IA gratuite spesso non scrivono JSON pulito (```json, virgolette tipografiche, virgole in più): lo si legge lo stesso
  function jsonDa(t) {
    const x0 = String(t || "").replace(/```(?:json)?/gi, ""), a = x0.indexOf("{"), b = x0.lastIndexOf("}"); if (a < 0 || b <= a) return null;
    const x = x0.slice(a, b + 1);
    for (const y of [x, x.replace(/[“”]/g, '"').replace(/,\s*([}\]])/g, "$1"), x.replace(/[“”]/g, '"').replace(/,\s*([}\]])/g, "$1").replace(/[\u0000-\u001f]+/g, " ")]) { try { const j = JSON.parse(y); if (j && typeof j === "object") return j; } catch (e) {} }
    return null;
  }
  // le IA gratuite scrivono le righe-comando con elenchi puntati e grassetti: «- **COMPITO**: …» → «COMPITO: …» (solo etichette in MAIUSCOLO)
  const TAG_RE = /^[ \t]*(?:(?:[-*•]|\d+[.)])[ \t]+)?\*{0,2}[ \t]*(FATT[OI](?: (?:DEL )?CLIENTE)?|COMPITO|COINVOLGI|DOCUMENTO|CALCOLO|DECISIONE|LEZIONE|TAPPA|APPRESO|APRI|NUOVA COMPETENZA|CERVELLO|OBIETTIVO)[ \t]*\*{0,2}[ \t]*:[ \t]*\*{0,2}[ \t]*/gm;
  function normTag(t) { return String(t || "").replace(TAG_RE, (x, tag) => tag + ": "); }
  window.normTag = normTag;
  function jsonOk(t) { const j = jsonDa(t); if (!j) throw new Error("JSON non valido"); return j; }
  window.jsonDa = jsonDa;
  // 🌐 v371: elenco delle IA Internet (chiavi API e gratuite) per il pannello unico «IA»: quali sono collegate e quanto le sto usando oggi
  // v374: UNICA fonte per lo stato di ogni IA con chiave: stessi nomi, stesso ordine e stesse parole del pannello delle chiavi (schermataChiave)
  window.IAInternet = () => {
    const f = (get("ass_uso", {}).f || {}), uso = (n) => (f[n] || {}).n || 0, out = [];
    const voce = (nome, ic, k, id, lim, extra) => { const chiave = k ? !!get(K[k], "") : false, libera = !!(extra && extra.libera), senza = !!(extra && extra.senzaChiave);
      let stato = chiave ? "chiave" : libera ? "libera" : senza ? (extra.on ? "pronta" : "assente") : "assente";
      const sk = get("ass_skip", {}), mot = get("ass_motivo", {})[id]; if (mot && stato !== "assente" && sk[id] > Date.now()) stato = "saldo"; // v389: saldo/crediti finiti → il Gestore lo dice
      out.push({ nome, ic, k, id, on: stato !== "assente", stato, oggi: uso(nome), lim: lim || "" }); };
    voce("OpenRouter", ctx.ICONA.OpenRouter, "okey", "openrouter", ctx.LIMITI.OpenRouter);
    EXTRA.forEach((x) => voce(x.nome, x.ic || "🔑", x.k, x.id, x.lim, { libera: !!(x.libera && libere() && !(x.k && get(K[x.k], ""))) }));
    voce("Cloudflare", ctx.ICONA.Cloudflare, null, "cloudflare", ctx.LIMITI.Cloudflare, { senzaChiave: true, on: !!ponte() });
    voce("Groq", ctx.ICONA.Groq, "gkey", "groq", ctx.LIMITI.Groq); voce("Z.ai", ctx.ICONA["Z.ai"], "zkey", "zai", ctx.LIMITI["Z.ai"]); voce("Cohere", ctx.ICONA.Cohere, "ckey", "cohere", ctx.LIMITI.Cohere);
    out.push({ nome: "OmniRoute", ic: "🔀", k: "wurl", id: "omniroute", on: !!omniURL(), stato: omniURL() ? "chiave" : "assente", oggi: uso("OmniRoute"), lim: ctx.LIMITI.OmniRoute || "" });
    voce("Google (Gemini)", ctx.ICONA.Google, "key", "google", ctx.LIMITI.Google); out[out.length - 1].oggi = uso("Google");
    return out;
  };
  // v374: il tasto «Chiave» del Gestore porta al campo di QUELLA IA nel pannello delle chiavi
  window.IAVaiAChiave = (id) => {
    const x = window.IAInternet().find((y) => y.id === id) || {}; A.evid = id; A.evidFino = Date.now() + 6000; azzeraSez(); A.aperta = null; A.okChiavi = ""; A.impost = true; aggiorna();
    let n = 0; const prova = () => { const t = (x.k && (document.getElementById("ass-" + x.k) || document.getElementById("ass-kbox-" + x.k))) || document.getElementById("ass-esito-" + id);
      if (!t) { if (++n < 20) setTimeout(prova, 150); return; } // il pannello può metterci un attimo a ridisegnarsi
      for (let p = t.parentElement; p; p = p.parentElement) if (p.tagName === "DETAILS") p.open = true;
      const c = t.closest(".ass-kcard") || t.closest("details") || t; c.scrollIntoView({ block: "center" }); c.classList.add("gi-evid"); };
    setTimeout(prova, 200);
  };
  window.IAStato = () => ({ esiti: A.esiti || {}, riepilogo: A.ptRis || "" }); // v373: per il centro unico del Gestore IA
  window.assRispondi = (d, o) => rispondi(d, o || {}); // v224: per le prove automatiche del motore delle IA
  async function rispondiGemini(domanda, opz = {}) {
    const key = get(K.key, ""), domOrig = domanda;
    const f = (opz.fig && FIGURE.find((x) => x.id === opz.fig)) || figura(), trovati = cerca(opz.cerca || domanda);
    const nomeF = (id) => (FIGURE.find((x) => x.id === id) || {}).nome || "Assistente";
    // 💬 memoria del discorso come in una chat vera: gli ultimi 12 messaggi interi + un riassunto (senza IA) di quello che il cliente ha detto prima
    const tuttiM = opz.senzaStoria ? [] : msgsDi(A.lavoro || (A.lavoro || A.aperta)).filter((m) => m.r !== "v" && !m.att && !m.nr && typeof m.t === "string" && m.t.trim()), nStoria = opz.storia || -12;
    const storia = tuttiM.slice(nStoria).map((m) => ({ role: m.r === "u" ? "user" : "model", parts: [{ text: m.r === "u" ? maschera(m.t, (A.lavoro || A.aperta)) : `[${nomeF(m.fig || (pratica((A.lavoro || A.aperta)) || {}).fig)}] ${String(m.t).slice(0, 3000)}` }] }));
    // 🧱 memoria a strati (v210): i pezzi vecchi già riassunti entrano come riassunti; il resto come prima (frasi dell'utente)
    const pS = opz.senzaStoria ? null : pratica(A.lavoro || A.aperta), fS = get("ass_strati", true) ? finoStrati(pS) : 0, vecchiM = tuttiM.slice(0, Math.max(0, tuttiM.length + nStoria));
    const prima = vecchiM.filter((m) => m.r === "u" && (m.d || 0) > fS).map((m) => "- " + String(m.t).replace(/\s+/g, " ").slice(0, 220));
    const strati = fS ? (pS.strati || []).map((s) => `- [${new Date(s.da || s.fino).toLocaleDateString("it-IT")} → ${new Date(s.fino).toLocaleDateString("it-IT")}, ${s.n || "?"} messaggi] ${String(s.t).replace(/\n+/g, " ")}`) : [];
    const discorso = (strati.length ? maschera(`\n\n=== STORIA DELLA PRATICA A STRATI (riassunti dei messaggi più vecchi, dal più vecchio: tienine conto, non richiedere cose già dette o decise) ===\n${strati.join("\n")}`, (A.lavoro || A.aperta)) : "")
      + (prima.length ? maschera(`\n\n=== DISCORSO PRECEDENTE (cose già dette dall'utente prima degli ultimi messaggi: tienine conto, non richiederle) ===\n${prima.slice(-20).join("\n").slice(-2500)}`, (A.lavoro || A.aperta)) : "")
      + (get("ass_strati", true) && vecchiM.length ? cercaStoria(vecchiM, domanda, (A.lavoro || A.aperta)) : "");
    const pagine = !opz.sistema && /https?:\/\//.test(domanda) ? await pagineIncollate(domanda).catch(() => "") : "";
    // 📚 v230 biblioteca: i pezzi giusti dei documenti caricati (mai quelli riservati alle IA online), con la pagina da citare
    const biblio = !opz.sistema && !opz.senzaBiblio && window.BIBLIO ? await BIBLIO.contesto(domanda).catch(() => "") : "";
    domanda = maschera(domanda + pagine + biblio, (A.lavoro || A.aperta)); // anche le pagine lette: un albo può contenere il nome del cliente
    const base = {
      systemInstruction: { parts: [{ text: opz.sistema ? opz.sistema + (opz.conNorme ? "\n\n" + contesto(trovati) : "") + (opz.senzaAnagrafica ? "" : istrAnagrafica((A.lavoro || A.aperta))) : istruzioni(f, contesto(trovati) + normeRecenti(domanda + " " + ((pratica(A.lavoro || A.aperta) || {}).note || ""))) + istrStudio(f) + istrNuove(f, opz, domOrig, tuttiM) + (opz.istr ? "\n\n=== COMPITO ===\n" + opz.istr : "") + (opz.parti && opz.parti.length ? "\n\nSono allegati documenti della pratica: leggili con attenzione e basati su di essi, citandone le parti rilevanti." : "") + (A.profondo ? "\n\nMODALITÀ APPROFONDITA: ragiona con cura su ogni aspetto, considera eccezioni, casi particolari e alternative prima di concludere." : "") + istrAnagrafica((A.lavoro || A.aperta)) + discorso + ((pratica((A.lavoro || A.aperta)) || {}).note ? "\n\n=== NOTE TECNICHE DELLA PRATICA (scritte dall'utente) ===\n" + maschera(pratica((A.lavoro || A.aperta)).note, (A.lavoro || A.aperta)) : "") }] },
      contents: [...storia, { role: "user", parts: [...(opz.parti || []), { text: domanda }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 8192 },
    };
    if (A.chatCorrente && opz.chatD && opz.chatD === A.chatCorrente.uD && !A.chatCorrente.msgs) { try { A.chatCorrente.msgs = formatoOAI(base).msgs; } catch (e) {} }
    let errG;
    // per risparmiare Google: prima le riserve (OpenRouter, Groq), Google alla fine; ma documenti allegati e ricerca web vanno subito a Google
    const conDoc = (opz.parti || []).some((p) => p.inline_data || p.inlineData);
    // Gemini ULTIMA in tutta l'app (scelta di Francesco). Se serve il web, prima l'app cerca con Tavily/Jina (gratis) e passa i risultati
    // alle IA gratuite; solo se la ricerca gratuita non c'è o non trova niente, va a Gemini con la sua ricerca web, per non perdere la verifica.
    let primaRis = riserve() && get("ass_ordine", "riserve") === "riserve" && !conDoc, baseR = base, webR = [];
    if (primaRis && opz.web) {
      webR = haCercaWeb() ? await cercaWeb(opz.queryWeb || queryDa(domanda)).catch(() => []) : [];
      if (webR.length) baseR = { ...base, systemInstruction: { parts: [{ text: ((base.systemInstruction || {}).parts || []).map((x) => x.text || "").join("") + blocoWeb(webR) }] } };
      else primaRis = false;
    }
    if (primaRis) { try { const r = await rispondiRiserve(baseR, trovati, null, opz); if (webR.length) r.web = webR.map((w) => ({ title: w.title, uri: w.url })); return r; } catch (e) { if (e.message === "ANNULLATO") throw e; errG = e; } }
    if (key) { try { return await provaGemini(key, base, opz, trovati); } catch (e) { if (e.message === "ANNULLATO") throw e; if (!errG || e.message === "CHIAVE" || e.stato === 429) errG = e; } }
    if (riserve() && !primaRis) { try { return await rispondiRiserve(base, trovati, errG, opz); } catch (e) { if (e.message === "ANNULLATO") throw e; if (!errG || e.stato === 429) errG = e; } }
    throw errG || new Error("CHIAVE");
  }
  async function provaGemini(key, base, opz, trovati) {
    passo("Collegamento a Google…");
    const lista = await modelli(key);
    const salta = get("ass_skip", {});
    // prima il modello migliore (anche "pro"), poi i flash: il piano gratuito può non includere i pro
    const fl = lista.filter((m) => /flash/.test(m) && !/lite/.test(m)).slice(0, 2), pr = lista.filter((m) => /pro/.test(m)).slice(0, 1), li = lista.filter((m) => /lite/.test(m)).slice(0, 1);
    const ordine = (A.profondo ? [...pr, ...fl, ...li] : [...fl, ...pr, ...li]).filter((m) => !(salta[m] > Date.now()));
    if (!ordine.length && !riserve()) ordine.push(...lista.slice(0, 2));
    let ultimo;
    for (const m of ordine) {
      for (const web of (opz.web ? [true, false] : [false])) {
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
    if (!ultimo) { ultimo = new Error("Limite gratuito di Google raggiunto"); ultimo.stato = 429; }
    throw ultimo;
  }

  // v431+: IA di riserva: OpenRouter (modelli gratuiti), Groq e gli altri fornitori gratuiti → docs/ass-riserve.js
  const { formatoOAI, OR_AUTO, modelliGroq, nomeOR, modelliOR, queryDa, cacheW, cercaWeb, blocoWeb, SN_MOD, ZA_MOD, CO_MOD, modelliForn, listaOR, chiamaOAI, rispondiRiserve } = window.AssRiserve({ K, get, put, A, OR, GQ, SN, CO, ZA, omniURL, EXTRA, modKO, modFallito, modelliEx, chiaviDi, bid, voto, punteggioPer, settoreCorrente, usaExtra, oggi, ponte, cfURL, cfOn, CF_MOD, CF_TESTO, leggiPagina, conTempo, passo, aPagamento: (...a) => aPagamento(...a), contaUso });
  // ---------- testo formattato ----------
  function md(t, trovati) {
    const cit = (s) => s.replace(/\[([NAB])(\d+)\]/g, (x, k, i) => {
      const L = k === "N" ? trovati.news : k === "A" ? trovati.atti : trovati.bandi, o = L && L[i - 1];
      if (!o) return "";
      return k === "N" ? `<a class="ass-cit" data-anews="${esc(o.id)}">${k}${i}</a>` : (/^https?:\/\//i.test(o.link || "") ? `<a class="ass-cit" href="${esc(o.link)}" target="_blank" rel="noopener">${k}${i}</a>` : `${k}${i}`);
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

  return { modelli, ponte, cfURL, cfOn, CF_MOD, segnaCF, codicePonte, provaPonte, conTempo, passo, chiama, rispondi, jsonDa, normTag, jsonOk, OR_AUTO, modelliGroq, nomeOR, modelliOR, queryDa, cacheW, cercaWeb, SN_MOD, ZA_MOD, CO_MOD, modelliForn, listaOR, chiamaOAI, rispondiRiserve, md };
};
