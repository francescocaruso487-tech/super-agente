/* Modelli guidati e computo metrico (analisi prezzi, offerte, contabilità) dell'Assistente
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssModelli = (ctx) => {
  const { A, salvaLista, pratica, CL, cliente, intestazione, tecnico, normQ, rispondi, bloccoPrezzario, risultatiPrezzario, capsHtml, renderPratica, aggiorna } = ctx;
  // ---------- modelli guidati ----------
  const MOD = () => window.MODELLI || {};
  const numIt = (v) => { const x = parseFloat(String(v ?? "").replace(/\./g, (m, i, s) => (s.includes(",") ? "" : m)).replace(",", ".")); return isFinite(x) ? x : 0; };
  const euro = (x) => x.toLocaleString("it-IT", { style: "currency", currency: "EUR" });
  const n2 = (x) => x.toLocaleString("it-IT", { maximumFractionDigits: 2 });
  const datiMod = (p, mid) => ((p.moduli = p.moduli || {})[mid] = p.moduli[mid] || {});
  function valore(p, f, d) {
    if (d[f.k] !== undefined) return d[f.k];
    if (f.da === "imm.indirizzo") return (p.imm || {}).indirizzo || "";
    if (f.da === "imm.comune") return (p.imm || {}).comune || "";
    if (f.da === "cliente") return p.cliente || "";
    if (f.da === "tecnico") { const t = tecnico(); return [t.titolo, t.nome].filter(Boolean).join(" "); }
    if (f.da === "oggi") return new Date().toISOString().slice(0, 10);
    return f.v !== undefined ? f.v : f.tipo === "c" ? [] : f.tipo === "tab" ? [] : "";
  }
  const campiMod = (m) => (m.sez || []).flatMap((s) => s.f);
  function completezza(p, mid) {
    const m = MOD()[mid], d = (p.moduli || {})[mid] || {};
    if (!Object.keys(d).length) return "";
    if (m.computo) return ((d.voci || []).length ? `${d.voci.length} voci` : "");
    const F = campiMod(m), pieni = F.filter((f) => { const v = valore(p, f, d); return Array.isArray(v) ? v.length : String(v).trim(); }).length;
    return pieni ? `${Math.round((pieni / F.length) * 100)}%` : "";
  }
  function risolviMod(p, mid, chiave) {
    const m = MOD()[mid]; if (!m) return null;
    const d = (p.moduli || {})[mid] || {}, parti = chiave.split(".");
    const f = campiMod(m).find((x) => x.k === parti[0]); if (!f) return null;
    const v = valore(p, f, d);
    if (f.tipo === "rub") { const c = cliente(v); if (!c) return ["", f.l]; return [parti[1] === "nome" ? c.nome : intestazione(c), f.l]; }
    if (f.tipo === "tab") { const r = (v || [])[+parti[1] - 1] || {}; const col = (f.col || []).find((c) => c.k === parti[2]) || {}; return [r[parti[2]] || "", `${col.l || parti[2]} riga ${parti[1]}`]; }
    return [Array.isArray(v) ? v.join(", ") : v, f.l];
  }
  function datiPerIA(p, mid) {
    const m = MOD()[mid], d = datiMod(p, mid), L = [];
    for (const s of m.sez) {
      L.push(`\n## ${s.t}`);
      for (const f of s.f) {
        const v = valore(p, f, d);
        if (f.tipo === "rub") { const c = cliente(v); L.push(`- ${f.l}: ${c ? `{{MOD.${f.k}}} (intestazione completa) / {{MOD.${f.k}.nome}} (solo nome) — ${({ azienda: "impresa/società", ente: "ente/condominio" })[c.tipo] || "persona privata"}` : "(non compilato)"}`); }
        else if (f.tipo === "c") L.push(`- ${f.l}: ${(v || []).length ? v.join("; ") : "(nessuna selezione)"}`);
        else if (f.tipo === "tab") {
          const R = (v || []).filter((r) => Object.values(r).some((x) => String(x).trim()));
          L.push(`- ${f.l}: ${R.length ? "" : "(nessuna riga)"}`);
          R.forEach((r, i) => L.push(`  ${i + 1}. ` + f.col.map((c) => `${c.l}: ${c.p ? (r[c.k] ? `{{MOD.${f.k}.${i + 1}.${c.k}}}` : "(vuoto)") : r[c.k] || "(vuoto)"}`).join(" | ")));
        } else if (f.p) L.push(`- ${f.l}: ${String(v).trim() ? `{{MOD.${f.k}}}` : "(non compilato: lascia [segnaposto])"}`);
        else L.push(`- ${f.l}: ${String(v).trim() || "(non compilato)"}`);
      }
    }
    return L.join("\n");
  }
  function campoMod(p, f, d) {
    const G = (window.GUIDE || {})[A.modulo] || {}, hint = (G.c || {})[f.k];
    const v = valore(p, f, d), lab = `<small>${esc(f.l)}${f.p ? " 🔒" : ""}${hint ? ` <span class="ass-q" data-ass-q role="button" aria-label="Spiegazione">?</span>` : ""}</small>${hint ? `<small class="ass-hint" hidden>💡 ${esc(hint)}</small>` : ""}`;
    if (f.tipo === "rub") return `<label class="ass-campo">${lab}<select data-mf="${f.k}"><option value="">—</option>${CL.slice().sort((a, b) => a.nome.localeCompare(b.nome)).map((c) => `<option value="${c.id}"${c.id === v ? " selected" : ""}>${esc(c.nome)}</option>`).join("")}</select></label>`;
    if (f.tipo === "a") return `<label class="ass-campo">${lab}<textarea data-mf="${f.k}" rows="3">${esc(v)}</textarea></label>`;
    if (f.tipo === "s") return `<label class="ass-campo">${lab}<select data-mf="${f.k}"><option value="">—</option>${f.o.map((o) => `<option${o === v ? " selected" : ""}>${esc(o)}</option>`).join("")}</select></label>`;
    if (f.tipo === "c") return `<div class="ass-campo">${lab}<div class="ass-check">${f.o.map((o) => `<label><input type="checkbox" data-mc="${f.k}" value="${esc(o)}"${(v || []).includes(o) ? " checked" : ""}> ${esc(o)}</label>`).join("")}</div></div>`;
    if (f.tipo === "tab") return `<div class="ass-campo">${lab}${(v || []).map((r, i) => `<div class="ass-riga"><div class="ass-riga-top"><b>${i + 1}</b><button class="mini" data-mtdel="${f.k}:${i}">✕</button></div>${f.col.map((c) => `<label class="ass-campo"><small>${esc(c.l)}${c.p ? " 🔒" : ""}</small><input data-mt="${f.k}" data-r="${i}" data-c="${c.k}" value="${esc(r[c.k] || "")}"></label>`).join("")}</div>`).join("")}<button class="mini" data-mtadd="${f.k}">＋ Aggiungi riga</button>${f.k === "crono" ? gantt(v) : ""}</div>`;
    return `<label class="ass-campo">${lab}<input data-mf="${f.k}" type="${f.tipo === "d" ? "date" : "text"}"${f.tipo === "n" ? ' inputmode="decimal"' : ""} value="${esc(v)}"></label>`;
  }
  function gantt(R) {
    const F = (R || []).map((r) => ({ n: r.fase || "", s: Math.max(1, numIt(r.inizio) || 1), d: Math.max(1, numIt(r.durata) || 0) })).filter((r) => r.n && r.d);
    if (!F.length) return "";
    const fine = Math.max(...F.map((r) => (r.s - 1) * 7 + r.d)), W = 300, sc = W / fine;
    return `<div class="ass-gantt"><small>Cronoprogramma (settimane d'inizio e giorni di durata) · totale circa ${Math.ceil(fine)} giorni</small>${F.map((r) => `<div class="ass-gr"><span>${esc(r.n.slice(0, 26))}</span><svg viewBox="0 0 ${W} 14" preserveAspectRatio="none"><rect x="${((r.s - 1) * 7 * sc).toFixed(1)}" y="2" width="${Math.max(2, r.d * sc).toFixed(1)}" height="10" rx="3" fill="var(--accent)"/></svg></div>`).join("")}</div>`;
  }
  function guida(mid, f, aperta) {
    const G = (window.GUIDE || {})[mid]; if (!G) return "";
    const CN = (((window.CALCOLI || {}).CALC) || []), lega = (x) => esc(x).replace(/«([^»]{4,90})»/g, (z, nome) => { const c = CN.find((k) => normQ(k.nome).startsWith(normQ(nome).slice(0, 18))); if (c) return `<a class="ass-lnk" data-ass-pcalc="${c.id}">🧮 ${nome}</a>`; const mm = Object.entries(MOD()).find(([k, v]) => normQ(v.nome).startsWith(normQ(nome).slice(0, 18))); return mm ? `<a class="ass-lnk" data-ass-mod="${mm[0]}">📄 ${nome}</a>` : z; });
    const lista = (L) => `<ol>${L.map((x) => `<li>${lega(x)}</li>`).join("")}</ol>`;
    return `<details class="ass-guida"${aperta ? " open" : ""}><summary>📘 Come si fa</summary>
      <p><b>Quando serve.</b> ${esc(G.q)}</p><p><b>Chi lo fa e dove va.</b> ${esc(G.chi)}</p>
      <b>📎 Cosa ti serve prima</b><ul>${G.doc.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <b>👣 Passaggi</b>${lista(G.passi)}
      ${G.att && G.att.length ? `<b>⚠️ Attenzione</b><ul>${G.att.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      <small class="ass-nota">Tocca <b>?</b> accanto ai campi per sapere cosa scrivere.</small>
      <button class="pop-btn" data-ass-guida="${mid}">🤖 Come procedo nel mio caso? (${esc(f.nome)})</button></details>`;
  }
  function renderModulo(f, p, mid) {
    const m = MOD()[mid]; if (!m) { A.modulo = null; return renderPratica(f, p); }
    if (m.computo) return renderComputo(p);
    const d = datiMod(p, mid);
    return `<div class="ass-ph"><button class="mini" data-ass-modx>← Pratica</button><b>${m.ic} ${esc(m.nome)}</b></div>
      ${m.norma ? `<p class="ass-nota">Riferimento: ${esc(m.norma)} · compilato ${completezza(p, mid) || "0%"}</p>` : ""}
      ${guida(mid, f, !completezza(p, mid) || completezza(p, mid) === "0%")}
      ${A.attesa ? "" : `<button class="pop-btn ass-intervista" data-ass-intervista="${mid}">🎙️ Compilalo a voce: ti faccio le domande io</button>`}
      ${m.sez.map((s, i) => `<details class="ass-sez"${i === (A.secAperta ?? 0) ? " open" : ""} data-msez="${i}"><summary>${i + 1}. ${esc(s.t)}</summary><div class="ass-griglia">${s.f.map((x) => campoMod(p, x, d)).join("")}</div></details>`).join("")}
      ${A.attesa ? `<div class="ass-a ass-load">⏳ ${esc(A.passo || "Preparo il documento…")} <button class="mini" data-ass-stop>Annulla</button></div>` : `<button class="pop-btn ass-genera" data-ass-genera="${mid}">📄 Genera il documento completo</button>`}
      ${A.errore ? `<p class="ass-err">${esc(A.errore)}</p>` : ""}
      <p class="ass-nota">Si salva da solo mentre scrivi. I campi con 🔒 restano sul telefono: l'IA vede solo segnaposto e il documento esce già compilato. Il documento comparirà nella conversazione della pratica, scaricabile in Word.</p>`;
  }
  function salvaCampoMod(el) {
    const p = pratica(A.aperta); if (!p || !A.modulo) return;
    const d = datiMod(p, A.modulo), m = MOD()[A.modulo];
    if (el.dataset.mf) d[el.dataset.mf] = el.value;
    else if (el.dataset.mc) d[el.dataset.mc] = [...document.querySelectorAll(`[data-mc="${el.dataset.mc}"]:checked`)].map((x) => x.value);
    else if (el.dataset.mt) { const f = campiMod(m).find((x) => x.k === el.dataset.mt); const T = (d[el.dataset.mt] = d[el.dataset.mt] || valore(p, f, {}).slice()); (T[+el.dataset.r] = T[+el.dataset.r] || {})[el.dataset.c] = el.value; }
    p.agg = Date.now(); salvaListaPresto();
  }
  let tSalva = 0; const salvaListaPresto = () => { clearTimeout(tSalva); tSalva = setTimeout(salvaLista, 400); };

  // ---------- computo metrico ----------
  const UM = ["m", "m²", "m³", "kg", "t", "cad", "a corpo", "ore", "l", "%"];
  const datiComputo = (p) => { const d = datiMod(p, "computo"); d.voci = d.voci || []; d.iva = d.iva ?? "10"; d.sicT = d.sicT || "%"; d.sicV = d.sicV ?? ""; return d; };
  function quantita(v) { const fatt = [v.n, v.l, v.b, v.h].filter((x) => String(x ?? "").trim() !== "").map(numIt); return fatt.length ? fatt.reduce((a, b) => a * b, 1) : numIt(v.q); }
  function totaliComputo(d) {
    const caps = {}; let lav = 0;
    d.voci.forEach((v) => { const imp = quantita(v) * numIt(v.pu); lav += imp; const c = v.cap || "Senza capitolo"; caps[c] = (caps[c] || 0) + imp; });
    const sic = d.sicT === "%" ? (lav * numIt(d.sicV)) / 100 : numIt(d.sicV);
    const imp = lav + sic, iva = (imp * numIt(d.iva)) / 100;
    const mo = d.voci.reduce((t, v) => t + (quantita(v) * numIt(v.pu) * numIt(v.mo)) / 100, 0);
    const q = d.qe || {}, pc = (k, def) => numIt(q[k] ?? def);
    const impr = (imp * pc("impr", 5)) / 100, tec = (imp * pc("tec", 10)) / 100, cassa = (tec * pc("cassa", 4)) / 100, ivaTec = ((tec + cassa) * pc("ivatec", 22)) / 100, altre = numIt(q.altre);
    const B = impr + tec + cassa + iva + ivaTec + altre;
    return { caps, lav, sic, imp, iva, tot: imp + iva, mo, moPerc: lav ? (mo / lav) * 100 : 0, qe: { impr, tec, cassa, ivaTec, altre, B, tot: imp + B } };
  }
  // ---------- schede del computo: analisi prezzi, offerte, contabilità ----------
  const SCHEDE_C = [["computo", "🧮 Computo"], ["analisi", "🔬 Analisi prezzi"], ["offerte", "⚖️ Offerte"], ["sal", "📈 Contabilità SAL"]];
  const tabsComputo = () => `<div class="ass-filt ass-ctabs">${SCHEDE_C.map(([k, l]) => `<button class="chip${(A.ctab || "computo") === k ? " on" : ""}" data-ctab="${k}">${l}</button>`).join("")}</div>`;
  const testaComputo = (t) => `<div class="ass-ph"><button class="mini" data-ass-modx>← Pratica</button><b>${t}</b></div>${tabsComputo()}`;
  const TIPI_AN = [["mo", "Manodopera"], ["mat", "Materiali"], ["noli", "Noli"], ["tr", "Trasporti"]];
  function calcAnalisi(v) {
    const R = v.an || [], sg = numIt(v.sg ?? 15), ut = numIt(v.ut ?? 10), rif = numIt(v.rif) || 1;
    const per = {}; let tot = 0; R.forEach((r) => { const x = numIt(r.q) * numIt(r.pu); tot += x; per[r.t || "mat"] = (per[r.t || "mat"] || 0) + x; });
    const conSg = tot * (1 + sg / 100), conUt = conSg * (1 + ut / 100), prezzo = conUt / rif;
    return { tot, per, conSg, conUt, prezzo, moPerc: conUt ? ((per.mo || 0) / conUt) * 100 : 0 };
  }
  function renderAnalisi(p) {
    const d = datiComputo(p);
    if (!d.voci.length) return testaComputo("🔬 Analisi prezzi") + `<div class="ass-vuoto"><p>Aggiungi prima le voci nel computo.</p></div>`;
    const i = Math.min(A.anVoce || 0, d.voci.length - 1), v = d.voci[i], c = calcAnalisi(v);
    return testaComputo("🔬 Analisi prezzi") + `<label class="ass-campo"><small>Voce da analizzare</small><select data-anvoce>${d.voci.map((x, k) => `<option value="${k}"${k === i ? " selected" : ""}>${k + 1}. ${esc((x.descr || "voce senza descrizione").slice(0, 60))}</option>`).join("")}</select></label>
      <p class="ass-nota">Analisi per <input class="ass-mini-in" inputmode="decimal" data-ca="rif" value="${esc(v.rif ?? "1")}"> ${esc(v.um || "")} · prezzo attuale nel computo: ${euro(numIt(v.pu))}</p>
      ${(v.an || []).map((r, k) => `<div class="ass-riga"><div class="ass-riga-top"><select data-car="${k}:t">${TIPI_AN.map(([t, l]) => `<option value="${t}"${(r.t || "mat") === t ? " selected" : ""}>${l}</option>`).join("")}</select><span>${euro(numIt(r.q) * numIt(r.pu))}</span><button class="mini" data-cardel="${k}">✕</button></div>
        <div class="ass-griglia"><label class="ass-campo"><small>Descrizione (es. operaio specializzato, cemento 325)</small><input data-car="${k}:d" value="${esc(r.d || "")}"></label>
        <label class="ass-campo corto"><small>U.M.</small><input data-car="${k}:um" value="${esc(r.um || "")}"></label><label class="ass-campo corto"><small>Quantità</small><input inputmode="decimal" data-car="${k}:q" value="${esc(r.q ?? "")}"></label><label class="ass-campo corto"><small>Prezzo €</small><input inputmode="decimal" data-car="${k}:pu" value="${esc(r.pu ?? "")}"></label></div></div>`).join("")}
      <div class="ass-az"><button class="mini" data-caadd>＋ Elemento</button>${A.attesa ? `<span class="ass-load">⏳ ${esc(A.passo || "")}</span>` : `<button class="mini" data-ass-anai>✨ Proponi analisi con l'IA</button>`}</div>
      ${A.errore ? `<p class="ass-err">${esc(A.errore)}</p>` : ""}
      <div class="ass-scheda ass-tot">${TIPI_AN.map(([t, l]) => `<div><span>${l}</span><span>${euro(c.per[t] || 0)}</span></div>`).join("")}
        <div><span>Totale costi</span><b>${euro(c.tot)}</b></div>
        <div><span>Spese generali <input class="ass-mini-in" inputmode="decimal" data-ca="sg" value="${esc(v.sg ?? "15")}"> %</span><span>${euro(c.conSg - c.tot)}</span></div>
        <div><span>Utile d'impresa <input class="ass-mini-in" inputmode="decimal" data-ca="ut" value="${esc(v.ut ?? "10")}"> %</span><span>${euro(c.conUt - c.conSg)}</span></div>
        <div class="ass-totale"><span>Prezzo per ${esc(v.um || "unità")}</span><b>${euro(c.prezzo)}</b></div><small class="ass-nota">Incidenza manodopera ${n2(c.moPerc)}%</small></div>
      <button class="pop-btn ass-genera" data-caapplica>Usa questo prezzo nel computo</button>`;
  }
  // offerte
  const prezzoOff = (o, v, i) => (o.modo === "voci" ? numIt((o.prezzi || {})[i]) : numIt(v.pu) * (1 - numIt(o.ribasso) / 100));
  function totOfferta(d, o) { return d.voci.reduce((t, v, i) => t + quantita(v) * prezzoOff(o, v, i), 0); }
  function renderOfferte(p) {
    const d = datiComputo(p); d.offerte = d.offerte || [];
    const base = totaliComputo(d).lav;
    if (!d.voci.length) return testaComputo("⚖️ Offerte") + `<div class="ass-vuoto"><p>Aggiungi prima le voci nel computo: è la base su cui confrontare le offerte.</p></div>`;
    const cl = (o) => (cliente(o.imp) || {}).nome || o.nome || "Impresa senza nome";
    const classifica = d.offerte.map((o, k) => [k, totOfferta(d, o)]).filter((x) => x[1] > 0).sort((a, b) => a[1] - b[1]);
    return testaComputo("⚖️ Quadro comparativo offerte") + `<p class="ass-nota">Importo a base (computo, senza sicurezza): <b>${euro(base)}</b></p>
      ${d.offerte.map((o, k) => { const t = totOfferta(d, o), rib = base ? (1 - t / base) * 100 : 0; return `<div class="ass-riga${d.agg === k ? " ass-agg" : ""}"><div class="ass-riga-top"><b>${k + 1}. ${esc(cl(o))}${d.agg === k ? " ✓ aggiudicata" : ""}</b><button class="mini" data-codel="${k}">✕</button></div>
        <div class="ass-griglia"><label class="ass-campo"><small>Impresa (rubrica)</small><select data-co="${k}:imp"><option value="">— scrivi il nome sotto —</option>${CL.filter((c) => c.tipo === "azienda" || o.imp === c.id).map((c) => `<option value="${c.id}"${c.id === o.imp ? " selected" : ""}>${esc(c.nome)}</option>`).join("")}</select></label>
        ${o.imp ? "" : `<label class="ass-campo"><small>Nome impresa</small><input data-co="${k}:nome" value="${esc(o.nome || "")}"></label>`}
        <label class="ass-campo corto"><small>Offerta come</small><select data-co="${k}:modo"><option value="rib"${o.modo !== "voci" ? " selected" : ""}>Ribasso unico %</option><option value="voci"${o.modo === "voci" ? " selected" : ""}>Prezzi per voce</option></select></label>
        ${o.modo === "voci" ? d.voci.map((v, i) => `<label class="ass-campo"><small>${i + 1}. ${esc((v.descr || "").slice(0, 50))} (${esc(v.um || "")}, base ${n2(numIt(v.pu))})</small><input inputmode="decimal" data-cop="${k}:${i}" value="${esc((o.prezzi || {})[i] ?? "")}"></label>`).join("") : `<label class="ass-campo corto"><small>Ribasso %</small><input inputmode="decimal" data-co="${k}:ribasso" value="${esc(o.ribasso ?? "")}"></label>`}</div>
        <div class="ass-riga-top"><span>Totale offerto: <b>${euro(t)}</b> · ribasso ${n2(rib)}%</span><button class="mini" data-coagg="${k}">${d.agg === k ? "Annulla" : "Aggiudica"}</button></div></div>`; }).join("")}
      <button class="mini" data-coadd>＋ Aggiungi offerta</button>
      ${classifica.length > 1 ? `<div class="ass-scheda ass-tot"><b>🏆 Classifica</b>${classifica.map(([k, t], n) => `<div><span>${n + 1}. ${esc(cl(d.offerte[k]))}</span><span>${euro(t)}</span></div>`).join("")}<small class="ass-nota">Differenza tra prima e seconda: ${euro(classifica[1][1] - classifica[0][1])}</small></div>` : ""}
      ${d.offerte.length ? `<div class="ass-az"><button class="mini" data-cexp="qc">⬇️ Quadro comparativo (Word)</button></div>` : ""}`;
  }
  // contabilità SAL
  const prezzoContratto = (d, v, i) => (d.agg !== undefined && d.offerte && d.offerte[d.agg] ? prezzoOff(d.offerte[d.agg], v, i) : numIt(v.pu));
  function calcSal(d, k) {
    const s = d.sal[k], T = totaliComputo(d);
    const contr = d.voci.reduce((t, v, i) => t + quantita(v) * prezzoContratto(d, v, i), 0);
    const esec = d.voci.reduce((t, v, i) => t + numIt((s.q || {})[i]) * prezzoContratto(d, v, i), 0);
    const av = contr ? esec / contr : 0, sic = T.sic * av, lordo = esec + sic, rit = (lordo * numIt(d.ritenuta ?? 0)) / 100;
    const prec = d.sal.slice(0, k).reduce((t, x, j) => t + calcSalNetto(d, j), 0);
    const netto = lordo - rit, cert = netto - prec, iva = (cert * numIt(d.iva)) / 100;
    return { contr, esec, av, sic, lordo, rit, prec, cert, iva, tot: cert + iva };
  }
  function calcSalNetto(d, k) { const c = calcSal(d, k); return c.lordo - c.rit; }
  function renderSal(p) {
    const d = datiComputo(p); d.sal = d.sal || [];
    if (!d.voci.length) return testaComputo("📈 Contabilità lavori") + `<div class="ass-vuoto"><p>Aggiungi prima le voci nel computo.</p></div>`;
    const k = Math.min(A.salN ?? d.sal.length - 1, d.sal.length - 1), s = d.sal[k];
    let h = testaComputo("📈 Contabilità lavori (SAL)") + `<p class="ass-nota">Prezzi: ${d.agg !== undefined && d.offerte && d.offerte[d.agg] ? "dell'offerta aggiudicata" : "del computo (nessuna offerta aggiudicata)"} · Ritenuta a garanzia <input class="ass-mini-in" inputmode="decimal" data-cs="ritenuta" value="${esc(d.ritenuta ?? "0")}"> %</p>
      <div class="ass-filt">${d.sal.map((x, j) => `<button class="chip${j === k ? " on" : ""}" data-saln="${j}">SAL ${j + 1}</button>`).join("")}<button class="chip" data-saladd>＋ Nuovo SAL</button></div>`;
    if (!s) return h + `<div class="ass-vuoto"><p>Nessuno stato di avanzamento. Tocca <b>＋ Nuovo SAL</b> e inserisci le quantità eseguite fino a quella data.</p></div>`;
    const c = calcSal(d, k);
    h += `<label class="ass-campo corto"><small>Data del SAL ${k + 1}</small><input type="date" data-sal="${k}:data" value="${esc(s.data || "")}"></label>
      <p class="ass-nota">Inserisci le quantità eseguite <b>dall'inizio dei lavori</b> (cumulative).</p>
      ${d.voci.map((v, i) => { const qt = quantita(v), qe = numIt((s.q || {})[i]); return `<div class="ass-riga"><div class="ass-riga-top"><span>${i + 1}. ${esc((v.descr || "").slice(0, 60))}</span><small>${qt ? Math.round((qe / qt) * 100) : 0}%</small></div>
        <div class="ass-griglia"><label class="ass-campo corto"><small>Eseguito (${esc(v.um || "")}) su ${n2(qt)}</small><input inputmode="decimal" data-salq="${k}:${i}" value="${esc((s.q || {})[i] ?? "")}"></label><button class="mini" data-salall="${k}:${i}">100%</button></div></div>`; }).join("")}
      <div class="ass-scheda ass-tot"><div><span>Lavori eseguiti</span><span>${euro(c.esec)}</span></div><div><span>Sicurezza (quota ${n2(c.av * 100)}%)</span><span>${euro(c.sic)}</span></div>
        <div><span>Totale a oggi</span><b>${euro(c.lordo)}</b></div><div><span>Ritenuta a garanzia</span><span>- ${euro(c.rit)}</span></div><div><span>Certificati precedenti</span><span>- ${euro(c.prec)}</span></div>
        <div><span>Importo del certificato</span><b>${euro(c.cert)}</b></div><div><span>IVA ${esc(d.iva)}%</span><span>${euro(c.iva)}</span></div><div class="ass-totale"><span>DA PAGARE</span><b>${euro(c.tot)}</b></div></div>
      <div class="ass-az"><button class="mini" data-cexp="sal">⬇️ Libretto, SAL e certificato (Word)</button><button class="mini" data-saldel="${k}">🗑️ Elimina SAL ${k + 1}</button></div>`;
    return h;
  }
  function htmlQuadroComparativo(p) {
    const d = datiComputo(p), O = d.offerte || [], cl = (o) => esc((cliente(o.imp) || {}).nome || o.nome || "Impresa");
    const tot = O.map((o) => totOfferta(d, o)), base = totaliComputo(d).lav, min = Math.min(...tot.filter((x) => x > 0));
    return `<h2>QUADRO COMPARATIVO DELLE OFFERTE</h2><table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;width:100%;font-size:9pt"><tr style="background:#ddd"><th>N.</th><th>Descrizione</th><th>U.M.</th><th>Q.tà</th><th>Base €</th>${O.map((o) => `<th>${cl(o)} €</th>`).join("")}</tr>
      ${d.voci.map((v, i) => `<tr><td>${i + 1}</td><td>${esc(v.descr || "")}</td><td>${esc(v.um || "")}</td><td style="text-align:right">${n2(quantita(v))}</td><td style="text-align:right">${n2(numIt(v.pu))}</td>${O.map((o) => `<td style="text-align:right">${n2(prezzoOff(o, v, i))}</td>`).join("")}</tr>`).join("")}
      <tr style="font-weight:bold"><td colspan="4" style="text-align:right">TOTALE</td><td style="text-align:right">${n2(base)}</td>${tot.map((t) => `<td style="text-align:right${t === min ? ";background:#d8f5d8" : ""}">${n2(t)}</td>`).join("")}</tr>
      <tr><td colspan="4" style="text-align:right">Ribasso</td><td></td>${tot.map((t) => `<td style="text-align:right">${n2(base ? (1 - t / base) * 100 : 0)}%</td>`).join("")}</tr></table>${d.agg !== undefined && O[d.agg] ? `<p>Offerta aggiudicata: <b>${cl(O[d.agg])}</b>.</p>` : ""}`;
  }
  function htmlSal(p) {
    const d = datiComputo(p), k = Math.min(A.salN ?? d.sal.length - 1, d.sal.length - 1), s = d.sal[k], c = calcSal(d, k), dt = s.data ? new Date(s.data).toLocaleDateString("it-IT") : "";
    const r = (l, x, b) => `<tr><td${b ? ' style="font-weight:bold"' : ""}>${l}</td><td style="text-align:right${b ? ";font-weight:bold" : ""}">${n2(x)}</td></tr>`;
    return `<h2>LIBRETTO DELLE MISURE – SAL N. ${k + 1}${dt ? " al " + dt : ""}</h2><table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;width:100%;font-size:9pt"><tr style="background:#ddd"><th>N.</th><th>Descrizione</th><th>U.M.</th><th>Q.tà contratto</th><th>Q.tà eseguita</th><th>Prezzo €</th><th>Importo €</th></tr>
      ${d.voci.map((v, i) => { const q = numIt((s.q || {})[i]); return `<tr><td>${i + 1}</td><td>${esc(v.descr || "")}</td><td>${esc(v.um || "")}</td><td style="text-align:right">${n2(quantita(v))}</td><td style="text-align:right">${n2(q)}</td><td style="text-align:right">${n2(prezzoContratto(d, v, i))}</td><td style="text-align:right">${n2(q * prezzoContratto(d, v, i))}</td></tr>`; }).join("")}</table>
      <h2>STATO DI AVANZAMENTO LAVORI N. ${k + 1}</h2><table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;font-size:10pt">${r("Lavori eseguiti a tutto il " + (dt || "…"), c.esec)}${r(`Oneri della sicurezza (quota ${n2(c.av * 100)}%)`, c.sic)}${r("Totale lavori a oggi", c.lordo, 1)}${r(`Ritenuta a garanzia (${d.ritenuta || 0}%)`, -c.rit)}${r("Certificati precedenti", -c.prec)}${r("Importo del presente certificato", c.cert, 1)}${r(`IVA ${d.iva}%`, c.iva)}${r("TOTALE DA PAGARE", c.tot, 1)}</table>
      <h2>CERTIFICATO DI PAGAMENTO N. ${k + 1}</h2><p>Il sottoscritto direttore dei lavori certifica che, in base allo stato di avanzamento n. ${k + 1}${dt ? " del " + dt : ""}, all'impresa può essere corrisposta la somma di <b>€ ${n2(c.cert)}</b> oltre IVA (${d.iva}%), per un totale di <b>€ ${n2(c.tot)}</b>.</p>`;
  }
  async function proponiAnalisi() {
    const p = pratica(A.aperta); if (!p || A.attesa) return;
    const d = datiComputo(p), i = Math.min(A.anVoce || 0, d.voci.length - 1), v = d.voci[i];
    A.errore = ""; A.attesa = true; A.annullato = false; A.inPratica = p.id; aggiorna();
    try {
      const r = await rispondi(`Voce: ${v.descr} (unità di misura ${v.um})${(p.imm || {}).comune ? "\nComune: " + p.imm.comune : ""}`, { istr: `Prepara l'ANALISI DEL PREZZO per 1 ${v.um || "unità"} di questa lavorazione. Rispondi SOLO con un array JSON valido, senza testo e senza \`\`\`, con oggetti {"t": "mo" per manodopera | "mat" materiali | "noli" | "tr" trasporti, "d": descrizione (es. "Operaio specializzato", "Cemento 32.5R"), "um": unità (ore, kg, m³…), "q": quantità per 1 ${v.um || "unità"}, "pu": costo unitario indicativo in euro coerente con i costi della manodopera edile e i prezzi di mercato in Campania}.`, cerca: v.descr });
      const R = JSON.parse(r.testo.slice(r.testo.indexOf("["), r.testo.lastIndexOf("]") + 1)).filter((x) => x && x.d);
      if (!R.length) throw new Error("Nessun elemento proposto");
      v.an = R.map((x) => ({ t: ["mo", "mat", "noli", "tr"].includes(x.t) ? x.t : "mat", d: String(x.d), um: x.um || "", q: String(x.q ?? "").replace(".", ","), pu: String(x.pu ?? "").replace(".", ",") }));
      v.rif = "1"; p.agg = Date.now(); salvaLista();
    } catch (e) { A.errore = e.message === "ANNULLATO" ? "" : e instanceof SyntaxError ? "L'IA non ha restituito un'analisi leggibile: riprova." : e.stato === 429 ? "Limite gratuito raggiunto: riprova più tardi." : "Errore: " + e.message; }
    A.attesa = false; A.inPratica = null; aggiorna();
  }
  function renderComputo(p) {
    if (A.ctab === "analisi") return renderAnalisi(p);
    if (A.ctab === "offerte") return renderOfferte(p);
    if (A.ctab === "sal") return renderSal(p);
    const d = datiComputo(p), T = totaliComputo(d);
    return testaComputo("🧮 Computo metrico estimativo") + `
      <div class="ass-nuova"><label class="ass-campo"><small>Descrivi i lavori (per farti proporre le voci dall'IA)</small><textarea data-cs="descr" rows="3" placeholder="es. rifacimento bagno 6 m²: demolizione pavimento e rivestimenti, nuovi impianti, posa gres, sanitari">${esc(d.descr || "")}</textarea></label>
      ${A.attesa ? `<div class="ass-load">⏳ ${esc(A.passo || "Preparo le voci…")} <button class="mini" data-ass-stop>Annulla</button></div>` : `<button class="pop-btn" data-ass-proponi>✨ Proponi le voci con l'IA</button>`}</div>
      ${A.errore ? `<p class="ass-err">${esc(A.errore)}</p>` : ""}
      ${d.voci.map((v, i) => { const q = quantita(v), imp = q * numIt(v.pu); return `<div class="ass-riga ass-voce"><div class="ass-riga-top"><b>${i + 1}${v.cap ? " · " + esc(v.cap) : ""}</b><span data-imp="${i}">${euro(imp)}</span><button class="mini" data-ass-pzcerca="${i}" title="Cerca nel prezzario ufficiale">🔎 Prezzario</button><button class="mini" data-cdel="${i}">✕</button></div>${risultatiPrezzario(i)}
        <div class="ass-griglia">
        <label class="ass-campo corto"><small>Capitolo</small><input data-cv="${i}:cap" value="${esc(v.cap || "")}"></label><label class="ass-campo corto"><small>Codice prezzario</small><input data-cv="${i}:cod" value="${esc(v.cod || "")}"></label>
        <label class="ass-campo"><small>Descrizione</small><textarea data-cv="${i}:descr" rows="2">${esc(v.descr || "")}</textarea></label>
        <label class="ass-campo corto"><small>U.M.</small><select data-cv="${i}:um">${UM.map((u) => `<option${u === v.um ? " selected" : ""}>${u}</option>`).join("")}</select></label>
        <label class="ass-campo corto"><small>Parti uguali</small><input inputmode="decimal" data-cv="${i}:n" value="${esc(v.n ?? "")}"></label><label class="ass-campo corto"><small>Lungh.</small><input inputmode="decimal" data-cv="${i}:l" value="${esc(v.l ?? "")}"></label>
        <label class="ass-campo corto"><small>Largh.</small><input inputmode="decimal" data-cv="${i}:b" value="${esc(v.b ?? "")}"></label><label class="ass-campo corto"><small>H / peso</small><input inputmode="decimal" data-cv="${i}:h" value="${esc(v.h ?? "")}"></label>
        <label class="ass-campo corto"><small>Quantità${[v.n, v.l, v.b, v.h].some((x) => String(x ?? "").trim()) ? " (calcolata)" : ""}</small><input inputmode="decimal" data-cv="${i}:q" value="${[v.n, v.l, v.b, v.h].some((x) => String(x ?? "").trim()) ? n2(q) : esc(v.q ?? "")}"${[v.n, v.l, v.b, v.h].some((x) => String(x ?? "").trim()) ? " readonly" : ""}></label>
        <label class="ass-campo corto"><small>Prezzo unit. €</small><input inputmode="decimal" data-cv="${i}:pu" value="${esc(v.pu ?? "")}"></label><label class="ass-campo corto"><small>% manodopera</small><input inputmode="decimal" data-cv="${i}:mo" value="${esc(v.mo ?? "")}"></label></div>${v.nota ? `<small class="ass-nota">${esc(v.nota)}</small>` : ""}</div>`; }).join("")}
      <button class="mini" data-cadd>＋ Aggiungi voce</button>
      <div class="ass-scheda ass-tot"><div data-tcap class="ass-tcap">${capsHtml(T)}</div>
        <div><span>Importo lavori</span><b data-t="lav">${euro(T.lav)}</b></div>
        <div><span>Oneri sicurezza <input class="ass-mini-in" inputmode="decimal" data-cs="sicV" value="${esc(d.sicV)}"><select data-cs="sicT"><option${d.sicT === "%" ? " selected" : ""}>%</option><option${d.sicT === "€" ? " selected" : ""}>€</option></select></span><span data-t="sic">${euro(T.sic)}</span></div>
        <div><span>Totale imponibile</span><b data-t="imp">${euro(T.imp)}</b></div>
        <div><span>IVA <input class="ass-mini-in" inputmode="decimal" data-cs="iva" value="${esc(d.iva)}"> %</span><span data-t="iva">${euro(T.iva)}</span></div>
        <div class="ass-totale"><span>TOTALE</span><b data-t="tot">${euro(T.tot)}</b></div></div>
      <div class="ass-scheda ass-tot"><div><span>👷 Incidenza manodopera</span><b data-t="mo">${euro(T.mo)}</b></div><small class="ass-nota" data-t2="moPerc">${n2(T.moPerc)}% dei lavori (compila "% manodopera" nelle voci)</small></div>
      <details class="ass-sez"><summary>📋 Quadro economico</summary><div class="ass-tot">
        <div><span>A) Lavori + sicurezza</span><b>${euro(T.imp)}</b></div>
        ${[["impr", "Imprevisti", 5], ["tec", "Spese tecniche", 10], ["cassa", "Cassa previdenza su spese tecniche", 4], ["ivatec", "IVA su spese tecniche", 22]].map(([k, l, def]) => `<div><span>${l} <input class="ass-mini-in" inputmode="decimal" data-cq="${k}" value="${esc((d.qe || {})[k] ?? def)}"> %</span><span data-t="qe_${k}">${euro(T.qe[{ impr: "impr", tec: "tec", cassa: "cassa", ivatec: "ivaTec" }[k]])}</span></div>`).join("")}
        <div><span>IVA sui lavori (${esc(d.iva)}%)</span><span>${euro(T.iva)}</span></div>
        <div><span>Altre somme € <input class="ass-mini-in" inputmode="decimal" data-cq="altre" value="${esc((d.qe || {}).altre ?? "")}"></span><span data-t="qe_altre">${euro(T.qe.altre)}</span></div>
        <div><span>B) Somme a disposizione</span><b data-t="qe_B">${euro(T.qe.B)}</b></div>
        <div class="ass-totale"><span>TOTALE A+B</span><b data-t="qe_tot">${euro(T.qe.tot)}</b></div></div></details>
      <div class="ass-az"><button class="mini" data-cexp="xls">⬇️ Excel</button><button class="mini" data-cexp="doc">⬇️ Word</button><button class="mini" data-cexp="pdf">⬇️ PDF</button><button class="mini" data-cexp="ep">⬇️ Elenco prezzi</button><button class="mini" data-cexp="rdo">⬇️ Richiesta di offerta</button><button class="mini" data-ass-disc>📄 Disciplinare tecnico (IA)</button></div>
      ${bloccoPrezzario()}`;
  }
  return { MOD, numIt, euro, n2, datiMod, valore, campiMod, completezza, risolviMod, datiPerIA, renderModulo, salvaCampoMod, salvaListaPresto, UM, datiComputo, quantita, totaliComputo, calcAnalisi, htmlQuadroComparativo, htmlSal, proponiAnalisi };
};
