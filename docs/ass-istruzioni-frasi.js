/* Pezzo staccato: ass-istruzioni-frasi.js
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssIstruzioniFrasi = (ctx) => {
  const { FIGURE, FONTI, K, get, put, A, libere, punteggio, punteggioPer, storiaEsami, registraEsame, esameDovuto, esameSeScaduto, andamento, haIA, nuovoId, PR, salvaLista, msgsDi, pratica, tx, addDoc, delDoc, caricaDocs, b64, STRUMENTI, AZIONI, CL, salvaClienti, cliente, tecnico, residenza, compila, oggi, parole, scaldaNotizie, normQ, fidDi, nTit, modelli, ponte, segnaCF, chiama, rispondi, jsonDa, normTag, jsonOk, md, ESAME_M, settoreDi, MOD, azzeraSez, eur, contiPratica, PAROLE, smista, aggiorna, NON_DOC, STATI_DOC, catDa, titoloDoc, prodotti, checklistDoc, caricaPdfLib, pulisciWA, testoInPdf, problema, risolto, sisCtrl, doppioControllo, ctrlHtml, livelloDa, notificaLivello, scadeEntro, eDoc, invia, puoFig, modelloTTS, domaniNove, pulisciAudio, vaiUltimo, annota, maschera, giaImparata, quandoLibero, nomeFig, normN, ricordaRichiesta, leggiFaldoneUno, consegnaDocx, exifInfo, intestaDocx, sopr, urlDoc } = ctx;
  // ---------- ✍️ istruzioni personali del titolare, per professionista e per tutto lo Studio ----------
  const istrPers = () => get("ass_istrpers", {});
  const istrPersDi = (f) => { const I = istrPers(), a = (I._studio || "").trim(), b = (I[f.id] || "").trim(); return a || b ? `\n\n=== ISTRUZIONI DEL TITOLARE DELLO STUDIO (seguile sempre, salvo che violino le regole professionali) ===${a ? "\nPer tutto lo studio: " + a : ""}${b ? "\nPer te: " + b : ""}` : ""; };
  // ---------- ⏱️ tempo dedicato alla pratica ----------
  const minTempo = (p) => { const T = p.tempo || {}; return Math.round(((T.ms || 0) + (T.on ? Date.now() - T.on : 0)) / 60000); };
  const fmtMin = (m) => m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min` : `${m} min`;
  function avviaFerma(p) { const T = (p.tempo = p.tempo || { ms: 0, s: [] }); if (T.on) { const d = Date.now() - T.on; T.ms = (T.ms || 0) + d; (T.s = T.s || []).push({ i: T.on, d }); T.s = T.s.slice(-200); T.on = null; } else { PR.forEach((q) => { if (q !== p && q.tempo && q.tempo.on) avviaFerma(q); }); T.on = Date.now(); } salvaLista(); }
  // ---------- ⚖️ controllo conflitti: il cliente compare in altre pratiche (come controparte o altro)? ----------
  function conflitti(p) {
    const c = cliente(p.cliente); if (!c || !c.nome || normN(c.nome).length < 6) return [];
    const nm = normN(c.nome), parti = nm.split(" ").filter((w) => w.length > 2), inv = parti.slice().reverse().join(" "), out = [];
    PR.forEach((q) => { if (q.id === p.id || q.cliente === p.cliente) return;
      const testo = normN([q.titolo, q.note, (q.fatti || []).map((x) => x.t).join(" "), JSON.stringify(q.moduli || {}), msgsDi(q.id).filter((m) => m.r === "u").map((m) => m.t).join(" ")].join(" "));
      if (testo.includes(nm) || (parti.length > 1 && testo.includes(inv))) out.push({ pid: q.id, titolo: q.titolo, di: (cliente(q.cliente) || {}).nome || "" }); });
    return out.slice(0, 5);
  }

  // ---------- 🔎 RICERCA UNICA in tutto lo Studio (solo sul telefono: niente viene inviato) ----------
  A._tuttiDocs = null; let caricoDocs = false;
  async function caricaTuttiDocs() { if (caricoDocs) return; caricoDocs = true; try { A._tuttiDocs = ((await tx("readonly", (st) => st.getAll())) || []).map((d) => ({ id: d.id, pid: d.pid, nome: d.nome, cat: d.cat, sw: d.sw, mime: d.mime })); } catch (e) { A._tuttiDocs = []; } caricoDocs = false; aggiorna(); if (window.__rifaiCercaNotizie) window.__rifaiCercaNotizie(); }
  const nQ = (t) => normQ(t).replace(/\s+/g, " ");
  function estratto(testo, parole) { const t = String(testo || "").replace(/\s+/g, " "), n = nQ(t); let i = -1; for (const w of parole) { const k = n.indexOf(w); if (k >= 0 && (i < 0 || k < i)) i = k; } const a = Math.max(0, i - 50), pezzo = (a ? "…" : "") + t.slice(a, a + 150) + (t.length > a + 150 ? "…" : ""); let h = esc(pezzo); parole.forEach((w) => { if (w.length < 2) return; const rx = new RegExp("(" + w.split("").map((ch) => ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\u0300-\\u036f]?") + ")", "ig"); h = h.replace(rx, "<mark>$1</mark>"); }); return h; }
  function cercaStudio(q) {
    const parole = nQ(q).split(" ").filter((w) => w.length >= 2); if (!parole.length) return [];
    const ok = (t) => { const n = nQ(t); return parole.every((w) => n.includes(w)); }, R = [];
    const aggiungi = (gruppo, ic, titolo, sotto, testo, key, d) => R.push({ gruppo, ic, titolo, sotto, html: estratto(testo, parole), key, d: d || 0 });
    CL.forEach((c) => { const t = [c.nome, c.cf, c.piva, c.tel, c.email, c.pec, residenza(c), c.note, (c.profilo || []).map((x) => x.t).join(" ")].filter(Boolean).join(" · "); if (ok(t)) aggiungi("Clienti", "👤", c.nome || "Cliente", `${PR.filter((p) => p.cliente === c.id).length} pratiche`, t, "cli:" + c.id); });
    PR.forEach((p) => { const cl = cliente(p.cliente), im = p.imm || {}, f = FIGURE.find((x) => x.id === p.fig) || {};
      const t = [p.titolo, cl && cl.nome, im.indirizzo, im.comune, im.foglio && "foglio " + im.foglio, im.particella && "particella " + im.particella, p.note, (p.fatti || []).map((x) => x.t).join(" · "), (p.compiti || []).map((x) => x.t).join(" · "), (p.decisioni || []).map((x) => x.t + (x.scelta ? " " + x.scelta : "")).join(" · ")].filter(Boolean).join(" · ");
      if (ok(t)) aggiungi("Pratiche", f.ic || "📁", p.titolo, `${p.stato === "aperta" ? "in corso" : "archiviata"}${cl ? " · " + cl.nome : ""}`, t, "pr:" + p.id, p.agg);
      msgsDi(p.id).forEach((m, i) => { if (m.r === "v" || !m.t || typeof m.t !== "string") return; const d = m.d || 0;
        if (eDoc(m)) { if (ok(titoloDoc(m) + " " + m.t)) aggiungi("Elaborati", "📄", titoloDoc(m).replace(/^\S+\s/, ""), `${p.titolo} · ${STATI_DOC[m.st || "bozza"]}`, m.t, `el:${p.id}:${i}`, d); }
        else if (ok(m.t)) aggiungi("Conversazioni", m.r === "u" ? "🙋" : (FIGURE.find((x) => x.id === m.fig) || {}).ic || "💬", m.r === "u" ? "Tu" : nomeFig(m.fig || p.fig), p.titolo, m.t, `msg:${p.id}:${i}`, d); }); });
    (A._tuttiDocs || []).forEach((d) => { const p = pratica(d.pid); if (!p) return; const t = [d.nome, d.cat, d.sw].filter(Boolean).join(" · "); if (ok(t)) aggiungi("File nel faldone", /pdf/.test(d.mime) ? "📕" : /^image/.test(d.mime) ? "🖼️" : "🧰", d.nome, `${p.titolo}${d.cat ? " · " + d.cat : ""}`, t, `file:${p.id}:${d.id}`); });
    get("ass_appreso", []).forEach((x) => { if (ok(x.t + " " + (x.fonte || "") + " " + (x.arg || ""))) aggiungi("Quello che hai studiato", "🧠", x.arg || "Studio", x.fonte || "", x.t, "pr:" + x.pid, x.d); });
    get("ass_lezioni", []).forEach((x) => { if (ok(x.t)) aggiungi("Esperienza dello Studio", "📚", "Lezione imparata", (pratica(x.pid) || {}).titolo || "", x.t, x.pid ? "pr:" + x.pid : "", x.d); });
    const ord = ["Clienti", "Pratiche", "Elaborati", "File nel faldone", "Conversazioni", "Quello che hai studiato", "Esperienza dello Studio"];
    return R.sort((a, b) => ord.indexOf(a.gruppo) - ord.indexOf(b.gruppo) || b.d - a.d);
  }
  function apriRisultato(key) {
    const [tp, a, b] = String(key || "").split(":"); if (!tp) return;
    A.acc = false; A.imparare = false; A.rubrica = false; A.calcoli = false; A.incassi = false; A.agenda = false; A.cerca = ""; A.modulo = null; A.vediDoc = null; A.stileEd = false; A.pdfMix = false; A.gate = null;
    A.bacheca = false; A.uso = false;
    if (tp === "cli") { A.aperta = null; A.rubrica = true; A.cliEdit = a; }
    else { const p = pratica(a); if (!p) return; A.homeFig = A.fig; A.aperta = p.id; A.fig = p.fig; caricaDocs(p.id);
      if (tp === "el") { A.ptab = "doc"; A.vediDoc = +b; } else if (tp === "file") { A.ptab = "doc"; } else { A.ptab = "chat"; } }
    if (window.vaiTab) window.vaiTab("studio"); aggiorna(); window.scrollTo(0, 0);
    if (tp === "msg") setTimeout(() => { const el = document.querySelector(`.ass-a[data-mi="${b}"], .ass-u[data-mi="${b}"]`) || [...document.querySelectorAll(".ass-chat > .ass-a, .ass-chat > .ass-u")][+b]; if (el) { el.scrollIntoView({ block: "center" }); el.classList.add("ass-trovato"); setTimeout(() => el.classList.remove("ass-trovato"), 2500); } }, 120);
  }
  window.cercaStudio = (q) => { if (A._tuttiDocs === null) caricaTuttiDocs(); return cercaStudio(q); };
  window.apriRisultatoStudio = apriRisultato;
  window.cercaInStudio = (q) => { A.aperta = null; A.acc = false; A.rubrica = false; A.calcoli = false; A.incassi = false; A.agenda = false; A.cerca = q; if (window.vaiTab) window.vaiTab("studio"); aggiorna(); window.scrollTo(0, 0); };
  function pannelloCerca() {
    const q = A.cerca || ""; if (nQ(q).length < 2) return "";
    if (A._tuttiDocs === null) caricaTuttiDocs();
    const R = cercaStudio(q), gruppi = {}; R.forEach((r) => (gruppi[r.gruppo] = gruppi[r.gruppo] || []).push(r));
    return `<div class="ass-cerca-ris">${R.length ? Object.entries(gruppi).map(([g, L]) => `<div class="ass-cr-g"><b>${esc(g)} <small>${L.length}</small></b>${L.slice(0, A.cercaTutti === g ? 60 : 6).map((r) => `<button class="ass-cr" data-ass-ris="${esc(r.key)}"><span class="ass-cr-ic">${r.ic}</span><span><b>${esc(r.titolo)}</b>${r.sotto ? `<small>${esc(r.sotto)}</small>` : ""}<em>${r.html}</em></span></button>`).join("")}${L.length > 6 && A.cercaTutti !== g ? `<button class="mini" data-ass-crtutti="${esc(g)}">Mostra tutti (${L.length})</button>` : ""}</div>`).join("") : `<p class="ass-nota">Nessun risultato per «${esc(q)}» in clienti, pratiche, elaborati, file e conversazioni.</p>`}<small class="ass-nota">La ricerca avviene solo sul telefono: niente viene inviato.</small></div>`;
  }

  // ---------- 💬 FRASI PRONTE per i clienti (variabili riempite dalla pratica) ----------
  const FRASI_BASE = [
    { id: "doc", t: "📄 Richiesta documenti", testo: "Gentile {nome},\nper andare avanti con la pratica «{pratica}» ci servono questi documenti:\n{mancanti}\nPuò inviarli anche come foto leggibili. Grazie,\n{tecnico}" },
    { id: "conf", t: "📅 Conferma appuntamento", testo: "Gentile {nome},\nle confermo l'appuntamento di {appuntamento} per la pratica «{pratica}». Per qualsiasi cambio mi scriva pure.\nCordiali saluti,\n{tecnico}" },
    { id: "prom", t: "⏰ Promemoria appuntamento", testo: "Gentile {nome}, le ricordo l'appuntamento di {appuntamento}. Se possibile porti con sé:\n{mancanti}\nA presto,\n{tecnico}" },
    { id: "prev", t: "💶 Invio preventivo", testo: "Gentile {nome},\nin allegato il preventivo per «{pratica}». Resto a disposizione per chiarimenti; se è d'accordo, mi basta una sua conferma scritta per iniziare.\nCordiali saluti,\n{tecnico}" },
    { id: "soll", t: "🔔 Sollecito cortese di pagamento", testo: "Gentile {nome},\nle ricordo con cortesia il saldo relativo a «{pratica}»{importo}. Se ha già provveduto, non tenga conto di questo messaggio.\nGrazie,\n{tecnico}" },
    { id: "pres", t: "📤 Pratica presentata", testo: "Gentile {nome},\nla pratica «{pratica}» è stata presentata il [data] (protocollo [numero]). Le farò sapere appena l'ente risponde.\nCordiali saluti,\n{tecnico}" },
    { id: "acc", t: "🔑 Accesso per il sopralluogo", testo: "Gentile {nome},\nper il sopralluogo in {immobile} avrei bisogno di accedere a tutti i locali, compresi cantina, sottotetto e balconi. Mi conferma che il giorno dell'appuntamento sarà presente lei o una persona di fiducia?\nGrazie,\n{tecnico}" },
    { id: "fine", t: "🙏 Pratica conclusa", testo: "Gentile {nome},\nla pratica «{pratica}» è conclusa: le invio la documentazione finale. Grazie per la fiducia.\nUn cordiale saluto,\n{tecnico}" },
  ];
  const frasiTutte = () => [...FRASI_BASE, ...get("ass_frasi", []).map((x, k) => ({ ...x, id: "u" + k, mia: true }))];
  function riempiFrase(testo, p) {
    const cl = cliente(p.cliente) || {}, t = tecnico(), im = p.imm || {}, man = checklistDoc(p).filter((c) => c.st === "manca").map((c) => "- " + c.t), app = (p.compiti || []).filter((c) => c.app && !c.ok && c.d).sort((a, b) => (a.d + (a.h || "")).localeCompare(b.d + (b.h || "")))[0];
    const st = get("ass_stile", {}) || {}, k = typeof contiPratica === "function" ? contiPratica(p) : null;
    return String(testo).replace(/\{nome\}/g, cl.nome || "cliente").replace(/\{pratica\}/g, p.titolo).replace(/\{tecnico\}/g, [t.titolo, t.nome].filter(Boolean).join(" ") || st.nome || "lo Studio")
      .replace(/\{mancanti\}/g, man.length ? man.slice(0, 8).join("\n") : "- [documenti da indicare]").replace(/\{immobile\}/g, [im.indirizzo, im.comune].filter(Boolean).join(", ") || "[indirizzo dell'immobile]")
      .replace(/\{appuntamento\}/g, app ? new Date(app.d + "T" + (app.h || "09:00")).toLocaleString("it-IT", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "[giorno e ora]")
      .replace(/\{importo\}/g, k && k.resta > 0 ? ` (restano ${eur(k.resta)})` : "");
  }
  function pannelloFrasi(p) {
    const F = frasiTutte(), sel = F.find((x) => x.id === A.frase), cl = cliente(p.cliente) || {};
    if (A.fraseNuova) return `<div class="ass-docs ass-frasi"><b>＋ Nuova frase</b><label class="ass-campo"><small>Titolo</small><input id="ass-fr-t" placeholder="es. Richiesta APE"></label><label class="ass-campo"><small>Testo</small><textarea id="ass-fr-x" rows="6" placeholder="Gentile {nome}, …"></textarea></label><small class="ass-nota">Puoi usare: {nome} {pratica} {tecnico} {immobile} {mancanti} {appuntamento} {importo}</small><div class="ass-vbtn"><button class="pop-btn" data-ass-frsalva>💾 Salva</button><button class="mini" data-ass-frannulla>Annulla</button></div></div>`;
    return `<div class="ass-docs ass-frasi"><div class="ass-fald-top"><b>💬 Frasi pronte</b><button class="mini" data-ass-frasi>Chiudi</button></div>
      <div class="ass-fig ass-fr-l">${F.map((x) => `<button class="chip${A.frase === x.id ? " on" : ""}" data-ass-frase="${x.id}">${esc(x.t)}</button>`).join("")}<button class="chip" data-ass-frnuova>＋ Mia frase</button></div>
      ${sel ? `<textarea id="ass-fr-testo" rows="9">${esc(riempiFrase(sel.testo, p))}</textarea><div class="ass-vbtn"><button class="mini ass-si" data-ass-frinvia="wa">WhatsApp${cl.tel ? "" : " (scegli tu il contatto)"}</button><button class="mini" data-ass-frinvia="mail">Email</button><button class="mini" data-ass-frinvia="copia">Copia</button>${sel.mia ? `<button class="mini" data-ass-frdel="${sel.id}">🗑 Elimina frase</button>` : ""}</div><small class="ass-nota">Puoi modificare il testo prima di inviarlo. Le parti tra [ ] vanno completate.</small>` : `<small class="ass-nota">Scegli una frase: nome, pratica, documenti che mancano e appuntamento si riempiono da soli.</small>`}</div>`;
  }
  const telWa = (tel) => { let n = String(tel || "").replace(/[^\d+]/g, ""); if (!n) return ""; if (n.startsWith("+")) n = n.slice(1); else if (n.startsWith("00")) n = n.slice(2); else if (/^3\d{8,9}$/.test(n)) n = "39" + n; return n; };
  function inviaTesto(modo, testo, cl, oggetto) {
    if (modo === "copia") { navigator.clipboard && navigator.clipboard.writeText(testo); return; }
    if (modo === "mail") { location.href = `mailto:${cl.email || ""}?subject=${encodeURIComponent(oggetto || "Pratica")}&body=${encodeURIComponent(testo)}`; return; }
    window.open(`https://wa.me/${telWa(cl.tel)}?text=${encodeURIComponent(testo)}`, "_blank", "noopener");
  }

  // v431+: Mappa catastale della pratica, studio quotidiano, studio del settore → docs/ass-studio-giorno.js
  const { luogoGiusto, luogoFresco, haPunto, aggiornaLuogo, luogoIA, renderLuogo, renderCatasto, quadroDocx, apriMappa, programmaUfficio, trovaSullaMappa, catastaliDaTesto, studioDi, studioQuotidiano, tagliaImparare, preparaStudio, applicaStudio, studioSettore, studioSettoriGiro, pannelloStudio } = window.AssStudioGiorno({ FIGURE, FONTI, get, put, A, haIA, nuovoId, PR, salvaLista, msgsDi, pratica, addDoc, caricaDocs, b64, rispondi, MOD, PAROLE, aggiorna, avviaFerma, titoloAnon: (...a) => titoloAnon(...a), notifica: (...a) => notifica(...a), h24Attivo: (...a) => h24Attivo(...a), correggiDettatura: (...a) => correggiDettatura(...a), problema, invia, puoFig: (...a) => puoFig(...a), maschera: (...a) => maschera(...a), giaImparata: (...a) => giaImparata(...a), quandoLibero: (...a) => quandoLibero(...a), nomeFig: (...a) => nomeFig(...a), consegnaDocx: (...a) => consegnaDocx(...a), intestaDocx: (...a) => intestaDocx(...a), sopr: (...a) => sopr(...a), urlDoc: (...a) => urlDoc(...a) });
  // ---------- 🧑‍💼 IL CAPO DEI TECNICI (v201, idea di Francesco): come il coordinatore di un progetto, sta sopra ai tecnici.
  // Ogni giorno: 1) pagella di ognuno (studio recente, pratiche in carico, proposte serali, lezioni utili, errori);
  // 2) chi non studia da più di 3 giorni viene mandato a studiare; 3) un'IA rilegge le pratiche aperte (ANONIME) e
  // smista il lavoro: chi altro serve in squadra, quali pratiche hanno la precedenza (anche per l'ufficio H24).
  function pagellaTecnici() {
    const ora = Date.now(), S = get("ass_studio", []), Ap = get("ass_apprese", []), Lz = get("ass_lezioni", []), Pb = get("ass_problemi", []);
    const AP = PR.filter((p) => p.stato === "aperta" && !p.corso);
    return FIGURE.map((f) => {
      const st = [...S.filter((x) => x.fig === f.id), ...Ap.filter((x) => x.fig === f.id)];
      const ult = st.reduce((m, x) => Math.max(m, x.d || 0), 0), st14 = st.filter((x) => ora - x.d < 14 * 864e5).length;
      const guida = AP.filter((p) => p.fig === f.id), squadra = AP.filter((p) => p.fig !== f.id && (p.team || []).includes(f.id));
      const sera = PR.filter((p) => p.sera && p.sera.fig === f.id && ora - p.sera.d < 30 * 864e5), seraBuone = sera.filter((p) => !p.sera.nulla);
      const lez = Lz.filter((x) => x.fig === f.id), lezFid = lez.length ? lez.reduce((s, x) => s + fidDi(x), 0) / lez.length : 0.5;
      const err = Pb.filter((x) => ora - (x.d || 0) < 14 * 864e5 && String(x.dove || "").includes(f.nome)).length;
      const ferme = guida.filter((p) => ora - (p.agg || 0) > 10 * 864e5).length;
      const giorni = ult ? Math.floor((ora - ult) / 864e5) : null;
      // voto 0-100: studio (35), proposte utili (25), fiducia nelle lezioni (20), pratiche non ferme (20), meno gli errori
      const voto = Math.max(0, Math.min(100, Math.round((giorni == null ? 0 : giorni <= 1 ? 35 : giorni <= 3 ? 25 : giorni <= 7 ? 12 : 0) + Math.min(25, seraBuone.length * 8 + st14) + lezFid * 20 + (guida.length ? 20 * (1 - ferme / guida.length) : 15) - err * 5)));
      return { f, ult, giorni, st14, guida: guida.length, squadra: squadra.length, sera: sera.length, seraBuone: seraBuone.length, lez: lez.length, lezFid, err, ferme, voto, carico: guida.length * 2 + squadra.length };
    });
  }
  const capoStato = () => get("ass_capo", {});
  async function capoGiro(forza) {
    const oggi = ymd(new Date()), st = capoStato();
    if ((!forza && st.giorno === oggi) || A.capoIn || !haIA()) return;
    A.capoIn = true; aggiorna();
    try {
      const Pg = pagellaTecnici(), AP = PR.filter((p) => p.stato === "aperta" && !p.corso).slice(0, 25);
      // 1) chi non studia da più di 3 giorni (e ha lavoro in corso) → studio subito
      const pigri = Pg.filter((x) => (x.guida || x.squadra) && (x.giorni == null || x.giorni > 3));
      if (pigri.length) await studioQuotidiano(true).catch((e) => problema("Il capo manda a studiare i tecnici", e));
      let righe = [], nota = "";
      if (AP.length) {
        const elenco = Pg.map((x) => `${x.f.id} (${x.f.nome}; voto ${x.voto}/100; guida ${x.guida}, in squadra ${x.squadra}): ${String(x.f.ruolo || "").slice(0, 160)}`).join("\n");
        const prat = AP.map((p, i) => { const c = (p.compiti || []).filter((k) => !k.ok && k.d).sort((a, b) => a.d.localeCompare(b.d))[0];
          return `P${i + 1} | ${titoloAnon(p)} | guida: ${p.fig} | squadra: ${(p.team || []).join(",") || "-"} | fase: ${faseDi(p)} | ferma da ${Math.floor((Date.now() - (p.agg || 0)) / 864e5)} giorni${c ? " | prossima scadenza " + c.d + ": " + maschera(c.t, p.id).slice(0, 80) : ""}`; }).join("\n");
        const r = await rispondi(`TECNICI DELLO STUDIO:\n${elenco}\n\nPRATICHE APERTE (anonime):\n${prat}`, { leggero: true, senzaStoria: true,
          sistema: `Sei il CAPO dei tecnici di uno studio tecnico multidisciplinare (titolare: ${titolare() || "il titolare"}). Come un coordinatore, distribuisci il lavoro per ruoli e competenze e decidi le precedenze. Per ogni pratica: priorità 1 (urgente: scadenza vicina o rischio sanzioni/soldi persi), 2 (normale), 3 (può aspettare); quali tecnici AGGIUNGERE alla squadra solo se servono davvero (massimo 2, solo id dall'elenco, mai chi c'è già); un perché in una frase. Tieni conto del carico: non dare tutto allo stesso tecnico. Rispondi SOLO con JSON: {"pratiche":[{"p":"P1","prio":1,"aggiungi":["id"],"perche":"..."}],"nota":"2-3 frasi per il titolare: chi lavora bene, chi va spronato, cosa fare oggi per primo"}` });
        const j = jsonOk(r.testo), ids = new Set(FIGURE.map((f) => f.id));
        for (const x of j.pratiche || []) {
          const p = AP[+(String(x.p || "").replace(/\D/g, "")) - 1]; if (!p) continue;
          const nuovi = (x.aggiungi || []).filter((id) => ids.has(id) && id !== p.fig && !(p.team || []).includes(id)).slice(0, 2);
          if (nuovi.length) p.team = [...new Set([...(p.team || []), ...nuovi])];
          p.prio = [1, 2, 3].includes(+x.prio) ? +x.prio : 2;
          p.capo = { d: Date.now(), perche: String(x.perche || "").slice(0, 240), nuovi };
          righe.push({ pid: p.id, prio: p.prio, nuovi, perche: p.capo.perche });
        }
        nota = String(j.nota || "").replace(/\*\*/g, "").slice(0, 600);
        salvaLista();
      }
      put("ass_capo", { giorno: oggi, d: Date.now(), nota, righe, pigri: pigri.map((x) => x.f.id), pagella: Pg.map((x) => ({ id: x.f.id, voto: x.voto, giorni: x.giorni })) });
      await preparaSolleciti().catch((e) => problema("Solleciti pronti", e));
      if (h24On()) h24Sync().catch(() => {});
    } catch (e) { problema("Il capo dei tecnici", e); } finally { A.capoIn = false; aggiorna(); }
  }
  setTimeout(() => capoGiro(false).catch(() => {}), 25000);
  setTimeout(() => { try { esameSeScaduto(); } catch (e) {} }, 90000); // v271: esame delle IA una volta a settimana, quando l'app è libera
  window.EsamiIA = { punteggioPer, settoreDi, ESAME_M: ESAME_M.map((x) => x[0]), dovuto: esameDovuto, avvia: esameSeScaduto, registra: registraEsame, storia: storiaEsami, punteggio, andamento };
  window.capoGiro = capoGiro; window.pagellaTecnici = pagellaTecnici;
  // ---------- 📨 SOLLECITI PRONTI (v203): quando aspettiamo il cliente da 5 giorni il tecnico scrive il messaggio (con i segnaposto,
  // niente dati veri all'IA); l'app ci mette nome e dati e tu premi solo WhatsApp o email. Uno nuovo al massimo ogni 7 giorni.
  async function preparaSolleciti() {
    const L = PR.filter((p) => p.stato === "aperta" && !p.corso && faseDi(p) === "cliente" && Date.now() - (p.faseD || p.agg || 0) > 5 * 864e5 && !(p.sollecito && Date.now() - p.sollecito.d < 7 * 864e5)).slice(0, 4);
    for (const p of L) {
      const man = checklistDoc(p).filter((c) => c.st === "manca").map((c) => "- " + c.t).slice(0, 8), giorni = Math.floor((Date.now() - (p.faseD || p.agg)) / 864e5);
      const r = await rispondi(`Pratica: ${titoloAnon(p)}. Aspettiamo il cliente da ${giorni} giorni.${man.length ? "\nDocumenti che mancano:\n" + man.join("\n") : ""}${(p.compiti || []).some((c) => !c.ok && c.d) ? "\nProssima scadenza: " + (p.compiti.filter((c) => !c.ok && c.d).sort((a, b) => a.d.localeCompare(b.d))[0].d) : ""}`, { leggero: true, senzaStoria: true,
        sistema: `Scrivi un SOLLECITO breve e cortese (massimo 6 righe) che il tecnico manda al cliente su WhatsApp o email, dandogli del lei. Comincia con «Gentile {{CLIENTE.NOME}},». Ricorda cosa ci serve per andare avanti (elenco puntato se ci sono documenti) e perché conviene non aspettare (scadenze, tempi dell'ente). Chiudi con «Cordiali saluti» e {{TECNICO.NOME}}. Usa SOLO i segnaposto, mai nomi inventati. Niente altro testo.` });
      const t = String(r.testo || "").replace(/^```\w*|```$/g, "").trim(); if (!t) continue;
      p.sollecito = { t, d: Date.now(), giorni }; salvaLista();
    }
  }
  function bloccoSolleciti() {
    const L = PR.filter((p) => p.stato === "aperta" && p.sollecito && !p.sollecito.inviato && faseDi(p) === "cliente");
    if (!L.length) return "";
    return `<div class="ass-pu-b"><b>📨 Solleciti pronti <small>${L.length}</small></b>${L.slice(0, 3).map((p) => { const cl = cliente(p.cliente) || {}, t = compila(p.sollecito.t, p.id), tel = String(cl.tel || "").replace(/[^\d+]/g, "").replace(/^(?!\+|00)(3\d{8,9})$/, "39$1").replace(/^\+/, "");
      return `<div class="ass-comp"><span><b>${esc(cl.nome || "Cliente")} · ${esc(p.titolo)}</b><small>${esc(t.slice(0, 180))}…</small></span><span class="ass-vbtn">${tel ? `<a class="mini" href="https://wa.me/${esc(tel)}?text=${encodeURIComponent(t)}" target="_blank" rel="noopener" data-ass-sollinv="${p.id}">📲 WhatsApp</a>` : ""}${cl.email ? `<a class="mini" href="mailto:${esc(cl.email)}?subject=${encodeURIComponent("Pratica " + p.titolo)}&body=${encodeURIComponent(t)}" data-ass-sollinv="${p.id}">✉️ Email</a>` : ""}<button class="mini" data-ass-sollcopia="${p.id}">📋 Copia</button></span></div>`; }).join("")}</div>`;
  }
  document.addEventListener("click", (e) => {
    const iv = e.target.closest("[data-ass-sollinv]"); if (iv) { const p = pratica(iv.dataset.assSollinv); if (p && p.sollecito) { p.sollecito.inviato = Date.now(); (p.fatti = p.fatti || []).push({ t: "Mandato un sollecito al cliente", fig: p.fig, d: Date.now() }); salvaLista(); setTimeout(aggiorna, 500); } return; }
    const cp = e.target.closest("[data-ass-sollcopia]"); if (cp) { const p = pratica(cp.dataset.assSollcopia); if (p && p.sollecito) { navigator.clipboard && navigator.clipboard.writeText(compila(p.sollecito.t, p.id)).catch(() => {}); cp.textContent = "Copiato ✓"; } return; }
  });
  // v431+: Sentinella per pratica, parcella suggerita, verifica delle norme citate e opportunità → docs/ass-parcella-norme.js
  const { bloccoParcella, capo, normeCitate, registroNorme, kNorma, normeRecenti, normeLocale, verificaNormeWeb, pannelloNorme, OPP_RX, testoPratica, oppPer, avvisoNovita, sisSmist, smistamento, VT_TIPI, titoloAnon, notifica, vantaggi, vantaggiGiorno } = window.AssParcellaNorme({ FIGURE, K, get, put, A, haIA, PR, salvaLista, msgsDi, pratica, compila, oggi, parole, normQ, modelli, chiama, rispondi, jsonOk, MOD, aggiorna, pagellaTecnici, capoStato, capoGiro, bloccoSolleciti, dubbia, ymd: (...a) => ymd(...a), problema, risolto, doppioControllo, get LIVELLI() { return ctx.LIVELLI; }, livelloDa: (...a) => livelloDa(...a), get CRITERI_LIVELLO() { return ctx.CRITERI_LIVELLO; }, notificaLivello, scadeEntro, invia, maschera: (...a) => maschera(...a), quandoLibero: (...a) => quandoLibero(...a), nomeFig: (...a) => nomeFig(...a) });
  // ---------- 🛡️ ANTI-BUFALA: stesse regole di scripts/bufale.py (il bot scrive già n.dubbia; qui il ricalcolo per sicurezza) ----------
  const RX_BUF_P = /pesce d.aprile|\bbufal|notizia falsa|\bsmentit/i;
  const RX_BUF_S = [/senza precedenti/i, /rivoluzion/i, /clamoros/i, /incredibil/i, /\bin \d+ (secondi|minuti)\b/i, /\baddio (a|al|alla|ai|agli)\b/i, /\bchoc\b|\bshock\b/i, /mai vist/i, /miracol/i, /\bsvolta storica\b/i, /tutti (devono|dovranno)/i, /\bgratis per tutti\b/i];
  function dubbia(n) {
    if (!n) return ""; if (n.dubbia) return n.dubbia; if (n.tipo === "ufficiale") return "";
    const t = (n.titolo || "") + " " + (n.sintesi || ""), m = [];
    if (String(n.pubblicata || n.visto || "").slice(5, 10) === "04-01") m.push("uscita il 1° aprile: può essere un pesce d'aprile");
    if (RX_BUF_P.test(n.titolo || "")) m.push("il titolo parla di bufala o smentita");
    if (RX_BUF_S.filter((r) => r.test(t)).length >= 2) m.push("toni sensazionali");
    return m.join("; ");
  }
  window.notiziaDubbia = dubbia;

  // ---------- ⚖️ NORME CON LA DATA: cosa è cambiato da quando la pratica è partita (registro Normattiva del bot) ----------
  const dIt = (t) => new Date(t).toLocaleDateString("it-IT");
  function normeDellaPratica(p) {
    const testi = [testoPratica(p), ...msgsDi(p.id).filter((m) => m.doc).slice(-6).map((m) => m.t), ...((p.ckn || {}).voci || []).map((v) => v.norma || "")].join(" ");
    return normeCitate(testi);
  }
  function cambiateDopo(p) {
    const RG = registroNorme(); if (!RG) return [];
    const da = p.creata || p.d || 0, out = [];
    normeDellaPratica(p).forEach((x) => { const R = RG.norme[kNorma(x.k)]; if (!R) return;
      (R.eventi || []).filter((e) => Date.parse(e.d) > da).forEach((e) => out.push({ k: R.k, breve: R.breve || x.k, nome: R.nome || "", d: e.d, atto: e.atto, art: e.art || [] }));
      if (R.abrogata && !out.some((o) => o.k === R.k && o.abrog)) out.push({ k: R.k, breve: R.breve || x.k, nome: R.nome || "", d: (R.ultima || {}).d || "", atto: R.abrogata_da || "atto di abrogazione", art: [], abrog: true }); });
    return out.sort((a, b) => String(b.d).localeCompare(String(a.d)));
  }
  // il cervello delle NORME scrive nei fatti della pratica ogni cambio arrivato dopo l'apertura, con le date (una volta sola)
  function cervelloNorme() {
    let n = 0;
    PR.filter((p) => p.stato === "aperta" && !p.corso).forEach((p) => {
      const visti = new Set(p.nrmVisti || []);
      cambiateDopo(p).forEach((c) => { const id = c.k + "@" + c.d; if (visti.has(id)) return; visti.add(id); n++;
        (p.fatti = p.fatti || []).push({ t: `⚖️ ${c.abrog ? "Abrogazione disposta per" : "Dal " + c.d.split("-").reverse().join("/") + " è cambiato"} ${c.breve}${c.nome ? " (" + c.nome + ")" : ""} con ${c.atto}${c.art.length ? " (" + c.art.slice(0, 4).join(", ") + ")" : ""}. La pratica era partita il ${dIt(p.creata || p.d || Date.now())}: va controllato quale versione si applica.`, fig: p.fig, d: Date.now(), norma: c.k, dal: c.d });
        if (p.ckn && !p.ckn.vecchia && Date.parse(c.d) > (p.ckn.d || 0) && normeCitate((p.ckn.voci || []).map((v) => v.norma).join(" ")).some((y) => kNorma(y.k) === c.k)) p.ckn.vecchia = `${c.breve} è cambiato il ${c.d.split("-").reverse().join("/")}`; });
      p.nrmVisti = [...visti].slice(-200);
    });
    if (n) salvaLista();
    return n;
  }
  function istrDate(p) {
    const C = cambiateDopo(p).slice(0, 6), quando = dIt(p.creata || p.d || Date.now());
    return `\n\n=== DATE CHE CONTANO (cervello delle norme) ===\nLa pratica è partita il ${quando}.${C.length ? " Da allora sono cambiate:\n" + C.map((c) => `- ${c.breve}${c.nome ? " (" + c.nome + ")" : ""}: ${c.abrog ? "abrogazione disposta" : "modificata il " + c.d.split("-").reverse().join("/")} con ${c.atto}${c.art.length ? " (" + c.art.slice(0, 5).join(", ") + ")" : ""}`).join("\n") + "\nDi' sempre quale versione si applica: di regola quella in vigore quando la pratica viene presentata o il titolo si forma, salvo norme transitorie; se non è ancora presentata vale quella di oggi." : " Dal registro di Normattiva non risultano cambi alle norme citate."}\nLe regole del cervello dello studio hanno una data «valida dal»: se una è stata sostituita dopo l'apertura della pratica, dillo.`;
  }

  // v431+: Cervello dei Comuni, delle fasi, delle checklist, stratega → docs/ass-cervelli2.js
  const { COMUNI_VOCI, comuniDaSeguire, sisComuni, applicaComune, cervelloComuni, istrComune, FASE_RUOLI, respFase, istrFase, sisCkn, ctxPratica, applicaCkn, cervelloChecklist, sisStrat, applicaStrat, cervelloStratega, istrStrat, bloccoStrat, istrCkn, bloccoCkn, estraiObiettivo, istrObiettivoPratica, bloccoObiettivo, sisFunz, domandaFunz, funzServe, applicaFunz, cervelloFunzionario, funzionarioPresto, istrFunz, bloccoFunz } = window.AssCervelli2({ get, put, A, haIA, PR, salvaLista, msgsDi, pratica, compila, oggi, normQ, nTit, rispondi, jsonDa, aggiorna, catDa, titoloDoc, prodotti, checklistDoc, testoPratica, titoloAnon, dIt, squadraLog: (...a) => squadraLog(...a), lezioniCervello: (...a) => lezioniCervello(...a), rifaiSeServe: (...a) => rifaiSeServe(...a), get FASI() { return FASI; }, faseDi: (...a) => faseDi(...a), h24Attivo: (...a) => h24Attivo(...a), h24Sync: (...a) => h24Sync(...a), doppioControllo, notificaLivello, maschera: (...a) => maschera(...a), quandoLibero: (...a) => quandoLibero(...a), nomeFig: (...a) => nomeFig(...a) });
  // ---------- 🔍 SECONDO PARERE IN CHAT (v209): le risposte con norme, importi o scadenze (e i documenti) le ricontrolla da sola
  // un'IA DIVERSA da quella che le ha scritte. Niente messaggi in più (regola v206): sotto la risposta compare solo il bollino.
  const PARERE_RX = /\bart(?:t)?\.\s*\d|articol|d\.\s?p\.\s?r|d\.\s?lgs|\blegge\b|\bl\.\s?r?\.?\s?\d+\/\d{4}|decreto|\bcomma\b|€|\beuro\b|scadenz|entro il|detrazion|\bbonus\b|sanzion|\bTAR\b|consiglio di stato/i;
  const serveParere = (m, opz, docAz) => !!m && m.r === "a" && get("ass_parere", true) && !opz.intervento && !opz.scaletta && !opz.revisione && !opz.quadro && String(m.t || "").length > 300 && (docAz || PARERE_RX.test(m.t));

  // v431+: Cervelli: traguardi, dopo la pratica, documenti, capo dei tecnici → docs/ass-cervelli.js
  const { istrTraguardi, pannelloTraguardi, bloccoDopo, bloccoDocumenti, squadraLog, istrSquadra, lezioniSquadra, lezioniCervello, rifaiSeServe, pannelloCervelli, renderComuni, pannelloVantaggi, pannelloAvvisi, agenteNorme, caffe } = window.AssCervelli({ FIGURE, get, put, A, haIA, PR, salvaLista, msgsDi, pratica, cliente, compila, fidDi, rispondi, aggiorna, titoloDoc, normeCitate, registroNorme, kNorma, oppPer, avvisoNovita, smistamento, VT_TIPI, titoloAnon, vantaggiGiorno, dubbia, dIt, cambiateDopo, cervelloNorme, istrDate, COMUNI_VOCI, comuniDaSeguire, applicaComune, cervelloComuni, istrComune, FASE_RUOLI, respFase, istrFase, applicaCkn, cervelloChecklist, applicaStrat, cervelloStratega, istrStrat, istrCkn, estraiObiettivo, istrObiettivoPratica, domandaFunz, funzServe, applicaFunz, cervelloFunzionario, istrFunz, serveParere, get FASI() { return FASI; }, faseDi: (...a) => faseDi(...a), h24On: (...a) => h24On(...a), h24Attivo: (...a) => h24Attivo(...a), ymd: (...a) => ymd(...a), problema, invia, maschera: (...a) => maschera(...a), quandoLibero: (...a) => quandoLibero(...a), nomeFig: (...a) => nomeFig(...a) });
  // ---------- 🗂️ BACHECA: fasi della pratica ----------
  const FASI = [["nuova", "🆕 Nuova"], ["corso", "🔧 In corso"], ["cliente", "⏳ Attendo il cliente"], ["inviata", "📤 Inviata"], ["chiusa", "✅ Chiusa"]];
  const faseDi = (p) => (p.stato !== "aperta" ? "chiusa" : p.fase && p.fase !== "chiusa" ? p.fase : p.n ? "corso" : "nuova");
  function spostaFase(p, f) { if (!p || !FASI.some((x) => x[0] === f)) return; if (f === "chiusa") p.stato = "archiviata"; else { p.stato = "aperta"; p.fase = f; } p.faseD = Date.now(); p.docFase = { fase: f, d: Date.now() }; salvaLista();
    // 🧑‍⚖️ v209: data dell'invio (per i traguardi) e prova del funzionario prima dei passi importanti
    if (f === "inviata" && !p.inviataD) p.inviataD = Date.now();
    if (f === "corso" || f === "inviata") funzionarioPresto(p);
    const ap = p.funz && f === "inviata" ? p.funz.rischi.filter((r) => r.grav === "alta" && !r.ok) : [];
    if (ap.length) A.avviso = { t: `⚠️ Il funzionario aveva trovato ${ap.length === 1 ? "1 rischio alto" : ap.length + " rischi alti"} ancora da sistemare: controlla prima di inviare.`, pid: p.id };
  }
  function renderBacheca() {
    const P = PR.filter((p) => !p.corso);
    return `<div class="ass-st-top"><b>🗂️ Bacheca delle pratiche</b></div><div class="ass-kanban">${FASI.map(([id, nome], k) => {
      let L = P.filter((p) => faseDi(p) === id).sort((a, b) => (b.faseD || b.agg) - (a.faseD || a.agg)); const tot = L.length; if (id === "chiusa") L = L.slice(0, 8);
      return `<div class="ass-kcol"><b>${nome} <small>${tot}</small></b>${L.map((p) => { const cl = cliente(p.cliente), gg = Math.floor((Date.now() - (p.faseD || p.agg || Date.now())) / 864e5);
        return `<div class="ass-kcard"><button class="ass-kt" data-ass-vaip="${p.id}"><b>${esc(p.titolo)}</b><small>${cl ? "👤 " + esc(cl.nome) + " · " : ""}${gg ? (gg === 1 ? "da 1 giorno" : "da " + gg + " giorni") : "da oggi"}${id === "cliente" && gg >= 7 ? " · ⚠️ sollecitare" : ""}${id !== "chiusa" ? " · 👤 " + esc(nomeFig(respFase(p))) : ""}</small></button><span class="ass-kbtn">${k ? `<button class="mini" data-ass-fase="${p.id}|${FASI[k - 1][0]}" aria-label="Fase precedente">◀</button>` : ""}${k < FASI.length - 1 ? `<button class="mini" data-ass-fase="${p.id}|${FASI[k + 1][0]}">${FASI[k + 1][1].split(" ")[0]} ▶</button>` : ""}</span></div>`; }).join("") || `<small class="ass-nota">Nessuna</small>`}</div>`; }).join("")}</div>
      <small class="ass-nota">Scorri di lato per le colonne. ▶ porta la pratica alla fase dopo; in «Chiusa» va in archivio. Tocca il titolo per aprirla.</small>`;
  }
  // v431+: Verifiche in sospeso, cronoprogramma, collegamenti tra pratiche → docs/ass-bacheca.js
  const { catturaVerifiche, pannelloVerifiche, cronoprogramma, collegamenti, lunedi, puntoSettimana, titolare, SERA_MAX, seraAttiva, praticheSerali, preparaSera, applicaSera, studioSerale, bloccoSera, istrSera } = window.AssBacheca({ FIGURE, get, put, A, haIA, PR, salvaLista, msgsDi, pratica, cliente, oggi, parole, rispondi, jsonDa, MOD, eur, contiPratica, aggiorna, nQ, titoloAnon, notifica, faseDi, h24Attivo: (...a) => h24Attivo(...a), obiettivi: (...a) => obiettivi(...a), ymd: (...a) => ymd(...a), problema, doppioControllo, vaiUltimo: (...a) => vaiUltimo(...a), maschera: (...a) => maschera(...a), quandoLibero: (...a) => quandoLibero(...a), nomeFig: (...a) => nomeFig(...a), normN: (...a) => normN(...a) });
  // v431+: Ufficio H24 e chat che non si perde → docs/ass-ufficio-h24.js
  const { h24On, h24Attivo, h24Chiama, h24Sync, h24ChatPresa, provaUfficio, controllaUfficio, schedaUfficio, boxCondivisi, bloccoCliente, boxTelegram, obiettivi, istrObiettivi, dormienti, cardDormiente, pannelloDormienti, schedaAmico, buongiorno, pannelloObiettivi, cacheGet, cachePut, correggiDettatura, pannelloDiz, pannelloSquadra, traduciSquadra, ascoltaSquadra, orariStudio, ymd, pannelloOrari, istrCorso, novitaCorso, pannelloCorso, schedaDi, istrScheda } = window.AssUfficioH24({ FIGURE, K, get, put, A, libere, haIA, nuovoId, PR, salvaLista, msgsDi, pratica, tx, addDoc, delDoc, caricaDocs, STRUMENTI, AZIONI, CL, salvaClienti, cliente, tecnico, compila, oggi, scaldaNotizie, normQ, ponte, segnaCF, chiama, rispondi, normTag, jsonOk, md, MOD, azzeraSez, PAROLE, smista, aggiorna, NON_DOC, titoloDoc, prodotti, checklistDoc, caricaPdfLib, pulisciWA, testoInPdf, preparaStudio, applicaStudio, studioSettore, studioSettoriGiro, kNorma, OPP_RX, testoPratica, sisSmist, titoloAnon, dubbia, dIt, normeDellaPratica, comuniDaSeguire, sisComuni, applicaComune, sisCkn, ctxPratica, applicaCkn, sisStrat, applicaStrat, sisFunz, domandaFunz, funzServe, applicaFunz, istrTraguardi, lezioniSquadra, FASI, faseDi, titolare, SERA_MAX, seraAttiva, praticheSerali, preparaSera, applicaSera, studioSerale, bloccoSera, problema, risolto, sisCtrl: (...a) => sisCtrl(...a), doppioControllo, ctrlHtml, notificaLivello, invia, get V() { return ctx.V; }, modelloTTS, domaniNove: (...a) => domaniNove(...a), pulisciAudio, annota: (...a) => annota(...a), maschera: (...a) => maschera(...a), quandoLibero: (...a) => quandoLibero(...a), nomeFig: (...a) => nomeFig(...a), ricordaRichiesta: (...a) => ricordaRichiesta(...a), leggiFaldoneUno: (...a) => leggiFaldoneUno(...a), exifInfo: (...a) => exifInfo(...a) });
  return { istrPers, istrPersDi, minTempo, fmtMin, avviaFerma, conflitti, nQ, apriRisultato, pannelloCerca, frasiTutte, pannelloFrasi, inviaTesto, luogoGiusto, luogoFresco, haPunto, aggiornaLuogo, luogoIA, renderLuogo, renderCatasto, quadroDocx, apriMappa, programmaUfficio, trovaSullaMappa, catastaliDaTesto, studioDi, studioQuotidiano, tagliaImparare, studioSettore, pannelloStudio, bloccoParcella, capo, normeCitate, normeRecenti, normeLocale, verificaNormeWeb, pannelloNorme, testoPratica, avvisoNovita, titoloAnon, notifica, vantaggi, dIt, bloccoStrat, bloccoCkn, estraiObiettivo, bloccoObiettivo, funzionarioPresto, bloccoFunz, serveParere, pannelloTraguardi, bloccoDopo, bloccoDocumenti, squadraLog, istrSquadra, pannelloCervelli, renderComuni, pannelloVantaggi, pannelloAvvisi, agenteNorme, caffe, FASI, faseDi, spostaFase, renderBacheca, catturaVerifiche, pannelloVerifiche, cronoprogramma, collegamenti, lunedi, puntoSettimana, titolare, istrSera, h24Attivo, h24Chiama, h24ChatPresa, provaUfficio, controllaUfficio, schedaUfficio, boxCondivisi, bloccoCliente, boxTelegram, istrObiettivi, dormienti, cardDormiente, pannelloDormienti, schedaAmico, buongiorno, pannelloObiettivi, cacheGet, cachePut, correggiDettatura, pannelloDiz, pannelloSquadra, traduciSquadra, ascoltaSquadra, orariStudio, ymd, pannelloOrari, istrCorso, novitaCorso, pannelloCorso, schedaDi, istrScheda };
};
