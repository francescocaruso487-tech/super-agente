/* 🏗️ Cantiere (v266, primo dei «moduli nuovi» sopra la bacheca degli eventi e le azioni da approvare): per ogni lavoro
   – voci di lavorazione con importo e avanzamento → SAL (stato di avanzamento) con importo del periodo, ritenuta, IVA e da pagare;
   – costi reali per categoria contro il budget → margine;
   – magazzino materiali con carichi, scarichi e avviso «sotto scorta»;
   – documenti di sicurezza e scadenze (POS, PSC, DURC, assicurazioni…).
   Tutto sul telefono (`ass_cantieri`), nessuna IA. Quando emetti un SAL l'app PROPONE di scriverlo nella pratica (lo approvi tu) e lo annuncia sulla bacheca (cantiere.sal).
   Le aliquote (IVA, ritenuta) le scrivi tu: l'app calcola, non decide il trattamento fiscale. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const n = (v) => { const x = parseFloat(String(v ?? "").replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return isFinite(x) ? x : 0; };
  const eu = (x) => (x || 0).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
  const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
  const nid = () => "x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const oggi = () => new Date().toISOString().slice(0, 10), dIt = (iso) => iso ? new Date(iso + "T12:00").toLocaleDateString("it-IT") : "";
  const CAT_COSTI = ["Materiali", "Manodopera", "Noli", "Subappalto", "Sicurezza", "Altro"];
  const DOC_TIPICI = ["POS (piano operativo di sicurezza)", "PSC (piano di sicurezza e coordinamento)", "Notifica preliminare", "DURC delle imprese", "Assicurazione (RC / polizza cantiere)", "Idoneità tecnico-professionale delle imprese"];
  const S = { id: "", tab: "sal", msg: "", conferma: "" };
  const tutti = () => J("ass_cantieri", []), salva = (L) => W("ass_cantieri", L), cur = () => tutti().find((c) => c.id === S.id);
  const mod = (fn) => { const L = tutti(), c = L.find((x) => x.id === S.id); if (!c) return false; const r = fn(c); salva(L); return r === undefined ? true : r; };
  // ---------- calcoli (puri: li prova anche il test) ----------
  const totaleContratto = (c) => r2((c.voci || []).reduce((s, v) => s + n(v.imp), 0));
  const lordoCumulato = (c) => r2((c.voci || []).reduce((s, v) => s + n(v.imp) * Math.min(100, Math.max(0, n(v.perc))) / 100, 0));
  const ultimoSal = (c) => (c.sal || [])[(c.sal || []).length - 1];
  const prossimoSal = (c) => { const prec = ultimoSal(c), cum = lordoCumulato(c), periodo = r2(cum - (prec ? prec.cum : 0)), rit = r2(periodo * n(c.rit) / 100), iva = r2(periodo * n(c.iva) / 100);
    return { cum, periodo, rit, iva, imponibile: periodo, daPagare: r2(periodo - rit + iva), pc: totaleContratto(c) ? r2((cum / totaleContratto(c)) * 100) : 0 }; };
  const costi = (c) => { const per = {}; (c.spese || []).forEach((s) => { per[s.cat] = r2((per[s.cat] || 0) + n(s.imp)); }); const tot = r2(Object.values(per).reduce((a, b) => a + b, 0)); return { per, tot }; };
  const margine = (c) => { const k = costi(c).tot, pr = prossimoSal(c).cum; return { incassabile: pr, costi: k, utile: r2(pr - k), previsto: r2(totaleContratto(c) - n(c.budget)) }; };
  const sottoScorta = (c) => (c.mag || []).filter((m) => n(m.min) > 0 && n(m.gi) < n(m.min));
  const docVicini = (c, gg = 30, ora = Date.now()) => (c.doc || []).filter((d) => d.scad && new Date(d.scad + "T12:00").getTime() <= ora + gg * 864e5).sort((a, b) => a.scad.localeCompare(b.scad));
  // v280: imprese/squadre/mezzi con scadenza (DURC, assicurazione, verifica…), giornale, lista da ordinare
  const TIPI_IMP = { squadra: "Squadra", subappalto: "Subappaltatore", mezzo: "Attrezzatura / mezzo" };
  const impVicine = (c, gg = 30, ora = Date.now()) => (c.imp || []).filter((x) => x.scad && new Date(x.scad + "T12:00").getTime() <= ora + gg * 864e5).sort((a, b) => a.scad.localeCompare(b.scad));
  const daOrdinare = (c) => sottoScorta(c).map((m) => ({ nome: m.nome, um: m.um || "", q: r2(Math.max(0, n(m.min) * 2 - n(m.gi))) })); // si riporta la scorta a due volte il minimo
  const testoOrdine = (c) => { const L = daOrdinare(c); return L.length ? `Da ordinare per ${c.nome} (${dIt(oggi())}):\n` + L.map((x) => `- ${x.nome}: ${x.q} ${x.um}`.trim()).join("\n") : ""; };
  // v282: documenti per l'ingresso in cantiere di ogni impresa/squadra e rapporto di periodo (HTML da stampare o salvare in PDF dal telefono)
  const DOC_ACCESSO = ["Visura camerale", "DURC in corso di validità", "Documento di valutazione dei rischi (o autocertificazione)", "POS dell'impresa", "Idoneità tecnico-professionale (art. 90 c. 9 D.Lgs. 81/2008)", "Elenco dei lavoratori e formazione sulla sicurezza", "Assicurazione RC", "Nomina RSPP e medico competente"];
  const accesso = (x) => { const A = x.acc || {}, tot = DOC_ACCESSO.length, ok = DOC_ACCESSO.filter((_, i) => A[i]).length; return { ok, tot, mancano: DOC_ACCESSO.filter((_, i) => !A[i]), pronta: ok === tot }; };
  const testoRichiesta = (c, x) => { const a = accesso(x); return a.pronta ? "" : `Spett.le ${x.nome},\nper l'ingresso in cantiere (${c.nome}) vi chiediamo di inviarci i seguenti documenti:\n${a.mancano.map((d) => "- " + d).join("\n")}\nCordiali saluti`; };
  const escH = (t) => String(t ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  function rapportoHtml(c, da, a, foto) {
    const G = (c.gio || []).filter((g) => (!da || g.data >= da) && (!a || g.data <= a)).sort((x, y) => x.data.localeCompare(y.data)), P = prossimoSal(c);
    return `<!doctype html><html lang="it"><meta charset="utf-8"><title>Rapporto ${escH(c.nome)}</title><style>body{font:14px/1.45 system-ui,sans-serif;max-width:800px;margin:20px auto;padding:0 14px;color:#111}h1{font-size:20px}h2{font-size:15px;border-bottom:1px solid #999;padding-bottom:3px;margin-top:22px}img{max-width:48%;margin:4px;border-radius:4px}.r{margin:8px 0;padding:6px 8px;border-left:3px solid #999}</style>
<h1>Rapporto di cantiere: ${escH(c.nome)}</h1><p>Periodo ${da ? dIt(da) : "dall'inizio"} – ${a ? dIt(a) : dIt(oggi())}. Avanzamento ${P.pc}% · contratto ${escH(eu(totaleContratto(c)))}.</p>
<h2>Giornale dei lavori</h2>${G.length ? G.map((g) => `<div class="r"><b>${dIt(g.data)}</b>${g.pres ? " · presenti " + escH(g.pres) : ""}${g.meteo ? " · " + escH(g.meteo) : ""}<br>${escH(g.lav)}${g.prob ? "<br><b>Problemi:</b> " + escH(g.prob) : ""}</div>`).join("") : "<p>Nessun rapporto giornaliero nel periodo.</p>"}
<h2>Avanzamento (SAL)</h2>${(c.sal || []).length ? (c.sal || []).map((s) => `<p>SAL n. ${s.n} del ${dIt(s.data)}: ${escH(eu(s.periodo))} (avanzamento ${s.pc}%), da pagare ${escH(eu(s.daPagare))}</p>`).join("") : "<p>Nessun SAL emesso.</p>"}
<h2>Imprese e documenti</h2>${(c.imp || []).length ? (c.imp || []).map((x) => { const q = accesso(x); return `<p>${escH(x.nome)} (${escH(TIPI_IMP[x.tipo] || "")}): documenti d'accesso ${q.ok}/${q.tot}${x.scad ? " · scadenza " + dIt(x.scad) : ""}</p>`; }).join("") : "<p>Nessuna impresa registrata.</p>"}
${(foto || []).length ? `<h2>Foto</h2>${foto.map((f) => `<img src="${f}" alt="foto del cantiere">`).join("")}` : ""}
<p style="margin-top:24px;color:#666">Generato dall'app il ${dIt(oggi())}. Documento di lavoro: non sostituisce il giornale dei lavori ufficiale.</p></html>`;
  }
  const testoGiornale = (c, g) => `${c.nome}: rapporto del ${dIt(g.data)}. Presenti ${g.pres || "n.d."}; meteo ${g.meteo || "n.d."}. Lavori svolti: ${g.lav || "—"}.${g.prob ? " Problemi: " + g.prob + "." : ""}`;
  function testoSal(c, s) { return `${c.nome}: SAL n. ${s.n} del ${dIt(s.data)}. Avanzamento ${s.pc}% (lavori eseguiti ${eu(s.cum)} su ${eu(s.contratto)}). Importo del periodo ${eu(s.periodo)}; IVA ${eu(s.iva)}; ritenuta ${eu(s.rit)}; da pagare ${eu(s.daPagare)}.`; }
  function emettiSal(id) {
    const L = tutti(), c = L.find((x) => x.id === id); if (!c) throw new Error("cantiere non trovato");
    const p = prossimoSal(c); if (p.periodo <= 0) throw new Error("non c'è avanzamento nuovo dall'ultimo SAL: aggiorna le percentuali delle voci");
    const s = { n: (c.sal || []).length + 1, data: oggi(), ...p, contratto: totaleContratto(c), rit_pc: n(c.rit), iva_pc: n(c.iva), voci: (c.voci || []).map((v) => ({ d: v.d, perc: n(v.perc) })) };
    (c.sal = c.sal || []).push(s); if (!salva(L)) throw new Error("memoria del telefono piena");
    const t = testoSal(c, s);
    if (window.Registro) window.Registro.annota("cantiere", `SAL n. ${s.n} emesso (${c.nome.slice(0, 40)})`);
    if (window.Eventi) window.Eventi.emit("cantiere.sal", { testo: `SAL n. ${s.n}: ${eu(s.periodo)}` });
    if (window.Approvazioni) window.Approvazioni.proponi({ da: "Cantiere", titolo: `Scrivi nella pratica: SAL n. ${s.n} di ${c.nome.slice(0, 40)}`, dettaglio: t, tipo: "fatto", dati: { testo: "🏗️ " + t } });
    return s;
  }
  function movimento(mid, q, nota) { return mod((c) => { const m = (c.mag || []).find((x) => x.id === mid); if (!m) return false; m.gi = r2(n(m.gi) + n(q)); (m.mov = m.mov || []).unshift({ d: oggi(), q: n(q), nota: String(nota || "").slice(0, 60) }); m.mov = m.mov.slice(0, 20); return true; }); }
  // ---------- interfaccia ----------
  const inp = (k, ph, v = "", cl = "") => `<input class="ass-in ${cl}" data-cn-f="${k}" placeholder="${ph}" value="${esc(v)}" autocomplete="off">`;
  const txtScad = (d) => d.scad ? "scade il " + dIt(d.scad) + (new Date(d.scad + "T12:00").getTime() < Date.now() ? " · ⚠️ scaduto" : "") : "senza scadenza";
  const sumSalT = (c) => { const P = prossimoSal(c); return `<b>Prossimo SAL</b><p>Lavori eseguiti finora ${eu(P.cum)} · di questo periodo <b>${eu(P.periodo)}</b><br>IVA ${eu(P.iva)} · ritenuta ${eu(P.rit)} · <b>da pagare ${eu(P.daPagare)}</b></p>`; };
  const sumSal = (c) => `<div id="cn-sum-t">${sumSalT(c)}</div><button class="mini on" data-cn-sal${prossimoSal(c).periodo > 0 ? "" : " disabled"}>🧾 Emetti il SAL n. ${(c.sal || []).length + 1}</button>`; // il tasto non si ridisegna mai durante la modifica di un campo: altrimenti il tocco andrebbe perso
  const sumCosti = (c) => { const K = costi(c), M = margine(c); return `<b>Margine</b><p>Costi sostenuti ${eu(K.tot)}${n(c.budget) ? ` su budget ${eu(n(c.budget))}${K.tot > n(c.budget) ? " ⚠️ <b>budget superato</b>" : ""}` : ""}<br>Lavori eseguiti ${eu(M.incassabile)} → utile finora <b>${eu(M.utile)}</b>${n(c.budget) ? ` · utile previsto a fine lavori ${eu(M.previsto)}` : ""}</p>${Object.keys(K.per).length ? `<small class="ass-nota">${CAT_COSTI.filter((x) => K.per[x]).map((x) => `${x} ${eu(K.per[x])}`).join(" · ")}</small>` : ""}`; };
  function aggiornaSomme() { const c = cur(), z = $("#cn-sum"); if (c && z) { if (S.tab === "costi") z.innerHTML = sumCosti(c); else { const t = $("#cn-sum-t"), bt = $("#cn-sum [data-cn-sal]"); if (t) t.innerHTML = sumSalT(c); if (bt) bt.disabled = !(prossimoSal(c).periodo > 0); } } if (c) (c.voci || []).forEach((v) => { const e = $(`#cn-ov [data-cn-eseg="${v.id}"]`); if (e) e.textContent = `${eu(n(v.imp))} · eseguito ${eu(r2(n(v.imp) * Math.min(100, n(v.perc)) / 100))}`; }); }
  function render() {
    const o = $("#cn-ov"); if (!o) return; const L = tutti(), c = cur(), PR = window.praticheTutte ? window.praticheTutte() : [];
    let corpo = "";
    if (!c) {
      corpo = `<p class="ass-nota">Un cantiere per ogni lavoro: SAL, costi, magazzino e sicurezza. Scegli un cantiere o creane uno.</p>
        ${L.map((x) => `<button class="rt-riga" data-cn-apri="${esc(x.id)}"><span>🏗️ <b>${esc(x.nome)}</b></span><small>${prossimoSal(x).pc}% avanzamento · ${(x.sal || []).length} SAL · contratto ${eu(totaleContratto(x))}${sottoScorta(x).length ? " · ⚠️ sotto scorta" : ""}${docVicini(x).length ? " · ⏰ documenti in scadenza" : ""}</small></button>`).join("")}
        <div class="bib-ed">${inp("nome", "Nome del cantiere (es. Ristrutturazione Via Roma)")}<select class="ass-in" data-cn-f="pid"><option value="">Nessuna pratica collegata</option>${PR.map((p) => `<option value="${esc(p.id)}">${esc(String(p.titolo).slice(0, 45))}</option>`).join("")}</select><button class="mini on" data-cn-nuovo>➕ Crea il cantiere</button></div>`;
    } else {
      const P = prossimoSal(c), ss = sottoScorta(c), dv = docVicini(c);
      const tab = (k, et) => `<button class="chip${S.tab === k ? " on" : ""}" data-cn-t="${k}">${et}</button>`;
      corpo = `<p class="ass-nota"><b>${esc(c.nome)}</b> · avanzamento ${P.pc}% · contratto ${eu(totaleContratto(c))} <button class="mini" data-cn-indietro>↩ Tutti i cantieri</button></p>
        <div class="hm-es">${tab("sal", "📈 Voci e SAL")}${tab("costi", "💶 Costi")}${tab("mag", "📦 Magazzino" + (ss.length ? " ⚠️" : ""))}${tab("sic", "🦺 Sicurezza" + (dv.length ? " ⏰" : ""))}${tab("imp", "👷 Imprese e mezzi" + (impVicine(c).length ? " ⏰" : ""))}${tab("gio", "📝 Giornale")}</div>`;
      if (S.tab === "sal") corpo += `
        <div class="bib-ed"><b>Aliquote</b> (le scegli tu) · IVA % ${inp("iva", "es. 10", c.iva ?? "", "cn-s")} · Ritenuta % ${inp("rit", "es. 0,5", c.rit ?? "", "cn-s")}</div>
        ${(c.voci || []).map((v) => `<div class="ass-comp"><span><b>${esc(v.d)}</b><small data-cn-eseg="${esc(v.id)}">${eu(n(v.imp))} · eseguito ${eu(r2(n(v.imp) * Math.min(100, n(v.perc)) / 100))}</small></span><span class="ass-locb"><input class="ass-in cn-s" data-cn-p="${esc(v.id)}" value="${esc(v.perc ?? 0)}" inputmode="decimal" aria-label="Percentuale eseguita"> %<button class="mini" data-cn-via="voci:${esc(v.id)}">🗑️</button></span></div>`).join("") || `<p class="ass-nota">Aggiungi le voci del contratto (lavorazione e importo).</p>`}
        <div class="bib-ed">${inp("vd", "Lavorazione (es. Demolizioni)")}${inp("vi", "Importo €", "", "cn-s")}<button class="mini" data-cn-voce>➕ Aggiungi voce</button></div>
        <div class="bib-r" id="cn-sum">${sumSal(c)}</div>
        ${(c.sal || []).slice().reverse().map((s) => `<p class="ass-nota">SAL n. ${s.n} del ${dIt(s.data)}: ${eu(s.periodo)} (avanzamento ${s.pc}%) · da pagare ${eu(s.daPagare)}</p>`).join("")}
        ${(c.sal || []).length ? `<div class="ass-az"><button class="mini" data-cn-copia>📋 Copia l'ultimo SAL</button><button class="mini" data-cn-csv>⬇️ SAL in Excel (.csv)</button><button class="mini" data-cn-via="sal:ultimo">${S.conferma === "sal:ultimo" ? "Sicuro? Tocca ancora" : "↩ Annulla l'ultimo SAL"}</button></div>` : ""}`;
      if (S.tab === "costi") corpo += `
        <div class="bib-ed">Budget dei costi € ${inp("budget", "es. 80000", c.budget ?? "", "cn-s")}</div>
        <div class="bib-r" id="cn-sum">${sumCosti(c)}</div>
        <div class="bib-ed">${inp("sd", "Spesa (es. Cemento fornitore Rossi)")}${inp("si", "Importo €", "", "cn-s")}<select class="ass-in" data-cn-f="sc">${CAT_COSTI.map((x) => `<option>${x}</option>`).join("")}</select><button class="mini" data-cn-spesa>➕ Aggiungi spesa</button></div>
        ${(c.spese || []).slice().reverse().slice(0, 30).map((s) => `<div class="ass-comp"><span><b>${esc(s.d)}</b><small>${esc(s.cat)} · ${dIt(s.data)}</small></span><span class="ass-locb"><b>${eu(n(s.imp))}</b><button class="mini" data-cn-via="spese:${esc(s.id)}">🗑️</button></span></div>`).join("")}`;
      if (S.tab === "mag") corpo += `${ss.length ? `<p class="ass-nota">⚠️ Sotto scorta: <b>${ss.map((m) => esc(m.nome)).join(", ")}</b></p>` : ""}
        ${(c.mag || []).map((m) => `<div class="ass-comp"><span><b>${esc(m.nome)}</b><small>${n(m.gi)} ${esc(m.um || "")}${n(m.min) ? ` · minimo ${n(m.min)}` : ""}${n(m.min) > 0 && n(m.gi) < n(m.min) ? " · ⚠️ sotto scorta" : ""}${(m.mov || [])[0] ? ` · ultimo: ${m.mov[0].q > 0 ? "+" : ""}${m.mov[0].q} il ${dIt(m.mov[0].d)}` : ""}</small></span><span class="ass-locb"><input class="ass-in cn-s" data-cn-q="${esc(m.id)}" placeholder="Quantità" inputmode="decimal"><button class="mini" data-cn-carico="${esc(m.id)}">➕ Carico</button><button class="mini" data-cn-scarico="${esc(m.id)}">➖ Scarico</button><button class="mini" data-cn-via="mag:${esc(m.id)}">🗑️</button></span></div>`).join("") || `<p class="ass-nota">Nessun materiale in magazzino.</p>`}
        <div class="bib-ed">${inp("mn", "Materiale (es. Sacchi di cemento)")}${inp("mu", "Unità (sacchi, m, kg…)", "", "cn-s")}${inp("mg", "Giacenza iniziale", "", "cn-s")}${inp("mm", "Scorta minima", "", "cn-s")}<button class="mini" data-cn-mat>➕ Aggiungi materiale</button></div>
        ${ss.length ? `<div class="ass-az"><button class="mini" data-cn-ordine>📋 Copia la lista da ordinare (${ss.length})</button></div>` : ""}`;
      if (S.tab === "imp") corpo += `<p class="ass-nota">Squadre, subappaltatori e mezzi del cantiere. La scadenza è quella che conta (DURC, assicurazione, verifica o revisione del mezzo): quando è vicina l'app te lo dice sulla bacheca.</p>
        ${(c.imp || []).map((x) => `<div class="ass-comp"><span><b>${esc(x.nome)}</b><small data-cn-ism="${esc(x.id)}">${esc(TIPI_IMP[x.tipo] || "")}${x.ruolo ? " · " + esc(x.ruolo) : ""} · ${txtScad(x)}</small></span><span class="ass-locb"><input class="ass-in" type="date" data-cn-is="${esc(x.id)}" value="${esc(x.scad || "")}" aria-label="Scadenza"><button class="mini" data-cn-via="imp:${esc(x.id)}">${S.conferma === "imp:" + x.id ? "Sicuro?" : "🗑️"}</button></span></div>${x.tipo !== "mezzo" ? `<details class="bib-r"><summary data-cn-accs="${esc(x.id)}">Documenti per l'accesso: <b>${accesso(x).ok}/${accesso(x).tot}</b>${accesso(x).pronta ? " ✅ pronta" : ""}</summary>${DOC_ACCESSO.map((d, i) => `<label class="ass-nota" style="display:block"><input type="checkbox" data-cn-acc="${esc(x.id)}:${i}"${(x.acc || {})[i] ? " checked" : ""}> ${esc(d)}</label>`).join("")}${accesso(x).pronta ? "" : `<button class="mini" data-cn-richiesta="${esc(x.id)}">📋 Copia la richiesta dei documenti mancanti</button>`}</details>` : ""}`).join("") || `<p class="ass-nota">Ancora nessuna impresa o mezzo.</p>`}
        <div class="bib-ed">${inp("in", "Nome (es. Edil Rossi srl, Gru a torre)")}<select class="ass-in" data-cn-f="it">${Object.entries(TIPI_IMP).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>${inp("ir", "Cosa fa (es. impianti elettrici)")}<button class="mini" data-cn-imp>➕ Aggiungi</button></div>`;
      if (S.tab === "gio") corpo += `<p class="ass-nota">Il rapporto del giorno: scrivilo qui, poi copialo o proponi di metterlo nella pratica (lo approvi tu).</p>
        <div class="bib-ed"><input class="ass-in" type="date" data-cn-f="gd" value="${oggi()}">${inp("gp", "Persone presenti (es. 6)")}${inp("gm", "Meteo (es. sereno 14°)")}<textarea class="ass-in" rows="3" data-cn-f="gl" placeholder="Lavori svolti oggi"></textarea>${inp("gx", "Problemi o ritardi (facoltativo)")}<button class="mini on" data-cn-gio>💾 Salva il rapporto</button></div>
        <div class="bib-ed"><b>Rapporto del periodo</b> (giornale, SAL, imprese e foto, da stampare o salvare in PDF)<br>Dal <input class="ass-in" type="date" data-cn-f="rd"> al <input class="ass-in" type="date" data-cn-f="ra" value="${oggi()}"><label class="mini" style="display:inline-block;margin:4px 0">📷 Aggiungi foto<input type="file" accept="image/*" multiple data-cn-rfoto hidden></label><span class="ass-nota" data-cn-rfn></span><button class="mini on" data-cn-rapporto>📄 Crea il rapporto</button></div>
        ${(c.gio || []).slice().reverse().slice(0, 15).map((g) => `<div class="bib-r"><b>${dIt(g.data)}</b> <small>${esc(g.pres ? g.pres + " presenti · " : "")}${esc(g.meteo || "")}</small><br><small>${esc(g.lav || "")}${g.prob ? " ⚠️ " + esc(g.prob) : ""}</small><div class="ass-az"><button class="mini" data-cn-gcopia="${esc(g.id)}">📋 Copia</button><button class="mini" data-cn-gprat="${esc(g.id)}">Proponi per la pratica</button><button class="mini" data-cn-via="gio:${esc(g.id)}">${S.conferma === "gio:" + g.id ? "Sicuro?" : "🗑️"}</button></div></div>`).join("")}`;
      if (S.tab === "sic") corpo += `<p class="ass-nota">Segna cosa hai e fino a quando vale. Quando una scadenza è vicina l'app te lo dice sulla bacheca degli eventi. Resta compito del coordinatore e del datore di lavoro verificare i documenti.</p>
        ${(c.doc || []).map((d) => `<div class="ass-comp"><span><b>${d.ok ? "✅" : "⬜"} ${esc(d.nome)}</b><small data-cn-dsm="${esc(d.id)}">${txtScad(d)}</small></span><span class="ass-locb"><button class="mini" data-cn-ok="${esc(d.id)}">${d.ok ? "Presente" : "Segna presente"}</button><input class="ass-in" type="date" data-cn-sc="${esc(d.id)}" value="${esc(d.scad || "")}" aria-label="Scadenza"><button class="mini" data-cn-via="doc:${esc(d.id)}">🗑️</button></span></div>`).join("")}
        <div class="ass-az">${(c.doc || []).length ? "" : `<button class="mini on" data-cn-tipici>📋 Aggiungi i documenti tipici</button>`}</div>
        <div class="bib-ed">${inp("dn", "Altro documento (es. Autorizzazione occupazione suolo)")}<button class="mini" data-cn-doc>➕ Aggiungi</button></div>`;
    }
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🏗️ Cantiere</b><button class="mini" data-cn-x aria-label="Chiudi">✕</button></div>${corpo}${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}</div>`;
  }
  function avvisi() { // scadenze vicine dei documenti di sicurezza: una volta al giorno per documento, sulla bacheca
    const k = J("cant_av", {}), g = oggi(); let cambiato = false;
    for (const c of tutti()) for (const d of docVicini(c, 14)) { const kk = c.id + d.id; if (k[kk] === g) continue; k[kk] = g; cambiato = true; if (window.Eventi) window.Eventi.emit("cantiere.scadenza", { testo: `${d.nome} (${c.nome.slice(0, 30)}) scade il ${dIt(d.scad)}` }); }
    for (const c of tutti()) for (const x of impVicine(c, 14)) { const kk = c.id + x.id; if (k[kk] === g) continue; k[kk] = g; cambiato = true; if (window.Eventi) window.Eventi.emit("cantiere.scadenza", { testo: `${x.nome} (${c.nome.slice(0, 30)}) scade il ${dIt(x.scad)}` }); }
    if (cambiato) W("cant_av", k);
  }
  function apri() { let o = $("#cn-ov"); if (!o) { o = document.createElement("div"); o.id = "cn-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Cantiere"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; render(); avvisi(); }
  function chiudi() { const o = $("#cn-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  // foto del rapporto: ridotte a 900 px e rimesse in JPEG leggero (restano solo dentro il file del rapporto, non nell'app)
  async function leggiFoto(files) { const out = []; for (const f of files.slice(0, 12)) { try { const bm = await createImageBitmap(f), k = Math.min(1, 900 / Math.max(bm.width, bm.height)), c = document.createElement("canvas"); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height); out.push(c.toDataURL("image/jpeg", 0.7)); } catch (er) { /* foto illeggibile: saltata */ } } return out; }
  const F = (k) => ($(`#cn-ov [data-cn-f="${k}"]`) || {}).value || "";
  const prova = (fn) => { try { const r = fn(); S.msg = typeof r === "string" ? r : ""; } catch (e) { S.msg = "⚠️ " + (e && e.message ? e.message : e); } render(); };
  const csv = (c) => { const q = (x) => `"${String(x ?? "").replace(/"/g, '""')}"`; return ["SAL;Data;Avanzamento %;Lavori cumulati;Importo periodo;IVA;Ritenuta;Da pagare", ...(c.sal || []).map((s) => [s.n, dIt(s.data), s.pc, s.cum, s.periodo, s.iva, s.rit, s.daPagare].map(q).join(";"))].join("\n"); };
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-cantiere]")) { apri(); return; }
    if (!b("#cn-ov")) return;
    if (b("[data-cn-x]")) { chiudi(); return; }
    const ap = b("[data-cn-apri]"); if (ap) { S.id = ap.dataset.cnApri; S.tab = "sal"; S.msg = ""; render(); return; }
    if (b("[data-cn-indietro]")) { S.id = ""; S.msg = ""; render(); return; }
    const t = b("[data-cn-t]"); if (t) { S.tab = t.dataset.cnT; S.msg = ""; render(); return; }
    if (b("[data-cn-nuovo]")) { prova(() => { const nome = F("nome").trim(); if (!nome) throw new Error("scrivi il nome del cantiere"); const L = tutti(), c = { id: nid(), nome: nome.slice(0, 80), pid: F("pid"), voci: [], sal: [], spese: [], mag: [], doc: [], iva: "", rit: "" }; L.push(c); salva(L); S.id = c.id; return ""; }); return; }
    if (b("[data-cn-voce]")) { prova(() => { const d = F("vd").trim(), i = n(F("vi")); if (!d || i <= 0) throw new Error("scrivi la lavorazione e l'importo"); mod((c) => { (c.voci = c.voci || []).push({ id: nid(), d: d.slice(0, 80), imp: i, perc: 0 }); }); return ""; }); return; }
    if (b("[data-cn-sal]")) { prova(() => { const s = emettiSal(S.id); return `SAL n. ${s.n} emesso: ${eu(s.periodo)}. Ho proposto di scriverlo nella pratica (lo trovi in «Azioni da approvare»).`; }); return; }
    if (b("[data-cn-copia]")) { const c = cur(), s = c && ultimoSal(c); if (s) { const tx = testoSal(c, s); try { await navigator.clipboard.writeText(tx); S.msg = "Copiato."; } catch (x) { S.msg = tx; } render(); } return; }
    if (b("[data-cn-csv]")) { const c = cur(); if (c) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + csv(c)], { type: "text/csv;charset=utf-8" })); a.download = `SAL-${c.nome.replace(/[^a-z0-9]+/gi, "-").slice(0, 30)}.csv`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); } return; }
    if (b("[data-cn-spesa]")) { prova(() => { const d = F("sd").trim(), i = n(F("si")); if (!d || i <= 0) throw new Error("scrivi la spesa e l'importo"); mod((c) => { (c.spese = c.spese || []).push({ id: nid(), d: d.slice(0, 80), imp: i, cat: F("sc") || "Altro", data: oggi() }); }); return ""; }); return; }
    if (b("[data-cn-mat]")) { prova(() => { const nm = F("mn").trim(); if (!nm) throw new Error("scrivi il nome del materiale"); mod((c) => { (c.mag = c.mag || []).push({ id: nid(), nome: nm.slice(0, 60), um: F("mu").slice(0, 12), gi: n(F("mg")), min: n(F("mm")), mov: [] }); }); return ""; }); return; }
    const ca = b("[data-cn-carico]"), sc = b("[data-cn-scarico]");
    if (ca || sc) { const id = (ca || sc).dataset.cnCarico || (ca || sc).dataset.cnScarico, q = n(($(`#cn-ov [data-cn-q="${id}"]`) || {}).value); prova(() => { if (q <= 0) throw new Error("scrivi la quantità"); movimento(id, ca ? q : -q, ca ? "carico" : "scarico"); const m = (cur().mag || []).find((x) => x.id === id); return m && n(m.min) > 0 && n(m.gi) < n(m.min) ? `⚠️ ${m.nome} è sotto scorta (${n(m.gi)} ${m.um || ""}).` : ""; }); return; }
    if (b("[data-cn-tipici]")) { prova(() => { mod((c) => { c.doc = DOC_TIPICI.map((x) => ({ id: nid(), nome: x, ok: false, scad: "" })); }); return ""; }); return; }
    if (b("[data-cn-doc]")) { prova(() => { const nm = F("dn").trim(); if (!nm) throw new Error("scrivi il nome del documento"); mod((c) => { (c.doc = c.doc || []).push({ id: nid(), nome: nm.slice(0, 80), ok: false, scad: "" }); }); return ""; }); return; }
    const rq = b("[data-cn-richiesta]"); if (rq) { const c = cur(), x = c && (c.imp || []).find((y) => y.id === rq.dataset.cnRichiesta), tx = x && testoRichiesta(c, x); if (tx) { try { await navigator.clipboard.writeText(tx); S.msg = "Richiesta copiata: incollala in WhatsApp o email."; } catch (er) { S.msg = tx; } render(); } return; }
    if (b("[data-cn-rapporto]")) { const c = cur(); if (!c) return; const f = (S.rfoto || []).slice(); const h = rapportoHtml(c, F("rd"), F("ra"), f); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([h], { type: "text/html;charset=utf-8" })); a.download = `rapporto-${c.nome.replace(/[^a-z0-9]+/gi, "-").slice(0, 30)}.html`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); S.rfoto = []; S.msg = "Rapporto creato: aprilo e usa «Stampa → Salva come PDF»."; if (window.Registro) window.Registro.annota("cantiere", "Rapporto di periodo creato"); render(); return; }
    if (b("[data-cn-imp]")) { prova(() => { const nm = F("in").trim(); if (!nm) throw new Error("scrivi il nome"); mod((c) => { (c.imp = c.imp || []).push({ id: nid(), nome: nm.slice(0, 60), tipo: F("it") || "squadra", ruolo: F("ir").slice(0, 60), scad: "" }); }); return ""; }); return; }
    if (b("[data-cn-gio]")) { prova(() => { const lav = F("gl").trim(); if (!lav) throw new Error("scrivi i lavori svolti"); mod((c) => { (c.gio = c.gio || []).push({ id: nid(), data: F("gd") || oggi(), pres: F("gp").slice(0, 20), meteo: F("gm").slice(0, 40), lav: lav.slice(0, 600), prob: F("gx").slice(0, 300) }); }); if (window.Registro) window.Registro.annota("cantiere", "Rapporto del giorno salvato"); return "Rapporto salvato."; }); return; }
    const gc = b("[data-cn-gcopia]"), gp = b("[data-cn-gprat]");
    if (gc || gp) { const c = cur(), g = c && (c.gio || []).find((x) => x.id === (gc || gp).dataset[gc ? "cnGcopia" : "cnGprat"]); if (!g) return; const tx = testoGiornale(c, g);
      if (gc) { try { await navigator.clipboard.writeText(tx); S.msg = "Copiato."; } catch (x) { S.msg = tx; } } else if (window.Approvazioni) { window.Approvazioni.proponi({ da: "Cantiere", titolo: `Rapporto del ${dIt(g.data)}: ${c.nome.slice(0, 40)}`, dettaglio: tx, tipo: "fatto", dati: { testo: "🏗️ " + tx } }); S.msg = "Proposta messa in «Azioni da approvare»: scegli tu la pratica."; } render(); return; }
    if (b("[data-cn-ordine]")) { const c = cur(), tx = c && testoOrdine(c); if (tx) { try { await navigator.clipboard.writeText(tx); S.msg = "Lista copiata: incollala dove vuoi (WhatsApp, email)."; } catch (x) { S.msg = tx; } render(); } return; }
    const ok = b("[data-cn-ok]"); if (ok) { mod((c) => { const d = (c.doc || []).find((x) => x.id === ok.dataset.cnOk); if (d) d.ok = !d.ok; }); render(); return; }
    const via = b("[data-cn-via]"); if (via) {
      const k = via.dataset.cnVia; if (S.conferma !== k && /^(sal|doc|mag|imp|gio):/.test(k)) { S.conferma = k; render(); return; } S.conferma = ""; const [lista, id] = k.split(":");
      mod((c) => { if (lista === "sal") (c.sal || []).pop(); else c[lista] = (c[lista] || []).filter((x) => x.id !== id); }); render();
    }
  });
  // i campi numerici si salvano e aggiornano le somme MENTRE si scrive (senza ridisegnare la schermata: il tocco sul tasto non va perso)
  document.addEventListener("input", (e) => {
    if (!e.target.closest || !e.target.closest("#cn-ov")) return; const d = e.target.dataset || {};
    if (d.cnP) { mod((c) => { const v = (c.voci || []).find((x) => x.id === d.cnP); if (v) v.perc = Math.min(100, Math.max(0, n(e.target.value))); }); aggiornaSomme(); }
    else if (d.cnF === "iva" || d.cnF === "rit" || d.cnF === "budget") { mod((c) => { c[d.cnF] = e.target.value; }); aggiornaSomme(); }
  });
  document.addEventListener("change", (e) => {
    if (!e.target.closest || !e.target.closest("#cn-ov")) return; const d = e.target.dataset || {};
    if (d.cnP) { mod((c) => { const v = (c.voci || []).find((x) => x.id === d.cnP); if (v) v.perc = Math.min(100, Math.max(0, n(e.target.value))); }); aggiornaSomme(); return; }
    if (d.cnAcc !== undefined) { const [id, i] = d.cnAcc.split(":"); mod((c) => { const x = (c.imp || []).find((y) => y.id === id); if (x) { (x.acc = x.acc || {})[+i] = e.target.checked; } }); const c = cur(), x = c && (c.imp || []).find((y) => y.id === id), sm = $(`#cn-ov [data-cn-accs="${id}"]`); if (x && sm) { const q = accesso(x); sm.innerHTML = `Documenti per l'accesso: <b>${q.ok}/${q.tot}</b>${q.pronta ? " ✅ pronta" : ""}`; } return; }
    if (e.target.matches && e.target.matches("[data-cn-rfoto]")) { leggiFoto([...e.target.files]).then((L) => { S.rfoto = (S.rfoto || []).concat(L).slice(0, 12); const z = $("#cn-ov [data-cn-rfn]"); if (z) z.textContent = ` ${S.rfoto.length} foto pronte `; }); return; }
    if (d.cnIs !== undefined) { mod((c) => { const x = (c.imp || []).find((y) => y.id === d.cnIs); if (x) { x.scad = e.target.value; const m = $(`#cn-ov [data-cn-ism="${x.id}"]`); if (m) m.textContent = (TIPI_IMP[x.tipo] || "") + (x.ruolo ? " · " + x.ruolo : "") + " · " + txtScad(x); } }); avvisi(); return; }
    if (d.cnSc !== undefined) { mod((c) => { const x = (c.doc || []).find((y) => y.id === d.cnSc); if (x) { x.scad = e.target.value; const m = $(`#cn-ov [data-cn-dsm="${x.id}"]`); if (m) m.textContent = txtScad(x); } }); avvisi(); return; }
    if (d.cnF === "iva" || d.cnF === "rit" || d.cnF === "budget") { mod((c) => { c[d.cnF] = e.target.value; }); aggiornaSomme(); }
  });
  window.Cantiere = { apri, chiudi, calcola: { accesso, testoRichiesta, rapportoHtml, DOC_ACCESSO, totaleContratto, lordoCumulato, prossimoSal, costi, margine, sottoScorta, docVicini, impVicine, daOrdinare, testoOrdine, testoGiornale }, emettiSal, movimento, lista: tutti };
})();
