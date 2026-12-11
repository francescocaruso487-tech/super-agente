/* 📊 Testo in tabella per Excel (v255, idee 4 e 33): incolla un elenco o una tabella copiata da un PDF, da una relazione o da un computo
   (o scegli un documento della Biblioteca): l'app capisce da sola le colonne, ti mostra l'anteprima con i totali delle colonne di numeri
   e scarica un vero file .xlsx (numeri come numeri) o un .csv che Excel apre già in colonne (separatore «;», numeri con la virgola). Niente IA, niente rete: il testo resta sul telefono. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const S = { t: "", sep: "auto", doc: "", docs: [], msg: "" };
  const SEPS = { tab: /\t/, pv: /\s*;\s*/, barra: /\s*\|\s*/, spazi: /\s{2,}/ };
  const NOMI = { auto: "Automatico", tab: "Tabulazione", pv: "Punto e virgola", barra: "Barra |", spazi: "Spazi multipli" };
  // numero all'italiana: 1.234,56 · 12,5 · 1234.5 → numero, altrimenti null
  const num = (x) => { const t = String(x).replace(/[€%\s ]/g, ""); if (!/^[-+]?(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/.test(t) && !/^[-+]?\d+\.\d+$/.test(t)) return null; return /,/.test(t) || /\.\d{3}/.test(t) ? parseFloat(t.replace(/\./g, "").replace(",", ".")) : parseFloat(t); };
  function leggi(testo, sep) {
    const L = String(testo || "").split(/\r?\n/).map((x) => x.replace(/\s+$/, "")).filter((x) => x.trim());
    if (!L.length) return { rows: [], sep: "" };
    const prova = (re) => { const R = L.map((l) => l.trim().split(re).map((c) => c.trim())); const n = R.filter((r) => r.length >= 2).length; const freq = {}; R.forEach((r) => (freq[r.length] = (freq[r.length] || 0) + 1)); return { R, n, coerenti: Math.max(...Object.values(freq)) }; };
    let k = sep;
    if (!SEPS[k]) { let best = -1; k = "";
      for (const c of ["tab", "pv", "barra", "spazi"]) { const p = prova(SEPS[c]); const sc = p.coerenti >= 2 ? p.coerenti * 2 + p.n : 0; if (sc > best && p.n >= Math.max(1, Math.ceil(L.length * 0.5))) { best = sc; k = c; } } }
    if (!k) return { rows: L.map((l) => [l.trim()]), sep: "" };
    const { R } = prova(SEPS[k]), w = Math.max(...R.map((r) => r.length));
    return { rows: R.map((r) => r.concat(Array(w - r.length).fill(""))), sep: k };
  }
  function totali(rows) {
    if (rows.length < 3) return null; const w = rows[0].length, dati = rows.slice(1), T = [];
    for (let c = 0; c < w; c++) { const v = dati.map((r) => num(r[c])).filter((x) => x != null), pieno = dati.filter((r) => String(r[c]).trim()).length; T.push(pieno && v.length >= Math.max(2, pieno * 0.6) ? v.reduce((a, b) => a + b, 0) : null); }
    return T.some((x) => x != null) ? T : null;
  }
  const fmt = (n) => n.toLocaleString("it-IT", { maximumFractionDigits: 2 });
  const cella = (x) => { const t = String(x ?? ""); return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const csv = (rows) => "﻿" + rows.map((r) => r.map(cella).join(";")).join("\r\n") + "\r\n";
  // vero file .xlsx (libreria già nell'app, caricata solo quando serve): i numeri diventano numeri, il resto resta testo
  let XL = null;
  const caricaXlsx = () => window.XLSX ? Promise.resolve(window.XLSX) : XL || (XL = new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = "vendor/xlsx-0.18.5/xlsx.full.min.js"; sc.onload = () => ok(window.XLSX); sc.onerror = () => { XL = null; no(new Error("lettore non disponibile")); }; document.head.appendChild(sc); }));
  async function xlsx(rows) {
    const X = await caricaXlsx(), dati = rows.map((r, i) => r.map((c) => { const n = i ? num(c) : null; return n != null ? n : c; })), ws = X.utils.aoa_to_sheet(dati), wb = X.utils.book_new();
    X.utils.book_append_sheet(wb, ws, "Tabella"); return new Blob([X.write(wb, { type: "array", bookType: "xlsx" })], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  function render() {
    const o = $("#tab-ov"); if (!o) return; const R = leggi(S.t, S.sep), T = totali(R.rows);
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>📊 Testo in tabella per Excel</b><button class="mini" data-tab-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Incolla qui una tabella o un elenco copiato da un PDF, da una relazione o da un computo. Le colonne le trovo io.</p>
      <select class="ass-in" data-tab-doc><option value="">— oppure scegli un documento della Biblioteca —</option>${S.docs.map((d) => `<option value="${esc(d.id)}"${S.doc === d.id ? " selected" : ""}>${esc(d.nome || d.id)}</option>`).join("")}</select>
      <textarea class="ass-in" id="tab-t" rows="6" placeholder="Es.&#10;Voce    Quantità    Prezzo&#10;Scavo    120    8,50">${esc(S.t)}</textarea>
      <div class="ass-fig">${Object.entries(NOMI).map(([k, n]) => `<button class="chip${S.sep === k ? " on" : ""}" data-tab-sep="${k}">${n}</button>`).join("")}</div>
      <div id="tab-anteprima">${anteprima(R, T)}</div>
      <div class="ass-az"><button class="mini" data-tab-xlsx>📗 Scarica Excel (.xlsx)</button><button class="mini" data-tab-csv>📄 .csv</button><button class="mini" data-tab-copia>📋 Copia per Fogli Google</button></div>${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}</div>`;
  }
  function anteprima(R, T) {
    if (!R.rows.length) return `<p class="ass-nota">Ancora niente da mostrare.</p>`;
    return `<p class="ass-nota">${R.rows.length} righe · ${R.rows[0].length} colonne${R.sep ? " · separate da: " + NOMI[R.sep].toLowerCase() : " · non ho trovato colonne: scegli il separatore qui sopra"}</p><div style="overflow-x:auto"><table class="ass-tab">${R.rows.slice(0, 30).map((r, i) => `<tr>${r.map((c) => (i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`)).join("")}</tr>`).join("")}${T ? `<tr>${T.map((x, i) => `<td><b>${x == null ? (i ? "" : "Totale") : fmt(x)}</b></td>`).join("")}</tr>` : ""}</table></div>${R.rows.length > 30 ? `<small class="ass-nota">Anteprima: prime 30 righe. Il file le contiene tutte.</small>` : ""}`;
  }
  async function apri() { let o = $("#tab-ov"); if (!o) { o = document.createElement("div"); o.id = "tab-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Testo in tabella per Excel"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; try { S.docs = window.BIBLIO ? await BIBLIO.elenco() : []; } catch (e) { S.docs = []; } render(); }
  function chiudi() { const o = $("#tab-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  const aggiorna = () => { const a = $("#tab-anteprima"); if (a) { const R = leggi(S.t, S.sep); a.innerHTML = anteprima(R, totali(R.rows)); } };
  document.addEventListener("input", (e) => { if (e.target.id === "tab-t") { S.t = e.target.value; aggiorna(); } });
  document.addEventListener("change", async (e) => { if (e.target.matches && e.target.matches("[data-tab-doc]") && e.target.closest("#tab-ov")) { S.doc = e.target.value; if (S.doc && window.BIBLIO) { S.msg = "Leggo il documento…"; render(); try { S.t = (await BIBLIO.testo(S.doc)) || ""; S.msg = /\n/.test(S.t) ? "" : "Questo documento non ha righe separate: se la tabella non si capisce, copiala dal PDF e incollala qui."; } catch (x) { S.msg = "Non riesco a leggere il documento."; } render(); } } });
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s); let t;
    if (b("[data-tabelle]")) { apri(); return; }
    if (!b("#tab-ov")) return; const ta = $("#tab-t"); if (ta) S.t = ta.value;
    if (b("[data-tab-x]")) { chiudi(); return; }
    if ((t = b("[data-tab-sep]"))) { S.sep = t.dataset.tabSep; render(); return; }
    const R = leggi(S.t, S.sep);
    if (b("[data-tab-xlsx]")) { if (!R.rows.length) { S.msg = "Prima incolla un testo."; render(); return; } try { const bl = await xlsx(R.rows), a = document.createElement("a"); a.href = URL.createObjectURL(bl); a.download = "tabella-" + new Date().toISOString().slice(0, 10) + ".xlsx"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); S.msg = "File Excel scaricato."; } catch (x) { S.msg = "Non riesco a fare il file Excel: scarica il .csv."; } render(); return; }
    if (b("[data-tab-csv]")) { if (!R.rows.length) { S.msg = "Prima incolla un testo."; render(); return; } const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv(R.rows)], { type: "text/csv;charset=utf-8" })); a.download = "tabella-" + new Date().toISOString().slice(0, 10) + ".csv"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); S.msg = "File scaricato: aprilo con Excel o Fogli."; render(); return; }
    if (b("[data-tab-copia]")) { try { await navigator.clipboard.writeText(R.rows.map((r) => r.join("\t")).join("\n")); S.msg = "Copiata: incollala in Fogli Google."; } catch (x) { S.msg = "Il telefono non ha permesso di copiare: usa il file .csv."; } render(); return; }
  });
  window.Tabelle = { apri, chiudi, leggi, totali, csv, num, xlsx };
})();
