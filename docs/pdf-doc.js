/* 📄 PDF impaginati (v441): stessi blocchi del Word (`creaDocx`): titolo, sezioni, paragrafi, elenchi, tabelle, immagini.
   Motore: PDFKit (MIT, foliojs/pdfkit) in docs/vendor/pdfkit, caricato solo quando serve (580 KB). Tutto sul telefono, niente va online.
   Carta intestata dello Studio (nome, logo, piè di pagina) da `ass_stile`; numero di pagina «Pagina X di Y» su ogni foglio.
   Uso: `await PdfDoc.crea(blocchi, { titolo })` → Blob; `PdfDoc.scarica(blob, "nome.pdf")`. */
(() => {
  let carico = null;
  const lib = () => carico || (carico = window.PDFKit ? Promise.resolve(window.PDFKit) : new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = new URL("vendor/pdfkit/pdfkit.min.js", document.baseURI).href;
    s.onload = () => (window.PDFKit ? ok(window.PDFKit) : no(new Error("motore PDF non pronto"))); s.onerror = () => { carico = null; no(new Error("motore PDF non caricato (serve internet la prima volta)")); };
    document.head.appendChild(s);
  }));
  // il carattere di base del PDF (Helvetica) conosce solo le lettere latine: tolgo emoji e simboli strani, tengo accenti, € e trattini
  const pulisci = (t) => String(t == null ? "" : t).replace(/\*\*/g, "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\u2022/g, "•")
    .replace(/[^\u0009\u000A\u0020-\u007E\u00A0-\u00FF\u2013\u2014\u2022\u20AC]/g, "").replace(/[ \t]{2,}/g, " ");
  const stile = () => { try { return JSON.parse(localStorage.getItem("ass_stile") || "null") || {}; } catch (e) { return {}; } };
  const u8 = (d) => { const b = atob(String(d).split(",")[1] || ""), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  async function crea(blocchi, opz = {}) {
    const PDFDocument = await lib(), S = opz.stile || stile(), M = 54, L = 595.28 - 2 * M;
    const doc = new PDFDocument({ size: "A4", margins: { top: 64, bottom: 64, left: M, right: M }, bufferPages: true, info: { Title: pulisci(opz.titolo || "Documento"), Creator: "Super Agente" } });
    const pezzi = []; doc.on("data", (c) => pezzi.push(c));
    const fine = new Promise((ok) => doc.on("end", ok));
    const posto = (h) => { if (doc.y + h > doc.page.height - doc.page.margins.bottom) doc.addPage(); };
    if (S.logo) { try { doc.image(u8(S.logo), M, 30, { fit: [120, 34] }); } catch (e) { /* logo illeggibile: si va avanti senza */ } }
    for (const b of blocchi || []) {
      if (b.titolo) { doc.font("Helvetica-Bold").fontSize(17).fillColor("#111").text(pulisci(b.titolo), { align: "center" }).moveDown(0.8); }
      else if (b.h) { posto(40); doc.moveDown(0.4).font("Helvetica-Bold").fontSize(12.5).fillColor("#111").text(pulisci(b.h)).moveDown(0.25); }
      else if (b.p != null) {
        String(b.p).split(/\n/).forEach((r) => {
          const t = r.replace(/^#+\s*/, ""), el = /^\s*[-•*]\s+/.test(t), neg = /^\*\*[^*]+\*\*:?$/.test(t.trim()) || /^#/.test(r);
          doc.font(neg ? "Helvetica-Bold" : b.i ? "Helvetica-Oblique" : "Helvetica").fontSize(b.size || 10.5).fillColor("#222");
          doc.text(pulisci(el ? t.replace(/^\s*[-•*]\s+/, "• ") : t), el ? M + 10 : M, undefined, { width: el ? L - 10 : L, lineGap: 2, indent: 0 }).moveDown(0.3);
        });
      } else if (b.tab && b.tab.length) {
        const n = b.tab[0].length, pesi = b.pesi || b.tab[0].map((_, c) => Math.max(1, Math.min(6, Math.max(...b.tab.map((r) => pulisci(r[c]).length)) / 8))), tot = pesi.reduce((a, x) => a + x, 0), W = pesi.map((x) => L * x / tot);
        b.tab.forEach((riga, ri) => {
          doc.font(ri === 0 ? "Helvetica-Bold" : "Helvetica").fontSize(9.5);
          const alt = Math.max(...riga.map((c, ci) => doc.heightOfString(pulisci(c), { width: W[ci] - 8 }))) + 8;
          posto(alt); const y = doc.y; let x = M;
          riga.forEach((c, ci) => {
            if (ri === 0) doc.rect(x, y, W[ci], alt).fill("#e8ecf2"); doc.rect(x, y, W[ci], alt).lineWidth(0.5).stroke("#9aa3b2");
            const num = ri > 0 && /^[€\-\d.,\s%]+$/.test(pulisci(c)) && pulisci(c).trim() !== "";
            doc.fillColor("#111").text(pulisci(c), x + 4, y + 4, { width: W[ci] - 8, align: num ? "right" : "left" }); x += W[ci];
          }); doc.y = y + alt; doc.x = M;
        }); doc.moveDown(0.8);
      } else if (b.svg) {
        // disegno vettoriale (svg-to-pdfkit, MIT): resta nitido a qualsiasi ingrandimento; larghezza e altezza dalla viewBox
        try {
          const vb = /viewBox="[\d.\s-]*?([\d.]+)\s+([\d.]+)"/.exec(b.svg), w0 = vb ? +vb[1] : 600, h0 = vb ? +vb[2] : 400, k = Math.min(L / w0, 520 / h0), hh = h0 * k;
          posto(hh + 10); window.SVGtoPDF(doc, b.svg, M, doc.y, { width: w0 * k, height: hh, assumePt: true, preserveAspectRatio: "xMinYMin meet" }); doc.y += hh + 8; doc.x = M;
        } catch (e) { /* disegno non leggibile: si salta */ }
      } else if (b.img) {
        try { posto(180); doc.image(typeof b.img === "string" ? u8(b.img) : b.img, M, doc.y, { fit: [L, 220] }); doc.moveDown(0.5); if (b.didascalia) doc.font("Helvetica-Oblique").fontSize(9).text(pulisci(b.didascalia), { align: "center" }); doc.moveDown(0.5); } catch (e) { /* immagine non leggibile */ }
      }
    }
    const r = doc.bufferedPageRange(), nome = pulisci(S.nome || ""), piede = pulisci(S.piede || "");
    for (let i = 0; i < r.count; i++) {
      doc.switchToPage(i); const y = doc.page.height - 44, bt = doc.page.margins.bottom; doc.page.margins.bottom = 0;
      if (nome && !S.logo) doc.font("Helvetica-Bold").fontSize(9).fillColor("#555").text(nome, M, 30, { width: L, lineBreak: false });
      doc.font("Helvetica").fontSize(8.5).fillColor("#777").text((piede ? piede + "  ·  " : "") + `Pagina ${i + 1} di ${r.count}`, M, y, { width: L, align: "center", lineBreak: false });
      doc.page.margins.bottom = bt;
    }
    doc.end(); await fine;
    return new Blob(pezzi, { type: "application/pdf" });
  }
  function scarica(blob, nome) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome || "documento.pdf"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  window.PdfDoc = { crea, scarica, pulisci };
})();
