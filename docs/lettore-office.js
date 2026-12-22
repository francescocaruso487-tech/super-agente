/* 📄 Lettore di documenti d'ufficio (v400). La Biblioteca legge già PDF e testo; qui entrano anche Word (.docx), PowerPoint (.pptx),
   Excel (.xlsx, .xls, .ods), OpenDocument (.odt, .odp), RTF ed EPUB. Tutto sul telefono, senza librerie nuove: i file .docx/.pptx/.odt/.epub
   sono archivi zip (si apre con il lettore zip del backup) e l'Excel si legge con SheetJS già presente in vendor/. Ogni «pagina» è un pezzo di
   testo: una diapositiva per il PowerPoint, un foglio per l'Excel, circa 3000 caratteri per gli altri, così la Biblioteca può citare dove l'ha trovato.
   Inoltre `scheda()` compila da sola titolo, ente e data di un documento dalla prima pagina, senza IA. */
(() => {
  const EST = /\.(docx|pptx|xlsx|xls|ods|odt|odp|rtf|epub)$/i;
  const XLSX_URL = "vendor/xlsx-0.20.3/xlsx.full.min.js";
  const ENT = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'", "&#39;": "'", "&nbsp;": " " };
  const dec = (s) => String(s).replace(/&(amp|lt|gt|quot|apos|nbsp|#39);/g, (m) => ENT[m] || m).replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16)));
  const pulisci = (s) => dec(String(s).replace(/<[^>]+>/g, "")).replace(/[ \t]+/g, " ").replace(/\n[ \t]+/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  // spezza in pagine di circa 3000 caratteri senza tagliare le righe
  function aPagine(t, n = 3000) { const out = []; let cur = ""; String(t).split("\n").forEach((r) => { if ((cur + "\n" + r).length > n && cur) { out.push(cur); cur = r; } else cur = cur ? cur + "\n" + r : r; }); if (cur.trim()) out.push(cur); return out; }

  const docxTesto = (x) => pulisci(x.replace(/<\/w:p><\/w:tc>/g, "</w:tc>").replace(/<w:tab\/>/g, "\t").replace(/<w:br[^>]*\/>/g, "\n").replace(/<\/w:tc>/g, " | ").replace(/<\/w:tr>/g, "\n").replace(/<\/w:p>/g, "\n"));
  const pptxTesto = (x) => pulisci(x.replace(/<\/a:p>/g, "\n"));
  const odfTesto = (x) => pulisci(x.replace(/<text:tab\/>/g, "\t").replace(/<text:line-break\/>/g, "\n").replace(/<\/table:table-cell>/g, " | ").replace(/<\/(text:p|text:h|table:table-row)>/g, "\n"));
  const num = (n) => +(/(\d+)\.xml$/.exec(n) || [0, 0])[1];

  // RTF: toglie i comandi e le parti che non sono testo (tabelle dei caratteri, colori, immagini), tiene accenti e a capo
  function rtfTesto(r) {
    let out = "", skip = 0; const pila = []; let i = 0;
    const SALTA = /^(fonttbl|colortbl|stylesheet|info|pict|header|footer|\*|generator|themedata|datastore)/;
    while (i < r.length) {
      const c = r[i];
      if (c === "{") { pila.push(skip); i++; if (r[i] === "\\" && SALTA.test(r.slice(i + 1, i + 14))) skip++; else if (r.slice(i, i + 2) === "\\*") skip++; continue; }
      if (c === "}") { skip = pila.pop() || 0; i++; continue; }
      if (c === "\\") {
        const n = r[i + 1];
        if (n === "'") { if (!skip) out += String.fromCharCode(parseInt(r.slice(i + 2, i + 4), 16)); i += 4; continue; }
        if ("\\{}".includes(n)) { if (!skip) out += n; i += 2; continue; }
        const m = /^\\([a-z]+)(-?\d+)? ?/i.exec(r.slice(i, i + 30)); if (!m) { i++; continue; }
        if (!skip) { if (m[1] === "par" || m[1] === "line" || m[1] === "row") out += "\n"; else if (m[1] === "tab" || m[1] === "cell") out += m[1] === "tab" ? "\t" : " | "; else if (m[1] === "u" && m[2]) { out += String.fromCharCode(+m[2] < 0 ? +m[2] + 65536 : +m[2]); i += m[0].length; if (r[i] === "?") i++; continue; } }
        i += m[0].length; continue;
      }
      if (!skip && c !== "\r" && c !== "\n") out += c; i++;
    }
    return out.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  }
  let XL = null;
  const caricaXlsx = () => window.XLSX ? Promise.resolve(window.XLSX) : XL || (XL = new Promise((ok, no) => { const s = document.createElement("script"); s.src = XLSX_URL; s.onload = () => ok(window.XLSX); s.onerror = () => { XL = null; no(new Error("non riesco a caricare il lettore Excel")); }; document.head.appendChild(s); }));

  const sa = (f) => !!f && EST.test(f.name || "");
  async function leggi(file, stato) {
    const e = (EST.exec(file.name) || [])[1].toLowerCase(), st = (m) => { try { stato && stato(m); } catch (x) { /* solo un messaggio */ } };
    st("Apro il documento…");
    if (e === "rtf") return aPagine(rtfTesto(await file.text()));
    if (e === "xlsx" || e === "xls" || e === "ods") {
      const X = await caricaXlsx(), wb = X.read(new Uint8Array(await file.arrayBuffer()), { type: "array" });
      return wb.SheetNames.map((n) => `Foglio ${n}\n` + X.utils.sheet_to_csv(wb.Sheets[n], { FS: " | ", blankrows: false })).filter((t) => t.length > 30);
    }
    if (!window.Backup || !window.Backup.leggiZip) throw new Error("il lettore di archivi non è pronto: riprova tra un attimo");
    const z = await window.Backup.leggiZip(file);
    if (e === "docx") return aPagine(docxTesto((await z.testo("word/document.xml")) || ""));
    if (e === "pptx") { const S = z.nomi.filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => num(a) - num(b)), P = []; for (const n of S) P.push(pptxTesto(await z.testo(n))); return P.filter((t) => t.length > 5); }
    if (e === "odt" || e === "odp") { const x = (await z.testo("content.xml")) || ""; if (e === "odp") return x.split(/<draw:page /).slice(1).map(odfTesto).filter((t) => t.length > 5); return aPagine(odfTesto(x)); }
    if (e === "epub") { const S = z.nomi.filter((n) => /\.(xhtml|html|htm)$/i.test(n)).sort(), P = []; for (const n of S) P.push(pulisci(((await z.testo(n)) || "").replace(/<(script|style)[\s\S]*?<\/\1>/gi, "").replace(/<\/(p|div|h\d|li|tr)>/gi, "\n"))); return aPagine(P.filter(Boolean).join("\n")); }
    throw new Error("formato non gestito");
  }

  // scheda del documento dalla prima pagina: titolo, ente e data (senza IA; se non trova niente lascia vuoto)
  const MESI = "gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre".split(" ");
  function scheda(testo, nome) {
    const t = String(testo || "").slice(0, 2500), righe = t.split(/\n+/).map((r) => r.trim()).filter((r) => r.length > 6 && !/^(pagina|page)\s*\d+/i.test(r));
    const NOME = "[A-ZÀ-Ý][A-Za-zÀ-ÿ']+(?: [A-ZÀ-Ý][A-Za-zÀ-ÿ']+)?";
    const ente = ((new RegExp("\\b(Comune di " + NOME + "|Provincia di " + NOME + "|Regione " + NOME + "|Ministero [\\w' ]{3,40}|Agenzia (?:delle|del|dell')[\\w' ]{3,30}|Consiglio di Stato|T\\.?A\\.?R\\.?(?: per)? " + NOME + "|Tribunale di " + NOME + "|Autorità [\\w' ]{3,30}|ASL [\\w ]{2,20}|Prefettura di " + NOME + ")").exec(t) || [])[0] || "").replace(/\s+/g, " ").trim().slice(0, 60);
    const titolo = (righe.find((r) => r.length >= 12 && r.length <= 140 && !/^\d+[\/.-]\d+/.test(r) && r.toLowerCase() !== ente.toLowerCase()) || String(nome || "").replace(/\.[a-z0-9]+$/i, "")).slice(0, 140);
    let data = ""; const m1 = /\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})\b/.exec(t), m2 = new RegExp("\\b(\\d{1,2})\\s+(" + MESI.join("|") + ")\\s+(\\d{4})\\b", "i").exec(t);
    if (m2) data = `${m2[3]}-${String(MESI.indexOf(m2[2].toLowerCase()) + 1).padStart(2, "0")}-${m2[1].padStart(2, "0")}`; else if (m1) data = `${m1[3]}-${m1[2].padStart(2, "0")}-${m1[1].padStart(2, "0")}`;
    return { titolo, ente, data };
  }
  // 👁 v403: Word, Excel, PowerPoint ecc. non si possono «disegnare» come un PDF: si mostra il testo letto, pagina per pagina
  const escH = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Excel: vera tabella, un tasto per foglio (al massimo 500 righe e 40 colonne per foglio, le altre si leggono con l'audio o aprendo l'originale)
  function tabella(righe) {
    const R = righe.slice(0, 500), n = Math.min(40, Math.max(0, ...R.map((r) => r.length)));
    return `<div class="lo-sc"><table class="lo-t"><tbody>${R.map((r) => `<tr>${Array.from({ length: n }, (_, i) => `<td>${escH(r[i] ?? "")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${righe.length > 500 ? `<p class="ass-nota">Mostro le prime 500 righe su ${righe.length}.</p>` : ""}`;
  }
  // Word: titoli, grassetto, corsivo, elenchi e tabelle dal file originale
  function docxHtml(xml) {
    const d = new DOMParser().parseFromString(xml, "application/xml"), W = (el, n) => Array.from(el.children).filter((c) => c.localName === n);
    const par = (p) => {
      const st = ((W(W(p, "pPr")[0] || p, "pStyle")[0] || {}).getAttribute && W(W(p, "pPr")[0] || p, "pStyle")[0].getAttribute("w:val")) || "";
      let h = ""; p.querySelectorAll("r").forEach((r) => {
        const t = Array.from(r.children).map((c) => c.localName === "t" ? escH(c.textContent) : c.localName === "tab" ? "&emsp;" : c.localName === "br" ? "<br>" : "").join(""); if (!t) return;
        const pr = W(r, "rPr")[0], b = pr && W(pr, "b")[0] && W(pr, "b")[0].getAttribute("w:val") !== "0", i = pr && W(pr, "i")[0] && W(pr, "i")[0].getAttribute("w:val") !== "0";
        h += (b ? "<b>" : "") + (i ? "<i>" : "") + t + (i ? "</i>" : "") + (b ? "</b>" : "");
      });
      if (!h.trim()) return "";
      const m = /^(?:Heading|Titolo)\s*(\d)/i.exec(st), liv = m ? Math.min(4, +m[1] + 1) : /^Title|^Titolo$/i.test(st) ? 2 : 0, el = W(p, "pPr")[0] && W(W(p, "pPr")[0], "numPr")[0];
      return liv ? `<h${liv}>${h}</h${liv}>` : el ? `<p>• ${h}</p>` : `<p>${h}</p>`;
    };
    const corpo = d.querySelector("body"); if (!corpo) return "";
    return Array.from(corpo.children).map((c) => {
      if (c.localName === "p") return par(c);
      if (c.localName === "tbl") return `<div class="lo-sc"><table class="lo-t"><tbody>${W(c, "tr").map((r) => `<tr>${W(r, "tc").map((tc) => `<td>${W(tc, "p").map(par).join("") || ""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
      return "";
    }).join("");
  }
  async function mostra(blob, nome) {
    const file = new File([blob], (blob.name && EST.test(blob.name)) ? blob.name : (nome || "documento"), { type: blob.type || "" }); // il nome del documento in Biblioteca non ha l'estensione: si usa quello del file
    if (!sa(file)) return false;
    const e = (EST.exec(file.name) || [])[1].toLowerCase();
    let o = document.getElementById("lo-ov"); if (o) o.remove();
    o = document.createElement("div"); o.id = "lo-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Documento");
    o.innerHTML = `<style>#lo-ov .lo-sc{overflow:auto;max-width:100%}#lo-ov .lo-t{border-collapse:collapse;font-size:13px}#lo-ov .lo-t td{border:1px solid rgba(128,128,128,.4);padding:5px 8px;vertical-align:top;white-space:pre-wrap;min-width:55px}#lo-ov .lo-w h2,#lo-ov .lo-w h3,#lo-ov .lo-w h4,#lo-ov .lo-w h5{margin:13px 0 5px}#lo-ov .lo-w p{margin:5px 0;text-align:left}</style>
      <div class="sk-box"><div class="sk-top"><b>${escH(nome || "Documento")}</b><button class="mini" data-lo-x aria-label="Chiudi">✕</button></div><p class="ass-nota" data-lo-m>Leggo il documento…</p><div class="ass-fr-l" data-lo-tab></div><div data-lo-c></div></div>`;
    document.body.appendChild(o); document.body.style.overflow = "hidden";
    const C = o.querySelector("[data-lo-c]"), M = o.querySelector("[data-lo-m]"), TB = o.querySelector("[data-lo-tab]");
    o.addEventListener("click", (ev) => {
      if (ev.target.closest("[data-lo-x]")) { o.remove(); document.body.style.overflow = ""; return; }
      const f = ev.target.closest("[data-lo-f]"); if (f && o._fogli) { const i = +f.dataset.loF; C.innerHTML = o._fogli[i].h; TB.querySelectorAll("button").forEach((x, k) => x.classList.toggle("on", k === i)); }
    });
    try {
      if (e === "xlsx" || e === "xls" || e === "ods") {
        const X = await caricaXlsx(), wb = X.read(new Uint8Array(await file.arrayBuffer()), { type: "array" });
        o._fogli = wb.SheetNames.map((n) => ({ n, h: tabella(X.utils.sheet_to_json(wb.Sheets[n], { header: 1, blankrows: false, defval: "" })) }));
        TB.innerHTML = o._fogli.length > 1 ? o._fogli.map((f, i) => `<button class="chip${i ? "" : " on"}" data-lo-f="${i}">${escH(f.n)}</button>`).join("") : "";
        M.textContent = "Tabella del documento (celle con i valori calcolati). Pizzica o scorri per vedere le colonne a destra."; C.innerHTML = o._fogli.length ? o._fogli[0].h : "<p class=\"ass-nota\">Nessun dato.</p>";
      } else if (e === "docx" && window.Backup && window.Backup.leggiZip && await (async () => { const z = await window.Backup.leggiZip(file); o._h = docxHtml((await z.testo("word/document.xml")) || ""); return !!o._h; })()) {
        const h = o._h;
        M.textContent = "Documento Word: titoli, grassetto, corsivo e tabelle. Le immagini non si vedono (per l'originale usa ⬇️ o un'altra app)."; C.innerHTML = `<div class="lo-w">${h || "<p class=\"ass-nota\">Nessun testo trovato.</p>"}</div>`;
      } else {
        const pag = await leggi(file, () => {});
        M.textContent = "Questo è il testo letto dal documento (le immagini non si vedono; per l'originale usa ⬇️ o un'altra app).";
        C.innerHTML = pag.map((t, i) => `<div class="bib-r"><b>${pag.length > 1 ? (e === "pptx" ? "Diapositiva " : "Pagina ") + (i + 1) : ""}</b><p style="white-space:pre-wrap">${escH(t)}</p></div>`).join("") || "<p class=\"ass-nota\">Nessun testo trovato.</p>";
      }
    } catch (er) { M.textContent = "Non riesco a leggere questo file: " + (er.message || er); }
    return true;
  }
  window.LettoreOffice = { sa, leggi, mostra, scheda, ESTENSIONI: ".docx,.pptx,.xlsx,.xls,.ods,.odt,.odp,.rtf,.epub", _rtf: rtfTesto, _docx: docxTesto };
})();
