/* Ufficio H24 e chat che non si perde
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssUfficioH24 = (ctx) => {
  const { FIGURE, K, get, put, A, libere, haIA, nuovoId, PR, salvaLista, msgsDi, pratica, tx, addDoc, delDoc, caricaDocs, STRUMENTI, AZIONI, CL, salvaClienti, cliente, tecnico, compila, oggi, scaldaNotizie, normQ, ponte, segnaCF, chiama, rispondi, normTag, jsonOk, md, MOD, azzeraSez, PAROLE, smista, aggiorna, NON_DOC, titoloDoc, prodotti, checklistDoc, caricaPdfLib, pulisciWA, testoInPdf, preparaStudio, applicaStudio, studioSettore, studioSettoriGiro, kNorma, OPP_RX, testoPratica, sisSmist, titoloAnon, dubbia, dIt, normeDellaPratica, comuniDaSeguire, sisComuni, applicaComune, sisCkn, ctxPratica, applicaCkn, sisStrat, applicaStrat, sisFunz, domandaFunz, funzServe, applicaFunz, istrTraguardi, lezioniSquadra, FASI, faseDi, titolare, SERA_MAX, seraAttiva, praticheSerali, preparaSera, applicaSera, studioSerale, bloccoSera, problema, risolto, sisCtrl, doppioControllo, ctrlHtml, notificaLivello, invia, modelloTTS, domaniNove, pulisciAudio, annota, maschera, quandoLibero, nomeFig, ricordaRichiesta, leggiFaldoneUno, exifInfo } = ctx;
  // ---------- 🏢 UFFICIO H24 su Cloudflare: lo stesso Worker del ponte, con il KV «STUDIO» e un orario Cron ----------
  // L'app manda una copia ANONIMA delle pratiche aperte (le stesse domande mascherate che già vanno alle IA) e le chiavi;
  // il Worker ogni ora fa ripensare una pratica a un tecnico, notifica subito e l'app ritira i risultati quando si apre.
  const h24On = () => !!ponte() && get("ass_h24", "si") === "si";
  const h24Pw = () => { let x = get("ass_h24_pw", ""); if (!x) { const a = new Uint8Array(24); crypto.getRandomValues(a); x = [...a].map((b) => b.toString(16).padStart(2, "0")).join(""); put("ass_h24_pw", x); } return x; };
  const h24Stato = () => get("ass_h24_stato", {});
  // v422: «acceso» si misura al momento in cui l'app ha guardato l'ufficio (visto), non adesso: prima, a telefono fermo da 3 ore, la copia in memoria invecchiava e il semaforo diventava rosso anche se il Cron lavorava
  const h24Attivo = () => { const s = h24Stato(); return !!(h24On() && s.ultimo && Math.min(Date.now(), s.visto || Date.now()) - s.ultimo < 3 * 36e5); };
  // v422: rilegge lo stato vero dal ponte (al più ogni 5 minuti) e ritocca il semaforo senza ridisegnare la pagina
  function h24Rinfresca() {
    const s = h24Stato(); if (!h24On() || !ponte() || A.h24Rinf || Date.now() - (s.visto || 0) < 5 * 6e4) return; A.h24Rinf = 1;
    h24Chiama("risultati").then(() => { const b = $("#ass-h24-badge"), c = $("#ass-h24-card"), att = Date.now() - (h24Stato().ultimo || 0) < 3 * 36e5; if (b) { b.className = att ? "ass-ok" : "ass-manca"; b.textContent = att ? "✅ Al lavoro" : "❌ Non ancora acceso"; } if (c) c.classList.toggle("on", att); }).catch(() => {}).finally(() => { A.h24Rinf = 0; });
  }
  async function h24Chiama(az, corpo) {
    const r = await fetch(ponte() + "/studio/" + az, { method: corpo ? "POST" : "GET", headers: { "x-studio": h24Pw(), ...(corpo ? { "Content-Type": "application/json" } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.ok) throw new Error(d.errore === "password" ? "password diversa: l'ufficio è collegato a un altro telefono" : d.errore === "manca il KV STUDIO" ? "manca il KV «STUDIO» nel Worker (passo 2)" : d.errore || "il ponte non risponde (codice " + r.status + ")");
    if (d.stato) put("ass_h24_stato", Object.assign({}, d.stato, { visto: Date.now() }));
    return d;
  }
  window.h24Chiama = h24Chiama;
  async function h24Sync() {
    if (!h24On()) return;
    const P = PR.filter((p) => p.stato === "aperta" && !p.corso && (msgsDi(p.id).length || (p.fatti || []).length)).sort((a, b) => (a.prio || 2) - (b.prio || 2)).slice(0, 40).map((p) => {
      const x = preparaSera(p); return { id: p.id, fig: p.fig, figNome: x.f.nome, titolo: titoloAnon(p), domanda: x.domanda, sistema: x.sistema, queryWeb: x.queryWeb, seraD: (p.sera || {}).d || 0, prio: p.prio || 2 };
    });
    const chiavi = {}; ["key", "okey", "gkey", "ckey", "zkey", "kkey", "rkey", "nkey", "lkey", "tkey", "jkey", "pokey", "xkey", "fkey", "clkey", "vakey"].forEach((k) => { chiavi[k] = get(K[k], ""); }); chiavi.omod = get("ass_omod", "");
    if (!libere()) { chiavi.kkey = chiavi.kkey || null; }
    const ntfy = get("ass_avvisi", "si") === "si" && (!window.Notifiche || window.Notifiche.cfg().ntfy) ? await fetch("data/catasto/config.json").then((x) => x.json()).then((c) => c.topic_avvisi || "").catch(() => "") : "";
    // ☀️ v203: agenda anonima per il Buongiorno su Telegram (scadenze dei prossimi giorni, urgenze del capo, pratiche ferme)
    const agenda = PR.filter((p) => p.stato === "aperta" && !p.corso).slice(0, 60).map((p) => ({ id: p.id, titolo: titoloAnon(p), prio: p.prio || 2, fase: faseDi(p), agg: p.agg || 0, perche: (p.capo || {}).perche || "",
      compiti: (p.compiti || []).filter((c) => !c.ok && c.d).sort((a, b) => a.d.localeCompare(b.d)).slice(0, 3).map((c) => ({ t: maschera(c.t, p.id).slice(0, 120), d: c.d, h: c.h || "" })) }));
    // 📬 v207: impronte ANONIME di tutte le pratiche per lo SMISTATORE del Worker (notizie nuove → pratiche, ogni ora anche ad app chiusa)
    const impronte = [...PR.filter((p) => p.stato === "aperta" && !p.corso), ...PR.filter((p) => p.stato !== "aperta" && !p.corso).sort((a, b) => (b.agg || 0) - (a.agg || 0)).slice(0, 10)].slice(0, 25)
      .map((p) => { const ap = p.stato === "aperta", base = { id: p.id, titolo: titoloAnon(p), stato: ap ? "aperta" : "archiviata", fig: nomeFig(p.fig), t: maschera(testoPratica(p), p.id).replace(/\s+/g, " ").slice(0, 380), comune: (p.imm || {}).comune || "" };
        // 🧭⚖️📋 v207: per i cervelli H24 (stratega, norme con la data, checklist) le pratiche aperte portano anche il contesto ANONIMO
        return ap ? Object.assign(base, { ctx: ctxPratica(p), prio: p.prio || 2, creata: p.creata || p.d || 0, categoria: (p.imm || {}).categoria || "", team: (p.team || []).map(nomeFig).join(", "), norme: normeDellaPratica(p).map((x) => kNorma(x.k)).slice(0, 15), serveCkn: !p.ckn || !!p.ckn.vecchia, stratD: (p.strat || {}).d || 0, serveFunz: funzServe(p), funzPresto: !!p.funzPresto, fzDom: funzServe(p) ? domandaFunz(p) : "", vant: ((p.vant || {}).voci || []).slice(0, 6).map((v) => v.tit).join("; ") }) : base; });
    const comuni = [...comuniDaSeguire().entries()].map(([k, nome]) => ({ k, nome, d: ((get("ass_comuni", {}))[k] || {}).d || 0 }));
    // ✈️ v212: i tecnici per il tasto «🧑‍🔧 Tecnico» di Telegram (solo nome e mestiere)
    // 📚 v226: con le fonti, le parole del settore (Telegram sceglie il tecnico giusto) e lo studio quotidiano già preparato
    const figure = FIGURE.map((f) => ({ id: f.id, nome: f.nome, ic: f.ic, ruolo: String(f.ruolo || "").slice(0, 300), parole: (PAROLE[f.id] || []).slice(0, 40), studio: preparaStudio(f) }));
    // 🤝 v218: la storia ANONIMA dei clienti per l'amico di fiducia (niente nome, telefono, email, CF: solo «[cliente]», tipo e Comune)
    const amici = get("ass_amici", "si") !== "si" ? [] : CL.filter((c) => c.nome && (PR.some((p) => p.cliente === c.id) || (c.profilo || []).length))
      .map((c) => ({ c, att: PR.some((p) => p.cliente === c.id && p.stato === "aperta"), d: (c.amico || {}).d || 0 }))
      .sort((a, b) => (b.att - a.att) || a.d - b.d).slice(0, 20)
      .map(({ c, att, d }) => { try { const x = preparaAmico(c); return { id: c.id, rif: x.rif, figNome: x.R.nome, ic: x.R.ic, attivo: att, d, domanda: x.domanda, sistema: x.sistema, queryWeb: x.queryWeb }; } catch (e) { problema("L'amico di fiducia", e); return null; } }).filter(Boolean);
    await h24Chiama("sync", { pratiche: P, agenda, impronte, comuni, figure, amici, missioni: window.Missioni ? window.Missioni.perH24() : [], sisMiss: window.Missioni ? window.Missioni.SIS : "", sisSmist: sisSmist(), sisStrat: sisStrat(), sisComuni: sisComuni(), sisCkn: sisCkn(), sisFunz: sisFunz(), chiavi, ntfy, notif: window.Notifiche ? window.Notifiche.perH24() : undefined, app: new URL(location.pathname, location.origin).href, sisCtrl: sisCtrl(4), lezioni: lezioniSquadra(), quando: Date.now() });
    put("ass_h24_sync", Date.now());
    // 👥 v214: le pagine dei clienti si aggiornano da sole (solo se è cambiato qualcosa)
    for (const p of PR.filter((x) => x.cli && x.cli.tok)) { try { if (!A.docs[p.id]) await caricaDocs(p.id); await pubblicaCliente(p, false); } catch (e) { problema("Pagina per il cliente", e); break; } }
  }
  window.h24Sync = h24Sync;
  async function h24Ritira() {
    if (!h24On()) return 0;
    const d = await h24Chiama("risultati"), presi = []; let n = 0;
    for (const x of d.risultati || []) {
      const p = pratica(x.pid);
      if (p && x.j && !((p.sera || {}).d > x.d)) { await applicaSera(x.pid, x.j, { modello: x.mod, web: x.web || [] }, x.ctrl, false); if (p.sera) p.sera.rid = x.id; if (!x.j.nulla) n++; }
      presi.push(x.id);
    }
    for (const x of d.chat || []) { const r = rispostaUfficio(x); if (r !== null) presi.push(x.id); if (r) n++; }
    // 🤝 v218: studi degli amici di fiducia fatti dall'ufficio H24 (la notifica l'ha già mandata l'ufficio)
    for (const x of d.amici || []) { if (applicaAmico(x.cid, x.testo, { web: x.web || [], mod: x.mod, ctrl: x.ctrl, rif: x.rif, auto: true, h24: true, d: x.d })) n++; presi.push(x.id); }
    for (const x of d.missioni || []) { try { if (window.Missioni && window.Missioni.applicaH24(x)) n++; } catch (e) { /* una missione che sbaglia non ferma il ritiro */ } presi.push(x.id); }
    if (d.amiciSt) put("ass_amici_h24", d.amiciSt);
    presi.push(...(await daTelegram(d)));
    presi.push(...(await daPaginaCliente(d)));
    // 📬 v207: notizie collegate dallo SMISTATORE del Worker: entrano nella memoria della pratica (niente messaggi in chat:
    // il tecnico le ha già studiate nel giro dell'ufficio e la soluzione arriva in «Portato da casa»)
    for (const h of d.smist || []) { const p = pratica(h.pid); if (p) { p.opp = p.opp || {}; if (!(p.opp.avvisati || []).includes(h.nid)) { p.opp.avvisati = [...(p.opp.avvisati || []), h.nid].slice(-100); p.nuoviAvvisi = (p.nuoviAvvisi || 0) + 1; (p.fatti = p.fatti || []).push({ t: `📬 Novità del ${String(h.data || "").split("-").reverse().join("/")} collegata dallo smistatore: «${h.nt}» (${h.f}${h.u ? ", " + h.u : ""}). Perché: ${h.perche}`, fig: p.fig, d: h.d || Date.now() }); n++; } } presi.push(h.id); }
    if (d.smistSt) put("ass_smist_h24", d.smistSt);
    // 🧭🏛️📋⚖️ v207: risultati dei cervelli che hanno lavorato su Cloudflare
    for (const x of d.cervelli || []) {
      const meta = { d: x.d, web: (x.web || []).length > 0, mod: x.mod, h24: true, ctrl: x.ctrl, fonti: (x.web || []).map((w) => ({ t: w.title, u: w.uri })) };
      if (x.tipo === "strat") { if (applicaStrat(x.pid, x.j, meta)) n++; }
      else if (x.tipo === "comuni") applicaComune(x.nome, x.j, meta);
      else if (x.tipo === "ckn") applicaCkn(x.pid, x.j, meta);
      else if (x.tipo === "funz") { if (applicaFunz(x.pid, x.j, meta)) n++; }
      else if (x.tipo === "norma") { const p = pratica(x.pid), id = x.k + "@" + x.dal; if (p && !(p.nrmVisti || []).includes(id)) { p.nrmVisti = [...(p.nrmVisti || []), id].slice(-200); (p.fatti = p.fatti || []).push({ t: `⚖️ Dal ${x.dal.split("-").reverse().join("/")} è cambiato ${x.breve}${x.nome ? " (" + x.nome + ")" : ""} con ${x.atto}${(x.art || []).length ? " (" + x.art.slice(0, 4).join(", ") + ")" : ""}. La pratica era partita il ${dIt(p.creata || p.d || Date.now())}: va controllato quale versione si applica.`, fig: p.fig, d: Date.now(), norma: x.k, dal: x.dal }); if (p.ckn && Date.parse(x.dal) > (p.ckn.d || 0)) p.ckn.vecchia = `${x.breve} è cambiato il ${x.dal.split("-").reverse().join("/")}`; salvaLista(); } }
      presi.push(x.id);
    }
    if (d.cervelliSt) put("ass_cervelli_h24", d.cervelliSt);
    // 📚 v226: studio dei settori fatto dall'ufficio H24
    for (const x of d.studioSet || []) { applicaStudio(x.fig, x.testo, x.web, { d: x.d, h24: true }); presi.push(x.id); }
    if (d.studioSetSt) { put("ass_studio_set_h24", d.studioSetSt); if (d.studioSetSt.errore && Date.now() - (d.studioSetSt.ultimo || 0) < 3 * 36e5 && !Object.values(d.studioSetSt.fatte || {}).some((t) => Date.now() - t < 864e5)) problema("Studio dei settori nell'ufficio H24", new Error(d.studioSetSt.errore)); }
    if ((d.smist || []).length) salvaLista();
    // domande affidate che l'ufficio non ha più (né in attesa né pronte): ripartono dall'app
    if (Array.isArray(d.attesa)) PR.forEach((p) => msgsDi(p.id).forEach((m) => { if (m.r === "u" && m.uff && !d.attesa.includes(p.id + ":" + m.d) && !(d.chat || []).some((x) => x.uD === m.d) && Date.now() - m.uff > 2 * 6e4) { delete m.uff; m.att = true; put("ass_p_" + p.id, msgsDi(p.id)); } }));
    if (presi.length) { await h24Chiama("presi", { ids: presi }); aggiorna(); }
    return n;
  }
  async function h24Giro() { try { await h24Ritira(); await h24Sync(); A.h24Err = ""; } catch (e) { A.h24Err = e.message; }
    try { const d = await (await fetch(ponte() + "/")).json(); put("ass_h24_chatok", !!(d && d.chat && d.ufficio)); segnaCF(d); } catch (e) {} }
  // ---------- 💬 chat che non si perde: se chiudi l'app mentre un tecnico risponde, la domanda passa all'ufficio H24 ----------
  const chatId = (c) => c.pid + ":" + c.uD;
  function h24ChatPresa(c) { if (h24On()) h24Chiama("presi", { ids: [chatId(c)] }).catch(() => {}); }
  function h24Affida() {
    const c = A.chatCorrente; if (!c || c.affidato || !c.msgs || !h24On() || get("ass_h24_chatok", false) !== true || !navigator.sendBeacon) return false;
    const p = pratica(c.pid); if (!p) return false;
    const msgs = c.msgs.map((m) => ({ role: m.role, content: String(m.content || "") })), peso = () => new TextEncoder().encode(JSON.stringify(msgs)).length;
    while (peso() > 56000 && msgs.length > 2) msgs.splice(1, 1); // via i messaggi più vecchi (la domanda e le istruzioni restano)
    if (peso() > 56000) msgs[0].content = msgs[0].content.slice(0, 24000);
    const corpo = JSON.stringify({ pw: h24Pw(), id: chatId(c), pid: c.pid, uD: c.uD, titolo: titoloAnon(p), fig: nomeFig(c.fig), msgs });
    let ok = false; try { ok = navigator.sendBeacon(ponte() + "/studio/chat", new Blob([corpo], { type: "text/plain" })); } catch (e) { ok = false; }
    if (!ok) return false;
    c.affidato = true; const M = msgsDi(c.pid), um = M.find((m) => m.r === "u" && m.d === c.uD); if (um) { um.uff = Date.now(); put("ass_p_" + c.pid, M); }
    return true;
  }
  window._h24Affida = h24Affida;
  // risposta finita dall'ufficio: va nella chat sotto la domanda, con i FATTI salvati nella memoria della pratica
  function rispostaUfficio(x) {
    const p = pratica(x.pid); if (!p) return false;
    const M = msgsDi(x.pid), um = M.find((m) => m.r === "u" && m.d === x.uD);
    if (!um || !(um.att || um.nr || um.uff || um.coda)) return false; // già risposto dall'app
    if (A.chatCorrente && A.chatCorrente.uD === x.uD && A.attesa) return null; // l'app ci sta ancora lavorando: decide lei
    let t = normTag(String(x.testo || "")); const nuovi = [];
    t = t.replace(/^[ \t]*(FATT[OI])(?: (?:DEL )?CLIENTE)?[ \t]*:[ \t]*(.+)$/gm, (y, a, t2) => { nuovi.push(t2.trim().slice(0, 200)); return ""; }).replace(/^[ \t]*(COMPITO|COINVOLGI|DOCUMENTO|CALCOLO|CERVELLO|NUOVA COMPETENZA|DECISIONE|LEZIONE|TAPPA|APPRESO|APRI):.*$/gm, "").trim();
    if (nuovi.length) { p.fatti = p.fatti || []; nuovi.forEach((t2) => { if (!p.fatti.some((y) => y.t.toLowerCase() === t2.toLowerCase())) p.fatti.push({ t: t2, fig: um.a || p.fig, d: Date.now() }); }); }
    delete um.att; delete um.nr; delete um.uff; delete um.coda;
    const k = M.indexOf(um); M.splice(k + 1, 0, { r: "a", fig: um.a || p.fig, t, mod: (x.mod || "IA") + " · ufficio H24", d: x.d || Date.now(), uff: true });
    put("ass_p_" + x.pid, M); p.agg = Date.now(); p.n = M.length; salvaLista();
    return true;
  }
  // all'apertura: i messaggi rimasti senza risposta (app chiusa a metà, o in coda) ripartono da soli
  async function riprendiSospesi() {
    if (A.attesa) return; // c'è già un lavoro in corso: ci si ripensa al prossimo ritorno nell'app
    if (h24On()) { try { await h24Ritira(); } catch (e) {} }
    if (A.attesa) return;
    const L = []; PR.forEach((p) => { if (p.stato !== "aperta") return; msgsDi(p.id).forEach((m) => { if (m.r === "u" && (m.att || m.coda)) L.push([p.id, m]); }); });
    for (const [pid, m] of L) {
      if (A.chatCorrente && A.chatCorrente.uD === m.d) continue;
      if (A.coda.some((j) => j.opz && j.opz.uD === m.d)) continue;
      if (m.uff && Date.now() - m.uff < 75 * 6e4 && h24On()) continue; // ci sta lavorando l'ufficio (al massimo fino al giro dell'ora)
      m.tent = (m.tent || 0) + 1; if (m.tent > 4) { delete m.att; delete m.coda; m.nr = true; m.tent = 0; put("ass_p_" + pid, msgsDi(pid)); continue; } // dopo 4 riprese a vuoto non si insiste: resta «Nessuna IA ha risposto» con il tasto Riprova
      if (m.nrp || !haIA()) { delete m.att; delete m.coda; m.nr = true; put("ass_p_" + pid, msgsDi(pid)); continue; }
      delete m.uff; invia(m.t, { pid, cliente: !!m.cli, fig: m.a, uD: m.d, tieniVoce: true });
    }
    if (L.length) aggiorna();
  }
  window._riprendiSospesi = riprendiSospesi;
  document.addEventListener("ia-cambiata", () => { if (A.impost || A.avvisi) setTimeout(() => aggiorna(), 50); }); // un cambio dell'IA in un punto aggiorna subito le impostazioni dello Studio aperte
  // v384 SORVEGLIANTE delle chat (Francesco: «si è fermata una chat vecchia»): la ripresa dei messaggi in sospeso non parte più solo una volta a 4 s ma ogni 30 s,
  // quando l'app torna visibile e appena un lavoro finisce; e se un lavoro resta fermo sullo stesso passo per 6 minuti (IA che non risponde mai) lo si ferma e il messaggio si riprova da solo.
  let _sig = "", _sigDa = 0;
  function sorvegliaChat() {
    if (document.hidden || window.__test_no_ripresa) return;
    try { scaldaNotizie(); } catch (e) { /* mai fermare l'app */ }
    if (A.attesa) {
      const s = String(A.passo || "") + "|" + String(A.inCorso || "") + "|" + A.coda.length;
      if (s !== _sig) { _sig = s; _sigDa = Date.now(); }
      else if (Date.now() - _sigDa > 6 * 60e3) { _sigDa = Date.now(); A.annullato = true; try { if (window.Locale && Locale.ferma) Locale.ferma(); if (A.ctrl) A.ctrl.abort(); (A.ctrls || []).forEach((c) => c.abort()); } catch (e) { /* ok */ } if (window.Popup) window.Popup.toast("Un lavoro era fermo da 6 minuti: l'ho fermato, il messaggio si riprova"); }
    } else { _sig = ""; riprendiSospesi().catch(() => {}); }
  }
  setTimeout(() => { try { scaldaNotizie(); } catch (e) { /* ok */ } }, 2500);
  setInterval(sorvegliaChat, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(sorvegliaChat, 800); });
  setTimeout(() => { if (!window.__test_no_ripresa) riprendiSospesi(); }, 4000);
  window.addEventListener("pagehide", () => h24Affida());
  async function provaUfficio() {
    const out = $("#ass-esito-h24"), sc = (h) => { if (out) out.innerHTML = h; };
    if (!ponte()) { sc("Prima crea il ponte e incolla il suo indirizzo qui sopra."); return; }
    sc("⏳ Collego l'ufficio e gli mando le pratiche aperte (senza nomi)…");
    try { await h24Sync(); await h24Chiama("ora", {}); if (!get("ass_h24_collegato", 0)) put("ass_h24_collegato", Date.now()); sc(`✅ Ufficio collegato: ${PR.filter((p) => p.stato === "aperta" && !p.corso).length} pratiche aperte in studio. Il primo tecnico ci sta già pensando; poi lavora da solo ogni ora, anche col telefono spento.`); }
    catch (e) { sc("❌ " + esc(e.message)); }
  }
  // 🔍 controllo completo dal telefono: ponte, memoria STUDIO, password, pratiche ricevute, giri automatici ogni ora
  async function controllaUfficio() {
    const R = [], sc = () => { const out = $("#ass-esito-h24"); if (out) out.innerHTML = R.join("<br>"); }, hm = (t) => new Date(t).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    if (!ponte()) { R.push("❌ Manca l'indirizzo del ponte (passo 8)."); return sc(); }
    R.push("⏳ Controllo…"); sc(); R.length = 0;
    try { const r = await fetch(ponte() + "/"), d = await r.json(); R.push(d.ponte ? "✅ Ponte raggiungibile" : "❌ All'indirizzo non risponde il ponte: ricontrolla l'indirizzo (passo 8)"); if (!d.ponte) return sc();
      R.push(d.ufficio ? "✅ Memoria STUDIO collegata" : "❌ Manca la memoria STUDIO (passo 9), oppure nel Worker c'è ancora il codice vecchio (ricopialo, passo 7)"); if (!d.ufficio) return sc();
      segnaCF(d); R.push(d.ai ? "✅ IA di Cloudflare accesa (gratis, anche per l'ufficio, la dettatura e le foto)" : "🆕 IA di Cloudflare spenta: aggiungi l'associazione «Workers AI» chiamata AI (passo 4 qui sotto)"); R.push(d.browser ? "✅ Lettura delle pagine accesa (i tecnici leggono anche le pagine fatte in JavaScript, gratis 10 minuti al giorno)" : "🆕 Lettura delle pagine spenta: aggiungi l'associazione «Browser Run» chiamata BROWSER (passo 5 qui sotto)");
      put("ass_h24_chatok", !!d.chat); R.push(d.chat ? "✅ Finisce le risposte della chat anche se chiudi l'app" : "🆕 Ricopia il codice del ponte (passo 1 qui sotto): così l'ufficio finisce anche le risposte della chat quando chiudi l'app"); }
    catch (e) { R.push("❌ Il ponte non risponde: ricontrolla l'indirizzo (passo 8)"); return sc(); }
    let st = {};
    try { await h24Sync(); const d = await h24Chiama("risultati"); st = d.stato || {}; R.push("✅ Password giusta: l'ufficio è tuo"); R.push(`✅ Pratiche aperte ricevute (senza nomi): ${st.inStudio || PR.filter((p) => p.stato === "aperta" && !p.corso).length}`); if ((d.risultati || []).length) R.push(`📬 ${d.risultati.length} risultati pronti: li porto adesso nelle pratiche`); }
    catch (e) { R.push("❌ " + esc(e.message)); return sc(); }
    let col = get("ass_h24_collegato", 0); if (!col) { col = Date.now(); put("ass_h24_collegato", col); }
    if (!st.ultimo) R.push("⏳ Nessun giro ancora: tocca «🏢 Collega l'ufficio» e ricontrolla tra un'ora");
    else {
      R.push(`🕒 Giri fatti: ${st.giri || 0} · ultimo: ${hm(st.ultimo)}${st.ultimoOk ? " · ultima proposta riuscita: " + hm(st.ultimoOk) : ""}`);
      if ((st.giri || 0) >= 2 && col && st.ultimo > col + 50 * 60000) R.push("✅ Lavora da solo ogni ora (l'orario Cron funziona)");
      else R.push("⏳ Per sapere se l'orario Cron (passo 10) funziona: ricontrolla tra un'ora e mezza. Se i giri sono aumentati senza che tu abbia toccato niente, lavora da solo.");
      if (Date.now() - st.ultimo > 3 * 36e5 && col && Date.now() - col > 3 * 36e5) R.push("❌ Nessun giro nelle ultime 3 ore: controlla il Cron «ogni ora» (passo 10)");
      if (st.errore) R.push("⚠️ Ultimo problema: " + esc(st.errore));
      // v211: se non ci sono proposte nuove da ore non è un guasto: ogni pratica viene ripensata al massimo ogni 20 ore (10 se urgente)
      // stesse pratiche che h24Sync manda al Worker; se una non è mai stata ripensata il Worker la prende al prossimo giro → niente «riposo»
      { const F = st.fatte || {}, AP = PR.filter((p) => p.stato === "aperta" && !p.corso && (msgsDi(p.id).length || (p.fatti || []).length));
        const pross = AP.map((p) => { const u = Math.max(F[p.id] || 0, (p.sera || {}).d || 0); return u ? u + (p.prio === 1 ? 10 : 20) * 36e5 : 0; });
        const min = pross.length ? Math.min(...pross) : 0;
        if (!st.errore && min > Date.now() && Date.now() - st.ultimo < 3 * 36e5 && st.ultimoOk && st.ultimo > st.ultimoOk) R.push(`😴 Tutto regolare, non è un guasto: ha già ripensato ${AP.length === 1 ? "all'unica pratica aperta e la riprende" : "a tutte le " + AP.length + " pratiche aperte e riprende ognuna"} dopo 20 ore (10 se urgente). Il prossimo lavoro verso ${hm(min)}.`); }
    }
    sc(); h24Ritira().catch(() => {});
  }
  function schedaUfficio() {
    h24Rinfresca(); const s = h24Stato(), att = h24Attivo();
    return `<div class="ass-kcard${att ? " on" : ""}" id="ass-h24-card"><div class="ass-khead"><b>🏢 Ufficio sempre acceso (H24)</b>${att ? '<b class="ass-ok" id="ass-h24-badge">✅ Al lavoro</b>' : '<b class="ass-manca" id="ass-h24-badge">❌ Non ancora acceso</b>'}</div>
        <small class="ass-nota">Usa lo stesso ponte. Ogni ora un tecnico ripensa a una pratica aperta (ricerca web, persona di casa con un altro mestiere, doppio controllo) e se trova una soluzione migliore ti arriva subito la notifica, anche col telefono spento. Su Cloudflare va solo una copia delle pratiche aperte SENZA nomi dei clienti, protetta da una password che crea l'app.${s.ultimo ? ` Ultimo giro: ${new Date(s.ultimo).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}${s.inStudio ? " · " + s.inStudio + " pratiche in studio" : ""}${s.errore ? " · ⚠️ " + esc(s.errore) : ""}.` : ""}</small>
        ${att && get("ass_cf_ok", null) === false ? `<p class="ass-nota">🆕 <b>Novità v200:</b> il tuo Worker può usare gratis i modelli IA di Cloudflare (Gemma 4, GLM, Nemotron). Ricopia il codice del ponte (passo 1) e aggiungi l'associazione <b>Workers AI</b> chiamata <b>AI</b> (passo 4).</p>` : ""}
        ${att && !get("ass_h24_chatok", false) ? `<p class="ass-nota">🆕 <b>Novità v198:</b> se chiudi l'app mentre un tecnico ti risponde, la risposta la finisce l'ufficio e ti arriva la notifica. Per accenderla: <b>📋 Copia il codice del ponte</b>, incollalo nel Worker su Cloudflare al posto del vecchio e tocca <b>Deploy</b>.</p>` : ""}
        <details class="ass-kguida"${att ? "" : " open"}><summary>Come si accende (3 passaggi, una volta sola)</summary><ol class="ass-nota">
          <li>Se il ponte esiste già: <b>📋 Copia il codice del ponte</b> qui sopra, apri il Worker <b>ponte</b> su Cloudflare → <b>Modifica codice</b>, incolla al posto del vecchio e <b>Deploy</b> (il codice nuovo contiene l'ufficio).</li>
          <li>Nel Worker <b>ponte</b> → <b>Impostazioni</b> (Settings) → <b>Associazioni</b> (Bindings) → <b>Aggiungi</b> → <b>KV namespace</b>. Nome della variabile: <b>STUDIO</b> (maiuscolo). Come namespace scegli <b>Crea nuovo</b> e chiamalo <b>studio</b>. Salva.</li>
          <li>Sempre in <b>Impostazioni</b> → <b>Trigger</b> (Trigger events) → <b>Aggiungi</b> → <b>Cron</b> → scegli <b>ogni ora</b> (oppure scrivi <b>0 * * * *</b>). Salva. Poi torna qui e tocca <b>🏢 Collega l'ufficio</b>.</li>
          <li>☁️ <b>IA di Cloudflare (gratis, consigliata)</b>: sempre in <b>Impostazioni</b> → <b>Associazioni</b> (Bindings) → <b>Aggiungi</b> → <b>Workers AI</b>. Nome della variabile: <b>AI</b> (maiuscolo). Salva e tocca <b>🔍 Controlla l'ufficio</b>. Da quel momento l'ufficio, la chat, la dettatura delle riunioni e le foto hanno un'IA in più tutta tua: circa un centinaio di risposte al giorno, senza carta.</li>
          <li>📖 <b>Lettura delle pagine (gratis, v210)</b>: sempre in <b>Impostazioni</b> → <b>Associazioni</b> (Bindings) → <b>Aggiungi</b> → <b>Browser Run</b> (può chiamarsi anche «Browser Rendering»). Nome della variabile: <b>BROWSER</b> (maiuscolo). Poi in <b>Impostazioni</b> → <b>Runtime</b> → <b>Data di compatibilità</b> metti una data dal <b>2026-03-24</b> in poi (va bene quella di oggi). Salva, ricopia il codice del ponte, tocca <b>Deploy</b> e poi <b>🔍 Controlla l'ufficio</b>. Da quel momento, se incolli un link in chat o se la fonte ufficiale è una pagina fatta in JavaScript, il tecnico la legge intera (10 minuti di browser al giorno, senza carta).</li></ol></details>
        <div class="ass-vbtn"><button class="mini ass-si" data-ass-h24prova>🏢 Collega l'ufficio</button><button class="mini" data-ass-h24ctrl>🔍 Controlla l'ufficio</button><button class="chip${get("ass_h24", "si") === "si" ? " on" : ""}" data-ass-h24tog>${get("ass_h24", "si") === "si" ? "Acceso" : "Spento"}</button></div>
        <p class="ass-nota ass-kesito" id="ass-esito-h24">${esc(A.h24Err || "")}</p>${pannelloTelegram()}</div>`;
  }
  // v431+: Telegram dello studio: pannello, ritiro dei messaggi e dei file, promemoria → docs/ass-telegram.js
  const { pannelloTelegram, daTelegram, boxCondivisi, pubblicaCliente, bloccoCliente, daPaginaCliente, boxTelegram } = window.AssTelegram({ get, put, A, nuovoId, PR, salvaLista, pratica, tx, addDoc, delDoc, caricaDocs, cliente, tecnico, ponte, smista, aggiorna, checklistDoc, titoloAnon, dIt, FASI, faseDi, h24On, h24Pw, h24Chiama, h24Sync, h24Ritira, h24Giro, h24Affida, riprendiSospesi, problema, annota: (...a) => annota(...a), ricordaRichiesta: (...a) => ricordaRichiesta(...a), leggiFaldoneUno: (...a) => leggiFaldoneUno(...a), exifInfo: (...a) => exifInfo(...a) });
  // v431+: Buongiorno dello studio, clienti dormienti, amico di fiducia, firma col dito → docs/ass-buongiorno.js
  const { obiettivi, istrObiettivi, dormienti, cardDormiente, pannelloDormienti, preparaAmico, applicaAmico, schedaAmico, buongiorno, pannelloObiettivi } = window.AssBuongiorno({ FIGURE, get, put, A, haIA, nuovoId, PR, salvaLista, msgsDi, pratica, addDoc, caricaDocs, CL, salvaClienti, cliente, compila, oggi, rispondi, md, azzeraSez, aggiorna, titoloDoc, prodotti, caricaPdfLib, pulisciWA, testoInPdf, applicaStudio, studioSettore, studioSettoriGiro, OPP_RX, dubbia, istrTraguardi, faseDi, titolare, SERA_MAX, seraAttiva, praticheSerali, studioSerale, bloccoSera, h24Attivo, ymd: (...a) => ymd(...a), problema, risolto, doppioControllo, ctrlHtml, notificaLivello, maschera: (...a) => maschera(...a), quandoLibero: (...a) => quandoLibero(...a), nomeFig: (...a) => nomeFig(...a) });
  // v431+: Cache risposte, dizionario dettatura, lingue, orari al cliente, fammi studiare → docs/ass-cache-orari.js
  const { cacheGet, cachePut, correggiDettatura, pannelloDiz, pannelloSquadra, traduciSquadra, ascoltaSquadra, orariStudio, ymd, pannelloOrari, istrCorso, novitaCorso, pannelloCorso, schedaDi, istrScheda } = window.AssCacheOrari({ K, get, put, A, PR, salvaLista, STRUMENTI, AZIONI, cliente, tecnico, normQ, chiama, rispondi, jsonOk, MOD, aggiorna, NON_DOC, checklistDoc, get V() { return ctx.V; }, modelloTTS, domaniNove: (...a) => domaniNove(...a), pulisciAudio });
  return { h24On, h24Attivo, h24Chiama, h24Sync, h24ChatPresa, provaUfficio, controllaUfficio, schedaUfficio, boxCondivisi, bloccoCliente, boxTelegram, obiettivi, istrObiettivi, dormienti, cardDormiente, pannelloDormienti, schedaAmico, buongiorno, pannelloObiettivi, cacheGet, cachePut, correggiDettatura, pannelloDiz, pannelloSquadra, traduciSquadra, ascoltaSquadra, orariStudio, ymd, pannelloOrari, istrCorso, novitaCorso, pannelloCorso, schedaDi, istrScheda };
};
