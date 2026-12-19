/* Cervello dei Comuni, delle fasi, delle checklist, stratega
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssCervelli2 = (ctx) => {
  const { get, put, A, haIA, PR, salvaLista, msgsDi, pratica, compila, oggi, normQ, nTit, rispondi, jsonDa, aggiorna, catDa, titoloDoc, prodotti, checklistDoc, testoPratica, titoloAnon, dIt, squadraLog, lezioniCervello, rifaiSeServe, faseDi, h24Attivo, h24Sync, doppioControllo, notificaLivello, maschera, quandoLibero, nomeFig } = ctx;
  // ---------- 🏛️ CERVELLO DEI COMUNI: una scheda per ogni comune dei clienti (regolamento, piano, sportello, oneri), verificata sul web ----------
  const kCom = (c) => normQ(String(c || "")).replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
  const COMUNI_VOCI = [["regolamento", "📘", "Regolamento edilizio"], ["piano", "🗺️", "Piano urbanistico"], ["sue", "🏢", "Sportello edilizia (SUE)"], ["oneri", "💶", "Oneri e diritti"], ["vincoli", "⛰️", "Vincoli frequenti"], ["note", "📝", "Da sapere"]];
  function comuniDaSeguire() { const S = new Map([["caserta", "Caserta"]]); PR.filter((p) => !p.corso && (p.imm || {}).comune).forEach((p) => { const k = kCom(p.imm.comune); if (k && !S.has(k)) S.set(k, p.imm.comune); }); return S; }
  // istruzioni del cervello dei Comuni: le stesse per il telefono e per l'ufficio H24 su Cloudflare
  const sisComuni = () => `Sei il cervello dei COMUNI di uno studio tecnico in provincia di Caserta. Per il Comune indicato prepara una scheda pratica per chi presenta pratiche edilizie (CILA, SCIA, permesso di costruire, sanatorie, agibilità). VERIFICA TUTTO CON LA RICERCA WEB e preferisci il sito ufficiale del Comune, l'albo pretorio, la Regione Campania e l'Amministrazione trasparente. Se un dato non lo trovi su una fonte ufficiale, lascia il campo vuoto: non inventare.
Rispondi SOLO con un oggetto JSON:
{"regolamento":{"t":"nome e data di approvazione del regolamento edilizio vigente (es. RUEC approvato con delibera n. … del …)","u":"link"},
"piano":{"t":"strumento urbanistico vigente (PUC/PRG/PdF), anno, eventuali varianti o PUC in adozione","u":"link"},
"sue":{"t":"come si presentano le pratiche (portale telematico, PEC, sportello) e a chi","u":"link"},
"oneri":{"t":"oneri di urbanizzazione, costo di costruzione e diritti di segreteria: delibera e importi principali se li trovi","u":"link"},
"vincoli":["vincoli frequenti nel territorio (paesaggistico, idrogeologico PSAI, sismico, siti UNESCO, centro storico…) in frasi brevi"],
"note":["cose utili da sapere per lavorare con questo Comune (moduli propri, prassi, tempi, novità recenti)"],
"fonti":[{"t":"titolo","u":"link"}]}`;
  function applicaComune(nome, j, meta) {
    const k = kCom(nome), C = get("ass_comuni", {}), prima = !!C[k];
    const lk = (x) => (x && /^https?:\/\//.test(x.u || "") ? x.u : ""), vv = (x) => (x && typeof x === "object" && !Array.isArray(x) ? { t: String(x.t || "").slice(0, 400), u: lk(x) } : { t: "", u: "" });
    C[k] = { nome, d: meta.d || Date.now(), web: !!meta.web, mod: meta.mod || "", h24: !!meta.h24, regolamento: vv(j.regolamento), piano: vv(j.piano), sue: vv(j.sue), oneri: vv(j.oneri), vincoli: (Array.isArray(j.vincoli) ? j.vincoli : []).map((x) => String(x).slice(0, 200)).slice(0, 6), note: (Array.isArray(j.note) ? j.note : []).map((x) => String(x).slice(0, 220)).slice(0, 6),
      fonti: [...(Array.isArray(j.fonti) ? j.fonti : []).filter((f) => f && /^https?:\/\//.test(f.u || "")).map((f) => ({ t: String(f.t || "fonte").slice(0, 80), u: f.u })), ...(meta.fonti || [])].slice(0, 8) };
    put("ass_comuni", C); squadraLog("comuni", `Scheda del Comune di ${nome} ${prima ? "aggiornata" : "preparata"}${meta.h24 ? " dall'ufficio H24" : ""}${C[k].web ? " (verificata sul web)" : " (senza verifica web: da ricontrollare)"}`);
  }
  async function cervelloComuni(nomeForza) {
    if (!haIA() || A.comIn) return false;
    const S = comuniDaSeguire(), C = get("ass_comuni", {});
    let nome = nomeForza;
    if (!nome) { const da = [...S.entries()].filter(([k]) => !C[k] || Date.now() - (C[k].d || 0) > 30 * 864e5).sort(([a], [b]) => ((C[a] || {}).d || 0) - ((C[b] || {}).d || 0))[0]; if (!da) return false; nome = da[1]; }
    A.comIn = kCom(nome); aggiorna();
    try {
      const dom = `Comune: ${nome} (Campania). Oggi è il ${oggi()}.`, opz = { senzaStoria: true, web: true, queryWeb: `Comune di ${nome} regolamento edilizio comunale vigente PUC PRG sportello unico edilizia oneri di urbanizzazione`, sistema: sisComuni() + lezioniCervello("comuni") };
      const r0 = await rispondi(dom, opz);
      const t = String(r0.testo || ""), j0 = (() => { try { return JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch (e) { return null; } })();
      if (!j0) throw new Error("risposta in formato sbagliato");
      const { j, r, probl, tent } = await rifaiSeServe("comuni", r0, j0, dom, opz);
      applicaComune(nome, j, { web: (r.web || []).length > 0, mod: r.modello, fonti: (r.web || []).map((w) => ({ t: w.title || "fonte", u: w.uri })) });
      if (tent > 1) squadraLog("comuni", `🔁 Comune di ${nome}: rifatta dopo il controllo${probl.length ? " (da verificare: " + probl.join("; ") + ")" : ""}`, !!probl.length);
      return true;
    } catch (e) { squadraLog("comuni", `Scheda del Comune di ${nome} non riuscita: ${e.message}`, true); return false; }
    finally { A.comIn = null; aggiorna(); }
  }
  function istrComune(p) {
    const c = (get("ass_comuni", {}))[kCom((p.imm || {}).comune || "")]; if (!c) return "";
    const r = (k, nome) => (c[k] && c[k].t ? `- ${nome}: ${c[k].t}${c[k].u ? " (" + c[k].u + ")" : ""}` : "");
    return `\n\n=== SCHEDA DEL COMUNE DI ${c.nome.toUpperCase()} (cervello dei Comuni, ${c.web ? "verificata sul web" : "NON verificata"} il ${dIt(c.d)}) ===\n${[r("regolamento", "Regolamento edilizio"), r("piano", "Piano urbanistico"), r("sue", "Come si presenta"), r("oneri", "Oneri e diritti"), c.vincoli.length ? "- Vincoli frequenti: " + c.vincoli.join("; ") : "", c.note.length ? "- Da sapere: " + c.note.join("; ") : ""].filter(Boolean).join("\n")}\nUsala per le regole locali (distanze, altezze, parcheggi, moduli, oneri) e cita il regolamento comunale quando serve; se un dato decisivo manca, dillo.`;
  }

  // ---------- 🧭 CERVELLO DELLE FASI: ogni fase ha il suo responsabile e i suoi compiti (come le agenzie di permessi americane) ----------
  const FASE_RUOLI = {
    nuova: { chi: ["geometra", "architetto", "ingegnere"], cosa: ["Raccogliere dati e documenti del cliente", "Controllare lo stato legittimo dell'immobile", "Fissare il sopralluogo"] },
    corso: { chi: [], cosa: ["Controllare norme e regolamento del Comune", "Preparare elaborati e relazioni", "Completare la checklist dei requisiti"] },
    cliente: { chi: [], cosa: ["Mandare il sollecito con quello che manca", "Spiegare al cliente perché serve e le scadenze"] },
    inviata: { chi: ["geometra", "ingegnere", "architetto"], cosa: ["Controllare protocollo ed esito sullo sportello del Comune", "Rispondere alle richieste di integrazione", "Tenere d'occhio i termini (silenzio-assenso, 30/60 giorni)"] },
    chiusa: { chi: [], cosa: ["Fine lavori e agibilità (SCA)", "Aggiornamento del catasto se serve", "Passare il cliente al cervello «Dopo la pratica»"] },
  };
  function respFase(p) { const f = faseDi(p), team = [p.fig, ...(p.team || [])]; return ((p.resp || {})[f]) || ((FASE_RUOLI[f] || {}).chi || []).find((id) => team.includes(id)) || p.fig; }
  function istrFase(p) {
    const f = faseDi(p), R = FASE_RUOLI[f] || { cosa: [] }, nomeF = (ctx.FASI.find((x) => x[0] === f) || [, f])[1];
    return `\n\n=== FASE DELLA PRATICA (cervello delle fasi) ===\nFase attuale: ${nomeF}${p.faseD ? " dal " + dIt(p.faseD) : ""}. Responsabile di questa fase: ${nomeFig(respFase(p))}. Compiti della fase: ${R.cosa.join("; ")}.\nSe sei il responsabile, chiudi indicando il prossimo passo concreto di questa fase e chi lo fa.`;
  }

  // ---------- 📋 CERVELLO DELLE CHECKLIST: i requisiti della pratica, con norma e articolo accanto a ogni voce ----------
  const sisCkn = () => `Sei il cervello delle CHECKLIST di uno studio tecnico in provincia di Caserta. Per QUESTA pratica prepara la lista dei REQUISITI e dei passaggi obbligatori (titolo edilizio giusto, asseverazioni, distanze e altezze, vincoli e nulla osta, sismica, energia, sicurezza, catasto, oneri, scadenze), da 6 a 15 voci, nell'ordine in cui si affrontano.
Accanto a OGNI voce metti la norma e l'articolo esatti (nazionali, regionali della Campania o del regolamento comunale) e un link ufficiale (Normattiva, Gazzetta, Regione, Comune). VERIFICA CON LA RICERCA WEB che siano in vigore oggi. Niente voci senza norma: se una norma non la trovi, non mettere la voce.
Rispondi SOLO con un array JSON: [{"t":"cosa bisogna fare o verificare, in una frase","norma":"es. D.P.R. 380/2001","art":"es. art. 22, comma 1","link":"URL ufficiale","fase":"nuova|corso|inviata|chiusa"}]`;
  const ctxPratica = (p) => { const im = p.imm || {}, c = (get("ass_comuni", {}))[kCom(im.comune || "")]; return `${maschera(testoPratica(p), p.id).replace(/\s+/g, " ").slice(0, 1800)}${obiettivoDi(p) ? "\nObiettivo del cliente: " + maschera(obiettivoDi(p), p.id).slice(0, 300) : ""}${c && c.regolamento.t ? "\nRegolamento edilizio comunale: " + c.regolamento.t : ""}`; };
  function applicaCkn(pid, L, meta) {
    const q = pratica(pid); if (!q || !Array.isArray(L)) return false;
    const fatte = new Set(((q.ckn || {}).voci || []).filter((v) => v.ok).map((v) => nTit(v.t)));
    q.ckn = { d: meta.d || Date.now(), web: !!meta.web, mod: meta.mod || "", h24: !!meta.h24, voci: L.filter((v) => v && v.t && v.norma).slice(0, 15).map((v) => ({ t: String(v.t).slice(0, 220), norma: String(v.norma).slice(0, 80), art: String(v.art || "").slice(0, 60), link: /^https?:\/\//.test(v.link || "") ? v.link : "", fase: FASE_RUOLI[v.fase] ? v.fase : "corso", ok: fatte.has(nTit(v.t)) || undefined })), fonti: (meta.fonti || []).slice(0, 6) };
    salvaLista(); squadraLog("checklist", `Checklist con le norme ${q.ckn.voci.length ? "pronta" : "vuota"} per «${titoloAnon(q)}» (${q.ckn.voci.length} voci${q.ckn.web ? ", verificate sul web" : ", senza verifica web"}${meta.h24 ? ", dall'ufficio H24" : ""})`);
    return true;
  }
  async function cervelloChecklist(pid, manuale) {
    const p = pratica(pid); if (!p || p.corso || !haIA() || (A.cknIn = A.cknIn || {})[pid]) return false;
    A.cknIn[pid] = true; aggiorna();
    try {
      const im = p.imm || {};
      const dom = `PRATICA: ${ctxPratica(p)}${im.comune ? "\nComune: " + im.comune + " (Campania)" : ""}${im.categoria ? "\nCategoria catastale: " + im.categoria : ""}\nOggi è il ${oggi()}.`, opz = { senzaStoria: true, web: true,
        queryWeb: `${maschera(p.titolo, pid).replace(/\{\{[^}]+\}\}/g, "")} requisiti documenti norme DPR 380/2001 ${im.comune || "Campania"}`, sistema: sisCkn() + lezioniCervello("ckn") };
      const r0 = await rispondi(dom, opz);
      const t = String(r0.testo || ""); let L0 = []; try { L0 = JSON.parse(t.slice(t.indexOf("["), t.lastIndexOf("]") + 1)); } catch (e) { throw new Error("risposta in formato sbagliato"); }
      const { j: L, r, probl, tent } = await rifaiSeServe("ckn", r0, L0, dom, opz);
      const fatto = applicaCkn(pid, L, { web: (r.web || []).length > 0, mod: r.modello, fonti: (r.web || []).map((w) => ({ t: w.title, u: w.uri })) });
      if (tent > 1) squadraLog("checklist", `🔁 Checklist di «${titoloAnon(p)}» rifatta dopo il controllo${probl.length ? " (da verificare: " + probl.join("; ") + ")" : ""}`, !!probl.length);
      return fatto;
    } catch (e) { if (manuale) A.cknErr = e.message === "CHIAVE" ? "Serve una chiave IA (tocca 🔑)." : "Non sono riuscito adesso: riprova tra poco."; squadraLog("checklist", "Checklist non riuscita: " + e.message, true); return false; }
    finally { delete A.cknIn[pid]; aggiorna(); }
  }

  // ---------- 🧭 CERVELLO STRATEGA: per ogni pratica, da A a B, le strade possibili confrontate (più veloce, più economica,
  // che rende o fa risparmiare di più) con gli abbinamenti di bonus, agevolazioni e procedure, e una raccomandazione. Verificato sul web.
  const sisStrat = () => `Sei lo STRATEGA di uno studio tecnico multidisciplinare in provincia di Caserta: furbo, intraprendente, aggiornatissimo, «scaltro come una volpe». L'obiettivo dello studio è aiutare il cliente nel modo migliore e portare a casa il risultato.
Per QUESTA pratica capisci da dove parte il cliente (A) e dove vuole arrivare (B). Poi trova da 2 a 3 STRADE davvero diverse per arrivarci e CONFRONTALE: la più veloce, la più economica, quella che rende o fa risparmiare di più (o la più sicura). Cerca gli ABBINAMENTI furbi: bonus e detrazioni cumulabili, contributi, procedure semplificate, interventi da fare insieme per spendere meno o recuperare di più, tempi giusti per presentare.
VERIFICA CON LA RICERCA WEB su fonti ufficiali (Normattiva, Gazzetta, Agenzia delle Entrate, ENEA, GSE, Regione Campania, Comune) che tutto sia in vigore oggi. Niente invenzioni: se una cosa non è confermata non metterla. I costi sono stime: dillo.
Rispondi SOLO con un oggetto JSON:
{"da":"situazione di partenza in una frase","a":"obiettivo del cliente in una frase","strade":[{"nome":"nome breve","tipo":"veloce|economica|rende|sicura","passi":["passo 1","passo 2"],"tempi":"stima","costi":"stima per il cliente","resa":"risparmio, guadagno o valore ottenuto","rischi":"cosa può andare storto","bonus":["bonus o agevolazioni abbinati"],"norme":["norma e articolo"]}],"consiglio":"quale strada conviene e perché, in 2 frasi","subito":"la prima cosa da fare domani","serve":"dati da chiedere al cliente per decidere, o vuoto","fonti":[{"t":"titolo","u":"link ufficiale"}]}`;
  function applicaStrat(pid, j, meta) {
    const q = pratica(pid); if (!q || !j || !Array.isArray(j.strade)) return false;
    const T = { veloce: "⚡", economica: "💶", rende: "📈", sicura: "🛡️" }, cl = (x, n) => String(x || "").slice(0, n), arr = (x, n) => (Array.isArray(x) ? x : []).map((y) => cl(y, 200)).slice(0, n);
    q.strat = { d: meta.d || Date.now(), web: !!meta.web, mod: meta.mod || "", h24: !!meta.h24, ctrl: meta.ctrl || null, da: cl(j.da, 240), a: cl(j.a, 240), consiglio: cl(j.consiglio, 500), subito: cl(j.subito, 240), serve: cl(j.serve, 240),
      strade: j.strade.slice(0, 3).map((x) => ({ nome: cl(x.nome, 80), tipo: T[x.tipo] ? x.tipo : "sicura", passi: arr(x.passi, 8), tempi: cl(x.tempi, 120), costi: cl(x.costi, 160), resa: cl(x.resa, 200), rischi: cl(x.rischi, 200), bonus: arr(x.bonus, 5), norme: arr(x.norme, 5) })),
      fonti: [...(Array.isArray(j.fonti) ? j.fonti : []).filter((f) => f && /^https?:\/\//.test(f.u || "")).map((f) => ({ t: cl(f.t || "fonte", 80), u: f.u })), ...(meta.fonti || [])].slice(0, 8) };
    if (!q.obiettivo && q.strat.a.length > 10) q.obiettivo = { t: q.strat.a, da: "stratega", d: Date.now() };
    q.nuoviAvvisi = (q.nuoviAvvisi || 0) + 1; salvaLista();
    squadraLog("stratega", `${q.strat.strade.length} strade confrontate per «${titoloAnon(q)}»${meta.h24 ? " dall'ufficio H24" : ""}${meta.ctrl && meta.ctrl.esito === "dubbio" ? " (il doppio controllo ha dei dubbi)" : ""}`);
    return true;
  }
  async function cervelloStratega(pid, manuale) {
    const p = pratica(pid); if (!p || p.corso || !haIA() || (A.strIn = A.strIn || {})[pid]) return false;
    A.strIn[pid] = true; aggiorna();
    try {
      const im = p.imm || {}, vt = ((p.vant || {}).voci || []).slice(0, 6).map((v) => v.tit).join("; ");
      const dom = `PRATICA (segue: ${nomeFig(p.fig)}${(p.team || []).length ? ", squadra: " + p.team.map(nomeFig).join(", ") : ""}): ${ctxPratica(p)}${im.comune ? "\nComune: " + im.comune + " (Campania)" : ""}${im.categoria ? "\nCategoria catastale: " + im.categoria : ""}${vt ? "\nVantaggi già trovati per questo cliente: " + vt : ""}\nOggi è il ${oggi()}.`, opz = { senzaStoria: true, web: true,
        queryWeb: `${maschera(p.titolo, pid).replace(/\{\{[^}]+\}\}/g, "")} bonus agevolazioni procedura più veloce ${new Date().getFullYear()} ${im.comune || "Campania"}`, sistema: sisStrat() + lezioniCervello("strat") };
      const r0 = await rispondi(dom, opz);
      const t = String(r0.testo || ""); let j0 = null; try { j0 = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch (e) { throw new Error("risposta in formato sbagliato"); }
      const { j, r, probl, tent } = await rifaiSeServe("strat", r0, j0, dom, opz);
      let ctrl = null;
      if (get("ass_doppio", true) && (j.strade || []).length) { try { const c = await doppioControllo(`Consiglio: ${j.consiglio}\n${j.strade.map((x, i) => `S${i + 1} ${x.nome}: ${(x.passi || []).join("; ")} — norme: ${(x.norme || []).join(", ")} — bonus: ${(x.bonus || []).join(", ")}`).join("\n")}`, { evita: r.modello, max: 6, queryWeb: String(j.consiglio || "").slice(0, 150) }); ctrl = { esito: c.esito, punti: c.punti, mod: c.mod, web: c.web, d: c.d }; } catch (e) { if (e.message === "ANNULLATO") throw e; } }
      if (probl.length && !(ctrl && ctrl.esito === "dubbio")) ctrl = { esito: "dubbio", punti: probl.slice(0, 4), mod: "controllo dello studio", web: (r.web || []).length > 0, d: Date.now() };
      if (tent > 1) squadraLog("stratega", `🔁 Strategia di «${titoloAnon(p)}» rifatta dopo il controllo${probl.length ? " (da verificare: " + probl.join("; ") + ")" : ""}`, !!probl.length);
      return applicaStrat(pid, j, { web: (r.web || []).length > 0, mod: r.modello, ctrl, fonti: (r.web || []).map((w) => ({ t: w.title, u: w.uri })) });
    } catch (e) { if (manuale) A.strErr = e.message === "CHIAVE" ? "Serve una chiave IA (tocca 🔑)." : "Non sono riuscito adesso: riprova tra poco."; squadraLog("stratega", "Strategia non riuscita: " + e.message, true); return false; }
    finally { delete A.strIn[pid]; aggiorna(); }
  }
  function istrStrat(p) {
    const k = p.strat; if (!k || !(k.strade || []).length) return "";
    return maschera(`\n\n=== STRATEGIA DELLO STUDIO (cervello stratega, ${dIt(k.d)}${k.ctrl && k.ctrl.esito === "dubbio" ? ", il doppio controllo ha dei dubbi: ricontrolla" : ""}) ===\nDa: ${k.da}\nA: ${k.a}\n${k.strade.map((x, i) => `Strada ${i + 1} «${x.nome}» (${x.tipo}): ${x.passi.join(" → ")}. Tempi ${x.tempi}; costi ${x.costi}; resa ${x.resa}; rischi ${x.rischi}${x.bonus.length ? "; bonus " + x.bonus.join(", ") : ""}${x.norme.length ? "; norme " + x.norme.join(", ") : ""}`).join("\n")}\nConsiglio: ${k.consiglio}\nTienine conto: se una novità o un dato nuovo cambia la strada migliore, dillo subito.`, p.id);
  }
  function bloccoStrat(p) {
    const k = p.strat, inC = (A.strIn || {})[p.id], T = { veloce: "⚡", economica: "💶", rende: "📈", sicura: "🛡️" };
    if (!k) return `<details class="ass-fsez"><summary>🧭 Strategia: le strade possibili</summary><p class="ass-nota">Lo stratega trova 2-3 strade per arrivare al risultato (la più veloce, la più economica, quella che rende di più), con gli abbinamenti di bonus e agevolazioni, verificate sul web. Lo fa da solo, anche di notte con l'ufficio H24.</p><button class="mini ass-si" data-ass-strat="${p.id}"${inC ? " disabled" : ""}>${inC ? "⏳ Sto studiando…" : "🧭 Studia le strade adesso"}</button>${A.strErr ? `<small class="ass-nota">⚠️ ${esc(A.strErr)}</small>` : ""}</details>`;
    return `<details class="ass-fsez" open><summary>🧭 Strategia: ${k.strade.length} strade <small>${dIt(k.d)}</small>${k.ctrl && k.ctrl.esito === "dubbio" ? " ⚠️" : ""}</summary>${k.da || k.a ? `<p class="ass-nota"><b>Da:</b> ${esc(k.da)}<br><b>A:</b> ${esc(k.a)}</p>` : ""}${k.strade.map((x) => `<div class="ass-cvoce"><b>${T[x.tipo] || "•"} ${esc(x.nome)}</b><p>${x.passi.map((y, i) => `${i + 1}. ${esc(y)}`).join("<br>")}</p><small>⏱ ${esc(x.tempi || "-")} · 💶 ${esc(x.costi || "-")} · 📈 ${esc(x.resa || "-")}</small>${x.bonus.length ? `<small>🎁 ${x.bonus.map(esc).join(", ")}</small>` : ""}${x.norme.length ? `<small>⚖️ ${x.norme.map(esc).join(", ")}</small>` : ""}${x.rischi ? `<small>⚠️ ${esc(x.rischi)}</small>` : ""}</div>`).join("")}${k.consiglio ? `<p><b>💡 Consiglio:</b> ${esc(k.consiglio)}</p>` : ""}${k.subito ? `<p><b>👉 Domani:</b> ${esc(k.subito)}</p>` : ""}${k.serve ? `<p class="ass-nota">❓ Da chiedere al cliente: ${esc(k.serve)}</p>` : ""}${k.ctrl && k.ctrl.esito === "dubbio" ? `<p class="ass-nota">⚠️ Il doppio controllo ha dei dubbi: ${(k.ctrl.punti || []).map(esc).join(" · ")}</p>` : ""}<small class="ass-nota">${k.h24 ? "Preparata dall'ufficio H24" : "Preparata"} il ${dIt(k.d)}${k.web ? ", verificata sul web" : ", senza verifica web: ricontrolla"}${(k.fonti || []).length ? " · " + k.fonti.slice(0, 4).map((f) => `<a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(f.t)}</a>`).join(", ") : ""}. I costi sono stime.</small><button class="mini" data-ass-strat="${p.id}"${inC ? " disabled" : ""}>${inC ? "⏳ Sto studiando…" : "🔄 Ristudia"}</button></details>`;
  }
  function istrCkn(p) {
    const k = p.ckn; if (!k || !(k.voci || []).length) return "";
    return maschera(`\n\n=== CHECKLIST DEI REQUISITI (cervello delle checklist, ${dIt(k.d)}${k.vecchia ? ", DA RIFARE: " + k.vecchia : ""}) ===\n${k.voci.map((v) => `- [${v.ok ? "fatto" : "da fare"}] ${v.t} — ${v.norma}${v.art ? ", " + v.art : ""}`).join("\n")}`, p.id);
  }
  function bloccoCkn(p) {
    const k = p.ckn, inC = (A.cknIn || {})[p.id];
    if (!k) return `<details class="ass-fsez"><summary>⚖️ Requisiti con la norma</summary><p class="ass-nota">Il cervello delle checklist prepara la lista dei requisiti di questa pratica con la norma e l'articolo accanto a ogni voce, verificati sul web.</p><button class="mini ass-si" data-ass-ckn="${p.id}"${inC ? " disabled" : ""}>${inC ? "⏳ Sto preparando…" : "📋 Prepara la checklist (1 richiesta)"}</button>${A.cknErr ? `<small class="ass-nota">⚠️ ${esc(A.cknErr)}</small>` : ""}</details>`;
    const fatte = k.voci.filter((v) => v.ok).length;
    return `<details class="ass-fsez"${k.vecchia ? " open" : ""}><summary>⚖️ Requisiti con la norma <small>${fatte}/${k.voci.length}</small>${k.vecchia ? " ⚠️" : ""}</summary>${k.vecchia ? `<p class="ass-nota">⚠️ Da rifare: ${esc(k.vecchia)}.</p>` : ""}${k.voci.map((v, i) => `<button class="ass-chk ass-chk-${v.ok ? "ok" : "manca"}" data-ass-cknv="${p.id}|${i}">${v.ok ? "✅" : "❌"} <span>${esc(v.t)}<small>${esc(v.norma)}${v.art ? ", " + esc(v.art) : ""}${v.link ? ` · <a href="${esc(v.link)}" target="_blank" rel="noopener">testo</a>` : ""}</small></span></button>`).join("")}<small class="ass-nota">Preparata il ${dIt(k.d)}${k.web ? ", verificata sul web" : ", senza verifica web: ricontrolla"}. Si rifà da sola quando una di queste norme cambia.</small><button class="mini" data-ass-ckn="${p.id}"${inC ? " disabled" : ""}>${inC ? "⏳ Sto rifacendo…" : "🔄 Rifai"}</button></details>`;
  }

  // ---------- 🎯 OBIETTIVO DEL CLIENTE (v209, idea dal post di F. Rieseberg sull'«altitudine»): il risultato che il cliente vuole,
  // non il modulo. Lo scrive il titolare, oppure i tecnici (riga «OBIETTIVO: …») o lo stratega appena lo capiscono; tutti lavorano per quello.
  function estraiObiettivo(t, p, chi) {
    let ob = ""; t = String(t || "").replace(/^[ \t]*OBIETTIVO:[ \t]*(.+)$/gim, (x, y) => { ob = ob || y.replace(/\*\*/g, "").trim(); return ""; }).replace(/\n{3,}/g, "\n\n").trim();
    if (p && ob.length > 10 && !p.obiettivo) { p.obiettivo = { t: ob.slice(0, 300), da: "tecnico", fig: chi, d: Date.now() }; salvaLista(); }
    return t;
  }
  const obiettivoDi = (p) => (p && p.obiettivo && p.obiettivo.t) || "";
  function istrObiettivoPratica(p) {
    const fatti = window.Fatti ? maschera(window.Fatti.istruzione(p.id)) : ""; // 🕰️ v238 fatti con stato: attuali, superati, da verificare
    const o = obiettivoDi(p); if (!o) return fatti;
    return fatti + maschera(`\n\n=== OBIETTIVO DEL CLIENTE (il risultato da raggiungere, non il modulo${p.obiettivo.da === "titolare" ? "; scritto dal titolare" : ""}) ===\n${o}\nOgni risposta deve avvicinare questo risultato: di' sempre qual è il passo dopo e cosa potrebbe bloccarlo.`, p.id);
  }
  function bloccoObiettivo(p) {
    const o = p.obiettivo;
    if (A.obpEdit === p.id) return `<div class="ass-fsez ass-obp"><b>🎯 Obiettivo del cliente</b><textarea id="ass-obp-t" rows="3" placeholder="es. Far partire i lavori del bagno entro marzo, spendendo meno di 15.000 euro e recuperando metà con il bonus casa">${esc(o ? compila(o.t, p.id) : "")}</textarea><div class="ass-vbtn"><button class="mini ass-si" data-ass-obpsalva="${p.id}">Salva</button><button class="mini" data-ass-obpannulla>Annulla</button></div></div>`;
    return `<div class="ass-fsez ass-obp"><b>🎯 Obiettivo del cliente</b><div class="hm-es"><button class="chip" data-pronto-ascolta="${p.id}">🔊 Ascolta il punto</button><button class="chip" data-pronto-zitto>⏹ Ferma</button></div>${o ? `<p>${esc(compila(o.t, p.id))}</p><small class="ass-nota">${o.da === "titolare" ? "Scritto da te" : o.da === "stratega" ? "Capito dallo stratega" : "Capito da " + esc(nomeFig(o.fig))} il ${dIt(o.d)}. Tutti i tecnici lavorano per questo risultato.</small>` : `<p class="ass-nota">Il risultato che il cliente vuole davvero, non il modulo (es. «lavori finiti entro marzo, spendendo poco e senza rischi»). I tecnici lo scrivono da soli appena lo capiscono, oppure scrivilo tu.</p>`}<button class="mini" data-ass-obp="${p.id}">✏️ ${o ? "Cambia" : "Scrivilo"}</button></div>`;
  }

  // ---------- 🧑‍⚖️ PROVA DEL FUNZIONARIO (v209, idea dal post di F. Rieseberg: «non far giudicare il modello da se stesso», serve un giudice
  // esterno e una squadra con un «red team» che FA il lavoro, non lo recita). Prima che la pratica parta, il funzionario più severo
  // dell'ente fa l'istruttoria vera e cerca ogni motivo per bocciarla o chiedere integrazioni, con il rimedio. Automatico: quando la pratica
  // cambia, quando si prepara un documento, quando passa a «In corso» o «Inviata»; anche ad app chiusa con l'ufficio H24. Sempre col web.
  const sisFunz = () => `Sei il FUNZIONARIO ISTRUTTORE più severo dell'ente che riceverà questa pratica (Sportello unico per l'edilizia del Comune, Genio civile, Soprintendenza, Agenzia delle Entrate-Territorio, ASL, Vigili del fuoco, ENEA, GSE: scegli tu quello giusto). Lavori in Campania, provincia di Caserta.
Il tuo lavoro è trovare OGNI motivo per bocciare la pratica, sospenderla o chiedere integrazioni PRIMA che venga presentata: documenti o elaborati che mancano, asseverazioni e firme, titolo edilizio sbagliato, stato legittimo dell'immobile, conformità urbanistica e catastale, vincoli (paesaggistico, sismico, idrogeologico, beni culturali), distanze e altezze, oneri e diritti di segreteria, norme superate, sentenze del TAR e del Consiglio di Stato contrarie, termini e scadenze.
Non recitare una parte: FAI l'istruttoria come la fa un funzionario vero, voce per voce, sui dati della pratica. VERIFICA CON LA RICERCA WEB su fonti ufficiali che le norme che usi siano in vigore oggi. Non inventare problemi: se una cosa è a posto non segnalarla; se un dato decisivo manca, il rischio è che il funzionario lo chieda, e lo scrivi.
Rispondi SOLO con un oggetto JSON:
{"ente":"chi istruisce la pratica","esito":"passa|integrazioni|bocciata","giudizio":"in una frase, come lo scriverebbe il funzionario","rischi":[{"t":"cosa non va o cosa chiederebbe","grav":"alta|media|bassa","norma":"norma e articolo","rimedio":"cosa fare PRIMA di presentare per evitarlo"}],"fonti":[{"t":"titolo","u":"link ufficiale"}]}`;
  // documenti della pratica SENZA nomi: categorie dei caricati, titoli dei preparati, voci che mancano
  function elencoDoc(p) {
    const D = A.docs[p.id] ? A.docs[p.id].filter((d) => !d.escluso).map((d) => catDa(d)) : (p.docCat || []);
    if (A.docs[p.id]) p.docCat = D.slice(0, 40);
    const cont = {}; D.forEach((c) => { cont[c] = (cont[c] || 0) + 1; });
    const prep = prodotti(p.id).map((x) => maschera(String(titoloDoc(x.m) || "").replace(/^\S+\s/, ""), p.id) + (x.m.st ? " (" + x.m.st + ")" : "")).slice(-10);
    const manca = checklistDoc(p).filter((c) => c.st === "manca").map((c) => c.t).slice(0, 12);
    return [`caricati: ${Object.keys(cont).length ? Object.entries(cont).map(([c, n]) => `${c} (${n})`).join(", ") : "nessuno"}`, `preparati dallo studio: ${prep.length ? prep.join("; ") : "nessuno"}`, manca.length ? `ancora da avere: ${manca.join("; ")}` : ""].filter(Boolean).join("\n");
  }
  function domandaFunz(p) {
    const im = p.imm || {}, nomeF = (ctx.FASI.find((x) => x[0] === faseDi(p)) || [, faseDi(p)])[1], ck = ((p.ckn || {}).voci || []);
    return `PRATICA (fase: ${nomeF}; segue: ${nomeFig(p.fig)}): ${ctxPratica(p)}${im.comune ? "\nComune: " + im.comune + " (Campania)" : ""}${im.categoria ? "\nCategoria catastale: " + im.categoria : ""}\nDOCUMENTI:\n${elencoDoc(p)}${ck.length ? "\nREQUISITI GIÀ SEGNATI: " + ck.map((v) => `[${v.ok ? "fatto" : "da fare"}] ${v.t} (${v.norma})`).join("; ").slice(0, 1500) : ""}${p.strat && p.strat.consiglio ? "\nSTRADA SCELTA: " + maschera(p.strat.consiglio, p.id) : ""}\nOggi è il ${oggi()}.`;
  }
  const funzServe = (p) => !!p && p.stato === "aperta" && !p.corso && !!(msgsDi(p.id).length || (p.fatti || []).length) &&
    (!p.funz || (p.funzPresto && Date.now() - p.funz.d > 36e5) || ((p.agg || 0) > (p.funz.agg || 0) + 6e4 && Date.now() - p.funz.d > 864e5) || Date.now() - p.funz.d > 7 * 864e5);
  function applicaFunz(pid, j, meta) {
    const q = pratica(pid); if (!q || !j || !Array.isArray(j.rischi)) return false;
    const cl = (x, n) => String(x || "").replace(/\*\*/g, "").slice(0, n), G = { alta: 1, media: 1, bassa: 1 };
    const sistemati = new Set(((q.funz || {}).rischi || []).filter((r) => r.ok).map((r) => nTit(r.t)));
    const rischi = j.rischi.filter((r) => r && r.t).slice(0, 10).map((r) => ({ t: cl(r.t, 240), grav: G[r.grav] ? r.grav : "media", norma: cl(r.norma, 100), rimedio: cl(r.rimedio, 260), ok: sistemati.has(nTit(r.t)) || undefined }));
    const alti = rischi.filter((r) => r.grav === "alta" && !r.ok);
    q.funz = { d: meta.d || Date.now(), agg: q.agg || 0, web: !!meta.web, mod: meta.mod || "", h24: !!meta.h24, ente: cl(j.ente, 80), giudizio: cl(j.giudizio, 300),
      esito: ["passa", "integrazioni", "bocciata"].includes(j.esito) ? j.esito : alti.length ? "integrazioni" : "passa", rischi,
      fonti: [...(Array.isArray(j.fonti) ? j.fonti : []).filter((f) => f && /^https?:\/\//.test(f.u || "")).map((f) => ({ t: cl(f.t || "fonte", 80), u: f.u })), ...(meta.fonti || [])].slice(0, 6) };
    delete q.funzPresto; if (q.funz.esito !== "passa") q.nuoviAvvisi = (q.nuoviAvvisi || 0) + 1; salvaLista();
    squadraLog("funzionario", `Prova del funzionario su «${titoloAnon(q)}»: ${q.funz.esito === "passa" ? "passa" : q.funz.esito === "bocciata" ? "la boccerebbe" : "chiederebbe integrazioni"} (${alti.length} rischi alti${q.funz.web ? ", verificata sul web" : ""}${meta.h24 ? ", dall'ufficio H24" : ""})`);
    // il telefono suona solo se c'è da sistemare qualcosa di serio; l'ufficio H24 manda già la sua notifica
    if (!meta.h24 && alti.length && get("ass_avvisi", "si") === "si") notificaLivello(q.prio === 1 || q.funz.esito === "bocciata" ? "urgente" : "attenzione", "funzionario", titoloAnon(q), [q.funz.giudizio ? maschera(q.funz.giudizio, q.id) : "", ...alti.slice(0, 3).map((r) => "• " + maschera(r.t, q.id)), "👉 Apri la pratica: per ogni rischio c'è il rimedio."], { pid: q.id, fonte: "Il funzionario dello studio" + (q.funz.ente ? " (" + q.funz.ente + ")" : "") });
    return true;
  }
  async function cervelloFunzionario(pid, manuale) {
    const p = pratica(pid); if (!p || p.corso || !haIA() || (A.fzIn = A.fzIn || {})[pid]) return false;
    A.fzIn[pid] = true; aggiorna();
    try {
      const r = await rispondi(domandaFunz(p), { senzaStoria: true, web: true, sistema: sisFunz(),
        queryWeb: `${maschera(p.titolo, pid).replace(/\{\{[^}]+\}\}/g, "")} istruttoria documenti richiesti integrazioni ${(p.imm || {}).comune || "Campania"}` });
      const j = jsonDa(r.testo); if (!j) throw new Error("risposta in formato sbagliato");
      return applicaFunz(pid, j, { web: (r.web || []).length > 0, mod: r.modello, fonti: (r.web || []).map((w) => ({ t: w.title, u: w.uri })) });
    } catch (e) { if (e.message === "ANNULLATO") throw e; if (manuale) A.fzErr = e.message === "CHIAVE" ? "Serve una chiave IA (tocca 🔑)." : "Non sono riuscito adesso: riprova tra poco."; squadraLog("funzionario", "Prova del funzionario non riuscita: " + e.message, true); return false; }
    finally { delete A.fzIn[pid]; aggiorna(); }
  }
  // come una persona vera: appena la pratica è pronta per un passo importante, il funzionario la ripassa da solo
  function funzionarioPresto(p) {
    if (!p || p.stato !== "aperta" || p.corso) return; p.funzPresto = true; salvaLista();
    if (h24Attivo()) { h24Sync().catch(() => {}); return; } // ci pensa l'ufficio H24 al prossimo giro (entro un'ora)
    clearTimeout(A.fzTimer); A.fzTimer = setTimeout(() => quandoLibero(() => { if (funzServe(p)) cervelloFunzionario(p.id, false).catch(() => {}); }), 20000);
  }
  function istrFunz(p) {
    const k = p.funz; if (!k || !(k.rischi || []).length) return "";
    const aperti = k.rischi.filter((r) => !r.ok); if (!aperti.length) return "";
    return maschera(`\n\n=== PROVA DEL FUNZIONARIO (${dIt(k.d)}${k.ente ? ", " + k.ente : ""}: ${k.esito === "passa" ? "passerebbe" : k.esito === "bocciata" ? "la boccerebbe" : "chiederebbe integrazioni"}) ===\n${aperti.map((r) => `- [${r.grav}] ${r.t}${r.norma ? " (" + r.norma + ")" : ""} → rimedio: ${r.rimedio}`).join("\n")}\nAiuta il titolare a sistemare questi rischi PRIMA di presentare la pratica; quando ne risolvi uno, dillo.`, p.id);
  }
  function bloccoFunz(p) {
    const k = p.funz, inC = (A.fzIn || {})[p.id];
    const btn = `<button class="mini${k ? "" : " ass-si"}" data-ass-funz="${p.id}"${inC ? " disabled" : ""}>${inC ? "⏳ Sta facendo l'istruttoria…" : k ? "🔄 Rifai la prova adesso" : "🧑‍⚖️ Fai la prova adesso"}</button>${A.fzErr ? `<small class="ass-nota">⚠️ ${esc(A.fzErr)}</small>` : ""}`;
    if (!k) return `<details class="ass-fsez"><summary>🧑‍⚖️ Prova del funzionario</summary><p class="ass-nota">Prima che la pratica parta, il funzionario più severo dell'ente fa l'istruttoria e cerca ogni motivo per bocciarla o chiedere integrazioni, con il rimedio per ognuno. Lo fa da solo, come una persona vera: quando la pratica cambia, quando prepari un documento e prima dell'invio, anche di notte con l'ufficio H24.</p>${btn}</details>`;
    const E = { passa: "🟢 passa", integrazioni: "🟠 chiederebbe integrazioni", bocciata: "🔴 la boccerebbe" }, aperti = k.rischi.filter((r) => !r.ok);
    return `<details class="ass-fsez"${k.esito !== "passa" && aperti.length ? " open" : ""}><summary>🧑‍⚖️ Prova del funzionario: ${E[k.esito] || k.esito} <small>${aperti.length} da sistemare · ${dIt(k.d)}</small></summary>${k.ente || k.giudizio ? `<p class="ass-nota">${k.ente ? `<b>${esc(k.ente)}:</b> ` : ""}${esc(compila(k.giudizio, p.id))}</p>` : ""}${k.rischi.map((r, i) => `<button class="ass-chk ass-fzr ass-chk-${r.ok ? "ok" : "manca"}" data-ass-funzr="${p.id}|${i}">${r.ok ? "✅" : `<b class="ass-fzg ass-fzg-${r.grav}">${{ alta: "grave", media: "media", bassa: "lieve" }[r.grav]}</b>`} <span>${esc(compila(r.t, p.id))}<small>${r.norma ? esc(r.norma) + " · " : ""}rimedio: ${esc(compila(r.rimedio || "-", p.id))}</small></span></button>`).join("")}<small class="ass-nota">${k.web ? "✅ verificata sul web" : "⚠️ senza verifica web"}${k.h24 ? " · dall'ufficio H24" : ""}${k.mod ? " · " + esc(k.mod) : ""}. Tocca un rischio quando l'hai sistemato.${(k.fonti || []).length ? " Fonti: " + k.fonti.slice(0, 4).map((f) => `<a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(f.t)}</a>`).join(" · ") : ""}</small>${btn}</details>`;
  }

  return { COMUNI_VOCI, comuniDaSeguire, sisComuni, applicaComune, cervelloComuni, istrComune, FASE_RUOLI, respFase, istrFase, sisCkn, ctxPratica, applicaCkn, cervelloChecklist, sisStrat, applicaStrat, cervelloStratega, istrStrat, bloccoStrat, istrCkn, bloccoCkn, estraiObiettivo, istrObiettivoPratica, bloccoObiettivo, sisFunz, domandaFunz, funzServe, applicaFunz, cervelloFunzionario, funzionarioPresto, istrFunz, bloccoFunz };
};
