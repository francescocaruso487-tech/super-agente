/* Prezzario ufficiale
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssPrezzario = (ctx) => {
  const { FIGURE, FONTI, SOFTWARE, I_CAMPI, T_CAMPI, STOP, K, get, put, A, haIA, figura, nuovoId, PR, salvaLista, msgsDi, pratica, addDoc, caricaDocs, CL, cliente, formCliente, intestazione, tecnico, segnaposto, compila, dataB, squadra, normQ, notizieFiguraLarga, videoFigura, cervello, renderCervello, statoTecnici, pallino, pannelloSquadraStato, rispondi, md, schermataChiave, MOD, numIt, euro, n2, datiMod, campiMod, completezza, renderModulo, salvaListaPresto, UM, datiComputo, quantita, totaliComputo, htmlQuadroComparativo, htmlSal, renderScrivania, renderPratica, aggiorna, nomeFile, chipUso, pannelloUso, istrPers, minTempo, fmtMin, nQ, pannelloCerca, luogoGiusto, haPunto, aggiornaLuogo, studioDi, capo, dIt, bloccoDopo, bloccoDocumenti, pannelloAvvisi, agenteNorme, caffe, faseDi, renderBacheca, lunedi, puntoSettimana, h24Attivo, boxCondivisi, boxTelegram, dormienti, cardDormiente, pannelloDormienti, schedaAmico, buongiorno, pannelloDiz, orariStudio, ymd, schedaDi, doppioControllo, invia, vaiUltimo, barraMsg, maschera, competenze, renderImparare, ingressoAuto, rispondiIngresso, nomeFig } = ctx;
  // ---------- 💶 PREZZARIO UFFICIALE (v214, prezzario.js): codici e prezzi veri della Regione Campania nei computi ----------
  const UM_PZ = (u) => { const x = String(u || "").toLowerCase().replace(/\s+/g, ""); return { m: "m", ml: "m", m2: "m²", "m²": "m²", mq: "m²", m3: "m³", "m³": "m³", mc: "m³", kg: "kg", t: "t", cad: "cad", cadauno: "cad", n: "cad", acorpo: "a corpo", ora: "ore", ore: "ore", h: "ore", l: "l", lt: "l", "%": "%" }[x] || ""; };
  function bloccoPrezzario() {
    const S = window.PREZZARIO && window.PREZZARIO.stato(), anno = new Date().getFullYear();
    if (window.PREZZARIO && !A.pzAvvChk) { A.pzAvvChk = true; window.PREZZARIO.avviso().then((x) => { if (x) { A.pzAvv = x; aggiorna(); } }); }
    const carica = `<label class="mini">${S ? "🔄 Carica un'edizione nuova" : "📂 Carica il file della Regione"}<input type="file" accept=".xls,.xlsx,.csv,.xml,.ods" id="ass-pzfile" hidden></label>`;
    if (!S) return `<div class="ass-nota ass-pz"><b>💶 Prezzario ufficiale della Campania</b><br>${localStorage.getItem("ass_prezzario_perso") ? "⚠️ Il prezzario che avevi caricato non c'è più sul telefono (memoria liberata): ricaricalo. " : ""}Per avere codici e prezzi veri (non stimati dall'IA): apri il <a href="https://prezzario.regione.campania.it/" target="_blank" rel="noopener">portale del prezzario della Regione</a>, scarica l'elenco prezzi in Excel, CSV o XML e caricalo qui. Resta sul telefono. ${carica}${A.pzErr ? `<br>⚠️ ${esc(A.pzErr)}` : ""}${A.pzIn ? "<br>⏳ Leggo il prezzario…" : ""}</div>`;
    const vecchio = S.anno < anno;
    return `<div class="ass-nota ass-pz"><b>💶 Prezzario Campania ${S.anno}</b> · ${S.n.toLocaleString("it-IT")} voci, caricato il ${dIt(S.d)}. Tocca «🔎 Prezzario» su una voce per il codice e il prezzo ufficiali; le voci proposte dall'IA usano questi prezzi.
      ${vecchio ? `<br>⚠️ È di un anno passato: controlla sul <a href="https://prezzario.regione.campania.it/" target="_blank" rel="noopener">portale</a> se c'è l'edizione ${anno}.` : ""}${A.pzAvv ? `<br>🛰️ La sentinella ha visto un cambio sulla pagina del prezzario della Regione (${esc(String(A.pzAvv.d || "").slice(0, 10))}): può essere un aggiornamento, controlla e ricarica.` : ""} ${carica}${A.pzErr ? `<br>⚠️ ${esc(A.pzErr)}` : ""}${A.pzIn ? "<br>⏳ Leggo il prezzario…" : ""}</div>`;
  }
  function risultatiPrezzario(i) {
    if (!A.pzRis || A.pzRis.i !== i) return "";
    if (!A.pzRis.L.length) return `<p class="ass-nota">Nessuna voce del prezzario somiglia a questa descrizione: prova a scriverla con le parole del prezzario.</p>`;
    return `<div class="ass-pzris">${A.pzRis.L.map((x, k) => `<div class="ass-comp"><span><b>${esc(x.cod)} · ${euro(x.prezzo)}${x.um ? "/" + esc(x.um) : ""}</b><small>${esc(x.descr.slice(0, 220))}</small></span><button class="mini ass-si" data-ass-pzusa="${i}|${k}">Usa</button></div>`).join("")}</div>`;
  }
  // candidati del prezzario per l'IA che propone le voci (codici e prezzi veri da usare)
  function istrPrezzario(testo) {
    const S = window.PREZZARIO && window.PREZZARIO.stato(); if (!S) return "";
    const L = window.PREZZARIO.cerca(testo, 60); if (!L.length) return "";
    return `\n\nVOCI DEL PREZZARIO UFFICIALE REGIONE CAMPANIA ${S.anno} (usa QUESTI codici e prezzi quando una voce corrisponde, mettendo il codice nel campo "cod"; se nessuna corrisponde lascia "cod" vuoto e stima il prezzo):\n${L.map((x) => `${x.cod} | ${x.descr.slice(0, 170)} | ${x.um} | ${x.prezzo}`).join("\n")}`;
  }
  const capsHtml = (T) => (Object.keys(T.caps).length > 1 ? Object.entries(T.caps).map(([c, x]) => `<div><span>${esc(c)}</span><span>${euro(x)}</span></div>`).join("") + "<hr>" : "");
  function aggiornaComputoDom() {
    const p = pratica(A.aperta); if (!p) return; const d = datiComputo(p), T = totaliComputo(d);
    d.voci.forEach((v, i) => {
      const calc = [v.n, v.l, v.b, v.h].some((x) => String(x ?? "").trim()), q = quantita(v);
      const qi = document.querySelector(`[data-cv="${i}:q"]`);
      if (qi) { if (calc) { qi.value = n2(q); qi.readOnly = true; } else if (qi.readOnly) { qi.readOnly = false; qi.value = v.q ?? ""; } }
      const im = document.querySelector(`[data-imp="${i}"]`); if (im) im.textContent = euro(q * numIt(v.pu));
    });
    for (const k of ["lav", "sic", "imp", "iva", "tot", "mo"]) { const e = document.querySelector(`[data-t="${k}"]`); if (e) e.textContent = euro(T[k]); }
    for (const k of ["impr", "tec", "cassa", "ivaTec", "altre", "B", "tot"]) { const e = document.querySelector(`[data-t="qe_${k === "ivaTec" ? "ivatec" : k}"]`); if (e) e.textContent = euro(T.qe[k]); }
    const mp = document.querySelector('[data-t2="moPerc"]'); if (mp) mp.textContent = `${n2(T.moPerc)}% dei lavori (compila "% manodopera" nelle voci)`;
    const c = document.querySelector("[data-tcap]"); if (c) c.innerHTML = capsHtml(T);
  }
  function salvaCampoComputo(el) {
    const p = pratica(A.aperta); if (!p) return; const d = datiComputo(p);
    const vA = () => d.voci[Math.min(A.anVoce || 0, d.voci.length - 1)];
    if (el.dataset.ca) vA()[el.dataset.ca] = el.value;
    if (el.dataset.car) { const [k, f] = el.dataset.car.split(":"); (vA().an[+k] || {})[f] = el.value; }
    if (el.dataset.co) { const [k, f] = el.dataset.co.split(":"); d.offerte[+k][f] = el.value; }
    if (el.dataset.cop) { const [k, i] = el.dataset.cop.split(":"); (d.offerte[+k].prezzi = d.offerte[+k].prezzi || {})[i] = el.value; }
    if (el.dataset.sal) { const [k, f] = el.dataset.sal.split(":"); d.sal[+k][f] = el.value; }
    if (el.dataset.salq) { const [k, i] = el.dataset.salq.split(":"); (d.sal[+k].q = d.sal[+k].q || {})[i] = el.value; }
    if (el.dataset.cs) d[el.dataset.cs] = el.value;
    if (el.dataset.cq) (d.qe = d.qe || {})[el.dataset.cq] = el.value;
    if (el.dataset.cv) { const [i, k] = el.dataset.cv.split(":"); if (d.voci[+i]) d.voci[+i][k] = el.value; }
    p.agg = Date.now(); salvaListaPresto();
  }
  function tabellaComputo(p, xls) {
    const d = datiComputo(p), T = totaliComputo(d), td = (x, num) => `<td${num ? ' style="text-align:right' + (xls ? ";mso-number-format:'0.00'" : "") + '"' : ""}>${x}</td>`;
    const fmt = (x) => (xls ? x.toFixed(2) : n2(x));
    let rows = "", cap = null;
    d.voci.forEach((v, i) => {
      if ((v.cap || "") !== cap) { cap = v.cap || ""; if (cap) rows += `<tr><td colspan="7" style="background:#eee;font-weight:bold">${esc(cap)}</td></tr>`; }
      const q = quantita(v);
      rows += `<tr>${td(i + 1)}${td(esc(v.cod || ""))}${td(esc(v.descr || "") + ([v.n, v.l, v.b, v.h].some((x) => String(x ?? "").trim()) ? `<br><small>${[v.n, v.l, v.b, v.h].map((x) => String(x ?? "").trim() || "–").join(" × ")}</small>` : ""))}${td(esc(v.um || ""))}${td(fmt(q), 1)}${td(fmt(numIt(v.pu)), 1)}${td(fmt(q * numIt(v.pu)), 1)}</tr>`;
    });
    const tr = (l, x) => `<tr><td colspan="6" style="text-align:right;font-weight:bold">${l}</td>${td(fmt(x), 1)}</tr>`;
    return `<table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;width:100%;font-size:10pt"><tr style="background:#ddd"><th>N.</th><th>Codice</th><th>Descrizione</th><th>U.M.</th><th>Quantità</th><th>Prezzo €</th><th>Importo €</th></tr>${rows}
      ${tr("Importo lavori", T.lav)}${tr(`Oneri della sicurezza${d.sicT === "%" ? ` (${d.sicV || 0}%)` : ""}`, T.sic)}${tr("Totale imponibile", T.imp)}${tr(`IVA ${d.iva || 0}%`, T.iva)}${tr("TOTALE", T.tot)}</table>`;
  }
  function tabellaSemplice(p, prezzi) {
    const d = datiComputo(p);
    return `<table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;width:100%;font-size:10pt"><tr style="background:#ddd"><th>N.</th><th>Codice</th><th>Descrizione</th><th>U.M.</th>${prezzi ? "<th>Prezzo unitario €</th>" : "<th>Quantità</th><th>Prezzo unitario offerto €</th><th>Importo €</th>"}</tr>${d.voci.map((v, i) => `<tr><td>${i + 1}</td><td>${esc(v.cod || "")}</td><td>${esc(v.descr || "")}</td><td>${esc(v.um || "")}</td>${prezzi ? `<td style="text-align:right">${n2(numIt(v.pu))}</td>` : `<td style="text-align:right">${n2(quantita(v))}</td><td></td><td></td>`}</tr>`).join("")}</table>`;
  }
  function quadroHtml(p) {
    const d = datiComputo(p), T = totaliComputo(d), q = d.qe || {}, r = (l, x, b) => `<tr><td${b ? ' style="font-weight:bold"' : ""}>${l}</td><td style="text-align:right${b ? ";font-weight:bold" : ""}">${n2(x)}</td></tr>`;
    return `<h3>QUADRO ECONOMICO</h3><table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;font-size:10pt">${r("A.1 Lavori", T.lav)}${r("A.2 Oneri della sicurezza", T.sic)}${r("A) Totale lavori", T.imp, 1)}${r(`B.1 Imprevisti (${q.impr ?? 5}%)`, T.qe.impr)}${r(`B.2 Spese tecniche (${q.tec ?? 10}%)`, T.qe.tec)}${r(`B.3 Cassa previdenza (${q.cassa ?? 4}%)`, T.qe.cassa)}${r(`B.4 IVA sui lavori (${d.iva}%)`, T.iva)}${r(`B.5 IVA su spese tecniche (${q.ivatec ?? 22}%)`, T.qe.ivaTec)}${T.qe.altre ? r("B.6 Altre somme", T.qe.altre) : ""}${r("B) Totale somme a disposizione", T.qe.B, 1)}${r("TOTALE A+B", T.qe.tot, 1)}</table>${T.mo ? `<p>Incidenza della manodopera: € ${n2(T.mo)} (${n2(T.moPerc)}% dei lavori).</p>` : ""}`;
  }
  async function computoPdf(p) {
    const S = segnaposto(p.id), v = (k) => S[k][0] || "", d = datiComputo(p), T = totaliComputo(d), B = [{ titolo: "COMPUTO METRICO ESTIMATIVO" }];
    B.push({ p: `**Committente:** ${v("CLIENTE.INTESTAZIONE") || ""}\nLavori: ${p.titolo}${v("IMMOBILE.INDIRIZZO") || v("IMMOBILE.COMUNE") ? "\nImmobile: " + [v("IMMOBILE.INDIRIZZO"), v("IMMOBILE.COMUNE")].filter(Boolean).join(", ") : ""}\nData: ${new Date().toLocaleDateString("it-IT")}` });
    const caps = [...new Set(d.voci.map((x) => x.cap || "Senza capitolo"))];
    caps.forEach((c) => {
      B.push({ h: c });
      B.push({ tab: [["N.", "Descrizione", "U.M.", "Quantità", "Prezzo €", "Importo €"], ...d.voci.map((x, i) => [x, i]).filter(([x]) => (x.cap || "Senza capitolo") === c).map(([x, i]) => [String(i + 1), (x.cod ? x.cod + " – " : "") + (x.descr || ""), x.um || "", n2(quantita(x)), n2(numIt(x.pu)), n2(quantita(x) * numIt(x.pu))]), ["", "Totale capitolo", "", "", "", n2(T.caps[c] || 0)]], pesi: [0.6, 5, 0.9, 1.3, 1.3, 1.6] });
    });
    B.push({ h: "Riepilogo" }); B.push({ tab: [["Voce", "Importo €"], ["Importo lavori", n2(T.lav)], ["Oneri sicurezza", n2(T.sic)], ["Totale imponibile", n2(T.imp)], [`IVA ${d.iva}%`, n2(T.iva)], ["TOTALE", n2(T.tot)]], pesi: [4, 1.5] });
    B.push({ p: `Il tecnico\n${v("TECNICO.NOME")}${v("TECNICO.ALBO") ? "\n" + v("TECNICO.ALBO") : ""}` });
    return window.PdfDoc.crea(B, { titolo: "Computo – " + p.titolo });
  }
  function esportaComputo(tipo) {
    const p = pratica(A.aperta); if (!p) return;
    if (tipo === "pdf") { computoPdf(p).then((b) => { window.PdfDoc.scarica(b, `Computo - ${nomeFile(p.titolo)} - ${new Date().toISOString().slice(0, 10)}.pdf`); window.__ultimoPdf = b; }).catch((e) => { A.errore = window.Italiano ? window.Italiano.traduci(e.message || e) : String(e.message || e); aggiorna(); }); return; }
    const titoli = { ep: "ELENCO PREZZI UNITARI", rdo: "RICHIESTA DI OFFERTA" };
    const S = segnaposto(p.id), v = (k) => S[k][0] || "";
    const testa = `<h2>${titoli[tipo] || "COMPUTO METRICO ESTIMATIVO"}</h2><p><b>Committente:</b> ${esc(v("CLIENTE.INTESTAZIONE") || "")}<br><b>Lavori:</b> ${esc(p.titolo)}${v("IMMOBILE.INDIRIZZO") || v("IMMOBILE.COMUNE") ? `<br><b>Immobile:</b> ${esc([v("IMMOBILE.INDIRIZZO"), v("IMMOBILE.COMUNE")].filter(Boolean).join(", "))}${v("IMMOBILE.CATASTO") ? " – " + esc(v("IMMOBILE.CATASTO")) : ""}` : ""}<br><b>Data:</b> ${new Date().toLocaleDateString("it-IT")}</p>`;
    const firma = `<p style="margin-top:30pt">Il tecnico<br>${esc(v("TECNICO.NOME"))}${v("TECNICO.ALBO") ? "<br>" + esc(v("TECNICO.ALBO")) : ""}</p>`;
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><style>body{font-family:Calibri,Arial;font-size:11pt}</style></head><body>${tipo === "qc" ? testa.replace(/<h2>.*?<\/h2>/, "") + htmlQuadroComparativo(p) : tipo === "sal" ? testa.replace(/<h2>.*?<\/h2>/, "") + htmlSal(p) + firma.replace("Il tecnico", "Il direttore dei lavori") : ""}${tipo === "qc" || tipo === "sal" ? "" : testa}${tipo === "qc" || tipo === "sal" ? "" : tipo === "ep" ? tabellaSemplice(p, true) : tipo === "rdo" ? `<p>Si richiede la migliore offerta per l'esecuzione delle lavorazioni sotto elencate, indicando i prezzi unitari e gli importi. Oneri della sicurezza non soggetti a ribasso: € ${n2(totaliComputo(datiComputo(p)).sic)}.</p>` + tabellaSemplice(p, false) + `<p>Data ______ &nbsp; Timbro e firma dell'impresa ____________________</p>` : tabellaComputo(p, tipo === "xls") + (tipo === "doc" ? quadroHtml(p) : "")}${tipo === "rdo" || tipo === "qc" || tipo === "sal" ? (tipo === "qc" ? firma : "") : firma}</body></html>`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + html], { type: tipo === "xls" ? "application/vnd.ms-excel" : "application/msword" }));
    a.download = `${{ ep: "Elenco prezzi", rdo: "Richiesta di offerta", qc: "Quadro comparativo", sal: `SAL ${(Math.min(A.salN ?? 99, (datiComputo(p).sal || []).length - 1)) + 1}` }[tipo] || "Computo"} - ${p.titolo.replace(/[^\w\- àèéìòù]+/gi, "").trim().slice(0, 40)}.${tipo === "xls" ? "xls" : "doc"}`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  async function proponiVoci() {
    const p = pratica(A.aperta); if (!p || A.attesa) return;
    const d = datiComputo(p);
    if (!String(d.descr || "").trim()) { A.errore = "Scrivi prima una descrizione dei lavori."; aggiorna(); return; }
    A.errore = ""; A.attesa = true; A.annullato = false; A.inPratica = p.id; aggiorna();
    try {
      const r = await rispondi(`Lavori da computare: ${d.descr}\n${(p.imm || {}).comune ? "Comune: " + p.imm.comune : ""}\nVoci già presenti: ${d.voci.map((v) => v.descr).filter(Boolean).join("; ") || "nessuna"}` + istrPrezzario(d.descr), {
        istr: "Prepara le voci di un COMPUTO METRICO ESTIMATIVO per questi lavori, nell'ordine di esecuzione, raggruppate in capitoli (es. Demolizioni, Impianti, Finiture). Rispondi SOLO con un array JSON valido, senza testo prima o dopo e senza ```, con oggetti: {\"cap\": capitolo, \"descr\": descrizione tecnica completa della voce come in un prezzario, \"um\": una tra m, m², m³, kg, t, cad, a corpo, ore, l, \"q\": quantità stimata (numero), \"pu\": prezzo unitario indicativo in euro (numero) coerente con il Prezzario Regione Campania, \"nota\": come hai stimato la quantità}. Non inventare codici prezzario.",
        cerca: d.descr });
      const j = r.testo.slice(r.testo.indexOf("["), r.testo.lastIndexOf("]") + 1);
      const voci = JSON.parse(j).filter((v) => v && v.descr);
      if (!voci.length) throw new Error("Nessuna voce proposta");
      // 💶 se il codice è nel prezzario ufficiale, prezzo e unità sono quelli della Regione (mai quelli dell'IA)
      const PZ = window.PREZZARIO && window.PREZZARIO.stato() ? window.PREZZARIO : null, anno = PZ ? PZ.stato().anno : 0;
      const trova = (cod) => (PZ && cod ? PZ.voce(cod) : null);
      voci.forEach((v) => { const u = trova(v.cod);
        d.voci.push(u ? { cap: v.cap || "", cod: u.cod, descr: String(v.descr), um: UM_PZ(u.um) || (UM.includes(v.um) ? v.um : "cad"), q: String(v.q ?? "").replace(".", ","), pu: String(u.prezzo).replace(".", ","), nota: `Prezzario Campania ${anno}, voce ${u.cod}${v.nota ? " · IA: " + v.nota : ""}` }
          : { cap: v.cap || "", descr: String(v.descr), um: UM.includes(v.um) ? v.um : "cad", q: String(v.q ?? "").replace(".", ","), pu: String(v.pu ?? "").replace(".", ","), nota: v.nota ? "IA: " + v.nota + " — prezzo da verificare" : "Prezzo da verificare" }); });
      p.agg = Date.now(); salvaLista();
    } catch (e) {
      A.errore = e.message === "ANNULLATO" ? "" : e instanceof SyntaxError ? "L'IA non ha restituito voci leggibili: riprova." : e.stato === 429 ? "Limite gratuito di Google raggiunto: riprova più tardi." : "Errore: " + e.message;
    }
    A.attesa = false; A.inPratica = null; aggiorna();
  }
  // una sola sezione attiva alla volta (stesso ordine di render): evita due voci accese e la barra che salta
  const sez = () => A.imparare || A.acc ? "acc" : A.agenda ? "age" : A.bacheca ? "bacheca" : A.incassi ? "inc" : A.calcoli ? "calc" : A.rubrica ? "rub" : A.cervello ? "cerv" : "prat";
  const azzeraSez = () => { A.acc = A.imparare = A.agenda = A.bacheca = A.incassi = A.calcoli = A.rubrica = A.cervello = false; A.uso = false; };
  function render() {
    if (!haIA() || A.impost) return schermataChiave();
    const f = figura();
    const conta = (fid) => PR.filter((p) => p.fig === fid && p.stato === "aperta").length;
    const conta2 = (fid) => PR.filter((p) => p.stato === "aperta" && squadra(p).includes(fid)).length;
    const sz = sez(), nAp = PR.filter((p) => p.stato === "aperta").length;
    const tile = (k, attr, ic, nome, n) => `<button class="ass-sez-b${sz === k ? " on" : ""}" ${attr}${sz === k ? ' aria-current="true"' : ""}><span>${ic}</span><small>${nome}${n ? ` <i>${n}</i>` : ""}</small></button>`;
    let h = A.aperta && pratica(A.aperta) ? "" : `<div class="ass-sez">${tile("acc", "data-ass-acc", "🚪", "Accoglienza")}${tile("prat", "data-ass-prat", "🏢", "Pratiche", nAp)}${tile("rub", "data-ass-rub", "📇", "Rubrica", CL.length)}${tile("calc", "data-ass-calc", "🧮", "Calcolatori")}${tile("inc", "data-ass-inc", "💶", "Compensi")}${tile("age", "data-ass-age", "📅", "Agenda")}${tile("bacheca", "data-ass-bacheca", "🗂️", "Bacheca")}<button class="ass-sez-b" data-ass-mappa><span>🗺️</span><small>Mappa</small></button>${tile("cerv", "data-ass-cerv", "🧠", "Cervello", cervello().length)}</div>${pannelloSquadraStato()}`
      + (sz === "prat" || sz === "acc" ? `<div class="ass-fig ass-prof"><button class="chip${A.tutte && sz === "prat" ? " on" : ""}" data-ass-tutte>🏢 Tutte <small>${nAp}</small></button>${((ST) => FIGURE.map((x) => `<button class="chip${x.id === f.id && !A.tutte && sz === "prat" ? " on" : ""}" data-ass-fig="${x.id}">${ST[x.id] ? pallino(ST[x.id].s) + " " : ""}${x.ic} ${esc(x.nome)}${conta2(x.id) ? ` <small>${conta2(x.id)}</small>` : ""}</button>`).join(""))(statoTecnici())}</div>` : "");
    if (!(A.aperta && pratica(A.aperta))) h = `<div class="ass-cerca-st"><input id="ass-cerca-st" type="search" placeholder="Cerca clienti, pratiche, documenti" value="${esc(A.cerca || "")}" autocomplete="off" enterkeyhint="search">${A.cerca ? `<button class="mini" data-ass-cercax aria-label="Cancella">✕</button>` : ""}${chipUso()}<button class="mini ass-uso-b" data-ass-imp aria-label="Chiavi IA">🔑</button></div>` + (A.cerca && nQ(A.cerca).length >= 2 ? pannelloCerca() : "") + h;
    if (A.uso && !(A.aperta && pratica(A.aperta))) h = h.replace(/(<div class="ass-cerca-st">[\s\S]*?<\/div>)/, (m) => m + pannelloUso());
    if (A.avviso && A.avviso.pid !== A.aperta && pratica(A.avviso.pid)) h = `<div class="ass-avviso">${esc(A.avviso.t)} <small>in «${esc(pratica(A.avviso.pid).titolo)}»</small><button class="mini ass-si" data-ass-apriavv>📁 Apri</button><button class="mini" data-ass-avvisox aria-label="Chiudi">✕</button></div>` + h;
    if ((A.attesa && A.inPratica && A.inPratica !== A.aperta) || (A.coda.length && !(A.attesa && A.inPratica === A.aperta))) h = `<div class="ass-lavori">⏳ ${A.attesa ? `Al lavoro: ${esc(A.inCorso || "")}${pratica(A.inPratica) ? ` <small>(${esc(pratica(A.inPratica).titolo)})</small>` : ""}` : ""}${A.coda.length ? ` · ${A.coda.length} in coda` : ""}</div>` + h;
    { const ub = get("ass_ultimo_backup", 0), gg = Math.floor((Date.now() - ub) / 864e5); if (PR.length && (!ub || gg >= 7) && !A.aperta) h += `<div class="ass-backup">💾 ${ub ? `Ultima copia di sicurezza ${gg} giorni fa` : "Non hai ancora fatto una copia di sicurezza"}: pratiche, clienti e documenti esistono solo su questo telefono. <button class="mini ass-si" data-ass-backup>Fai la copia ora</button></div>`; }
    if (!(A.aperta && pratica(A.aperta)) && !A.agenda && !A.bacheca && !A.cervello) h += buongiorno() + boxCondivisi() + boxTelegram() + capo() + bloccoDocumenti() + bloccoDopo() + caffe() + agenteNorme();
    if (!(A.aperta && pratica(A.aperta)) && !A.agenda && !A.cervello && get("ass_punto", "") !== lunedi() && PR.some((p) => p.stato === "aperta" && !p.corso && p.n)) h += puntoSettimana(true);
    if (A.imparare && !(A.aperta && pratica(A.aperta))) return h + renderImparare();
    if (A.acc && !(A.aperta && pratica(A.aperta))) return h + renderAccoglienza();
    if (A.agenda) return h + renderAgenda();
    if (A.bacheca) return h + renderBacheca();
    if (A.incassi) return h + renderIncassi();
    if (A.calcoli && window.CALCOLI) return h + window.CALCOLI.render(A.tutte ? null : A.fig);
    if (A.rubrica) return h + renderRubrica();
    if (A.cervello && !(A.aperta && pratica(A.aperta))) return h + renderCervello();
    if (A.aperta && pratica(A.aperta) && A.modulo) return h + renderModulo(f, pratica(A.aperta), A.modulo);
    return h + (A.aperta && pratica(A.aperta) ? renderPratica(f, pratica(A.aperta)) : renderStudio(f));
  }
  const campi = (pref, L, o) => L.map(([k, l]) => `<label class="ass-campo${["cap", "prov", "foglio", "particella", "sub"].includes(k) ? " corto" : ""}"><small>${esc(l)}</small><input data-campo="${pref}.${k}" type="${k === "email" || k === "pec" ? "email" : k === "tel" ? "tel" : "text"}" value="${esc((o || {})[k] || "")}" autocomplete="off"></label>`).join("");
  const leggiCampi = (pref) => { const o = {}; document.querySelectorAll(`[data-campo^="${pref}."]`).forEach((i) => { const k = i.dataset.campo.split(".")[1]; let v = i.value.trim(); if (["cf", "cflegale", "piva", "sdi"].includes(k)) v = v.replace(/\s+/g, "").toUpperCase(); if (v) o[k] = v; }); return o; };
  function moduloCliente(sel) {
    return `<label class="ass-campo"><small>Committente</small><select id="ass-cli"><option value="">— Nessuno / lo aggiungo dopo —</option><option value="nuovo"${sel === "nuovo" ? " selected" : ""}>＋ Nuovo cliente…</option>${CL.slice().sort((a, b) => a.nome.localeCompare(b.nome)).map((c) => `<option value="${c.id}"${c.id === sel ? " selected" : ""}>${esc(c.nome)}${c.cf ? " · " + esc(c.cf) : ""}</option>`).join("")}</select></label>`;
  }
  function renderRubrica() {
    const ic = (c) => ({ azienda: "🏢", ente: "🏛️" }[c.tipo] || "👤");
    if (A.cliEdit) {
      const c = A.cliEdit === "nuovo" ? {} : cliente(A.cliEdit);
      if (!c) { A.cliEdit = null; return renderRubrica(); }
      const prat = PR.filter((p) => p.cliente === c.id);
      return `<div class="ass-ph"><button class="mini" data-ass-rubl>← Rubrica</button><b>${A.cliEdit === "nuovo" ? "Nuovo cliente" : ic(c) + " " + esc(c.nome)}</b></div>
        ${A.cliEdit !== "nuovo" ? schedaAmico(c) : ""}
        <div class="ass-nuova">${formCliente(c)}<button class="pop-btn" data-ass-clisalva>Salva</button>${A.cliEdit !== "nuovo" ? `<button class="mini" data-ass-clidel>🗑️ Elimina cliente</button>` : ""}</div>
        ${((x) => x ? `<div class="ass-docs ass-dormi"><b>💤 Da risentire</b>${A.dmErr ? `<p class="ass-err">${esc(A.dmErr)}</p>` : ""}${cardDormiente(x)}</div>` : (c.idee || {}).t ? `<div class="ass-docs ass-dormi"><b>💡 Idee da proporgli</b><div class="ass-dorm-idee">${md(c.idee.t, { news: [], atti: [], bandi: [] })}</div></div>` : "")(A.cliEdit !== "nuovo" && dormienti().find((y) => y.c.id === c.id))}${scadenzarioCliente(c)}${(c.profilo || []).length ? `<div class="ass-docs"><b>🧠 Cosa sappiamo di questo cliente</b><ul>${c.profilo.slice(-12).map((x) => `<li>${esc(x.t)}</li>`).join("")}</ul></div>` : ""}${A.cliEdit !== "nuovo" ? `<button class="pop-btn ass-nc" data-ass-npcli="${c.id}">＋ Nuova pratica per questo cliente</button>` : ""}${prat.length ? `<div class="ass-docs"><b>📁 Fascicolo: pratiche di questo cliente (${prat.length})</b>${prat.map((p) => { const fg = FIGURE.find((x) => x.id === p.fig) || {}; return `<button class="ass-faldone" data-ass-vaip="${p.id}"><span class="ass-ic">${fg.ic || "📁"}</span><span class="ass-ft"><b>${esc(p.titolo)}</b><small>${esc(fg.nome || "")} · ${p.stato === "aperta" ? "in corso" : "archiviata"} · agg. ${dataB(p.agg)}</small></span></button>`; }).join("")}</div>` : ""}
        ${A.cliEdit !== "nuovo" && intestazione(c) ? `<div class="ass-scheda"><small>Come apparirà nei documenti:</small><br>${esc(intestazione(c))}</div>` : ""}`;
    }
    const q = (A.rq || "").toLowerCase();
    const lista = CL.filter((c) => !q || `${c.nome} ${c.cf || ""} ${c.piva || ""} ${c.comune || ""}`.toLowerCase().includes(q)).sort((a, b) => a.nome.localeCompare(b.nome));
    return `<div class="ass-st-top"><b>📇 Rubrica clienti</b><button class="pop-btn" data-ass-clinuovo>＋ Nuovo cliente</button></div>${A.dmErr ? `<p class="ass-err">${esc(A.dmErr)}</p>` : ""}${pannelloDormienti()}
      ${CL.length > 4 ? `<input id="ass-rq" class="ass-cerca" type="search" placeholder="Cerca per nome, C.F., P.IVA, Comune" value="${esc(A.rq || "")}">` : ""}
      ${lista.length ? lista.map((c) => `<button class="ass-faldone" data-ass-cli="${c.id}"><span class="ass-ic">${ic(c)}</span><span class="ass-ft"><b>${esc(c.nome)}${(c.amico || {}).nuovo ? ` <small class="ass-nuovo">🤝 novità</small>` : ""}</b><small>${esc([c.cf || c.piva, c.comune].filter(Boolean).join(" · ") || "dati da completare")}</small><small>${((k) => k === 1 ? "1 pratica" : k + " pratiche")(PR.filter((p) => p.cliente === c.id).length)}</small></span></button>`).join("") : `<div class="ass-vuoto"><p>${CL.length ? "Nessun cliente trovato." : "Nessun cliente. Aggiungili qui o quando crei una pratica: i loro dati compariranno da soli in relazioni, lettere e istanze."}</p></div>`}
      <p class="ass-nota">I dati dei clienti restano solo su questo telefono (inclusi nella copia di sicurezza). All'IA arrivano solo segnaposto, compilati poi sul telefono.</p>`;
  }
  // v431+: Compensi, calcoli in chat, scadenze, richiesta documenti → docs/ass-pratica-calcoli.js
  const { eur, numC, contiPratica, renderCompensi, MODELLI_PRATICA, applicaModello, renderAgenda, renderIncassi, renderAccoglienza, PAROLE, smista, sceltaTecnicoIA, tecnicoPerDomanda, collegati, renderStudio, elencoCalcoli, eseguiCalcolo, aggiornaScadenze, dataDaTesto, scadenzeCliente, scadenzarioCliente, icsCompito, icsEventi, messaggioDocumenti, inSospeso, docInCorso, statoPratica } = window.AssPraticaCalcoli({ FIGURE, FONTI, SOFTWARE, I_CAMPI, T_CAMPI, STOP, K, get, put, A, haIA, nuovoId, PR, salvaLista, msgsDi, pratica, addDoc, caricaDocs, cliente, formCliente, tecnico, compila, dataB, squadra, normQ, notizieFiguraLarga, videoFigura, rispondi, MOD, datiMod, campiMod, completezza, azzeraSez, campi, moduloCliente, renderScrivania, aggiorna, istrPers: (...a) => istrPers(...a), minTempo: (...a) => minTempo(...a), fmtMin: (...a) => fmtMin(...a), luogoGiusto: (...a) => luogoGiusto(...a), haPunto: (...a) => haPunto(...a), aggiornaLuogo: (...a) => aggiornaLuogo(...a), studioDi: (...a) => studioDi(...a), pannelloAvvisi: (...a) => pannelloAvvisi(...a), faseDi: (...a) => faseDi(...a), puntoSettimana: (...a) => puntoSettimana(...a), h24Attivo: (...a) => h24Attivo(...a), pannelloDiz: (...a) => pannelloDiz(...a), orariStudio: (...a) => orariStudio(...a), ymd: (...a) => ymd(...a), schedaDi: (...a) => schedaDi(...a), doppioControllo, invia, vaiUltimo: (...a) => vaiUltimo(...a), barraMsg: (...a) => barraMsg(...a), maschera: (...a) => maschera(...a), competenze: (...a) => competenze(...a), ingressoAuto: (...a) => ingressoAuto(...a), rispondiIngresso: (...a) => rispondiIngresso(...a), nomeFig: (...a) => nomeFig(...a) });
  return { UM_PZ, bloccoPrezzario, risultatiPrezzario, capsHtml, aggiornaComputoDom, salvaCampoComputo, esportaComputo, proponiVoci, azzeraSez, render, campi, leggiCampi, moduloCliente, eur, numC, contiPratica, renderCompensi, MODELLI_PRATICA, applicaModello, PAROLE, smista, sceltaTecnicoIA, tecnicoPerDomanda, collegati, elencoCalcoli, eseguiCalcolo, aggiornaScadenze, dataDaTesto, scadenzeCliente, icsCompito, icsEventi, messaggioDocumenti, inSospeso, docInCorso, statoPratica };
};
