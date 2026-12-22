// Attrezzi di cantiere dello Studio: rilievo a voce, sopralluogo con foto (data e GPS) e firme, lettura di foto e PDF, Word (.docx) creato sul telefono.
// Modulo separato da assistenti.js: riceve dallo Studio gli strumenti condivisi e restituisce le sue funzioni.
window.creaAttrezzi = function (S) {
  "use strict";
  const { A, V, $, esc, pratica, cliente, salvaLista, salvaListaPresto, aggiorna, addDoc, caricaDocs, nuovoId, estraiDati, annota, rispondi, compila } = S;
  // ---------- ATTREZZI DI CANTIERE: rilievo a voce, sopralluogo con foto, lettura documenti (tutto sul telefono) ----------
  A.campi = {}; A.url = {}; A.ocr = null;
  const CATR = [[/balcon|terrazz|loggi|veranda scoperta/, "bal"], [/cantin|soffitt|sottotett|deposit|lavanderia est|ripostiglio est|locale tecnico/, "acc"], [/giardin|cortil|area scopert|corte|lastrico/, "sco"], [/box|garage|autorimess|posto auto/, "box"]];
  function parseRilievo(testo) {
    const num = (s) => parseFloat(String(s).replace(",", "."));
    let t = " " + String(testo || "").toLowerCase().replace(/(\d+) e mezzo/g, "$1,5").replace(/(\d+) virgola (\d+)/g, "$1,$2").replace(/metri quadr[iao]t?[iao]?|\bmq\b|m²|\bm2\b/g, " mq ").replace(/\b(metri|metro|mt|m|cm)\b/g, " ").replace(/\s+/g, " ");
    const N = "(\\d+(?:[.,]\\d+)?)", righe = []; let hDef = 0;
    t.split(/[;\n]|\.\s|,\s(?=[a-zà-ÿ])/).forEach((seg) => {
      const hm = new RegExp(`(?:altezza|alt\\.|alto|alta|\\bh)\\s*(?:media |interna |netta |dei locali |di |è |e |:)*${N}`).exec(seg), h = hm ? num(hm[1]) : 0;
      const s2 = hm ? seg.replace(hm[0], " ") : seg;
      const dm = new RegExp(`${N}\\s*(?:per|x|×|\\*)\\s*${N}`).exec(s2), am = new RegExp(`${N}\\s*mq`).exec(s2);
      const nome = (s2.split(/\d/)[0] || "").replace(/\b(poi|il|la|lo|l'|un|una|uno|c'è|ce|abbiamo|e|ed|di|che|misura|misurano|è|sono|da)\b/g, " ").replace(/[:,.]/g, " ").replace(/\s+/g, " ").trim();
      if (!dm && !am) { if (h && !nome) hDef = h; return; }
      const a = dm ? num(dm[1]) : 0, b = dm ? num(dm[2]) : 0, area = dm ? a * b : num(am[1]);
      if (!(area > 0) || area > 5000) return;
      const cat = (CATR.find(([re]) => re.test(nome)) || [0, "pri"])[1];
      righe.push({ nome: nome ? nome[0].toUpperCase() + nome.slice(1) : "Vano " + (righe.length + 1), a, b, area, h, cat });
    });
    righe.forEach((r) => { if (!r.h && r.cat === "pri") r.h = hDef; });
    const S = (c) => righe.filter((r) => r.cat === c).reduce((s, r) => s + r.area, 0);
    const pri = S("pri"), bal = S("bal"), acc = S("acc"), sco = S("sco"), box = S("box");
    const comm = pri + Math.min(bal, 25) * 0.3 + Math.max(bal - 25, 0) * 0.1 + acc * 0.25 + Math.min(sco, pri) * 0.1 + Math.max(sco - pri, 0) * 0.02;
    const vol = righe.filter((r) => r.cat === "pri" && r.h).reduce((s, r) => s + r.area * r.h, 0);
    return { righe, tot: { pri, bal, acc, sco, box, comm, vol } };
  }
  window.parseRilievo = parseRilievo;
  const f2r = (x) => (Math.round(x * 100) / 100).toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const CATN = { pri: "Vani principali", bal: "Balconi e terrazzi", acc: "Accessori (cantina, soffitta)", sco: "Aree scoperte", box: "Box / posto auto" };
  function righeRilievo(R) { return R.righe.map((r) => [r.nome, r.a ? `${f2r(r.a)} × ${f2r(r.b)}` : "—", f2r(r.area), r.h ? f2r(r.h) : "—", r.h ? f2r(r.area * r.h) : "—", CATN[r.cat].split(" (")[0]]); }
  function totRilievo(R) { const T = R.tot; return [["Superficie utile netta (vani principali)", f2r(T.pri) + " m²"], ["Volume vani principali", T.vol ? f2r(T.vol) + " m³" : "manca l'altezza"], T.bal ? ["Balconi e terrazzi", f2r(T.bal) + " m²"] : 0, T.acc ? ["Accessori", f2r(T.acc) + " m²"] : 0, T.sco ? ["Aree scoperte", f2r(T.sco) + " m²"] : 0, T.box ? ["Box / posto auto (unità a sé, escluso)", f2r(T.box) + " m²"] : 0, ["Superficie commerciale (DPR 138/98, su netta)", f2r(T.comm) + " m²"], ["… con muri (+10% sui vani)", f2r(T.comm + T.pri * 0.1) + " m²"]].filter(Boolean); }
  const sopr = (p) => (p.sopr = p.sopr || { foto: [], note: "", testo: "" });
  function salvaCampo(id, v) {
    A.campi[id] = v; const p = pratica(A.aperta); if (!p) return;
    if (id === "ass-t-snote") { sopr(p).note = v; salvaListaPresto(); }
    else if (id.startsWith("ass-t-fn-")) { const f = sopr(p).foto.find((x) => x.id === id.slice(9)); if (f) { f.nota = v; salvaListaPresto(); } }
    else if (id === "ass-t-stesto") { sopr(p).testo = v; salvaListaPresto(); }
    else if (id === "ass-t-ocrtxt" && A.ocr) A.ocr.testo = v;
  }
  const urlDoc = (d) => A.url[d.id] || (A.url[d.id] = URL.createObjectURL(d.blob));
  // data e posizione scritte nella foto (EXIF): lettura minima, senza librerie
  function exifInfo(buf) {
    try { const v = new DataView(buf); if (v.getUint16(0) !== 0xffd8) return {}; let o = 2;
      while (o < v.byteLength - 10) { const mk = v.getUint16(o); if ((mk & 0xff00) !== 0xff00) break; const len = v.getUint16(o + 2); if (mk === 0xffe1 && v.getUint32(o + 4) === 0x45786966) return tiffInfo(v, o + 10); o += 2 + len; }
    } catch (e) {} return {};
  }
  function tiffInfo(v, t) {
    const le = v.getUint16(t) === 0x4949, u16 = (p) => v.getUint16(p, le), u32 = (p) => v.getUint32(p, le);
    const ifd = (p) => { const n = u16(p), out = {}; for (let i = 0; i < n; i++) { const e = p + 2 + i * 12; out[u16(e)] = { type: u16(e + 2), count: u32(e + 4), off: e + 8 }; } return out; };
    const val = (en) => { if (!en) return null; const sz = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 }[en.type] || 1, p = sz * en.count > 4 ? t + u32(en.off) : en.off;
      if (en.type === 2) { let s = ""; for (let i = 0; i < en.count - 1; i++) s += String.fromCharCode(v.getUint8(p + i)); return s; }
      if (en.type === 5) { const a = []; for (let i = 0; i < en.count; i++) a.push(u32(p + i * 8) / (u32(p + i * 8 + 4) || 1)); return a; }
      if (en.type === 3) return u16(p); if (en.type === 4) return u32(p); return null; };
    const i0 = ifd(t + u32(t + 4)), r = {};
    const ex = i0[0x8769] ? ifd(t + val(i0[0x8769])) : {}, d = val(ex[0x9003]) || val(i0[0x0132]), m = d && /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)/.exec(d);
    if (m) r.data = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    if (i0[0x8825]) { const g = ifd(t + val(i0[0x8825])), la = val(g[2]), lo = val(g[4]); if (la && lo) { const dm = (a) => a[0] + a[1] / 60 + a[2] / 3600; const lat = dm(la) * (val(g[1]) === "S" ? -1 : 1), lon = dm(lo) * (val(g[3]) === "W" ? -1 : 1); if (lat || lon) { r.lat = lat; r.lon = lon; } } }
    return r;
  }
  function posizioneTelefono() {
    return new Promise((ok) => { if (!navigator.geolocation) return ok(null); navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lon: p.coords.longitude, acc: Math.round(p.coords.accuracy || 0) }), () => ok(null), { enableHighAccuracy: true, timeout: 9000, maximumAge: 120000 }); });
  }
  const quando = (ms) => new Date(ms).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const coord = (g) => g ? `${g.lat.toFixed(5)}, ${g.lon.toFixed(5)}` : "";
  function rimpicciolisci(file, max = 1600, timbro = "") {
    return new Promise((ok, ko) => { const img = new Image(), u = URL.createObjectURL(file); img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const g = c.getContext("2d"); g.drawImage(img, 0, 0, c.width, c.height);
      if (timbro) { const fs = Math.max(14, Math.round(c.width * 0.026)), hb = Math.round(fs * 1.9); g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, c.height - hb, c.width, hb); g.fillStyle = "#fff"; g.font = `600 ${fs}px system-ui, sans-serif`; g.textBaseline = "middle"; g.fillText(timbro, Math.round(fs * 0.7), c.height - hb / 2, c.width - fs * 1.4); } URL.revokeObjectURL(u); c.toBlob((b) => b ? ok({ blob: b, w: c.width, h: c.height }) : ko(new Error("foto")), "image/jpeg", 0.82); }; img.onerror = () => { URL.revokeObjectURL(u); ko(new Error("foto")); }; img.src = u; });
  }
  // --- Word vero (.docx) creato sul telefono, con tabelle e foto ---
  const CRCT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u) => { let c = ~0; for (let i = 0; i < u.length; i++) c = CRCT[(c ^ u[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
  function zipStore(files, tipo) {
    const enc = new TextEncoder(), parti = [], cen = []; let off = 0; const dd = ((new Date().getFullYear() - 1980) << 9) | ((new Date().getMonth() + 1) << 5) | new Date().getDate();
    for (const f of files) {
      const nm = enc.encode(f.nome), d = typeof f.dati === "string" ? enc.encode(f.dati) : f.dati, crc = crc32(d);
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(12, dd, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nm.length, true);
      parti.push(new Uint8Array(h.buffer), nm, d);
      const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(14, dd, true); c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
      cen.push(new Uint8Array(c.buffer), nm); off += 30 + nm.length + d.length;
    }
    const sz = cen.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, sz, true); e.setUint32(16, off, true);
    return new Blob([...parti, ...cen, new Uint8Array(e.buffer)], { type: tipo });
  }
  // carta intestata dello Studio (impostata una volta, vale per tutti i documenti Word)
  const stileStudio = () => { try { return JSON.parse(localStorage.getItem("ass_stile") || "null"); } catch (e) { return null; } };
  const b64aU8 = (u) => { const b = atob(String(u).split(",")[1] || ""), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  async function creaDocx(blocchi, stile = stileStudio()) {
    const x = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
    const run = (t, o = {}) => `<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>${o.b ? "<w:b/>" : ""}${o.i ? "<w:i/>" : ""}<w:sz w:val="${(o.size || 11) * 2}"/></w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
    const par = (t, o = {}) => `<w:p><w:pPr><w:spacing w:after="${o.after == null ? 120 : o.after}"/>${o.center ? '<w:jc w:val="center"/>' : ""}</w:pPr>${String(t).split(/(\*\*[^*]+\*\*)/).map((s) => /^\*\*.+\*\*$/.test(s) ? run(s.slice(2, -2), { ...o, b: true }) : run(s, o)).join("")}</w:p>`;
    const media = [], rels = []; let body = "", nImg = 0;
    for (const b of blocchi) {
      if (b.titolo) body += par(b.titolo, { b: true, size: 16, center: true, after: 200 });
      else if (b.h) body += par(b.h, { b: true, size: 13, after: 80 });
      else if (b.p != null) String(b.p).split(/\n/).forEach((r) => { const L = r.replace(/^#+\s*/, "").replace(/^[-•*]\s+/, "• "); body += par(L, { b: /^#/.test(r), i: b.i, size: b.size }); });
      else if (b.tab) { const n = b.tab[0].length, w = Math.floor(9600 / n); const bd = ["top", "left", "bottom", "right", "insideH", "insideV"].map((k) => `<w:${k} w:val="single" w:sz="4" w:space="0" w:color="999999"/>`).join("");
        body += `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${bd}</w:tblBorders><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${b.tab[0].map(() => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${b.tab.map((r, i) => `<w:tr>${r.map((c) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${i === 0 && b.testa !== false ? '<w:shd w:val="clear" w:color="auto" w:fill="E8EEF7"/>' : ""}</w:tcPr>${par(c, { b: i === 0 && b.testa !== false, size: 10, after: 0 })}</w:tc>`).join("")}</w:tr>`).join("")}</w:tbl>` + par("", { after: 120 }); }
      else if (b.img) { nImg++; const ext = b.img.ext || "jpeg", id = "rIdImg" + nImg, k = Math.min(1, (b.img.max || 5400000) / (b.img.w * 9525), 7000000 / (b.img.h * 9525)), cx = Math.round(b.img.w * 9525 * k), cy = Math.round(b.img.h * 9525 * k);
        media.push({ nome: `word/media/foto${nImg}.${ext}`, dati: new Uint8Array(await b.img.blob.arrayBuffer()) }); rels.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/foto${nImg}.${ext}"/>`);
        body += `<w:p><w:pPr><w:jc w:val="center"/><w:keepNext/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${nImg}" name="Foto ${nImg}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${nImg}" name="foto${nImg}.${ext}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
        if (b.didascalia) body += par(b.didascalia, { i: true, size: 10, center: true, after: 240 }); }
    }
    const st = stile && (stile.nome || stile.logo || stile.piede) ? stile : null, col = String((st && st.colore) || "#1e40af").replace("#", "").slice(0, 6), extra = [];
    let secRef = "";
    if (st) {
      const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
      const runC = (t, o = {}) => `<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>${o.b ? "<w:b/>" : ""}<w:color w:val="${o.c || "444444"}"/><w:sz w:val="${(o.size || 9) * 2}"/></w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
      let logo = "", hrels = "";
      if (st.logo && st.logoW) { const ext = /png/.test(st.logo.slice(0, 30)) ? "png" : "jpeg", hh = 700000, ww = Math.min(2400000, Math.round(hh * st.logoW / st.logoH));
        extra.push({ nome: `word/media/logo.${ext}`, dati: b64aU8(st.logo) }); hrels = `<Relationship Id="rIdLogo" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logo.${ext}"/>`;
        logo = `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${ww}" cy="${hh}"/><wp:docPr id="900" name="Logo"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="900" name="logo.${ext}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${ww}" cy="${hh}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`; }
      const righe = [st.nome && runC(st.nome, { b: true, size: 13, c: col }), st.sotto && runC(st.sotto, { size: 9 }), [st.indirizzo, st.tel, st.email, st.pec, st.piva && "P.IVA " + st.piva].filter(Boolean).join(" · ") && runC([st.indirizzo, st.tel, st.email, st.pec && "PEC " + st.pec, st.piva && "P.IVA " + st.piva].filter(Boolean).join(" · "), { size: 8 })].filter(Boolean);
      const bordo = `<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="4" w:color="${col}"/></w:pBdr>`;
      const testa = `<w:hdr ${NS}>${logo ? `<w:p><w:pPr><w:spacing w:after="60"/></w:pPr>${logo}</w:p>` : ""}${righe.map((r, i) => `<w:p><w:pPr><w:spacing w:after="0"/>${i === righe.length - 1 ? bordo : ""}</w:pPr>${r}</w:p>`).join("") || `<w:p><w:pPr>${bordo}</w:pPr></w:p>`}</w:hdr>`;
      const fld = (c) => `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${c} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>${runC("1", { size: 8 })}<w:r><w:fldChar w:fldCharType="end"/></w:r>`;
      const piede = `<w:ftr ${NS}><w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="${col}"/></w:pBdr><w:tabs><w:tab w:val="right" w:pos="9638"/></w:tabs><w:spacing w:after="0"/></w:pPr>${runC(st.piede || st.nome || "", { size: 8 })}<w:r><w:tab/></w:r>${runC("Pag. ", { size: 8 })}${fld("PAGE")}${runC(" di ", { size: 8 })}${fld("NUMPAGES")}</w:p></w:ftr>`;
      extra.push({ nome: "word/header1.xml", dati: testa }, { nome: "word/footer1.xml", dati: piede }, { nome: "word/_rels/header1.xml.rels", dati: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hrels}</Relationships>` });
      rels.push('<Relationship Id="rIdHdr" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>', '<Relationship Id="rIdFtr" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>');
      secRef = '<w:headerReference w:type="default" r:id="rIdHdr"/><w:footerReference w:type="default" r:id="rIdFtr"/>';
      if (st.firmaAuto && (st.firmatario || st.titoloFirma)) body += par("", { after: 360 }) + par(`Luogo e data ____________________`, { after: 240 }) + `<w:p><w:pPr><w:jc w:val="right"/><w:spacing w:after="0"/></w:pPr>${run("Il tecnico", {})}</w:p>` + (st.firmatario ? `<w:p><w:pPr><w:jc w:val="right"/><w:spacing w:after="0"/></w:pPr>${run(st.firmatario, { b: true })}</w:p>` : "") + (st.titoloFirma ? `<w:p><w:pPr><w:jc w:val="right"/></w:pPr>${run(st.titoloFirma, { size: 10 })}</w:p>` : "") + `<w:p><w:pPr><w:jc w:val="right"/></w:pPr>${run("______________________________")}</w:p>`;
    }
    const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${body}<w:sectPr>${secRef}<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    return zipStore([
      { nome: "[Content_Types].xml", dati: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>${st ? '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : ""}</Types>` },
      { nome: "_rels/.rels", dati: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>` },
      { nome: "word/document.xml", dati: doc },
      { nome: "word/_rels/document.xml.rels", dati: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join("")}</Relationships>` },
      ...media, ...extra,
    ], "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  }
  window.creaDocx = creaDocx;
  async function consegnaDocx(pid, nome, blocchi) {
    const blob = await creaDocx(blocchi), file = `${nome} - ${new Date().toISOString().slice(0, 10)}.docx`;
    await addDoc({ id: nuovoId(), pid, nome: file, mime: blob.type, size: blob.size, blob, creato: Date.now(), escluso: true, priv: true });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    caricaDocs(pid);
  }
  function intestaDocx(p, titolo) {
    const cl = cliente(p.cliente) || {}, im = p.imm || {};
    return [{ titolo }, { tab: [["Pratica", p.titolo || ""], ["Cliente", cl.nome || ""], ["Immobile", [im.indirizzo, im.comune].filter(Boolean).join(", ") || "—"], ["Dati catastali", [im.foglio && "foglio " + im.foglio, im.particella && "particella " + im.particella, im.sub && "sub " + im.sub, im.categoria].filter(Boolean).join(" · ") || "—"], ["Data", new Date().toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })]], testa: false }];
  }
  // --- lettura di un documento con la fotocamera (OCR sul telefono) ---
  // lettore OCR ospitato dentro l'app (vendor/ocr): niente servizi esterni, funziona anche offline dopo il primo uso
  const OCR_DIR = () => new URL("vendor/ocr-7.0.0/", location.href).href;
  function caricaTesseract() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    return new Promise((ok, ko) => { const s = document.createElement("script"); s.src = OCR_DIR() + "tesseract.min.js"; s.onload = () => ok(window.Tesseract); s.onerror = () => ko(new Error("rete")); document.head.appendChild(s); });
  }
  function prepOCR(t) {
    const s = String(t || "").replace(/[|_]+/g, " ").replace(/[ \t]+/g, " "), L = s.split(/\n/).map((x) => x.trim()).filter(Boolean);
    const tc = (w) => w.toLowerCase().replace(/(^|[\s'-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase()).trim();
    const val = (re) => { const i = L.findIndex((x) => re.test(x)); if (i < 0) return ""; const resto = L[i].replace(re, "").replace(/^[\s:\/.]*(?:[A-Z ]+?\s*\/\s*)?[A-Z]*?(?:SURNAME|NAME|BIRTH)?[\s:\/.]*/i, "").trim(); return resto.length > 1 ? resto : L[i + 1] || ""; };
    const cg = val(/^COGNOME\b(?:\s*\/\s*SURNAME)?/i), nm = val(/^NOME\b(?:\s*\/\s*NAME)?/i);
    let extra = cg && nm && /^[A-ZÀ-Ý' ]+$/.test(cg + nm) ? ` Nome e cognome ${tc(nm)} ${tc(cg)}.` : "";
    const ln = /^([A-ZÀ-Ý' ]{2,30}?)\s*(?:\([A-Z]{2}\))?\s*(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/.exec(val(/^LUOGO E DATA DI NASCITA\b(?:\s*\/\s*PLACE AND DATE OF BIRTH)?/i));
    if (ln) extra += ` Nato a ${tc(ln[1])} il ${ln[2]}/${ln[3]}/${ln[4]}.`;
    // maiuscolo dei documenti (VIA ROMA, NOCERA INFERIORE) → iniziali maiuscole, lasciando sigle e codici
    return L.join(" ").replace(/\b[A-ZÀ-Ý]{3,}(?:'[A-ZÀ-Ý]+)?\b/g, (w) => /^(SPID|PEC|IBAN|INPS|INAIL|IMU|IVA|ATECO|DURC|SNC|SAS|SRL|SPA|APE|SCIA|CILA)$/.test(w) ? w : tc(w)) + extra;
  }
  // lettura del testo di una foto (Tesseract dentro l'app), con avanzamento visibile
  async function ocrBlob(blob) {
    const T = await caricaTesseract(), D = OCR_DIR();
      const avanza = (m) => { if (!A.ocr || !A.ocr.stato) return; const pc = Math.round((m.progress || 0) * 100), fase = /recogniz/.test(m.status || "") ? `Leggo il testo… ${pc}%` : /load|initializ/.test(m.status || "") ? "Preparo il lettore…" : ""; if (fase && fase !== A.ocr.stato) { A.ocr.stato = fase; const el = $("#ass-ocr-stato"); if (el) el.textContent = "⏳ " + fase; } };
      const lavoro = (async () => { const wk = await T.createWorker("ita", 1, { workerPath: D + "worker.min.js", corePath: D, langPath: D, gzip: true, logger: avanza }); try { return await wk.recognize(blob, {}, { text: true, blocks: true }); } finally { wk.terminate(); } })();
      const r = await Promise.race([lavoro, new Promise((_, ko) => setTimeout(() => ko(new Error("tempo")), 180000))]);
      // 🔍 v202: righe con la loro posizione nella foto, per mostrare la «prova» di ogni dato letto
      const d = (r && r.data) || {}, righe = d.lines || (d.blocks || []).flatMap((b) => (b.paragraphs || []).flatMap((p) => p.lines || []));
      ocrBlob.righe = righe.filter((l) => l && l.bbox && l.text).map((l) => ({ t: l.text.trim(), b: l.bbox }));
      return (d.text || "").trim();
  }
  // PDF (visure, atti): prima il testo del PDF, se è una scansione leggo la pagina come foto
  const PDF_DIR = () => new URL("vendor/pdf/", location.href).href;
  function caricaPdfjs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    // v425: PDF.js 6.x è un modulo (.mjs): si carica con import(); versione «legacy» per i telefoni meno recenti
    return (window.__pdfjsP = window.__pdfjsP || import(PDF_DIR() + "pdf.min.mjs").then((L) => { L.GlobalWorkerOptions.workerSrc = PDF_DIR() + "pdf.worker.min.mjs"; window.pdfjsLib = L; return L; }).catch(() => { window.__pdfjsP = null; throw new Error("rete"); }));
  }
  async function testoPDF(doc) {
    let out = "";
    for (let n = 1; n <= Math.min(doc.numPages, 8); n++) { const pg = await doc.getPage(n), tc = await pg.getTextContent(); let y = null;
      tc.items.forEach((it) => { const yy = it.transform ? Math.round(it.transform[5]) : y; if (y !== null && Math.abs(yy - y) > 3) out += "\n"; else if (out && !/\s$/.test(out) && it.str && !/^\s/.test(it.str)) out += " "; out += it.str || ""; y = yy; if (it.hasEOL) { out += "\n"; y = null; } });
      out += "\n\n"; }
    return out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  async function leggiPDF(file, pid) {
    A.ocr = { stato: "Apro il PDF…", pid }; aggiorna();
    try {
      const L = await caricaPdfjs(), doc = await L.getDocument({ data: new Uint8Array(await file.arrayBuffer()), wasmUrl: PDF_DIR() + "wasm/", isEvalSupported: false, disableFontFace: true }).promise;
      let testo = await testoPDF(doc);
      if (testo.replace(/\s/g, "").length < 40) {
        A.ocr.stato = "Il PDF è una scansione: leggo la prima pagina…"; aggiorna();
        const pg = await doc.getPage(1), vp = pg.getViewport({ scale: 2 }), c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height;
        await pg.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
        testo = await ocrBlob(await new Promise((r) => c.toBlob(r, "image/jpeg", 0.9)));
      }
      if (!testo) throw new Error("vuoto");
      A.ocr = { blob: file, testo, pid, pdf: true, righe: [] }; A.campi["ass-t-ocrtxt"] = testo;
    } catch (e) { A.ocr = null; A.errore = e.message === "rete" ? "Non riesco ad aprire il lettore PDF: riprova." : e && e.name === "PasswordException" ? "Il PDF è protetto da password: salvalo di nuovo senza password." : "Non riesco a leggere questo PDF."; }
    aggiorna();
  }
  async function leggiDocumento(file) {
    const pid = A.aperta; if (!pid) return;
    if (/pdf$/i.test(file.type || "") || /\.pdf$/i.test(file.name || "")) return leggiPDF(file, pid);
    A.ocr = { stato: "Preparo la foto…" }; aggiorna();
    try {
      const { blob, w, h } = await rimpicciolisci(file, 2200);
      A.ocr = { stato: "Preparo il lettore… (la prima volta ci vuole qualche secondo in più)", blob, w, h, pid }; aggiorna();
      const testo = await ocrBlob(blob);
      if (!testo) throw new Error("vuoto");
      A.ocr = { blob, w, h, testo, pid, righe: ocrBlob.righe || [] }; A.campi["ass-t-ocrtxt"] = testo;
    } catch (e) { A.ocr = null; A.errore = e.message === "rete" ? "Non riesco ad aprire il lettore: controlla la connessione e riprova (serve solo la prima volta)." : e.message === "tempo" ? "La lettura ci mette troppo: riprova con una foto più vicina al documento." : "Non riesco a leggere questa foto: riprova con più luce e il documento dritto."; }
    if (A.ocr && !A.ocr.testo && !A.ocr.stato) A.ocr = null;
    aggiorna();
  }
  // ---------- 🔍 LA PROVA (v202): per ogni dato letto, la riga del documento da cui viene e, nelle foto, il ritaglio dell'originale ----------
  const tok = (v) => String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((x) => x.length >= 2);
  function rigaProva(v, righe) {
    const T = tok(v); if (!T.length) return null; let best = null, bs = 0;
    righe.forEach((r, i) => { const L = tok(r.t || r).join(" "), sc = T.filter((x) => L.includes(x)).length / T.length; if (sc > bs) { bs = sc; best = { r, i, sc }; } });
    return bs >= 0.5 ? best : null;
  }
  async function ritaglio(o, b) {
    const im = await createImageBitmap(o.blob), pad = 14, x = Math.max(0, b.x0 - pad), y = Math.max(0, b.y0 - pad), w = Math.min(im.width - x, b.x1 - b.x0 + pad * 2), h = Math.min(im.height - y, b.y1 - b.y0 + pad * 2);
    const c = document.createElement("canvas"), sc = Math.min(1, 640 / w); c.width = Math.round(w * sc); c.height = Math.round(h * sc);
    c.getContext("2d").drawImage(im, x, y, w, h, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.85);
  }
  async function mostraProva(k, v) {
    const o = A.ocr; if (!o) return; A.ocrProva = A.ocrProva || {};
    const m = o.righe && o.righe.length ? rigaProva(v, o.righe) : null;
    if (m && o.blob && !o.pdf) { try { A.ocrProva[k] = await ritaglio(o, m.r.b); } catch (e) { A.ocrProva[k] = ""; } }
    else A.ocrProva[k] = "";
    aggiorna();
  }
  // 📂 v203: testo di un documento del Faldone, letto sul telefono (PDF: testo vero, se è una scansione la prima pagina con l'OCR)
  async function testoDi(blob, mime) {
    if (/pdf/.test(mime || "")) {
      const L = await caricaPdfjs(), doc = await L.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), wasmUrl: PDF_DIR() + "wasm/", isEvalSupported: false, disableFontFace: true }).promise;
      let t = await testoPDF(doc);
      if (t.replace(/\s/g, "").length < 40) { const pg = await doc.getPage(1), vp = pg.getViewport({ scale: 2 }), c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height; await pg.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise; t = await ocrBlob(await new Promise((r) => c.toBlob(r, "image/jpeg", 0.9))); }
      return t;
    }
    if (/^image\//.test(mime || "")) return ocrBlob(blob);
    return "";
  }
  window.ATTREZZI_S = { mostraProva, rigaProva, nuovoSchizzo: (...a) => nuovoSchizzo(...a), testoDi };
  async function salvaOCR() {
    const o = A.ocr, p = pratica(A.aperta); if (!o || !p) return;
    const testo = A.campi["ass-t-ocrtxt"] != null ? A.campi["ass-t-ocrtxt"] : o.testo;
    const fatti = annota(p.id, prepOCR(testo));
    if (!A.ocrDa) await addDoc({ id: nuovoId(), pid: p.id, nome: `Documento letto ${new Date().toLocaleDateString("it-IT")}.${o.pdf ? "pdf" : "jpg"}`, mime: o.pdf ? "application/pdf" : "image/jpeg", size: o.blob.size, blob: o.blob, creato: Date.now(), escluso: true, priv: true, testo });
    (p.fatti = p.fatti || []).push({ t: (o.pdf ? "Letto un PDF" : "Letto un documento con la fotocamera") + (fatti.length ? ": registrati " + fatti.join(", ") : "") + (o.pdf ? " (PDF conservato solo sul telefono)" : " (foto conservata solo sul telefono)"), fig: p.fig, d: Date.now() });
    salvaLista(); A.ocr = null; A.ocrDa = null; delete A.campi["ass-t-ocrtxt"];
    A.ocrMappa = (p.imm || {}).foglio && (p.imm || {}).particella ? p.id : null; // v256: dopo la visura si propone la mappa
    caricaDocs(p.id);
  }
  function micT(id) { return `<button class="mini ass-mict${V.rec && V.recCampo === id ? " on" : ""}" data-ass-dt="${id}" aria-label="Detta">${V.rec && V.recCampo === id ? "⏹" : "🎤"}</button>`; }
  // ---------- 📐 schema dei locali dal rilievo (non in scala tra i vani: ogni vano ha le sue misure) ----------
  const COL_CAT = { pri: "#dbeafe", bal: "#dcfce7", acc: "#fef3c7", sco: "#e5e7eb", box: "#ede9fe" };
  function schemaSVG(R) {
    const V = R.righe.map((r) => { let a = +r.a || 0, b = +r.b || 0; if (!a || !b) { a = b = Math.sqrt(+r.area || 4); } return { ...r, w: Math.max(a, b), l: Math.min(a, b), sq: !(+r.a && +r.b) }; });
    const tot = V.reduce((s2, v) => s2 + v.w * v.l, 0), largh = Math.max(Math.max(...V.map((v) => v.w)), Math.sqrt(tot) * 1.35);
    const G = 0.5, pos = []; let x = 0, y = 0, hR = 0;
    V.sort((p1, p2) => (p1.cat === "pri" ? 0 : 1) - (p2.cat === "pri" ? 0 : 1) || p2.l - p1.l).forEach((v) => { if (x > 0 && x + v.w > largh) { x = 0; y += hR + G; hR = 0; } pos.push({ ...v, x, y }); x += v.w + G; hR = Math.max(hR, v.l); });
    const W = Math.max(...pos.map((v) => v.x + v.w)), H = y + hR, sc = Math.min(60, 340 / W), pad = 26, fz = (v) => Math.max(9, Math.min(13, v.w * sc / 7));
    const tx = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const ril = pos.map((v) => { const X = pad + v.x * sc, Y = pad + v.y * sc, w = v.w * sc, h = v.l * sc;
      return `<rect x="${X}" y="${Y}" width="${w}" height="${h}" fill="${COL_CAT[v.cat] || "#f1f5f9"}" stroke="#1e293b" stroke-width="2"/>` +
        `<text x="${X + w / 2}" y="${Y + h / 2 - 2}" font-size="${fz(v)}" font-weight="700" text-anchor="middle" fill="#0f172a">${tx(v.nome)}</text>` +
        `<text x="${X + w / 2}" y="${Y + h / 2 + fz(v) + 1}" font-size="${fz(v) - 1}" text-anchor="middle" fill="#334155">${f2r(v.area)} m²</text>` +
        (v.sq ? "" : `<text x="${X + w / 2}" y="${Y - 4}" font-size="10" text-anchor="middle" fill="#b91c1c">${f2r(v.w)}</text><text x="${X - 4}" y="${Y + h / 2}" font-size="10" text-anchor="middle" fill="#b91c1c" transform="rotate(-90 ${X - 4} ${Y + h / 2})">${f2r(v.l)}</text>`); }).join("");
    const Wp = Math.max(W * sc + pad * 2, 300), Hp = H * sc + pad * 2 + 40;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wp} ${Hp}" width="${Wp}" height="${Hp}" font-family="Arial, sans-serif"><rect width="100%" height="100%" fill="#ffffff"/>${ril}<text x="${pad}" y="${Hp - 26}" font-size="10" fill="#475569">Sup. utile ${f2r(R.tot.pri)} m² · commerciale ${f2r(R.tot.comm)} m²${R.tot.vol ? " · volume " + f2r(R.tot.vol) + " m³" : ""}</text><text x="${pad}" y="${Hp - 12}" font-size="9" fill="#64748b">Schema indicativo: ogni vano ha le sue misure, la posizione non è quella reale</text></svg>`;
  }
  function svgInPng(svg, scala = 2) { return new Promise((ok, ko) => { const im = new Image(), u = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })); im.onload = () => { const c = document.createElement("canvas"); c.width = im.width * scala; c.height = im.height * scala; const g = c.getContext("2d"); g.scale(scala, scala); g.drawImage(im, 0, 0); URL.revokeObjectURL(u); c.toBlob((b) => ok({ blob: b, w: c.width, h: c.height }), "image/png"); }; im.onerror = ko; im.src = u; }); }
  async function schemaPdf() {
    const p = pratica(A.aperta), R = p && (p.imm || {}).rilievo; if (!R) return;
    const blob = await window.PdfDoc.crea([{ titolo: "Schema dei locali" }, { p: p.titolo, i: true }, { svg: schemaSVG(R) }], { titolo: "Schema dei locali" });
    window.PdfDoc.scarica(blob, `Schema dei locali - ${new Date().toISOString().slice(0, 10)}.pdf`); window.__ultimoPdf = blob;
  }
  async function schemaNelFaldone(scarica) {
    const p = pratica(A.aperta), R = p && (p.imm || {}).rilievo; if (!R) return;
    const { blob, w, h } = await svgInPng(schemaSVG(R)), nome = `Schema dei locali - ${new Date().toISOString().slice(0, 10)}.png`;
    await addDoc({ id: nuovoId(), pid: p.id, nome, mime: "image/png", size: blob.size, blob, w, h, creato: Date.now(), escluso: true, priv: true, cat: "Progetto, disegni e calcoli" });
    if (scarica) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
    caricaDocs(p.id);
  }

  // ---------- ✏️ segna sulle foto (frecce, cerchi, riquadri, testo, quote) e 🤖 difetti trovati dall'assistente ----------
  const SG = { forme: [], strumento: "freccia", colore: "#ef4444", testo: "" };
  function disegnaForma(g, f, k) {
    g.strokeStyle = g.fillStyle = f.c; g.lineWidth = Math.max(3, 5 * k); g.lineCap = "round"; g.font = `bold ${Math.round(28 * k)}px Arial`;
    const etichetta = (t, x, y) => { if (!t) return; const m = g.measureText(t).width, hh = 34 * k; g.fillStyle = "rgba(255,255,255,.85)"; g.fillRect(x - 4 * k, y - hh + 6 * k, m + 8 * k, hh); g.fillStyle = f.c; g.fillText(t, x, y); };
    if (f.t === "freccia") { const a = Math.atan2(f.y2 - f.y1, f.x2 - f.x1), L = 26 * k; g.beginPath(); g.moveTo(f.x1, f.y1); g.lineTo(f.x2, f.y2); g.stroke(); g.beginPath(); g.moveTo(f.x2, f.y2); g.lineTo(f.x2 - L * Math.cos(a - 0.45), f.y2 - L * Math.sin(a - 0.45)); g.lineTo(f.x2 - L * Math.cos(a + 0.45), f.y2 - L * Math.sin(a + 0.45)); g.closePath(); g.fill(); etichetta(f.s, f.x1 + 6 * k, f.y1 - 8 * k); }
    else if (f.t === "cerchio") { g.beginPath(); g.ellipse((f.x1 + f.x2) / 2, (f.y1 + f.y2) / 2, Math.abs(f.x2 - f.x1) / 2 || 1, Math.abs(f.y2 - f.y1) / 2 || 1, 0, 0, 7); g.stroke(); etichetta(f.s, Math.min(f.x1, f.x2), Math.min(f.y1, f.y2) - 8 * k); }
    else if (f.t === "riquadro") { g.strokeRect(Math.min(f.x1, f.x2), Math.min(f.y1, f.y2), Math.abs(f.x2 - f.x1), Math.abs(f.y2 - f.y1)); etichetta(f.s, Math.min(f.x1, f.x2), Math.min(f.y1, f.y2) - 8 * k); }
    else if (f.t === "quota") { const a = Math.atan2(f.y2 - f.y1, f.x2 - f.x1), n = 12 * k; g.beginPath(); g.moveTo(f.x1, f.y1); g.lineTo(f.x2, f.y2); [[f.x1, f.y1], [f.x2, f.y2]].forEach(([x, y]) => { g.moveTo(x - n * Math.sin(a), y + n * Math.cos(a)); g.lineTo(x + n * Math.sin(a), y - n * Math.cos(a)); }); g.stroke(); etichetta(f.s, (f.x1 + f.x2) / 2, (f.y1 + f.y2) / 2 - 10 * k); }
    else if (f.t === "testo") etichetta(f.s, f.x1, f.y1);
    else if (f.t === "mano" && f.p && f.p.length > 1) { g.lineJoin = "round"; g.beginPath(); g.moveTo(f.p[0][0], f.p[0][1]); f.p.slice(1).forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); }
    else if (f.t === "linea") { g.beginPath(); g.moveTo(f.x1, f.y1); g.lineTo(f.x2, f.y2); g.stroke(); etichetta(f.s, (f.x1 + f.x2) / 2 + 6 * k, (f.y1 + f.y2) / 2 - 8 * k); }
  }
  // ✏️ v202: schizzo del sopralluogo su un foglio quadrettato (pianta a mano, prospetto, particolare), salvato come le foto
  async function nuovoSchizzo() {
    const p = pratica(A.aperta); if (!p) return; const S = sopr(p);
    const c = document.createElement("canvas"); c.width = 1600; c.height = 1200; const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    for (let x = 0; x <= c.width; x += 40) { g.strokeStyle = x % 200 ? "#eef2f7" : "#d7dee8"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, c.height); g.stroke(); }
    for (let y = 0; y <= c.height; y += 40) { g.strokeStyle = y % 200 ? "#eef2f7" : "#d7dee8"; g.beginPath(); g.moveTo(0, y); g.lineTo(c.width, y); g.stroke(); }
    g.fillStyle = "#94a3b8"; g.font = "22px Arial"; g.fillText(`Schizzo · ${new Date().toLocaleDateString("it-IT")} · 1 quadretto grande = 5 quadretti`, 20, c.height - 18);
    const blob = await new Promise((ok) => c.toBlob(ok, "image/png")), id = nuovoId();
    await addDoc({ id, pid: p.id, nome: `Schizzo sopralluogo ${S.foto.length + 1}.png`, mime: "image/png", size: blob.size, blob, w: c.width, h: c.height, creato: Date.now(), escluso: true, priv: true, cat: "Foto e sopralluogo" });
    S.foto.push({ id, nota: "Schizzo", d: Date.now(), ts: Date.now(), gps: null, schizzo: true }); salvaLista(); await caricaDocs(p.id);
    SG.strumento = "mano"; SG.colore = "#111827"; return apriSegna(id, []);
  }
  async function apriSegna(fotoId, forme) {
    const p = pratica(A.aperta); if (!p) return; const S = sopr(p), f = S.foto.find((x) => x.id === fotoId); if (!f) return;
    const D = A.docs[p.id] || [], d = D.find((x) => x.id === (f.orig || f.id)); if (!d) return; chiudiSegna();
    const img = new Image(); img.src = urlDoc(d); await img.decode().catch(() => {});
    SG.forme = forme || (f.forme ? JSON.parse(JSON.stringify(f.forme)) : []); SG.foto = fotoId;
    const ov = document.createElement("div"); ov.id = "ass-segna"; ov.className = "uscita on";
    const btn = (v, l) => `<button class="mini${SG.strumento === v ? " on" : ""}" data-sg="${v}">${l}</button>`;
    ov.innerHTML = `<div class="uscita-box ass-segna-box"><b>✏️ Segna sulla foto</b><div class="ass-sg-t">${btn("mano", "✎ Mano libera")}${btn("linea", "／ Linea")}${btn("freccia", "➜ Freccia")}${btn("cerchio", "◯ Cerchio")}${btn("riquadro", "▭ Riquadro")}${btn("quota", "↔ Quota")}${btn("testo", "T Testo")}</div>
      <div class="ass-sg-t"><input id="ass-sg-txt" placeholder="Scritta (es. crepa 3 mm, 2,40 m)" value="${esc(SG.testo)}"><button class="mini${SG.colore === "#ef4444" ? " on" : ""}" data-sgc="#ef4444" style="color:#ef4444">●</button><button class="mini${SG.colore === "#facc15" ? " on" : ""}" data-sgc="#facc15" style="color:#ca8a04">●</button><button class="mini${SG.colore === "#2563eb" ? " on" : ""}" data-sgc="#2563eb" style="color:#2563eb">●</button><button class="mini${SG.colore === "#111827" ? " on" : ""}" data-sgc="#111827" style="color:#111827">●</button></div>
      <canvas id="ass-sg-c"></canvas><div class="uscita-az"><button class="mini" data-sgf="annulla">↶ Annulla</button><button class="mini" data-sgf="chiudi">Chiudi</button>${f.orig ? `<button class="mini" data-sgf="orig">Foto originale</button>` : ""}<button class="pop-btn" data-sgf="salva">💾 Salva</button></div></div>`;
    document.body.appendChild(ov);
    const c = ov.querySelector("canvas"), g = c.getContext("2d"); c.width = img.naturalWidth || 1200; c.height = img.naturalHeight || 900; const k = c.width / 1000;
    const ridisegna = (extra) => { g.drawImage(img, 0, 0, c.width, c.height); [...SG.forme, ...(extra ? [extra] : [])].forEach((x) => disegnaForma(g, x, k)); };
    ridisegna();
    const pt = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
    let cur = null;
    c.addEventListener("pointerdown", (e) => { const [x, y] = pt(e); SG.testo = (ov.querySelector("#ass-sg-txt") || {}).value || ""; if (SG.strumento === "testo") { if (SG.testo) { SG.forme.push({ t: "testo", x1: x, y1: y, c: SG.colore, s: SG.testo }); ridisegna(); } return; } cur = { t: SG.strumento, x1: x, y1: y, x2: x, y2: y, c: SG.colore, s: SG.strumento === "mano" ? "" : SG.testo, ...(SG.strumento === "mano" ? { p: [[x, y]] } : {}) }; c.setPointerCapture(e.pointerId); });
    c.addEventListener("pointermove", (e) => { if (!cur) return; [cur.x2, cur.y2] = pt(e);
      if (cur.t === "mano") cur.p.push([Math.round(cur.x2), Math.round(cur.y2)]);
      if (cur.t === "linea") { const dx = cur.x2 - cur.x1, dy = cur.y2 - cur.y1, a = Math.abs(Math.atan2(dy, dx) * 180 / Math.PI); if (a < 7 || a > 173) cur.y2 = cur.y1; else if (Math.abs(a - 90) < 7) cur.x2 = cur.x1; }
      ridisegna(cur); });
    const su = () => { if (cur && (cur.t === "mano" ? cur.p.length > 2 : Math.abs(cur.x2 - cur.x1) > 8 || Math.abs(cur.y2 - cur.y1) > 8)) SG.forme.push(cur); cur = null; ridisegna(); }; c.addEventListener("pointerup", su); c.addEventListener("pointercancel", su);
    ov.addEventListener("click", async (e) => { const b = e.target.closest("[data-sg],[data-sgc],[data-sgf]"); if (!b) return;
      if (b.dataset.sg) { SG.strumento = b.dataset.sg; ov.querySelectorAll("[data-sg]").forEach((x) => x.classList.toggle("on", x === b)); return; }
      if (b.dataset.sgc) { SG.colore = b.dataset.sgc; ov.querySelectorAll("[data-sgc]").forEach((x) => x.classList.toggle("on", x === b)); return; }
      const az = b.dataset.sgf;
      if (az === "annulla") { SG.forme.pop(); ridisegna(); return; }
      if (az === "chiudi") { chiudiSegna(); return; }
      if (az === "orig") { if (confirm("Tornare alla foto originale, senza segni?")) { f.id = f.orig; delete f.orig; delete f.forme; salvaLista(); chiudiSegna(); caricaDocs(p.id); } return; }
      if (az === "salva") { ridisegna(); const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.88)), id = nuovoId(), n = S.foto.indexOf(f) + 1;
        if (f.orig && f.id !== f.orig) { try { await window.delDocStudio(f.id); } catch (er) {} }
        await addDoc({ id, pid: p.id, nome: `Sopralluogo foto ${n} segnata.jpg`, mime: "image/jpeg", size: blob.size, blob, w: c.width, h: c.height, creato: Date.now(), escluso: true, priv: true, cat: "Foto e sopralluogo" });
        f.orig = f.orig || f.id; f.id = id; f.forme = SG.forme; salvaLista(); chiudiSegna(); caricaDocs(p.id); }
    });
  }
  function chiudiSegna() { const o = document.getElementById("ass-segna"); if (o) { o.remove(); return true; } return false; }
  window.chiudiSegna = chiudiSegna;
  async function difettiFoto(fotoId) {
    const p = pratica(A.aperta); if (!p || A.attesa) return; const S = sopr(p), f = S.foto.find((x) => x.id === fotoId); if (!f) return;
    const d = (A.docs[p.id] || []).find((x) => x.id === (f.orig || f.id)); if (!d) return;
    A.attesa = true; A.fotoStato = "L'assistente guarda la foto…"; A.errore = ""; aggiorna();
    try {
      const b64 = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.readAsDataURL(d.blob); });
      const r = await rispondi(`Foto del sopralluogo${f.nota ? " – nota del tecnico: " + f.nota : ""}. Trova i difetti visibili.`, { parti: [{ inline_data: { mime_type: d.mime || "image/jpeg", data: b64 } }], sistema: "Sei un tecnico esperto di patologie edilizie. Guarda la foto e individua i DIFETTI VISIBILI (crepe, fessure, distacchi, umidità, muffe, infiltrazioni, ruggine, ferri scoperti, rigonfiamenti, cedimenti, impianti non a norma). Rispondi SOLO con JSON valido, senza ``` né altro testo: {\"difetti\":[{\"box_2d\":[ymin,xmin,ymax,xmax],\"label\":\"nome breve del difetto (max 4 parole)\",\"gravita\":\"alta|media|bassa\"}],\"nota\":\"2-3 frasi: cosa si vede, possibili cause, cosa verificare\"}. Coordinate normalizzate 0-1000. Massimo 6 difetti. Se non vedi difetti, lista vuota e dillo nella nota. Non inventare: segna solo ciò che si vede davvero." });
      const j = JSON.parse(String(r.testo).replace(/^[^{]*/, "").replace(/[^}]*$/, ""));
      const img = new Image(); img.src = urlDoc(d); await img.decode().catch(() => {}); const W = img.naturalWidth || 1000, H = img.naturalHeight || 1000;
      const col = { alta: "#ef4444", media: "#facc15", bassa: "#2563eb" };
      const forme = (j.difetti || []).slice(0, 6).filter((x) => Array.isArray(x.box_2d) && x.box_2d.length === 4).map((x) => { const [y1, x1, y2, x2] = x.box_2d.map(Number); return { t: "riquadro", x1: x1 / 1000 * W, y1: y1 / 1000 * H, x2: x2 / 1000 * W, y2: y2 / 1000 * H, c: col[x.gravita] || "#ef4444", s: String(x.label || "difetto").slice(0, 40) }; });
      if (j.nota) { f.nota = [f.nota, "🤖 " + String(j.nota).slice(0, 400)].filter(Boolean).join("\n"); salvaLista(); }
      A.attesa = false; A.fotoStato = ""; aggiorna();
      if (forme.length) apriSegna(fotoId, [...(f.forme || []), ...forme]); else { A.errore = "L'assistente non ha trovato difetti evidenti in questa foto."; aggiorna(); }
    } catch (e) { A.attesa = false; A.fotoStato = ""; A.errore = e.message === "CHIAVE" ? "Serve la chiave gratuita di Google nelle impostazioni dello Studio." : "Non sono riuscito ad analizzare la foto ora: riprova tra poco."; aggiorna(); }
  }

  function renderAttrezzi(p) {
    const D = A.docs[p.id] || [], R = (p.imm || {}).rilievo, S = sopr(p), o = A.ocr && (!A.ocr.pid || A.ocr.pid === p.id) ? A.ocr : null;
    const vRil = A.campi["ass-t-ril"] != null ? A.campi["ass-t-ril"] : (R && R.testo) || "";
    let h = `<div class="ass-docs ass-attr"><b>📏 Rilievo a voce</b>
      <small class="ass-nota">Detta i vani con le misure, ad esempio: «altezza 2,70; soggiorno 5 per 4; cucina 3,5 per 3; bagno 6 metri quadri; balcone 1,5 per 4; cantina 3 per 2».</small>
      <div class="ass-tbox"><textarea id="ass-t-ril" rows="3" placeholder="Vani e misure…">${esc(vRil)}</textarea>${micT("ass-t-ril")}</div>
      <div class="ass-stato-az"><button class="mini on" data-ass-ril>🧮 Calcola superfici e volumi</button>${R ? `<button class="mini" data-ass-rilw>📝 Word</button><button class="mini" data-ass-rilcanc>Svuota</button>` : ""}</div>`;
    if (R) h += `<div class="ass-tabw"><table class="ass-ril"><tr><th>Vano</th><th>Misure</th><th>m²</th><th>h</th><th>m³</th></tr>${righeRilievo(R).map((r) => `<tr><td>${esc(r[0])}<small>${esc(r[5])}</small></td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td></tr>`).join("")}</table></div><div class="ass-calcres">${totRilievo(R).map(([k, v]) => `<div class="calc-riga"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}<small class="ass-nota">Misure nette dettate. Superficie commerciale indicativa secondo il DPR 138/1998 (balconi 30% fino a 25 m², accessori 25%, aree scoperte 10%): per la perizia usa le misure lorde.</small></div>`;
    if (R) h += `<div class="ass-schema"><b>📐 Schema dei locali</b><div class="ass-schema-svg">${schemaSVG(R)}</div><div class="ass-stato-az"><button class="mini" data-ass-schema="1">⬇️ Scarica immagine</button><button class="mini" data-ass-schema="0">📁 Metti nel Faldone</button><button class="mini" data-ass-schemapdf>📄 PDF nitido</button></div><small class="ass-nota">Ogni vano ha le sue misure; la disposizione non è quella reale. Finisce anche nel verbale di sopralluogo.</small></div>`;
    h += `</div><div class="ass-docs ass-attr"><b>📸 Sopralluogo</b><small class="ass-nota">Scatta le foto e detta una nota per ognuna: l'app prepara il verbale di sopralluogo in Word con le foto. Le foto restano sul telefono: solo se tocchi «🤖 Trova i difetti» quella foto viene mandata a Gemini per l'analisi (evita foto con persone o targhe).</small>
      <div class="ass-stato-az"><label class="mini ass-imp on">📷 Scatta<input type="file" accept="image/*" capture="environment" multiple id="ass-t-foto" hidden></label><label class="mini ass-imp">🖼️ Dalla galleria<input type="file" accept="image/*" multiple id="ass-t-fotog" hidden></label><button class="mini" data-ass-schizzo>✏️ Nuovo schizzo</button></div>
      <label class="ass-check"><label><input type="checkbox" data-ass-timbro${S.timbro === false ? "" : " checked"}> Scrivi data, ora e posizione GPS sulle foto</label></label>${A.fotoStato ? `<p class="ass-nota">⏳ ${esc(A.fotoStato)}</p>` : ""}`;
    S.foto.forEach((f, i) => { const d = D.find((x) => x.id === f.id); h += `<div class="ass-foto">${d ? `<img src="${urlDoc(d)}" alt="Foto ${i + 1}">` : `<div class="ass-foto-x">foto ${i + 1}</div>`}<div><small class="ass-fmeta">📅 ${f.ts ? quando(f.ts) : "—"}${f.gps ? ` · <a href="https://www.google.com/maps?q=${f.gps.lat},${f.gps.lon}" target="_blank" rel="noopener">📍 ${coord(f.gps)}</a>${f.gps.da === "telefono" ? " (dal telefono)" : ""}` : " · 📍 posizione non disponibile"}</small><div class="ass-tbox"><textarea id="ass-t-fn-${f.id}" rows="2" placeholder="Nota sulla foto ${i + 1} (cosa si vede, difetti, misure)…">${esc(f.nota || "")}</textarea>${micT("ass-t-fn-" + f.id)}</div><div class="ass-fbtn ass-fotoaz"><button class="mini" data-ass-segna="${f.id}">✏️ Segna</button><button class="mini" data-ass-difetti="${f.id}" ${A.attesa ? "disabled" : ""}>🤖 Trova i difetti</button><button class="mini" data-ass-fotodel="${f.id}" aria-label="Togli la foto">✕</button></div></div></div>`; });
    h += `<div class="ass-tbox"><textarea id="ass-t-snote" rows="3" placeholder="Note generali del sopralluogo (presenti, condizioni, cosa fare)…">${esc(S.note || "")}</textarea>${micT("ass-t-snote")}</div>`;
    if (S.testo) h += `<small class="ass-nota">✨ Testo del verbale (puoi correggerlo):</small><div class="ass-tbox"><textarea id="ass-t-stesto" rows="6">${esc(S.testo)}</textarea></div>`;
    const F = S.firme || {}, firma = (k, l) => `<div class="ass-firma"><small>${l}</small>${F[k] ? `<img src="${F[k]}" alt="Firma ${l}"><button class="mini" data-ass-firma="${k}">Rifai</button>` : `<button class="mini" data-ass-firma="${k}">✍️ Firma col dito</button>`}</div>`;
    h += `<div class="ass-firme">${firma("tecnico", "Il tecnico")}${firma("committente", "Il committente")}</div>`;
    h += `<div class="ass-stato-az"><button class="mini" data-ass-soprai ${A.attesa ? "disabled" : ""}>✨ Scrivi il verbale in bella</button><button class="mini on" data-ass-soprdoc>📝 Verbale Word con foto</button></div></div>`;
    h += `<div class="ass-docs ass-attr"><b>🔎 Leggi un documento</b><small class="ass-nota">Fotografa carta d'identità, codice fiscale o atto, oppure scegli la visura in PDF: il testo viene letto sul telefono e i dati vanno nel fascicolo del cliente. Niente viene inviato all'IA.</small>`;
    if (!o && A.ocrMappa === (pratica(A.aperta) || {}).id) { const im = pratica(A.aperta).imm || {}; h += `<div class="ass-calcres"><div class="ass-calcres-t">✅ Salvato nel fascicolo</div><small class="ass-nota">Dati catastali: ${esc([im.comune, im.foglio && "foglio " + im.foglio, im.particella && "particella " + im.particella, im.sub && "sub " + im.sub].filter(Boolean).join(", "))}. Controlla che cadano dove devono.</small><div class="ass-stato-az"><button class="mini on" data-ass-mappa>🗺️ Vedi sulla mappa</button></div></div>`; }
    if (!o) h += `<div class="ass-stato-az"><label class="mini ass-imp on">📷 Fotografa<input type="file" accept="image/*" capture="environment" id="ass-t-ocr" hidden></label><label class="mini ass-imp">📄 Scegli foto o PDF<input type="file" accept="image/*,application/pdf,.pdf" id="ass-t-ocrf" hidden></label></div>`;
    else if (o.stato) h += `<p class="ass-nota ass-ocr-wait" id="ass-ocr-stato">⏳ ${esc(o.stato)}</p>`;
    else { const tx = A.campi["ass-t-ocrtxt"] != null ? A.campi["ass-t-ocrtxt"] : o.testo, ed = estraiDati(prepOCR(tx)), L = [...Object.entries(ed.c), ...Object.entries(ed.im)];
      h += `<small class="ass-nota">Testo letto (correggi se serve):</small><div class="ass-tbox"><textarea id="ass-t-ocrtxt" rows="6">${esc(tx)}</textarea></div>
      <div class="ass-calcres"><div class="ass-calcres-t">Dati riconosciuti</div>${L.length ? L.map(([k, v]) => { const pr = rigaProva(v, tx.split("\n").filter((x) => x.trim())), fp = (A.ocrProva || {})[k];
        return `<div class="calc-riga"><span>${esc(({ nome: "Nome", nascita: "Nascita", rendita: "Rendita (€)", cf: "Codice fiscale", tel: "Telefono", email: "Email", indirizzo: "Indirizzo", comune: "Comune", foglio: "Foglio", particella: "Particella", sub: "Subalterno", categoria: "Categoria" })[k] || k)}</span><b>${esc(v)}</b></div>
        <div class="ass-prova">${pr ? `<small>📍 dal documento, riga ${pr.i + 1}: «${esc(pr.r.trim().slice(0, 160))}»${pr.sc < 1 ? " <i>(somiglia)</i>" : ""}</small>` : `<small>⚠️ non trovo la riga da cui viene: controlla a mano</small>`}${!o.pdf && (o.righe || []).length ? (fp ? `<img src="${fp}" alt="Prova dalla foto: ${esc(k)}">` : fp === "" ? `<small>non trovato nella foto</small>` : `<button class="mini" data-ass-ocrprova="${esc(k)}|${esc(v)}">📷 Fammelo vedere nella foto</button>`) : ""}</div>`; }).join("") : `<p class="ass-nota">Nessun dato riconosciuto: correggi il testo o salva solo la foto.</p>`}</div>
      <div class="ass-stato-az"><button class="mini on" data-ass-ocrok>✅ Salva nel fascicolo</button><button class="mini" data-ass-ocrno>Annulla</button></div>`; }
    return h + `</div>`;
  }
  async function aggiungiFotoSopr(files) {
    const p = pratica(A.aperta); if (!p) return; const S = sopr(p); let n = 0, tel;
    A.fotoStato = "Preparo le foto…"; aggiorna();
    for (const f of files) { if (!/^image\//.test(f.type)) continue; try {
      const ex = exifInfo(await f.slice(0, 262144).arrayBuffer()), ts = (ex.data || new Date(f.lastModified || Date.now())).getTime();
      let gps = ex.lat != null ? { lat: ex.lat, lon: ex.lon, da: "foto" } : null;
      if (!gps) { if (tel === undefined) tel = await posizioneTelefono(); if (tel) gps = { ...tel, da: "telefono" }; }
      const timbro = S.timbro === false ? "" : `${quando(ts)}${gps ? "  ·  " + coord(gps) : ""}`;
      const { blob, w, h } = await rimpicciolisci(f, 1600, timbro); const id = nuovoId();
      await addDoc({ id, pid: p.id, nome: `Sopralluogo foto ${S.foto.length + 1}.jpg`, mime: "image/jpeg", size: blob.size, blob, w, h, creato: Date.now(), escluso: true, priv: true });
      S.foto.push({ id, nota: "", d: Date.now(), ts, gps }); n++; } catch (e) {} }
    A.fotoStato = "";
    if (!n) A.errore = "Non riesco ad aprire queste foto."; salvaLista(); caricaDocs(p.id);
  }
  async function verbaleSopralluogo() {
    const p = pratica(A.aperta); if (!p) return; const S = sopr(p), D = A.docs[p.id] || [];
    if (!S.foto.length && !S.note && !S.testo) { A.errore = "Aggiungi almeno una foto o una nota."; aggiorna(); return; }
    const bl = [...intestaDocx(p, "Verbale di sopralluogo")];
    if (S.testo) bl.push({ p: compila(S.testo, p.id) }); else if (S.note) bl.push({ h: "Note" }, { p: S.note });
    if (S.foto.length) { bl.push({ h: "Documentazione fotografica" }); S.foto.forEach((f, i) => { const d = D.find((x) => x.id === f.id); if (d) bl.push({ img: { blob: d.blob, w: d.w || 1200, h: d.h || 900 }, didascalia: `Foto ${i + 1}${f.ts ? " – " + quando(f.ts) : ""}${f.gps ? ` – posizione ${coord(f.gps)} (https://www.google.com/maps?q=${f.gps.lat},${f.gps.lon})` : ""}${f.nota ? " – " + f.nota : ""}` }); }); }
    const Rr = (p.imm || {}).rilievo; if (Rr) { try { const sch = await svgInPng(schemaSVG(Rr)); bl.push({ h: "Schema dei locali" }, { img: { blob: sch.blob, w: sch.w, h: sch.h, ext: "png" }, didascalia: "Schema indicativo dei locali dal rilievo: ogni vano ha le sue misure, la posizione non è quella reale" }); } catch (e) {} }
    const F = S.firme || {}, g0 = (S.foto.find((f) => f.gps) || {}).gps;
    if (g0) bl.splice(1, 0, { p: `Posizione del sopralluogo: ${coord(g0)} – https://www.google.com/maps?q=${g0.lat},${g0.lon}`, size: 10 });
    bl.push({ h: "Firme" });
    for (const [k, l] of [["tecnico", "Il tecnico"], ["committente", "Il committente"]]) { bl.push({ p: l }); if (F[k]) { const bb = await (await fetch(F[k])).blob(); bl.push({ img: { blob: bb, w: 600, h: 220, ext: "png", max: 2160000 } }); } else bl.push({ p: "____________________________" }); }
    await consegnaDocx(p.id, "Verbale sopralluogo " + (p.titolo || ""), bl);
  }
  async function verbaleInBella() {
    const p = pratica(A.aperta); if (!p || A.attesa) return; const S = sopr(p);
    const note = [S.note && "Note generali: " + S.note, ...S.foto.map((f, i) => f.nota && `Foto ${i + 1}: ${f.nota}`)].filter(Boolean).join("\n");
    if (!note) { A.errore = "Detta prima qualche nota (generale o sulle foto)."; aggiorna(); return; }
    A.attesa = true; A.errore = ""; aggiorna();
    try { const r = await rispondi(`Appunti del sopralluogo:\n${note}`, { sistema: "Sei un tecnico (geometra/ingegnere) che redige il VERBALE DI SOPRALLUOGO partendo dagli appunti dettati in cantiere. Scrivi in italiano formale e asciutto, senza inventare nulla che non sia negli appunti: 1) Premessa (scopo del sopralluogo), 2) Stato dei luoghi, 3) Criticità e difformità rilevate (rimanda alle foto numerate), 4) Indicazioni e prossimi passi. Per i dati personali usa i segnaposto ricevuti così come sono. Niente titolo, niente firma." }); S.testo = r.testo; salvaLista(); }
    catch (e) { A.errore = e.message === "CHIAVE" ? "Serve la chiave gratuita di Google nelle impostazioni dello Studio." : "Non sono riuscito a scrivere il verbale ora: riprova tra poco."; }
    A.attesa = false; aggiorna();
  }
  function calcolaRilievo() {
    const p = pratica(A.aperta); if (!p) return; const testo = (A.campi["ass-t-ril"] != null ? A.campi["ass-t-ril"] : (($("#ass-t-ril") || {}).value || "")).trim();
    const R = parseRilievo(testo); if (!R.righe.length) { A.errore = "Non trovo misure: detta il nome del vano e le misure, es. «cucina 3,5 per 3»."; aggiorna(); return; }
    p.imm = p.imm || {}; p.imm.rilievo = { testo, ...R, d: Date.now() };
    p.fatti = (p.fatti || []).filter((f) => !f.ril); p.fatti.push({ t: `Rilievo: superficie utile netta ${f2r(R.tot.pri)} m², volume ${R.tot.vol ? f2r(R.tot.vol) + " m³" : "n.d."}, superficie commerciale circa ${f2r(R.tot.comm)} m² (${R.righe.length} vani)`, fig: p.fig, d: Date.now(), ril: true });
    salvaLista(); A.errore = ""; aggiorna();
  }
  // firma col dito: riquadro a tutto schermo, salvata come immagine nella pratica (solo sul telefono)
  function apriFirma(chi) {
    const p = pratica(A.aperta); if (!p) return; chiudiFirma();
    const ov = document.createElement("div"); ov.id = "ass-firma"; ov.className = "uscita on";
    ov.innerHTML = `<div class="uscita-box ass-firma-box"><b>${chi === "tecnico" ? "Firma del tecnico" : "Firma del committente"}</b><p class="uscita-p">Firma con il dito nel riquadro.</p><canvas width="600" height="220"></canvas><div class="uscita-az"><button class="pop-btn" data-f="canc">Cancella</button><button class="pop-btn" data-f="no">Annulla</button><button class="pop-btn uscita-si" data-f="ok">Salva</button></div></div>`;
    document.body.appendChild(ov);
    const c = ov.querySelector("canvas"), g = c.getContext("2d"); let giu = false, tratti = 0, ux = 0, uy = 0;
    g.lineWidth = 3.2; g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#0b1f4d";
    const pt = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
    c.addEventListener("pointerdown", (e) => { giu = true; tratti++; c.setPointerCapture(e.pointerId); const [x, y] = pt(e); ux = x; uy = y; g.lineWidth = e.pointerType === "pen" ? 1.2 + 4 * (e.pressure || 0.5) : 3.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.1, y + 0.1); g.stroke(); });
    c.addEventListener("pointermove", (e) => { if (!giu) return; const [x, y] = pt(e); if (e.pointerType === "pen") { g.lineWidth = 1.2 + 4 * (e.pressure || 0.5); g.beginPath(); g.moveTo(ux, uy); } g.lineTo(x, y); g.stroke(); ux = x; uy = y; }); // v311: con la penna il tratto segue la pressione
    const su = () => { giu = false; }; c.addEventListener("pointerup", su); c.addEventListener("pointercancel", su);
    ov.addEventListener("click", (e) => { const f = e.target.closest("[data-f]"); if (!f) return;
      if (f.dataset.f === "canc") { g.clearRect(0, 0, c.width, c.height); tratti = 0; return; }
      if (f.dataset.f === "ok" && tratti) { const S = sopr(p); S.firme = S.firme || {}; S.firme[chi] = c.toDataURL("image/png"); salvaLista(); }
      chiudiFirma(); aggiorna(); });
  }
  function chiudiFirma() { const o = document.getElementById("ass-firma"); if (o) { o.remove(); return true; } return false; }
  window.chiudiFirma = chiudiFirma;
  return { schemaPdf, schemaNelFaldone, apriSegna, chiudiSegna, difettiFoto, schemaSVG, aggiungiFotoSopr, apriFirma, calcolaRilievo, caricaPdfjs, caricaTesseract, chiudiFirma, consegnaDocx, creaDocx, exifInfo, intestaDocx, leggiDocumento, leggiPDF, micT, ocrBlob, parseRilievo, posizioneTelefono, prepOCR, renderAttrezzi, righeRilievo, rimpicciolisci, salvaCampo, salvaOCR, testoPDF, tiffInfo, totRilievo, verbaleInBella, verbaleSopralluogo, zipStore, sopr, urlDoc, f2r, CATN };
};
