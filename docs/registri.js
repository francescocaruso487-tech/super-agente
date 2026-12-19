/* 🗒️ Registri del mestiere (v242, dalla «quarta lista» di ChatGPT: cantieri, imprese, manutentori): diario di cantiere, non conformità,
   manutenzioni e garanzie con scadenze, preventivi con listino. Tutto sul telefono (`ass_reg_mest`, `ass_listino`), mai online: nessuna IA.
   Ogni registro si esporta in CSV; le scadenze vicine di manutenzioni e garanzie stanno in cima. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const oggiISO = () => new Date().toISOString().slice(0, 10);
  const n = (v) => { const x = parseFloat(String(v ?? "").replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return isFinite(x) ? x : 0; };
  const eu = (x) => (x || 0).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
  const dIt = (iso) => iso ? new Date(iso + "T12:00").toLocaleDateString("it-IT") : "";
  const REG = {
    diario: { ic: "📓", nome: "Diario di cantiere", campi: [["data", "Data", "date"], ["meteo", "Tempo", ["Sereno", "Nuvoloso", "Pioggia", "Vento forte", "Gelo"]], ["presenti", "Squadre e persone presenti"], ["lavori", "Lavorazioni eseguite", "area"], ["note", "Problemi, ordini, visite", "area"]], titolo: (e) => `${dIt(e.data)} · ${e.meteo || ""}`, riga: (e) => e.lavori || "" },
    nc: { ic: "⚠️", nome: "Non conformità", campi: [["data", "Data", "date"], ["cosa", "Cosa non va", "area"], ["grav", "Gravità", ["Bassa", "Media", "Alta"]], ["resp", "Chi deve rimediare"], ["scad", "Rimedio entro", "date"], ["stato", "Stato", ["Aperta", "Risolta"]]], titolo: (e) => `${e.stato === "Risolta" ? "✅" : e.grav === "Alta" ? "🔴" : e.grav === "Media" ? "🟠" : "🟡"} ${e.cosa || ""}`.slice(0, 90), riga: (e) => `${e.resp ? "Chi: " + e.resp + " · " : ""}${e.scad ? "entro " + dIt(e.scad) : ""}${e.stato === "Risolta" ? " · risolta" : ""}` },
    manut: { ic: "🛠️", nome: "Manutenzioni e garanzie", campi: [["bene", "Impianto o bene (es. caldaia via Roma 5)"], ["data", "Intervento eseguito il", "date"], ["cosa", "Cosa è stato fatto", "area"], ["prossima", "Prossimo controllo entro", "date"], ["garanzia", "Garanzia fino al", "date"], ["costo", "Costo (€)"]], titolo: (e) => e.bene || "", riga: (e) => `${dIt(e.data)}${e.cosa ? " · " + e.cosa : ""}${e.costo ? " · " + eu(n(e.costo)) : ""}` },
    // v288: azienda e personale (registro delle scadenze di chi lavora con te e della tua attività). Solo sul telefono, nessuna IA.
    pers: { ic: "👷", nome: "Personale e formazione", campi: [["nome", "Persona (nome e cognome)"], ["ruolo", "Ruolo (es. operaio, preposto, tecnico)"], ["cosa", "Corso, visita o idoneità", ["Visita medica", "Formazione sicurezza", "Aggiornamento sicurezza", "Preposto", "Primo soccorso", "Antincendio", "Patentino mezzi", "Altro"]], ["fatto", "Fatto il", "date"], ["scad", "Scade il", "date"], ["note", "Note", "area"]], titolo: (e) => `${e.nome || ""}${e.ruolo ? " · " + e.ruolo : ""}`.slice(0, 90), riga: (e) => `${e.cosa || ""}${e.fatto ? " · fatto " + dIt(e.fatto) : ""}${e.scad ? " · scade " + dIt(e.scad) : ""}` },
    az: { ic: "🏢", nome: "Scadenze dell'azienda", campi: [["cosa", "Cosa scade", ["DURC", "Assicurazione", "Attestazione SOA", "Certificazione", "Iscrizione albo o camera di commercio", "Revisione mezzo", "Verifica attrezzatura", "Rinnovo contratto", "Imposta o contributo", "Altro"]], ["ente", "Ente o fornitore"], ["scad", "Scade il", "date"], ["importo", "Importo (€)"], ["note", "Note", "area"]], titolo: (e) => `${e.cosa || ""}${e.ente ? " · " + e.ente : ""}`.slice(0, 90), riga: (e) => `${e.scad ? "scade " + dIt(e.scad) : "senza scadenza"}${e.importo ? " · " + eu(n(e.importo)) : ""}` },
    // v331: registro dell'auto (rifornimenti con consumo medio, tagliandi, bollo, assicurazione, revisione). Solo sul telefono, nessuna IA.
    auto: { ic: "🚗", nome: "Auto: rifornimenti e scadenze", campi: [["veicolo", "Auto (es. Panda targa AB123CD)"], ["cosa", "Voce", ["Rifornimento", "Tagliando", "Gomme", "Bollo", "Assicurazione", "Revisione", "Riparazione", "Altro"]], ["data", "Data", "date"], ["km", "Chilometri sul contachilometri"], ["litri", "Litri (se rifornimento)"], ["costo", "Costo (€)"], ["scad", "Prossima scadenza", "date"], ["note", "Note", "area"]], titolo: (e) => `${e.cosa || "Voce"} · ${e.veicolo || ""}`.slice(0, 90), riga: (e) => `${e.data ? dIt(e.data) : ""}${e.km ? " · " + e.km + " km" : ""}${e.litri ? " · " + e.litri + " l" : ""}${e.costo ? " · " + e.costo + " €" : ""}${e.scad ? " · prossima " + dIt(e.scad) : ""}` },
  };
  // consumo medio e costo al chilometro dai rifornimenti dello stesso veicolo (km tra due pieni / litri del secondo pieno)
  function consumiAuto(veicolo) {
    const L = lista("auto").filter((e) => e.cosa === "Rifornimento" && (!veicolo || e.veicolo === veicolo) && +String(e.km).replace(",", ".") > 0 && +String(e.litri).replace(",", ".") > 0).map((e) => ({ km: +String(e.km).replace(",", "."), l: +String(e.litri).replace(",", "."), c: +String(e.costo || 0).replace(",", ".") || 0, d: e.data })).sort((a, b) => a.km - b.km);
    if (L.length < 2) return null;
    let km = 0, l = 0, c = 0; for (let i = 1; i < L.length; i++) { km += L[i].km - L[i - 1].km; l += L[i].l; c += L[i].c; }
    return km > 0 && l > 0 ? { kmL: +(km / l).toFixed(1), l100: +(100 * l / km).toFixed(1), euroKm: c ? +(c / km).toFixed(3) : 0, km, pieni: L.length } : null;
  }
  const S = { tipo: "diario", pid: "", msg: "", scheda: "reg" };
  const tutti = () => J("ass_reg_mest", {}), lista = (t) => tutti()[t] || [];
  const pratiche = () => (window.praticheTutte ? window.praticheTutte() : []);
  const nomePr = (pid) => (pratiche().find((p) => p.id === pid) || {}).titolo || "";

  function aggiungi(tipo, dati, pid) {
    const R = REG[tipo]; if (!R) throw new Error("registro sconosciuto");
    const e = { id: "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), pid: pid || "", creata: Date.now() };
    R.campi.forEach(([k, , o]) => { e[k] = String(dati[k] ?? (o === "date" ? oggiISO() : Array.isArray(o) ? o[0] : "")).trim().slice(0, 600); });
    if (tipo === "diario" && !e.lavori && !e.note) throw new Error("scrivi almeno le lavorazioni o una nota");
    if (tipo === "nc" && !e.cosa) throw new Error("scrivi cosa non va");
    if (tipo === "manut" && !e.bene) throw new Error("scrivi l'impianto o il bene");
    if (tipo === "pers" && !e.nome) throw new Error("scrivi il nome della persona");
    if (tipo === "auto" && !e.veicolo) throw new Error("scrivi quale auto");
    if (tipo === "az" && !e.scad) throw new Error("scrivi quando scade");
    const O = tutti(); O[tipo] = [e, ...(O[tipo] || [])].slice(0, 1500);
    if (!W("ass_reg_mest", O)) throw new Error("memoria del telefono piena");
    if (window.Registro) window.Registro.annota("registro-mestiere", `${R.nome}: nuova voce`);
    return e;
  }
  function togli(tipo, id) { const O = tutti(); O[tipo] = (O[tipo] || []).filter((e) => e.id !== id); W("ass_reg_mest", O); }
  function risolvi(id) { const O = tutti(); (O.nc || []).forEach((e) => { if (e.id === id) e.stato = "Risolta"; }); W("ass_reg_mest", O); }
  // scadenze vicine (entro «gg» giorni, anche già passate) di manutenzioni, garanzie e rimedi delle non conformità aperte
  function scadenze(gg = 30, ora0 = Date.now()) {
    const lim = ora0 + gg * 864e5, R = [], T = tutti(), t = (iso) => new Date(iso + "T12:00").getTime();
    (T.manut || []).forEach((e) => { if (e.prossima && t(e.prossima) <= lim) R.push({ d: e.prossima, t: `Controllo: ${e.bene}`, tipo: "manut", id: e.id }); if (e.garanzia && t(e.garanzia) <= lim && t(e.garanzia) >= ora0 - 864e5) R.push({ d: e.garanzia, t: `Garanzia in scadenza: ${e.bene}`, tipo: "manut", id: e.id }); });
    (T.pers || []).filter((e) => e.scad && t(e.scad) <= lim).forEach((e) => R.push({ d: e.scad, t: `${e.cosa || "Scadenza"}: ${e.nome || ""}`.slice(0, 80), tipo: "pers", id: e.id }));
    (T.az || []).filter((e) => e.scad && t(e.scad) <= lim).forEach((e) => R.push({ d: e.scad, t: `Azienda: ${e.cosa || ""}${e.ente ? " (" + e.ente + ")" : ""}`.slice(0, 80), tipo: "az", id: e.id }));
    (T.auto || []).filter((e) => e.scad && t(e.scad) <= lim).forEach((e) => R.push({ d: e.scad, t: `Auto: ${e.cosa || "scadenza"} ${e.veicolo || ""}`.slice(0, 80), tipo: "auto", id: e.id }));
    (T.nc || []).filter((e) => e.stato !== "Risolta" && e.scad && t(e.scad) <= lim).forEach((e) => R.push({ d: e.scad, t: `Non conformità da risolvere: ${e.cosa.slice(0, 60)}`, tipo: "nc", id: e.id }));
    return R.sort((a, b) => a.d.localeCompare(b.d));
  }
  const csv = (tipo) => { const R = REG[tipo], q = (x) => `"${String(x ?? "").replace(/"/g, '""')}"`; return [["Pratica", ...R.campi.map((c) => c[1])].map(q).join(";"), ...lista(tipo).map((e) => [nomePr(e.pid), ...R.campi.map(([k]) => e[k])].map(q).join(";"))].join("\r\n"); };
  function scarica(tipo) { const b = new Blob(["﻿" + csv(tipo)], { type: "text/csv;charset=utf-8" }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `${REG[tipo].nome.replace(/\W+/g, "-").toLowerCase()}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

  // ---- preventivi con listino ----
  const listino = () => J("ass_listino", []);
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  function leggiListino(testo) { return String(testo || "").split("\n").map((r) => r.split(";").map((x) => x.trim())).filter((c) => c[0] && n(c[c.length - 1]) > 0).map((c) => ({ v: c[0].slice(0, 80), u: c.length > 2 ? c[1].slice(0, 12) : "", p: n(c[c.length - 1]) })).slice(0, 400); }
  // righe del preventivo «voce; quantità» (prezzo dal listino) oppure «voce; quantità; prezzo»
  function calcolaPreventivo(testo, iva = 22, sconto = 0) {
    const L = listino(), righe = [], mancanti = [];
    String(testo || "").split("\n").map((r) => r.trim()).filter(Boolean).forEach((r) => {
      const c = r.split(";").map((x) => x.trim()), voce = c[0], q = n(c[1] || "1") || 1; let p = c.length > 2 ? n(c[2]) : 0, u = "";
      if (!p) { const k = norm(voce), l = L.find((x) => norm(x.v) === k) || L.find((x) => norm(x.v).includes(k) || k.includes(norm(x.v))); if (l) { p = l.p; u = l.u; } else { mancanti.push(voce); return; } }
      righe.push({ voce, q, p, u, tot: q * p });
    });
    const imp = righe.reduce((a, x) => a + x.tot, 0), sc = (imp * n(sconto)) / 100, base = imp - sc, i = (base * n(iva)) / 100;
    return { righe, mancanti, imponibile: imp, sconto: sc, base, iva: i, totale: base + i };
  }
  // v441 preventivo in PDF impaginato (pdf-doc.js)
  async function preventivoPdf(testo, iva, sconto, cliente) {
    const c = calcolaPreventivo(testo, iva, sconto); if (!c.righe.length) throw new Error("scrivi almeno una voce con un prezzo, o mettila prima nel listino");
    const f = (x) => (x || 0).toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const B = [{ titolo: "PREVENTIVO" }, { p: `${cliente ? "Per: " + cliente + "\n" : ""}Data: ${new Date().toLocaleDateString("it-IT")}` },
      { tab: [["Voce", "U.M.", "Quantità", "Prezzo €", "Importo €"], ...c.righe.map((r) => [r.voce, r.u || "", f(r.q), f(r.p), f(r.tot)])], pesi: [5, 0.9, 1.2, 1.3, 1.5] },
      { tab: [["Riepilogo", "€"], ["Imponibile", f(c.imponibile)], ...(c.sconto ? [["Sconto", "-" + f(c.sconto)]] : []), [`IVA ${iva}%`, f(c.iva)], ["TOTALE", f(c.totale)]], pesi: [4, 1.5] },
      { p: "Preventivo valido 30 giorni dalla data di emissione, salvo diverso accordo.", i: true, size: 9 }];
    const blob = await window.PdfDoc.crea(B, { titolo: "Preventivo" }); window.PdfDoc.scarica(blob, `Preventivo${cliente ? " - " + cliente.replace(/[^\w àèéìòù-]/gi, "") : ""} - ${new Date().toISOString().slice(0, 10)}.pdf`); window.__ultimoPdf = blob;
  }
  function salvaPreventivo(testo, nota) {
    const c = calcolaPreventivo(testo, S.iva ?? 22, S.sconto ?? 0); if (!c.righe.length) throw new Error("scrivi almeno una voce con un prezzo, o mettila prima nel listino");
    const O = tutti(); O.prev = [{ id: "q" + Date.now().toString(36), pid: S.pid, creata: Date.now(), stato: "Bozza", cliente: String(nota || "").slice(0, 80), testo: String(testo).slice(0, 3000), tot: c.totale, iva: n(S.iva ?? 22), sconto: n(S.sconto ?? 0) }, ...(O.prev || [])].slice(0, 300); W("ass_reg_mest", O);
    if (window.Registro) window.Registro.annota("preventivo", "Preventivo salvato"); return c;
  }

  function campo(c) { const [k, l, o] = c, v = o === "date" ? oggiISO() : ""; return Array.isArray(o) ? `<label class="ass-campo"><small>${esc(l)}</small><select class="ass-in" data-rm-f="${k}">${o.map((x) => `<option>${esc(x)}</option>`).join("")}</select></label>` : o === "area" ? `<label class="ass-campo"><small>${esc(l)}</small><textarea class="ass-in" rows="2" data-rm-f="${k}"></textarea></label>` : `<label class="ass-campo"><small>${esc(l)}</small><input class="ass-in" ${o === "date" ? 'type="date"' : ""} value="${v}" data-rm-f="${k}"></label>`; }
  function render() {
    const o = $("#rm-ov"); if (!o) return;
    const P = pratiche().filter((p) => p.fase !== "chiusa"), sc = scadenze(), tab = S.tipo, R = REG[tab];
    const sel = `<select class="ass-in" data-rm-pr><option value="">— tutte / nessuna pratica —</option>${P.map((p) => `<option value="${esc(p.id)}"${S.pid === p.id ? " selected" : ""}>${esc(p.titolo)}</option>`).join("")}</select>`;
    const chip = [...Object.entries(REG).map(([k, r]) => `<button class="chip${tab === k ? " on" : ""}" data-rm-tab="${k}">${r.ic} ${esc(r.nome)}</button>`), `<button class="chip${tab === "prev" ? " on" : ""}" data-rm-tab="prev">💶 Preventivi</button>`].join("");
    let corpo;
    if (tab === "prev") {
      const c = calcolaPreventivo(S.ptesto || "", S.iva ?? 22, S.sconto ?? 0), PV = (tutti().prev || []).filter((x) => !S.pid || x.pid === S.pid);
      corpo = `<p class="ass-nota">Scrivi una voce per riga: «voce; quantità» (il prezzo viene dal listino) oppure «voce; quantità; prezzo».</p><textarea class="ass-in" rows="5" data-rm-pt placeholder="Posa pavimento; 25; 45&#10;Demolizione; 25">${esc(S.ptesto || "")}</textarea>
        <div class="bib-meta"><input class="ass-in" data-rm-iva type="number" value="${n(S.iva ?? 22)}" placeholder="IVA %"><input class="ass-in" data-rm-sc type="number" value="${n(S.sconto ?? 0)}" placeholder="Sconto %"></div><input class="ass-in" data-rm-cl placeholder="Per chi è (facoltativo)" value="${esc(S.pcl || "")}">
        ${c.righe.map((x) => `<div class="bib-r"><b>${esc(x.voce)}</b><br><small class="ass-nota">${x.q.toLocaleString("it-IT")}${x.u ? " " + esc(x.u) : ""} × ${eu(x.p)} = ${eu(x.tot)}</small></div>`).join("")}
        ${c.mancanti.length ? `<p class="ass-nota">Senza prezzo (mettile nel listino o scrivi il prezzo): ${c.mancanti.map(esc).join(", ")}</p>` : ""}
        ${c.righe.length ? `<p>Imponibile ${eu(c.imponibile)}${c.sconto ? " · sconto −" + eu(c.sconto) : ""} · IVA ${eu(c.iva)} · <b>Totale ${eu(c.totale)}</b></p><button class="mini ass-si" data-rm-spv>Salva il preventivo</button> <button class="mini" data-rm-ppdf>⬇️ PDF</button>` : ""}
        <details><summary>📋 Listino prezzi (${listino().length} voci)</summary><textarea class="ass-in" rows="5" data-rm-lis placeholder="Posa pavimento; mq; 45&#10;Punto luce; cad; 60">${esc(listino().map((x) => [x.v, x.u, x.p].filter((y, i) => i !== 1 || y).join("; ")).join("\n"))}</textarea><button class="mini" data-rm-slis>Salva il listino</button></details>
        <h3 class="bib-h">Preventivi salvati</h3>${PV.map((x) => `<div class="bib-r"><b>${esc(x.cliente || nomePr(x.pid) || "Preventivo")}</b> · ${eu(x.tot)}<br><small class="ass-nota">${new Date(x.creata).toLocaleDateString("it-IT")} · ${esc(x.stato)} <button class="mini" data-rm-pst="${x.id}">${x.stato === "Bozza" ? "Segna inviato" : x.stato === "Inviato" ? "Segna accettato" : "Rimetti in bozza"}</button> <button class="mini" data-rm-ppdfs="${x.id}">⬇️ PDF</button> <button class="mini" data-rm-pdel="${x.id}">Elimina</button></small></div>`).join("") || `<p class="ass-nota">Nessun preventivo salvato.</p>`}`;
    } else {
      const L = lista(tab).filter((e) => !S.pid || e.pid === S.pid);
      const CA = tab === "auto" ? consumiAuto() : null;
      corpo = `${CA ? `<p><b>Consumo medio ${String(CA.l100).replace(".", ",")} l/100 km</b> (${String(CA.kmL).replace(".", ",")} km/l)${CA.euroKm ? ` · costo carburante ${String(CA.euroKm).replace(".", ",")} €/km` : ""} <small class="ass-nota">su ${CA.pieni} rifornimenti, ${CA.km} km</small></p>` : ""}<details><summary>➕ Nuova voce</summary><div class="ass-griglia">${R.campi.map(campo).join("")}</div><button class="mini ass-si" data-rm-ok>Aggiungi</button></details>
        <button class="mini" data-rm-csv>⬇️ Scarica in CSV (${lista(tab).length})</button>
        ${L.slice(0, 40).map((e) => `<div class="bib-r"><b>${esc(R.titolo(e))}</b>${e.pid ? ` <small class="ass-nota">· ${esc(nomePr(e.pid))}</small>` : ""}<br><span>${esc(R.riga(e))}</span>${tab === "diario" && e.note ? `<br><small class="ass-nota">${esc(e.note)}</small>` : ""}<br>${tab === "nc" && e.stato !== "Risolta" ? `<button class="mini" data-rm-ris="${e.id}">Segna risolta</button> ` : ""}<button class="mini" data-rm-del="${e.id}">Elimina</button></div>`).join("") || `<p class="ass-nota">Ancora nessuna voce.</p>`}`;
    }
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🗒️ Registri del mestiere</b><button class="mini" data-rm-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Diario, non conformità, manutenzioni, personale, scadenze dell'azienda e preventivi. Restano solo sul telefono.</p>
      ${sc.length ? `<div class="bib-r"><b>⏰ Scadenze vicine</b>${sc.slice(0, 6).map((x) => `<br><span>${dIt(x.d)} · ${esc(x.t)}</span>`).join("")}</div>` : ""}
      ${sel}<div class="ass-fig">${chip}</div>${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}${corpo}</div>`;
  }
  function apri() { let o = $("#rm-ov"); if (!o) { o = document.createElement("div"); o.id = "rm-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Registri del mestiere"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; render(); }
  function chiudi() { const o = $("#rm-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  const prova = (f) => { try { S.msg = f() || ""; } catch (x) { S.msg = x.message || String(x); } render(); };
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-registri]")) { apri(); return; }
    if (!b("#rm-ov")) return;
    let t;
    if (b("[data-rm-x]")) { chiudi(); return; }
    if ((t = b("[data-rm-tab]"))) { S.tipo = t.dataset.rmTab; S.msg = ""; render(); return; }
    if (b("[data-rm-ok]")) { prova(() => { const d = {}; document.querySelectorAll("#rm-ov [data-rm-f]").forEach((i) => (d[i.dataset.rmF] = i.value)); aggiungi(S.tipo, d, S.pid); return "Voce aggiunta."; }); return; }
    if ((t = b("[data-rm-del]"))) { togli(S.tipo, t.dataset.rmDel); render(); return; }
    if ((t = b("[data-rm-ris]"))) { risolvi(t.dataset.rmRis); render(); return; }
    if (b("[data-rm-csv]")) { scarica(S.tipo); return; }
    if (b("[data-rm-spv]")) { prova(() => { salvaPreventivo(S.ptesto, S.pcl); S.ptesto = ""; return "Preventivo salvato."; }); return; }
    if (b("[data-rm-slis]")) { prova(() => { const L = leggiListino(($("[data-rm-lis]") || {}).value); W("ass_listino", L); return `Listino salvato: ${L.length} voci.`; }); return; }
    if ((t = b("[data-rm-pst]"))) { const O = tutti(); (O.prev || []).forEach((x) => { if (x.id === t.dataset.rmPst) x.stato = x.stato === "Bozza" ? "Inviato" : x.stato === "Inviato" ? "Accettato" : "Bozza"; }); W("ass_reg_mest", O); render(); return; }
    if (b("[data-rm-ppdf]")) { preventivoPdf(S.ptesto || "", S.iva ?? 22, S.sconto ?? 0, S.pcl || "").catch((e) => { S.msg = window.Italiano ? window.Italiano.traduci(e.message || e) : (e.message || String(e)); render(); }); return; }
    if ((t = b("[data-rm-ppdfs]"))) { const x = (tutti().prev || []).find((q) => q.id === t.dataset.rmPpdfs); if (x) preventivoPdf(x.testo, x.iva, x.sconto, x.cliente || "").catch((e) => { S.msg = window.Italiano ? window.Italiano.traduci(e.message || e) : (e.message || String(e)); render(); }); return; }
    if ((t = b("[data-rm-pdel]"))) { const O = tutti(); O.prev = (O.prev || []).filter((x) => x.id !== t.dataset.rmPdel); W("ass_reg_mest", O); render(); }
  });
  document.addEventListener("change", (e) => {
    if (!(e.target.closest && e.target.closest("#rm-ov"))) return;
    if (e.target.matches("[data-rm-pr]")) { S.pid = e.target.value; render(); }
    else if (e.target.matches("[data-rm-pt]")) { S.ptesto = e.target.value; render(); }
    else if (e.target.matches("[data-rm-iva]")) { S.iva = e.target.value; render(); }
    else if (e.target.matches("[data-rm-sc]")) { S.sconto = e.target.value; render(); }
    else if (e.target.matches("[data-rm-cl]")) { S.pcl = e.target.value; }
  });
  window.RegistriMestiere = { consumiAuto, apri, chiudi, aggiungi, lista, scadenze, calcolaPreventivo, leggiListino, csv, salvaPreventivo, S, REG };
})();
