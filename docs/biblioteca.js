/* 📚 Biblioteca dello studio (v230, idea 1 delle proposte ChatGPT scelta da Francesco l'11/12).
   Francesco carica norme, manuali, prezzari, regolamenti comunali (PDF o testo): l'app li legge SUL TELEFONO (pdf.js, e Tesseract
   per le pagine scansionate), li divide in pezzi con il numero di pagina e li tiene nel telefono (IndexedDB, c'è spazio).
   Quando fa una domanda ai tecnici, l'app cerca i pezzi giusti (parole + significato, se il modello «emb» del telefono è acceso)
   e li passa all'IA con l'obbligo di citare «Biblioteca: documento, p. N». Gratis, niente server.
   Privacy: i documenti segnati 🔒 riservati (e quelli dove l'app trova un codice fiscale) non vanno MAI alle IA online:
   li usa solo l'IA del telefono in modalità riservata. I documenti dei clienti vanno nella loro pratica, non qui. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const STOP = new Set("il lo la i gli le un uno una di a da in con su per tra fra e o ed ma se che chi cui non piu come del dello della dei degli delle al allo alla ai agli alle dal dallo dalla dai dagli dalle nel nello nella nei negli nelle sul sullo sulla sui sugli sulle col coi quale quali questo questa questi queste quello quella sono essere e stato stata ha hanno ad anche gia ogni sia nonche tale tali art comma lettera".split(" "));
  const parole = (t) => norm(t).split(" ").filter((w) => w.length > 1 && !STOP.has(w)).map((w) => (w.length > 5 ? w.slice(0, w.length - 1) : w)); // radice grezza: «edilizio/edilizia»
  const CF_RX = /\b[A-Z]{6}\d{2}[A-EHLMPRST]\d{2}[A-Z]\d{3}[A-Z]\b|\bIT\d{2}[A-Z]\d{10}[0-9A-Z]{12}\b|\bNATO A\s+[A-Z]|\bNATA A\s+[A-Z]|\bRESIDENTE (?:IN|A)\s+[A-Z]|\bPARTITA IVA:?\s*\d{11}\b/; // dati di una persona: CF, IBAN, «nato a», «residente in», P.IVA
  const S = { com: "", tipo: "PUC", fc: "", comuni: null, q: "", ris: null, busy: "", docs: [], conferma: "", errore: "" };
  let IDX = null; // indice in memoria: { pezzi: [...], df: Map, N, avgdl }

  // ---------- archivio nel telefono ----------
  let DBP = null;
  function db() {
    if (DBP) return DBP;
    DBP = new Promise((ok, ko) => {
      const r = indexedDB.open("sa_biblio", 1);
      r.onupgradeneeded = () => { const d = r.result; d.createObjectStore("doc", { keyPath: "id" }); const p = d.createObjectStore("pezzi", { keyPath: "id" }); p.createIndex("doc", "doc"); d.createObjectStore("file", { keyPath: "id" }); };
      r.onsuccess = () => ok(r.result); r.onerror = () => { DBP = null; ko(r.error); };
    });
    return DBP;
  }
  const tx = async (st, modo, fn) => { const d = await db(); return new Promise((ok, ko) => { const t = d.transaction(st, modo); let out; Promise.resolve(fn(t)).then((x) => { out = x; }); t.oncomplete = () => ok(out); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error || new Error("annullato")); }); };
  const tutti = (store) => tx([store], "readonly", (t) => new Promise((ok) => { const r = t.objectStore(store).getAll(); r.onsuccess = () => ok(r.result || []); }));
  // v383: letture a PAGINE con pausa (prima un solo getAll di tutti i pezzi bloccava il telefono 1-3 s) e lettura dei soli pezzi di un documento (chiave «id:N»)
  const pausa = () => new Promise((r) => { if (window.scheduler && window.scheduler.yield) window.scheduler.yield().then(r); else setTimeout(r, 0); });
  async function tuttiPag(store, n) {
    n = n || 250; const out = []; let ultimo = null;
    for (;;) {
      const parte = await tx([store], "readonly", (t) => new Promise((ok) => { const r = t.objectStore(store).getAll(ultimo == null ? null : IDBKeyRange.lowerBound(ultimo, true), n); r.onsuccess = () => ok(r.result || []); }));
      for (let i = 0; i < parte.length; i++) out.push(parte[i]);
      if (parte.length < n) break; ultimo = parte[parte.length - 1].id; await pausa();
    }
    return out;
  }
  const pezziDi = (id) => tx(["pezzi"], "readonly", (t) => new Promise((ok) => { const r = t.objectStore("pezzi").getAll(IDBKeyRange.bound(id + ":", id + ":\uffff")); r.onsuccess = () => ok(r.result || []); }));
  async function elenco() { S.docs = (await tutti("doc")).sort((a, b) => b.d - a.d); return S.docs; }

  // ---------- lettura dei file ----------
  const PDF_DIR = () => new URL("vendor/pdf/", location.href).href, OCR_DIR = () => new URL("vendor/ocr-7.0.0/", location.href).href;
  const script = (src, nome) => window[nome] ? Promise.resolve(window[nome]) : new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = () => (window[nome] ? ok(window[nome]) : ko(new Error("libreria non caricata"))); s.onerror = () => ko(new Error("libreria non raggiungibile")); document.head.appendChild(s); });
  async function pdfjs() { if (window.pdfjsLib) return window.pdfjsLib; const L = await (window.__pdfjsP = window.__pdfjsP || import(PDF_DIR() + "pdf.min.mjs").catch((e) => { window.__pdfjsP = null; throw e; })); L.GlobalWorkerOptions.workerSrc = PDF_DIR() + "pdf.worker.min.mjs"; window.pdfjsLib = L; return L; } // v425: PDF.js 6.x è un modulo
  function testoPagina(tc) {
    let out = "", y = null;
    tc.items.forEach((it) => { const yy = it.transform ? Math.round(it.transform[5]) : y; if (y !== null && Math.abs(yy - y) > 3) out += "\n"; else if (out && !/\s$/.test(out) && it.str && !/^\s/.test(it.str)) out += " "; out += it.str || ""; y = yy; });
    return out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  // pagine scansionate: un solo lettore Tesseract per tutto il documento, max 60 pagine
  async function leggiPDF(file, stato) {
    const L = await pdfjs(), doc = await L.getDocument({ data: new Uint8Array(await file.arrayBuffer()), wasmUrl: PDF_DIR() + "wasm/", isEvalSupported: false, disableFontFace: true }).promise;
    const pag = []; let ocrW = null, ocrN = 0;
    try {
      for (let n = 1; n <= doc.numPages; n++) {
        stato(`Leggo la pagina ${n} di ${doc.numPages}…`);
        const pg = await doc.getPage(n); let t = testoPagina(await pg.getTextContent());
        if (t.replace(/\s/g, "").length < 40 && ocrN < 60) {
          ocrN++; stato(`Pagina ${n} di ${doc.numPages} è una scansione: la leggo come foto…`);
          try {
            if (!ocrW) { const T = await script(OCR_DIR() + "tesseract.min.js", "Tesseract"), D = OCR_DIR(); ocrW = await T.createWorker("ita", 1, { workerPath: D + "worker.min.js", corePath: D, langPath: D, gzip: true }); }
            const vp = pg.getViewport({ scale: 2 }), c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height;
            await pg.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
            const r = await ocrW.recognize(c); t = ((r && r.data && r.data.text) || "").trim(); c.width = c.height = 0;
          } catch (e) { t = ""; }
        }
        pag.push(t); try { pg.cleanup(); } catch (e) {}
      }
    } finally { if (ocrW) try { await ocrW.terminate(); } catch (e) {} try { await doc.destroy(); } catch (e) {} }
    return pag;
  }
  async function leggi(file, stato) {
    if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") return leggiPDF(file, stato);
    if (/\.(txt|md|csv)$/i.test(file.name) || /^text\//.test(file.type)) { const t = await file.text(); const P = []; for (let i = 0; i < t.length; i += 3000) P.push(t.slice(i, i + 3000)); return P; } // «pagine» di 3000 caratteri
    if (window.LettoreOffice && window.LettoreOffice.sa(file)) return window.LettoreOffice.leggi(file, stato); // Word, Excel, PowerPoint, OpenDocument, RTF, EPUB (v400)
    throw new Error("formato non letto: carica un PDF, un file di testo, Word, Excel, PowerPoint, RTF o EPUB");
  }
  // pezzi di ~900 caratteri con un po' di sovrapposizione, sempre con la pagina
  function pezzi(pagine) {
    const out = [];
    pagine.forEach((t, i) => {
      const s = String(t || "").replace(/\s+/g, " ").trim(); if (s.length < 30) return;
      for (let a = 0; a < s.length; a += 750) { let b = Math.min(s.length, a + 900); const sp = s.lastIndexOf(" ", b); if (b < s.length && sp > a + 500) b = sp; out.push({ pag: i + 1, t: s.slice(a, b) }); if (b >= s.length) break; }
    });
    return out;
  }
  const embOn = () => !!(window.Locale && Locale.attivo && Locale.attivo("emb") && Locale.vettoriBiblio);

  // 🤖 v238 BIBLIOTECA CHE SI RIEMPIE DA SOLA (Francesco: «ho pochi documenti, vorrei che fosse popolata dall'IA o in altro modo»): dai dati pubblici che i bot
  // dell'app leggono già ogni giorno entrano nella Biblioteca (solo ricerca per parole, niente IA, niente invio): le norme di edilizia (articolo per articolo,
  // da Normattiva), le novità normative degli ultimi 120 giorni (con la fonte) e le sentenze TAR/Consiglio di Stato recenti. Hanno il marchio «🤖 automatico»,
  // si aggiornano una volta a settimana e si possono togliere. Le IA non scrivono documenti: leggono quelli veri e li citano (articolo o sentenza).
  const AUTO_G = 7 * 864e5;
  const getJ = async (u) => { try { const r = await fetch(u, { cache: "no-cache" }); return r.ok ? await r.json() : null; } catch (e) { return null; } };
  function pezziTesto(testo, rif) { // un articolo o una voce: se è lungo si divide con un po' di sovrapposizione, ogni parte con lo stesso riferimento
    const s = String(testo || "").replace(/\s+/g, " ").trim(), out = []; if (s.length < 20) return out;
    for (let a = 0; a < s.length; a += 750) { let b = Math.min(s.length, a + 900); const sp = s.lastIndexOf(" ", b); if (b < s.length && sp > a + 500) b = sp; out.push({ rif, t: (a ? "(segue) " : "") + s.slice(a, b) }); if (b >= s.length) break; }
    return out;
  }
  async function salvaAuto(id, nome, fonte, P) {
    if (!P.length) return 0;
    const doc = { id, nome, file: "", tipo: "auto", dim: P.reduce((n, x) => n + x.t.length, 0), pagine: P.length, pezzi: P.length, comune: "", piano: "", d: Date.now(), riservato: false, cf: false, sig: false, auto: true, fonte };
    await tx(["doc", "pezzi", "file"], "readwrite", (t) => {
      const ps = t.objectStore("pezzi"); t.objectStore("doc").put(doc);
      P.forEach((x, i) => ps.put({ id: id + ":" + i, doc: id, pag: i + 1, rif: x.rif, t: x.t, v: null }));
    });
    return P.length;
  }
  async function riempiAuto(stato) {
    const dire = (m) => { S.busy = m; if (stato) stato(m); render(); };
    const vecchi = (await tutti("doc")).filter((d) => d.auto).map((d) => d.id); let n = 0, doc = 0;
    const fatte = [];
    dire("Leggo le norme…");
    const I = await getJ("data/norme/indice.json");
    if (I && Array.isArray(I.atti)) for (const a of I.atti) {
      const j = await getJ(`data/norme/${a.id}.json`); if (!j || !Array.isArray(j.articoli)) continue;
      const P = []; j.articoli.forEach((x) => pezziTesto(`${x.t ? x.t + ". " : ""}${x.x}`, "art. " + x.n).forEach((y) => P.push(y)));
      fatte.push(["auto:norma:" + a.id, j.nome || a.nome, "Normattiva, tramite il corpus pubblico italia-corpus (non è il testo ufficiale)", P]);
    }
    dire("Leggo le novità normative…");
    const N = await getJ("data/news.json");
    if (N && Array.isArray(N.notizie)) {
      const lim = Date.now() - 120 * 864e5, P = [];
      N.notizie.filter((x) => x.normativa && Date.parse(x.pubblicata || x.visto) >= lim).sort((a, b) => String(b.pubblicata).localeCompare(String(a.pubblicata))).slice(0, 300)
        .forEach((x) => pezziTesto(`${x.titolo}. ${x.sintesi || ""}`, `${x.fonte_nome || "notizia"} del ${String(x.pubblicata || "").slice(0, 10).split("-").reverse().join("/")}`).forEach((y) => P.push(y)));
      fatte.push(["auto:novita", "Novità normative degli ultimi 120 giorni", "Le fonti della rassegna (titolo e sintesi; il testo completo è nella notizia)", P]);
    }
    dire("Leggo le sentenze…");
    const Se = await getJ("data/sentenze.json");
    if (Se && Array.isArray(Se.sentenze)) {
      const P = []; Se.sentenze.forEach((x) => pezziTesto(`${x.sede} ${x.tipo} n. ${x.num} del ${String(x.data || "").split("-").reverse().join("/")}: ${x.oggetto || ""}. Esito: ${x.esito || "—"}. ${x.estratto || ""}`, `${x.sede} n. ${x.num}/${String(x.data || "").slice(0, 4)}`).forEach((y) => P.push(y)));
      fatte.push(["auto:sentenze", "Sentenze TAR e Consiglio di Stato recenti", "Giustizia amministrativa (open data): estratti, il testo intero è sul sito", P]);
    }
    if (!fatte.some((f) => f[3].length)) { S.busy = ""; throw new Error("i dati pubblici non sono raggiungibili (servono la rete e che i bot li abbiano già letti)"); }
    for (const id of vecchi) await elimina(id); // si rimpiazza solo ora che i dati nuovi sono arrivati
    for (const [id, nome, fonte, P] of fatte) { const k = await salvaAuto(id, nome, fonte, P); if (k) { n += k; doc++; } }
    IDX = null; try { localStorage.setItem("bib_auto_d", String(Date.now())); } catch (e) { /* senza memoria */ }
    S.busy = ""; if (window.Registro) window.Registro.annota("biblioteca", `Biblioteca aggiornata da sola: ${doc} raccolte, ${n} pezzi`);
    return { doc, n };
  }
  async function autoSeServe() {
    if (localStorage.getItem("bib_auto") === "0") return;
    const d = +localStorage.getItem("bib_auto_d") || 0; if (Date.now() - d < AUTO_G) return;
    if (S.autoInCorso) return; S.autoInCorso = true;
    try { await riempiAuto(); await elenco(); } catch (e) { S.errore = "Riempimento automatico: " + (window.Italiano ? Italiano.traduci(String(e.message || e)) : String(e.message || e)); } finally { S.autoInCorso = false; }
    render();
  }
  // 🏛️ v235 archivio dei piani per Comune: ogni documento può avere il Comune (uno dei 550 della Campania) e il tipo (PUC, PUA, RUEC...)
  const TIPI = ["PUC", "PRG", "PUA", "RUEC", "Norme tecniche", "Piano paesaggistico", "Altro"];
  const nc = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  async function nomiComuni() {
    if (S.comuni) return S.comuni;
    try { const r = await fetch("data/confini_campania.json"); const j = r.ok ? await r.json() : null; S.comuni = j && Array.isArray(j.comuni) ? j.comuni.map((c) => c.n).sort((a, b) => a.localeCompare(b, "it")) : []; } catch (e) { S.comuni = []; }
    return S.comuni;
  }
  async function perComune(nome) { const k = nc(nome); if (!k) return []; return (await tutti("doc")).filter((d) => d.comune && nc(d.comune) === k).sort((a, b) => b.d - a.d); }
  async function etichetta(id, comune, tipo) { const d = (await tutti("doc")).find((x) => x.id === id); if (!d) return; d.comune = String(comune || "").trim().slice(0, 60); if (tipo) d.piano = tipo; await tx(["doc"], "readwrite", (t) => t.objectStore("doc").put(d)); IDX = null; }
  async function aggiungi(file, riservato, meta) {
    if (file.size > 150 * 1048576) throw new Error("file troppo grande (oltre 150 MB): dividilo in parti");
    const stato = (m) => { S.busy = `${file.name}: ${m}`; render(); };
    const pagine = await leggi(file, stato), P = pezzi(pagine);
    if (!P.length) throw new Error("non ho trovato testo (forse è un'immagine senza scritte leggibili)");
    const id = "b" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), cf = CF_RX.test(pagine.join(" ").toUpperCase());
    let V = null;
    if (embOn()) { try { V = []; for (let i = 0; i < P.length; i += 32) { stato(`Capisco il significato… ${Math.min(100, Math.round((i / P.length) * 100))}%`); V.push(...(await Locale.vettoriBiblio(P.slice(i, i + 32).map((x) => x.t), "p"))); } } catch (e) { V = null; } }
    const nome = file.name.replace(/\.[a-z0-9]+$/i, "");
    // v262: stesso nome di un documento già in uso = nuova versione; la vecchia resta nell'archivio ma non entra più nelle ricerche
    const prev = (await tutti("doc")).find((x) => !x.auto && !x.rimpiazzato && nc(x.nome) === nc(nome));
    let sch = null; try { sch = window.LettoreOffice ? window.LettoreOffice.scheda(pagine[0], file.name) : null; } catch (x) { /* la scheda è solo un aiuto */ }
    const doc = { sch, id, nome, file: file.name, tipo: file.type || "", dim: file.size, pagine: pagine.length, pezzi: P.length, comune: String((meta && meta.comune) || (prev && prev.comune) || "").trim().slice(0, 60), piano: (meta && meta.tipo) || (prev && prev.piano) || "", d: Date.now(), riservato: !!(riservato || cf || (prev && prev.riservato)), cf, sig: !!V };
    if (prev) { doc.serie = prev.serie || prev.id; doc.ver = (prev.ver || 1) + 1; }
    await tx(["doc", "pezzi", "file"], "readwrite", (t) => {
      if (prev) t.objectStore("doc").put({ ...prev, serie: doc.serie, ver: prev.ver || 1, rimpiazzato: id });
      t.objectStore("doc").put(doc); t.objectStore("file").put({ id, blob: file });
      const ps = t.objectStore("pezzi"); P.forEach((x, i) => ps.put({ id: id + ":" + i, doc: id, pag: x.pag, t: x.t, v: V && V[i] ? Float32Array.from(V[i]) : null }));
    });
    IDX = null; try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
    return doc;
  }
  async function elimina(id) {
    const prima = (await tutti("doc")).filter((x) => x.rimpiazzato === id);
    await tx(["doc", "pezzi", "file"], "readwrite", (t) => new Promise((ok) => {
      t.objectStore("doc").delete(id); t.objectStore("file").delete(id);
      prima.forEach((x) => t.objectStore("doc").put({ ...x, rimpiazzato: "" })); // se tolgo l'ultima versione, torna in uso la precedente
      const r = t.objectStore("pezzi").index("doc").openKeyCursor(IDBKeyRange.only(id));
      r.onsuccess = () => { const c = r.result; if (c) { t.objectStore("pezzi").delete(c.primaryKey); c.continue(); } else ok(); };
    }));
    IDX = null;
  }
  // testo intero di un documento (per il confronto di due versioni in Norme): i pezzi in ordine, tolta la parte ripetuta tra un pezzo e il successivo
  async function testo(id) {
    const P = (await pezziDi(id)).filter((p) => p.doc === id).sort((a, b) => (+a.id.split(":").pop()) - (+b.id.split(":").pop()));
    let out = "";
    for (const p of P) {
      let k = Math.min(250, out.length, p.t.length);
      while (k > 20 && out.slice(-k) !== p.t.slice(0, k)) k--;
      out += (out ? " " : "") + (k > 20 ? p.t.slice(k) : p.t);
    }
    return out;
  }
  // v297: il testo in pezzi con il numero di pagina, senza le sovrapposizioni, per la lettura a voce
  async function leggibile(id) {
    const P = (await pezziDi(id)).filter((p) => p.doc === id).sort((a, b) => (+a.id.split(":").pop()) - (+b.id.split(":").pop())), out = []; let prec = "";
    for (const p of P) { let k = Math.min(250, prec.length, p.t.length); while (k > 20 && prec.slice(-k) !== p.t.slice(0, k)) k--; const t = k > 20 ? p.t.slice(k) : p.t; prec = p.t; if (t.trim()) out.push({ pag: p.pag || 1, t }); }
    return out;
  }
  // v262: archivio delle versioni. Rimetto in uso una versione vecchia (le altre della stessa serie vanno nell'archivio)
  async function rimettiInUso(id) {
    const T = await tutti("doc"), d = T.find((x) => x.id === id); if (!d || !d.serie) return false;
    await tx(["doc"], "readwrite", (t) => { T.filter((x) => x.serie === d.serie).forEach((x) => t.objectStore("doc").put({ ...x, rimpiazzato: x.id === id ? "" : id })); });
    IDX = null; return true;
  }
  async function cosaCambia(id) { // confronto con la versione subito prima
    const T = await tutti("doc"), d = T.find((x) => x.id === id); if (!d || !d.serie) return null;
    const pr = T.filter((x) => x.serie === d.serie && (x.ver || 1) < (d.ver || 1)).sort((a, b) => (b.ver || 1) - (a.ver || 1))[0]; if (!pr) return null;
    const [a, b] = [await testo(pr.id), await testo(id)];
    const N = window.Norme; if (!N || !N._confrontaFrasi) return { da: pr.ver || 1, a: d.ver, html: "", agg: 0, tol: 0, nonConfronto: true };
    const r = N._confrontaFrasi(a, b); if (!r) return { da: pr.ver || 1, a: d.ver, html: "", agg: 0, tol: 0, troppo: true };
    return { da: pr.ver || 1, a: d.ver, ...r };
  }
  async function cambiaRiservato(id, v) {
    const d = (await tutti("doc")).find((x) => x.id === id); if (!d) return;
    if (!v && d.cf) { S.errore = "In questo documento ho trovato dati di una persona (codice fiscale, IBAN, «nato a»…): resta riservato, non va alle IA online."; return; }
    d.riservato = !!v; await tx(["doc"], "readwrite", (t) => t.objectStore("doc").put(d));
  }

  // ---------- ricerca (parole con BM25 + significato) ----------
  let IDXP = null;
  async function indice() {
    if (IDX) return IDX; if (IDXP) return IDXP;
    IDXP = (async () => {
      const [D0, P] = await Promise.all([tutti("doc"), tuttiPag("pezzi")]), D = D0.filter((x) => !x.rimpiazzato), DM = new Map(D.map((d) => [d.id, d])), df = new Map(), L = [];
      let t0 = performance.now(), somma = 0;
      for (let i = 0; i < P.length; i++) {
        const p = P[i]; if (!DM.has(p.doc)) continue;
        const w = parole(p.t), tf = new Map(); w.forEach((x) => tf.set(x, (tf.get(x) || 0) + 1)); tf.forEach((_, x) => df.set(x, (df.get(x) || 0) + 1)); L.push({ ...p, len: w.length, tf, d: DM.get(p.doc) }); somma += w.length;
        if (performance.now() - t0 > 12) { await pausa(); t0 = performance.now(); } // a fette da 12 ms: l'app resta fluida
      }
      IDX = { pezzi: L, df, N: L.length || 1, avgdl: somma / (L.length || 1) };
      return IDX;
    })().finally(() => { IDXP = null; });
    return IDXP;
  }
  async function cerca(q, opz = {}) {
    if (opz.sePronto && !IDX) { if (!IDXP && (window.requestIdleCallback || setTimeout)) (window.requestIdleCallback || setTimeout)(() => { indice().catch(() => {}); }, { timeout: 4000 }); return []; }
    const I = await indice(); if (!I.pezzi.length || !String(q || "").trim()) return [];
    const Q = [...new Set(parole(q))], k1 = 1.2, b = 0.75;
    let qv = null; if (embOn() && I.pezzi.some((p) => p.v)) { try { [qv] = await Locale.vettoriBiblio([q], "q"); } catch (e) { qv = null; } }
    const R = [];
    for (const p of I.pezzi) {
      if (p.d.riservato && !opz.riservati) continue;
      if (opz.comune && nc(p.d.comune) !== nc(opz.comune)) continue;
      let s = 0; for (const w of Q) { const f = p.tf.get(w); if (!f) continue; const idf = Math.log(1 + (I.N - I.df.get(w) + 0.5) / (I.df.get(w) + 0.5)); s += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * (p.len / I.avgdl))); }
      let sem = 0; if (qv && p.v) { for (let i = 0; i < qv.length; i++) sem += qv[i] * p.v[i]; }
      const tot = s + (sem > 0.78 ? (sem - 0.78) * 40 : 0); // il significato conta solo quando è davvero vicino
      if (tot > 0) R.push({ id: p.id, doc: p.doc, nome: p.d.nome, pag: p.pag, rif: p.rif || "", t: p.t, s: tot, rs: !!p.d.riservato });
    }
    R.sort((x, y) => y.s - x.s);
    const out = [], perDoc = {}; for (const r of R) { if ((perDoc[r.doc] = (perDoc[r.doc] || 0) + 1) > 3) continue; out.push(r); if (out.length >= (opz.n || 8)) break; } // max 3 pezzi per documento
    return out;
  }
  // blocco da dare all'IA (rispondi in assistenti.js). Online: mai i riservati. Soglia minima, per non riempire il prompt di rumore.
  // v419: anche i documenti caricati o scaricati possono nascondere frasi-comando: si tolgono prima che il testo arrivi all'IA
  const pulisci = (t, nome) => { if (!window.Difesa) return t; const q = window.Difesa.racchiudi(t, "il documento «" + String(nome || "").slice(0, 40) + "»"); return q.testo; };
  async function contesto(q, opz = {}) {
    if (!(await tutti("doc")).length) return "";
    const R = (await cerca(q, { riservati: !!opz.riservati, n: opz.n || 4 })).filter((r) => r.s >= 2.5);
    if (!R.length) return "";
    const lim = opz.max || 900;
    return "\n\n=== BIBLIOTECA DELLO STUDIO (pezzi dei documenti caricati dal titolare: se servono, usali e CITA sempre così «(Biblioteca: nome del documento, p. N)» oppure, se indicato, con l'articolo o la sentenza («art. 6»); se non c'entrano, ignorali) ===\n"
      + R.map((r, i) => `[B${i + 1}] ${r.nome}, ${r.rif || "p. " + r.pag}: ${pulisci(r.t.slice(0, lim), r.nome)}`).join("\n") + (window.Difesa ? "\n" + window.Difesa.AVVISO : "");
  }

  // ---------- pannello (Altro → Biblioteca) ----------
  const dimTxt = (n) => n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " kB";
  const evidenzia = (t, q) => { const Q = [...new Set(norm(q).split(" ").filter((w) => w.length > 3))]; let h = esc(t.slice(0, 420)); Q.forEach((w) => { h = h.replace(new RegExp("(" + w.slice(0, Math.max(4, w.length - 1)).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[a-zà-ÿ]*)", "gi"), "<mark>$1</mark>"); }); return h; };
  function render() {
    const o = $("#bib-ov"); if (!o) return;
    const att = document.activeElement && document.activeElement.id, pos = att && document.activeElement.selectionStart;
    const D = S.docs, tot = D.reduce((s, d) => s + (d.dim || 0), 0);
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>📚 Biblioteca dello studio</b><button class="mini" data-bib-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Carica norme, manuali, prezzari e regolamenti (PDF anche scansionati, o testo). Restano nel telefono; quando chiedi qualcosa ai tecnici, leggono i pezzi giusti e <b>citano la pagina</b>. I documenti dei clienti mettili nella loro pratica, non qui.</p>
      <label class="pop-btn bib-carica">📎 Carica documenti<input id="bib-file" type="file" accept="application/pdf,.pdf,.txt,.md,.csv,.docx,.pptx,.xlsx,.xls,.ods,.odt,.odp,.rtf,.epub,text/plain" multiple hidden></label>
      <label class="ass-chk"><input type="checkbox" id="bib-auto"${localStorage.getItem("bib_auto") === "0" ? "" : " checked"}> 🤖 <b>Riempi da sola</b> con norme di edilizia, novità normative e sentenze (si aggiorna una volta a settimana)</label>
      <div class="hm-es"><button class="chip" data-bib-aggiorna>🤖 Aggiorna adesso</button></div>
      <div class="bib-meta"><input id="bib-com" list="bib-comuni" class="ass-in" placeholder="Comune del piano (facoltativo)" value="${esc(S.com)}" autocomplete="off"><select id="bib-tipo" class="ass-in">${TIPI.map((t) => `<option${S.tipo === t ? " selected" : ""}>${t}</option>`).join("")}</select><datalist id="bib-comuni">${(S.comuni || []).map((c) => `<option value="${esc(c)}">`).join("")}</datalist></div>
      <label class="ass-chk"><input type="checkbox" id="bib-ris"> 🔒 Riservati: non vanno mai alle IA online (solo all'IA del telefono)</label>
      ${S.msgAuto ? `<p class="ass-nota">✅ ${esc(S.msgAuto)}</p>` : ""}${S.busy ? `<p class="bib-busy">⏳ ${esc(S.busy)}</p>` : ""}${S.errore ? `<p class="bib-err">⚠️ ${esc(S.errore)}</p>` : ""}
      ${D.some((d) => d.comune) ? `<label class="ass-nota">Cerca solo nei documenti di: <select id="bib-fc" class="ass-in"><option value="">tutti</option>${[...new Set(D.filter((d) => d.comune).map((d) => d.comune))].sort().map((c) => `<option${S.fc === c ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></label>` : ""}
      <form data-bib-form class="hm-barra"><input id="bib-q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Cerca nei documenti (es. distanze tra fabbricati)" value="${esc(S.q)}"><button class="hm-vai" aria-label="Cerca">🔍</button></form>
      ${S.ris ? (S.ris.length ? `<div class="bib-ris">${S.ris.map((r) => `<div class="bib-r"><b>${esc(r.nome)}</b> · ${esc(r.rif || "p. " + r.pag)}${r.rs ? " · 🔒" : ""}<p>${evidenzia(r.t, S.q)}…</p><button class="mini" data-bib-apri="${esc(r.doc)}">Apri il documento</button></div>`).join("")}
        <div class="hm-es"><button class="chip on" data-bib-chiedi>💬 Chiedi a un tecnico con questi documenti</button></div></div>` : `<p class="ass-nota">Nessun pezzo trovato per «${esc(S.q)}».</p>`) : ""}
      <h3 class="bib-h">${D.length ? `${D.length} document${D.length === 1 ? "o" : "i"} · ${dimTxt(tot)}` : "Ancora nessun documento"}</h3>
      ${D.map((d) => `<div class="ass-comp bib-doc"><span><b>${d.riservato ? "🔒 " : ""}${esc(d.nome)}</b><small>${d.sch && !d.auto && (d.sch.ente || d.sch.data) ? esc([d.sch.ente, d.sch.data ? new Date(d.sch.data).toLocaleDateString("it-IT") : ""].filter(Boolean).join(" · ")) + " · " : ""}${d.auto ? "🤖 automatico · " + esc(d.fonte || "") + " · " : ""}${d.comune ? `🏛️ ${esc(d.comune)}${d.piano ? " · " + esc(d.piano) : ""} · ` : ""}${d.auto ? d.pezzi + " voci" : d.pagine + " pagine · " + d.pezzi + " pezzi"} · ${dimTxt(d.dim || 0)} · ${new Date(d.d).toLocaleDateString("it-IT")}${d.ver > 1 || d.rimpiazzato ? ` · versione ${d.ver || 1}${d.rimpiazzato ? " (archivio, non usata)" : ""}` : ""}${d.sig ? " · capisce il significato" : ""}${d.cf ? " · contiene dati personali" : ""}</small></span>
        <span class="ass-locb"><button class="mini" data-bib-voce="${esc(d.id)}" aria-label="Leggi a voce">🔊 Leggi</button>${d.auto ? "" : `<button class="mini" data-bib-apri="${esc(d.id)}">Apri</button><button class="mini" data-bib-com="${esc(d.id)}">${d.comune ? "Cambia Comune" : "Comune…"}</button><button class="mini" data-bib-ris="${esc(d.id)}">${d.riservato ? "Rendi normale" : "Rendi riservato"}</button>${d.rimpiazzato ? `<button class="mini" data-bib-riusa="${esc(d.id)}">Rimetti in uso</button>` : ""}${d.ver > 1 && !d.rimpiazzato ? `<button class="mini" data-bib-diff="${esc(d.id)}">Cosa è cambiato</button>` : ""}`}<button class="mini" data-bib-via="${esc(d.id)}">${S.conferma === d.id ? "Sicuro? Tocca ancora" : "🗑️"}</button></span>${S.diff && S.diff.id === d.id ? `<span class="bib-ed" data-bib-diffbox>${S.diff.r ? (S.diff.r.nonConfronto || S.diff.r.troppo ? `Non riesco a confrontare le versioni ${S.diff.r.da} e ${S.diff.r.a} (testo troppo lungo).` : `<b>Dalla versione ${S.diff.r.da} alla ${S.diff.r.a}</b>: ${S.diff.r.agg} frasi nuove, ${S.diff.r.tol} tolte.${S.diff.r.html || ""}`) : "Nessuna versione precedente da confrontare."}</span>` : ""}${S.editCom === d.id ? `<span class="bib-ed"><input id="bib-dcom" list="bib-comuni" class="ass-in" placeholder="Comune" value="${esc(S.com2)}" autocomplete="off"><select id="bib-dtipo" class="ass-in">${TIPI.map((t) => `<option${d.piano === t ? " selected" : ""}>${t}</option>`).join("")}</select><button class="mini" data-bib-dsalva>Salva</button></span>` : ""}</div>`).join("")}
      ${D.length && !embOn() ? `<p class="ass-nota">Suggerimento: in Studio → Avvisi → IA sul telefono accendi «${esc(window.Locale && Locale.M && Locale.M.emb ? Locale.M.emb.nome : "modello del significato")}»: i documenti caricati dopo si trovano anche con parole diverse.</p>` : ""}</div>`;
    if (att) { const el = document.getElementById(att); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) {} } }
  }
  async function apri(opz) {
    if (opz && opz.comune) { S.com = opz.comune; S.tipo = opz.tipo || "PUC"; }
    nomiComuni().then(() => render());
    let o = $("#bib-ov"); if (!o) { o = document.createElement("div"); o.id = "bib-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Biblioteca dello studio"); document.body.appendChild(o); }
    document.body.style.overflow = "hidden"; S.errore = ""; render(); try { await elenco(); } catch (e) { S.errore = "Archivio del telefono non disponibile: " + (window.Italiano ? Italiano.traduci(String(e.message || e)) : String(e.message || e)); } render(); autoSeServe();
  }
  function chiudi() { const o = $("#bib-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }

  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-biblioteca]")) { apri(); return; }
    if (!b("#bib-ov")) return;
    if (b("[data-bib-x]")) { chiudi(); return; }
    const vv = b("[data-bib-voce]"); if (vv) { const d = S.docs.find((x) => x.id === vv.dataset.bibVoce); if (d && window.Lettura) window.Lettura.avvia(d.id, d.nome, !!d.riservato); return; }
    const ap = b("[data-bib-apri]"); if (ap) { const f = await tx(["file"], "readonly", (t) => new Promise((ok) => { const r = t.objectStore("file").get(ap.dataset.bibApri); r.onsuccess = () => ok(r.result); })); const d = S.docs.find((x) => x.id === ap.dataset.bibApri); if (f && f.blob && window.LettoreOffice && await window.LettoreOffice.mostra(f.blob, (d && d.nome) || "Documento")) return; if (f && f.blob && window.Visore) window.Visore.apri(f.blob, (d && d.nome) || "Documento"); return; }
    const dc = b("[data-bib-com]"); if (dc) { const d = S.docs.find((x) => x.id === dc.dataset.bibCom); S.editCom = dc.dataset.bibCom; S.com2 = (d && d.comune) || ""; render(); const i = $("#bib-dcom"); if (i) i.focus(); return; }
    const ds = b("[data-bib-dsalva]"); if (ds) { await etichetta(S.editCom, ($("#bib-dcom") || {}).value, ($("#bib-dtipo") || {}).value); S.editCom = ""; await elenco(); render(); return; }
    const df = b("[data-bib-diff]"); if (df) { const id = df.dataset.bibDiff; S.diff = S.diff && S.diff.id === id ? null : { id, r: await cosaCambia(id) }; render(); return; }
    const ru = b("[data-bib-riusa]"); if (ru) { await rimettiInUso(ru.dataset.bibRiusa); S.ris = null; S.diff = null; await elenco(); render(); return; }
    const rs = b("[data-bib-ris]"); if (rs) { const d = S.docs.find((x) => x.id === rs.dataset.bibRis); S.errore = ""; await cambiaRiservato(rs.dataset.bibRis, !(d && d.riservato)); IDX = null; await elenco(); render(); return; }
    const via = b("[data-bib-via]"); if (via) { const id = via.dataset.bibVia; if (S.conferma !== id) { S.conferma = id; render(); return; } S.conferma = ""; await elimina(id); S.ris = null; await elenco(); render(); return; }
    if (b("[data-bib-aggiorna]")) { S.errore = ""; try { const r = await riempiAuto(); S.errore = ""; S.msgAuto = `Fatto: ${r.doc} raccolte, ${r.n} pezzi.`; } catch (x) { S.errore = x.message || String(x); } await elenco(); render(); return; }
    if (b("[data-bib-chiedi]")) { const q = S.q; chiudi(); if (window.chiediAlVolo) window.chiediAlVolo(q); return; }
  });
  document.addEventListener("submit", async (e) => {
    if (!e.target.closest || !e.target.closest("[data-bib-form]")) return; e.preventDefault();
    S.q = ($("#bib-q") || {}).value || ""; S.ris = S.q.trim() ? await cerca(S.q, { riservati: true, comune: S.fc }) : null; render();
  });
  document.addEventListener("change", async (e) => {
    if (e.target && e.target.id === "bib-auto") { try { localStorage.setItem("bib_auto", e.target.checked ? "1" : "0"); } catch (x) { /* senza memoria */ } return; }
    if (e.target && e.target.id === "bib-com") { S.com = e.target.value; return; }
    if (e.target && e.target.id === "bib-tipo") { S.tipo = e.target.value; return; }
    if (e.target && e.target.id === "bib-fc") { S.fc = e.target.value; if (S.q.trim()) S.ris = await cerca(S.q, { riservati: true, comune: S.fc }); render(); return; }
    if (!e.target || e.target.id !== "bib-file") return;
    const F = [...(e.target.files || [])], ris = !!($("#bib-ris") || {}).checked; S.errore = "";
    for (const f of F) { try { await aggiungi(f, ris, { comune: S.com, tipo: S.com ? S.tipo : "" }); } catch (x) { S.errore = `${f.name}: ${x.message || x}`; } }
    S.busy = ""; await elenco(); render();
  });

  setTimeout(() => { try { autoSeServe(); } catch (e) { /* mai fermare l'app */ } }, 25000); // a app avviata e tranquilla: se la Biblioteca non è aggiornata da una settimana si riempie da sola
  // per il backup completo: tutto l'archivio (schede, pezzi di testo, file originali) e il rimetterlo a posto senza toccare quello che c'è già
  async function esportaTutto() { return { doc: await tutti("doc"), pezzi: await tutti("pezzi"), file: await tutti("file") }; }
  async function importaTutto(o) {
    const gia = new Set((await tutti("doc")).map((d) => d.id)), nuovi = (o.doc || []).filter((d) => d && d.id && !gia.has(d.id)), ids = new Set(nuovi.map((d) => d.id)), d = await db();
    await new Promise((ok, ko) => { const t = d.transaction(["doc", "pezzi", "file"], "readwrite"); nuovi.forEach((x) => t.objectStore("doc").put(x)); (o.pezzi || []).filter((p) => ids.has(p.doc)).forEach((p) => t.objectStore("pezzi").put(p)); (o.file || []).filter((f) => ids.has(f.id)).forEach((f) => t.objectStore("file").put(f)); t.oncomplete = ok; t.onerror = () => ko(t.error); });
    return nuovi.length;
  }
  window.BIBLIO = { leggibile, rimettiInUso, cosaCambia, esportaTutto, importaTutto, riempiAuto, autoSeServe, testo, perComune, etichetta, nomiComuni, apri, chiudi, cerca, contesto, aggiungi, elimina, elenco, _pezzi: pezzi, _parole: parole };
})();
