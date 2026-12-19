/* Riunione a voce, richieste di ingresso dei colleghi, colloquio guidato, accoglienza e titolo da progetto
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssColloquio = (ctx) => {
  const { FIGURE, STOP, get, put, A, haIA, PR, salvaLista, msgsDi, pratica, CL, salvaClienti, cliente, passo, rispondi, jsonDa, MOD, datiMod, completezza, aggiorna, titoloAnon, invia, leggi, vocAuto, zitto, vaiUltimo, MESI, maschera } = ctx;
  // ---------- riunione a voce ----------
  // ---------- RICHIESTE DI INGRESSO: ogni collega chiede il permesso prima di parlare ----------
  // i colleghi entrano da soli (impostazione predefinita): parlano uno dopo l'altro come in una riunione vera
  const ingressoAuto = () => get("ass_ingresso", "auto") === "auto";
  function quandoLibero(fn, n = 0) { if (!A.attesa) return fn(); if (n < 600) setTimeout(() => quandoLibero(fn, n + 1), 400); }
  function chiediIngresso(pid, req, testo) {
    if (ingressoAuto() && req.modo === "chat" && (req.tipo === "entra" || req.tipo === "quadro")) {
      testo = req.tipo === "entra" ? testo.replace("bussa: «Posso entrare? ", "entra: «") : `🧭 ${nomeFig(req.fig)}: «Ho sentito i colleghi: faccio il quadro finale.»`;
      const M = msgsDi(pid); M.push({ r: "a", fig: req.fig, req: Object.assign({ stato: "attesa", auto: true }, req), t: testo, d: Date.now() }); put("ass_p_" + pid, M); aggiorna(); vaiUltimo();
      const i = M.length - 1; quandoLibero(() => { const p = pratica(pid); if (p && p.giro) rispondiIngresso(pid, i, "si"); });
      return;
    }
    const M = msgsDi(pid); M.push({ r: "a", fig: req.fig, req: Object.assign({ stato: "attesa" }, req), t: testo, d: Date.now() }); put("ass_p_" + pid, M); aggiorna(); vaiUltimo();
    if (vocAuto()) leggi(testo.replace(/^\S+\s/, ""), pid + ":" + (M.length - 1), req.fig);
  }
  function mostraIngresso(pid) {
    const p = pratica(pid); if (!p || !p.giro) return; const g = p.giro;
    if (g.coda.length) { const x = g.coda[0]; chiediIngresso(pid, { tipo: "entra", modo: "chat", fig: x.id, da: x.da }, `🚪 ${nomeFig(x.id)} bussa: «Posso entrare? ${x.m}»`); return; }
    if (g.entrati >= 1) chiediIngresso(pid, { tipo: "quadro", modo: "chat", fig: g.chi }, `🧭 ${nomeFig(g.chi)}: «Ho sentito i colleghi. Faccio il quadro finale con chi fa cosa?»`);
    else { delete p.giro; salvaLista(); }
  }
  async function rispondiIngresso(pid, i, scelta) {
    const p = pratica(pid), M = msgsDi(pid), m = M[i]; if (!p || !m || !m.req || m.req.stato !== "attesa" || A.attesa) return;
    m.req.stato = scelta; put("ass_p_" + pid, M); if (!m.req.auto) zitto(); aggiorna();
    const q = m.req;
    if (q.tipo === "doc") { if (scelta === "si") { salvaLista(); await invia("", { modulo: q.mid }); } return; }
    if (q.modo === "colloquio") {
      const c = p.coll; if (!c) return;
      if (q.tipo === "quadro") { if (scelta === "si") chiudiColloquio(pid); else { c.attiva = false; salvaLista(); } return; }
      const nx = c.colleghi.find((x) => x.id === q.fig);
      if (scelta === "si" && nx) { const ok = await apriColloquio(pid, nx.id, sintesiCaso(pid), nomeFig(nx.da)); if (!ok) { c.fatti.push(nx.id); prossimaDomanda(pid); } return; }
      if (!c.fatti.includes(q.fig)) c.fatti.push(q.fig);
      if (scelta === "dopo") { M.push({ r: "a", fig: q.fig, coinv: [{ id: q.fig, m: "Più avanti: " + (nx ? nx.motivo : "") }], t: `⏳ ${nomeFig(q.fig)} interverrà più avanti.`, d: Date.now() }); put("ass_p_" + pid, M); }
      salvaLista(); prossimaDomanda(pid); return;
    }
    const g = p.giro; if (!g) return;
    if (q.tipo === "quadro") {
      delete p.giro; salvaLista();
      if (scelta === "si") { A.fig = g.chi; await invia(`Hai sentito i colleghi su: "${g.domanda}". Ricomponi il QUADRO FINALE per l'utente: 1) cosa fare subito (oggi/domani) in ordine, 2) il percorso completo passo per passo con chi se ne occupa, 3) documenti da raccogliere, 4) rischi o sanzioni se si salta un passaggio, 5) MIGLIORIE: come far risparmiare il cliente, fargli guadagnare di più o fare prima${g.opp ? " (la regia ha segnalato: " + g.opp + ")" : ""}. Breve e operativo. In fondo aggiungi una riga per ogni compito da assegnare, esattamente così: COMPITO: <id del professionista> | <cosa fare> | <entro quando>`, { fig: g.chi, nascondi: true, intervento: "quadro finale", quadro: true }); }
      return;
    }
    const x = g.coda.shift(); salvaLista();
    if (scelta === "si" && x) {
      A.fig = x.id;
      await invia(`Il collega ${nomeFig(x.da)} ti ha fatto entrare nella stanza: "${x.m}". Rispondi direttamente al collega e all'utente, dal tuo punto di vista, in modo breve e concreto (massimo 12 righe), basandoti sulla conversazione e su quanto già detto dai colleghi. Confrontati con loro come in una riunione: se un collega ha detto qualcosa di impreciso o superato correggilo citando articolo e norma vigente; se sei d'accordo aggiungi solo ciò che manca. Solo cose verificabili: niente numeri o norme inventate. Se non hai niente di rilevante da aggiungere dillo in una riga.`, { fig: x.id, nascondi: true, intervento: m.req && m.req.auto ? `entra in riunione, chiamato da: ${nomeFig(x.da)}` : `fatto entrare da: ${nomeFig(x.da)}` });
      g.entrati++;
      const Ms = msgsDi(pid), ult = Ms[Ms.length - 1];
      if (ult && ult.fig === x.id && ult.coinv) ult.coinv.forEach((y) => { if (y.id !== g.chi && !g.coda.some((z) => z.id === y.id) && g.coda.length < 3) { y.fatto = true; g.coda.push({ id: y.id, m: y.m, da: x.id }); } });
      put("ass_p_" + pid, Ms); A.fig = g.chi; salvaLista();
    } else if (scelta === "dopo" && x) { M.push({ r: "a", fig: x.id, coinv: [{ id: x.id, m: x.m }], t: `⏳ ${nomeFig(x.id)} interverrà più avanti.`, d: Date.now() }); put("ass_p_" + pid, M); }
    mostraIngresso(pid);
  }
  // ---------- COLLOQUIO GUIDATO: il professionista fa domande al cliente e compila i documenti con le risposte ----------
  const nomeFig = (id) => (FIGURE.find((x) => x.id === id) || {}).nome || "Assistente";
  function campiCandidati(fig, p) {
    const idx = {}, righe = [];
    Object.entries(MOD()).forEach(([mid, m]) => {
      if (!(m.per || []).includes(fig) || !m.sez) return;
      const d = (p.moduli || {})[mid] || {}, campi = [];
      m.sez.forEach((s2) => s2.f.forEach((f) => {
        if (!f || f.tipo === "tab" || f.tipo === "rub" || f.da) return;
        const v = d[f.k]; if (v !== undefined && v !== "" && !(Array.isArray(v) && !v.length)) return;
        idx[mid + "." + f.k] = f; campi.push(`${f.k}=${f.l}${f.o ? " [" + f.o.slice(0, 8).join("/") + "]" : ""}`);
      }));
      if (campi.length) righe.push(`${mid} (${m.nome}): ${campi.join("; ")}`);
    });
    return { txt: righe.join("\n").slice(0, 7000), idx };
  }
  const sintesiCaso = (pid) => msgsDi(pid).filter((m) => m.r === "u").map((m) => m.t).join(" / ").slice(-1500);
  function converti(f, t) {
    const x = String(t).trim();
    if (f.tipo === "n") { const m = /-?\d+(?:[.,]\d+)?/.exec(x.replace(/\.(?=\d{3}\b)/g, "")); return m ? m[0].replace(",", ".") : x; }
    if (f.tipo === "d") { const m = /(\d{1,2})(?:\s+|\/|-|\.)(\d{1,2}|gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?:\s+|\/|-|\.)(\d{4})/i.exec(x); if (m) { const mm = isNaN(+m[2]) ? MESI[m[2].toLowerCase()] : +m[2]; return `${m[3]}-${String(mm).padStart(2, "0")}-${String(m[1]).padStart(2, "0")}`; } return x; }
    if (f.tipo === "s" && f.o) { const lx = x.toLowerCase(); return f.o.find((o) => lx.includes(o.toLowerCase()) || o.toLowerCase().includes(lx)) || f.o.find((o) => o.toLowerCase().split(/\W+/).filter((w) => w.length > 3).some((w) => lx.includes(w))) || x; }
    if (f.tipo === "c" && f.o) { const lx = x.toLowerCase(); const sel = f.o.filter((o) => o.toLowerCase().split(/\W+/).filter((w) => w.length > 3).some((w) => lx.includes(w))); return sel.length ? sel : [x]; }
    return x;
  }
  // risposta del colloquio scritta a parole (capita con le IA gratuite): le righe con «?» diventano le domande, il resto la risposta
  function colloquioDaTesto(t) {
    const righe = String(t || "").replace(/\*\*/g, "").split(/\n+/).map((x) => x.trim()).filter(Boolean), dom = [], ris = [];
    righe.forEach((x) => { const q = x.replace(/^(?:\d+[.)]|[-*•])\s*/, "").trim(); if (/\?\s*$/.test(q) && q.length > 6 && q.length < 240) dom.push({ mid: "", k: "", q }); else if (!dom.length) ris.push(x); });
    if (!dom.length) return null;
    return { risposta: ris.join(" ").replace(/\s+/g, " ").slice(0, 600) || "Per preparare la pratica le faccio qualche domanda.", modelli: [], domande: dom.slice(0, 8), colleghi: [] };
  }
  async function apriColloquio(pid, fig, testo, daChi, giaRisposto) {
    const p = pratica(pid); if (!p) return false;
    p.coll = p.coll || { coda: [], colleghi: [], fatti: [], modelli: [] };
    const cand = campiCandidati(fig, p), altri = FIGURE.filter((x) => x.id !== fig && !p.coll.fatti.includes(x.id)).map((x) => `${x.id}: ${x.nome}`).join("; ");
    const prompt = `${daChi ? `Il collega ${daChi} ti ha chiamato nella stanza dove sta parlando con il cliente.` : "Il cliente è appena arrivato in studio e parla con te."} Quello che il cliente ha detto finora: "${testo}".
Conduci il COLLOQUIO come in uno studio vero: ascolti, inquadri e fai domande per avere i dati che servono a compilare i documenti.${giaRisposto ? "\nHAI GIÀ RISPOSTO in modo completo alle sue domande: nella \"risposta\" non ripetere le informazioni, digli solo in una frase che per preparare la pratica ora gli fai qualche domanda." : ""}
1) "risposta": 2-4 frasi parlate rivolte al cliente (accoglilo, inquadra la pratica, digli che ora gli fai qualche domanda). Niente elenchi.
2) "modelli": gli id dei documenti da preparare, scelti SOLO tra quelli sotto.
3) "domande": al massimo 8 domande brevi e chiare, una alla volta come le faresti a voce, solo per dati che servono davvero e che non sono già noti, nell'ordine giusto. Collega ognuna al campo con "mid" e "k" presi dall'elenco; se è una domanda di inquadramento senza campo usa "mid":"" e "k":"".
4) "colleghi": solo i colleghi che devono intervenire dopo di te per completare la pratica (id e motivo breve). Lista vuota se non serve nessuno.
Documenti e campi ancora vuoti:
${cand.txt || "(nessun modello per te: fai solo domande di inquadramento)"}
Colleghi disponibili: ${altri}
Rispondi SOLO con JSON valido: {"risposta":"...","modelli":["..."],"domande":[{"mid":"...","k":"...","q":"..."}],"colleghi":[{"id":"...","motivo":"..."}]}`;
    A.attesa = true; A.inPratica = pid; A.inCorso = `${nomeFig(fig)} prepara le domande`; A.docInCorso = null; passo("Sceglie i documenti e cosa chiederti…"); aggiorna();
    let j = null, errore = "", testoR = "";
    try { const r = await rispondi(prompt, { fig, cerca: testo }); testoR = r.testo || ""; j = jsonDa(testoR); } catch (e) { errore = e.message || ""; }
    if (!j && testoR) j = colloquioDaTesto(testoR); // l'IA ha risposto a parole invece che in JSON: si usano lo stesso le sue domande
    A.attesa = false; A.inPratica = null;
    if (!j) { if (errore && /CHIAVE|quota|429|Rete/i.test(errore)) A.errore = errore; return false; }
    p.coll.attiva = true; p.coll.fatti.push(fig);
    const dom = (j.domande || []).filter((d) => d && d.q && (!d.mid || cand.idx[d.mid + "." + d.k])).slice(0, 8);
    p.coll.coda = dom.map((d) => ({ fig, mid: d.mid || "", k: d.k || "", q: String(d.q).slice(0, 240) }));
    const nuoviMod = (j.modelli || []).filter((m) => MOD()[m] && !p.coll.modelli.includes(m)); p.coll.modelli.push(...nuoviMod);
    (j.colleghi || []).forEach((c) => { if (c && FIGURE.some((f) => f.id === c.id) && !p.coll.fatti.includes(c.id) && !p.coll.colleghi.some((y) => y.id === c.id)) p.coll.colleghi.push({ id: c.id, motivo: String(c.motivo || "").slice(0, 160), da: fig }); });
    salvaLista();
    const M = msgsDi(pid);
    M.push({ r: "a", fig, t: String(j.risposta || "").trim() + (nuoviMod.length ? `\n\n📄 Documenti che preparo: ${nuoviMod.map((m) => MOD()[m].nome).join(", ")}` : ""), intervento: daChi ? `chiamato da: ${daChi}` : undefined, d: Date.now() });
    put("ass_p_" + pid, M);
    if (vocAuto()) leggi(j.risposta || "", pid + ":" + (M.length - 1), fig);
    prossimaDomanda(pid);
    return true;
  }
  // intervista guidata su un modello: domande sui campi vuoti, senza IA
  function domandaCampo(f) {
    const l = f.l.replace(/\s*\(.*?\)\s*/g, " ").trim();
    if (f.tipo === "s" && f.o) return `${l}: ${f.o.join(", ")}?`;
    if (f.tipo === "c" && f.o) return `${l}? Dimmi quali, ad esempio ${f.o.slice(0, 4).map((o) => o.toLowerCase().split(/[,(]/)[0].trim()).join(", ")}…`;
    if (f.tipo === "d") return `${l}? Dimmi la data.`;
    return `${l}?`;
  }
  function intervistaModello(pid, mid) {
    const p = pratica(pid), m = MOD()[mid]; if (!p || !m || !m.sez) return;
    const d = datiMod(p, mid), coda = [];
    m.sez.forEach((s2) => s2.f.forEach((f) => { if (!f || f.tipo === "tab" || f.tipo === "rub" || f.da || f.v) return; const v = d[f.k]; if (v != null && String(v).trim() && !(Array.isArray(v) && !v.length)) return; coda.push({ fig: (m.per || [])[0] || p.fig, mid, k: f.k, q: domandaCampo(f) }); }));
    if (!coda.length) { A.errore = "Questo modello è già compilato: puoi generarlo."; aggiorna(); return; }
    p.coll = p.coll || { coda: [], colleghi: [], fatti: [], modelli: [] };
    p.coll.attiva = true; p.coll.solo = mid; p.coll.coda = coda.slice(0, 25); if (!p.coll.modelli.includes(mid)) p.coll.modelli.push(mid);
    const M = msgsDi(pid); M.push({ r: "a", fig: coda[0].fig, t: `🎙️ Compiliamo insieme ${m.nome}: ti faccio ${p.coll.coda.length} domande, una alla volta. Rispondi a voce o scrivendo; di' «salta» se un dato non lo sai e «basta domande» per fermarti.`, d: Date.now() });
    put("ass_p_" + pid, M); salvaLista(); A.modulo = null; A.ptab = "chat"; prossimaDomanda(pid);
  }
  function prossimaDomanda(pid) {
    const p = pratica(pid); if (!p || !p.coll) return; const c = p.coll, M = msgsDi(pid);
    if (c.attiva && c.coda.length) {
      const d = c.coda[0]; M.push({ r: "a", fig: d.fig, t: "❓ " + d.q, dom: true, d: Date.now() }); put("ass_p_" + pid, M); aggiorna(); vaiUltimo();
      if (vocAuto()) leggi(d.q, pid + ":" + (M.length - 1), d.fig);
      const i = $("#ass-in"); if (i && !ctx.V.on) i.focus();
      return;
    }
    if (c.attiva && c.solo) { const mid = c.solo; c.attiva = false; delete c.solo; salvaLista(); if (MOD()[mid]) chiediIngresso(pid, { tipo: "doc", modo: "chat", fig: (MOD()[mid].per || [])[0] || p.fig, mid }, `📄 ${nomeFig((MOD()[mid].per || [])[0] || p.fig)}: «Abbiamo finito le domande per ${MOD()[mid].nome} (compilato ${completezza(p, mid) || "0%"}). Lo preparo?»`); return; }
    const nx = c.attiva && c.colleghi.find((x) => !c.fatti.includes(x.id));
    if (nx) {
      if (M.some((m) => m.req && m.req.stato === "attesa" && m.req.fig === nx.id)) return; // già in attesa di risposta
      chiediIngresso(pid, { tipo: "entra", modo: "colloquio", fig: nx.id, da: nx.da }, `🚪 ${nomeFig(nx.id)} bussa: «Posso entrare? ${nx.motivo || "Ho alcune domande per completare la pratica."}»`);
      return;
    }
    if (c.attiva && !M.some((m) => m.req && m.req.stato === "attesa" && m.req.tipo === "quadro")) chiediIngresso(pid, { tipo: "quadro", modo: "colloquio", fig: p.fig }, `🧭 ${nomeFig(p.fig)}: «Ho le informazioni che servono. Faccio il quadro finale con chi fa cosa?»`);
  }
  function rispostaColloquio(pid, testo) {
    const p0 = pratica(pid);
    if (p0 && p0.coll && eDomandaForte(testo) && !/^\s*(non (lo )?so|salta|passa|basta)/i.test(testo)) {
      // il cliente chiede qualcosa: rispondo per bene e poi riprendo la domanda lasciata in sospeso
      invia(testo, { dentroColloquio: true, cliente: true, tieniVoce: true }).then(() => { const M2 = msgsDi(pid); if (p0.coll.attiva && p0.coll.coda.length) { M2.push({ r: "v", k: "nota", t: "↩️ Riprendiamo il colloquio da dove eravamo", d: Date.now() }); put("ass_p_" + pid, M2); prossimaDomanda(pid); } });
      return;
    }
    const p = pratica(pid), c = p.coll, d = c.coda.shift(), M = msgsDi(pid);
    M.push({ r: "u", t: testo, d: Date.now() });
    if (/\b(basta|fine|chiudi(amo)?) (con le )?(domande|colloquio)\b/i.test(testo)) { c.coda = []; c.colleghi = []; }
    else if (/^\s*(non (lo )?so|salta|passa|dopo|non ce l'ho|non saprei)\b/i.test(testo)) M.push({ r: "v", k: "nota", t: "Domanda saltata: si completa più avanti", d: Date.now() });
    else if (d && d.mid && d.k) {
      const m = MOD()[d.mid], f = (m.sez || []).flatMap((s2) => s2.f).find((x) => x && x.k === d.k);
      if (f) { datiMod(p, d.mid)[d.k] = converti(f, testo); M.push({ r: "v", k: "nota", t: `✍️ ${m.nome} → ${f.l}`, d: Date.now() }); (p.fatti = p.fatti || []).push({ t: `${f.l}: ${String(testo).slice(0, 120)}`, fig: d.fig, d: Date.now() }); }
    } else if (d) { p.note = ((p.note || "") + `\n• ${d.q} → ${testo}`).trim(); M.push({ r: "v", k: "nota", t: "✍️ Annotato nelle note della pratica", d: Date.now() }); }
    p.agg = Date.now(); salvaLista(); put("ass_p_" + pid, M);
    prossimaDomanda(pid);
  }
  async function chiudiColloquio(pid) {
    const p = pratica(pid); if (!p || !p.coll) return; p.coll.attiva = false; salvaLista();
    const mods = p.coll.modelli.map((m) => `${MOD()[m].nome} (${completezza(p, m) || "0%"})`).join(", ");
    await invia(`Il colloquio con il cliente è finito. Con quello che ha detto e i dati raccolti nei moduli ricomponi il QUADRO per il cliente: 1) cosa abbiamo capito della sua situazione, 2) cosa facciamo e in che ordine, con chi se ne occupa ed enti coinvolti, 3) documenti che deve ancora portarci, 4) tempi e costi indicativi, 5) migliorie per risparmiare o fare prima. Documenti in preparazione: ${mods || "nessuno"}. In fondo una riga per ogni compito: COMPITO: <id del professionista> | <cosa fare> | <entro quando>`, { fig: p.fig, nascondi: true, intervento: "quadro finale", quadro: true, tieniVoce: true });
  }
  // ---------- accoglienza: riconosce il cliente, riprende il suo fascicolo o apre una nuova pratica nel posto giusto ----------
  const normN = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
  // pulizia una tantum: nomi salvati con una parola di troppo presa dal parlato (es. "Pasquale Manna Devo")
  (() => { const NO = /^(devo|deve|dobbiamo|vorrei|volevo|vuole|ho|abbiamo|avrei|per|sono|buongiorno|buonasera|salve|grazie|allora|quindi|chiedo|serve|vengo)$/i; let cambi = false;
    CL.forEach((c) => { const w = String(c.nome || "").trim().split(/\s+/), vecchio = c.nome; while (w.length > 2 && NO.test(w[w.length - 1])) w.pop(); if (w.join(" ") !== vecchio) { c.nome = w.join(" "); cambi = true; PR.forEach((p) => { if (p.cliente === c.id && p.titolo.startsWith(vecchio)) p.titolo = c.nome + p.titolo.slice(vecchio.length).replace(/^\s*[–-]?\s*fare\s*$/i, " – pratica"); }); } });
    if (cambi) { salvaClienti(); salvaLista(); } })();
  setTimeout(() => { if (unisciDoppioni()) aggiorna(); }, 0);
  // nessun doppione in rubrica: stessa persona = stesso nome (anche invertito) e codice fiscale uguale o mancante
  function unisciDoppioni() {
    let uniti = 0;
    for (let i = 0; i < CL.length; i++) for (let j = CL.length - 1; j > i; j--) {
      const a = CL[i], b = CL[j], na = normN(a.nome), nb = normN(b.nome);
      const stessoNome = na && (na === nb || na === nb.split(" ").reverse().join(" ")), cfOk = !a.cf || !b.cf || a.cf.toUpperCase() === b.cf.toUpperCase();
      if (!(stessoNome && cfOk) && !(a.cf && b.cf && a.cf.toUpperCase() === b.cf.toUpperCase())) continue;
      Object.keys(b).forEach((k) => { if (k !== "id" && !a[k] && b[k]) a[k] = b[k]; });
      PR.forEach((p) => { if (p.cliente === b.id) p.cliente = a.id; });
      CL.splice(j, 1); uniti++;
    }
    if (uniti) { salvaClienti(); salvaLista(); }
    return uniti;
  }
  function trovaCliente(c) {
    if (c.cf) { const x = CL.find((y) => (y.cf || "").toUpperCase() === c.cf); if (x) return x; }
    if (!c.nome) return null;
    const n = normN(c.nome), inv = n.split(" ").reverse().join(" ");
    return CL.find((y) => { const m = normN(y.nome); return m === n || m === inv; }) || CL.find((y) => { const m = normN(y.nome); return n.split(" ").length >= 2 && (m.startsWith(n + " ") || n.startsWith(m + " ")); }) || null;
  }
  function trovaPratica(cl, testo) {
    const aperte = PR.filter((p) => p.cliente === cl.id && p.stato === "aperta");
    if (!aperte.length) return null;
    const parole = normN(testo).split(" ").filter((w) => w.length > 4 && !STOP.has(w)), nomeCl = normN(cl.nome).split(" ");
    const sc = aperte.map((p) => { const tx = normN(p.titolo + " " + (p.note || "") + " " + msgsDi(p.id).filter((m) => m.r === "u").slice(0, 3).map((m) => m.t).join(" ")); return { p, s: parole.filter((w) => !nomeCl.includes(w) && tx.includes(w.slice(0, Math.max(5, w.length - 2)))).length }; }).sort((a, b) => b.s - a.s || b.p.agg - a.p.agg);
    if (sc[0].s >= 2) return sc[0].p;
    if (aperte.length === 1 && /\b(stessa pratica|di prima|pratica di|modific|cambiar|aggiorn|integr|ancora per|torno per|di nuovo)/i.test(testo)) return aperte[0];
    return null;
  }
  // il cliente fa domande? (non solo "apri la pratica"): allora prima si risponde, in modo completo
  const RE_DOM = /\b(come (si fa|faccio|funziona|posso|devo)|quanto (costa|costano|pago|ci vuole|tempo|si paga|si risparmia)|quanti|quale|quali|quando|perch[eé]|posso|possiamo|si pu[oò]|serve|servono|devo|dobbiamo|bisogna|conviene|cosa (devo|serve|succede|cambia|comporta|rischio)|[eè]'? possibile|ho diritto|mi spetta|spetta|rischio|rischia|mi spieg|vorrei (sapere|capire)|mi dica|mi dite|che differenza|meglio)\b/i;
  const eDomanda = (t) => /\?/.test(t) || RE_DOM.test(t);
  // durante il colloquio: è una domanda del cliente solo se ha il punto interrogativo o comincia come una domanda
  const eDomandaForte = (t) => /\?\s*$|\?\s/.test(t) || /^\s*(ma\s+|e\s+|scusi,?\s+|senta,?\s+)?(come|quanto|quanti|quale|quali|quando|perch[eé]|posso|possiamo|si pu[oò]|serve|devo|dobbiamo|bisogna|conviene|cosa|[eè]'? possibile|ho diritto|mi spieg|vorrei (sapere|capire)|che differenza)\b/i.test(t);
  const ISTR_CLIENTE = "IL CLIENTE TI HA FATTO DELLE DOMANDE. Rispondi direttamente al cliente, dandogli del lei, in modo ESAUSTIVO e COMPLETO: individua tutte le domande (anche quelle implicite) e rispondi a ognuna, numerandole se sono più di una; spiega con parole semplici (se usi un termine tecnico spiegalo), con esempi concreti, cosa si può fare e cosa no, tempi, costi indicativi (tasse, diritti, onorari tipici se li conosci), rischi e sanzioni, documenti da preparare, enti coinvolti e alternative. Non rimandare la risposta e non sostituirla con domande: se mancano dati, rispondi per i casi più probabili e chiedi alla fine al massimo 2 dati. Chiudi con 'Come possiamo aiutarla noi': cosa fa lo studio per lui, quali professionisti coinvolgiamo e il primo passo concreto, con tono cordiale e senza insistere.";
  // ---------- 🏷️ titolo da progetto: l'IA legge l'inizio della pratica e scrive «Richiesta – oggetto – luogo», poi il cliente ----------
  const pulisciTitolo = (t) => String(t || "").split("\n").map((x) => x.trim()).find(Boolean)?.replace(/\{\{[^}]*\}\}|\[[^\]]*\]/g, "").replace(/^(?:titolo\s*:\s*)/i, "").replace(/^["«“*#\s]+|["»”*.\s]+$/g, "").replace(/(\s*[–-]\s*)+$/, "").replace(/\s*[–-]\s*[–-]\s*/g, " – ").replace(/\s{2,}/g, " ").trim().slice(0, 80) || "";
  async function titolaPratica(pid, forza, tent = 0) {
    const p = pratica(pid); if (!p || p.corso || !haIA() || (!forza && (p.titMan || p.titAuto)) || (A.titIn = A.titIn || {})[pid]) return false;
    if (get("ass_riservato", false)) return false; // 🔒 v229 modalità riservata: il testo della pratica non va alle IA online nemmeno per il titolo
    if (A.attesa) { if (tent < 20) setTimeout(() => titolaPratica(pid, forza, tent + 1), 4000); return false; } // aspetta che finisca la risposta in corso
    const conv = msgsDi(pid).filter((m) => (m.r === "u" || m.r === "a") && m.t).slice(0, 6).map((m) => (m.r === "u" ? "Richiesta: " : "Studio: ") + String(m.t).replace(/\s+/g, " ").slice(0, 500)).join("\n");
    const imm = p.imm || {}, luogo = [imm.indirizzo, imm.comune].filter(Boolean).join(", "), fig = (FIGURE.find((x) => x.id === p.fig) || {}).nome || "";
    const src = conv || p.note || ""; if (src.trim().length < 8) return null; // niente da leggere: resta il titolo che c'è
    const vecchio = A.lavoro; A.lavoro = pid; A.titIn[pid] = true;
    try {
      const r = await rispondi(`Professionista: ${fig}.${luogo ? " Immobile: " + luogo + "." : ""}\nInizio della pratica:\n${src}`, { senzaStoria: true,
        sistema: "Dai un TITOLO DA PROGETTO a questa pratica di uno studio tecnico, come lo scriverebbe un geometra sulla copertina della cartella: tipo di richiesta o di pratica + oggetto + luogo (Comune o località, se noto). Esempi: «Richiesta acquisto terreno agricolo – Sant'Arpino», «CILA ristrutturazione bagno – Aversa», «SCIA antincendio capannone – Marcianise», «Voltura catastale appartamento – Caserta», «Successione e volture – Maddaloni», «Consulenza sanatoria veranda – Caserta». Massimo 65 caratteri, italiano, iniziale maiuscola. NIENTE nomi di persone (il cliente lo aggiunge l'app), niente virgolette, emoji o punto finale. Non inventare dati che non ci sono (se manca il luogo, ometti il luogo). Rispondi SOLO con il titolo." });
      const t = pulisciTitolo(r.testo); if (t.length < 6 || /^(non |mi dispiace|errore)/i.test(t)) return false;
      const q = pratica(pid); if (!q || (!forza && q.titMan)) return false;
      const cl = cliente(q.cliente); q.titolo = t + (cl && cl.nome && !t.includes(cl.nome) ? " – " + cl.nome : ""); q.titAuto = Date.now(); if (forza) q.titMan = false; salvaLista(); aggiorna(); return true;
    } catch (e) { return false; } finally { if (A.lavoro === pid) A.lavoro = vecchio; delete A.titIn[pid]; }
  }
  window.titolaPratica = titolaPratica;
  // 🧱 MEMORIA A STRATI (v210, idea presa da billion-context, MIT): nelle pratiche lunghe i messaggi vecchi della chat
  // diventano riassunti brevi (fatti, decisioni, numeri, cose in sospeso); gli ultimi 12 restano interi.
  // Così i tecnici non scordano l'inizio della pratica e alle IA gratuite si manda meno testo (più richieste al giorno).
  // Il testo vero NON si cancella: resta nella pratica e la «ricerca nella storia» ritrova i passaggi esatti quando servono.
  const STRATO_N = 20, STRATI_MAX = 8;
  const SIS_STRATO = "Sei l'archivista di uno studio tecnico. Riassumi questo pezzo di conversazione di una pratica per chi la riprenderà tra mesi. Scrivi SOLO un elenco puntato breve (massimo 120 parole) con: fatti accertati, decisioni prese, numeri e date (importi, superfici, scadenze, protocolli), documenti chiesti o consegnati, cose ancora in sospeso. Non inventare niente, non commentare, non salutare. Lascia i segnaposto {{…}} esattamente come sono.";
  const msgsStoria = (pid) => msgsDi(pid).filter((m) => m.r !== "v" && !m.att && !m.nr && typeof m.t === "string" && m.t.trim());
  const finoStrati = (p) => ((p && p.strati) || []).reduce((x, s) => Math.max(x, s.fino || 0), 0);
  async function stratiPratica(pid, tent = 0) {
    if (!get("ass_strati", true) || get("ass_riservato", false)) return false; // 🔒 v229 riservata: la conversazione non va online nemmeno per il riassunto
    const p = pratica(pid); if (!p || !haIA() || (A.stratIn = A.stratIn || {})[pid]) return false;
    if (A.attesa) { if (tent < 20) setTimeout(() => stratiPratica(pid, tent + 1), 5000); return false; } // aspetta che finisca la risposta in corso
    const tutti = msgsStoria(pid), fino = finoStrati(p);
    const nuovi = tutti.slice(0, Math.max(0, tutti.length - 12)).filter((m) => (m.d || 0) > fino);
    if (nuovi.length < STRATO_N) return false;
    const blocco = nuovi.slice(0, STRATO_N);
    const testo = maschera(blocco.map((m) => (m.r === "u" ? "Utente: " : `[${nomeFig(m.fig || p.fig)}] `) + String(m.t).replace(/\s+/g, " ").slice(0, 900)).join("\n"), pid);
    const vecchio = A.lavoro; A.lavoro = pid; A.stratIn[pid] = true; let ok = false;
    try {
      const r = await rispondi(`PRATICA: ${titoloAnon(p)}\nPEZZO DI CONVERSAZIONE DA RIASSUMERE (${blocco.length} messaggi):\n${testo}`, { leggero: true, senzaStoria: true, sistema: SIS_STRATO });
      const t = String(r.testo || "").trim(); if (t.length < 20 || /^(non |mi dispiace|errore)/i.test(t)) return false;
      const q = pratica(pid); if (!q) return false;
      q.strati = [...(q.strati || []), { da: blocco[0].d, fino: blocco[blocco.length - 1].d, n: blocco.length, t: t.slice(0, 1400), liv: 1 }];
      // strato superiore: quando i riassunti sono troppi, i 4 più vecchi diventano uno solo (come gli strati di un archivio)
      if (q.strati.length > STRATI_MAX) {
        const vec = q.strati.slice(0, 4);
        try {
          const r2 = await rispondi(`PRATICA: ${titoloAnon(q)}\nRIASSUNTI DA UNIRE (dal più vecchio):\n${vec.map((s) => s.t).join("\n---\n")}`, { leggero: true, senzaStoria: true, sistema: SIS_STRATO.replace("questo pezzo di conversazione", "questi riassunti in uno solo").replace("120 parole", "160 parole") });
          const t2 = String(r2.testo || "").trim();
          if (t2.length >= 20) q.strati = [{ da: vec[0].da, fino: vec[vec.length - 1].fino, n: vec.reduce((x, s) => x + (s.n || 0), 0), t: t2.slice(0, 1800), liv: Math.max(...vec.map((s) => s.liv || 1)) + 1 }, ...q.strati.slice(4)];
        } catch (e) {}
      }
      salvaLista(); ok = true; return true;
    } catch (e) { return false; } finally { if (A.lavoro === pid) A.lavoro = vecchio; delete A.stratIn[pid]; if (ok) setTimeout(() => stratiPratica(pid), 3000); } // non rubare A.lavoro a una risposta partita nel frattempo // se restano altri pezzi vecchi, continua
  }
  window.stratiPratica = stratiPratica;
  // 🔎 ricerca nella storia (l'altra metà dell'idea di billion-context): se la domanda parla di qualcosa detto molto prima,
  // l'app ritrova da sola i passaggi esatti dei messaggi vecchi (senza IA, a parole chiave) e li passa al tecnico.
  const PAROLE_VUOTE = new Set("della delle dello degli quale quali quando quanto questo questa quello quella sono siamo hanno abbiamo avete fatto fare fatta come cosa perché perche anche ancora dopo prima sempre tutto tutti tutta molto poco però pero allora quindi oppure nella nelle negli sulla sulle dalla dalle alla alle allo agli puoi posso devo deve vorrei serve grazie ciao".split(" "));
  function cercaStoria(vecchi, domanda, pid) {
    const parole = [...new Set(String(domanda || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length >= 5 && !PAROLE_VUOTE.has(w)))];
    if (!parole.length || !vecchi.length) return "";
    const min = parole.length >= 3 ? 2 : 1;
    const trov = vecchi.map((m) => { const tx = String(m.t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); const hit = parole.filter((w) => tx.includes(w)); return { m, tx, hit }; })
      .filter((x) => x.hit.length >= min).sort((a, b) => b.hit.length - a.hit.length || (b.m.d || 0) - (a.m.d || 0)).slice(0, 3);
    if (!trov.length) return "";
    const pezzi = trov.map(({ m, tx, hit }) => { const i = Math.max(0, tx.indexOf(hit[0]) - 150), s = String(m.t).replace(/\s+/g, " "); return `- ${m.d ? new Date(m.d).toLocaleDateString("it-IT") + " " : ""}${m.r === "u" ? "Utente" : nomeFig(m.fig)}: «${(i ? "…" : "") + s.slice(i, i + 450)}${s.length > i + 450 ? "…" : ""}»`; });
    return maschera(`\n\n=== PASSAGGI RITROVATI NELLA STORIA DELLA PRATICA (testo esatto di messaggi vecchi che c'entrano con la domanda: usali se servono) ===\n${pezzi.join("\n")}`, pid);
  }
  window.cercaStoria = cercaStoria;
  // una volta sola dopo l'aggiornamento: titoli da progetto anche per le pratiche già in corso (una richiesta all'IA per pratica, una alla volta).
  // Se l'IA non risponde (limite raggiunto, niente rete) si ferma e riprova alla prossima apertura dell'app.
  async function riordinaTitoliEsistenti() {
    if (get("ass_titoli_ok", false) || !haIA()) return;
    const L = PR.filter((p) => p.stato === "aperta" && !p.corso && !p.titMan && !p.titAuto);
    for (const p of L) { if ((await titolaPratica(p.id)) === false) return; }
    put("ass_titoli_ok", true);
  }
  setTimeout(() => { if (!window.__test_no_titoli) riordinaTitoliEsistenti(); }, 8000);
  return { ingressoAuto, quandoLibero, mostraIngresso, rispondiIngresso, nomeFig, sintesiCaso, apriColloquio, intervistaModello, rispostaColloquio, normN, trovaCliente, trovaPratica, eDomanda, ISTR_CLIENTE, titolaPratica, finoStrati, stratiPratica, cercaStoria };
};
