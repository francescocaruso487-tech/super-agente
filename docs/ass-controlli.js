/* Pezzo staccato: ass-controlli.js
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssControlli = (ctx) => {
  const { FIGURE, get, put, A, riserve, haIA, nuovoId, PR, salvaLista, msgsDi, pratica, b64, AZIONI, salvaClienti, cliente, compila, oggi, estraiCervello, estraiCoinv, passo, rispondi, normTag, jsonOk, MOD, completezza, datiPerIA, smista, tecnicoPerDomanda, eseguiCalcolo, aggiornaScadenze, dataDaTesto, docInCorso, aggiorna, pillNuovi, NON_DOC, promptQuale, titoloDoc, prodotti, checklistDoc, swPrompt, luogoFresco, haPunto, aggiornaLuogo, programmaUfficio, trovaSullaMappa, catastaliDaTesto, tagliaImparare, normeCitate, normeLocale, notifica, estraiObiettivo, funzionarioPresto, serveParere, catturaVerifiche, h24ChatPresa, cacheGet, cachePut, istrCorso, leggi, vocAuto, zitto, vaiUltimo, aggiornaBarra, annota, giaImparata, mostraIngresso, nomeFig, rispostaColloquio, titolaPratica, stratiPratica, ricordaRichiesta } = ctx;
  // ---------- 🚦 controllo prima di inviare ----------
  function controlliInvio(p, m) {
    const out = [], P = prodotti(p.id), i = P.find((x) => x.m === m), M = msgsDi(p.id), k = M.indexOf(m);
    if (!M.slice(k + 1).some((x) => x.rev && x.r === "a") && !m.rivisto) out.push("Non è passato dalla 🐟 revisione a mente fresca");
    if (superato(p, m)) out.push("I dati della pratica sono cambiati dopo che è stato scritto: va rigenerato");
    const vuoti = (compila(m.t, p.id, m.mid).match(/\[[^\]\n]{3,60}\]/g) || []).filter((x) => !/^\[(N|A|B)\d+\]$/.test(x));
    if (vuoti.length) out.push(`${vuoti.length === 1 ? "C'è 1 dato" : "Ci sono " + vuoti.length + " dati"} da completare, per esempio ${[...new Set(vuoti)].slice(0, 3).join(", ")}`);
    const man = checklistDoc(p).filter((c) => c.st === "manca"); if (man.length) out.push(`Nel faldone ${man.length === 1 ? "manca 1 documento" : "mancano " + man.length + " documenti"} (es. ${man[0].t})`);
    if (/\{\{[A-Z]+\.[A-Za-z0-9_.]+\}\}/.test(compila(m.t, p.id, m.mid))) out.push("Ci sono dati del cliente o dell'immobile non ancora inseriti (scheda 👤 Dati)");
    const NL = normeLocale(normeCitate(compila(m.t, p.id, m.mid))).filter((x) => x.H.length || x.rec || (x.R && x.R.abrogata)), NW = ((m.vn || {}).righe || []).filter((r) => /modific|abrog|sostitu|prorog/.test(r.st));
    if (NW.length) out.push(`⚖️ Norme cambiate secondo la verifica web: ${NW.slice(0, 3).map((r) => r.k).join(", ")}`); else if (NL.length) out.push(`⚖️ Modifiche o notizie recenti su ${NL.slice(0, 3).map((x) => x.k).join(", ")}: verifica che il testo sia aggiornato`);
    if (!m.vn && normeCitate(compila(m.t, p.id, m.mid)).length) out.push("⚖️ Le norme citate non sono ancora state verificate sul web");
    return out;
  }

  // ---------- ⚠️ REGISTRO DEI LAVORI AUTOMATICI NON RIUSCITI (idea «silent-failure-hunter» di ECC) ----------
  // prima, se un lavoro automatico falliva (avvisi, vantaggi, giardiniere…), non se ne accorgeva nessuno: ora resta scritto e lo vedi nel contatore
  function problema(dove, e) {
    if (e && e.message === "ANNULLATO") return;
    const msg = !e ? "" : e.stato === 429 ? "limite gratuito delle IA raggiunto" : e.message === "CHIAVE" ? "manca una chiave IA valida" : /Failed to fetch|NetworkError|TEMPO|Nessuna connessione o servizio/i.test(e.message || "") ? "nessuna connessione o IA lenta" : (window.Italiano ? Italiano.traduci(String(e.message || e)) : String(e.message || e)).slice(0, 140);
    put("ass_problemi", [{ d: Date.now(), dove, msg }, ...get("ass_problemi", [])].slice(0, 30));
  }
  // v208: quando un lavoro automatico poi riesce, il suo vecchio avviso sparisce da solo
  function risolto(...dove) {
    const P = get("ass_problemi", []), R = P.filter((x) => !dove.includes(x.dove));
    if (R.length !== P.length) put("ass_problemi", R);
  }
  // ---------- 🔍 DOPPIO CONTROLLO (idea «santa-method» di ECC): una seconda IA, diversa e a mente fresca, ricontrolla i fatti ----------
  const sisCtrl = (max) => `Sei il CONTROLLORE QUALITÀ di uno studio tecnico in provincia di Caserta. Un collega (un'altra IA) ha scritto il testo qui sotto. Tu NON l'hai scritto: lo controlli a mente fresca, con occhio critico, prima che arrivi al titolare. Oggi è il ${oggi()}.
Controlla solo i fatti che contano: norme e articoli citati, importi e percentuali, scadenze e date, requisiti, enti e procedure, e che siano ANCORA IN VIGORE oggi. Usa i risultati della ricerca web e le fonti indicate.
Rispondi SOLO in questo formato:
ESITO: CONFERMATO   (i fatti principali sono giusti e attuali)
oppure
ESITO: DA VERIFICARE   (c'è almeno un errore, un dato superato o un'affermazione importante senza fonte)
poi da 0 a ${max} righe che iniziano con «- », una per problema: cosa non torna e qual è il dato giusto o dove verificarlo. Niente altro. Non inventare problemi: se va bene scrivi solo ESITO: CONFERMATO.`;
  async function doppioControllo(testo, o = {}) {
    const fonti = (o.fonti || []).filter((w) => w && (w.u || w.uri));
    const r = await rispondi(`TESTO DA CONTROLLARE:\n${String(testo).slice(0, 6000)}${fonti.length ? "\n\nFONTI CITATE DAL COLLEGA:\n" + fonti.map((w) => `- ${w.t || w.title || ""} ${w.u || w.uri}`).join("\n") : ""}`,
      { senzaStoria: true, sistema: sisCtrl(o.max || 3) + (o.extra || ""), web: true, queryWeb: o.queryWeb, evita: o.evita });
    const t = String(r.testo || ""), dubbio = /ESITO:\W*DA VERIFICARE/i.test(t), ok = /ESITO:\W*CONFERMATO/i.test(t);
    const punti = t.split("\n").map((x) => x.trim()).filter((x) => /^[-•*]\s+/.test(x)).map((x) => x.replace(/^[-•*]\s+/, "").replace(/\*\*/g, "").slice(0, 300)).slice(0, o.max || 3);
    return { esito: dubbio || (!ok && punti.length) ? "dubbio" : ok ? "ok" : "?", punti, mod: r.modello || "", web: (r.web || []).length > 0, d: Date.now() };
  }
  // 📊 v401 Consumi per tecnico e per lavoro: contati dalle risposte già salvate nelle pratiche (nessuna richiesta in più).
  function consumiPerTecnico() {
    const da = new Date(); da.setDate(1); da.setHours(0, 0, 0, 0); const t0 = da.getTime(), T = {}, L = [];
    PR.forEach((p) => { let n = 0; msgsDi(p.id).forEach((m) => { if (m.r !== "a" || (m.d || 0) < t0 || m.mod === "risposta salvata") return; n++; const k = m.fig || p.fig || "?"; (T[k] = T[k] || { n: 0, ms: 0 }).n++; T[k].ms += m.ms || 0; }); if (n) L.push([p.titolo || "pratica", n]); });
    const A = Object.entries(T).sort((x, y) => y[1].n - x[1].n).slice(0, 8), B = L.sort((x, y) => y[1] - x[1]).slice(0, 6);
    if (!A.length) return "";
    const nome = (id) => { const x = FIGURE.find((y) => y.id === id); return x ? x.ic + " " + x.nome : id; };
    return `<details><summary>Per tecnico e per lavoro (questo mese)</summary>${A.map(([k, v]) => `<div class="ass-comp"><span>${esc(nome(k))}</span><span>${v.n} risposte${v.ms ? " · " + (v.ms / v.n / 1000).toFixed(1) + " s in media" : ""}</span></div>`).join("")}<small class="ass-nota">Le pratiche che hanno chiesto di più</small>${B.map(([t, n]) => `<div class="ass-comp"><span>${esc(String(t).slice(0, 40))}</span><span>${n}</span></div>`).join("")}<small class="ass-nota">Si contano le risposte dei tecnici salvate nelle pratiche di questo telefono; i controlli e i lavori automatici sono nel conteggio sopra.</small></details>`;
  }
  // 📋 v401 Scheda di valutazione di ogni risposta: da quale IA, in quanto tempo, se ha cercato sul web, se è stata ricontrollata. Solo lettura, nessuna richiesta in più.
  function schedaRisposta(m) {
    if (!m || m.r !== "a" || !m.mod || m.uff && !m.ms) return "";
    const web = (m.web || []).length + (m.wf || []).length, c = m.ctrl;
    const dove = /Locale|locale|WebGPU|wllama|web-llm/.test(String(m.mod)) ? "sul telefono" : /salvata/.test(String(m.mod)) ? "dalle risposte salvate" : "online";
    const righe = [["Chi ha risposto", String(m.mod).slice(0, 60)], ["Dove", dove], m.ms ? ["Tempo", (m.ms / 1000).toFixed(1) + " s"] : null, ["Ricerca sul web", web ? web + " fonti" : "no"], ["Ricontrollo", c ? (c.esito === "ok" ? "sì, da " + (c.mod || "un'altra IA") : c.esito === "dubbio" ? "sì, con dubbi" : "non riuscito") : "non fatto"]].filter(Boolean);
    return `<details class="ass-scheda-ris"><summary>📋 Come è nata questa risposta</summary><div class="ass-nota">${righe.map(([k, v]) => `<div><b>${esc(k)}:</b> ${esc(v)}</div>`).join("")}</div></details>`;
  }
  function ctrlHtml(c, i) {
    if (!c) return "";
    const chi = c.mod ? ` <small>· controllato da ${esc(c.mod)}${c.web ? " con ricerca web" : ""}</small>` : "";
    if (c.esito === "ok") return `<div class="ass-ctrl ok">✅ <b>Doppio controllo: confermato</b>${chi}</div>`;
    if (c.esito === "dubbio") return `<div class="ass-ctrl dubbio">⚠️ <b>Doppio controllo: da verificare</b>${c.punti.length ? `<ul>${c.punti.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}${chi}</div>`;
    return `<div class="ass-ctrl">🔍 <b>Doppio controllo non riuscito</b> <small>(IA non disponibili)</small>${i != null ? ` <button class="mini" data-ass-ctrl="${i}">Riprova</button>` : ""}</div>`;
  }
  async function controllaMsg(pid, i) {
    const M = msgsDi(pid), m = M[i]; if (!m || A.attesa) return;
    A.attesa = true; A.inPratica = pid; A.lavoro = pid; A.annullato = false; A.errore = ""; A.inCorso = "🔍 Doppio controllo"; A.docInCorso = null; passo("Una seconda IA, diversa dalla prima, ricontrolla norme, importi e scadenze…");
    try { m.ctrl = await doppioControllo(compila(m.t, pid, m.mid), { fonti: m.wf || (m.web || []).map((w) => ({ t: w.title, u: w.uri })), evita: m.mod, queryWeb: (A._ultimaQ || "").slice(0, 150) || undefined }); put("ass_p_" + pid, M); }
    catch (e) { A.errore = e.message === "ANNULLATO" ? "" : "Doppio controllo non riuscito: " + (e.stato === 429 ? "limite delle IA gratuite raggiunto, riprova più tardi." : e.message === "CHIAVE" ? "serve una chiave IA (tocca 🔑)." : e.message); }
    A.attesa = false; A.inPratica = null; A.lavoro = null; aggiorna(); prossimoInCoda();
  }
  // ---------- 🚦 AVVISI A TRE LIVELLI (idea dagli allarmi dei sistemi di supporto alle decisioni): solo gli urgenti fanno suonare il telefono ----------
  const LIVELLI = { urgente: ["🔴", "Urgente", 5], attenzione: ["🟠", "Attenzione", 2], info: ["🔵", "Informazione", 0] };
  const livelloDa = (t) => { const x = String(t || "").toLowerCase(); return /urgen/.test(x) ? "urgente" : /attenz/.test(x) ? "attenzione" : /info/.test(x) ? "info" : ""; };
  const CRITERI_LIVELLO = "urgente = va fatto qualcosa entro 30 giorni, oppure c'è un obbligo nuovo, una sanzione o soldi che si perdono se non si agisce subito; attenzione = cambia qualcosa per la pratica ma c'è tempo; info = utile da sapere, nessuna azione richiesta";
  // il telefono suona solo per gli urgenti; gli «attenzione» arrivano in silenzio; le «informazioni» restano solo nell'app
  function notificaLivello(liv, tipo, oggetto, righe, o = {}) { const L = LIVELLI[liv] || LIVELLI.attenzione; if (!L[2]) return; notifica(tipo, (liv === "urgente" ? "URGENTE · " : "") + oggetto, righe, Object.assign({ prio: L[2] }, o)); }
  // scadenza entro N giorni scritta a parole o numeri (es. 31/12/2026, 15 gennaio 2027)
  function scadeEntro(t, giorni) {
    const s = String(t || "").toLowerCase(), MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
    let d = null, m = /(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/.exec(s);
    if (m) d = new Date(+(m[3].length === 2 ? "20" + m[3] : m[3]), +m[2] - 1, +m[1]);
    else if ((m = new RegExp("(\\d{1,2})\\s+(" + MESI.join("|") + ")\\s+(\\d{4})").exec(s))) d = new Date(+m[3], MESI.indexOf(m[2]), +m[1]);
    if (!d || isNaN(d)) return false; const g = (d - Date.now()) / 864e5; return g >= -1 && g <= giorni;
  }

  // ---------- 🐟 revisione a mente fresca + ⚠️ documento da aggiornare ----------
  const hashS = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
  function impronta(p, m) {
    if (!p) return "";
    const c = cliente(p.cliente) || {}, cc = {};
    Object.keys(c).sort().filter((k) => !/^(profilo|agg|d|creato|note|id)$/.test(k)).forEach((k) => (cc[k] = c[k]));
    return hashS(JSON.stringify({ c: cc, i: p.imm || {}, d: m.mid ? (p.moduli || {})[m.mid] || {} : null }));
  }
  const eDoc = (m) => !!(m && m.r === "a" && (m.mid || m.doc) && !m.rev);
  const superato = (p, m) => !!(eDoc(m) && m.imp && impronta(p, m) !== m.imp);
  function sistemaRevisore(pid, info) {
    const p = pratica(pid) || {};
    return `Sei un REVISORE ESTERNO e indipendente dello studio tecnico: un professionista esperto che NON ha partecipato alla conversazione e vede questo documento per la prima volta, «a mente fresca».
Hai SOLO: il documento da rivedere, i dati della pratica e le fonti dello studio. Non dare per scontato nulla che non sia scritto lì.
Controlla con occhio critico:
1. ERRORI: dati che non tornano tra loro o con i dati della pratica, conti, date, riferimenti catastali, nomi.
2. IPOTESI NON DICHIARATE: cose date per scontate che andrebbero verificate o scritte.
3. NORME: riferimenti sbagliati, superati o mancanti (cita solo norme che conosci con certezza o che trovi nelle fonti).
4. PARTI MANCANTI: sezioni, allegati, firme, dichiarazioni che un ente o il cliente si aspetterebbe.
5. RISCHI DI RESPONSABILITÀ per il tecnico.
I segnaposto tra {{…}} sono dati che l'app inserisce da sola: non sono errori, salvo che risultino ancora vuoti.
Rispondi in italiano semplice con: «🐟 Revisione a mente fresca» come titolo, poi i problemi trovati in elenco numerato dal più grave (per ognuno: dove, cosa non va, come correggerlo), poi in fondo il verdetto su una riga: «✅ Pronto da inviare» oppure «✏️ Da correggere» (con il numero di punti da sistemare). Se non trovi problemi veri dillo: non inventarne.
Tipo di documento: ${info.nome || "documento"}.${info.punto ? `\nRIVEDI DAL PUNTO DI VISTA DEL ${info.punto.nome.toUpperCase()} (${String(info.punto.ruolo || "").split(":")[0]}): concentrati sugli aspetti della tua professione e dillo nel titolo («🐟 Revisione del ${info.punto.nome}»).` : ""}${(p.fatti || []).length ? "\nFatti accertati della pratica: " + p.fatti.map((x) => x.t).join("; ") : ""}${info.mid ? "\nDati del modulo compilati:\n" + datiPerIA(p, info.mid) : ""}`;
  }

  // v206 REGOLA 1: quello che scrivi o detti non si tocca mai. Si svuota il riquadro solo se il testo è proprio quello appena inviato da te
  // (prima ogni risposta di un collega svuotava il riquadro e cancellava la domanda che stavi scrivendo).
  function svuotaBozza(testo) { const t = String(testo || "").trim(); if (!t) return; if (String(A.bozza || "").trim() === t) A.bozza = ""; const i0 = $("#ass-in"); if (i0 && i0.value.trim() === t) { i0.value = ""; aggiornaBarra(i0); } }
  async function invia(testo, opz = {}) {
    testo = (testo || "").trim();
    const pid = opz.pid || A.aperta;
    if (testo && !opz.nascondi && !opz.daApp && pid) { catastaliDaTesto(pratica(pid), testo); trovaSullaMappa(pratica(pid), testo); }
    if (!opz.cache && A.bozzaCache && testo === A.bozzaCache.q) { opz = Object.assign({}, opz, { cache: A.bozzaCache.k }); A.bozzaCache = null; }
    if ((!testo && !opz.azione && !opz.modulo && !opz.swDoc) || !pid) return;
    if (A.attesa) { // un lavoro è già in corso: questo va in coda e parte da solo dopo
      if (!opz.nonInCoda) {
        // 💾 anche il messaggio in coda si salva SUBITO nella chat (prima restava solo in memoria: chiudendo l'app andava perso)
        let uD = opz.uD;
        if (!uD && testo && !opz.nascondi && !opz.azione && !opz.modulo && !opz.swDoc) { const M0 = msgsDi(pid), um = { r: "u", t: testo, d: Date.now(), a: opz.fig || A.fig, att: true, coda: true, cli: opz.cliente ? true : undefined }; M0.push(um); put("ass_p_" + pid, M0); uD = um.d; }
        A.coda.push({ testo, opz: Object.assign({}, opz, { pid, fig: opz.fig || A.fig, inCoda: true, uD }), titolo: etichettaLavoro(testo, opz), pid }); if (A.aperta === pid && !opz.nascondi) svuotaBozza(testo); aggiorna(); }
      return;
    }
    A.lavoro = pid;
    if (!opz.intervento && !opz.tieniVoce) zitto();
    if (testo && !opz.nascondi && !opz.azione && !opz.modulo && !opz.swDoc && !opz.daApp) { // daApp: domanda preparata da un tasto dell'app, non è una richiesta del cliente
      annota(pid, testo);
      const pp = pratica(pid); // pratica aperta dal fascicolo: alla prima richiesta va al professionista giusto
      if (pp && pp.coll && pp.coll.attiva && pp.coll.coda.length && !opz.intervento && !opz.dentroColloquio) { A.bozza = ""; const i0 = $("#ass-in"); if (i0) i0.value = ""; rispostaColloquio(pid, testo); return; }
      // 💾 presentazione, incarico o problema scritti dentro una pratica: si salvano subito nelle note e nella memoria, anche senza IA
      if (pp && (/nuov[oa]\s+client|incaric|mi chiamo|il mio problema|ho un problema/i.test(testo) || (!msgsDi(pid).some((m) => m.r === "u") && !(pp.note || "").trim()))) ricordaRichiesta(pp, testo, msgsDi(pid).some((m) => m.r === "u"));
      if (pp && / – nuova pratica$/.test(pp.titolo) && !msgsDi(pid).some((m) => m.r === "u")) { const sm = smista(testo), cl = cliente(pp.cliente), ogg = /\b(?:deve|devo|vuole|vorrebbe|dobbiamo|bisogna|serve)\s+(?:fare\s+|realizzare\s+)?(.{4,60}?)(?:[.;]|$)/i.exec(testo); pp.fig = sm.fig; pp.team = sm.team; A.fig = sm.fig; pp.titolo = `${cl ? cl.nome + " – " : ""}${ogg ? ogg[1] : testo.slice(0, 50)}`; salvaLista(); }
      else if (pp && !opz.fig && !opz.intervento && !opz.dentroColloquio && msgsDi(pid).some((m) => m.r === "u")) { // v225: domanda di un altro settore → risponde il tecnico di quel settore
        const altro = tecnicoPerDomanda(testo, pp.fig);
        if (altro) { opz = Object.assign({}, opz, { fig: altro }); if (!(pp.team || []).includes(altro)) { pp.team = [...(pp.team || []), altro]; salvaLista(); }
          const M0 = msgsDi(pid), fa = FIGURE.find((x) => x.id === altro); M0.push({ r: "v", k: "nota", t: `${fa.ic} Domanda di un altro settore: risponde ${fa.nome}`, d: Date.now() }); put("ass_p_" + pid, M0); }
      }
    }
    const mo = opz.modulo && MOD()[opz.modulo];
    if (opz.azione === "sintesi") { const ps = pratica(pid) || {}; opz = Object.assign({}, opz, { extra: [opz.extra, (ps.compiti || []).length ? "COMPITI: " + ps.compiti.map((c) => `${c.ok ? "[fatto] " : ""}${c.t}${c.d ? " (entro " + c.d + ")" : c.q ? " (" + c.q + ")" : ""}`).join("; ") : "", (ps.decisioni || []).length ? "DECISIONI: " + ps.decisioni.map((d) => `${d.t}${d.ok ? " → deciso: " + d.scelta : " (da decidere)"}`).join("; ") : ""].filter(Boolean).join("\n") }); }
    const az = opz.azione === "quale" ? [AZIONI.quale[0], promptQuale(pratica(pid))] : opz.swDoc ? [`🧰 ${opz.swDoc}`, swPrompt(opz.swDoc, testo)] : opz.azione ? AZIONI[opz.azione] : mo ? [`${mo.ic} ${mo.nome}`, mo.istr + "\n\nUsa questi DATI DEL MODULO compilati dall'utente (dove trovi {{MOD.…}} scrivi esattamente quel segnaposto: l'app lo sostituirà con il dato vero):\n" + datiPerIA(pratica(pid), opz.modulo)] : null;
    const docAz = !!az && !NON_DOC.includes(opz.azione);
    if (docAz && !opz.scaletta && !opz.scalOk && opz.azione !== "ricerca" && opz.azione !== "sintesi" && get("ass_scaletta", true)) opz = Object.assign({}, opz, { scaletta: true });
    const mostra = az ? `${opz.scaletta ? "📑 Scaletta: " : ""}${az[0]}${testo ? " — " + testo : ""}` : testo;
    A.errore = ""; if (A.aperta === pid && !opz.inCoda && !opz.nascondi) svuotaBozza(testo); A.attesa = true; A.figLav = opz.fig || A.fig; A.annullato = false; A.inCorso = mostra; A.passo = ""; A.inPratica = pid; A.docInCorso = docAz && !opz.scaletta ? az[0] : null; if (A.docInCorso && A.aperta === pid && !opz.inCoda) A.ptab = "chat";
    aggiorna();
    let autoC = null;
    // 💾 il messaggio dell'utente si salva SUBITO nella pratica (prima era salvato solo dopo la risposta dell'IA: se nessuna IA rispondeva, andava perso)
    let uMsg = null;
    if (!opz.nascondi) { const M0 = msgsDi(pid), vec = opz.uD && M0.find((m) => m.r === "u" && m.d === opz.uD);
      if (vec) { uMsg = vec; uMsg.att = true; delete uMsg.coda; delete uMsg.nr; } else { uMsg = { r: "u", t: mostra, d: Date.now(), a: opz.fig || A.fig, att: true }; M0.push(uMsg); }
      if (opz.cliente) uMsg.cli = true; if (opz.azione || opz.modulo || opz.swDoc) uMsg.nrp = true;
      put("ass_p_" + pid, M0); if (A.aperta === pid) { A.seguo = true; A.nuovi = 0; pillNuovi(); } }
    // 🏢 se chiudi l'app mentre aspetti, questa domanda (anonima) passa all'ufficio H24 che finisce la risposta
    A.chatCorrente = uMsg && !uMsg.nrp ? { pid, uD: uMsg.d, fig: opz.fig || A.fig, msgs: null } : null;
    try {
      { const pL = pratica(pid); if (pL && window.Geo && testo && !luogoFresco(pL) && haPunto(pL) && /vincol|fium|torrent|\bcanale|zona (sismic|climatic|omi|rossa|agricol|di rispetto)|sismic|frana|frane|alluvion|cimiter|\bomi\b|\bprg\b|\bpuc\b|quota sul mare|bosc|parco nazional|parco regional|ferrovi|fascia di rispetto|paesaggistic|idrogeolog|natura 2000|zona climatica|elettrodott/i.test(testo)) { passo("Interrogo le mappe del luogo (vincoli, rischi, fasce)…"); await Promise.race([aggiornaLuogo(pL), new Promise((ok) => setTimeout(ok, 15000))]); } }
      const docs = (A.docs[pid] || []).filter((d) => !d.escluso);
      let parti = [];
      if (docs.length) { passo(`Leggo ${docs.length} document${docs.length === 1 ? "o" : "i"} della pratica…`); for (const d of docs) parti.push({ inline_data: { mime_type: d.mime, data: await b64(d.blob) } }); }
      if (opz.video) { passo("Guardo il video…"); parti.push({ file_data: { file_uri: opz.video } }); }
      if (opz.immagine) parti.push({ inline_data: { mime_type: opz.immagine.mime, data: opz.immagine.data } });
      const domanda = (opz.scaletta ? "PRIMA DI SCRIVERE IL DOCUMENTO prepara SOLO LA SCALETTA (non scrivere il documento):\n- titolo del documento;\n- sezioni numerate, per ognuna 1-2 righe di cosa conterrà;\n- in fondo «Dati che mi mancano:» con l'elenco puntato (o «nessuno»).\nBreve, adatta al telefono. Il documento da preparare è questo:\n" : "") + (az ? `${az[1]}${opz.extra ? "\n\n" + opz.extra : ""}${testo ? "\nIndicazioni dell'utente: " + testo : ""}${az[0].includes("Controlla") && !docs.length ? "\n(Nessun documento allegato: dillo e spiega cosa allegare.)" : ""}` : testo + (opz.extra ? "\n\n" + opz.extra : ""));
      const chi = opz.fig || A.fig; A._ultimaQ = testo || mostra;
      const hitC = opz.cache && opz.sostituisci == null ? cacheGet(opz.cache) : null; 
      { const pn = pratica(pid); if (pn && pn.notaNorme) setTimeout(() => { delete pn.notaNorme; salvaLista(); }, 0); }
      const tIniz = Date.now(); const cr = {}; const r = hitC ? { testo: hitC.t, modello: "risposta salvata", trovati: { news: [], atti: [], bandi: [] } } : await rispondi(domanda, { corsiaRef: cr, fig: chi, parti, chatD: uMsg && uMsg.d, lungo: docAz && !opz.scaletta, senzaStoria: !!opz.revisione, sistema: opz.revisione ? sistemaRevisore(pid, opz.revisione) : undefined, conNorme: !!opz.revisione, web: !!opz.web, webFacoltativo: !!opz.webFacoltativo, queryWeb: opz.queryWeb, istr: (pratica(pid) || {}).corso && !az && !opz.revisione ? istrCorso(pratica(pid)) : opz.cliente && !az ? ctx.ISTR_CLIENTE : az && opz.scaletta ? "Rispondi solo con la scaletta richiesta, in italiano semplice." : az && !docAz ? "Rispondi in modo chiaro e pratico, seguendo esattamente il formato richiesto." : az ? "Produci il testo completo e definitivo, pronto da copiare. Dove mancano dati usa segnaposto tra parentesi quadre, es. [nome committente]. Scrivi SOLO il documento, senza frasi di presentazione prima. Dopo il documento vai a capo e scrivi una riga «NOTA PER TE:» seguita da 2-4 righe brevi e parlate con cosa completare e verificare." : "", cerca: (testo || "") + " " + ((pratica(pid) || {}).note || "") + " " + (az ? az[0] : "") });
      const M = msgsDi(pid);
      if (uMsg) { delete uMsg.att; delete uMsg.nr; uMsg.doc = docs.length || undefined; uMsg.a = chi; if (!M.includes(uMsg)) M.push(uMsg); }
      if (A.aperta === pid && !opz.inCoda) { if (mo) A.modulo = null; A.ptab = "chat"; } else if (A.aperta === pid) { if (mo && A.modulo === opz.modulo) A.modulo = null; } else if (docAz && !opz.scaletta) A.avviso = { t: `📄 Pronto: ${az[0].replace(/^\S+\s/, "")}`, pid, quando: Date.now() };
      if (opz.cache && !hitC && r.testo) cachePut(opz.cache, r.testo);
      r.testo = normTag(r.testo); // righe-comando scritte storte dalle IA gratuite («- **COMPITO**: …») diventano leggibili
      const ec = estraiCoinv(r.testo); r.testo = ec.testo;
      if (hitC) r.testo += `\n\n♻️ _Risposta già pronta dal ${new Date(hitC.d).toLocaleDateString("it-IT")}: non ha consumato domande._`;
      if (!opz.intervento && get("ass_auto", true) && puoFig(chi, "auto") && !get("ass_riservato", false) && (ec.c.length || !az)) { if (entrano()) ec.c.forEach((c) => (c.fatto = true)); autoC = { coda: ec.c.slice(), chi, domanda: testo || mostra, regia: !az }; }
      if (opz.quadro || opz.compiti) { const pq = pratica(pid), comp = []; r.testo = r.testo.replace(/^\s*\**COMPITO:?\**\s*([a-z_]+)\s*\|\s*([^|\n]+?)\s*(?:\|\s*(.+))?$/gim, (x, id, t2, q) => { comp.push({ cr: Date.now(), fig: FIGURE.some((f) => f.id === id.toLowerCase()) ? id.toLowerCase() : "", t: t2.trim().slice(0, 160), q: (q || "").trim().slice(0, 60), ok: false }); return ""; }).trim(); if (comp.length && pq) { pq.compiti = [...(pq.compiti || []), ...comp]; r.testo += `\n\n**${comp.length} compiti** aggiunti nella scheda ✅ Compiti.`; } }
      { const pp = pratica(pid); if (pp) { pp.team = [...new Set([...(pp.team || []), chi])]; if (docAz && !opz.scaletta && opz.azione !== "ricerca" && opz.azione !== "sintesi") setTimeout(() => funzionarioPresto(pp), 0); } }
      if (opz.azione === "lezioni") { const pl = pratica(pid), nuove = []; r.testo.replace(/^\s*\**LEZIONE:?\**\s*(.+)$/gim, (x, t2) => { nuove.push({ t: t2.trim().slice(0, 240), fig: chi, team: (pl && pl.team) || [], d: Date.now(), pid }); return x; }); if (nuove.length) { put("ass_lezioni", [...get("ass_lezioni", []).filter((x) => x.pid !== pid), ...nuove].slice(-150)); r.testo += `\n\n📚 **${nuove.length} lezioni** salvate nell'esperienza dello studio: i colleghi le useranno nelle pratiche simili.`; } }
      let apri; if (opz.azione === "quale") { apri = []; r.testo = r.testo.replace(/^\s*\**APRI:?\**\s*(modello|calcolo|strumento)\s*\|\s*([a-z0-9_]+)\s*(?:\|\s*(.+))?$/gim, (x, tp, id, pq) => { tp = tp.toLowerCase(); id = id.toLowerCase(); const ok = tp === "modello" ? MOD()[id] && MOD()[id].sez : tp === "calcolo" ? ((window.CALCOLI || {}).CALC || []).some((c) => c.id === id) : AZIONI[id] && id !== "quale"; if (ok) apri.push({ tp, id, pq: (pq || "").trim().slice(0, 140) }); return ""; }).trim(); }
      if (opz.azione === "decisioni") { const pd = pratica(pid), dec = []; r.testo = r.testo.replace(/^\s*\**DECISIONE:?\**\s*([^|\n]+?)\s*\|\s*([^|\n]+?)\s*(?:\|\s*([^|\n]*?))?\s*(?:\|\s*(.*))?$/gim, (x, chi2, t2, inf, bl) => { const id = chi2.trim().toLowerCase(); dec.push({ chi: FIGURE.some((f) => f.id === id) ? id : "cliente", t: t2.trim().slice(0, 200), info: (inf || "").trim().slice(0, 200), blocca: (bl || "").trim().slice(0, 160), ok: false }); return ""; }).trim(); if (dec.length && pd) { pd.decisioni = dec; salvaLista(); r.testo += `\n\n🗺️ **${dec.length} decisioni** in ordine nella scheda ✅ Compiti: si affrontano una alla volta.`; } }
      { const pc = pratica(pid); if (pc && pc.corso) { const T = [], AP = []; r.testo = r.testo.replace(/^\s*\**TAPPA:?\**\s*(\d+)\s*\|\s*([^|\n]+?)\s*\|\s*(fatto|ora|dopo)\b.*$/gim, (x, n, t2, st) => { T.push({ n: +n, t: t2.trim().slice(0, 90), s: st.toLowerCase() }); return ""; }).replace(/^\s*\**APPRESO:?\**\s*([^|\n]+?)\s*(?:\|\s*(.+))?$/gim, (x, t2, fo) => { AP.push({ t: t2.trim().slice(0, 220), fonte: (fo || "").trim().slice(0, 140) }); return ""; }).trim();
        if (T.length) pc.corso.tappe = T.sort((a, b) => a.n - b.n).slice(0, 15);
        if (AP.length) { const L = get("ass_appreso", []); AP.forEach((x) => { if (!L.some((y) => y.pid === pid && y.t === x.t)) L.push({ ...x, arg: pc.corso.arg, fig: chi, pid, d: Date.now() }); }); put("ass_appreso", L.slice(-300)); r.testo += `\n\n🧠 **Imparato:** ${AP.map((x) => x.t).join("; ")}`; }
        if (T.length || AP.length) salvaLista(); } }
      const calc = []; r.testo = r.testo.replace(/^\s*\**CALCOLO:?\**\s*([a-z0-9_]+)\s*\|?\s*(.*)$/gim, (x, id, args) => { const k = eseguiCalcolo(id.toLowerCase(), args); if (k) calc.push(k); return ""; }).trim();
      const docProp = []; r.testo = r.testo.replace(/^\s*\**DOCUMENTO:?\**\s*([a-z0-9_]+).*$/gim, (x, id) => { if (MOD()[id.toLowerCase()] && MOD()[id.toLowerCase()].sez) docProp.push(id.toLowerCase()); return ""; }).trim();
      { const pf = pratica(pid), nuovi = [], perCli = []; r.testo = r.testo.replace(/^[ \t]*(?:[-*•][ \t]*)?\**[ \t]*(FATT[OI](?: (?:DEL )?CLIENTE)?[ \t]*\**[ \t]*:?|[Ff]att[oi](?: (?:del )?cliente)?[ \t]*\**[ \t]*:)\**[ \t]*(.+)$/gm, (x, et, t2) => { t2 = t2.replace(/\*+$/, "").trim(); if (t2.length > 2) (/cliente/i.test(et) ? perCli : nuovi).push(t2.slice(0, 200)); return ""; }).trim();
        if (pf && nuovi.length) { pf.fatti = pf.fatti || []; nuovi.forEach((t2) => { if (!pf.fatti.some((y) => y.t.toLowerCase() === t2.toLowerCase())) pf.fatti.push({ t: t2, fig: chi, d: Date.now() }); }); pf.fatti = pf.fatti.slice(-60); salvaLista(); }
        const cf2 = pf && cliente(pf.cliente); if (cf2 && perCli.length) { cf2.profilo = cf2.profilo || []; perCli.forEach((t2) => { if (!cf2.profilo.some((y) => y.t.toLowerCase() === t2.toLowerCase())) cf2.profilo.push({ t: t2, d: Date.now() }); }); cf2.profilo = cf2.profilo.slice(-40); salvaClienti(); } }
      r.testo = estraiCervello(r.testo, chi, pid);
      r.testo = estraiObiettivo(r.testo, pratica(pid), chi);
      { const nc = []; r.testo = r.testo.replace(/^\s*\**NUOVA COMPETENZA:?\**\s*([^|\n]+?)\s*(?:\|\s*(.+))?$/gim, (x, t2, m2) => { nc.push({ id: nuovoId(), fig: chi, t: t2.trim().slice(0, 140), m: (m2 || "").trim().slice(0, 160), da: "chat" }); return ""; }).trim(); if (nc.length) { const L = get("ass_imparare", []); nc.forEach((x) => { if (!L.some((y) => y.t === x.t) && !giaImparata(x)) L.push(x); }); put("ass_imparare", tagliaImparare(L).slice(-200)); r.testo += `\n\n🆕 **Nuova competenza da imparare:** ${nc.map((x) => x.t).join("; ")} (in Accoglienza → Da imparare).`; } }
      if (!docAz) catturaVerifiche(pratica(pid), r.testo, chi);
      let notaDoc; if (docAz && !opz.scaletta) { const mn = /^\s*\**NOTA PER TE:?\**\s*/im.exec(r.testo); if (mn && mn.index > 40) { notaDoc = r.testo.slice(mn.index + mn[0].length).trim().slice(0, 1200); r.testo = r.testo.slice(0, mn.index).trim(); } }
      M.push({ r: "a", fig: chi, corsia: (!hitC && cr.v) || undefined, nota: notaDoc, calc: calc.length ? calc : undefined, verbale: opz.verbale || undefined, sintesi: opz.quadro || undefined, coinv: ec.c.length && !opz.quadro ? ec.c : undefined, intervento: opz.intervento || undefined, wf: (r.web || []).length ? r.web.map((w) => ({ t: w.title, u: w.uri })) : undefined, novita: opz.novita || undefined, liv: opz.livello || undefined, apri: apri && apri.length ? apri : undefined, t: r.testo, mid: opz.scaletta ? undefined : opz.modulo || undefined, doc: docAz && !opz.scaletta, scal: opz.scaletta ? { azione: opz.azione, modulo: opz.modulo, sw: opz.swDoc, swc: opz.swDoc ? testo : undefined } : undefined, az: opz.azione || undefined, sw: opz.swDoc || undefined, swc: opz.swDoc ? testo.slice(0, 80) || undefined : undefined, d: Date.now(), ms: hitC ? 0 : Date.now() - tIniz, rev: opz.revisione ? true : undefined, imp: docAz && !opz.scaletta ? impronta(pratica(pid), { mid: opz.modulo }) : undefined, mod: r.modello, web: r.web, tr: { news: r.trovati.news.map((n) => ({ id: n.id, titolo: n.titolo })), atti: r.trovati.atti.map((a) => ({ titolo: a.titolo, link: a.link })), bandi: r.trovati.bandi.map((b) => ({ titolo: b.titolo, link: b.link })) } });
      if (opz.sostituisci != null && eDoc(M[opz.sostituisci]) && eDoc(M[M.length - 1])) { const old = M[opz.sostituisci], nw = M[M.length - 1]; nw.ver = [...(old.ver || []), { t: old.t, d: old.ed || old.d || Date.now(), perche: "prima della rigenerazione" }].slice(-5); nw.st = old.st === "inviato" ? "bozza" : old.st; M[opz.sostituisci] = { r: "v", k: "nota", t: "🔄 Rigenerato: " + titoloDoc(old).replace(/^\S+\s/, "") + " (la versione precedente è in 🕘 Versioni)", d: Date.now() }; }
      if (opz.revisione && opz.revisione.i != null && M[opz.revisione.i] && eDoc(M[opz.revisione.i])) { M[opz.revisione.i].rivisto = Date.now(); if (/da correggere/i.test(r.testo)) M[opz.revisione.i].st = "rivedere"; }
      // 🔍 doppio controllo automatico sugli avvisi delle novità: una seconda IA diversa ricontrolla norme, importi e scadenze
      { const mm = M[M.length - 1]; const parere = !(opz.novita || opz.doppio) && !get("ass_riservato", false) && serveParere(mm, opz, docAz);
        if (((opz.novita || opz.doppio) || parere) && mm && mm.r === "a" && get("ass_doppio", true) && !/non cambia nulla/i.test(mm.t) && !hitC) {
        // 🔍 secondo parere (v209): la risposta si vede SUBITO, il bollino arriva appena l'altra IA ha finito
        if (parere) { put("ass_p_" + pid, M); aggiorna(); }
        passo(parere ? "🔍 Secondo parere: un'altra IA, diversa da quella che ha risposto, ricontrolla norme, importi e scadenze…" : "🔍 Doppio controllo: una seconda IA, diversa dalla prima, ricontrolla i fatti…");
        try { mm.ctrl = await doppioControllo(mm.t, { fonti: (r.web || []).map((w) => ({ t: w.title, u: w.uri })), queryWeb: opz.queryWeb || (parere ? String(testo || "").slice(0, 150) || undefined : undefined), evita: mm.mod }); }
        catch (e) { if (parere) { A.annullato = false; if (e.message !== "ANNULLATO") mm.ctrl = { esito: "errore", punti: [], d: Date.now() }; } // la risposta c'è già: il secondo parere si può rifare col tasto
          else { if (e.message === "ANNULLATO") throw e; mm.ctrl = { esito: "errore", punti: [], d: Date.now() }; problema("Doppio controllo di un avviso", e); } } } }
      if (M.length > 300) M.splice(0, M.length - 300);
      if (autoC) autoC.idx = M.length - 1;
      { const pq = pratica(pid); if (pq) { if (aggiornaScadenze(pq)) salvaLista();
        // compiti con "entro quando" a parole: data vera per agenda e promemoria
        (pq.compiti || []).forEach((c) => { if (!c.d && c.q) { const d = dataDaTesto(c.q); if (d) c.d = new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); } });
        // documento proposto: dall'assistente o perché i dati sono quasi completi
        if (!opz.modulo && !opz.intervento) { pq.proposti = pq.proposti || []; const giaFatti = M.filter((m) => m.mid).map((m) => m.mid);
          const cand = [...docProp, ...docInCorso(pq).filter((d) => parseInt(d.pc) >= 60).map((d) => d.mid)].find((mid) => !pq.proposti.includes(mid) && !giaFatti.includes(mid));
          if (cand) { pq.proposti.push(cand); M.push({ r: "a", fig: chi, req: { tipo: "doc", stato: "attesa", fig: chi, mid: cand }, t: `📄 ${nomeFig(chi)}: «Ho i dati per ${MOD()[cand].nome} (compilato ${completezza(pq, cand) || "0%"}). Lo preparo?»`, d: Date.now() + 1 }); }
        }
        salvaLista(); } }
      put("ass_p_" + pid, M);
      if (vocAuto() && A.aperta === pid) { const fx = FIGURE.find((x) => x.id === chi) || {}; leggi((docAz && !opz.scaletta ? `Ho preparato: ${az[0].replace(/^\S+\s/, "")}. Lo trovi nel Faldone, pronto da leggere, modificare o scaricare.${notaDoc ? " " + notaDoc : ""}` : compila(r.testo, pid, opz.modulo)), pid + ":" + (M.length - 1), chi); }
      const p = pratica(pid); if (p) { p.agg = Date.now(); p.n = M.length; p.ult = testo; salvaLista(); }
      A.scorri = true;
    } catch (e) {
      if (uMsg) { const M1 = msgsDi(pid), k1 = M1.indexOf(uMsg); delete uMsg.att;
        if (e.message === "ANNULLATO") { if (k1 >= 0) M1.splice(k1, 1); }
        else { uMsg.nr = true; if (opz.cliente) uMsg.cli = true; if (opz.azione || opz.modulo || opz.swDoc) uMsg.nrp = true; if (k1 < 0) M1.push(uMsg); }
        put("ass_p_" + pid, M1); }
      if (A.aperta === pid && (!uMsg || e.message === "ANNULLATO") && !opz.nascondi && !String(A.bozza || "").trim()) A.bozza = testo;
      A.errore = e.message === "CHIAVE" ? "Google non accetta la chiave. Controlla di averla copiata intera; se è appena creata aspetta 1-2 minuti e riprova." :
        e.message === "ANNULLATO" ? "" :
        e.message === "TEMPO" ? "Google non ha risposto in tempo. Riprova (a volte il servizio gratuito è lento)." :
        e.stato === 429 ? (riserve() ? "Limite gratuito raggiunto su Google e anche sulle IA di riserva: riprova tra qualche minuto (o domani)." : "Hai raggiunto il limite gratuito di Google per ora: riprova tra qualche minuto (o domani). Per non restare a piedi aggiungi un'IA di riserva (OpenRouter o Groq) dalle impostazioni ⚙️.") :
        /Failed to fetch|NetworkError|Nessuna connessione o servizio/i.test(e.message) ? "Nessuna connessione: riprova quando sei online." : /nessuna risposta/i.test(e.message) ? "In questo momento nessuna IA ha risposto (limiti gratuiti o rete)." : "Errore: " + e.message;
      if (A.errore && uMsg && e.message !== "ANNULLATO") A.errore += " Il tuo messaggio è salvato nella pratica: tocca 🔁 Riprova sotto il messaggio quando vuoi.";
      if (e.message === "CHIAVE") A.impost = true;
    }
    if (A.chatCorrente && A.chatCorrente.affidato) h24ChatPresa(A.chatCorrente); // l'app ha finito da sola: all'ufficio non serve più
    A.chatCorrente = null;
    A.attesa = false; A.inPratica = null; A.docInCorso = null; A.lavoro = null;
    aggiorna(); if (A.aperta === pid) vaiUltimo();
    if (testo && !opz.nascondi && !opz.modulo && !opz.azione && !opz.swDoc && !A.errore) programmaUfficio(pid);
    if (!A.errore) { const pt = pratica(pid); if (pt && pt.titNuova && !pt.titAuto && !pt.titMan) setTimeout(() => titolaPratica(pid), 1500); }
    if (!A.errore && !opz.nascondi) setTimeout(() => stratiPratica(pid), 6000); // 🧱 memoria a strati: riassume i pezzi vecchi delle pratiche lunghe
    if (autoC && !A.annullato && A.aperta === pid && !A.errore) {
      const da = FIGURE.find((x) => x.id === autoC.chi), fatti = [autoC.chi], ok = (id) => FIGURE.some((f) => f.id === id) && id !== autoC.chi;
      if (autoC.regia) {
        let dec = null;
        A.attesa = true; A.inPratica = pid; A.inCorso = "🧭 La regia dello studio analizza il caso"; A.docInCorso = null; passo("Guardo se serve un collega o c'è un vantaggio per il cliente…"); aggiorna();
        try {
          const elenco = FIGURE.filter((x) => x.id !== autoC.chi).map((x) => `${x.id}: ${x.nome} (${x.comp || ""})`).join("\n");
          const rr = await rispondi(`Domanda dell'utente: ${autoC.domanda}\nHa risposto per primo: ${da.nome}.${autoC.coda.length ? "\nColleghi che ha suggerito: " + autoC.coda.map((h) => `${h.id} (${h.m})`).join("; ") : ""}`, { leggero: true, sistema: `Sei la REGIA di uno studio multidisciplinare in provincia di Caserta. Analizza il caso e la risposta già data e decidi quali altri professionisti devono intervenire ADESSO e quali servono PIÙ AVANTI nella procedura. Coinvolgi solo chi serve davvero per portare a termine la pratica correttamente (es. l'avvocato solo se ci sono liti, contestazioni, contratti o rischi legali; il notaio solo se serve un atto notarile). Cerca anche opportunità per far risparmiare il cliente, fargli guadagnare di più o fare prima (bonus, agevolazioni, procedure semplificate, scadenze da sfruttare) e affida la verifica al professionista giusto.\nProfessionisti disponibili:\n${elenco}\nRispondi SOLO con JSON valido: {"subito":[{"id":"...","domanda":"domanda precisa al collega, max 30 parole"}],"dopo":[{"id":"...","quando":"in quale fase servirà, max 12 parole"}],"opportunita":"PROPOSTA concreta per il cliente scritta come consiglio deciso (cosa conviene fare e perché: risparmio, guadagno, tempo; max 30 parole) oppure stringa vuota","opp_chi":"id del professionista che la sviluppa"}. Al massimo 3 elementi in "subito" e 3 in "dopo". Se non serve nessuno lascia le liste vuote.` });
          dec = jsonOk(rr.testo);
        } catch (e) { dec = null; }
        A.attesa = false; A.inPratica = null;
        if (dec) {
          const sub = (dec.subito || []).filter((x) => x && ok(x.id)).slice(0, 3), dopo = (dec.dopo || []).filter((x) => x && ok(x.id) && !sub.some((y) => y.id === x.id)).slice(0, 3);
          autoC.coda = sub.map((x) => ({ id: x.id, m: String(x.domanda || "").slice(0, 220) }));
          autoC.opp = String(dec.opportunita || "").slice(0, 300);
          const Mm = msgsDi(pid), main = Mm[autoC.idx];
          const piuAvanti = dopo.map((x) => ({ id: x.id, m: "Più avanti: " + String(x.quando || "").slice(0, 120) }));
          // v206 REGOLA 2: i colleghi non entrano più da soli; sotto la risposta compare «Chiedi anche a…» e decidi tu
          if (main && !entrano()) { const gia = (main.coinv || []).filter((c) => !/^Più avanti/.test(c.m || "")); main.coinv = [...gia, ...autoC.coda.filter((c) => !gia.some((y) => y.id === c.id)), ...piuAvanti].slice(0, 6); autoC.coda = []; if (autoC.opp) main.opp = autoC.opp; put("ass_p_" + pid, Mm); }
          else if (main) { main.coinv = piuAvanti; if (autoC.opp) main.opp = autoC.opp; put("ass_p_" + pid, Mm); }
          // 💡 l'opportunità non resta un'etichetta da interpretare: il tecnico giusto la sviluppa DA SOLO come proposta concreta (scelta di Francesco, 6/12)
          if (autoC.opp) { const of = ok(dec.opp_chi) || dec.opp_chi === autoC.chi ? dec.opp_chi : autoC.chi; if (main) { main.oppChi = of; put("ass_p_" + pid, Mm); } if (entrano() && get("ass_proposte", true)) autoC.propo = { fig: of, t: autoC.opp }; }
        }
        aggiorna();
      }
      // i colleghi non entrano da soli: chiedono il permesso, uno alla volta
      const pg = pratica(pid);
      if (pg && autoC.coda.length && entrano()) {
        pg.giro = { coda: autoC.coda.filter((c, k, L) => ok(c.id) && L.findIndex((y) => y.id === c.id) === k).slice(0, 3).map((c) => ({ id: c.id, m: c.m, da: c.da || autoC.chi })), entrati: 0, chi: autoC.chi, domanda: autoC.domanda, opp: autoC.opp || "" };
        salvaLista(); mostraIngresso(pid);
      }
      A.fig = autoC.chi; aggiorna();
      if (autoC.propo && haIA()) invia(promptProposta(autoC.propo.t), { pid, fig: autoC.propo.fig, nascondi: true, intervento: "💡 proposta dello studio, di sua iniziativa", web: true, webFacoltativo: true });
    }
    prossimoInCoda();
  }
  // v206: con «Colleghi da soli: no» (predefinito) i colleghi e la proposta partono solo se li tocchi; «sì» = come prima (entrano uno dopo l'altro)
  function entrano() { return get("ass_entrano", false); }
  const puoFig = (fig, az) => !(window.Registro && window.Registro.puo) || window.Registro.puo(fig, az); // v419: permessi per singolo tecnico (registro.js)
  function promptProposta(t) { return `La regia dello studio ha visto questa opportunità per il cliente: «${t}».\nSviluppala TU, di tua iniziativa, come PROPOSTA CONCRETA al titolare (non chiedergli se la vuole, non lasciarla in sospeso): 1) 👉 cosa ti consiglio di fare e perché conviene per raggiungere l'obiettivo del cliente; 2) quanto si risparmia o si guadagna (stima con cifre) e in quanto tempo; 3) requisiti, scadenze e rischi da evitare, con la fonte verificata; 4) il primo passo che faccio io adesso. Se dopo la verifica l'opportunità non regge, dillo in una riga e proponi l'alternativa migliore. Massimo 180 parole, frasi brevi, niente premesse.`; }
  A.coda = A.coda || [];
  function prossimoInCoda() { if (!A.attesa && A.coda.length) { const j = A.coda.shift(); aggiorna(); setTimeout(() => invia(j.testo, j.opz), 250); } }
  function etichettaLavoro(testo, opz) { return opz.swDoc ? "🧰 " + opz.swDoc : opz.azione && AZIONI[opz.azione] ? AZIONI[opz.azione][0] : opz.modulo && MOD()[opz.modulo] ? "📄 " + MOD()[opz.modulo].nome : opz.revisione ? "🐟 Revisione" : "💬 " + String(testo || "").slice(0, 60); }
  return { controlliInvio, problema, risolto, sisCtrl, doppioControllo, consumiPerTecnico, schedaRisposta, ctrlHtml, controllaMsg, LIVELLI, livelloDa, CRITERI_LIVELLO, notificaLivello, scadeEntro, eDoc, superato, invia, entrano, puoFig, promptProposta, prossimoInCoda };
};
