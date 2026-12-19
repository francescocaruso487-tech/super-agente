/* Cervelli: traguardi, dopo la pratica, documenti, capo dei tecnici
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssCervelli = (ctx) => {
  const { FIGURE, get, put, A, haIA, PR, salvaLista, msgsDi, pratica, cliente, compila, fidDi, rispondi, aggiorna, titoloDoc, normeCitate, registroNorme, kNorma, oppPer, avvisoNovita, smistamento, VT_TIPI, titoloAnon, vantaggiGiorno, dubbia, dIt, cambiateDopo, cervelloNorme, istrDate, COMUNI_VOCI, comuniDaSeguire, applicaComune, cervelloComuni, istrComune, FASE_RUOLI, respFase, istrFase, applicaCkn, cervelloChecklist, applicaStrat, cervelloStratega, istrStrat, istrCkn, estraiObiettivo, istrObiettivoPratica, domandaFunz, funzServe, applicaFunz, cervelloFunzionario, istrFunz, serveParere, faseDi, h24On, h24Attivo, ymd, problema, invia, maschera, quandoLibero, nomeFig } = ctx;
  // ---------- 🏆 TRAGUARDI MISURATI (v209, dal post di Rieseberg: obiettivi precisi e difficili rendono più di «fai del tuo meglio»).
  // Si contano da soli dai dati dell'app; il titolare sceglie il traguardo. I tecnici li leggono nelle istruzioni.
  const TRAG = [
    ["funz", "🧑‍⚖️", "Pratiche in corso che passano la prova del funzionario", "%", 100, true],
    ["parere", "🔍", "Risposte confermate dal secondo parere (ultimi 30 giorni)", "%", 90, true],
    ["giorni", "⏱", "Giorni dall'apertura all'invio (media)", " giorni", 20, false],
    ["ferme", "🕒", "Pratiche ferme da più di 10 giorni", "", 0, false],
  ];
  const traguardi = () => Object.assign({}, ...TRAG.map(([k, , , , d]) => ({ [k]: d })), get("ass_traguardi", {}));
  function misureTraguardi() {
    if (A.trCache && Date.now() - A.trCache.t < 10 * 6e4) return A.trCache.v;
    const AP = PR.filter((p) => p.stato === "aperta" && !p.corso), F = AP.filter((p) => p.funz), da = Date.now() - 30 * 864e5;
    let ok = 0, tot = 0; PR.forEach((p) => msgsDi(p.id).forEach((m) => { const c = m.ctrl; if (c && (c.d || m.d || 0) > da && (c.esito === "ok" || c.esito === "dubbio")) { tot++; if (c.esito === "ok") ok++; } }));
    const I = PR.filter((p) => p.inviataD && (p.creata || p.d) && p.inviataD > (p.creata || p.d) && Date.now() - p.inviataD < 180 * 864e5);
    const v = { funz: F.length ? Math.round(F.filter((p) => p.funz.esito !== "bocciata" && !p.funz.rischi.some((r) => r.grav === "alta" && !r.ok)).length / F.length * 100) : null,
      parere: tot ? Math.round(ok / tot * 100) : null, giorni: I.length ? Math.round(I.reduce((s, p) => s + (p.inviataD - (p.creata || p.d)) / 864e5, 0) / I.length) : null,
      ferme: AP.length ? AP.filter((p) => p.agg && Date.now() - p.agg > 10 * 864e5).length : null, n: { funz: F.length, parere: tot, giorni: I.length, ferme: AP.length } };
    A.trCache = { t: Date.now(), v }; return v;
  }
  function semaforoTrag(v, t, alto) { if (v == null) return "⚪"; if (alto ? v >= t : v <= t) return "🟢"; return (alto ? v >= t - 15 : v <= Math.max(t * 1.5, t + 1)) ? "🟠" : "🔴"; }
  function istrTraguardi() {
    const M = misureTraguardi(), T = traguardi();
    const r = TRAG.filter(([k]) => M[k] != null).map(([k, , nome, u, , alto]) => `- ${nome}: oggi ${M[k]}${u}, traguardo ${alto ? "almeno" : "al massimo"} ${T[k]}${u}`);
    return r.length ? `\n\nTRAGUARDI MISURATI DELLO STUDIO (precisi e difficili, scelti dal titolare: lavora per raggiungerli)\n${r.join("\n")}\n` : "";
  }
  function pannelloTraguardi() {
    const M = misureTraguardi(), T = traguardi();
    return `<div class="ass-docs ass-trag"><b>🏆 Traguardi dello studio</b><p class="ass-nota">Obiettivi precisi e difficili, che si contano da soli. Rendono più di un generico «facciamo del nostro meglio»: i tecnici li leggono e lavorano per raggiungerli. Cambia il numero del traguardo quando vuoi.</p>${TRAG.map(([k, ic, nome, u, , alto]) => `<div class="ass-comp"><span><b>${semaforoTrag(M[k], T[k], alto)} ${ic} ${nome}</b><small>${M[k] == null ? "ancora nessun dato" : `oggi <b>${M[k]}${u}</b>`}${M.n[k] ? ` · su ${M.n[k]}` : ""}</small></span><label class="ass-trag-t"><small>${alto ? "almeno" : "al massimo"}</small><input type="number" min="0" max="${u === "%" ? 100 : 999}" inputmode="numeric" value="${esc(String(T[k]))}" data-ass-trag="${k}" aria-label="Traguardo: ${esc(nome)}"></label></div>`).join("")}</div>`;
  }

  document.addEventListener("change", (e) => { const x = e.target.closest && e.target.closest("[data-ass-trag]"); if (!x) return; const T = get("ass_traguardi", {}), v = Math.max(0, Math.min(999, Math.round(+x.value || 0))); T[x.dataset.assTrag] = v; put("ass_traguardi", T); aggiorna(); });

  // ---------- 🤝 CERVELLO «DOPO LA PRATICA»: segue il cliente anche a pratica chiusa (scadenze dopo + rapporto umano) ----------
  const DOPO_REGOLE = [
    [/\b(cila|cilas|scia|permesso di costruire|pdc|ristruttur|manutenzione straordinaria|ampliament)/i, [["Comunicazione di fine lavori al Comune", 0], ["Agibilità (SCA) entro 15 giorni dalla fine lavori", 0]]],
    [/catast|docfa|accatast|frazionament|fusione|variazione/i, [["Controllare che la variazione catastale sia registrata in visura", 30]]],
    [/antincendi|\bcpi\b|vvf|vigili del fuoco/i, [["Rinnovo periodico di conformità antincendio (ogni 5 anni)", 1765]]],
    [/bonus|detrazion|ecobonus|sismabonus|superbonus|110|65%|50%/i, [["Ricordare al cliente la rata della detrazione nella dichiarazione dei redditi", 150]]],
    [/fotovoltaic|pompa di calore|caldai|impiant/i, [["Manutenzione e controllo annuale dell'impianto (libretto)", 335]]],
    [/condomin/i, [["Seguito con l'amministratore: verbale di fine lavori e riparto spese", 45]]],
  ];
  function dopoScadenze(p) {
    const t = p.titolo + " " + (p.note || ""), base = p.faseD || p.agg || Date.now(), out = [];
    DOPO_REGOLE.forEach(([rx, V]) => { if (rx.test(t)) V.forEach(([cosa, gg]) => out.push({ t: cosa, d: ymd(new Date(base + gg * 864e5)) })); });
    return out;
  }
  function cervelloDopo() {
    let n = 0;
    PR.filter((p) => p.stato !== "aperta" && !p.corso && (p.faseD || p.agg) && Date.now() - (p.faseD || p.agg) < 3 * 365 * 864e5).forEach((p) => {
      if (!p.dopo) { p.dopo = { voci: dopoScadenze(p), d: Date.now() }; n++; }
    });
    if (n) salvaLista();
    return n;
  }
  // un messaggio umano per il cliente, con il tono giusto per quel cliente: dopo 30 giorni dalla chiusura (poi lo fa «clienti da risentire»)
  async function messaggioDopo() {
    if (!haIA()) return false;
    const p = PR.find((x) => x.stato !== "aperta" && !x.corso && x.dopo && !x.dopo.msg && Date.now() - (x.faseD || x.agg || 0) > 30 * 864e5 && Date.now() - (x.faseD || x.agg || 0) < 120 * 864e5); if (!p) return false;
    const cl = cliente(p.cliente) || {}, prof = (cl.profilo || []).slice(-8).map((x) => "- " + maschera(x.t, p.id)).join("\n");
    const prossime = (p.dopo.voci || []).filter((v) => v.d >= ymd(new Date())).slice(0, 3).map((v) => `- ${v.t} (${v.d.split("-").reverse().join("/")})`).join("\n");
    const r = await rispondi(`Pratica chiusa da ${Math.floor((Date.now() - (p.faseD || p.agg)) / 864e5)} giorni: ${titoloAnon(p)}.${prof ? "\nCosa sappiamo del cliente (carattere, preferenze, preoccupazioni):\n" + prof : ""}${prossime ? "\nProssime cose da ricordargli:\n" + prossime : ""}`, { leggero: true, senzaStoria: true,
      sistema: `Scrivi un messaggio WhatsApp BREVE (massimo 5 righe) che il tecnico manda al cliente un mese dopo la fine della pratica, per sapere come va e farlo sentire seguito. Adatta il TONO a quello che sappiamo del cliente: rassicurante se è ansioso, essenziale se va di fretta, attento ai costi se ci tiene ai soldi, cordiale e semplice negli altri casi. Se ci sono scadenze utili, ricordane al massimo una. Niente vendita aggressiva. Dagli del lei. Comincia con «Gentile {{CLIENTE.NOME}},» e chiudi con {{TECNICO.NOME}}. Usa SOLO i segnaposto, mai nomi inventati. Niente altro testo.` });
    const t = String(r.testo || "").replace(/^```\w*|```$/g, "").trim(); if (!t) return false;
    p.dopo.msg = { t, d: Date.now() }; salvaLista(); squadraLog("dopo", `Messaggio pronto per il cliente di «${titoloAnon(p)}» (un mese dopo la chiusura)`);
    return true;
  }
  function bloccoDopo() {
    const oggiS = ymd(new Date()), tra = ymd(new Date(Date.now() + 30 * 864e5));
    const P = PR.filter((p) => p.stato !== "aperta" && !p.corso && p.dopo);
    const msg = P.filter((p) => p.dopo.msg && !p.dopo.msg.inviato && !p.dopo.msg.no), scad = P.flatMap((p) => (p.dopo.voci || []).filter((v) => !v.ok && v.d <= tra && v.d >= ymd(new Date(Date.now() - 60 * 864e5))).map((v, i) => ({ p, v, i })));
    if (!msg.length && !scad.length) return "";
    return `<div class="ass-pu-b"><b>🤝 Dopo la pratica <small>${msg.length + scad.length}</small></b>${scad.slice(0, 4).map(({ p, v }) => `<div class="ass-comp"><span><b>${esc(v.t)}</b><small>📁 ${esc(p.titolo)} · ${v.d < oggiS ? "⚠️ dal " : "entro il "}${esc(v.d.split("-").reverse().join("/"))}</small></span><button class="mini" data-ass-dopook="${p.id}|${esc(v.t)}">✔️ Fatto</button></div>`).join("")}${msg.slice(0, 2).map((p) => { const cl = cliente(p.cliente) || {}, t = compila(p.dopo.msg.t, p.id), tel = String(cl.tel || "").replace(/[^\d+]/g, "").replace(/^(?!\+|00)(3\d{8,9})$/, "39$1").replace(/^\+/, "");
      return `<div class="ass-comp"><span><b>💬 ${esc(cl.nome || "Cliente")} · ${esc(p.titolo)}</b><small>${esc(t.slice(0, 200))}${t.length > 200 ? "…" : ""}</small></span><span class="ass-vbtn">${tel ? `<a class="mini" href="https://wa.me/${esc(tel)}?text=${encodeURIComponent(t)}" target="_blank" rel="noopener" data-ass-dopoinv="${p.id}">📲 WhatsApp</a>` : ""}<button class="mini" data-ass-dopocopia="${p.id}">📋 Copia</button><button class="mini" data-ass-dopono="${p.id}">Non serve</button></span></div>`; }).join("")}<small class="ass-nota">Il messaggio lo mandi sempre tu: il tono è adattato a quello che lo studio sa del cliente.</small></div>`;
  }

  // ---------- 📝 CERVELLO DEI DOCUMENTI: al cambio di fase propone la bozza del passo dopo; se cambia una norma propone la versione aggiornata ----------
  // Regola della chat (v206): una domanda = una risposta, niente messaggi a catena. Il cervello prepara la PROPOSTA già pronta
  // (chi, cosa, perché) e tu la fai partire con un tocco; il tecnico responsabile della fase scrive la bozza.
  function proposteDocumenti() {
    const out = [], RG = registroNorme();
    PR.filter((x) => x.stato === "aperta" && !x.corso).forEach((p) => {
      if (p.docFase && !p.docFase.fatto && !p.docFase.no && p.docFase.fase === faseDi(p)) { const f = p.docFase.fase, R = FASE_RUOLI[f] || { cosa: [] };
        out.push({ p, k: "fase", tit: `Bozza per la fase «${(ctx.FASI.find((x) => x[0] === f) || [, f])[1]}»`, chi: respFase(p), testo: `📝 La pratica è passata alla fase «${(ctx.FASI.find((x) => x[0] === f) || [, f])[1]}» e il responsabile sei tu. Compiti della fase: ${R.cosa.join("; ")}.\nPrepara la bozza del primo documento che serve in questa fase, con le norme giuste e i dati del fascicolo. Se mancano dati, evidenzia i campi da completare e scrivi cosa chiedere e a chi. Se in questa fase non serve nessun documento, scrivi solo il prossimo passo concreto.` }); }
      if (!RG) return;
      const M = msgsDi(p.id);
      for (let i = M.length - 1; i >= 0; i--) { const m = M[i]; if (!m.doc || m.st !== "inviato" || m.autoAgg) continue;
        const cam = normeCitate(m.t).map((x) => RG.norme[kNorma(x.k)]).filter((R) => R && R.ultima && Date.parse(R.ultima.d) > (m.ed || m.d || 0)); if (!cam.length) continue;
        out.push({ p, k: "norma", i, tit: `Versione aggiornata di «${titoloDoc(m)}»`, chi: m.fig || p.fig, cam, testo: `⚖️ Il documento «${titoloDoc(m)}» è già stato consegnato ma cita norme cambiate dopo (${cam.map((R) => (R.breve || R.k) + " il " + R.ultima.d.split("-").reverse().join("/")).join(", ")}). Preparane la versione aggiornata alle norme vigenti, completa, e in una «NOTA PER TE» elenca cosa hai cambiato.` }); break; }
    });
    return out;
  }
  function bloccoDocumenti() {
    const L = proposteDocumenti(); if (!L.length) return "";
    return `<div class="ass-pu-b"><b>📝 Documenti da preparare <small>${L.length}</small></b>${L.slice(0, 4).map((x, j) => `<div class="ass-comp"><span><b>${esc(x.tit)}</b><small>📁 ${esc(x.p.titolo)} · lo prepara ${esc(nomeFig(x.chi))}</small></span><span class="ass-vbtn"><button class="mini ass-si" data-ass-docprep="${x.p.id}|${x.k}|${x.i ?? ""}">✍️ Prepara</button><button class="mini" data-ass-docno="${x.p.id}|${x.k}|${x.i ?? ""}">Non serve</button></span></div>`).join("")}<small class="ass-nota">Il cervello dei documenti li ha trovati da solo; con un tocco il tecnico giusto scrive la bozza nella chat della pratica.</small></div>`;
  }
  function cervelloDocumenti() { const n = proposteDocumenti().length, S = get("ass_squadra", {}); if (n && ((S.ultimi || {}).documenti || {}).n !== n) { squadraLog("documenti", `${n} document${n === 1 ? "o" : "i"} da preparare proposti (cambio di fase o norma cambiata)`); const S2 = get("ass_squadra", {}); S2.ultimi.documenti.n = n; put("ass_squadra", S2); } return n; }

  // ---------- 🧠 CERVELLO CAPO: decide chi lavora e quando (le richieste gratuite sono poche) e tiene il diario della squadra ----------
  const SQUADRA = [
    ["notizie", "📰", "Notizie", "GitHub, ogni ora, sempre", "Legge tutte le fonti e le Gazzette."],
    ["bufale", "🛡️", "Anti-bufala", "GitHub, sempre", "Scarta pesci d'aprile, smentite e toni sensazionali prima che arrivino ai tecnici."],
    ["smistatore", "📬", "Smistatore", "Cloudflare, ogni ora, anche ad app chiusa", "Collega subito le notizie nuove alle pratiche e fa lavorare il tecnico su quella pratica."],
    ["norme", "⚖️", "Norme con la data", "Cloudflare, anche ad app chiusa", "Se cambia una norma citata in una pratica dopo la sua apertura, avvisa subito e lo segna con la data."],
    ["stratega", "🧭", "Stratega", "Cloudflare, anche ad app chiusa", "Per ogni pratica 2-3 strade confrontate (più veloce, più economica, che rende di più) con bonus abbinati e un consiglio."],
    ["comuni", "🏛️", "Comuni", "Cloudflare, anche ad app chiusa", "Regolamento edilizio, piano, sportello e oneri di ogni comune dei clienti, verificati sul web."],
    ["checklist", "📋", "Checklist", "Cloudflare, anche ad app chiusa", "I requisiti di ogni pratica con norma e articolo; si rifà quando una norma cambia."],
    ["funzionario", "🧑‍⚖️", "Funzionario", "Cloudflare, anche ad app chiusa", "Prima che una pratica parta fa l'istruttoria come il funzionario più severo dell'ente: trova ogni motivo per bocciarla o chiedere integrazioni, con il rimedio."],
    ["fasi", "🚦", "Fasi", "telefono (servono i dati veri)", "Ogni fase della pratica ha il suo responsabile e i suoi compiti."],
    ["dopo", "🤝", "Dopo la pratica", "telefono (servono nome e numero del cliente)", "Scadenze dopo la chiusura e un messaggio umano al cliente, col tono giusto."],
    ["documenti", "📝", "Documenti", "telefono (scrive nella chat della pratica)", "Trova da solo le bozze da fare al cambio di fase e i documenti da aggiornare quando cambia una norma: un tocco e il tecnico giusto le scrive."],
  ];

  function squadraLog(chi, t, err) {
    const S = get("ass_squadra", {}); S.ultimi = S.ultimi || {}; S.ultimi[chi] = { d: Date.now(), t, err: !!err };
    S.log = [{ d: Date.now(), chi, t, err: !!err }, ...(S.log || [])].slice(0, 40); put("ass_squadra", S);
  }
  async function cervelloCapo(forza) {
    if (A.capoSq || (!forza && (A.attesa || document.hidden))) return;
    const S = get("ass_squadra", {}), giorno = ymd(new Date()); if (!forza && Date.now() - (S.giro || 0) < 6 * 36e5) return;
    A.capoSq = true; aggiorna();
    try {
      const B = S.giorno === giorno ? Object.assign({}, S.budget || {}) : {}; // richieste all'IA usate oggi da ogni cervello
      const usa = (k, max) => { if ((B[k] || 0) >= max && !forza) return false; B[k] = (B[k] || 0) + 1; return true; };
      // senza IA: subito, gratis
      const nNorme = cervelloNorme(); if (nNorme) squadraLog("norme", `${nNorme} cambi di norme segnati nelle pratiche con la data`);
      const nDopo = cervelloDopo(); if (nDopo) squadraLog("dopo", `${nDopo} pratiche chiuse seguite: scadenze dopo la chiusura preparate`);
      const nDub = (state.news || []).filter((n) => Date.now() - Date.parse(n.pubblicata || n.visto) < 7 * 864e5 && dubbia(n)).length;
      squadraLog("bufale", nDub ? `${nDub} notizie dubbie negli ultimi 7 giorni: restano fuori dalle pratiche` : "Nessuna notizia dubbia negli ultimi 7 giorni");
      // con l'IA: il capo decide l'ordine (prima le pratiche urgenti) e quanto può fare ognuno oggi
      cervelloDocumenti();
      // ☁️ con l'ufficio H24 acceso, stratega, comuni e checklist lavorano su Cloudflare anche ad app chiusa: il telefono non li ripete
      const h24 = h24Attivo() && !forza;
      if (haIA()) {
        const daRifare = PR.filter((p) => p.stato === "aperta" && !p.corso && (!p.ckn || p.ckn.vecchia) && (msgsDi(p.id).length || (p.fatti || []).length)).sort((a, b) => (a.prio || 2) - (b.prio || 2) || !!b.ckn - !!a.ckn)[0];
        if (!h24 && daRifare && usa("checklist", 2)) await cervelloChecklist(daRifare.id, false);
        const daStudiare = PR.filter((p) => p.stato === "aperta" && !p.corso && (msgsDi(p.id).length || (p.fatti || []).length) && Date.now() - ((p.strat || {}).d || 0) > 4 * 864e5).sort((a, b) => (a.prio || 2) - (b.prio || 2) || ((a.strat || {}).d || 0) - ((b.strat || {}).d || 0))[0];
        if (!h24 && daStudiare && usa("stratega", 2)) await cervelloStratega(daStudiare.id, false);
        const daIstruire = PR.filter(funzServe).sort((a, b) => (b.funzPresto ? 1 : 0) - (a.funzPresto ? 1 : 0) || (a.prio || 2) - (b.prio || 2) || ((a.funz || {}).d || 0) - ((b.funz || {}).d || 0))[0];
        if (!h24 && daIstruire && usa("funzionario", 3)) await cervelloFunzionario(daIstruire.id, false);
        if (!h24 && usa("comuni", 1) && !(await cervelloComuni())) B.comuni--;
        if (usa("dopo", 1) && !(await messaggioDopo())) B.dopo--;
      }
      const S2 = get("ass_squadra", {}); S2.giro = Date.now(); S2.giorno = giorno; S2.budget = B; put("ass_squadra", S2);
    } catch (e) { problema("Il cervello capo", e); } finally { A.capoSq = false; aggiorna(); }
  }
  setTimeout(() => quandoLibero(() => cervelloCapo(false).catch(() => {})), 70000);
  setInterval(() => { if (!document.hidden && !window.Leggera()) cervelloCapo(false).catch(() => {}); }, 30 * 60000);
  window.cervelloCapo = cervelloCapo; window._squadra = { controllaLavoro, rifaiSeServe, lezioniCervello, lezioniSquadra, bloccoAgenti, cervelloFunzionario, applicaFunz, funzServe, domandaFunz, estraiObiettivo, misureTraguardi, serveParere, dubbia, cervelloStratega, applicaStrat, applicaComune, applicaCkn, cambiateDopo, cervelloNorme, cervelloComuni, cervelloChecklist, cervelloDopo, messaggioDopo, cervelloDocumenti, proposteDocumenti, respFase, istrSquadra: (p) => istrSquadra(p) };
  function istrSquadra(p) { return p ? istrObiettivoPratica(p) + istrDate(p) + istrComune(p) + istrFase(p) + istrCkn(p) + istrStrat(p) + istrFunz(p) : ""; }
  // ---------- v213: idee dai progetti di agenti più usati (GitHub, GitLab…): 🔁 «rifai finché è giusto» (Ralph loop), 📋 lavagna comune,
  // 🧱 lavori a tappe, 📚 lezioni dagli errori, 🛡️ guardia contro il giro a vuoto. Il grosso gira su Cloudflare (ponte); qui le stesse
  // regole per i cervelli quando lavorano sul telefono, e il pannello per vedere tutto.
  // Stesso controllo del Worker (controllaLavoro in replica/ponte-cloudflare.js): tenerli uguali.
  function controllaLavoro(tipo, j, conWeb) {
    const P = [], url = (u) => /^https?:\/\//.test(String(u || "")), nf = (x) => Array.isArray(x) && x.some((f) => f && url(f.u));
    if (!j || typeof j !== "object") return ["la risposta non è nel formato richiesto (JSON)"];
    if (tipo === "strat") {
      const S = Array.isArray(j.strade) ? j.strade : [];
      if (S.length < 2) P.push("servono almeno 2 strade davvero diverse da confrontare");
      S.slice(0, 3).forEach((x, i) => { if (!(x && (x.passi || []).length)) P.push(`la strada ${i + 1} non ha i passi concreti`); if (!(x && (x.norme || []).length)) P.push(`la strada ${i + 1} non cita la norma su cui si basa`); });
      if (!String(j.consiglio || "").trim()) P.push("manca il consiglio su quale strada conviene e perché");
      if (conWeb && !nf(j.fonti)) P.push("mancano le fonti ufficiali con il link (usa i risultati della ricerca web)");
    } else if (tipo === "ckn") {
      const L = Array.isArray(j) ? j : [];
      if (L.length < 3) P.push("troppe poche voci: servono almeno 3 requisiti");
      const sn = L.filter((v) => !v || !v.norma || !v.art).length; if (sn) P.push(`${sn} voci senza norma e articolo esatti`);
      if (conWeb && L.length && L.filter((v) => v && url(v.link)).length < Math.ceil(L.length / 2)) P.push("meno di metà delle voci ha il link ufficiale alla norma");
    } else if (tipo === "comuni") {
      if (!(j.regolamento && j.regolamento.t) && !(j.piano && j.piano.t)) P.push("mancano il regolamento edilizio e il piano urbanistico del Comune");
      if (!(j.sue && j.sue.t)) P.push("manca come si presenta la pratica allo sportello unico del Comune");
      if (conWeb && !nf(j.fonti) && ![j.regolamento, j.piano, j.sue, j.oneri].some((x) => x && url(x.u))) P.push("nessun link ufficiale del Comune");
    }
    return P.slice(0, 6);
  }
  // 📚 lezioni per i cervelli: errori già trovati dal controllo (anche su Cloudflare) + lezioni dello studio più affidabili
  function lezioniSquadra() { return get("ass_lezioni", []).filter((x) => x && x.t && fidDi(x) >= 0.5).sort((a, b) => fidDi(b) - fidDi(a) || b.d - a.d).slice(0, 8).map((x) => maschera(x.t, x.pid).slice(0, 240)); }
  function lezioniCervello(tipo) {
    const E = (((get("ass_cervelli_h24", {}).lez) || {})[tipo] || []).concat((get("ass_lez_tel", {})[tipo] || [])).filter((x, i, a) => a.indexOf(x) === i).slice(0, 6), S = lezioniSquadra();
    return (E.length ? `\n\n=== ERRORI GIÀ FATTI DA QUESTO CERVELLO (il controllo dello studio li ha trovati: non ripeterli) ===\n${E.map((x) => "- " + x).join("\n")}` : "") + (S.length ? `\n\n=== LEZIONI DELLO STUDIO (imparate dal titolare) ===\n${S.map((x) => "- " + x).join("\n")}` : "");
  }
  // 🔁 rifai finché è giusto, sul telefono: UN secondo tentativo (le richieste del telefono sono preziose; su Cloudflare fino a 3)
  async function rifaiSeServe(tipo, r, j, domanda, opz) {
    const arr = tipo === "ckn", probl = controllaLavoro(tipo, j, (r.web || []).length > 0);
    if (!probl.length) return { j, r, probl, tent: 1 };
    const g = (x) => String(x).replace(/\d+/g, "N").trim(), L = get("ass_lez_tel", {}); L[tipo] = [...probl.map(g), ...(L[tipo] || [])].filter((x, i, a) => a.indexOf(x) === i).slice(0, 6); put("ass_lez_tel", L);
    try {
      const r2 = await rispondi(`${domanda}\n\nLA TUA RISPOSTA DI PRIMA:\n${String(r.testo || "").slice(0, 4000)}\n\nIl CONTROLLO dello studio ha trovato questi problemi:\n- ${probl.join("\n- ")}\nRifai la risposta COMPLETA correggendoli, usando i risultati della ricerca web. Rispondi solo con il JSON.`, opz);
      const t = String(r2.testo || ""); let j2 = null; try { j2 = JSON.parse(arr ? t.slice(t.indexOf("["), t.lastIndexOf("]") + 1) : t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch (e) { j2 = null; }
      const p2 = j2 ? controllaLavoro(tipo, j2, (r2.web || []).length > 0) : null;
      if (j2 && p2.length < probl.length) return { j: j2, r: r2, probl: p2, tent: 2 };
      return { j, r, probl, tent: 1, peggio: true };
    } catch (e) { if (e.message === "ANNULLATO" || e.message === "CHIAVE") throw e; squadraLog(tipo === "strat" ? "stratega" : tipo === "ckn" ? "checklist" : "comuni", "🔁 Secondo tentativo non riuscito (" + String(e.message || e).slice(0, 80) + "): tengo il primo, con dubbi", true); }
    return { j, r, probl, tent: 1 };
  }
  function bloccoAgenti() {
    const W = get("ass_cervelli_h24", {}), LV = (W.lavagna || []).slice().reverse(), pz = Object.entries(W.pausa || {}).filter(([, t]) => t > Date.now()), N = { strat: "🧭 Stratega", ckn: "📋 Checklist", comuni: "🏛️ Comuni", funz: "🧑‍⚖️ Funzionario" };
    const lez = Object.entries(Object.assign({}, get("ass_lez_tel", {}), W.lez || {})).filter(([, v]) => (v || []).length), oraIt = (d) => new Date(d).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    return `<details><summary><small>📋 Lavagna dei cervelli${LV.filter((x) => !x.fatto).length ? ` · ${LV.filter((x) => !x.fatto).length} lavori in attesa` : ""}</small></summary>
      <p class="ass-nota">Quando un cervello trova qualcosa che serve a un altro, lo scrive qui e il capo glielo passa al giro dopo: notizia nuova → stratega, norma cambiata → checklist, strada nuova → funzionario, funzionario che boccia → stratega.</p>
      ${LV.length ? LV.map((x) => `<small class="ass-nota">${x.fatto ? (x.esito === "niente di nuovo" ? "⚪" : x.esito === "non riuscito" ? "🔴" : "✅") : "⏳"} ${oraIt(x.d)} · da ${esc(x.da)} a ${esc(N[x.per] || x.per)} · ${esc(x.titolo || "")}: ${esc(String(x.t || "").slice(0, 160))}</small>`).join("") : `<small class="ass-nota">Vuota per ora${h24On() ? "" : ": serve l'ufficio H24 acceso"}.</small>`}</details>
      <details><summary><small>🛡️ Controlli e lezioni${pz.length ? " · ⏸️ " + pz.length + " in pausa" : ""}</small></summary>
      <p class="ass-nota">🔁 Ogni risultato passa dal controllo dello studio (norme con l'articolo, link ufficiali, passi concreti, fonti): se manca qualcosa il cervello lo rifà sapendo cosa correggere, fino a 3 volte su Cloudflare. 🧱 Se il lavoro si interrompe a metà, riparte dalla tappa dov'era. 🛡️ Se esce lo stesso risultato di prima non ti disturba; dopo 3 errori di fila quel cervello si ferma 12 ore per non sprecare richieste.</p>
      ${W.tappa ? `<small class="ass-nota">🧱 Lavoro a metà: ${esc(N[W.tappa.lavoro] || W.tappa.lavoro)}, tappa «${esc({ web: "ricerca web", ia: "risposta", ctrl: "controllo" }[W.tappa.passo] || W.tappa.passo)}»: riparte al prossimo giro.</small>` : ""}
      ${pz.map(([k, t]) => `<small class="ass-nota">⏸️ ${esc(N[k] || k)} in pausa fino alle ${new Date(t).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })} (3 errori di fila).</small>`).join("")}
      ${lez.length ? lez.map(([k, v]) => `<small class="ass-nota">📚 <b>${esc(N[k] || k)}</b> ha imparato: ${v.slice(0, 4).map(esc).join("; ")}</small>`).join("") : `<small class="ass-nota">📚 Nessun errore da ricordare per ora.</small>`}
      ${W.no ? `<small class="ass-nota">👎 ${W.no} proposte che hai rifiutato su Telegram: i tecnici notturni non le ripropongono.</small>` : ""}</details>`;
  }
  // pannello «La squadra dei cervelli» in cima al Cervello
  function pannelloCervelli() {
    const S = get("ass_squadra", {}), U = S.ultimi || {}, h24 = get("ass_h24_stato", {}), sm = get("ass_smist_h24", {}), quando = (d) => { const m = Math.round((Date.now() - d) / 6e4); return m < 60 ? `${m} min fa` : m < 1440 ? `${Math.round(m / 60)} ore fa` : new Date(d).toLocaleDateString("it-IT", { day: "numeric", month: "short" }); };
    const riga = ([k, ic, nome, dove, cosa]) => {
      let u = U[k];
      if (k === "smistatore") u = sm.ultimo ? { d: sm.ultimo, t: sm.errore ? "Errore: " + sm.errore : `${sm.giri || 0} giri, ${sm.collegate || 0} notizie collegate alle pratiche${sm.dubbie ? ", " + sm.dubbie + " dubbie scartate" : ""}`, err: !!sm.errore } : h24On() ? null : { t: "Serve l'ufficio H24 acceso (pannello 🔑) e il codice del ponte aggiornato." };
      const W = (get("ass_cervelli_h24", {}).log || []).find((x) => ({ strat: "stratega", ckn: "checklist", comuni: "comuni", norme: "norme", funz: "funzionario" })[x.chi] === k);
      if (W && (!u || !u.d || W.d > u.d)) u = { d: W.d, t: "Ufficio H24: " + W.t, err: W.err };
      if (k === "notizie") { const n = (state.news || []).filter((x) => Date.now() - Date.parse(x.visto || x.pubblicata) < 864e5).length; u = { d: Date.parse((window.state || {}).aggiornato || "") || Date.now(), t: `${n} notizie nelle ultime 24 ore` }; }
      if (k === "fasi") { const P = PR.filter((p) => p.stato === "aperta" && !p.corso); u = { t: P.length ? P.slice(0, 3).map((p) => `${titoloAnon(p)}: ${nomeFig(respFase(p))}`).join(" · ") : "Nessuna pratica aperta" }; }
      const pall = !u ? "⚪" : u.err ? "🔴" : u.d && Date.now() - u.d < 864e5 ? "🟢" : "🟡";
      return `<div class="ass-comp"><span><b>${pall} ${ic} ${nome}</b><small>${esc(cosa)} <i>${esc(dove)}</i></small>${u && u.t ? `<small class="ass-nota">${u.d ? quando(u.d) + ": " : ""}${esc(u.t)}</small>` : ""}</span></div>`;
    };
    return `<details class="ass-pu-b ass-squadra"${A.sqAperta ? " open" : ""}><summary><b>🤖 La squadra dei cervelli</b> <small>${A.capoSq ? "il capo sta facendo il giro…" : S.giro ? "ultimo giro del capo " + quando(S.giro) : "il capo passa da solo ogni 6 ore"}</small></summary>
      <p class="ass-nota">Tanti piccoli cervelli, ognuno con un mestiere, coordinati dal 🧠 capo: decide chi lavora e quando, prima le pratiche urgenti, senza sprecare le richieste gratuite. 🟢 ha lavorato oggi · 🟡 in attesa · 🔴 problema · ⚪ spento.</p>
      ${SQUADRA.map(riga).join("")}
      ${(S.log || []).length ? `<details><summary><small>📒 Diario del capo</small></summary>${[...(S.log || []), ...(get("ass_cervelli_h24", {}).log || []).map((x) => Object.assign({}, x, { chi: ({ strat: "stratega", ckn: "checklist", funz: "funzionario" })[x.chi] || x.chi, t: "☁️ " + x.t }))].sort((a, b) => b.d - a.d).slice(0, 15).map((x) => `<small class="ass-nota">${x.err ? "🔴" : "•"} ${quando(x.d)} · ${esc((SQUADRA.find((y) => y[0] === x.chi) || [, ""])[1])} ${esc(x.t)}</small>`).join("")}</details>` : ""}
      ${bloccoAgenti()}
      <button class="mini ass-si" data-ass-capogiro${A.capoSq ? " disabled" : ""}>▶️ Fai fare un giro adesso</button></details>`;
  }
  function renderComuni() {
    const C = get("ass_comuni", {}), S = comuniDaSeguire();
    const L = [...S.entries()].map(([k, nome]) => ({ k, nome, c: C[k] }));
    return L.map(({ k, nome, c }) => `<div class="ass-cvoce"><b>🏛️ ${esc(nome)}</b>${c ? COMUNI_VOCI.map(([v, ic, tit]) => { const x = c[v]; if (Array.isArray(x)) return x.length ? `<p>${ic} <b>${tit}:</b> ${x.map(esc).join("; ")}</p>` : ""; return x && x.t ? `<p>${ic} <b>${tit}:</b> ${esc(x.t)}${x.u ? ` <a href="${esc(x.u)}" target="_blank" rel="noopener">apri</a>` : ""}</p>` : ""; }).join("") + `<small>${c.web ? "✅ verificata sul web" : "⚠️ senza verifica web"} il ${dIt(c.d)}${(c.fonti || []).length ? " · " + c.fonti.slice(0, 4).map((f) => `<a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(f.t)}</a>`).join(", ") : ""}</small>` : `<p class="ass-nota">Scheda non ancora pronta: il capo la fa preparare presto.</p>`}<button class="mini" data-ass-comagg="${esc(nome)}"${A.comIn ? " disabled" : ""}>${A.comIn === k ? "⏳ Sto cercando…" : c ? "🔄 Aggiorna" : "🔎 Prepara adesso"} (1 richiesta)</button></div>`).join("")
      + `<small class="ass-nota">I comuni seguiti sono Caserta e quelli degli immobili delle tue pratiche. I tecnici leggono la scheda del comune quando lavorano su una pratica di quel comune. Si aggiornano da sole ogni mese.</small>`;
  }
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-ass-capogiro]")) { A.sqAperta = true; cervelloCapo(true).catch(() => {}); return; }
    const ca = t.closest("[data-ass-comagg]"); if (ca) { cervelloComuni(ca.dataset.assComagg).catch(() => {}); return; }
    const sg = t.closest("[data-ass-strat]"); if (sg) { A.strErr = ""; cervelloStratega(sg.dataset.assStrat, true).catch(() => {}); return; }
    const fz = t.closest("[data-ass-funz]"); if (fz) { A.fzErr = ""; cervelloFunzionario(fz.dataset.assFunz, true).catch(() => {}); return; }
    const fr = t.closest("[data-ass-funzr]"); if (fr) { const [pid, i] = fr.dataset.assFunzr.split("|"), p = pratica(pid), r = p && p.funz && p.funz.rischi[+i]; if (r) { r.ok = !r.ok || undefined; A.trCache = null; salvaLista(); aggiorna(); } return; }
    const ob = t.closest("[data-ass-obp]"); if (ob) { A.obpEdit = ob.dataset.assObp; aggiorna(); setTimeout(() => { const x = document.getElementById("ass-obp-t"); if (x) x.focus(); }, 50); return; }
    if (t.closest("[data-ass-obpannulla]")) { A.obpEdit = null; aggiorna(); return; }
    const os = t.closest("[data-ass-obpsalva]"); if (os) { const p = pratica(os.dataset.assObpsalva), x = document.getElementById("ass-obp-t"), v = x ? x.value.trim().slice(0, 300) : ""; if (p) { if (v) p.obiettivo = { t: v, da: "titolare", d: Date.now() }; else delete p.obiettivo; salvaLista(); } A.obpEdit = null; aggiorna(); return; }
    const ck = t.closest("[data-ass-ckn]"); if (ck) { A.cknErr = ""; cervelloChecklist(ck.dataset.assCkn, true).catch(() => {}); return; }
    const cv = t.closest("[data-ass-cknv]"); if (cv && !t.closest("a")) { const [pid, i] = cv.dataset.assCknv.split("|"), p = pratica(pid), v = p && p.ckn && p.ckn.voci[+i]; if (v) { v.ok = !v.ok || undefined; salvaLista(); aggiorna(); } return; }
    const dk = t.closest("[data-ass-dopook]"); if (dk) { const [pid, cosa] = dk.dataset.assDopook.split("|"), p = pratica(pid); if (p && p.dopo) { (p.dopo.voci || []).forEach((v) => { if (v.t === cosa) v.ok = Date.now(); }); (p.fatti = p.fatti || []).push({ t: "Fatto dopo la chiusura: " + cosa, fig: p.fig, d: Date.now() }); salvaLista(); aggiorna(); } return; }
    const di = t.closest("[data-ass-dopoinv]"); if (di) { const p = pratica(di.dataset.assDopoinv); if (p && p.dopo && p.dopo.msg) { p.dopo.msg.inviato = Date.now(); (p.fatti = p.fatti || []).push({ t: "Mandato al cliente il messaggio di un mese dopo la chiusura", fig: p.fig, d: Date.now() }); salvaLista(); setTimeout(aggiorna, 500); } return; }
    const dc = t.closest("[data-ass-dopocopia]"); if (dc) { const p = pratica(dc.dataset.assDopocopia); if (p && p.dopo && p.dopo.msg) { navigator.clipboard && navigator.clipboard.writeText(compila(p.dopo.msg.t, p.id)).catch(() => {}); dc.textContent = "Copiato ✓"; } return; }
    const dp = t.closest("[data-ass-docprep], [data-ass-docno]"); if (dp) { const no = !!dp.dataset.assDocno, [pid, k, i] = (dp.dataset.assDocprep || dp.dataset.assDocno).split("|"), x = proposteDocumenti().find((y) => y.p.id === pid && y.k === k && String(y.i ?? "") === i); if (!x) return;
      if (k === "fase") { if (no) x.p.docFase.no = Date.now(); else x.p.docFase.fatto = Date.now(); } else { const M = msgsDi(pid); M[+i].autoAgg = Date.now(); put("ass_p_" + pid, M); }
      salvaLista(); if (!no) { if (k === "norma") { x.p.notaNorme = x.cam.map((R) => `${R.breve || R.k}: ultima modifica il ${R.ultima.d} con ${R.ultima.atto}`).join("\n").slice(0, 1500); salvaLista(); } A.aperta = pid; A.ptab = "chat"; invia(x.testo, { pid, fig: x.chi }); } aggiorna(); return; }
    const dn = t.closest("[data-ass-dopono]"); if (dn) { const p = pratica(dn.dataset.assDopono); if (p && p.dopo && p.dopo.msg) { p.dopo.msg.no = Date.now(); salvaLista(); aggiorna(); } return; }
  });
  // ==================== fine SQUADRA DEI CERVELLI ====================
  setInterval(() => { if (!document.hidden && !window.Leggera()) vantaggiGiorno().catch((e) => problema("Vantaggi del giorno", e)); }, 20 * 60000);
  function pannelloVantaggi(p) {
    const vt = p.vant || {}, V = vt.voci || [], inCorso = (A.vtIn || {})[p.id];
    const quando = vt.t ? new Date(vt.t).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
    let h = `<div class="ass-docs ass-vant"><b>💰 Vantaggi per questa pratica</b><p class="ass-nota">Bonus, detrazioni, contributi, agevolazioni, sconti, offerte e procedure più convenienti che si possono sfruttare per questo cliente. ${vt.t ? `Aggiornata il ${quando}${vt.web ? " · ✅ verificata sul web" : " · ⚠️ senza verifica sul web: ricontrolla le fonti (metti la chiave Tavily o Jina nel pannello 🔑)"}${vt.ctrl ? ` · 🔍 doppio controllo di ${esc(vt.ctrl.mod || "una seconda IA")}` : ""}.` : "Non ancora cercati."} L'app la ricontrolla da sola e ti avvisa quando esce qualcosa di nuovo.</p>`;
    h += `<button class="mini ass-si" data-ass-vtcerca${inCorso ? " disabled" : ""}>${inCorso ? "⏳ Sto cercando (verifico sul web)…" : vt.t ? "🔄 Ricontrolla adesso" : "🔎 Cerca i vantaggi adesso"}</button>`;
    if (A.vtErr) h += `<p class="ass-err">${esc(A.vtErr)}</p>`;
    if (vt.t && !V.length) h += `<p>Per ora non ho trovato vantaggi sicuri per questa pratica. Ricontrollo ogni giorno.</p>`;
    h += V.map((v, i) => `<div class="ass-vt${v.nuovo ? " vt-nuovo" : ""}"><div class="ass-vt-t">${VT_TIPI[v.tipo] || "💡"} <b>${esc(v.tit)}</b>${v.nuovo ? ' <span class="ass-vt-new">NUOVO</span>' : ""}${v.quanto ? `<span class="ass-vt-q">${esc(v.quanto)}</span>` : ""}</div>${v.ctrl === "ok" ? `<p class="ass-ctrl ok"><small>✅ confermato dal doppio controllo</small></p>` : v.ctrl === "dubbio" ? `<p class="ass-ctrl dubbio"><small>⚠️ <b>Da verificare:</b> ${esc(v.ctrlN || "la seconda IA non è d'accordo")}</small></p>` : ""}
      ${v.perche ? `<p>${esc(v.perche)}</p>` : ""}${v.come ? `<p><small>👉 ${esc(v.come)}</small></p>` : ""}${v.scad ? `<p><small>⏰ Scadenza: <b>${esc(v.scad)}</b></small></p>` : ""}${v.serve ? `<p><small>❓ Da chiedere al cliente: ${esc(v.serve)}</small></p>` : ""}
      <div class="ass-vbtn">${v.link ? `<a class="mini" href="${esc(v.link)}" target="_blank" rel="noopener">🔗 ${esc(v.fonte || "Fonte")}</a>` : v.fonte ? `<small>${esc(v.fonte)}</small>` : ""}<button class="mini" data-ass-vtchat="${i}">💬 Approfondisci</button><button class="mini" data-ass-vtno="${i}">✖ Non interessa</button></div></div>`).join("");
    if ((vt.fonti || []).length) h += `<details><summary>🌐 Fonti consultate${vt.t ? " · verificate il " + new Date(vt.t).toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" }) : ""}</summary>${vt.fonti.map((f) => `<a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(f.t || f.u)}</a>`).join("<br>")}</details>`;
    return h + "</div>";
  }
  setTimeout(() => { if (!window.Leggera() && (state.news || []).length) smistamento(false).catch((e) => problema("Smistamento delle novità sulle pratiche", e)); }, 25000);
  setInterval(() => { if (!document.hidden && !window.Leggera() && (state.news || []).length) smistamento(false).catch((e) => problema("Smistamento delle novità sulle pratiche", e)); }, 30 * 60000);
  window._smistamento = smistamento;
  window._avvisoNovita = avvisoNovita;
  function pannelloOpp(p) {
    const L = oppPer(p); if (!L.length) return "";
    const dt = (n) => new Date(Date.parse(n.pubblicata || n.visto)).toLocaleDateString("it-IT", { day: "numeric", month: "short" });
    return `<div class="ass-opp"><b>💡 ${L.length === 1 ? "Una novità che può servire" : "Novità che possono servire"} a questa pratica</b>${L.map(({ n, com, scad, euro }) => `<div class="ass-opp-i"><a href="${esc(n.link)}" target="_blank" rel="noopener">${esc(n.titolo)}</a><small>${esc(n.fonte_nome || "")} · ${dt(n)}${n.normativa ? " · normativa" : ""} · in comune con la pratica: ${(com || []).map(esc).join(", ")}${scad ? ` · ⏰ ${esc(scad.c)} ${esc(scad.d.split("-").reverse().join("/"))}` : ""}${euro ? ` · 💶 ${esc(euro)}` : ""}</small><span class="ass-kbtn">${((p.opp || {}).avvisati || []).includes(n.id) ? `<small>📣 commentata in chat</small>` : `<button class="mini ass-si" data-ass-oppchiedi="${p.id}|${n.id}">📣 Commentala ora</button>`}<button class="mini" data-ass-oppno="${p.id}|${n.id}">Non serve</button></span></div>`).join("")}</div>`;
  }
  // 🔔 avvisi ad app chiusa (ntfy) + calendario delle scadenze + avvisi dei tecnici in chat
  let CFGA = null;
  function pannelloAvvisi() {
    if (!CFGA) { CFGA = {}; fetch("data/catasto/config.json").then((r) => r.json()).then((j) => { CFGA = j; aggiorna(); }).catch(() => {}); }
    const tp = CFGA.topic_avvisi || "", ics = new URL("data/scadenze.ics", location.href).href.replace(/^https?:/, "webcal:");
    return `<div class="ass-nuova"><div class="ass-fald-top"><b>Avvisi e agenti</b><button class="mini" data-ass-avvisi>Chiudi</button></div>
      <p class="ass-nota">Come arrivano gli avvisi (scelta tua): <b>scadenze e agenda</b> come notifiche dell'app sul telefono; <b>urgenti</b> e il <b>riepilogo del mattino con le notizie</b> su Telegram, anche ad app chiusa; dalle 22 alle 7 silenzio. Gli avvisi dei tecnici (soluzioni migliori, vantaggi nuovi per i clienti) usano gli stessi canali e non contengono mai il nome del cliente.</p>
      <div class="ass-comp"><span><b>Centro notifiche</b><small>Scegli cosa arriva, dove e a che ora. ${window.Notifiche && window.Notifiche.cfg().ntfy ? "ntfy è riacceso come riserva: le istruzioni sono nel Centro notifiche." : "ntfy è spento (si può riaccendere come riserva)."}</small></span><button class="mini ass-si" data-notifiche>Apri</button></div>
      <div class="ass-comp"><span><b>Scadenze nel calendario</b><small>Le scadenze trovate negli articoli compaiono da sole in Google Calendar.</small></span><a class="mini" href="https://calendar.google.com/calendar/r?cid=${encodeURIComponent(ics)}" target="_blank" rel="noopener">Aggiungi</a></div>
      ${window.Locale ? pannelloLocale() : ""}
      <label class="ass-chk"><input type="checkbox" data-ass-avvchat${get("ass_avvisi", "si") === "si" ? " checked" : ""}> 📣 Il tecnico della pratica avvisa da solo in chat quando esce una novità che la riguarda (verificata sul web, max 2 al giorno per pratica)</label></div>`;
  }
  // 📱 v229 IA SUL TELEFONO: catalogo dei modelli, prova di velocità, spazio, batteria e modalità riservata (idee della chat ChatGPT dell'11/12)
  function pannelloLocale() {
    const L = window.Locale, B = L.banco(), sc = L.scelto(), inM = A.locMem || {}, gb = (mb) => (mb / 1024).toFixed(1).replace(".", ",");
    if (!A.locMemChiesta && L.webgpu()) { A.locMemChiesta = true; L.inMemoria().then((m) => { A.locMem = m; aggiorna(); }).catch(() => {}); L.spazio().then((x) => { A.locSpazio = x; aggiorna(); }).catch(() => {}); L.batteria().then((b) => { A.locBat = b; }).catch(() => {}); }
    const sp = A.locSpazio, bat = A.locBat;
    const riga = (x) => { const b = B[x.id], att = x.id === sc, st = A["locm_" + x.id];
      return `<div class="ass-comp ass-locmod${att ? " on" : ""}"><span><b>${esc(x.nome)}${att ? " · in uso" : ""}</b><small>${esc(x.nota)} Serve ${gb(x.mb)} GB di memoria grafica.${inM[x.id] ? " ✅ Già nel telefono." : ""}</small>${b ? `<small class="ass-locb">⏱️ Parte in ${String(b.avvio).replace(".", ",")} s · prima parola in ${String(b.primo).replace(".", ",")} s · <b>${String(b.tps).replace(".", ",")} parole/s</b></small>` : ""}${st ? `<small class="ass-locb">${esc(st)}</small>` : ""}</span>
        <span class="ass-vbtn">${att ? "" : `<button class="mini" data-ass-locusa="${esc(x.id)}">Usa</button>`}<button class="mini" data-ass-locvel="${esc(x.id)}">⏱️ Prova</button>${inM[x.id] ? `<button class="mini" data-ass-locvia="${esc(x.id)}">🗑️</button>` : ""}</span></div>`; };
    const vel = Object.entries(B).sort((a, b) => b[1].tps - a[1].tps)[0];
    return `<div class="ass-whisper"><b>📱 IA sul telefono (gratis, anche senza rete)</b>
      <p class="ass-nota">Gira sulla scheda grafica del telefono: niente limiti di richieste e i dati non escono mai. Ogni modello si scarica una volta (col Wi-Fi) e resta nel telefono. Tocca <b>⏱️ Prova</b> per misurare la velocità vera sul tuo S25 Ultra e scegliere il migliore.</p>
      <div class="ass-comp"><span><b>🧠 Modelli, modalità e ordine delle IA</b><small>Si gestiscono in un punto solo: il Gestore IA (modelli scaricati e attivi, modalità Internet/Locale/Senza restrizioni, modalità riservata, staffetta, spazio).</small></span><button class="mini on" data-ass-gestore>Apri il Gestore IA</button></div>
      ${L.pronta && L.pronta() ? `<button class="mini" data-ass-locprova>🧪 Fai una domanda di prova</button><p class="ass-nota" id="ass-locprova">${esc(A.locProva || "")}</p>` : ""}
      ${["emb", "chat"].map((k) => `<div class="ass-comp"><span><b>${esc(L.M[k].nome)}</b><small>${esc(A["loc_" + k] || L.stato(k) || (k === "emb" ? "Capisce meglio quali novità toccano le tue pratiche." : "Risposte brevi quando non c'è rete, per telefoni senza scheda grafica."))}</small></span><button class="mini ass-si" data-ass-locprep="${k}">⬇️ Scarica</button></div>`).join("")}
      <small class="ass-nota">Le risposte tecniche importanti restano alle IA online con la verifica sul web; quella del telefono serve per bozze, ragionamenti, dati riservati e quando manca la rete.</small></div>`;
  }
  // ⚖️ agente norme: ricontrolla i documenti già consegnati
  function agenteNorme() {
    const RG = registroNorme(); if (!RG) return "";
    const out = [];
    PR.filter((p) => p.stato === "aperta").forEach((p) => msgsDi(p.id).forEach((m, i) => {
      if (!m.doc || m.st !== "inviato") return;
      const quando = m.ed || m.d || 0;
      normeCitate(m.t).forEach((x) => { const R = RG.norme[kNorma(x.k)]; if (R && R.ultima && Date.parse(R.ultima.d) > quando && !(m.normeViste || []).includes(R.k + R.ultima.d)) out.push({ p, i, m, x, R }); });
    }));
    if (!out.length) return "";
    return `<div class="ass-opp"><b>⚖️ Agente norme: documenti già consegnati da ricontrollare</b>${out.slice(0, 5).map((o) => `<div class="ass-opp-i"><span><b>${esc(o.m.doc === true ? (o.m.az || "Documento") : o.m.doc)}</b> · 📁 ${esc(o.p.titolo)}<small>cita ${esc(o.x.k)}, modificata il ${esc(o.R.ultima.d.split("-").reverse().join("/"))} con ${esc(o.R.ultima.atto)}${(o.R.ultima.art || []).length ? " (" + esc(o.R.ultima.art.slice(0, 5).join(", ")) + ")" : ""}</small></span><span class="ass-kbtn"><button class="mini ass-si" data-ass-vaip="${o.p.id}">Apri</button><button class="mini" data-ass-normevisto="${o.p.id}|${o.i}|${esc(o.R.k + o.R.ultima.d)}">Visto</button></span></div>`).join("")}</div>`;
  }
  function caffe() {
    const C = get("ass_caffe", {}); if (!C.righe || !C.righe.length || C.giorno !== new Date().toISOString().slice(0, 10) || get("ass_caffe_letto", "") === C.giorno) return "";
    return `<div class="ass-opp ass-caffe"><b>☕ Riunione del mattino</b>${C.righe.map((x) => { const a = FIGURE.find((f) => f.id === x.da) || {}, b = FIGURE.find((f) => f.id === x.a) || {}; return `<div class="ass-opp-i"><span>${a.ic || ""} <b>${esc(a.nome || "")}</b> → ${b.ic || ""} ${esc(b.nome || "")}: ${esc(x.t)}${x.link ? ` <a href="${esc(x.link)}" target="_blank" rel="noopener">fonte</a>` : ""}</span></div>`; }).join("")}<small class="ass-nota">Stanotte ognuno ha studiato le novità (verificate sul web) e stamattina se le sono passate: ora le sanno tutti e le useranno nelle pratiche.</small><button class="mini" data-ass-caffeok>Ok, letto</button></div>`;
  }
  function oppStudio() {
    const R = PR.filter((p) => p.stato === "aperta" && !p.corso).map((p) => ({ p, L: oppPer(p) })).filter((x) => x.L.length);
    if (!R.length) return "";
    return `<div class="ass-opp"><b>💡 Novità per le tue pratiche</b>${R.slice(0, 5).map(({ p, L }) => `<button class="ass-comp ass-comp-b" data-ass-vaip="${p.id}"><span><b>${esc(L[0].n.titolo)}</b><small>📁 ${esc(p.titolo)}${L.length > 1 ? ` · e altre ${L.length - 1}` : ""}</small></span></button>`).join("")}<small class="ass-nota">Trovate confrontando le notizie recenti con i dati e la chat di ogni pratica. Apri la pratica per chiedere allo studio se conviene.</small></div>`;
  }

  return { istrTraguardi, pannelloTraguardi, bloccoDopo, bloccoDocumenti, squadraLog, istrSquadra, lezioniSquadra, lezioniCervello, rifaiSeServe, pannelloCervelli, renderComuni, pannelloVantaggi, pannelloAvvisi, agenteNorme, caffe };
};
