/* Compensi, calcoli in chat, scadenze, richiesta documenti
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssPraticaCalcoli = (ctx) => {
  const { FIGURE, FONTI, SOFTWARE, I_CAMPI, T_CAMPI, STOP, K, get, put, A, haIA, nuovoId, PR, salvaLista, msgsDi, pratica, addDoc, caricaDocs, cliente, formCliente, tecnico, compila, dataB, squadra, normQ, notizieFiguraLarga, videoFigura, rispondi, MOD, datiMod, campiMod, completezza, azzeraSez, campi, moduloCliente, renderScrivania, aggiorna, istrPers, minTempo, fmtMin, luogoGiusto, haPunto, aggiornaLuogo, studioDi, pannelloAvvisi, faseDi, puntoSettimana, h24Attivo, pannelloDiz, orariStudio, ymd, schedaDi, doppioControllo, invia, vaiUltimo, barraMsg, maschera, competenze, ingressoAuto, rispondiIngresso, nomeFig } = ctx;
  // ---------- compensi della pratica ----------
  const eur = (x) => (x || 0).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
  const numC = (v) => { const x = parseFloat(String(v ?? "").replace(/\./g, "").replace(",", ".")); return isFinite(x) ? x : 0; };
  function contiPratica(p) {
    const c = p.comp || {}, inc = (c.inc || []).reduce((t, x) => t + numC(x.imp), 0), sp = (c.spese || []).reduce((t, x) => t + numC(x.imp), 0), patt = numC(c.patt);
    return { patt, inc, sp, resta: Math.max(0, patt - inc), margine: inc - sp };
  }
  function renderCompensi(p) {
    const c = p.comp = p.comp || {}, k = contiPratica(p);
    const lista = (tipo, L) => (L || []).map((x, i) => `<div class="ass-comp"><span><b>${eur(numC(x.imp))}</b><small>${esc(x.data || "")}${x.nota ? " · " + esc(x.nota) : ""}</small></span><button class="mini" data-cdx="${tipo}:${i}">✕</button></div>`).join("");
    const tar = numC(get("ass_tariffa", ""));
    return `<div class="ass-docs"><b>⏱️ Tempo dedicato</b><div class="ass-comp"><span><b>${fmtMin(minTempo(p))}</b><small>${((p.tempo || {}).s || []).length} sessioni${tar ? " · valore a " + eur(tar) + "/h: " + eur(minTempo(p) / 60 * tar) : ""}</small></span><button class="mini" data-ass-timer>${(p.tempo || {}).on ? "⏸ Ferma" : "▶️ Avvia"}</button></div><label class="ass-campo"><small>Tariffa oraria dello studio (€/h, facoltativa)</small><input id="ass-tariffa" type="text" inputmode="decimal" value="${esc(get("ass_tariffa", ""))}"></label></div><div class="ass-docs"><b>💶 Compensi della pratica</b>
      <label class="ass-campo"><small>Compenso pattuito (€, oltre IVA e cassa)</small><input inputmode="decimal" data-cpatt value="${esc(c.patt || "")}"></label>
      <div class="ass-tot">${[["Pattuito", k.patt], ["Incassato", k.inc], ["Da incassare", k.resta], ["Spese anticipate", k.sp]].map(([l, x]) => `<div><span>${l}</span><b>${eur(x)}</b></div>`).join("")}<div class="ass-totale"><span>Margine (incassato − spese)</span><b>${eur(k.margine)}</b></div></div>
      ${k.patt ? `<div class="ass-barra"><i style="width:${Math.min(100, (k.inc / k.patt) * 100).toFixed(0)}%"></i></div>` : ""}
      <b class="ass-sub">Incassi</b>${lista("inc", c.inc) || `<p class="ass-nota">Nessun incasso registrato.</p>`}
      <b class="ass-sub">Spese anticipate (bolli, diritti, visure…)</b>${lista("spese", c.spese) || `<p class="ass-nota">Nessuna spesa.</p>`}
      <div class="ass-griglia"><label class="ass-campo corto"><small>Importo €</small><input inputmode="decimal" id="cmp-imp"></label><label class="ass-campo corto"><small>Data</small><input type="date" id="cmp-data" value="${new Date().toISOString().slice(0, 10)}"></label><label class="ass-campo"><small>Nota (es. acconto, bonifico, diritti SUE)</small><input id="cmp-nota"></label></div>
      <div class="ass-az"><button class="pop-btn" data-cadd2="inc">＋ Incasso</button><button class="pop-btn sec" data-cadd2="spese">＋ Spesa</button></div></div>`;
  }
  // 📋 MODELLI DI PRATICA (v210, idea dai modelli di AppFlowy): una pratica nuova parte già con il professionista giusto, la squadra,
  // la checklist dei passi, i documenti da chiedere al cliente e l'obiettivo. È un punto di partenza: i tecnici verificano sul web
  // le regole del Comune e le novità prima di procedere (le checklist non sostituiscono la verifica).
  const MODELLI_PRATICA = [
    { id: "cila", ic: "🧱", nome: "CILA", tit: "CILA", fig: "geometra", team: ["commercialista"], ob: "Lavori di manutenzione straordinaria in regola, con le detrazioni fiscali se spettano.",
      doc: ["documento d'identità e codice fiscale del proprietario", "atto di provenienza (rogito, successione)", "visura e planimetria catastale", "eventuali titoli edilizi precedenti (licenze, concessioni, condoni)", "dati dell'impresa (DURC) se già scelta", "foto dello stato attuale"],
      passi: ["Verificare la conformità urbanistica e catastale dello stato attuale", "Rilievo e foto dello stato di fatto", "Elaborati grafici: stato di fatto, progetto, sovrapposizione", "Relazione tecnica asseverata", "Verificare se servono notifica preliminare ASL e nomina CSE", "Valutare le detrazioni fiscali applicabili e i requisiti (bonifici, CILA prima dei lavori)", "Trasmissione al SUE del Comune e ricevuta", "A fine lavori: comunicazione di fine lavori e variazione catastale se serve"] },
    { id: "scia", ic: "🏗️", nome: "SCIA edilizia", tit: "SCIA", fig: "geometra", team: ["ingegnere", "commercialista"], ob: "Intervento avviato in regola con la SCIA, senza sospensioni dal Comune.",
      doc: ["documento d'identità e codice fiscale", "titolo di proprietà", "visura e planimetria catastale", "titoli edilizi precedenti", "dati dell'impresa e DURC", "foto dello stato attuale"],
      passi: ["Verificare conformità urbanistica, vincoli e zona del PUC", "Rilievo dello stato di fatto", "Elaborati grafici di progetto", "Relazione tecnica asseverata", "Verificare se serve il deposito sismico al Genio Civile", "Calcolo di eventuali oneri e diritti di segreteria", "Notifica preliminare e nomina CSE se servono", "Trasmissione al SUE e controllo dei 30 giorni", "Fine lavori, collaudo se serve e agibilità (SCA)"] },
    { id: "pdc", ic: "🏛️", nome: "Permesso di costruire", tit: "Permesso di costruire", fig: "architetto", team: ["ingegnere", "geologo", "geometra"], ob: "Permesso di costruire rilasciato nei tempi, senza richieste di integrazione evitabili.",
      doc: ["titolo di proprietà", "visure e mappa catastale", "titoli edilizi precedenti", "rilievo plano-altimetrico", "documentazione fotografica"],
      passi: ["Verifica di PUC, norme tecniche di attuazione e vincoli (paesaggistico, idrogeologico)", "Progetto architettonico e calcolo di volumi e superfici", "Relazione geologica", "Progetto strutturale e deposito o autorizzazione sismica", "Autorizzazione paesaggistica se c'è il vincolo", "Calcolo di oneri di urbanizzazione e costo di costruzione", "Presentazione al SUE e monitoraggio delle integrazioni", "Ritiro del permesso, inizio lavori e cartello di cantiere"] },
    { id: "sanatoria", ic: "⚖️", nome: "Sanatoria / condono", tit: "Sanatoria", fig: "geometra", team: ["avvocato", "ingegnere"], ob: "Immobile regolarizzato e vendibile, con la spesa più bassa possibile.",
      doc: ["titolo di proprietà", "tutti i titoli edilizi precedenti e le eventuali domande di condono", "visura e planimetria catastale storica", "foto aeree o prove della data dell'abuso", "eventuali verbali o ordinanze del Comune"],
      passi: ["Accesso agli atti in Comune per ricostruire la storia edilizia", "Confronto tra stato legittimo e stato di fatto: elenco delle difformità", "Datare le opere (foto aeree storiche nella mappa «Com'era»)", "Scegliere la strada: accertamento di conformità, tolleranze, sanzione o condono pendente", "Verificare vincoli paesaggistici e sismici", "Calcolare sanzioni e oblazioni", "Presentare la pratica e seguire il procedimento", "Aggiornare il catasto a sanatoria ottenuta"] },
    { id: "catasto", ic: "📐", nome: "Variazione catastale (DOCFA)", tit: "Variazione catastale", fig: "geometra", team: [], ob: "Planimetria e rendita catastale conformi allo stato reale.",
      doc: ["documento d'identità e codice fiscale", "visura e planimetria attuale", "titolo edilizio delle opere", "atto di provenienza"],
      passi: ["Rilievo dell'unità immobiliare", "Verificare la coerenza con il titolo edilizio", "Planimetria in DOCFA", "Calcolo della consistenza e proposta di classamento", "Invio telematico all'Agenzia delle Entrate – Territorio", "Controllo della ricevuta e della nuova visura"] },
    { id: "successione", ic: "📜", nome: "Successione e volture", tit: "Successione", fig: "commercialista", team: ["geometra", "notaio"], ob: "Successione presentata nei termini e volture catastali fatte, senza sanzioni.",
      doc: ["certificato di morte", "documenti e codici fiscali di tutti gli eredi", "eventuale testamento", "visure degli immobili", "estratti conto e saldi alla data del decesso", "atti di provenienza degli immobili"],
      passi: ["Ricostruire l'asse ereditario (immobili, conti, crediti, debiti)", "Verificare la presenza di testamento e quote degli eredi", "Controllare la conformità catastale degli immobili", "Calcolare imposte ipotecarie, catastali e di successione", "Dichiarazione di successione telematica (entro 12 mesi)", "Volture catastali automatiche: controllare l'esito", "Valutare agevolazioni prima casa per gli eredi"] },
    { id: "ape", ic: "⚡", nome: "APE (certificato energetico)", tit: "APE", fig: "energia", team: ["geometra"], ob: "APE valido per vendita o affitto, con consigli utili per migliorare la classe.",
      doc: ["visura e planimetria catastale", "libretto dell'impianto termico", "dati di infissi e isolamento se noti", "bollette se disponibili"],
      passi: ["Sopralluogo con rilievo di involucro e impianti", "Inserimento dei dati nel software di calcolo", "Calcolo della classe energetica", "Raccomandazioni di miglioramento con costi indicativi", "Trasmissione al catasto energetico regionale della Campania", "Consegna dell'APE al cliente"] },
    { id: "bonus", ic: "💶", nome: "Bonus casa (detrazioni)", tit: "Bonus casa", fig: "commercialista", team: ["geometra", "energia"], ob: "Il cliente ottiene la detrazione più alta che gli spetta, senza errori che la facciano perdere.",
      doc: ["dati catastali e titolo di possesso", "preventivi dei lavori", "dati dell'impresa", "redditi del cliente (capienza fiscale)"],
      passi: ["Verificare sul web le aliquote e le regole in vigore quest'anno", "Scegliere la detrazione giusta (ristrutturazione, ecobonus, sismabonus, bonus mobili…)", "Verificare il titolo edilizio necessario (CILA, SCIA o edilizia libera)", "Comunicazione ENEA se serve, entro 90 giorni dalla fine lavori", "Bonifici parlanti con la causale corretta", "Conservare fatture, ricevute e asseverazioni", "Promemoria per la dichiarazione dei redditi"] },
    { id: "agibilita", ic: "🏠", nome: "Agibilità (SCA)", tit: "Agibilità", fig: "geometra", team: ["ingegnere"], ob: "Segnalazione certificata di agibilità presentata e immobile pronto per essere abitato o venduto.",
      doc: ["titolo edilizio e varianti", "collaudo statico o certificato di idoneità", "dichiarazioni di conformità degli impianti", "variazione catastale", "APE"],
      passi: ["Verificare che i lavori corrispondano al titolo edilizio", "Raccogliere collaudo statico e conformità degli impianti", "Accatastamento o variazione catastale", "Attestazione di agibilità asseverata", "Presentare la SCA al SUE", "Consegna della documentazione al cliente"] },
    { id: "antincendio", ic: "🔥", nome: "SCIA antincendio", tit: "SCIA antincendio", fig: "antincendio", team: ["ingegnere"], ob: "Attività in regola con i Vigili del Fuoco, senza fermi o sanzioni.",
      doc: ["dati dell'attività e visura camerale", "planimetrie dei locali", "dichiarazioni di conformità degli impianti", "certificazioni dei materiali e delle porte"],
      passi: ["Individuare l'attività soggetta (DPR 151/2011) e la categoria A, B o C", "Valutazione del progetto se categoria B o C", "Progetto antincendio secondo il Codice di prevenzione incendi o la regola tecnica", "Asseverazione e certificazioni", "SCIA al Comando provinciale dei Vigili del Fuoco di Caserta", "Programmare il rinnovo periodico della conformità"] },
  ];
  window.MODELLI_PRATICA = MODELLI_PRATICA;
  function applicaModello(p, m) {
    if (!m) return p;
    p.modello = m.id; p.team = [...new Set([...(p.team || []), ...m.team.filter((x) => x !== p.fig && FIGURE.some((f) => f.id === x))])];
    p.compiti = m.passi.map((t, i) => ({ cr: Date.now() + i, fig: p.fig, t, q: "", ok: false }));
    p.note = `📋 Modello: ${m.nome}\nDocumenti da chiedere al cliente:\n${m.doc.map((d) => "- " + d).join("\n")}${p.note ? "\n\n" + p.note : ""}`;
    if (!p.obiettivo) p.obiettivo = { t: m.ob, da: "modello", d: Date.now() };
    return p;
  }
  function renderAgenda() {
    const oggiS = new Date().toISOString().slice(0, 10), L = [];
    PR.filter((p) => p.stato === "aperta").forEach((p) => (p.compiti || []).forEach((c, k) => { if (!c.ok) L.push({ p, c, k }); }));
    const conData = L.filter((x) => x.c.d).sort((a, b) => a.c.d.localeCompare(b.c.d)), senza = L.filter((x) => !x.c.d);
    const voce = ({ p, c }) => { const x = FIGURE.find((y) => y.id === c.fig) || { ic: "👤", nome: "Io" }, scad = c.d && c.d < oggiS; return `<button class="ass-faldone${scad ? " ass-scaduto" : ""}" data-ass-vaip="${p.id}"><span class="ass-ic">${c.d ? (scad ? "⚠️" : "📅") : "📌"}</span><span class="ass-ft"><b>${esc(c.t)}</b><small>${c.d ? new Date(c.d + "T12:00").toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" }) + (c.h ? " ore " + c.h : "") + (scad ? " · SCADUTO" : "") + " · " : ""}${x.ic} ${esc(x.nome)} · 📁 ${esc(p.titolo)}</small></span></button>`; };
    const O = orariStudio(), GG = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];
    const orariH = `<div class="ass-docs"><b>🕘 Orari per gli appuntamenti</b><small class="ass-nota">Servono a «📅 Proponi gli orari al cliente».</small><div class="ass-kw">${[1, 2, 3, 4, 5, 6, 0].map((g) => `<label class="chip${O.giorni.includes(g) ? " on" : ""}"><input type="checkbox" data-giorno="${g}"${O.giorni.includes(g) ? " checked" : ""} hidden>${GG[g]}</label>`).join("")}</div><label class="ass-campo"><small>Fasce orarie (separate da virgola)</small><input id="ass-ore" value="${esc(O.ore.join(", "))}"></label></div>`;
    return calendarioMese(L) + (A.punto ? puntoSettimana(true) : `<button class="mini ass-si ass-propo" data-ass-punto>🗓️ Il punto della settimana</button>`) + orariH + `<div class="ass-st-top"><b>📅 Agenda dello studio</b></div>${conData.length ? conData.map(voce).join("") : `<div class="ass-vuoto"><p>Nessuna scadenza con data. Aggiungi udienze, depositi e appuntamenti nella scheda ✅ Compiti di ogni pratica: compariranno qui e in "Per te oggi".</p></div>`}${senza.length ? `<div class="ass-sub">Da fare senza data (${senza.length})</div>` + senza.map(voce).join("") : ""}`;
  }
  // 🗓️ CALENDARIO DEL MESE (v210, idea dalla vista calendario di AppFlowy): tutte le scadenze, gli appuntamenti e i sopralluoghi
  // delle pratiche aperte in una griglia del mese. Tocchi un giorno e vedi cosa c'è; frecce per cambiare mese.
  function calendarioMese(L) {
    const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + (A.calMese || 0));
    const an = base.getFullYear(), me = base.getMonth(), ymd2 = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const oggiS = ymd2(new Date()), perG = {};
    L.filter((x) => x.c.d).forEach((x) => (perG[x.c.d] = perG[x.c.d] || []).push(x));
    const primo = (new Date(an, me, 1).getDay() + 6) % 7, giorni = new Date(an, me + 1, 0).getDate(), celle = [];
    for (let i = 0; i < primo; i++) celle.push(`<span class="ass-cal-g vuoto"></span>`);
    for (let g = 1; g <= giorni; g++) {
      const k = ymd2(new Date(an, me, g)), X = perG[k] || [], sop = X.some((x) => /sopralluog/i.test(x.c.t)), scad = k < oggiS && X.length;
      celle.push(`<button class="ass-cal-g${k === oggiS ? " oggi" : ""}${A.calGiorno === k ? " scelto" : ""}${X.length ? " pieno" : ""}${scad ? " scaduto" : ""}" data-ass-calg="${k}" aria-label="${g}: ${X.length} impegni"><span>${g}</span>${X.length ? `<i>${X.length > 3 ? X.length : "•".repeat(X.length)}${sop ? "📍" : ""}</i>` : ""}</button>`);
    }
    const sel = A.calGiorno && A.calGiorno.slice(0, 7) === `${an}-${String(me + 1).padStart(2, "0")}` ? perG[A.calGiorno] || [] : null;
    const nomeM = base.toLocaleDateString("it-IT", { month: "long", year: "numeric" });
    const tot = Object.keys(perG).filter((k) => k.startsWith(`${an}-${String(me + 1).padStart(2, "0")}`)).reduce((n, k) => n + perG[k].length, 0);
    return `<div class="ass-cal"><div class="ass-cal-top"><button class="mini" data-ass-cal="-1" aria-label="Mese prima">‹</button><b>🗓️ ${esc(nomeM.charAt(0).toUpperCase() + nomeM.slice(1))}</b><small>${tot} impegni</small><button class="mini" data-ass-cal="1" aria-label="Mese dopo">›</button></div>
      <div class="ass-cal-sett">${["lun", "mar", "mer", "gio", "ven", "sab", "dom"].map((x) => `<span>${x}</span>`).join("")}</div><div class="ass-cal-griglia">${celle.join("")}</div>
      ${sel ? `<div class="ass-cal-gio"><b>${new Date(A.calGiorno + "T12:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })}</b>${sel.length ? sel.map(({ p, c }) => `<button class="ass-comp ass-comp-b" data-ass-vaip="${p.id}"><span><b>${c.h ? c.h + " · " : ""}${esc(c.t)}</b><small>${esc(p.titolo)} · ${esc((FIGURE.find((y) => y.id === c.fig) || {}).nome || "Io")}</small></span></button>`).join("") : `<small class="ass-nota">Niente in questo giorno.</small>`}</div>` : ""}</div>`;
  }
  window.calendarioMese = calendarioMese;
  function renderIncassi() {
    const P = PR.filter((p) => p.comp && (numC(p.comp.patt) || (p.comp.inc || []).length || (p.comp.spese || []).length));
    const T = P.reduce((t, p) => { const k = contiPratica(p); t.patt += k.patt; t.inc += k.inc; t.resta += k.resta; t.sp += k.sp; return t; }, { patt: 0, inc: 0, resta: 0, sp: 0 });
    const perCli = {};
    P.forEach((p) => { const n = (cliente(p.cliente) || {}).nome || "Senza cliente", k = contiPratica(p); const x = (perCli[n] = perCli[n] || { inc: 0, resta: 0, n: 0 }); x.inc += k.inc; x.resta += k.resta; x.n++; });
    const PT = PR.filter((p) => minTempo(p) > 0).sort((a, b) => minTempo(b) - minTempo(a)), tar = numC(get("ass_tariffa", ""));
    const tempoH = PT.length ? `<div class="ass-docs"><b>⏱️ Tempo per pratica</b>${PT.slice(0, 15).map((p) => `<button class="ass-comp ass-comp-b" data-ass-vaip="${p.id}"><span><b>${esc(p.titolo)}</b><small>${(p.tempo || {}).on ? "⏱️ in corso · " : ""}${tar ? "valore " + eur(minTempo(p) / 60 * tar) : ""}</small></span><span>${fmtMin(minTempo(p))}</span></button>`).join("")}<small class="ass-nota">Totale ${fmtMin(PT.reduce((s, p) => s + minTempo(p), 0))}. La tariffa oraria si imposta in 👤 Dati di una pratica.</small></div>` : "";
    return tempoH + `<div class="ass-st-top"><b>💶 Compensi dello studio</b></div>
      <div class="ass-scheda ass-tot">${[["Pattuito", T.patt], ["Incassato", T.inc], ["Spese anticipate", T.sp]].map(([l, x]) => `<div><span>${l}</span><b>${eur(x)}</b></div>`).join("")}<div class="ass-totale"><span>Da incassare</span><b>${eur(T.resta)}</b></div></div>
      ${P.filter((p) => contiPratica(p).resta > 0).sort((a, b) => contiPratica(b).resta - contiPratica(a).resta).map((p) => { const k = contiPratica(p); return `<button class="ass-faldone" data-ass-vaip="${p.id}"><span class="ass-ic">💶</span><span class="ass-ft"><b>${esc(p.titolo)}</b><small>Da incassare ${eur(k.resta)} · incassato ${eur(k.inc)} di ${eur(k.patt)}</small></span></button>`; }).join("") || `<div class="ass-vuoto"><p>Nessun compenso da incassare. Registra compenso e incassi nella scheda 👤 Dati di ogni pratica.</p></div>`}
      ${Object.keys(perCli).length ? `<div class="ass-docs"><b>Per cliente</b>${Object.entries(perCli).sort((a, b) => b[1].inc - a[1].inc).map(([n, x]) => `<div class="ass-comp"><span><b>${esc(n)}</b><small>${x.n} pratiche · incassato ${eur(x.inc)}${x.resta ? " · da incassare " + eur(x.resta) : ""}</small></span></div>`).join("")}</div>` : ""}`;
  }
  function renderAccoglienza() {
    const ORD = ["Ingegneria", "Architettura", "Tecnico", "Legale", "Impresa", "Medicina del lavoro", "Fisco e lavoro", "Consulenza d'impresa", "Notaio"];
    const IC = { Ingegneria: "🏗️", Architettura: "🏛️", Tecnico: "📐", Legale: "⚖️", Impresa: "👷", "Medicina del lavoro": "🩺", "Fisco e lavoro": "🧮", "Consulenza d'impresa": "💼", Notaio: "✒️" };
    const aree = {}; FIGURE.forEach((x) => (aree[x.stanza || x.nome] = aree[x.stanza || x.nome] || []).push(x));
    const aperte = (id) => PR.filter((p) => p.stato === "aperta" && squadra(p).includes(id)).length;
    return `<div class="ass-studio"><div class="ass-nuova"><label class="ass-campo"><small>Di cosa hai bisogno? Si apre la pratica con il professionista giusto</small></label>${barraMsg("ass-acc-in", A.accTesto, "Presentati e di' cosa ti serve…")}</div>
      <small class="ass-nota">Tocca il microfono e presentati: nome, cosa ti serve e, se vuoi, codice fiscale, via, foglio e particella. Rileggi e invia, oppure scrivi. Se sei già in rubrica riprendo il tuo fascicolo. I dati restano sul telefono</small>
      ${(() => { const n = competenze().length; return n ? `<button class="ass-faldone" data-ass-impara><span class="ass-ic">🆕</span><span class="ass-ft"><b>Da imparare: ${n} novità</b><small>Nuove app, software e procedure per lo studio</small></span></button>` : ""; })()}
      ${renderScrivania()}
      <div class="ass-st-top"><b>Di cosa ti occupi oggi?</b></div>
      ${Object.entries(aree).sort((a, b) => ORD.indexOf(a[0]) - ORD.indexOf(b[0])).map(([ar, L]) => { const n = L.reduce((t, x) => t + aperte(x.id), 0);
        return `<div class="ass-area"><div class="ass-area-t"><span>${IC[ar] || "🚪"} ${esc(ar)}</span>${n ? `<small>${n} apert${n === 1 ? "a" : "e"}</small>` : ""}</div><div class="ass-comp-chips">${L.map((x) => (x.chips || [x.nome]).map((c) => `<button class="chip" data-ass-fig="${x.id}">${esc(c)}</button>`).join("")).join("")}</div></div>`; }).join("")}</div>`;
  }
  const PAROLE = {
    lavoro: ["assum", "licenzi", "busta paga", "buste paga", "dipendent", "operai", "unilav", "durc", "cassa edile", "tfr", "contratto di lavoro", "apprendist", "dimission"],
    medico: ["visita medica", "visite", "idoneit", "sorveglianza sanitaria", "medico competente", "alcol", "droghe"],
    sicurezza: ["ponteggi", "sicurezza", "pos ", "psc", "dpi", "formazione", "rspp", "dvr", "coordinatore", "infortun", "patente a crediti", "linea vita"],
    caf: ["successione", "eredit", "decesso", "è morto", "morta", "730", "isee", "imu", "dichiarazione dei redditi", "colf", "badante", "assegno unico", "pension", "cedolare"],
    notaio: ["rogito", "compravend", "successione", "donazione", "atto di mutuo", "preliminare", "atto notarile", "eredit"],
    geometra: ["cortile", "fognatur", "allaccio", "recinzion", "ristruttur", "pratica edilizia", "permesso di costruire", "voltura", "catasto", "docfa", "pregeo", "cila", "scia", "sanatoria", "frazionament", "rilievo", "accatastament", "planimetria", "salva casa", "difformit"],
    ingegnere: ["struttur", "sismic", "collaudo", "calcolo", "antincendio", "vigili del fuoco", "acustic", "ape ", "legge 10", "genio civile", "crepe", "solaio", "fondazion"],
    architetto: ["paesaggistic", "vincol", "restauro", "progett", "soprintendenza", "interni", "facciata", "centro storico"],
    avvocato: ["causa", "ricorso", "diffida", "decreto ingiuntivo", "condomin", "tar ", "abuso", "risarciment", "sfratto", "non paga", "contestazione", "denuncia"],
    commercialista: ["iva", "fattur", "forfettari", "bilancio", "societ", "tasse", "bonus", "superbonus", "f24", "partita iva", "detrazion"],
    costruttore: ["preventiv", "sal ", "subappalt", "gara", "impresa", "offerta", "fornitor", "computo"],
    privacy: ["privacy", "gdpr", "telecamer", "videosorveglianza", "dati personali", "cookie", "data breach"],
    qualita: ["iso ", "iso 9001", "soa", "certificazione", "qualit"],
    ambiente: ["fognatur", "rifiut", "rentri", "terre e rocce", "amianto", "scarich", "emission", "rumore", "bonifica"],
    broker: ["polizz", "assicura", "fideiussion", "sinistr", "decennale", "cauzion"],
    patrimonio: ["da investire", "investire i ", "investire dei", "investire 1", "investire 2", "investire 3", "investire 5", "investire qualche", "dove investo", "come investo", "investimento finanziario", "investimenti finanziari", "investire in borsa", "investire in btp", "risparmi ", "risparmi,", "risparmi?", "risparmi.", "far fruttare", "fruttare", "soldi da parte", "soldi fermi", "btp", "bot ", "titoli di stato", "conto deposito", "buoni fruttiferi", "buoni postali", "libretto postale", "etf", "fondi comuni", "fondo comune", "azioni in borsa", "comprare azioni", "obbligazion", "borsa", "rendimento netto", "quanto rende", "rendono", "piano di accumulo", "fondo pensione", "previdenza complementare", "pensione integrativa", "mio patrimonio", "suo patrimonio", "patrimonio di famiglia", "liquidit", "inflazion", "polizza vita", "unit linked", "criptovalut", "bitcoin", "gestione patrimoniale", "portafoglio", "consulente finanziario", "promotore finanziario", "lingott"],
    mutui: ["mutuo", "mutui", "surroga", "rinegozia", "spread", "euribor", "taeg", "tasso fisso", "tasso variabile", " rata", "la rata", "prestito", "finanziamento per", "cessione del quinto", "consap", "fondo prima casa", "crif", "centrale rischi", "leasing"],
    immobiliare: ["vendere casa", "vendere l'appartamento", "comprare casa", "acquistare casa", "affittare", "affitto", "inquilin", "proposta d'acquisto", "caparra", "provvigion", "agenzia immobiliare", "annuncio", "affitti brevi", "b&b", "prezzo al metro", "quanto posso chiedere"],
    azienda: ["aprire un'attività", "aprire una ditta", "aprire un negozio", "aprire un bar", "nuova impresa", "startup", "start up", "business plan", "controllo di gestione", "margini", "fatturato", "flusso di cassa", "costi dell'azienda", "costi della mia impresa", "organizzare l'azienda", "vendite", "esportare", "crisi d'impresa", "haccp", "antiriciclaggio", "ateco", "suap", "ispezion"],
    finanza: ["bando", "bandi", "incentiv", "fondo perduto", "credito d'imposta", "finanziament", "zes", "agevolazion"],
    geologo: ["geolog", "frana", "frane", "dissesto", "smottament", "vincolo idrogeologico", "pai ", "sondagg", "indagini geo", "masw", "microzonazione", "categoria di sottosuolo", "falda", "pozzo", "sorgent", "liquefazion", "cedimento del terreno", "voragin"],
    agronomo: ["agricol", "agronom", "fondo rustico", "terreno agricolo", "uliv", "vigna", "bosco", "taglio alberi", "albero", "psr", "csr", "iap", "coltivator", "serra"],
    energia: ["comunità energetic", "cer ", "fotovoltaic", "pannelli solari", "bollett", "conto termico", "diagnosi energetic", "autoconsumo", "pompa di calore", "accumulo"],
    condominio: ["condomin", "assemblea", "millesim", "amministratore", "parti comuni", "lastrico", "facciata condominiale"],
    acustica: ["rumore", "acustic", "decibel", "isolamento acustico", "impatto acustico", "vicino rumoroso"],
    archeologo: ["archeolog", "reperti", "soprintendenza archeolog", "scavo in centro storico", "ritrovament", "ruderi", "pompei"],
    antincendio: ["antincendio", "vigili del fuoco", "cpi", "scia antincendio", "estintor", "idranti", "carico di incendio", "uscite di emergenza"],
    digitale: ["spid", "pec", "firma digitale", "fattura elettronica", "backup", "password", "virus", "hacker", "computer", "conservazione digitale", "inad"],
    valutatore: ["quanto vale", "valutazione", "stima per la banca", "perizia bancaria", "asta", "valore di mercato", "omi"],
    perito: ["perizia", "ctu", "stima", "impianto elettrico", "conformit", "dichiarazione di conformit"],
  };
  function smista(testo) {
    const parole = testo.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !STOP.has(w));
    const low = " " + testo.toLowerCase() + " ";
    const pt = FIGURE.map((x) => { const tx = (x.ruolo + " " + (x.comp || "") + " " + x.nome).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); return { id: x.id, s: parole.reduce((a, w) => a + (tx.includes(w.slice(0, Math.max(5, w.length - 2))) ? 1 : 0), 0) * 0.3 + (PAROLE[x.id] || []).reduce((a, k) => a + (low.includes(k) ? 5 : 0), 0) }; }).sort((a, b) => b.s - a.s);
    const best = pt[0].s ? pt[0].id : "ingegnere", team = pt[1].s && pt[1].s >= pt[0].s * 0.7 ? [pt[1].id] : [];
    // v225: «certo» = almeno una parola del mestiere (5 punti). Prima, se nessuna parola corrispondeva, rispondeva sempre l'ingegnere
    // (così «dove investo 10.000 euro?» finiva all'ingegnere): ora in quel caso decide la segreteria con l'IA (sceltaTecnicoIA).
    const punti = {}; pt.forEach((x) => { punti[x.id] = x.s; });
    return { fig: best, team, certo: pt[0].s >= 5, punti };
  }
  // 🧭 v225: quando le parole non bastano, la segreteria chiede a un'IA quale tecnico è del settore giusto (una sola parola, max 7 s)
  async function sceltaTecnicoIA(testo, pid) {
    if (!haIA()) return null;
    const elenco = FIGURE.map((x) => `${x.id} = ${x.nome}: ${String(x.ruolo).slice(0, 140)}`).join("\n");
    try {
      const r = await Promise.race([rispondi(`RICHIESTA:\n${pid ? maschera(testo, pid) : testo}`.slice(0, 1500), { senzaStoria: true, senzaAnagrafica: true,
        sistema: `Sei la segreteria di uno studio multidisciplinare. Scegli il professionista del SETTORE GIUSTO per rispondere alla richiesta: guarda di cosa parla davvero (soldi da investire o risparmi = consulente finanziario; tasse = commercialista; casa da sistemare = geometra; e così via), non chi l'ha scritta. Rispondi SOLO con l'id, una parola, scelto da questo elenco:\n${elenco}` }),
        new Promise((_, no) => setTimeout(() => no(new Error("tempo")), 7000))]);
      const id = String((r && r.testo) || "").toLowerCase().match(/[a-z_]+/g) || [];
      return id.map((w) => FIGURE.find((x) => x.id === w)).find(Boolean)?.id || null;
    } catch { return null; }
  }
  // 🧭 v225: in una pratica già aperta, una domanda di un ALTRO settore va al tecnico di quel settore (prima rispondeva sempre il titolare della pratica)
  function tecnicoPerDomanda(testo, figAttuale) {
    const sm = smista(testo); if (!sm.certo || sm.fig === figAttuale) return null;
    const mio = sm.punti[figAttuale] || 0;
    return mio < 5 && sm.punti[sm.fig] >= mio * 2 ? sm.fig : null;
  }
  // la "stanza" del professionista: cosa sa usare, cosa è appena uscito nella sua materia, cosa sta imparando, i suoi documenti e strumenti
  function pannelloFigura(f) {
    const N = notizieFiguraLarga(f, 5), imp = competenze().filter((c) => c.fig === f.id), mods = Object.entries(MOD()).filter(([k, m]) => (m.per || []).includes(f.id) && m.sez).sort((a, b) => ((b[1].per[0] === f.id) - (a[1].per[0] === f.id))), cs = (((window.CALCOLI || {}).CALC) || []).filter((c) => c.per.includes(f.id)).sort((a, b) => ((b.per[0] === f.id) - (a.per[0] === f.id)));
    return `<details class="ass-stanza"${A.stanzaAperta ? " open" : ""}><summary data-ass-stanza>${f.ic} <b>La stanza di ${esc(f.nome)}</b> <small>${N.length} novità recenti · ${mods.length} documenti · ${cs.length} strumenti${imp.length ? ` · 🆕 ${imp.length} da imparare` : ""}</small></summary>
      ${(() => { const S = schedaDi(f); return S.missione ? `<div class="ass-st-sez ass-scheda"><b>🪪 Scheda professionale</b><p><b>Missione.</b> ${esc(S.missione)}</p>${S.consegna.length ? `<p><b>Cosa ti consegna.</b> ${S.consegna.map(esc).join(" · ")}</p>` : ""}<p><b>Regole che non viola mai.</b></p><ul>${S.regole.map((r) => `<li>${esc(r)}</li>`).join("")}</ul><p><b>Lavoro fatto bene quando:</b> ${esc(S.misura)}.</p><p><b>Stile.</b> ${esc(S.stile)}</p></div>` : ""; })()}
      <div class="ass-st-sez ass-istrp"><b>✍️ Le tue istruzioni</b><small class="ass-nota">Regole tue che seguirà sempre, es. «usa il prezzario Campania 2026», «tono formale con il Comune».</small><textarea id="ass-istrp-${f.id}" rows="3" placeholder="Per ${esc(f.nome)}…">${esc(istrPers()[f.id] || "")}</textarea><textarea id="ass-istrp-_studio" rows="2" placeholder="Per tutto lo Studio (valgono per tutti i professionisti)…">${esc(istrPers()._studio || "")}</textarea><button class="mini ass-si" data-ass-istrsalva="${f.id}">💾 Salva le istruzioni</button></div>
      ${(() => { const F = FONTI[f.id] || [], St = studioDi(f.id).slice().reverse(), q = get("ass_studio_set", {})[f.id]; return `<div class="ass-st-sez"><b>📚 Il suo studio di ogni giorno</b><small class="ass-nota">Studia tutte le novità del settore su: ${F.map((x) => `<a href="https://${esc(x[1])}" target="_blank" rel="noopener">${esc(x[0])}</a>`).join(" · ") || "siti ufficiali"}. ${q ? "Ultimo studio: " + new Date(q).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "Non ha ancora studiato."}</small>${St.map((x) => `<div class="ass-comp"><span><b>${esc(x.t)}</b><small>${esc(x.g || "")}${x.fonte ? " · " + esc(x.fonte) : ""}${x.link ? ` · <a href="${esc(x.link)}" target="_blank" rel="noopener">fonte</a>` : ""}</small></span></div>`).join("")}${(() => { const h = get("ass_studio_set_h24", null); return h && h24Attivo() ? `<small class="ass-nota">☁️ Ufficio H24: ${h.ultimo ? "ultimo giro di studio " + new Date(h.ultimo).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "non ha ancora studiato"}${h.errore ? ` · ⚠️ ultimo problema: ${esc(h.errore)}` : ""}</small>` : ""; })()}<button class="mini ass-si" data-ass-studiaset="${f.id}"${(A.studioSet || {})[f.id] ? " disabled" : ""}>${(A.studioSet || {})[f.id] ? "⏳ Sta studiando…" : "📚 Fallo studiare adesso"}</button></div>`; })()}
      <div class="ass-st-sez"><b>📰 Novità della sua materia</b>${N.length ? N.map((n) => `<a class="ass-st-news" data-anews="${esc(n.id)}">${n.tipo === "video" ? "🎬 " : ""}${esc(n.titolo.slice(0, 110))}<small>${esc(n.fonte_nome || "")} · ${dataB(Date.parse(n.pubblicata || n.visto))}</small></a>`).join("") : `<small class="ass-nota">Nessuna novità negli ultimi mesi: le fonti della materia sono seguite ogni 20 minuti.</small>`}</div>
      ${(() => { const Vd = videoFigura(f); return Vd.length ? `<div class="ass-st-sez"><b>🎬 Video per imparare</b><small class="ass-nota">Tutorial dei software e webinar ufficiali della sua materia.</small>${Vd.map((n) => `<a class="ass-st-news" data-anews="${esc(n.id)}">🎬 ${esc(n.titolo.slice(0, 110))}<small>${esc(n.fonte_nome || "")} · ${dataB(Date.parse(n.pubblicata || n.visto))}</small></a>`).join("")}</div>` : ""; })()}
      ${imp.length ? `<div class="ass-st-sez"><b>🆕 Sta imparando</b>${imp.slice(0, 4).map((c) => `<small class="ass-st-imp">• ${esc(c.t)}</small>`).join("")}<button class="mini" data-ass-impara>Vedi «Da imparare»</button></div>` : ""}
      <div class="ass-st-sez"><b>💻 Software e portali che usa</b><div class="ass-st-chips">${(SOFTWARE[f.id] || []).map((x) => `<span>${esc(x)}</span>`).join("")}</div></div>
      <div class="ass-st-sez"><b>📄 Documenti</b> <small>(tocca per iniziare una pratica da quel documento)</small><div class="ass-st-chips">${mods.map(([k, m]) => `<button class="chip" data-ass-damod="${k}">${m.ic || "📄"} ${esc(m.nome)}</button>`).join("")}</div></div>
      <div class="ass-st-sez"><b>🧮 Strumenti</b><div class="ass-st-chips">${cs.map((c) => `<button class="chip" data-ass-vcalc="${c.id}">${c.ic} ${esc(c.nome)}</button>`).join("")}</div></div>
    </details>`;
  }
  // collegamenti di un messaggio: documenti e strumenti dello stesso argomento, da aprire con un tocco
  function collegati(m, p) {
    const sq = squadra(p), testo = normQ(m.t || ""), parole = (nome) => normQ(nome).split(/[^a-z0-9]+/).filter((w) => w.length > 4 && !/^(della|delle|degli|dello|nella|sulla|verifica|calcolo|scheda|relazione|richiesta|istanza|piano|quanto|costruire)$/.test(w));
    const punta = (nome) => parole(nome).reduce((s, w) => s + (testo.includes(w.slice(0, Math.max(5, w.length - 2))) ? 1 : 0), 0);
    const mods = Object.entries(MOD()).filter(([k, mm]) => mm.sez && (mm.per || []).some((x) => sq.includes(x))).map(([k, mm]) => [punta(mm.nome) + (m.req && m.req.mid === k ? 3 : 0), k, mm]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 2);
    const fatti = new Set((m.calc || []).map((c) => c.id)), cs = (((window.CALCOLI || {}).CALC) || []).filter((c) => !fatti.has(c.id) && c.per.some((x) => sq.includes(x))).map((c) => [punta(c.nome), c]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 2);
    if (!mods.length && !cs.length) return "";
    return `<div class="ass-coll"><small>🔗 Collegati</small>${mods.map(([, k, mm]) => `<button class="chip" data-ass-mod="${k}" data-ass-dachat>${mm.ic || "📄"} ${esc(mm.nome)}</button>`).join("")}${cs.map(([, c]) => `<button class="chip" data-ass-pcalc="${c.id}">${c.ic} ${esc(c.nome)}</button>`).join("")}</div>`;
  }
  // dalle notizie allo Studio: la domanda arriva al professionista giusto, pronta da inviare
  // 🕸️ per la mappa dei collegamenti (rete.js): apre una pratica nello Studio
  window.FIGURE_STUDIO = FIGURE.map((f) => ({ id: f.id, ic: f.ic, nome: f.nome }));
  // v432: la «Misura sul PDF» manda le sue misure al computo di una pratica
  window.assPratichePerComputo = () => PR.filter((p) => p.stato !== "chiusa" && !p.cestino).map((p) => ({ id: p.id, titolo: p.titolo }));
  window.assAggiungiAlComputo = (pid, righe) => { const p = pratica(pid); if (!p || !righe || !righe.length) return 0; const d = datiMod(p, "computo"); d.voci = d.voci || []; righe.forEach((r) => d.voci.push(r)); salvaLista(); aggiorna(); return righe.length; };
  window.apriPraticaStudio = (pid, tab) => { const p = pratica(pid); if (!p) return; azzeraSez(); A.aperta = p.id; A.fig = p.fig; put(K.fig, A.fig); A.ptab = tab || "chat"; A.scorri = true; if (window.vaiTab) window.vaiTab("studio"); aggiorna(); window.scrollTo(0, 0); };
  window.chiediAlloStudio = (id) => {
    const n = ((typeof state !== "undefined" && state.news) || []).find((x) => x.id === id); if (!n) return;
    const fi = FIGURE.find((x) => (n.prof || []).some((q) => x.prof.includes(q))) || FIGURE.find((x) => smista(n.titolo).fig === x.id) || FIGURE[0];
    const q = `Ho letto questa novità: «${n.titolo}» (${n.fonte_nome || "fonte"}, ${String(n.pubblicata || n.visto || "").slice(0, 10).split("-").reverse().join("/")}). Cosa cambia per lo studio e per i nostri clienti? Cosa dobbiamo fare e con quali strumenti?`;
    let p = PR.find((x) => x.stato === "aperta" && x.note === "Aperta da una notizia: " + (n.link || "") && n.link);
    if (!p) { p = { id: nuovoId(), fig: fi.id, team: [], cliente: "", titolo: "📰 " + n.titolo.slice(0, 70), note: "Aperta da una notizia: " + (n.link || ""), stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "", imm: {} }; PR.push(p); salvaLista(); }
    A.aperta = p.id; A.fig = p.fig; A.ptab = "chat"; A.modulo = null; A.acc = false; A.imparare = false; A.rubrica = false; A.calcoli = false; A.bozza = q; A.bozzaCache = { q, k: "news:" + (n.link || n.id) };
    if (window.vaiTab) window.vaiTab("studio"); aggiorna(); vaiUltimo();
  };
  // 🏠 v229 HOME: riassunto dello studio calcolato sul telefono (senza IA) per i riquadri della Home
  window.homeStudio = () => {
    const oggi = ymd(new Date()), tra7 = ymd(new Date(Date.now() + 7 * 864e5)), AP = PR.filter((p) => p.stato === "aperta" && !p.corso), C = [];
    AP.forEach((p) => (p.compiti || []).forEach((c) => { if (!c.ok && c.d) C.push({ pid: p.id, titolo: p.titolo, t: c.t, d: c.d, h: c.h || "" }); }));
    const ord = (a, b) => (a.d + a.h).localeCompare(b.d + b.h);
    const urg = AP.map((p) => ({ id: p.id, titolo: p.titolo, prio: p.prio || 3, fase: faseDi(p), agg: p.agg || 0, cliente: faseDi(p) === "cliente" })).sort((a, b) => a.prio - b.prio || b.agg - a.agg);
    return { aperte: AP.length, urgenti: urg.slice(0, 5), scadute: C.filter((x) => x.d < oggi).sort(ord), settimana: C.filter((x) => x.d >= oggi && x.d <= tra7).sort(ord), attesa: AP.filter((p) => faseDi(p) === "cliente").length, ferme: AP.filter((p) => p.n && Date.now() - (p.agg || 0) > 14 * 864e5).length, lavora: !!A.attesa };
  };
  // 🏠 v229 barra «chiedi o comanda» della Home: la domanda va SUBITO al tecnico giusto (smistamento senza IA), in una pratica «Domande al volo»
  // 📷 v230 scanner (scanner.js): il PDF entra nel Faldone come i file caricati a mano (escluso dalle IA finché non lo includi tu)
  window.salvaNelFaldone = async (pid, blob, nome) => { const p = pratica(pid); if (!p) throw new Error("pratica non trovata"); await addDoc({ id: nuovoId(), pid, nome, mime: blob.type || "application/pdf", size: blob.size, blob, creato: Date.now(), escluso: true, cat: "Altro" }); await caricaDocs(pid); aggiorna(); };
  // v246: dati di una pratica per il rapporto di zona
  window.praticaCompila = (t, id) => compila(t, id); // v418: per «Ascolta il punto» (legge sul telefono, mai online)
  window.praticaZona = (id) => { const p = pratica(id); return p ? { id: p.id, titolo: p.titolo, imm: p.imm || {}, luogo: p.luogo || null, vecchia: !!p.luogo && !luogoGiusto(p), ePunto: haPunto(p), appunti: (p.appunti || []).slice(-15) } : null; };
  window.aggiornaLuogoPratica = async (id) => { const p = pratica(id); return p ? aggiornaLuogo(p, true) : null; };
  window.DossierApi = { rispondi: (q, o) => rispondi(q, o), figure: () => FIGURE.map((f) => ({ id: f.id, ic: f.ic, nome: f.nome, ruolo: f.ruolo })), proponi: (t) => { const sm = smista(t), P = sm.punti || {}; return Object.keys(P).sort((a, b) => P[b] - P[a]).filter((k) => P[k] > 0).slice(0, 3); }, riservato: () => !!get("ass_riservato", false), haIA: () => haIA(), controlla: (t, o) => doppioControllo(t, o) };
  // v267: le richieste che i tecnici fanno al titolare («posso entrare?», «ho i dati per il documento…») da tutte le pratiche, per la coda «Azioni da approvare»
  window.richiesteTecnici = () => { const out = []; PR.filter((p) => !p.corso).forEach((p) => msgsDi(p.id).forEach((m, i) => { if (m && m.req && m.req.stato === "attesa" && !m.req.auto) out.push({ pid: p.id, titolo: p.titolo, i, fig: nomeFig(m.req.fig), tipo: m.req.tipo, testo: String(m.t || "").replace(/\s+/g, " ").slice(0, 220) }); })); return out; };
  window.rispondiRichiesta = async (pid, i, scelta) => { if (!["si", "no", "dopo"].includes(scelta)) return false; if (scelta === "si" && window.apriPraticaStudio) window.apriPraticaStudio(pid); await rispondiIngresso(pid, +i, scelta); return true; };
  // v267: compito scritto dal titolare con la barra della Home («aggiungi un compito alla pratica Rossi: …»); la data si capisce dal testo (domani, tra 3 giorni, 20/12…)
  // v334: sposta le date dei compiti SCADUTI di una pratica a «oggi + giorni» (solo dopo approvazione dal titolare)
  window.spostaCompitiPratica = (id, giorni) => { const q = pratica(id); if (!q) return 0; const oggiS = ymd(new Date()), nuova = ymd(new Date(Date.now() + Math.max(0, Math.min(60, +giorni || 3)) * 864e5)); let n = 0; (q.compiti || []).forEach((c) => { if (!c.ok && c.d && c.d < oggiS) { c.d = nuova; n++; } }); if (n) { salvaLista(); aggiorna(); } return n; };
  // v354: dalla Home — «Fatto» chiude i compiti con quel titolo nella pratica; «Rinvia» li porta a domani (o a +N giorni). Restituisce quanti ne ha toccati.
  window.compitoDaHome = (id, titolo, azione, giorni) => { const q = pratica(id); if (!q) return 0; const oggiS = ymd(new Date()), t = String(titolo || "").trim().toLowerCase(); let n = 0;
    (q.compiti || []).forEach((c) => { if (c.ok || String(c.t || "").trim().toLowerCase() !== t) return; if (azione === "fatto") { c.ok = true; n++; } else if (azione === "rinvia") { c.d = ymd(new Date(Date.now() + Math.max(1, Math.min(60, +giorni || 1)) * 864e5)); n++; } });
    if (n) { salvaLista(); aggiorna(); } return n; };
  window.aggiungiCompitoPratica = (id, t) => { const q = pratica(id); t = String(t || "").trim(); if (!q || !t) return null; const d = dataDaTesto(t); (q.compiti = q.compiti || []).push({ fig: q.fig, t: t.slice(0, 200), q: "", d: d ? ymd(d) : "", ok: false }); salvaLista(); aggiorna(); if (window.Eventi) window.Eventi.emit("pratica.compito", { testo: t.slice(0, 80) }); return { d: d ? ymd(d) : "" }; };
  window.aggiungiFattoPratica = (id, t) => { const q = pratica(id); if (!q || !t) return false; (q.fatti = q.fatti || []).push({ t: String(t).slice(0, 300), fig: "", d: Date.now() }); salvaLista(); aggiorna(); if (window.Eventi) window.Eventi.emit("pratica.fatto", { testo: String(t).slice(0, 80) }); return true; };
  window.praticheTutte = () => PR.filter((p) => !p.corso).sort((x, y) => (y.agg || 0) - (x.agg || 0)).map((p) => ({ id: p.id, titolo: p.titolo, fig: p.fig, team: p.team || [], stato: p.stato, obiettivo: p.obiettivo && p.obiettivo.t, compiti: (p.compiti || []).map((c) => ({ t: c.t, ok: !!c.ok, d: c.d || "" })), modello: p.modello, prio: p.prio || 2, creata: p.creata || 0, fase: p.stato !== "aperta" ? "chiusa" : p.fase || (p.n ? "corso" : "nuova"), faseD: p.faseD || p.agg || 0, rischi: ((p.funz && p.funz.rischi) || []).filter((r) => !r.ok).map((r) => ({ t: r.t, grav: r.grav })), verifiche: (p.verifiche || []).filter((v) => !v.ok).length }));
  window.praticheAperte = () => PR.filter((p) => p.stato === "aperta" && !p.corso).sort((a, b) => (b.agg || 0) - (a.agg || 0)).map((p) => ({ id: p.id, titolo: p.titolo }));
  window.apriIAStudio = (q) => { azzeraSez(); A.aperta = null; if (q === "telefono") { A.avvisi = true; A.impost = false; } else { A.okChiavi = ""; A.impost = true; } aggiorna(); };
  window.chiediAlVolo = (q) => {
    q = String(q || "").trim(); if (!q) return;
    const fi = FIGURE.find((x) => x.id === smista(q).fig) || FIGURE[0], tit = "💬 Domande al volo";
    let p = PR.find((x) => x.stato === "aperta" && x.titolo === tit);
    if (!p) { p = { id: nuovoId(), fig: fi.id, team: [], cliente: "", titolo: tit, titMan: true, note: "Aperta dalla Home: domande veloci senza cliente", stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "", imm: {}, prio: 3 }; PR.push(p); salvaLista(); }
    azzeraSez(); A.aperta = p.id; A.fig = fi.id; A.ptab = "chat"; A.modulo = null; A.bacheca = false;
    if (window.vaiTab) window.vaiTab("studio"); aggiorna(); vaiUltimo();
    invia(q, { pid: p.id, fig: fi.id });
  };
  // 🔎 v227: dalle Verifiche (verifiche.js) a una pratica con il tecnico giusto e la domanda già scritta (Francesco la manda lui)
  window.chiediVerifica = (titolo, q, fig) => {
    const fi = FIGURE.find((x) => x.id === fig) || FIGURE.find((x) => x.id === "azienda") || FIGURE[0], tit = String(titolo || "🔎 Verifica").slice(0, 80);
    let p = PR.find((x) => x.stato === "aperta" && x.titolo === tit && x.note === "Aperta dalle Verifiche");
    if (!p) { p = { id: nuovoId(), fig: fi.id, team: [], cliente: "", titolo: tit, note: "Aperta dalle Verifiche", stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "", imm: {} }; PR.push(p); salvaLista(); }
    A.aperta = p.id; A.fig = p.fig; A.ptab = "chat"; A.modulo = null; A.acc = false; A.imparare = false; A.rubrica = false; A.calcoli = false; A.bozza = q; A.bozzaCache = null; // verifiche sempre fresche, niente risposta in memoria
    if (window.vaiTab) window.vaiTab("studio"); aggiorna(); vaiUltimo();
  };
  window.riassumiVideo = (id) => {
    const n = ((typeof state !== "undefined" && state.news) || []).find((x) => x.id === id); if (!n || !/youtu/.test(n.link || "")) return;
    window.chiediAlloStudio(id); A.bozza = "";
    setTimeout(() => invia(`🎬 Riassumi il video: ${n.titolo.slice(0, 90)}`, { cache: "video:" + n.link, video: n.link, extra: "Guarda il VIDEO allegato e fai un RIASSUNTO per lo studio: 1) di cosa parla (2 righe); 2) i punti chiave in elenco, con il minuto indicativo (es. 03:20) quando lo sai; 3) cosa cambia per lo studio e per i clienti; 4) cosa fare adesso (azioni concrete, software o portali da usare). Se il video non è leggibile dillo, senza inventare." }), 50);
  };
  function renderStudio(f) {
    const mie = PR.filter((p) => A.tutte || squadra(p).includes(f.id)).sort((a, b) => b.agg - a.agg);
    const ap = mie.filter((p) => p.stato === "aperta"), ar = mie.filter((p) => p.stato !== "aperta");
    const vis = A.filtro === "aperta" ? ap : ar;
    let h = `<div class="ass-studio">${A.tutte ? "" : pannelloFigura(f)}<div class="ass-st-top"><b>${A.tutte ? "🏢 Studio associato" : `${f.ic} Pratiche con ${esc(f.nome)}`}</b><span><button class="mini" data-ass-corso>🎓 Fammi studiare</button> <button class="mini" data-ass-nuovariu>🤝 Nuova chat in riunione</button> <button class="pop-btn" data-ass-nuovap>＋ Nuova pratica</button></span></div>`;
    // v435: nuova chat che parte subito con la riunione dei colleghi
    if (A.nuovaRiu) h += `<div class="ass-nuova"><label class="ass-campo"><small>🤝 Qual è il problema da discutere in riunione? Il coordinatore chiama i colleghi giusti e poi arriva la sintesi con chi fa cosa.</small><textarea id="ass-riu-testo" rows="3" placeholder="es. il cliente vuole spostare un muro portante in un appartamento al 2° piano"></textarea></label><div class="ass-vbtn"><button class="pop-btn" data-ass-riuparti>🤝 Avvia la riunione</button><button class="mini" data-ass-riuann>Annulla</button></div></div>`;
    if (A.nuovoCorso) h += `<div class="ass-nuova"><label class="ass-campo"><small>Cosa vuoi imparare?</small><input id="ass-corso-arg" type="text" placeholder="es. Salva Casa e tolleranze, computo con PriMus, CILA" autocomplete="off"></label><label class="ass-campo"><small>Chi ti fa da docente</small><select id="ass-corso-fig">${FIGURE.map((x) => `<option value="${x.id}"${x.id === f.id ? " selected" : ""}>${x.ic} ${esc(x.nome)}</option>`).join("")}</select></label><button class="pop-btn" data-ass-corso-via>🎓 Inizia il test d'ingresso</button><button class="mini" data-ass-corso-no>Annulla</button><small class="ass-nota">Prima capisce cosa sai già, poi ti fa un percorso a tappe con lezioni ed esercizi. Quello che impari resta salvato e ti avvisa se esce una novità.</small></div>`;
    if (A.nuova) h += `<div class="ass-nuova"><div class="ass-campo"><small>📋 Parti da un modello (facoltativo): checklist, documenti da chiedere e squadra già pronti</small><div class="ass-kw">${MODELLI_PRATICA.map((m) => `<button type="button" class="chip${A.nuovoModello === m.id ? " on" : ""}" data-ass-modp="${m.id}">${m.ic} ${esc(m.nome)}</button>`).join("")}</div></div><label class="ass-campo"><small>Nome della cartella</small><input id="ass-tit" type="text" placeholder="es. Rossi – CILA bagno" autocomplete="off" value="${esc(A.nuovoTit || "")}"></label>
      <label class="ass-campo"><small>Professionista titolare</small><select id="ass-tito">${FIGURE.map((x) => `<option value="${x.id}"${x.id === (A.nuovoTito || f.id) ? " selected" : ""}>${x.ic} ${esc(x.nome)}</option>`).join("")}</select></label>
      <div class="ass-campo"><small>Colleghi da coinvolgere subito (facoltativo)</small><div class="ass-check ass-check2">${FIGURE.map((x) => `<label><input type="checkbox" data-team="${x.id}"${(A.nuovoTeam || []).includes(x.id) ? " checked" : ""}> ${x.ic} ${esc(x.nome)}</label>`).join("")}</div></div>
      ${moduloCliente(A.nuovoCli || "")}
      ${A.nuovoCli === "nuovo" ? formCliente({}) : ""}
      <div class="ass-griglia"><b>🏠 Immobile / oggetto</b>${campi("i", I_CAMPI, A.tmpImm || {})}</div>
      <button class="pop-btn" data-ass-crea>Apri cartella</button><button class="mini" data-ass-annn>Annulla</button>
      <small class="ass-nota">Tutti i campi sono facoltativi. Nome, codice fiscale e indirizzi restano sul telefono: l'IA vede solo segnaposto, i documenti escono già compilati.</small></div>`;
    h += `<div class="ass-filt"><button class="chip${A.filtro === "aperta" ? " on" : ""}" data-ass-filt="aperta">📂 In corso <small>${ap.length}</small></button><button class="chip${A.filtro !== "aperta" ? " on" : ""}" data-ass-filt="arch">🗄️ Archiviate <small>${ar.length}</small></button></div>`;
    if (!vis.length) h += `<div class="ass-vuoto"><p>${A.filtro === "aperta" ? `Nessuna pratica in corso. Tocca <b>＋ Nuova pratica</b>: come in uno studio, ogni cliente o lavoro ha la sua cartella con tutta la conversazione.` : "Nessuna pratica archiviata."}</p></div>`;
    h += vis.map((p) => `<button class="ass-faldone" data-ass-apri="${p.id}"><span class="ass-ic">${p.stato === "aperta" ? "📁" : "🗄️"}</span><span class="ass-ft"><b>${esc(p.titolo)}${(p.nuoviAvvisi || 0) > 0 ? ` <span class="ass-opp-b" title="Il tecnico ti ha scritto una novità">📣 ${p.nuoviAvvisi}</span>` : ""}</b><small class="ass-team">${squadra(p).map((id) => (FIGURE.find((x) => x.id === id) || {}).ic).join(" ")}${(p.compiti || []).filter((c) => !c.ok).length ? ` · ✅ ${(p.compiti || []).filter((c) => !c.ok).length} compiti` : ""}</small>${cliente(p.cliente) ? `<small>👤 ${esc(cliente(p.cliente).nome)}${(p.imm || {}).comune ? " · 🏠 " + esc(p.imm.comune) : ""}</small>` : ""}<small>${esc((p.ult || "Nessuna domanda ancora").slice(0, 80))}</small><small>Aperta il ${dataB(p.creata)} · agg. ${dataB(p.agg)} · ${((q) => q === 1 ? "1 domanda" : q + " domande")(Math.floor((p.n || 0) / 2))}</small></span></button>`).join("");
    if (A.diz) h += pannelloDiz();
    if (A.avvisi) h += pannelloAvvisi();
    if (A.tec) h += `<div class="ass-nuova"><div class="ass-griglia"><b>🧑‍💼 I miei dati (compaiono come firmatario nei documenti)</b>${campi("t", T_CAMPI, tecnico())}</div><button class="pop-btn" data-ass-salvatec>Salva</button><button class="mini" data-ass-tec>Chiudi</button></div>`;
    h += `</div><div class="ass-az"><button class="mini" data-ass-tec>🧑‍💼 I miei dati</button><button class="mini" data-ass-diz>📖 Dizionario dettatura</button><button class="mini" data-ass-avvisi>🔔 Avvisi e agenti</button><button class="mini" data-ass-ufftog>${get("ass_ufficio", "si") === "si" ? "🗂️ Ufficio: lavora da solo" : "🗂️ Ufficio: aspetta"}</button><button class="mini" data-ass-ingtog>${ingressoAuto() ? "🚪 Colleghi: entrano da soli" : "🚪 Colleghi: chiedono di entrare"}</button><button class="mini" data-ass-export>💾 Copia di sicurezza</button><label class="mini ass-imp">📥 Ripristina<input type="file" accept=".json,application/json" id="ass-import" hidden></label><button class="mini" data-ass-imp>🔑 Chiavi IA</button></div>
      <p class="ass-nota">Le pratiche restano solo su questo telefono: fai ogni tanto una copia di sicurezza. Il nome della cartella non viene inviato all'IA; domande e dati della pratica sì, quindi niente codici fiscali o dati personali.</p>`;
    return h;
  }
  // ---------- calcoli dentro la conversazione: li fa il telefono, non l'IA ----------
  function elencoCalcoli(f) {
    const C = ((window.CALCOLI || {}).CALC || []).filter((c) => (c.per || []).includes(f.id));
    if (!C.length) return "";
    return `CALCOLI: per numeri precisi NON fare i conti a mente: aggiungi in fondo una riga CALCOLO: <id> | campo=valore; campo=valore (usa i dati della conversazione; i campi che non conosci lasciali fuori). L'app esegue il calcolo e mostra il risultato. Calcolatori: ${C.map((c) => `${c.id} (${c.nome}: ${c.campi.map((x) => x[0] + (Array.isArray(x[3]) ? "=[" + x[3].slice(0, 6).join("/") + "]" : "")).join(", ")})`).join("; ")}.`;
  }
  const pulito = (v) => String(v).replace(/[<>"&]/g, "").slice(0, 80);
  function eseguiCalcolo(id, args) {
    const c = ((window.CALCOLI || {}).CALC || []).find((x) => x.id === id); if (!c) return null;
    const v = {}; c.campi.forEach((x) => { v[x[0]] = x[2]; });
    // un pezzo senza "campo=" continua il valore precedente (es. strati "2 160; 8 280")
    String(args || "").split(/;/).reduce((acc, x) => { if (acc.length && !/^\s*[a-z0-9_]+\s*=/i.test(x)) acc[acc.length - 1] += ";" + x; else acc.push(x); return acc; }, []).forEach((kv) => { const m = /^\s*([a-z0-9_]+)\s*=\s*(.+?)\s*$/i.exec(kv); if (m && m[1] in v) { let val = pulito(m[2]); const def = c.campi.find((x) => x[0] === m[1]); if (Array.isArray(def[3])) val = def[3].find((o) => o.toLowerCase() === val.toLowerCase()) || def[3].find((o) => o.toLowerCase().includes(val.toLowerCase()) || val.toLowerCase().includes(o.toLowerCase().split(" ")[0])) || def[2]; v[m[1]] = val; } });
    try { return { id, nome: c.nome, ic: c.ic, html: c.calc(v), dati: c.campi.map((x) => `${x[1]}: ${v[x[0]]}`).join(" · ") }; } catch (e) { return null; }
  }
  // ---------- scadenze automatiche ----------
  const SCADENZE_MOD = {
    successione: [["data", 365, "Dichiarazione di successione (12 mesi dal decesso)"]],
    locazione: [["inizio", 30, "Registrazione del contratto di locazione (30 giorni)"]],
    tar: [["notifica", 60, "Ricorso al TAR (60 giorni dalla notifica)"], ["notifica", 120, "Ricorso straordinario al Capo dello Stato (120 giorni)"]],
    autotutela: [["notifica", 60, "Termine per il ricorso tributario (60 giorni: l'autotutela non lo sospende)"]],
    vizi: [["scoperta", 60, "Denuncia dei vizi all'impresa (60 giorni dalla scoperta)"], ["consegna", 730, "Azione per vizi (2 anni dalla consegna)"]],
    preliminare: [["rogito", -10, "Documenti pronti per il notaio (10 giorni prima del rogito)"]],
    assunzione: [["inizio", -1, "Comunicazione UniLav (entro il giorno prima dell'inizio)"]],
    idoneita: [["prossima", -15, "Prenotare la visita periodica"]],
    breach: [["data", 3, "Notifica al Garante entro 72 ore (se dovuta)"]],
    bando: [["scadenza", -7, "Domanda di bando pronta (una settimana prima della scadenza)"]],
    rendiconto: [["scadenza", -10, "Rendicontazione pronta (10 giorni prima)"]],
    sinistro: [["data", 3, "Denuncia del sinistro (3 giorni)"]],
    notifica: [["inizio", -1, "Notifica preliminare inviata prima dell'inizio lavori"]],
  };
  function aggiornaScadenze(p) {
    let nuove = 0; p.compiti = p.compiti || [];
    Object.entries(SCADENZE_MOD).forEach(([mid, regole]) => { const d = (p.moduli || {})[mid]; if (!d) return;
      regole.forEach(([k, gg, t]) => { const v = d[k]; if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return; const dt = new Date(v + "T09:00:00"); dt.setDate(dt.getDate() + gg); const iso = dt.toISOString().slice(0, 10), chiave = mid + ":" + k + ":" + gg;
        const g = p.compiti.find((c) => c.auto === chiave); if (g) { if (g.d !== iso) { g.d = iso; g.q = dataB(dt); } return; }
        p.compiti.push({ fig: MOD()[mid].per[0], t, q: "", d: iso, ok: false, auto: chiave }); nuove++; }); });
    return nuove;
  }
  // "entro quando" scritto a parole → data vera
  function dataDaTesto(q) {
    const x = String(q || "").toLowerCase(), oggi = new Date(); oggi.setHours(9, 0, 0, 0);
    let m = /(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/.exec(x); if (m) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return new Date(y, +m[2] - 1, +m[1], 9); }
    if (/stasera|oggi|subito|immediat/.test(x)) return oggi;
    if (/domani/.test(x)) { const d = new Date(oggi); d.setDate(d.getDate() + 1); return d; }
    m = /(\d+)\s*(giorn|settiman|mes)/.exec(x); if (m) { const d = new Date(oggi); if (m[2].startsWith("giorn")) d.setDate(d.getDate() + +m[1]); else if (m[2].startsWith("settiman")) d.setDate(d.getDate() + 7 * m[1]); else d.setMonth(d.getMonth() + +m[1]); return d; }
    if (/settimana/.test(x)) { const d = new Date(oggi); d.setDate(d.getDate() + 7); return d; }
    return null;
  }
  // promemoria nel calendario del telefono (file .ics con avviso)
  function scadenzeCliente(cid) { const L = []; PR.filter((p) => p.cliente === cid && p.stato !== "chiusa").forEach((p) => (p.compiti || []).forEach((c, i) => { if (!c.ok && c.d) L.push({ c, p, i }); })); return L.sort((a, b) => a.c.d.localeCompare(b.c.d)); }
  function scadenzarioCliente(cl) {
    if (!cl || !cl.id) return ""; const L = scadenzeCliente(cl.id); if (!L.length) return "";
    const oggi = new Date().toISOString().slice(0, 10);
    return `<div class="ass-docs"><b>📅 Scadenze di questo cliente (${L.length})</b>${L.map(({ c, p, i }) => `<div class="ass-doc${c.d < oggi ? " ass-scaduta" : ""}"><span><b>${new Date(c.d + "T12:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" })}</b> · ${esc(compila(c.t, p.id))}<small> · <a class="ass-lnk" data-ass-vaip="${p.id}">📁 ${esc(p.titolo || "")}</a>${c.d < oggi ? " · ⚠️ scaduta" : ""}</small></span><button class="mini" data-ass-ics="${i}" data-pid="${p.id}" aria-label="Aggiungi al calendario">📅</button></div>`).join("")}<button class="mini" data-ass-icscli="${cl.id}">📅 Metti tutte nel calendario</button></div>`;
  }
  function icsCompito(c, p) { icsEventi([[c, p]]); }
  function icsEventi(L) {
    const f2 = (x) => x.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z", ev = [];
    L.forEach(([c, p]) => { const d = c.d ? new Date(c.d + "T" + (c.h || "09:00") + ":00") : dataDaTesto(c.q) || new Date(), f2 = (x) => x.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z", fine = new Date(d.getTime() + 36e5);
    ev.push(...["BEGIN:VEVENT", "UID:" + nuovoId() + "@rassegna", "DTSTAMP:" + f2(new Date()), "DTSTART:" + f2(d), "DTEND:" + f2(fine), "SUMMARY:" + (c.t || "").replace(/[\n,;]/g, " "), "DESCRIPTION:" + ("Pratica: " + (p ? p.titolo : "")).replace(/[\n,;]/g, " "), "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:Promemoria", "END:VALARM", "END:VEVENT"]); });
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rassegna//Studio//IT", ...ev, "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = L.length > 1 ? "scadenze.ics" : "promemoria.ics"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  // ---------- richiesta documenti al cliente (WhatsApp o email) ----------
  function messaggioDocumenti(p) {
    const cl = cliente(p.cliente) || {}, tec = tecnico(), voci = [];
    docInCorso(p).forEach((d) => { const G = (window.GUIDE || {})[d.mid]; if (G) G.doc.forEach((x) => { if (!voci.includes(x)) voci.push(x); }); });
    docInCorso(p).forEach((d) => { const m = MOD()[d.mid], dd = (p.moduli || {})[d.mid] || {}; campiMod(m).filter((f) => !f.da && f.tipo !== "tab" && f.tipo !== "rub" && (dd[f.k] === undefined || dd[f.k] === "")).slice(0, 6).forEach((f) => { const t = "Informazione: " + f.l.toLowerCase(); if (!voci.includes(t)) voci.push(t); }); });
    if (!voci.length) return "";
    return `Buongiorno${cl.nome ? " " + cl.nome.split(" ")[0] : ""},\nper la pratica "${p.titolo.replace((cl.nome || "") + " – ", "")}" mi servono:\n${voci.slice(0, 15).map((v) => "• " + v).join("\n")}\n\nPuò mandarmi foto o copie anche qui. Grazie,\n${tec.nome || ""}`.trim();
  }
  // ---------- stato della pratica: dove eravamo rimasti ----------
  function inSospeso(p) {
    const M = msgsDi(p.id), out = [];
    const rq = M.filter((m) => m.req && m.req.stato === "attesa"); if (rq.length) out.push(rq[rq.length - 1].req.tipo === "quadro" ? "Quadro finale da confermare" : `${nomeFig(rq[rq.length - 1].req.fig)} aspetta di entrare`);
    if (p.coll && p.coll.attiva && p.coll.coda.length) out.push(`Domanda in sospeso: ${p.coll.coda[0].q}`);
    const comp = (p.compiti || []).filter((c) => !c.ok); if (comp.length) out.push(`${comp.length} compit${comp.length === 1 ? "o" : "i"} da fare (prossimo: ${comp[0].t})`);
    const dop = M.flatMap((m) => (m.coinv || []).filter((c) => !c.fatto)).map((c) => nomeFig(c.id)); if (dop.length) out.push(`Da sentire più avanti: ${[...new Set(dop)].join(", ")}`);
    return out;
  }
  function docInCorso(p) { return [...new Set([...((p.coll || {}).modelli || []), ...Object.keys(p.moduli || {})])].filter((m) => MOD()[m]).map((m) => ({ mid: m, nome: MOD()[m].nome, pc: completezza(p, m) || "0%" })); }
  function statoPratica(p) {
    const fatti = (p.fatti || []).slice(-8), sosp = inSospeso(p), docs = docInCorso(p), M = msgsDi(p.id);
    if (!fatti.length && !sosp.length && !docs.length) return "";
    const fa = Date.now() - (p.agg || 0), aperta = fa > 30 * 6e4 || A.statoAperto === p.id;
    return `<details class="ass-stato"${aperta ? " open" : ""}><summary>📋 Stato della pratica${fa > 36e5 ? ` · ultima attività ${dataB(p.agg)}` : ""}</summary>
      ${sosp.length ? `<b>⏸️ Eravamo rimasti qui</b><ul>${sosp.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      ${fatti.length ? `<b>🧠 Cosa sappiamo</b><ul>${fatti.map((x) => `<li>${esc(compila(x.t, p.id))}</li>`).join("")}</ul>` : ""}
      ${docs.length ? `<b>📄 Documenti in preparazione</b><ul>${docs.map((d) => `<li>${esc(d.nome)} · compilato ${d.pc}</li>`).join("")}</ul>` : ""}
      <div class="ass-stato-az"><button class="mini" data-ass-richdoc="wa">💬 Chiedi i documenti (WhatsApp)</button><button class="mini" data-ass-richdoc="mail">✉️ Via email</button><button class="mini" data-ass-prev>💶 Preventivo e incarico</button></div>
      ${M.length ? `<small class="ass-nota">Continua a scrivere qui sotto: la pratica riparte da dove l'avevi lasciata.</small>` : ""}</details>`;
  }
  return { eur, numC, contiPratica, renderCompensi, MODELLI_PRATICA, applicaModello, renderAgenda, renderIncassi, renderAccoglienza, PAROLE, smista, sceltaTecnicoIA, tecnicoPerDomanda, collegati, renderStudio, elencoCalcoli, eseguiCalcolo, aggiornaScadenze, dataDaTesto, scadenzeCliente, scadenzarioCliente, icsCompito, icsEventi, messaggioDocumenti, inSospeso, docInCorso, statoPratica };
};
