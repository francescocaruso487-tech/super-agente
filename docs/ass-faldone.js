/* Faldone, carta intestata, PDF per i portali, moduli ufficiali
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssFaldone = (ctx) => {
  const { FIGURE, SOFTWARE, K, get, put, A, omniURL, EXTRA, punteggio, usaExtra, haCercaWeb, nuovoId, msgsDi, pratica, addDoc, caricaDocs, MB, AZIONI, tecnico, segnaposto, compila, dataB, squadra, normQ, rispondi, jsonOk, md, MOD, docInCorso, aggiorna, bloccoParcella, pannelloNorme, bloccoStrat, bloccoCkn, bloccoObiettivo, bloccoFunz, bloccoCliente, consumiPerTecnico, eDoc, superato, maschera, nomeFig, zipStore, mdBlocchi, docxDa } = ctx;
  // ---------- 📁 FALDONE della pratica: caricati da te, preparati dallo Studio, da software, cosa manca ----------
  const CAT_DOC = ["Identità e deleghe", "Catasto", "Titoli edilizi e urbanistica", "Contratti e atti", "Progetto, disegni e calcoli", "Foto e sopralluogo", "Certificazioni e impianti", "Corrispondenza ed enti", "Da software", "Altro"];
  const STATI_DOC = { bozza: "✏️ In preparazione", rivedere: "🔁 Da rivedere: manca qualcosa", inviato: "📤 Inviato", firmato: "✍️ Firmato" };
  function catDa(d) {
    if (d.cat) return d.cat; const n = normQ(d.nome || "");
    if (d.sw || (!/pdf|image\/|word/.test(d.mime || "") && !/\.(pdf|jpe?g|png|docx?)$/.test(n))) return "Da software";
    if (/identit|carta d|patente|passaporto|delega|procura|codice fiscale|tessera/.test(n)) return "Identità e deleghe";
    if (/visura|planimetri|catast|docfa|pregeo|estratto di mappa|mappa/.test(n)) return "Catasto";
    if (/cila|scia|permesso|condono|sanatoria|concessione|licenza|agibilit|prg|puc|urbanistic|cdu/.test(n)) return "Titoli edilizi e urbanistica";
    if (/contratt|rogito|atto|compravendit|preliminare|successione|comodato|locazion/.test(n)) return "Contratti e atti";
    if (/progett|tavol|pianta|prospett|sezion|computo|relazion|calcol|dwg|dxf/.test(n)) return "Progetto, disegni e calcoli";
    if (/ape|conformit|certific|collaudo|dichiarazion|impiant|cpi/.test(n)) return "Certificazioni e impianti";
    if (/pec|lettera|comunicazion|richiesta|diffida|verbale|protocoll/.test(n)) return "Corrispondenza ed enti";
    if (/^image\//.test(d.mime || "") || /foto|img|sopralluog/.test(n)) return "Foto e sopralluogo";
    return "Altro";
  }
  const softwareTeam = (p) => { const L = [], v = new Set(); squadra(p).forEach((id) => (SOFTWARE[id] || []).forEach((sw) => { if (!v.has(sw)) { v.add(sw); L.push({ sw, fig: id }); } })); return L; };
  const titoloDoc = (m) => m.sw ? "🧰 " + m.sw + (m.swc ? " – " + m.swc : "") : m.mid ? ((MOD()[m.mid] || {}).ic || "📄") + " " + (MOD()[m.mid] || {}).nome : m.az && AZIONI[m.az] ? AZIONI[m.az][0] : "📄 " + String(m.t || "").split("\n").find((x) => x.trim()).replace(/[#*]/g, "").trim().slice(0, 70);
  function prodotti(pid) { const M = msgsDi(pid); return M.map((m, i) => ({ m, i, d: m.d || (M[i - 1] || {}).d || 0 })).filter((x) => eDoc(x.m)); }
  const GENERICHE = new Set(["eventuale", "eventuali", "comune", "copia", "rilasciata", "aggiornata", "aggiornate", "aggiornati", "necessari", "presenti", "documenti", "proprietario", "cliente", "committente", "richiesta", "tecnico", "dichiarazione"]);
  const chiaveDoc = (t) => normQ(t).replace(/[^a-z0-9]+/g, " ").trim().slice(0, 80);
  function checklistDoc(p) {
    const G = window.GUIDE || {}, dalTitolo = Object.keys(G).filter((k) => k.length >= 3 && new RegExp("\\b" + k + "\\b", "i").test(p.titolo || "")).concat(/sanatori|salva ?casa|36.?bis/i.test(p.titolo || "") && G.salvacasa ? ["salvacasa"] : []);
    const M = msgsDi(p.id), mids = [...new Set([...M.filter((m) => m.mid).map((m) => m.mid), ...docInCorso(p).map((d) => d.mid), ...(p.proposti || []), ...dalTitolo])].filter((mid) => G[mid]);
    const SIN = { "Foto e sopralluogo": "fotografica fotografie", "Catasto": "catastale planimetria visura", "Identità e deleghe": "documento identita delega" };
    const D = (A.docs[p.id] || []).map((d) => normQ(d.nome + " " + catDa(d) + " " + (SIN[catDa(d)] || "") + " " + (d.sw || "") + " " + String(d.testo || "").slice(0, 3000))).join(" | "), out = [], visti = new Set();
    mids.forEach((mid) => (window.GUIDE[mid].doc || []).forEach((t) => { const k = chiaveDoc(t); if (visti.has(k)) return; visti.add(k);
      const man = (p.chk || {})[k], parole = (normQ(t).match(/[a-z]{6,}/g) || []).filter((w) => !GENERICHE.has(w)).map((w) => w.slice(0, -2));
      const auto = parole.some((w) => new RegExp("(^|[^a-z])" + w).test(D)) ? "ok" : "manca";
      out.push({ k, t, mid, st: man || auto, man: !!man }); }));
    return out;
  }
  function contaFaldone(p) { const D = A.docs[p.id] || [], C = checklistDoc(p); return { car: D.length, prep: prodotti(p.id).length, manca: C.filter((c) => c.st === "manca").length, C }; }
  function istrFaldone(p) {
    const D = A.docs[p.id] || [], P = prodotti(p.id), C = checklistDoc(p); if (!D.length && !P.length && !C.length) return "";
    return maschera(`\n\n=== FALDONE DELLA PRATICA ===
Caricati dall'utente: ${D.length ? D.map((d) => `${d.nome} [${catDa(d)}${d.sw ? ", " + d.sw : ""}]`).join("; ") : "nessuno"}.
Preparati dallo studio: ${P.length ? P.map((x) => `${titoloDoc(x.m)} (${STATI_DOC[x.m.st || "bozza"]})`).join("; ") : "nessuno"}.
${C.length ? `Documenti che servono: ${C.map((c) => `${c.t} = ${c.st === "ok" ? "c'è" : c.st === "studio" ? "lo prepara lo studio" : "MANCA"}`).join("; ")}.
Se per rispondere o per preparare un documento serve qualcosa che MANCA, dillo chiaramente e indica a chi chiederlo.` : ""}`, p.id);
  }
  const swPrompt = (sw, cosa) => `Prepara l'ELABORATO che lo studio produce con il software «${sw}» per questa pratica${cosa ? ": " + cosa : ""}. Riproduci struttura, sezioni, tabelle, codici e campi tipici di quello che esce da quel software (intestazioni, voci, riepiloghi, quadri), con contenuti completi e specifici per questa pratica. Se il software lavora con dati in tabella (voci di computo, elenchi, quantità, parametri), aggiungi una TABELLA in formato | colonna | colonna | pronta da copiare in Excel e importare nel software. Dove mancano dati usa segnaposto tra parentesi quadre. In fondo scrivi «Da completare in ${sw}:» con i passaggi pratici (cosa inserire, controllare, stampare, firmare, trasmettere): l'elaborato ufficiale va generato, firmato e trasmesso con il software o il portale originale. Non dire di aver usato davvero il software.`;
  function htmlWord(testo, titolo) {
    const corpo = md(String(testo).replace(/\s?\[[NAB]\d+\]/g, ""), { news: [], atti: [], bandi: [] });
    return `\ufeff<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(titolo || "documento")}</title><style>body{font-family:Calibri,Arial,sans-serif;font-size:12pt;line-height:1.4}h4{font-size:13pt;margin:14pt 0 4pt}</style></head><body>${corpo}</body></html>`;
  }
  const nomeFile = (t) => String(t || "documento").replace(/[\\/:*?"<>|#{}]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 70) || "documento";
  async function zipFaldone(pid) {
    const p = pratica(pid); if (!p) return; await caricaDocs(pid);
    const enc = new TextEncoder(), files = [], idx = [`FALDONE: ${p.titolo}`, `Creato il ${new Date().toLocaleString("it-IT")}`, ""];
    const D = A.docs[pid] || [];
    idx.push("01 CARICATI DA TE"); for (const d of D) { const cat = catDa(d); try { files.push({ nome: `01 Caricati da te/${cat}/${nomeFile(d.nome)}`, dati: new Uint8Array(await d.blob.arrayBuffer()) }); idx.push(`- [${cat}] ${d.nome}${d.sw ? " (" + d.sw + ")" : ""}`); } catch (e) {} }
    idx.push("", "02 PREPARATI DALLO STUDIO");
    let k = 0; for (const x of prodotti(pid)) { const t = titoloDoc(x.m).replace(/^\S+\s/, ""), dir = x.m.sw ? "03 Elaborati come da software" : "02 Preparati dallo Studio";
      files.push({ nome: `${dir}/${String(++k).padStart(2, "0")} ${nomeFile(t)}.docx`, dati: new Uint8Array(await (await docxDa(compila(x.m.t, pid, x.m.mid))).arrayBuffer()) });
      idx.push(`- ${t} · ${nomeFig(x.m.fig)} · ${x.d ? dataB(x.d) : ""} · ${STATI_DOC[x.m.st || "bozza"]}${superato(p, x.m) ? " · ⚠️ da aggiornare" : ""}`); }
    const C = checklistDoc(p); if (C.length) { idx.push("", "COSA SERVE"); C.forEach((c) => idx.push(`${c.st === "ok" ? "[x]" : c.st === "studio" ? "[S]" : "[ ]"} ${c.t}`)); }
    files.unshift({ nome: "00 Indice del faldone.txt", dati: enc.encode(idx.join("\r\n")) });
    const blob = zipStore(files, "application/zip"), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `Faldone - ${nomeFile(p.titolo)} - ${new Date().toISOString().slice(0, 10)}.zip`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    window.__ultimoZip = { n: files.length, nomi: files.map((f) => f.nome), indice: idx.join("\n") };
  }
  function cardDoc(m, i, p, fm) {
    return `<div class="ass-a ass-doccard" data-mi="${i}"><div class="ass-chi">${fm.ic} ${esc(fm.nome)}</div><p>📄 Ho preparato <b>${esc(titoloDoc(m).replace(/^\S+\s/, ""))}</b>. È nel 📁 Faldone: lì lo leggi, lo modifichi, lo scarichi o lo elimini.</p>${m.nota ? `<div class="ass-docnota">📝 ${md(m.nota, { news: [], atti: [], bandi: [] })}</div>` : ""}${(m.calc || []).map((k) => `<div class="ass-calcres"><div class="ass-calcres-t">${k.ic || "🧮"} ${esc(k.nome)} <small>calcolato dal telefono</small></div>${k.html}</div>`).join("")}
      ${superato(p, m) ? `<div class="ass-drift">⚠️ <b>I dati della pratica sono cambiati dopo questo documento.</b>${m.mid || m.az || m.sw ? ` <button class="mini ass-si" data-ass-rigen="${i}">🔄 Rigenera</button>` : ""}</div>` : ""}
      <div class="ass-piede"><small>${STATI_DOC[m.st || "bozza"]}</small><span><button class="mini ass-si" data-ass-apridoc="${i}">📁 Apri l'elaborato</button> <button class="mini" data-ass-word="${i}">⬇️ Word</button> <button class="mini" data-ass-pdfdoc="${i}">⬇️ PDF</button> <button class="mini" data-ass-pesce="${i}" title="Revisione a mente fresca">🐟</button></span></div></div>`;
  }
  // confronto tra due versioni, frase per frase
  function confronta(a, b) {
    const sp = (t) => String(t || "").split(/(?<=[.!?;:])\s+|\n+/).map((x) => x.trim()).filter(Boolean).slice(0, 400);
    const X = sp(a), Y = sp(b), n = X.length, m = Y.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = X[i] === Y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = []; let i = 0, j = 0;
    while (i < n && j < m) { if (X[i] === Y[j]) { out.push(["=", X[i]]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push(["-", X[i++]]); else out.push(["+", Y[j++]]); }
    while (i < n) out.push(["-", X[i++]]); while (j < m) out.push(["+", Y[j++]]);
    return out;
  }
  function vistaVersioni(p, i, m) {
    const V = m.ver || []; if (!V.length) return "";
    if (A.cmpVer != null && V[A.cmpVer]) { const D = confronta(compila(V[A.cmpVer].t, p.id, m.mid), compila(m.t, p.id, m.mid)), ag = D.filter((x) => x[0] === "+").length, tl = D.filter((x) => x[0] === "-").length;
      return `<div class="ass-vers"><b>🕘 Cosa è cambiato rispetto alla versione del ${dataB(V[A.cmpVer].d)}</b><small>${ag} parti aggiunte · ${tl} tolte</small><div class="ass-diff">${D.map(([k, t]) => k === "=" ? `<span>${esc(t)} </span>` : k === "+" ? `<ins>${esc(t)} </ins>` : `<del>${esc(t)} </del>`).join("")}</div><div class="ass-vbtn"><button class="mini" data-ass-vripr="${A.cmpVer}">↩️ Torna a questa versione</button><button class="mini" data-ass-vchiudi>Chiudi il confronto</button></div></div>`; }
    return A.verAperte ? `<div class="ass-vers"><b>🕘 Versioni precedenti</b>${V.map((v, j) => `<div class="ass-doc"><span>${dataB(v.d)} <small>${esc(v.perche || "")}</small></span><span class="ass-fbtn"><button class="mini" data-ass-vcmp="${j}">🔍 Confronta</button><button class="mini" data-ass-vripr="${j}">↩️ Ripristina</button></span></div>`).reverse().join("")}</div>` : "";
  }
  function pannelloOcchi(p, i) {
    const m = msgsDi(p.id)[i], sel = A.occhi || [m.fig];
    return `<div class="ass-vers"><b>🐟🐟 Revisione a più occhi</b><small class="ass-nota">Ogni revisore legge il documento a mente fresca dal punto di vista della sua professione. Ognuno usa 1 richiesta.</small><div class="ass-check ass-check2">${squadraPiu(p, m).map((id) => { const x = FIGURE.find((y) => y.id === id); return `<label><input type="checkbox" data-occhio="${id}"${sel.includes(id) ? " checked" : ""}> ${x.ic} ${esc(x.nome)}</label>`; }).join("")}</div><div class="ass-vbtn"><button class="pop-btn" data-ass-occhivai="${i}">🐟 Avvia le revisioni</button><button class="mini" data-ass-occhino>Annulla</button></div></div>`;
  }
  const squadraPiu = (p, m) => [...new Set([m.fig, ...squadra(p), "avvocato", "ingegnere", "geometra", "commercialista", "sicurezza", "architetto"])].filter((id) => FIGURE.some((x) => x.id === id)).slice(0, 10);
  function vistaDoc(p, i) {
    const M = msgsDi(p.id), m = M[i]; if (!eDoc(m)) { A.vediDoc = null; return ""; }
    const fm = FIGURE.find((y) => y.id === m.fig) || {}, d = m.d || (M[i - 1] || {}).d;
    return `<div class="ass-docs ass-fald ass-viewer"><div class="ass-fald-top"><button class="mini" data-ass-chiudidoc>← Faldone</button><b>${esc(titoloDoc(m))}</b></div>
      <small class="ass-vmeta">${fm.ic || ""} ${esc(fm.nome || "")}${d ? " · " + dataB(d) : ""}${m.ed ? " · modificato il " + dataB(m.ed) : ""}</small>
      <select class="ass-fsel" data-docst="${i}" aria-label="Stato">${Object.entries(STATI_DOC).map(([k, v]) => `<option value="${k}"${(m.st || "bozza") === k ? " selected" : ""}>${v}</option>`).join("")}</select>
      ${superato(p, m) ? `<div class="ass-drift">⚠️ <b>I dati della pratica sono cambiati dopo questo documento.</b> Rigeneralo prima di inviarlo.</div>` : ""}
      <div class="ass-vbtn">${A.modDoc ? `<button class="mini ass-si" data-ass-salvadoc="${i}">💾 Salva</button><button class="mini" data-ass-annmod>Annulla</button>` : `<button class="mini" data-ass-word="${i}">⬇️ Word</button><button class="mini" data-ass-moddoc="${i}">✏️ Modifica</button><button class="mini" data-ass-pesce="${i}">🐟 Revisione</button><button class="mini" data-ass-occhi="${i}">🐟🐟 Più occhi</button>${(m.ver || []).length ? `<button class="mini" data-ass-vers>🕘 Versioni (${m.ver.length})</button>` : ""}${m.mid || m.az || m.sw ? `<button class="mini" data-ass-rigen="${i}">🔄 Rigenera</button>` : ""}<button class="mini" data-ass-copia="${i}">Copia</button><button class="mini" data-ass-deldoc="${i}">🗑 Elimina</button>`}</div>
      ${A.occhiDoc === i ? pannelloOcchi(p, i) : ""}${vistaVersioni(p, i, m)}
      ${A.modDoc ? `<textarea id="ass-doctxt" class="ass-doctxt" rows="18">${esc(m.t)}</textarea><small class="ass-nota">I dati tra {{ }} li inserisce l'app (cliente, immobile, tecnico): lasciali così.</small>` : `<div class="ass-docbody">${md(compila(m.t, p.id, m.mid), { news: [], atti: [], bandi: [] })}</div>`}
      ${m.nota && !A.modDoc ? `<div class="ass-docnota">📝 <b>Da completare</b>${md(m.nota, { news: [], atti: [], bandi: [] })}</div>` : ""}</div>`;
  }
  // ---------- 🎨 carta intestata dello Studio ----------
  const CAMPI_STILE = [["nome", "Nome dello Studio", "es. Studio Tecnico Associato Caruso"], ["sotto", "Sottotitolo", "es. Ingegneria · Architettura · Geometri · Consulenza"], ["indirizzo", "Indirizzo", "via, numero, CAP, città"], ["tel", "Telefono", ""], ["email", "Email", ""], ["pec", "PEC", ""], ["piva", "Partita IVA", ""], ["piede", "Piè di pagina", "es. Documento riservato al committente"], ["firmatario", "Chi firma", "es. Geom. Mario Rossi"], ["titoloFirma", "Titolo e iscrizione", "es. Collegio dei Geometri di Caserta n. 1234"]];
  function anteprimaStile(st) {
    const col = st.colore || "#1e40af", info = [st.indirizzo, st.tel, st.email, st.pec && "PEC " + st.pec, st.piva && "P.IVA " + st.piva].filter(Boolean).join(" · ");
    return `<div class="st-foglio"><div class="st-testa" style="border-color:${esc(col)}">${st.logo ? `<img src="${st.logo}" alt="Logo">` : ""}<b style="color:${esc(col)}">${esc(st.nome || "Nome dello Studio")}</b>${st.sotto ? `<small>${esc(st.sotto)}</small>` : ""}${info ? `<small>${esc(info)}</small>` : ""}</div>
      <div class="st-corpo"><b>RELAZIONE TECNICA</b><span></span><span></span><span class="c"></span>${st.firmaAuto && (st.firmatario || st.titoloFirma) ? `<div class="st-firma">Il tecnico<br><b>${esc(st.firmatario || "")}</b><br><small>${esc(st.titoloFirma || "")}</small></div>` : ""}</div>
      <div class="st-piede" style="border-color:${esc(col)}"><small>${esc(st.piede || st.nome || "")}</small><small>Pag. 1 di 3</small></div></div>`;
  }
  function editorStile() {
    const t = tecnico(), st = A.stileTmp || (A.stileTmp = Object.assign({ firmatario: [t.titolo, t.nome].filter(Boolean).join(" "), titoloFirma: t.albo || "", indirizzo: t.studio || "", email: t.email || "", pec: t.pec || "", tel: t.tel || "", piva: t.piva || "", firmaAuto: true }, get("ass_stile", {}) || {}));
    return `<div class="ass-docs ass-fald ass-stile"><div class="ass-fald-top"><button class="mini" data-ass-stchiudi>← Faldone</button><b>🎨 Carta intestata dello Studio</b></div>
      <small class="ass-nota">Vale per tutti i documenti Word: elaborati, ZIP del faldone, verbali. Si imposta una volta.</small>
      <div id="ass-stprev">${anteprimaStile(st)}</div>
      <label class="mini ass-imp">🖼️ ${st.logo ? "Cambia logo" : "Carica il logo"}<input type="file" accept="image/*" id="ass-stlogo" hidden></label>${st.logo ? `<button class="mini" data-ass-stnologo>Togli logo</button>` : ""}
      <label class="ass-campo"><small>Colore</small><input type="color" data-st="colore" value="${esc(st.colore || "#1e40af")}"></label>
      ${CAMPI_STILE.map(([k, l, ph]) => `<label class="ass-campo"><small>${l}</small><input type="text" data-st="${k}" value="${esc(st[k] || "")}" placeholder="${esc(ph)}" autocomplete="off"></label>`).join("")}
      <label class="ass-check"><input type="checkbox" data-st="firmaAuto"${st.firmaAuto ? " checked" : ""}> Aggiungi in fondo luogo, data e firma</label>
      <div class="ass-vbtn"><button class="pop-btn" data-ass-stsalva>💾 Salva la carta intestata</button>${get("ass_stile", null) ? `<button class="mini" data-ass-stvia>Usa fogli senza intestazione</button>` : ""}</div></div>`;
  }
  function pannelloGate(p) {
    const g = A.gate; if (!g) return ""; const m = msgsDi(p.id)[g.i]; if (!eDoc(m)) { A.gate = null; return ""; }
    return `<div class="ass-gate"><b>🚦 Prima di segnarlo come inviato</b><small>${esc(titoloDoc(m))}</small><ul>${g.pr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${pannelloNorme(p, g.i)}
      <div class="ass-vbtn"><button class="mini" data-ass-pesce="${g.i}">🐟 Revisione</button>${superato(p, m) && (m.mid || m.az || m.sw) ? `<button class="mini" data-ass-rigen="${g.i}">🔄 Rigenera</button>` : ""}<button class="mini" data-ass-apridoc="${g.i}" data-gate-mod="1">✏️ Correggi</button><button class="mini ass-si" data-ass-gateok="${g.i}">📤 Invia lo stesso</button><button class="mini" data-ass-gateno>Annulla</button></div></div>`;
  }
  // ---------- 📎 PDF per i portali: unisce, alleggerisce le foto, numera i file (pdf-lib, sul telefono) ----------
  // ---------- 📝 MODULI UFFICIALI COMPILATI DA SOLI (v200, idea da pdfme, MIT) ----------
  // Carichi nel Faldone il modulo PDF del Comune o della Regione (CILA, SCIA, agibilità, VVF…) nella versione «compilabile».
  // L'IA guarda le caselle e decide cosa ci va; i dati personali NON escono dal telefono: l'IA risponde con i segnaposto
  // ({{CLIENTE.NOME}}…) e l'app li riempie. Il PDF compilato torna nel Faldone accanto all'originale.
  async function compilaModulo(pid, id) {
    const p = pratica(pid), d = (A.docs[pid] || []).find((x) => x.id === id); if (!p || !d) return;
    const st = (t) => { A.modStato = { id, t }; aggiorna(); };
    st("⏳ Leggo le caselle del modulo…");
    try {
      const L = await caricaPdfLib(), pdf = await L.PDFDocument.load(await d.blob.arrayBuffer(), { ignoreEncryption: true }), form = pdf.getForm();
      const tipo = (f) => f instanceof L.PDFCheckBox ? "spunta" : f instanceof L.PDFRadioGroup ? "scelta" : f instanceof L.PDFDropdown || f instanceof L.PDFOptionList ? "menu" : f instanceof L.PDFTextField ? "testo" : "";
      const campi = form.getFields().map((f) => ({ f, n: f.getName(), t: tipo(f) })).filter((x) => x.t && !(x.f.isReadOnly && x.f.isReadOnly()));
      if (!campi.length) { st("❌ Questo PDF non ha caselle da riempire (è un modulo da stampare). Sul sito del Comune o della Regione cerca la versione «compilabile» o «editabile» del modulo e caricala qui: la riempio io."); return; }
      const S = segnaposto(pid), im = p.imm || {};
      const elenco = campi.slice(0, 400).map((x) => `${x.n} | ${x.t}${x.t === "scelta" || x.t === "menu" ? " | opzioni: " + (x.f.getOptions() || []).slice(0, 12).join(" / ") : ""}`).join("\n");
      const dati = Object.entries(S).map(([k, v]) => `{{${k}}} = ${v[1]}${v[0] ? "" : " (VUOTO)"}`).join("\n");
      const caso = maschera([`Pratica: ${p.titolo}`, im.comune ? `Comune: ${im.comune}` : "", im.categoria ? `Categoria catastale: ${im.categoria}` : "", (p.fatti || []).length ? "Fatti: " + p.fatti.slice(-15).map((x) => x.t).join("; ") : "", p.note ? "Note: " + p.note.slice(0, 1500) : "", (p.decisioni || []).length ? "Decisioni: " + p.decisioni.slice(-6).map((x) => x.t).join("; ") : ""].filter(Boolean).join("\n"), pid);
      st(`⏳ Il tecnico sta compilando ${campi.length} caselle…`);
      const r = await rispondi(`MODULO: ${d.nome}\n\nCASELLE DEL PDF (nome | tipo | opzioni):\n${elenco}\n\nDATI DISPONIBILI (segnaposto):\n${dati}\n\nLA PRATICA:\n${caso}`, { leggero: false, senzaStoria: true, lungo: true, sistema: `Sei il tecnico di uno studio in provincia di Caserta e compili un modulo ufficiale (edilizia, catasto, antincendio, fisco) con i dati della pratica. Per ogni casella che sai riempire con certezza scegli: per le caselle di TESTO il segnaposto giusto tra quelli disponibili (es. {{CLIENTE.NOME}}, {{IMMOBILE.INDIRIZZO}}, {{TECNICO.ALBO}}) oppure un testo breve tratto dalla pratica (descrizione dell'intervento, riferimenti normativi, date note); per le SPUNTE true solo se dalla pratica risulta vero (es. il tipo di intervento, il titolo del dichiarante, il tecnico incaricato); per SCELTA e MENU una delle opzioni scritta identica. Non scrivere mai nomi, codici fiscali o indirizzi veri: usa solo i segnaposto. Lascia fuori le caselle che non sai o che deve decidere il tecnico (asseverazioni, firme, importi non noti). Rispondi SOLO con JSON valido: {"campi":{"nome casella":"valore" | true},"da_fare":["max 6 cose da completare o verificare a mano, in italiano semplice"]}` });
      const j = jsonOk(r.testo), V = j.campi || {}; let n = 0;
      const lat = (t) => String(t).normalize("NFC").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/[^\x20-\x7e\xa0-\xff\n]/g, "");
      for (const x of campi) {
        if (!(x.n in V)) continue; const v = V[x.n];
        try {
          if (x.t === "spunta") { if (v === true || /^(true|s[iì]|x)$/i.test(String(v))) { x.f.check(); n++; } }
          else if (x.t === "scelta" || x.t === "menu") { const o = (x.f.getOptions() || []).find((y) => y.toLowerCase() === String(v).toLowerCase()); if (o) { x.f.select(o); n++; } }
          else { const t = compila(String(v), pid); if (t && !/\[[^\]]{3,}\]/.test(t)) { const ml = x.f.getMaxLength && x.f.getMaxLength(); x.f.setText(lat(ml ? t.slice(0, ml) : t)); n++; } }
        } catch (e) {}
      }
      try { form.updateFieldAppearances(await pdf.embedFont(L.StandardFonts.Helvetica)); } catch (e) {}
      const blob = new Blob([await pdf.save()], { type: "application/pdf" }), nome = d.nome.replace(/\.pdf$/i, "") + " - compilato.pdf";
      await addDoc({ id: nuovoId(), pid, nome, mime: "application/pdf", size: blob.size, blob, creato: Date.now(), escluso: true, cat: d.cat || "Corrispondenza ed enti", compilato: { da: d.id, n, tot: campi.length, mod: r.modello } });
      await caricaDocs(pid);
      st(`✅ Compilate ${n} caselle su ${campi.length}: trovi «${nome}» qui nel Faldone. ${(j.da_fare || []).length ? "Da completare a mano: " + j.da_fare.slice(0, 6).join("; ") + "." : ""} Controllalo sempre prima di firmarlo.`);
    } catch (e) { st("❌ Non sono riuscito a compilarlo: " + (/JSON/.test(e.message) ? "l'IA ha risposto in modo confuso, riprova" : e.message === "ANNULLATO" ? "annullato" : e.message)); }
  }
  function caricaPdfLib() { return window.PDFLib ? Promise.resolve(window.PDFLib) : new Promise((ok, ko) => { const sc = document.createElement("script"); sc.src = "vendor/pdflib/pdf-lib.min.js"; sc.onload = () => ok(window.PDFLib); sc.onerror = () => ko(new Error("pdf-lib")); document.head.appendChild(sc); }); }
  const WINANSI = new Set([0x20ac, 0x201a, 0x192, 0x201e, 0x2026, 0x2020, 0x2021, 0x2c6, 0x2030, 0x160, 0x2039, 0x152, 0x17d, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x2dc, 0x2122, 0x161, 0x203a, 0x153, 0x17e, 0x178]);
  const pulisciWA = (t) => [...String(t || "")].map((ch) => { const c = ch.codePointAt(0); return c === 9 ? " " : (c >= 32 && c < 127) || (c >= 160 && c <= 255) || WINANSI.has(c) ? ch : c === 0x2192 ? "->" : ""; }).join("");
  async function fotoLeggera(blob, max, q) { const u = URL.createObjectURL(blob), im = new Image(); im.src = u; await im.decode(); const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); return { bytes: new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, "image/jpeg", q))).arrayBuffer()), w: c.width, h: c.height }; }
  async function testoInPdf(L, doc, testo, titolo) {
    const { StandardFonts, rgb } = L, fN = await doc.embedFont(StandardFonts.Helvetica), fB = await doc.embedFont(StandardFonts.HelveticaBold), st = get("ass_stile", null) || {};
    const W = 595.28, H = 841.89, M = 56; let pg, y;
    const nuova = () => { pg = doc.addPage([W, H]); y = H - M; if (st.nome) { pg.drawText(pulisciWA(st.nome), { x: M, y: H - 34, size: 9, font: fB, color: rgb(0.12, 0.25, 0.69) }); pg.drawLine({ start: { x: M, y: H - 40 }, end: { x: W - M, y: H - 40 }, thickness: 0.6, color: rgb(0.12, 0.25, 0.69) }); } };
    const riga = (t, f, sz, rientro = 0) => { const parole = pulisciWA(t).split(/\s+/); let cur = ""; const out = []; parole.forEach((w) => { const prova = cur ? cur + " " + w : w; if (f.widthOfTextAtSize(prova, sz) > W - 2 * M - rientro && cur) { out.push(cur); cur = w; } else cur = prova; }); if (cur) out.push(cur); out.forEach((r) => { if (y < M + sz) nuova(); pg.drawText(r, { x: M + rientro, y, size: sz, font: f }); y -= sz * 1.35; }); };
    nuova();
    mdBlocchi(testo).forEach((b) => { if (b.titolo) { riga(b.titolo, fB, 14); y -= 6; } else if (b.h) { y -= 4; riga(b.h, fB, 12); } else if (b.tab) { b.tab.forEach((r, k) => riga(r.join("  |  "), k ? fN : fB, 9.5)); y -= 4; } else if (b.p != null) { const t = String(b.p).replace(/\*\*/g, ""), el = /^[-•*]\s+/.test(t); riga(el ? "• " + t.replace(/^[-•*]\s+/, "") : t, fN, 10.5, el ? 10 : 0); y -= 2; } });
    if (titolo) doc.setTitle(pulisciWA(titolo));
  }
  async function pdfDi(L, voce, forza) {
    const doc = await L.PDFDocument.create();
    if (voce.tipo === "m") await testoInPdf(L, doc, compila(voce.m.t, A.aperta, voce.m.mid), voce.nome);
    else if (/pdf/.test(voce.d.mime)) { const src = await L.PDFDocument.load(new Uint8Array(await voce.d.blob.arrayBuffer()), { ignoreEncryption: true }); (await doc.copyPages(src, src.getPageIndices())).forEach((pp) => doc.addPage(pp)); }
    else { const f = await fotoLeggera(voce.d.blob, forza ? 1200 : 1600, forza ? 0.55 : 0.75), im = await doc.embedJpg(f.bytes), W = 595.28, H = 841.89, k = Math.min((W - 60) / f.w, (H - 80) / f.h), pg = doc.addPage([W, H]); pg.drawImage(im, { x: (W - f.w * k) / 2, y: (H - f.h * k) / 2, width: f.w * k, height: f.h * k }); }
    return doc;
  }
  function vociPortale(p) { const P = prodotti(p.id).map((x) => ({ k: "m:" + x.i, tipo: "m", m: x.m, nome: titoloDoc(x.m).replace(/^\S+\s/, "") })), D = (A.docs[p.id] || []).filter((d) => /pdf|^image\//.test(d.mime)).map((d) => ({ k: "d:" + d.id, tipo: "d", d, nome: d.nome.replace(/\.[a-z0-9]+$/i, "") })); return [...P, ...D]; }
  async function creaPdfPortale() {
    const p = pratica(A.aperta); if (!p) return; const tutte = vociPortale(p), sel = (A.pdfSel || []).map((k) => tutte.find((v) => v.k === k)).filter(Boolean);
    if (!sel.length) { A.errore = "Scegli almeno un documento."; aggiorna(); return; }
    const lim = (+A.pdfLim || 0) * 1048576, unico = A.pdfModo !== "separati"; A.pdfStato = "Preparo i PDF…"; A.errore = ""; aggiorna();
    try {
      const L = await caricaPdfLib(), oggi = new Date().toISOString().slice(0, 10), nf = (k, v) => `${String(k + 1).padStart(2, "0")}_${nomeFile(v.nome).replace(/\s+/g, "_")}.pdf`;
      const costruisci = async (forza) => { if (unico) { const tot = await L.PDFDocument.create(); for (const v of sel) { A.pdfStato = `Aggiungo: ${v.nome}…`; aggiorna(); const d = await pdfDi(L, v, forza); (await tot.copyPages(d, d.getPageIndices())).forEach((pp) => tot.addPage(pp)); } tot.setTitle(pulisciWA(p.titolo)); return [{ nome: `Per il portale - ${nomeFile(p.titolo)} - ${oggi}.pdf`, dati: await tot.save() }]; }
        const out = []; for (let k = 0; k < sel.length; k++) { A.pdfStato = `Preparo: ${sel[k].nome}…`; aggiorna(); out.push({ nome: nf(k, sel[k]), dati: await (await pdfDi(L, sel[k], forza)).save() }); } return out; };
      let F = await costruisci(false), peso = F.reduce((s2, f) => s2 + f.dati.length, 0), alleggerito = false;
      if (lim && (unico ? peso : Math.max(...F.map((f) => f.dati.length))) > lim) { A.pdfStato = "Troppo pesante: alleggerisco le foto…"; aggiorna(); F = await costruisci(true); peso = F.reduce((s2, f) => s2 + f.dati.length, 0); alleggerito = true; }
      const blob = unico ? new Blob([F[0].dati], { type: "application/pdf" }) : zipStore(F, "application/zip"), nome = unico ? F[0].nome : `Per il portale - ${nomeFile(p.titolo)} - ${oggi}.zip`;
      if (unico) await addDoc({ id: nuovoId(), pid: p.id, nome, mime: "application/pdf", size: blob.size, blob, creato: Date.now(), escluso: true, cat: "Corrispondenza ed enti" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      const max = Math.max(...F.map((f) => f.dati.length));
      A.pdfStato = ""; A.pdfFatto = `✅ ${unico ? "PDF unico" : F.length + " file numerati (ZIP)"} · ${MB(unico ? peso : max)}${unico ? "" : " il più pesante"}${alleggerito ? " · foto alleggerite" : ""}${lim && (unico ? peso : max) > lim ? " · ⚠️ ancora sopra il limite: togli qualche documento o dividili" : ""}`;
      window.__ultimoPdf = { n: F.length, nomi: F.map((f) => f.nome), peso, alleggerito };
      caricaDocs(p.id);
    } catch (e) { A.pdfStato = ""; A.errore = "Non sono riuscito a creare il PDF" + (/encrypt|password/i.test(e.message) ? ": un PDF è protetto da password." : "."); aggiorna(); }
  }
  function pannelloPdf(p) {
    const V = vociPortale(p); if (!A.pdfSel) A.pdfSel = V.map((v) => v.k);
    const ord = [...A.pdfSel.map((k) => V.find((v) => v.k === k)).filter(Boolean), ...V.filter((v) => !A.pdfSel.includes(v.k))];
    return `<div class="ass-docs ass-fald"><div class="ass-fald-top"><button class="mini" data-ass-pdfchiudi>← Faldone</button><b>📎 PDF per il portale</b></div>
      <small class="ass-nota">Scegli i documenti e l'ordine. Le foto vengono alleggerite; i PDF restano come sono. Tutto sul telefono, gratis.</small>
      ${ord.map((v) => { const on = A.pdfSel.includes(v.k), pos = A.pdfSel.indexOf(v.k); return `<div class="ass-doc"><label class="ass-pdfv"><input type="checkbox" data-pdfv="${v.k}"${on ? " checked" : ""}> ${on ? `<b>${pos + 1}.</b> ` : ""}${v.tipo === "m" ? "📄" : /pdf/.test(v.d.mime) ? "📕" : "🖼️"} ${esc(v.nome)}</label>${on ? `<span class="ass-fbtn"><button class="mini" data-pdfsu="${v.k}" aria-label="Su">↑</button><button class="mini" data-pdfgiu="${v.k}" aria-label="Giù">↓</button></span>` : ""}</div>`; }).join("") || `<p class="ass-nota">Nel faldone non ci sono ancora PDF, foto o elaborati.</p>`}
      <label class="ass-campo"><small>Come</small><select id="ass-pdfmodo"><option value="unico"${A.pdfModo !== "separati" ? " selected" : ""}>Un solo PDF</option><option value="separati"${A.pdfModo === "separati" ? " selected" : ""}>File separati numerati (01_, 02_…) in uno ZIP</option></select></label>
      <label class="ass-campo"><small>Limite del portale</small><select id="ass-pdflim">${[["0", "Nessun limite"], ["2", "2 MB"], ["5", "5 MB"], ["10", "10 MB"], ["20", "20 MB"]].map(([v, l]) => `<option value="${v}"${String(A.pdfLim || "0") === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      ${A.pdfStato ? `<p class="ass-nota">⏳ ${esc(A.pdfStato)}</p>` : `<button class="pop-btn" data-ass-pdfvai>📎 Crea il PDF</button>`}${A.pdfFatto ? `<p class="ass-nota">${esc(A.pdfFatto)}</p>` : ""}</div>`;
  }
  function renderFaldone(p) {
    if (A.stileEd) return editorStile();
    if (A.pdfMix) return pannelloPdf(p);
    if (A.gate) return pannelloGate(p) + (A.vediDoc != null ? vistaDoc(p, A.vediDoc) : "");
    if (A.vediDoc != null) { const v = vistaDoc(p, A.vediDoc); if (v) return v; }
    const D = A.docs[p.id] || [], P = prodotti(p.id), C = checklistDoc(p), sw = softwareTeam(p), gruppi = {};
    D.forEach((d) => { (gruppi[catDa(d)] = gruppi[catDa(d)] || []).push(d); });
    const ic = (d) => /pdf/.test(d.mime) ? "📄" : /word/.test(d.mime) ? "📝" : /^image/.test(d.mime) ? "🖼️" : "🧰";
    const mancano = C.filter((c) => c.st === "manca");
    let h = `<div class="ass-docs ass-fald"><div class="ass-fald-top"><b>📁 Faldone</b><small>${D.length} caricat${D.length === 1 ? "o" : "i"} · ${P.length} preparat${P.length === 1 ? "o" : "i"}${C.length ? ` · ${mancano.length} manca${mancano.length === 1 ? "" : "no"}` : ""}</small>${D.length || P.length ? `<button class="mini" data-ass-zip>⬇️ Scarica tutto (ZIP)</button>` : ""}<button class="mini" data-ass-pdfmix>📎 PDF per il portale</button><button class="mini" data-ass-stile>🎨 ${get("ass_stile", null) ? "Carta intestata" : "Imposta la carta intestata"}</button></div>`;
    if (C.length) h += `<details class="ass-fsez" open><summary>📋 Cosa serve <small>${C.length - mancano.length}/${C.length}</small></summary>${C.map((c) => `<button class="ass-chk ass-chk-${c.st}" data-ass-chk="${esc(c.k)}">${c.st === "ok" ? "✅" : c.st === "studio" ? "📄" : "❌"} <span>${esc(c.t)}</span><small>${c.st === "ok" ? (c.man ? "c'è" : "trovato tra i caricati") : c.st === "studio" ? "lo prepara lo Studio" : "manca"}</small></button>`).join("")}
      ${mancano.length ? `<button class="mini ass-si" data-ass-chiedidoc>📨 Messaggio al cliente con ciò che manca</button>` : ""}<small class="ass-nota">Dalle guide dei documenti in corso. Tocca una voce per cambiarla: ❌ manca → ✅ c'è → 📄 lo prepara lo Studio.</small></details>`;
    h += bloccoObiettivo(p) + bloccoStrat(p) + bloccoCkn(p) + bloccoFunz(p) + bloccoCliente(p);
    h += bloccoParcella(p);
    h += `<details class="ass-fsez" open><summary>📥 Caricati da te <small>${D.length}</small></summary>${Object.keys(gruppi).sort((a, b) => CAT_DOC.indexOf(a) - CAT_DOC.indexOf(b)).map((g) => `<div class="ass-fgr"><small class="ass-fcat">${esc(g)}</small>${gruppi[g].map((d) => `<div class="ass-doc"><span>${ic(d)} ${esc(d.nome)} <small>${MB(d.size)}${d.sw ? " · " + esc(d.sw) : ""}${d.priv ? " · 🔒 solo telefono" : ""}${d.escluso && !d.priv ? " · non letto dall'IA" : ""}</small>
        <select class="ass-fsel" data-docat="${d.id}" aria-label="Categoria">${CAT_DOC.map((c) => `<option${c === catDa(d) ? " selected" : ""}>${c}</option>`).join("")}</select>${catDa(d) === "Da software" ? `<select class="ass-fsel" data-dosw="${d.id}" aria-label="Software"><option value="">Quale software?</option>${sw.map((x) => `<option${x.sw === d.sw ? " selected" : ""}>${esc(x.sw)}</option>`).join("")}</select>` : ""}</span>
        <span class="ass-fbtn">${/^image\/|pdf/.test(d.mime || "") || /\.(pdf|jpe?g|png|webp|gif)$/i.test(d.nome || "") ? `<button class="mini" data-vis-doc="${d.id}" aria-label="Apri e ingrandisci" title="Apri e ingrandisci">👁 Apri</button>` : ""}${/\.ifc$/i.test(d.nome || "") ? `<button class="mini ass-si" data-bim-doc="${d.id}" title="Apri il modello 3D">🧊 3D</button>` : ""}<button class="mini" data-ass-docget="${d.id}" aria-label="Scarica">⬇️</button>${/pdf/.test(d.mime) && !d.compilato && !d.firma ? `<button class="mini" data-ass-compila="${d.id}" title="Compila il modulo con i dati della pratica">📝</button>` : ""}${/^image\/|pdf/.test(d.mime) ? `<button class="mini" data-ass-dococr="${d.id}" title="Leggi i dati dalla foto">🔎</button>` : ""}<button class="mini" data-ass-docdel="${d.id}" aria-label="Rimuovi">✕</button></span></div>`).join("")}</div>`).join("") || `<p class="ass-nota">Nessun documento caricato.</p>`}
      <label class="mini ass-imp">＋ PDF o foto (li legge l'assistente)<input type="file" accept="application/pdf,image/*,.ifc" multiple id="ass-file" hidden></label>
      <button class="mini ass-imp" data-scanner="${p.id}">📷 Scansiona un foglio (angoli, raddrizza, PDF)</button>
      <label class="mini ass-imp">＋ File dai software (PriMus, TerMus, CAD, Excel, XML…)<input type="file" multiple id="ass-file-sw" hidden></label>
      <small class="ass-nota">PDF e foto vengono letti dall'assistente a ogni domanda (max 15 MB). I file dei software restano nel faldone e nello ZIP. 📝 accanto a un modulo PDF compilabile del Comune (CILA, SCIA, agibilità…) lo riempie con i dati della pratica.</small>${A.modStato && D.some((x) => x.id === A.modStato.id) ? `<p class="ass-nota ass-modstato">${esc(A.modStato.t)}</p>` : ""}</details>`;
    h += `<details class="ass-fsez" open><summary>📄 Preparati dallo Studio <small>${P.length}</small></summary>${A.coda.map((j, k) => j.pid === p.id ? `<div class="ass-doc ass-prod ass-incorso"><span><b>🕒 ${esc(j.titolo)}</b><small>in coda</small></span><button class="mini" data-ass-codax="${k}" aria-label="Togli dalla coda">✕</button></div>` : "").join("")}${A.attesa && A.inPratica === p.id && A.docInCorso ? `<div class="ass-doc ass-prod ass-incorso"><span><b>⏳ ${esc(A.docInCorso)}</b><small>${esc(A.passo || "in preparazione…")}</small></span></div>` : ""}${P.map((x) => { const fm = FIGURE.find((y) => y.id === x.m.fig) || {}; return `<div class="ass-doc ass-prod"><span><b>${esc(titoloDoc(x.m))}</b><small>${fm.ic || ""} ${esc(fm.nome || "")}${x.d ? " · " + dataB(x.d) : ""}${x.m.firmato ? " · ✍️ firmato da " + esc(x.m.firmato.chi.join(", ")) : ""}${superato(p, x.m) ? " · ⚠️ da aggiornare" : ""}</small>
        <select class="ass-fsel" data-docst="${x.i}" aria-label="Stato">${Object.entries(STATI_DOC).map(([k, v]) => `<option value="${k}"${(x.m.st || "bozza") === k ? " selected" : ""}>${v}</option>`).join("")}</select></span>
        <span class="ass-fbtn"><button class="mini" data-ass-apridoc="${x.i}" aria-label="Apri">👁</button><button class="mini" data-ass-word="${x.i}" aria-label="Scarica Word">⬇️</button><button class="mini" data-ass-pdfdoc="${x.i}" aria-label="Scarica PDF">📄</button><button class="mini" data-ass-pesce="${x.i}" title="Revisione a mente fresca">🐟</button><button class="mini" data-ass-fdoc="${x.i}" title="Fai firmare col dito">✍️</button>${superato(p, x.m) && (x.m.mid || x.m.az || x.m.sw) ? `<button class="mini" data-ass-rigen="${x.i}" title="Rigenera">🔄</button>` : ""}</span></div>`; }).join("") || `<p class="ass-nota">Ancora nessuno. Li prepari da 🧾 Modelli, con gli strumenti o qui sotto con i software.</p>`}</details>`;
    h += `<details class="ass-fsez"${P.length ? "" : " open"}><summary>🧰 Prepara come con i software dello Studio</summary>
      <label class="ass-campo"><small>Software</small><select id="ass-swsel">${squadra(p).map((id) => { const f = FIGURE.find((y) => y.id === id); return `<optgroup label="${esc(f.ic + " " + f.nome)}">${sw.filter((x) => x.fig === id).map((x) => `<option value="${esc(x.fig + "|" + x.sw)}">${esc(x.sw)}</option>`).join("")}</optgroup>`; }).join("")}</select></label>
      <label class="ass-campo"><small>Cosa ti serve</small><input id="ass-swcosa" type="text" placeholder="es. computo dei lavori del bagno, POS del cantiere, legge 10" autocomplete="off"></label>
      <button class="pop-btn" data-ass-swvai>🧰 Prepara l'elaborato</button>
      <small class="ass-nota">Ogni professionista prepara l'elaborato con la struttura del suo software (sezioni, tabelle, voci da importare) e ti dice cosa completare nel programma: quello ufficiale va generato e firmato con il software originale. Per altri software chiama il collega dalla chat.</small></details></div>`;
    return h;
  }

  // ---------- 📊 contatore delle richieste gratuite (solo sul telefono) ----------
  const oggiK = () => new Date().toISOString().slice(0, 10);
  const fornitore = (m) => /:free$|^openrouter\//.test(m) ? "OpenRouter" : /gemini|gemma/.test(m) ? "Google" : "Groq";
  // conteggio per IA (Google, OpenRouter, Groq): richieste, token, «limite raggiunto»; oggi e questo mese
  const LIMITI = { ...Object.fromEntries(EXTRA.map((x) => [x.nome, x.lim])), OmniRoute: "somma dei piani gratuiti collegati nel suo pannello", Cloudflare: "circa 100 risposte al giorno (10.000 neuroni), dentro il tuo Worker", Google: "dipende dal modello (circa 20 al giorno sui Flash)", OpenRouter: "50 al giorno (1000 dopo la ricarica di 10 $)", Groq: "circa 1000 al giorno per modello", SambaNova: "circa 20 al giorno per modello", Cohere: "circa 1000 al mese", "Z.ai": "modelli Flash gratuiti (limite per minuto)", Tavily: "1000 ricerche web al mese", Jina: "10 milioni di token gratis all'iscrizione" };
  const ICONA = { ...Object.fromEntries(EXTRA.map((x) => [x.nome, x.ic])), OmniRoute: "🔀", Cloudflare: "☁️", Google: "🔵", OpenRouter: "🟣", Groq: "🟠", SambaNova: "🟢", Cohere: "🟤", "Z.ai": "⚫", Tavily: "🌐", Exa: "🧭", Firecrawl: "🔥", Jina: "🔎" };
  function contaUso(modello, stato, tok, forn) {
    const fo = forn || fornitore(modello), tk = +tok || 0;
    const u = get("ass_uso", {}); if (u.g !== oggiK()) { u.g = oggiK(); u.n = 0; u.m = {}; u.q = 0; u.qa = null; u.qf = {}; u.f = {}; u.mt = {}; u.t = 0; }
    u.f = u.f || {}; u.mt = u.mt || {}; const f = (u.f[fo] = u.f[fo] || { n: 0, t: 0, q: 0 });
    u.n++; f.n++; u.t = (u.t || 0) + tk; f.t += tk; u.m[modello] = (u.m[modello] || 0) + 1; u.mt[modello] = (u.mt[modello] || 0) + tk;
    if (stato === 429) { u.q++; f.q++; u.qa = Date.now(); u.qf = u.qf || {}; u.qf[fo] = (u.qf[fo] || 0) + 1; }
    put("ass_uso", u);
    if (window.Registro && stato !== 429) Registro.annota("ia", `Domanda a ${fo} (${modello})${stato && stato !== 200 ? ", esito " + stato : ""}`);
    const mk = oggiK().slice(0, 7), ms = get("ass_uso_mese", {}); if (ms.k !== mk) { ms.k = mk; ms.f = {}; }
    const fm = (ms.f[fo] = ms.f[fo] || { n: 0, t: 0 }); fm.n++; fm.t += tk; put("ass_uso_mese", ms);
    const st = storiaUso(), g = (st[oggiK()] = st[oggiK()] || {}), x = (g[fo] = g[fo] || [0, 0]); x[0]++; x[1] += tk;
    const ks = Object.keys(st).sort(); while (ks.length > 100) delete st[ks.shift()];
    put("ass_uso_storia", st);
  }
  // storico giornaliero per IA: { "2026-12-05": { OpenRouter: [richieste, token] } }, 100 giorni
  function storiaUso() {
    const st = get("ass_uso_storia", null); if (st) return st;
    const u = get("ass_uso", {}), s0 = {}; // primo avvio: parte dai conteggi di oggi già fatti
    if (u.g && u.f) s0[u.g] = Object.fromEntries(Object.entries(u.f).map(([k, v]) => [k, [v.n || 0, v.t || 0]]));
    return s0;
  }
  function somma(st, da, a) { const r = {}; for (const [d, g] of Object.entries(st)) if (d >= da && d <= a) for (const [fo, [n, t]] of Object.entries(g)) { const x = (r[fo] = r[fo] || [0, 0]); x[0] += n; x[1] += t; } return r; }
  const giornoK = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  function inizioSettimana() { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return giornoK(d); }
  const usoOggi = () => { const u = get("ass_uso", {}); return u.g === oggiK() ? u : { n: 0, m: {}, q: 0, f: {}, mt: {}, t: 0 }; };
  const nTok = (t) => !t ? "—" : t >= 1e6 ? (t / 1e6).toLocaleString("it-IT", { maximumFractionDigits: 1 }) + " mln" : t >= 1000 ? Math.round(t / 1000).toLocaleString("it-IT") + " mila" : String(t);
  function chipUso() {
    const u = usoOggi();
    return `<button class="mini ass-uso-b${u.q ? " ass-uso-warn" : ""}${A.uso ? " on" : ""}" data-ass-uso aria-label="Consumi delle IA di oggi: ${u.n} richieste${u.q ? ", limite raggiunto" : ""}">${u.q ? "⚠️" : "📊"} ${u.n}</button>`;
  }
  // 🏆 voti delle IA (giro che impara) e testo risparmiato dalle richieste più corte
  function affidabilita() {
    const V = get("ass_voti", {}), nomi = { openrouter: "OpenRouter", groq: "Groq", sambanova: "SambaNova", zai: "Z.ai", cohere: "Cohere", omniroute: "OmniRoute", ...Object.fromEntries(EXTRA.map((x) => [x.id, x.nome])) };
    const R = Object.keys(V).filter((id) => nomi[id]).map((id) => { const L = V[id].filter((x) => Date.now() - x[2] < 7 * 864e5), ok = L.filter((x) => x[0]); return [id, L.length, ok.length, ok.length ? ok.reduce((a, x) => a + x[1], 0) / ok.length : 0]; })
      .filter((r) => r[1]).sort((a, b) => punteggio(b[0]) - punteggio(a[0]));
    const r = get("ass_corto_ris", {}), oggiR = r.g === new Date().toISOString().slice(0, 10) ? r.c : 0, imp = get("ass_impara", true), corto = get("ass_corto", true) !== false;
    return `<div class="ass-probl ass-voti"><b>🏆 Chi risponde meglio (ultimi 7 giorni)</b>${R.length ? R.map(([id, n, ok, ms]) => `<div class="ass-comp"><span>${ICONA[nomi[id]] || "•"} ${esc(nomi[id])}</span><span>${ok} su ${n} riuscite${ok ? " · " + (ms / 1000).toFixed(1).replace(".", ",") + " s" : ""}</span></div>`).join("") : '<small class="ass-nota">Ancora nessun dato: si riempie da solo man mano che le IA rispondono.</small>'}
      <small class="ass-nota">${imp ? "Il giro impara da questi voti: dopo OpenRouter prova prima le IA più affidabili e veloci del momento. I lavori leggeri (giardiniere, traduzioni, scelta dei colleghi) non usano OpenRouter, così le sue richieste restano per pareri e vantaggi." : "Il giro segue l'ordine fisso."}</small>
      <div class="ass-vbtn"><button class="chip${imp ? " on" : ""}" data-ass-imparagiro>🧠 Giro che impara: ${imp ? "sì" : "no"}</button><button class="chip${corto ? " on" : ""}" data-ass-corto>✂️ Richieste più corte: ${corto ? "sì" : "no"}</button></div>
      ${r.tot ? `<small class="ass-nota">✂️ Testo tolto dalle richieste: oggi circa ${nTok(Math.round(oggiR / 4))} token, in tutto ${nTok(Math.round(r.tot / 4))}. Meno testo vuol dire che le richieste gratuite durano di più.</small>` : ""}</div>`;
  }
  function pannelloUso() {
    const u = usoOggi(), ms = get("ass_uso_mese", {}), mese = ms.k === oggiK().slice(0, 7) ? ms.f || {} : {};
    const chiave = { ...Object.fromEntries(EXTRA.map((x) => [x.nome, usaExtra(x)])), OmniRoute: omniURL(), Google: get(K.key, ""), OpenRouter: get(K.okey, ""), Groq: get(K.gkey, ""), SambaNova: get(K.skey, ""), Cohere: get(K.ckey, ""), "Z.ai": get(K.zkey, ""), Tavily: get(K.tkey, ""), Exa: get(K.xkey, ""), Firecrawl: get(K.fkey, ""), Jina: get(K.jkey, "") };
    const st = storiaUso(), oggi = oggiK(), sett = somma(st, inizioSettimana(), oggi), mStor = somma(st, oggi.slice(0, 7) + "-01", oggi);
    const cella = (x) => `<span><b>${x[0]}</b><small>${nTok(x[1])} tok</small></span>`;
    const forn = [...(omniURL() ? ["OmniRoute"] : []), "OpenRouter", "Kilo", "Requesty", "NVIDIA", "Pollinations", "CLōD", "Vaaya", "SEA-LION", "Cloudflare", "Groq", "Z.ai", "Cohere", "Tavily", "Exa", "Firecrawl", "Jina", "Google"];
    const righe = `<div class="ass-usot"><div class="ass-usoh"><span></span><span>Oggi</span><span>Settimana</span><span>Mese</span></div>` + forn.map((fo) => { const f = (u.f || {})[fo] || { n: 0, t: 0, q: 0 }, m = mese[fo] || { n: 0, t: 0 }, w = sett[fo] || [0, 0], mm = mStor[fo] || [0, 0];
      const mx = [Math.max(m.n, mm[0]), Math.max(m.t, mm[1])];
      return `<div class="ass-usor"><span><b>${ICONA[fo]} ${fo}</b>${chiave[fo] ? "" : `<small class="ass-manca">${fo === "OmniRoute" ? "non impostato" : "senza chiave"}</small>`}${f.q ? `<small class="ass-uso-warn">⚠️ limite ${f.q}×</small>` : ""}</span>${cella([f.n, f.t])}${cella([Math.max(w[0], f.n), Math.max(w[1], f.t)])}${cella(mx)}</div>`; }).join("") + `</div>
      <details><summary>Limiti gratuiti di ogni IA</summary>${forn.map((fo) => `<div class="ass-comp"><span>${ICONA[fo]} ${fo}</span><span>${LIMITI[fo]}</span></div>`).join("")}</details>`;
    const giorni = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = giornoK(d), g = st[k] || {}; giorni.push([d.toLocaleDateString("it-IT", { weekday: "short", day: "numeric" }), Object.values(g).reduce((a, x) => a + x[0], 0), g]); }
    const max = Math.max(1, ...giorni.map((g) => g[1]));
    const andamento = `<div class="ass-usog"><b>Ultimi 7 giorni</b>${giorni.map(([n, tot, g]) => `<div class="ass-usob"><span>${n}</span><span class="ass-usobar">${forn.map((fo) => (g[fo] || [0])[0] ? `<i style="width:${((g[fo][0] / max) * 100).toFixed(1)}%" class="u-${fo.toLowerCase()}" title="${fo}: ${g[fo][0]}"></i>` : "").join("")}</span><span>${tot}</span></div>`).join("")}<small class="ass-nota">${forn.map((fo) => `<i class="u-dot u-${fo.toLowerCase()}"></i>${fo}`).join(" ")}</small></div>`;
    const attive = forn.filter((fo) => !["Google", "Tavily", "Jina"].includes(fo) && chiave[fo]);
    const ordine = `<p class="ass-nota">🔁 Ordine: ${get("ass_ordine", "riserve") === "riserve" ? `prima le gratuite (${attive.join(" → ") || "nessuna chiave di riserva"}), <b>Google per ultima</b>, anche nei lavori con ricerca web: ${haCercaWeb() ? "l'app cerca prima sul web gratis (Tavily, Jina) e passa le fonti alle IA gratuite" : "⚠️ per ora senza chiave Tavily o Jina quei lavori vanno a Google: mettile nel pannello 🔑"}. Solo le domande con documenti allegati vanno subito a Google, perché solo lei sa leggerli.` : "prima Google, le altre quando Google finisce (lo cambi nel pannello 🔑)."}</p>`;
    const mod = Object.entries(u.m || {}).sort((a, b) => b[1] - a[1]);
    return `<div class="ass-docs ass-usobox"><b>📊 Consumi delle IA</b><button class="mini ass-usox" data-ass-uso aria-label="Chiudi">✕</button>
      <p>Oggi <b>${u.n}</b> richieste e <b>${nTok(u.t)}</b> token da questo telefono.${u.q ? ` <b>⚠️ ${u.q} volte un'IA ha risposto «limite raggiunto»</b> (l'ultima alle ${new Date(u.qa).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}): l'app passa da sola al modello successivo e all'IA seguente.` : ""}</p>
      ${ordine}${righe}${andamento}${affidabilita()}
      ${(() => { const P = get("ass_problemi", []).filter((x) => Date.now() - x.d < 7 * 864e5); return `<div class="ass-probl"><b>⚠️ Lavori automatici non riusciti</b>${P.length ? P.slice(0, 8).map((x) => `<div class="ass-comp"><span>${esc(x.dove)}</span><span><small>${new Date(x.d).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · ${esc(x.msg)}</small>${window.Regia ? (() => { const g = window.Regia.diagnosi(x.msg); return `<small class="ass-nota">🩺 ${esc(g.causa)} ${esc(g.rimedio)}</small>`; })() : ""}</span></div>`).join("") + `<button class="mini" data-ass-problx>Ho visto, svuota</button>` : `<p class="ass-nota">Nessun problema negli ultimi 7 giorni: avvisi, vantaggi, giardiniere e studio quotidiano sono andati a buon fine.</p>`}</div>`; })()}
      <button class="chip${get("ass_doppio", true) ? " on" : ""}" data-ass-doppio title="Una seconda IA, diversa dalla prima, ricontrolla avvisi e vantaggi prima che arrivino a te (1 richiesta in più per ogni avviso)">🔍 Doppio controllo automatico: ${get("ass_doppio", true) ? "sì" : "no"}</button>
      <button class="chip${get("ass_strati", true) ? " on" : ""}" data-ass-strati title="Nelle pratiche lunghe i messaggi vecchi diventano riassunti brevi e l'app ritrova da sola i passaggi vecchi che servono: i tecnici non dimenticano l'inizio e si consuma meno (1 richiesta leggera ogni 20 messaggi)">🧱 Memoria a strati: ${get("ass_strati", true) ? "sì" : "no"}</button>
      <button class="chip${get("ass_parere", true) ? " on" : ""}" data-ass-parere title="Le risposte in chat con norme, importi o scadenze, e i documenti, le ricontrolla da sola un'altra IA (1 richiesta in più per risposta)">🔍 Secondo parere in chat: ${get("ass_parere", true) ? "sì" : "no"}</button>
      ${consumiPerTecnico()}
      ${mod.length ? `<details><summary>Per modello (oggi)</summary>${mod.map(([m, n]) => `<div class="ass-comp"><span>${esc(m.replace(/:free$/, ""))}</span><span>${n} · ${nTok((u.mt || {})[m])} token</span></div>`).join("")}</details>` : ""}
      ${(() => { let n = 0; try { for (const k of Object.keys(localStorage)) n += (localStorage.getItem(k) || "").length + k.length; } catch (e) {} const mb = n * 2 / 1048576, pc = Math.min(100, Math.round(mb / 5 * 100)); return `<p>💾 Memoria dell'app sul telefono: circa ${mb.toFixed(1)} MB su 5 (${pc}%)${pc >= 70 ? " — <b>quasi piena: fai la copia di sicurezza e archivia le pratiche chiuse</b>" : ""}. I documenti e le foto del Faldone stanno a parte e non contano qui.</p>`; })()}
      <small class="ass-nota">Token = pezzetti di testo letti e scritti dall'IA (domanda, documenti della pratica e risposta). Sui piani gratuiti conta soprattutto il numero di richieste. Consumano di più: 🤝 riunione (3-6 richieste), colloquio, scaletta + documento (2), 🐟 revisione a più occhi (1 per revisore). La settimana parte dal lunedì, il mese dal primo del mese. I conteggi sono di questo telefono.</small></div>`;
  }
  return { STATI_DOC, catDa, titoloDoc, prodotti, checklistDoc, contaFaldone, istrFaldone, swPrompt, nomeFile, zipFaldone, cardDoc, anteprimaStile, compilaModulo, caricaPdfLib, pulisciWA, testoInPdf, creaPdfPortale, renderFaldone, LIMITI, ICONA, contaUso, usoOggi, chipUso, pannelloUso };
};
