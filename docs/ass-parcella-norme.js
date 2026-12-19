/* Sentinella per pratica, parcella suggerita, verifica delle norme citate e opportunità
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssParcellaNorme = (ctx) => {
  const { FIGURE, K, get, put, A, haIA, PR, salvaLista, msgsDi, pratica, compila, oggi, parole, normQ, modelli, chiama, rispondi, jsonOk, MOD, aggiorna, pagellaTecnici, capoStato, capoGiro, bloccoSolleciti, dubbia, ymd, problema, risolto, doppioControllo, LIVELLI, livelloDa, CRITERI_LIVELLO, notificaLivello, scadeEntro, invia, maschera, quandoLibero, nomeFig } = ctx;
  // ---------- 🛰️ SENTINELLA PER PRATICA (v203): le novità degli albi dei Comuni vanno alle pratiche con l'immobile in quel Comune.
  // Se la riga nomina la via, il foglio o la particella dell'immobile diventa un compito «da controllare» con la riga come prova.
  function abbinaSentinelle(D) {
    if (!D || !Array.isArray(D.cambi)) return 0; let n = 0;
    const nn = (t) => normQ(String(t || "")).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
    for (const p of PR.filter((x) => x.stato === "aperta" && (x.imm || {}).comune)) {
      const im = p.imm, com = nn(im.comune), via = nn(String(im.indirizzo || "").replace(/,?\s*\d+.*$/, ""));
      const visti = new Set(p.senVisti || []); let np = 0;
      for (const c of D.cambi.filter((x) => (x.sent === "comune" || x.sent === "comuni") && Date.now() - Date.parse(x.d) < 30 * 864e5 && nn(x.pnome).includes(com))) {
        (c.righe || []).forEach((r, i) => { const id = c.id + "-" + i; if (visti.has(id)) return; visti.add(id);
          const t = nn(r.t), tocca = (via.length >= 7 && via.includes(" ") && t.includes(via)) || (im.foglio && new RegExp("foglio\\s*" + im.foglio + "\\b").test(t) && im.particella && t.includes(String(im.particella)));
          if (!tocca && np >= 5) return; np++;
          (p.fatti = p.fatti || []).push({ t: `🛰️ ${c.pnome}: ${r.t.slice(0, 180)}${r.u ? " (" + r.u + ")" : ""}`, fig: p.fig, d: Date.now() });
          if (tocca) { (p.compiti = p.compiti || []).push({ t: `Controllare l'atto del Comune che riguarda l'immobile: ${r.t.slice(0, 120)}`, d: ymd(new Date()), prova: r.t, link: r.u || c.url, auto: true }); p.prio = 1; }
          n++; });
      }
      p.senVisti = [...visti].slice(-300);
    }
    if (n) { salvaLista(); aggiorna(); }
    return n;
  }
  window.abbinaSentinelle = abbinaSentinelle;
  // ---------- 💶 PARCELLA SUGGERITA (v203): una forbice di compenso per la pratica, con le voci e il perché.
  // Riferimenti verificati sul web (DM 17/06/2016 «parametri» dove si applica, prezzi di mercato in Campania) + i TUOI compensi
  // delle pratiche simili già fatte (campo «Il compenso che hai chiesto»). All'IA vanno solo dati anonimi.
  const paroleP = (t) => new Set(normQ(t).split(/[^a-z0-9]+/).filter((w) => w.length > 3));
  function simili(p) {
    const W = paroleP(p.titolo);
    return PR.filter((x) => x.id !== p.id && x.compenso > 0).map((x) => { const V = paroleP(x.titolo); return { x, s: [...W].filter((w) => V.has(w)).length }; }).filter((y) => y.s > 0).sort((a, b) => b.s - a.s).slice(0, 5);
  }
  async function parcella(pid) {
    const p = pratica(pid); if (!p || A.parcIn) return; A.parcIn = pid; aggiorna();
    try {
      const S = simili(p), im = p.imm || {};
      const r = await rispondi(`PRATICA: ${titoloAnon(p)}\nProfessionista: ${nomeFig(p.fig)}${(p.team || []).length ? " + " + p.team.map(nomeFig).join(", ") : ""}\nComune: ${im.comune || "provincia di Caserta"}${im.categoria ? ", categoria " + im.categoria : ""}${im.mq ? ", " + im.mq + " m²" : ""}\nCosa c'è da fare (dai fatti): ${maschera((p.fatti || []).slice(-8).map((f) => f.t).join("; "), p.id).slice(0, 900)}\n${S.length ? "COMPENSI CHE LO STUDIO HA CHIESTO PER PRATICHE SIMILI: " + S.map((y) => `${titoloAnon(y.x)} = ${y.x.compenso} €`).join("; ") : "Nessun compenso passato dello studio per pratiche simili."}`,
        { web: true, senzaStoria: true, sistema: `Sei il consulente dello studio per i compensi professionali. Proponi una FORBICE di compenso (minimo, consigliato, massimo, in euro, IVA e cassa escluse) per questa pratica privata in provincia di Caserta. Verifica sul web i riferimenti: DM 17/06/2016 (parametri) quando è applicabile come riferimento, tariffari o indagini degli ordini, prezzi medi di mercato in Campania per la stessa prestazione; dai molto peso ai compensi passati dello studio se ci sono. Aggiungi le spese vive prevedibili (diritti di segreteria, bolli, oneri catastali) separate. Rispondi SOLO con JSON: {"min":0,"consigliato":0,"max":0,"voci":[{"t":"voce","euro":0}],"spese":[{"t":"diritti...","euro":0}],"perche":"2-3 frasi","fonti":[{"t":"titolo","u":"https://..."}]}` });
      const j = jsonOk(r.testo), n = (x) => Math.max(0, Math.round(+x || 0));
      p.parcella = { min: n(j.min), cons: n(j.consigliato), max: n(j.max), voci: (j.voci || []).slice(0, 8).map((v) => ({ t: String(v.t || "").slice(0, 100), e: n(v.euro) })), spese: (j.spese || []).slice(0, 6).map((v) => ({ t: String(v.t || "").slice(0, 100), e: n(v.euro) })), perche: String(j.perche || "").slice(0, 500), fonti: (j.fonti || []).filter((f) => /^https?:\/\//.test(f.u || "")).slice(0, 4).concat((r.web || []).slice(0, 2).map((w) => ({ t: w.title, u: w.uri }))).slice(0, 5), simili: S.length, d: Date.now(), mod: r.modello || "" };
      salvaLista();
    } catch (e) { A.parcErr = e.message === "CHIAVE" ? "Serve una chiave IA (tocca 🔑)." : "Non ci sono riuscito adesso: riprova tra poco."; problema("Parcella suggerita", e); }
    finally { A.parcIn = null; aggiorna(); }
  }
  function bloccoParcella(p) {
    const x = p.parcella, eu = (v) => String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " €";
    return `<details class="ass-fsez"${x ? " open" : ""}><summary>💶 Parcella suggerita ${x ? `<small>${eu(x.cons)}</small>` : ""}</summary>
      ${x ? `<p class="ass-nota">Forbice: <b>${eu(x.min)}</b> – <b>${eu(x.max)}</b>, consigliato <b>${eu(x.cons)}</b> (IVA e cassa escluse)${x.simili ? ` · tiene conto di ${x.simili} tue pratiche simili` : ""}.</p>
        ${x.voci.map((v) => `<div class="calc-riga"><span>${esc(v.t)}</span><b>${eu(v.e)}</b></div>`).join("")}${x.spese.length ? `<small class="ass-nota">Spese vive: ${x.spese.map((v) => esc(v.t) + " " + eu(v.e)).join(" · ")}</small>` : ""}
        <p class="ass-nota">💡 ${esc(x.perche)}</p>${x.fonti.length ? `<small class="ass-nota">Fonti: ${x.fonti.map((f) => `<a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(String(f.t || f.u).slice(0, 50))}</a>`).join(" · ")}</small>` : ""}` : `<p class="ass-nota">Il tecnico propone quanto chiedere, con le voci e le fonti, guardando anche i compensi delle tue pratiche simili.</p>`}
      <label class="ass-campo"><small>Il compenso che hai chiesto (serve per le prossime proposte)</small><input type="number" inputmode="numeric" min="0" step="10" data-ass-compenso="${p.id}" value="${p.compenso || ""}" placeholder="es. 1200"></label>
      <button class="mini ass-si" data-ass-parcella="${p.id}"${A.parcIn ? " disabled" : ""}>${A.parcIn === p.id ? "⏳ Il tecnico sta calcolando…" : x ? "🔄 Ricalcola" : "💶 Suggeriscimi la parcella"}</button>${A.parcErr ? `<small class="ass-nota">⚠️ ${esc(A.parcErr)}</small>` : ""}</details>`;
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-ass-parcella]"); if (b) { A.parcErr = ""; parcella(b.dataset.assParcella); } });
  document.addEventListener("change", (e) => { const i = e.target.closest("[data-ass-compenso]"); if (i) { const p = pratica(i.dataset.assCompenso); if (p) { p.compenso = Math.max(0, Math.round(+i.value || 0)) || null; salvaLista(); } } });
  function capo() {
    const st = capoStato(), Pg = pagellaTecnici().filter((x) => x.guida || x.squadra || x.st14).sort((a, b) => b.voto - a.voto);
    if (!PR.length && !Pg.length) return "";
    const urg = PR.filter((p) => p.stato === "aperta" && p.prio === 1);
    const col = (v) => (v >= 70 ? "🟢" : v >= 40 ? "🟡" : "🔴");
    return `<div class="ass-docs ass-punto ass-capo"><div class="ass-fald-top"><b>🧑‍💼 Il capo dei tecnici</b><button class="mini" data-ass-capotog>${A.capoApri ? "Chiudi" : "Pagella"}</button></div>
      ${st.nota ? `<p class="ass-nota">${esc(st.nota)}</p>` : `<p class="ass-nota">Ogni giorno controlla chi ha studiato, valuta i tecnici e smista le pratiche per competenza e urgenza.</p>`}
      ${urg.length ? `<div class="ass-pu-b"><b>🔥 Prima di tutto <small>${urg.length}</small></b>${urg.slice(0, 3).map((p) => `<button class="ass-comp ass-comp-b" data-ass-vaip="${p.id}"><span><b>${esc(p.titolo)}</b><small>${esc((p.capo || {}).perche || "")}</small></span></button>`).join("")}</div>` : ""}
      ${bloccoSolleciti()}
      ${(st.righe || []).some((x) => x.nuovi.length) ? `<small class="ass-nota">👥 Squadre allargate oggi: ${(st.righe || []).filter((x) => x.nuovi.length).map((x) => `${esc((pratica(x.pid) || {}).titolo || "")} + ${x.nuovi.map(nomeFig).join(", ")}`).slice(0, 4).join(" · ")}</small>` : ""}
      ${A.capoApri ? `<div class="ass-capo-pg">${Pg.map((x) => `<div class="ass-comp"><span><b>${col(x.voto)} ${x.f.ic} ${esc(x.f.nome)} · ${x.voto}/100</b><small>${x.giorni == null ? "non ha mai studiato" : x.giorni === 0 ? "ha studiato oggi" : "ultimo studio " + x.giorni + " giorni fa"} · guida ${x.guida}, in squadra ${x.squadra}${x.ferme ? ` · ⚠️ ${x.ferme} ferme` : ""} · proposte serali ${x.seraBuone}/${x.sera}${x.lez ? ` · lezioni ${x.lez} (fiducia ${Math.round(x.lezFid * 100)}%)` : ""}${x.err ? ` · ${x.err} errori` : ""}</small></span></div>`).join("") || `<p class="ass-nota">Nessun tecnico al lavoro.</p>`}</div>` : ""}
      <button class="mini" data-ass-capoora${A.capoIn ? " disabled" : ""}>${A.capoIn ? "⏳ Il capo sta controllando…" : "🧑‍💼 Fai il giro adesso"}</button>${st.d ? ` <small class="ass-nota">ultimo giro ${new Date(st.d).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small>` : ""}</div>`;
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-ass-capotog]")) { A.capoApri = !A.capoApri; aggiorna(); return; }
    if (e.target.closest("[data-ass-capoora]")) { capoGiro(true); return; }
  });
  // ---------- ⚖️ VERIFICA DELLE NORME CITATE in un documento (notizie e Gazzetta già raccolte + ricerca web di Gemini) ----------
  const RE_NORMA = /\b(D\.\s?Lgs\.?|D\.\s?L\.|D\.\s?P\.\s?R\.|D\.\s?P\.\s?C\.\s?M\.|D\.\s?M\.|D\.\s?I\.|L\.\s?R\.(?:\s?Campania)?|Legge|L\.|Reg\.\s?\((?:CE|UE)\)|Regolamento\s\((?:CE|UE)\))\s*(?:(?:\d{1,2}\s+[a-zà-ù]+\s+(\d{4}),?\s*)?n\.?\s*)?(\d{1,4})\s*\/\s*(\d{2,4})?/gi;
  const RE_NORMA2 = /\b(D\.\s?Lgs\.?|D\.\s?P\.\s?R\.|D\.\s?M\.|Legge|L\.|D\.\s?L\.)\s+\d{1,2}\s+[a-zà-ù]+\s+(\d{4}),?\s*n\.\s*(\d{1,4})/gi;
  function normeCitate(t) {
    const out = new Map(), tipo = (x) => x.replace(/\s/g, "").replace(/^Legge$/i, "L.").replace(/^Regolamento/i, "Reg.");
    String(t || "").replace(RE_NORMA, (x, ti, a1, n, a2) => { const anno = a2 || a1; if (!anno) return x; const y = anno.length === 2 ? (+anno > 40 ? "19" : "20") + anno : anno; const k = `${tipo(ti)} ${n}/${y}`; if (!out.has(k)) out.set(k, { k, n, y }); return x; });
    String(t || "").replace(RE_NORMA2, (x, ti, y, n) => { const k = `${tipo(ti)} ${n}/${y}`; if (!out.has(k)) out.set(k, { k, n, y }); return x; });
    return [...out.values()].slice(0, 15);
  }
  const RE_CAMBIO = /modific|abrog|sostitu|proroga|prorogat|correttiv|integrativ|aggiorn|recepi|nuov[oa]|cambia|novit|riform|semplific|sospes|annullat|illegittim|incostituzional/i;
  // 📜 registro preparato ogni giorno dal bot da Normattiva (dati aperti): modifiche subite da ciascuna norma
  let REGN = null, regnCarica = false;
  function registroNorme() {
    if (!regnCarica) { regnCarica = true; fetch("data/norme.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.norme) { REGN = j; aggiorna(); } }).catch(() => {}); }
    return REGN;
  }
  setTimeout(registroNorme, 400);
  const kNorma = (k) => String(k || "").replace(/[\s.]/g, "").toLowerCase();
  function chiediNorma(x) {
    const m = /^(dlgs|dpr|l|dl|dpcm)(\d{1,4})\/(\d{4})$/.exec(kNorma(x.k)); if (!m) return;
    const ch = get("norme_chieste", {}), k = kNorma(x.k); if (ch[k] && Date.now() - ch[k] < 7 * 864e5) return; ch[k] = Date.now(); put("norme_chieste", ch);
    fetch("data/catasto/config.json").then((r) => r.json()).then((c) => c.topic_norme && fetch("https://ntfy.sh/" + c.topic_norme, { method: "POST", body: `${m[1]}|${m[3]}|${m[2]}` })).catch(() => {});
  }
  // ⚖️ v200: quando la domanda (o la pratica) cita una norma, i tecnici sanno se e quando è stata cambiata (registro Normattiva del bot)
  function normeRecenti(testo) {
    const RG = registroNorme(); if (!RG) return "";
    const L = normeCitate(testo).map((x) => [x, RG.norme[kNorma(x.k)]]).filter(([, R]) => R && (R.abrogata || (R.ultima && (Date.now() - Date.parse(R.ultima.d)) / 864e5 < 730))).slice(0, 6);
    if (!L.length) return "";
    return "\n\n=== MODIFICHE RECENTI ALLE NORME CITATE (da Normattiva, registro aggiornato ogni giorno) ===\n" + L.map(([x, R]) => R.abrogata ? `- ${R.breve || x.k}${R.nome ? " (" + R.nome + ")" : ""}: ABROGATA${R.abrogata_da ? " da " + R.abrogata_da : ""}.` : `- ${R.breve || x.k}${R.nome ? " (" + R.nome + ")" : ""}: modificata ${R.n_mod || "più"} volte; ultima modifica il ${new Date(R.ultima.d).toLocaleDateString("it-IT")} con ${R.ultima.atto}${(R.ultima.art || []).length ? " (articoli " + R.ultima.art.slice(0, 8).join(", ") + ")" : ""}${(R.eventi || []).slice(1, 3).map((e) => `; prima ancora il ${new Date(e.d).toLocaleDateString("it-IT")} con ${e.atto}`).join("")}.`).join("\n") + "\nSe la tua risposta si basa su queste norme, usa il testo VIGENTE dopo queste modifiche e dillo all'utente (es. «attenzione: l'articolo è stato cambiato il …»).";
  }
  function normeLocale(L) {
    const RG = registroNorme();
    L = L.map((x) => { const R = RG && RG.norme[kNorma(x.k)]; if (RG && !R && !(RG.non_trovate || []).includes(kNorma(x.k))) chiediNorma(x); const rec = !!(R && R.ultima && (Date.now() - Date.parse(R.ultima.d)) / 864e5 < 540); return { ...x, R, rec }; });
    const AN = state.anteprime || {};
    const fonti = [...(state.news || []).map((n) => ({ t: n.titolo + " " + (n.sintesi || "") + " " + ((AN[n.id] || {}).norme || []).join(" "), tit: n.titolo, d: String(n.pubblicata || n.visto || "").slice(0, 10), link: n.link, f: n.fonte_nome })), ...(((state.atti || {}).atti) || []).map((a) => ({ t: a.titolo + " " + (a.descr || ""), tit: a.titolo, d: a.data || "", link: a.link, f: "Gazzetta Ufficiale" }))];
    return L.map((x) => { const rx = new RegExp(`(\\b${x.n}\\s*/\\s*(${x.y}|${x.y.slice(2)})\\b)|(n\\.\\s*${x.n}\\b[^.]{0,40}${x.y})|(${x.y}[^.]{0,10}n\\.\\s*${x.n}\\b)`, "i");
      const H = fonti.filter((s2) => rx.test(s2.t) && RE_CAMBIO.test(s2.t)).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 2); return { ...x, H }; });
  }
  async function verificaNormeWeb(p, i) {
    const m = msgsDi(p.id)[i]; if (!m) return; const L = normeCitate(compila(m.t, p.id, m.mid)); if (!L.length) return;
    const key = get(K.key, ""); if (!key) { m.vn = { err: "Serve la chiave di Gemini." }; aggiorna(); return; }
    m.vn = { attesa: true }; aggiorna();
    try {
      const lista = await modelli(key), mod = lista.find((x) => /flash/.test(x) && !/lite/.test(x)) || lista[0];
      const d = await chiama(key, mod, { contents: [{ role: "user", parts: [{ text: `Oggi è il ${new Date().toLocaleDateString("it-IT")}. Per ciascuna di queste norme italiane o europee, verifica con la ricerca web (preferisci Normattiva, Gazzetta Ufficiale, EUR-Lex, siti dei ministeri) se è ancora in vigore e se negli ultimi anni è stata modificata, sostituita, abrogata, prorogata o integrata in punti rilevanti per uno studio tecnico. Norme: ${L.map((x) => x.k).join("; ")}.\nRispondi SOLO con una riga per norma nel formato: NORMA | STATO (vigente / modificata / abrogata / sostituita / non so) | cosa è cambiato e da quando, con la norma che ha cambiato (massimo 25 parole). Non inventare: se non trovi conferme scrivi «non so».` }] }], tools: [{ google_search: {} }], generationConfig: { temperature: 0.1, maxOutputTokens: 2048 } });
      const c = (d.candidates || [])[0] || {}, testo = ((c.content || {}).parts || []).map((x) => x.text || "").join("");
      const fonti = (((c.groundingMetadata || {}).groundingChunks) || []).map((g) => g.web).filter(Boolean).slice(0, 6).map((w) => ({ t: w.title, u: w.uri }));
      const righe = testo.split("\n").map((r) => r.split("|").map((x) => x.replace(/\*\*/g, "").trim())).filter((r) => r.length >= 3 && /\d/.test(r[0])).map((r) => ({ k: r[0], st: r[1].toLowerCase(), nota: r.slice(2).join(" | ").slice(0, 300) }));
      m.vn = { d: Date.now(), righe, fonti }; salvaLista();
    } catch (e) { m.vn = { err: e.stato === 429 ? "Limite di Gemini raggiunto: riprova più tardi." : "Verifica non riuscita: riprova." }; }
    put("ass_p_" + p.id, msgsDi(p.id)); aggiorna();
  }
  function pannelloNorme(p, i) {
    const m = msgsDi(p.id)[i]; if (!m) return ""; const L = normeLocale(normeCitate(compila(m.t, p.id, m.mid))); if (!L.length) return "";
    const v = m.vn || {}, ic = (st) => (/abrog|sostitu/.test(st) ? "⛔" : /modific|prorog|integr/.test(st) ? "⚠️" : /vigent/.test(st) ? "✅" : "❔");
    return `<div class="ass-norme"><b>⚖️ Norme citate nel documento (${L.length})</b>${L.map((x) => { const w = (v.righe || []).find((r) => r.k.replace(/\s/g, "").toLowerCase().includes(`${x.n}/${x.y}`)); return `<div class="ass-norma"><span>${w ? ic(w.st) : x.R && x.R.abrogata ? "⛔" : x.H.length || x.rec ? "⚠️" : x.R ? "✅" : "•"} <b>${esc(x.k)}</b>${x.R && x.R.nome ? ` <small>${esc(x.R.nome)}</small>` : ""}</span>${x.R ? `<small>📜 Normattiva: ${x.R.abrogata ? `<b>abrogazione disposta</b>${x.R.abrogata_da ? " da " + esc(x.R.abrogata_da) : ""} (controlla da quando ha effetto) · ` : ""}${x.R.n_mod} modifiche${x.R.ultima ? `, l'ultima il ${esc(x.R.ultima.d.split("-").reverse().join("/"))} con ${esc(x.R.ultima.atto)}${(x.R.ultima.art || []).length ? " (" + esc(x.R.ultima.art.slice(0, 6).join(", ")) + ")" : ""}` : ""} · <a href="${esc(x.R.url)}" target="_blank" rel="noopener">testo vigente</a></small>` : ""}${w ? `<small>${esc(w.st)}: ${esc(w.nota)}</small>` : ""}${x.H.map((h) => `<small>📰 ${esc(h.d)} · <a href="${esc(h.link)}" target="_blank" rel="noopener">${esc(h.tit.slice(0, 110))}</a></small>`).join("")}</div>`; }).join("")}
      ${v.attesa ? `<small class="ass-nota">⏳ Controllo sul web…</small>` : v.err ? `<small class="ass-nota">⚠️ ${esc(v.err)}</small>` : v.d ? `<small class="ass-nota">Verificato sul web il ${new Date(v.d).toLocaleDateString("it-IT")}${(v.fonti || []).length ? ": " + v.fonti.map((f) => `<a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(f.t || "fonte")}</a>`).join(", ") : ""}. Controlla sempre il testo vigente su Normattiva.</small>` : ""}
      <div class="ass-vbtn"><button class="mini ass-si" data-ass-vnorme="${i}"${v.attesa ? " disabled" : ""}>🔎 ${v.d ? "Ricontrolla" : "Verifica"} sul web (1 domanda)</button>${(v.righe || []).some((r) => /modific|abrog|sostitu|prorog|integr/.test(r.st)) || L.some((x) => x.H.length || x.rec || (x.R && x.R.abrogata)) ? `<button class="mini" data-ass-naggiorna="${i}">✏️ Aggiorna il documento</button>` : ""}</div></div>`;
  }

  // ---------- 💡 OPPORTUNITÀ: novità recenti che possono servire a una pratica (calcolo sul telefono, senza IA) ----------
  const OPP_RX = /band[oi]|contribut|incentiv|detrazion|bonus|agevolaz|credito d.imposta|fondo|finanziament|proroga|rinvi|semplific|esonero|esenzion|deroga|sanatoria|salva casa|condono|nuov[ao] (legge|decreto|norma|modulo|procedura)|decreto|circolare|chiariment|interpello|risposta|scadenz|termine|obbligo|novità/i;
  const OPP_AREE = ["bonus", "imprese", "edilizia", "catasto", "energia", "appalti", "sicurezza", "prevenzione", "casa_fisco", "strutture", "ambiente", "antincendio", "immobiliare", "dichiarazioni", "lavoro"];
  let oppStato = { n: -1, df: null, cache: {} };
  function frequenze() {
    const N = (state.news || []).filter((n) => n.nicchia === "edilizia" || !n.nicchia);
    if (oppStato.n === N.length && oppStato.df) return oppStato.df;
    const df = new Map(); N.slice(0, 1500).forEach((n) => new Set(parole(n.titolo + " " + (n.sintesi || ""))).forEach((w) => df.set(w, (df.get(w) || 0) + 1)));
    oppStato = { n: N.length, df, tot: Math.min(N.length, 1500), cache: {} }; return df;
  }
  function testoPratica(p) {
    const M = msgsDi(p.id), im = p.imm || {};
    return [p.titolo, Object.keys(p.moduli || {}).map((k) => (MOD()[k] || {}).nome || k).join(" "), p.note, im.categoria, (p.fatti || []).slice(-20).map((f) => f.t).join(" "), (p.decisioni || []).map((d) => d.t).join(" "), M.filter((m) => m.r === "u").slice(-10).map((m) => m.t).join(" ")].join(" ");
  }
  // 🧠 con il modello locale degli abbinamenti, ogni minuto ricalcola quali novità somigliano a quali pratiche
  setInterval(async () => {
    if (document.hidden || window.Leggera() || !window.Locale || !Locale.attivo("emb") || A.attesa || window._locBusy) return; // v376: mai a pagina nascosta, e solo se le novità o le pratiche sono cambiate
    if (Locale.puoLavorare && !(await Locale.puoLavorare())) return; // 🔋 v229: batteria sotto il 20% e non in carica → aspetta
    window._locBusy = true;
    try {
      const N = (state.news || []).filter((n) => (n.nicchia === "edilizia" || !n.nicchia) && Date.now() - Date.parse(n.pubblicata || n.visto) < 30 * 864e5).slice(0, 150);
      const sig = N.length + ":" + (N[0] || {}).id + ":" + PR.reduce((s, x) => s + (x.agg || 0), 0); if (sig === window._abbSig) return; window._abbSig = sig;
      for (const p of PR.filter((x) => x.stato === "aperta" && !x.corso)) { await Locale.abbina(p.id, testoPratica(p).slice(0, 1500), N); }
      oppStato.cache = {};
    } catch (e) {} finally { window._locBusy = false; }
  }, 5 * 60000);
  function oppPer(p) {
    if (!p || p.stato !== "aperta" || p.corso || !(state.news || []).length) return [];
    const df = frequenze(), key = p.id + ":" + (p.agg || 0) + ":" + ((p.opp || {}).no || []).length + ":" + ((p.opp || {}).chiesti || []).length;
    if (oppStato.cache[key]) return oppStato.cache[key];
    const testo = testoPratica(p), im = p.imm || {}, SM = (window.Locale && Locale.sim(p.id)) || {};
    const lim = Math.max(8, oppStato.tot * 0.03), P = new Set(parole(testo).filter((w) => w.length > 3 && (df.get(w) || 0) <= lim));
    if (P.size < 2) return (oppStato.cache[key] = []);
    const NP = new Set(normeCitate(testo).map((x) => kNorma(x.k))), AN = state.anteprime || {};
    const no = new Set([...((p.opp || {}).no || []), ...((p.opp || {}).chiesti || [])]), da = Math.max(Date.now() - 60 * 864e5, (p.creata || 0) - 30 * 864e5), fi = FIGURE.find((x) => x.id === p.fig) || { prof: [] };
    const out = (state.news || []).filter((n) => (n.nicchia === "edilizia" || !n.nicchia) && !no.has(n.id) && Date.parse(n.pubblicata || n.visto) >= da && !dubbia(n)).map((n) => {
      const an = AN[n.id] || {}, nn = (an.norme || []).filter((k) => NP.has(kNorma(k)));
      const wt = parole(n.titolo), wb = parole(n.sintesi || ""), com = [...new Set([...wt, ...wb].filter((w) => P.has(w)))];
      const sm = SM[n.id] || 0, bonusSm = sm >= 0.87 ? 2 : sm >= 0.84 ? 1 : 0;
      if (com.length + nn.length * 2 + bonusSm < 2) return null;
      let sc = com.reduce((s2, w) => s2 + (wt.includes(w) ? 1.5 : 1), 0) + nn.length * 2 + bonusSm;
      if ((an.scad || []).length) sc += 0.5;
      const utile = OPP_RX.test(n.titolo) || (n.aree || []).some((a) => OPP_AREE.includes(a));
      if (!utile) return null;
      if (n.normativa) sc += 0.5; if (n.tipo === "ufficiale") sc += 0.5; if ((n.prof || []).some((x) => fi.prof.includes(x))) sc += 0.5;
      if (n.luogo && im.comune) sc += 0.5;
      return sc >= 3.5 ? { n, sc, com: [...nn, ...com].slice(0, 4), scad: (an.scad || [])[0], euro: (an.euro || [])[0] } : null;
    }).filter(Boolean).sort((a, b) => b.sc - a.sc).slice(0, 3);
    return (oppStato.cache[key] = out);
  }
  // 📣 il tecnico di riferimento avvisa da solo in chat quando esce una novità che tocca la pratica (verificata sul web)
  function figPerNotizia(p, n) {
    const team = [p.fig, ...(p.team || [])], ff = team.map((id) => FIGURE.find((x) => x.id === id)).filter(Boolean);
    return (ff.find((f) => (n.prof || []).some((x) => (f.prof || []).includes(x))) || ff[0] || {}).id || p.fig;
  }
  function avvisoNovita(pid, forzata) {
    const p = pratica(pid); if (!p || A.attesa || A.aperta !== pid || !haIA() || get("ass_avvisi", "si") !== "si") return;
    const oggi = new Date().toISOString().slice(0, 10); p.opp = p.opp || {}; if ((p.opp.giorni || {})[oggi] >= 2) return;
    const fatti = new Set([...(p.opp.avvisati || []), ...(p.opp.no || [])]);
    const x = (forzata || oppPer(p)).find((o) => !fatti.has(o.n.id) && Date.now() - Date.parse(o.n.pubblicata || o.n.visto) < 7 * 864e5); if (!x) return;
    const n = x.n, an = (state.anteprime || {})[n.id] || {}, fig = figPerNotizia(p, n);
    p.opp.avvisati = [...(p.opp.avvisati || []), n.id].slice(-100); p.opp.giorni = { [oggi]: ((p.opp.giorni || {})[oggi] || 0) + 1 }; salvaLista();
    const quando = String(n.pubblicata || n.visto || "").slice(0, 10);
    invia(`📣 AVVISO SPONTANEO IN RIUNIONE. È uscita ${quando === oggi ? "oggi" : "il " + quando.split("-").reverse().join("/")} questa novità: «${n.titolo}» (${n.fonte_nome || "fonte"}: ${n.link})${(an.norme || []).length ? ". Norme citate: " + an.norme.join(", ") : ""}${(an.scad || []).length ? ". Scadenze: " + an.scad.map((y) => y.c + " " + y.d).join(", ") : ""}${(an.euro || []).length ? ". Importi: " + an.euro.join(", ") : ""}.
Verifica con la ricerca web il testo ufficiale (Gazzetta, Normattiva, ente che l'ha emanata). Se riguarda davvero questa pratica, intervieni tu per primo come farebbe un collega in ufficio: «Attenzione, è uscita…». Spiega in modo concreto cosa cambia PER QUESTA PRATICA (parametri, limiti, importi, scadenze, documenti, procedura), da quando vale, articolo e norma esatti, cosa dobbiamo cambiare da oggi e chi se ne occupa. Se serve un collega, chiamalo. Se per questa pratica non cambia nulla scrivi solo: «Novità letta: per questa pratica non cambia nulla.» Non inventare nulla: se il testo ufficiale non è ancora disponibile dillo.`, { pid, fig, nascondi: true, web: true, queryWeb: n.titolo, novita: n.id, intervento: "novità del giorno" });
  }
  // 📣 SMISTAMENTO AUTOMATICO: ogni giorno gli assistenti leggono le novità e decidono da soli quali toccano le pratiche
  // (in corso e archiviate); il tecnico competente scrive in chat, verificando sul web, e arriva una notifica. L'utente non decide nulla.
  // istruzioni della segreteria che smista: le stesse per l'app e per lo SMISTATORE del Worker (v207)
  const sisSmist = () => `Sei la segreteria tecnica di uno studio multidisciplinare in provincia di Caserta. Ogni mattina leggi le novità e decidi, PRATICA PER PRATICA, quali la riguardano davvero: una norma o un bando che cambia un parametro, un limite, un importo, una scadenza, un documento o la procedura di quella pratica, oppure un'opportunità concreta per quel cliente (bonus, contributo, sanatoria, semplificazione). Per le pratiche ARCHIVIATE segnala solo ciò che tocca il lavoro già fatto o apre un seguito utile al cliente. Scarta tutto ciò che è generico, pubblicitario, di altre regioni senza effetto in Campania, o che ha solo parole in comune. Nel dubbio scarta. Per ogni collegamento scegli anche il LIVELLO: ${CRITERI_LIVELLO}.
Rispondi SOLO con righe nel formato: Pnumero | Nnumero | urgente|attenzione|info | perché la riguarda in una frase concreta. Al massimo 2 righe per pratica e 8 in tutto. Se niente riguarda le pratiche scrivi NESSUNA.`;
  async function smistamento(forza) {
    const oggi = new Date().toISOString().slice(0, 10), st = get("ass_smist", {});
    if (!forza && st.giorno === oggi) return; if (!haIA() || get("ass_avvisi", "si") !== "si" || A.attesa) return;
    const N = (state.news || []).filter((n) => (n.nicchia === "edilizia" || !n.nicchia) && Date.now() - Date.parse(n.pubblicata || n.visto) < 4 * 864e5 && !(st.lette || []).includes(n.id) && !dubbia(n))
      .sort((a, b) => (b.normativa || b.tipo === "ufficiale" ? 1 : 0) - (a.normativa || a.tipo === "ufficiale" ? 1 : 0) || Date.parse(b.pubblicata || b.visto) - Date.parse(a.pubblicata || a.visto)).slice(0, 40);
    const P = [...PR.filter((p) => p.stato === "aperta" && !p.corso), ...PR.filter((p) => p.stato !== "aperta" && !p.corso).sort((a, b) => (b.agg || 0) - (a.agg || 0)).slice(0, 10)].slice(0, 25);
    if (!N.length || !P.length) { put("ass_smist", { giorno: oggi, lette: (st.lette || []).slice(-400) }); return; }
    const AN = state.anteprime || {};
    const domanda = `PRATICHE DELLO STUDIO:\n${P.map((p, i) => `P${i + 1} [${p.stato === "aperta" ? "in corso" : "archiviata"}] ${nomeFig(p.fig)}: ${testoPratica(p).replace(/\s+/g, " ").slice(0, 380)}${(p.imm || {}).comune ? " · Comune: " + p.imm.comune : ""}`).join("\n")}\n\nNOVITÀ DEGLI ULTIMI GIORNI:\n${N.map((n, i) => `N${i + 1} ${n.titolo}${n.sintesi ? " – " + n.sintesi.slice(0, 160) : ""} (${n.fonte_nome || ""}, ${String(n.pubblicata || n.visto).slice(0, 10)})${(AN[n.id] || {}).norme ? " norme: " + AN[n.id].norme.join(", ") : ""}`).join("\n")}`;
    let r; try { r = await rispondi(domanda, { senzaStoria: true, sistema: sisSmist() }); } catch (e) { problema("Smistamento delle novità sulle pratiche", e); return; }
    const hit = [];
    String(r.testo || "").split("\n").forEach((riga) => { const m = /^\s*[-*•]?\s*P(\d+)\s*\|\s*N(\d+)\s*\|\s*(?:\**(urgente|attenzione|info\w*)\**\s*\|\s*)?(.+)$/i.exec(riga); if (!m) return; const p = P[+m[1] - 1], n = N[+m[2] - 1]; if (p && n && hit.filter((h) => h.p === p).length < 2) hit.push({ p, n, liv: livelloDa(m[3]) || "attenzione", perche: m[4].replace(/\*\*/g, "").slice(0, 300) }); });
    put("ass_smist", { giorno: oggi, lette: [...(st.lette || []), ...N.map((n) => n.id)].slice(-400), ultimi: hit.map((h) => ({ pid: h.p.id, nid: h.n.id, perche: h.perche, liv: h.liv })) });
    hit.sort((a, b) => LIVELLI[b.liv][2] - LIVELLI[a.liv][2]).slice(0, 8).forEach((h) => avvisoAuto(h.p, h.n, h.perche, h.liv));
  }
  function avvisoAuto(p, n, perche, liv) {
    liv = LIVELLI[liv] ? liv : "attenzione";
    p.opp = p.opp || {}; if ((p.opp.avvisati || []).includes(n.id)) return;
    p.opp.avvisati = [...(p.opp.avvisati || []), n.id].slice(-100); p.nuoviAvvisi = (p.nuoviAvvisi || 0) + 1; salvaLista();
    const an = (state.anteprime || {})[n.id] || {}, fig = figPerNotizia(p, n), arch = p.stato !== "aperta", quando = String(n.pubblicata || n.visto || "").slice(0, 10), oggi = new Date().toISOString().slice(0, 10);
    notificaLivello(liv, "avviso", titoloAnon(p), [maschera(perche, p.id), "👉 Il tecnico ne parla nella chat della pratica."], { pid: p.id, fonte: `${nomeFig(fig)} · ${n.fonte_nome || "fonte"}` });
    invia(`📣 AVVISO SPONTANEO IN RIUNIONE${arch ? " (pratica archiviata: valuta se serve un seguito)" : ""}. È uscita ${quando === oggi ? "oggi" : "il " + quando.split("-").reverse().join("/")} questa novità: «${n.titolo}» (${n.fonte_nome || "fonte"}: ${n.link})${(an.norme || []).length ? ". Norme citate: " + an.norme.join(", ") : ""}${(an.scad || []).length ? ". Scadenze: " + an.scad.map((y) => y.c + " " + y.d).join(", ") : ""}${(an.euro || []).length ? ". Importi: " + an.euro.join(", ") : ""}. La segreteria l'ha collegata a questa pratica perché: ${perche}
Verifica con la ricerca web il testo ufficiale (Gazzetta, Normattiva, ente che l'ha emanata). Intervieni tu per primo come un collega in ufficio: «Attenzione, è uscita…». Spiega in modo concreto cosa cambia PER QUESTA PRATICA (parametri, limiti, importi, scadenze, documenti, procedura), da quando vale, articolo e norma esatti, cosa dobbiamo fare da oggi e chi se ne occupa${arch ? "; essendo archiviata, di' se conviene ricontattare il cliente e perché" : ""}. Se serve un collega, chiamalo. Se verificando scopri che non cambia nulla scrivi solo: «Novità letta: per questa pratica non cambia nulla.» Non inventare nulla: se il testo ufficiale non è ancora disponibile dillo.`, { pid: p.id, fig, nascondi: true, web: true, queryWeb: n.titolo, novita: n.id, livello: liv, intervento: "novità del giorno" });
  }
  // 💰 SCHEDA VANTAGGI della pratica: bonus, agevolazioni, offerte, sconti, procedure convenienti, verificati sul web.
  // Ogni giorno l'app ne aggiorna alcune (prima le pratiche toccate dalle novità del giorno), e se trova qualcosa di nuovo manda una notifica.
  const VT_TIPI = { bonus: "🎁", detrazione: "🧾", contributo: "💶", credito: "🏦", agevolazione: "🤝", esenzione: "🆓", sconto: "🏷️", offerta: "🛒", procedura: "⚡", risparmio: "💡", guadagno: "📈", scadenza: "⏰" };
  const nVt = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9àèéìòù ]/g, "").replace(/\s+/g, " ").trim().slice(0, 60);
  // 🔔 formato UNICO delle notifiche (uguale per il canale 📰 Notizie del bot e 🏢 Studio): vedi scripts/notifica.py
  // titolo «emoji Tipo · oggetto», testo con riga principale, punti «•», «👉 cosa fare», «— chi · fonte»; il tocco apre la pratica nell'app.
  // Il canale ntfy è pubblico per chi conosce il nome: mai nomi di clienti (titoli mascherati).
  const TIPI_NTFY = { sera: ["🌙", "Soluzione migliore", "crescent_moon"], vantaggio: ["💰", "Vantaggio per un cliente", "moneybag"], avviso: ["📣", "Novità per una pratica", "loudspeaker"], prova: ["🔔", "Prova", "bell"], funzionario: ["🧑‍⚖️", "Prova del funzionario", "judge"], amico: ["🤝", "Amico di fiducia", "handshake"] };
  function schedaNtfy(tipo, oggetto, righe, o = {}) {
    const [em, nome, tag] = TIPI_NTFY[tipo] || TIPI_NTFY.avviso, pulisci = (x) => String(x || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
    let titolo = `${em} ${nome}${oggetto ? " · " + pulisci(oggetto) : ""}`; if (titolo.length > 110) titolo = titolo.slice(0, 109).trim() + "…";
    const corpo = (righe || []).map(pulisci).filter(Boolean); if (o.fonte) corpo.push("— " + pulisci(o.fonte));
    const app = new URL(location.pathname, location.origin).href + (o.pid ? "?vai=pratica:" + encodeURIComponent(o.pid) : o.vai ? "?vai=" + encodeURIComponent(o.vai) : "");
    return { title: titolo, message: corpo.join("\n").slice(0, 3000) || titolo, tags: [tag], priority: o.prio || 3, click: o.link || app, actions: [...(o.link ? [{ action: "view", label: "🔗 Leggi la fonte", url: o.link, clear: true }] : []), { action: "view", label: "📱 Apri nell'app", url: app, clear: true }] };
  }
  const titoloAnon = (p) => maschera(p.titolo, p.id).replace(/\s*[–-]\s*(\{\{[^}]+\}\}|\[[^\]]+\])/g, "").replace(/(\{\{[^}]+\}\}|\[[^\]]+\])\s*[–-]\s*/g, "").replace(/\{\{[^}]+\}\}|\[(?:nome|cliente)\]/g, "").trim().slice(0, 70) || "una pratica";
  function notifica(tipo, oggetto, righe, o = {}) {
    // v347: con ntfy spento (scelta di Francesco) l'avviso arriva come notifica dell'app; Telegram lo manda l'ufficio H24
    if (window.Notifiche && !window.Notifiche.cfg().ntfy) { window.Notifiche.locale(tipo, titoloAnon && typeof oggetto === "object" ? titoloAnon(oggetto) : String(oggetto), righe); return; }
    fetch("data/catasto/config.json").then((x) => x.json()).then((c) => c.topic_avvisi && fetch("https://ntfy.sh/", { method: "POST", body: JSON.stringify(Object.assign({ topic: c.topic_avvisi }, schedaNtfy(tipo, oggetto, righe, o))) })).catch(() => {});
  }
  window._schedaNtfy = schedaNtfy; window._titoloAnon = (p) => titoloAnon(p);

  async function vantaggi(pid, manuale, tentativo = 0) {
    const p = pratica(pid); if (!p || p.corso || !haIA() || (A.vtIn = A.vtIn || {})[pid]) return false;
    if (A.attesa && !manuale) return false;
    const vt = p.vant = p.vant || { voci: [], no: [] }, im = p.imm || {}, AN = state.anteprime || {};
    const N = (state.news || []).filter((n) => Date.now() - Date.parse(n.pubblicata || n.visto) < 60 * 864e5 && !dubbia(n) && (OPP_RX.test(n.titolo + " " + (n.sintesi || "")) || (n.aree || []).includes("bonus")))
      .sort((a, b) => Date.parse(b.pubblicata || b.visto) - Date.parse(a.pubblicata || a.visto)).slice(0, 30);
    const gia = (vt.voci || []).map((v) => `- ${v.tit}`).join("\n"), no = (vt.no || []).join("; ");
    const vecchio = A.lavoro; A.lavoro = pid; A.vtIn[pid] = true; if (A.aperta === pid) aggiorna();
    try {
      const domanda = `PRATICA (professionista: ${nomeFig(p.fig)}${(p.team || []).length ? ", squadra: " + p.team.map(nomeFig).join(", ") : ""}):\n${maschera(testoPratica(p), pid).replace(/\s+/g, " ").slice(0, 2500)}${im.comune ? "\nComune dell'immobile: " + im.comune + " (Campania)" : ""}${im.categoria ? "\nCategoria catastale: " + im.categoria : ""}
\nNOVITÀ RACCOLTE DALL'APP NEGLI ULTIMI 60 GIORNI (bonus, bandi, incentivi, semplificazioni):\n${N.map((n, i) => `N${i + 1} ${String(n.pubblicata || n.visto || "").slice(0, 10)} · ${n.fonte_nome || ""}: ${n.titolo}${(AN[n.id] || {}).scad ? " · scadenze: " + AN[n.id].scad.join(", ") : ""} (${n.link})`).join("\n") || "nessuna"}
${gia ? "\nVANTAGGI GIÀ SEGNALATI (ricontrollali: tienili se valgono ancora, aggiorna importi e scadenze, togli quelli scaduti):\n" + gia : ""}${no ? "\nIL TITOLARE HA DETTO CHE NON INTERESSANO: " + no : ""}`;
      const r = await rispondi(domanda, { senzaStoria: true, web: true, queryWeb: `bonus detrazioni contributi agevolazioni ${new Date().getFullYear()} ${maschera(p.titolo, pid).replace(/–.*$/, "")} ${im.comune || "Campania"}`, sistema: `Sei il consulente più sveglio di uno studio tecnico multidisciplinare in provincia di Caserta: «scaltro come una volpe», aggiornato ogni giorno. Il tuo compito: per QUESTA pratica e QUESTO cliente trova TUTTO quello che si può sfruttare per risparmiare, guadagnare o fare meglio: bonus edilizi ed energetici, detrazioni fiscali, contributi e bandi (Stato, Regione Campania, Comune, GSE, Camera di commercio, UE), crediti d'imposta, agevolazioni (prima casa, giovani, under 36, imprese, agricoltura), esenzioni, procedure semplificate o più rapide, sconti e offerte (fornitori, energia, assicurazioni, materiali), modi per valorizzare l'immobile, scadenze da non perdere.
Oggi è il ${oggi()}. VERIFICA OGNI VOCE CON LA RICERCA WEB su fonti ufficiali (Agenzia delle Entrate, GSE, ENEA, MIMIT, MASE, Regione Campania, Gazzetta Ufficiale, Normattiva, Comune) e controlla che sia ANCORA IN VIGORE oggi, con importi e scadenze aggiornati. Niente invenzioni: se non trovi conferma, non metterla.
Usa anche le novità raccolte dall'app (citale col codice N). Tieni conto dei dati della pratica: se manca un dato decisivo (es. ISEE, età, regime fiscale), metti la voce e scrivi nel campo "serve" cosa chiedere al cliente.
Rispondi SOLO con un array JSON (senza testo prima o dopo), da 0 a 10 voci, le più convenienti prima. Ogni voce:
{"tit":"nome breve","tipo":"bonus|detrazione|contributo|credito|agevolazione|esenzione|sconto|offerta|procedura|risparmio|guadagno|scadenza","quanto":"importo o percentuale o risparmio stimato","perche":"perché vale per questa pratica, in 1-2 frasi","come":"cosa fare, a chi chiedere, entro quando","scad":"scadenza o vuoto","serve":"dati da chiedere al cliente o vuoto","fonte":"nome della fonte ufficiale","link":"URL della fonte","n":"codice N se viene da una novità dell'app, o vuoto"}` });
      const t = String(r.testo || ""), j = t.slice(t.indexOf("["), t.lastIndexOf("]") + 1);
      let L = []; try { L = JSON.parse(j); } catch (e) { if (manuale) A.vtErr = "L'IA ha risposto in un formato sbagliato: riprova."; else problema("Scheda Vantaggi di una pratica", new Error("risposta dell'IA in formato sbagliato")); return false; }
      const q = pratica(pid); if (!q || !Array.isArray(L)) return false;
      const prima = new Set((vt.voci || []).map((v) => nVt(v.tit))), webOk = (r.web || []).length > 0;
      const ora = Date.now(), noSet = new Set((vt.no || []).map(nVt));
      const voci = L.filter((v) => v && v.tit && !noSet.has(nVt(v.tit))).slice(0, 10).map((v) => {
        const nn = /^N(\d+)$/i.exec(String(v.n || "").trim()), nw = nn ? N[+nn[1] - 1] : null, old = (vt.voci || []).find((x) => nVt(x.tit) === nVt(v.tit));
        return { tit: String(v.tit).slice(0, 120), tipo: VT_TIPI[v.tipo] ? v.tipo : "agevolazione", quanto: String(v.quanto || "").slice(0, 120), perche: String(v.perche || "").slice(0, 400), come: String(v.come || "").slice(0, 400), scad: String(v.scad || "").slice(0, 60), serve: String(v.serve || "").slice(0, 200), fonte: String(v.fonte || (nw && nw.fonte_nome) || "").slice(0, 80), link: /^https?:\/\//.test(v.link || "") ? v.link : nw ? nw.link : "", da: old ? old.da : ora, nuovo: old ? old.nuovo : !prima.size ? false : true };
      });
      // 🔍 doppio controllo: una seconda IA diversa ricontrolla ogni voce; quelle in dubbio restano ma con l'avviso, e non fanno suonare il telefono
      let ctrl = null;
      if (voci.length && get("ass_doppio", true)) {
        try {
          const c = await doppioControllo(voci.map((v, i) => `V${i + 1} ${v.tit} — ${v.quanto || "-"} — ${v.perche} — scadenza: ${v.scad || "-"} — fonte: ${v.fonte} ${v.link}`).join("\n"), { evita: r.modello, max: 10, queryWeb: `${voci.slice(0, 3).map((v) => v.tit).join(" ")} ${new Date().getFullYear()} requisiti scadenza`, extra: "\nIl testo è un elenco di vantaggi V1, V2…: ogni riga «- » deve iniziare col codice della voce che non torna, es. «- V2: il bonus è scaduto il 31/12/2025»." });
          voci.forEach((v, i) => { const pr = c.punti.find((x) => new RegExp("^V" + (i + 1) + "\\b", "i").test(x)); v.ctrl = pr ? "dubbio" : c.esito === "?" ? "" : "ok"; v.ctrlN = pr ? pr.replace(/^V\d+\s*[:\-–]?\s*/i, "") : ""; });
          ctrl = { esito: c.esito, mod: c.mod, web: c.web, d: c.d };
        } catch (e) { if (e.message === "ANNULLATO") throw e; problema("Doppio controllo dei vantaggi", e); }
      }
      const nuove = voci.filter((v) => !prima.has(nVt(v.tit)));
      q.vant = { voci, no: vt.no || [], t: ora, web: webOk, modello: r.modello || "", ctrl, fonti: (r.web || []).slice(0, 8).map((w) => ({ t: w.title, u: w.uri })) };
      // livello: urgente se una voce confermata scade entro 30 giorni (il telefono suona), altrimenti attenzione (arriva in silenzio)
      const livV = (L) => L.some((v) => v.ctrl !== "dubbio" && scadeEntro(v.scad, 30)) ? "urgente" : "attenzione", sicure = (L) => L.filter((v) => v.ctrl !== "dubbio");
      if (prima.size && nuove.length) { q.vant.nuovi = (vt.nuovi || 0) + nuove.length; q.nuoviAvvisi = (q.nuoviAvvisi || 0) + 1; if (sicure(nuove).length) notificaLivello(livV(nuove), "vantaggio", titoloAnon(q), [...sicure(nuove).slice(0, 4).map((v) => "• " + v.tit + (v.quanto ? " (" + v.quanto + ")" : "") + (v.scad ? " · entro " + v.scad : "")), "👉 Guarda la scheda 💰 Vantaggi della pratica."], { pid: q.id, fonte: "verificato sul web e col doppio controllo" }); }
      else if (!prima.size && voci.length && !manuale) { q.vant.nuovi = voci.length; q.nuoviAvvisi = (q.nuoviAvvisi || 0) + 1; if (sicure(voci).length) notificaLivello(livV(voci), "vantaggio", titoloAnon(q), [...sicure(voci).slice(0, 4).map((v) => "• " + v.tit + (v.quanto ? " (" + v.quanto + ")" : "") + (v.scad ? " · entro " + v.scad : "")), "👉 Guarda la scheda 💰 Vantaggi della pratica."], { pid: q.id, fonte: "verificato sul web e col doppio controllo" }); }
      salvaLista(); risolto("Scheda Vantaggi di una pratica", "Vantaggi del giorno"); return true;
    } catch (e) {
      if (manuale) A.vtErr = e.message === "CHIAVE" ? "Serve una chiave IA (tocca 🔑)." : "Non sono riuscito a cercare adesso: riprova tra poco.";
      // v208: senza rete o con l'IA lenta non si segna subito il problema: si riprova da soli (appena torna la rete, o tra 3 minuti), al massimo 2 volte
      else if (tentativo < 2 && e.message !== "ANNULLATO" && (e.stato === 408 || /Failed to fetch|NetworkError|TEMPO|Load failed|Nessuna connessione o servizio/i.test(e.message || "") || navigator.onLine === false)) riprovaVantaggi(pid, tentativo + 1);
      else problema("Scheda Vantaggi di una pratica", e);
      return false;
    }
    finally { A.lavoro = vecchio; delete A.vtIn[pid]; aggiorna(); }
  }
  function riprovaVantaggi(pid, n) {
    const via = () => { quandoLibero(() => vantaggi(pid, false, n).catch((e) => problema("Scheda Vantaggi di una pratica", e))); };
    if (navigator.onLine === false) window.addEventListener("online", () => setTimeout(via, 20000), { once: true }); else setTimeout(via, 3 * 60000);
  }
  // una volta al giorno: prima le pratiche toccate dalle novità del giorno, poi quelle senza scheda, poi le più vecchie (max 3 al giorno per non finire Gemini)
  async function vantaggiGiorno() {
    const oggi = new Date().toISOString().slice(0, 10), st = get("ass_vant_g", {}); if (st.giorno === oggi && (st.fatte || 0) >= 10) return;
    if (!haIA() || A.attesa || get("ass_avvisi", "si") !== "si") return;
    const fatte = st.giorno === oggi ? st.fatte || 0 : 0, toccate = new Set(((get("ass_smist", {}).ultimi) || []).map((x) => x.pid));
    const P = PR.filter((p) => p.stato === "aperta" && !p.corso && !(A.vtIn || {})[p.id] && !((p.vant || {}).t > Date.now() - 20 * 36e5))
      .sort((a, b) => (toccate.has(b.id) - toccate.has(a.id)) || (!b.vant - !a.vant) || ((a.vant || {}).t || 0) - ((b.vant || {}).t || 0));
    const p = P.find((x) => toccate.has(x.id) || !x.vant || Date.now() - (x.vant.t || 0) > 6 * 864e5); if (!p) { put("ass_vant_g", { giorno: oggi, fatte: 10 }); return; }
    put("ass_vant_g", { giorno: oggi, fatte: fatte + 1 });
    await vantaggi(p.id, false);
  }
  window._vantaggi = vantaggi; window._vantaggiGiorno = vantaggiGiorno;
  setTimeout(() => { vantaggiGiorno().catch((e) => problema("Vantaggi del giorno", e)); }, 90000);

  // ==================== 🤖 SQUADRA DEI CERVELLI (v207) ====================
  // Non un cervello unico ma tanti piccoli cervelli, ognuno con un mestiere, coordinati dal CERVELLO CAPO.
  // Ognuno lavora dove conviene: GitHub (notizie, anti-bufala, norme), ☁️ Cloudflare (smistatore ogni ora, anche ad app chiusa),
  // 📱 telefono (tutto quello che tocca i dati veri dei clienti). Si parlano scrivendo nei fatti delle pratiche, nel cervello
  // dello studio e nelle schede, sempre con DATA e FONTE. All'IA vanno solo dati anonimi (segnaposto).
  return { bloccoParcella, capo, normeCitate, registroNorme, kNorma, normeRecenti, normeLocale, verificaNormeWeb, pannelloNorme, OPP_RX, testoPratica, oppPer, avvisoNovita, sisSmist, smistamento, VT_TIPI, titoloAnon, notifica, vantaggi, vantaggiGiorno };
};
