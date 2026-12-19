/* 📏 Misura sul PDF (v429) — idea presa da opentakeoff (solo l'idea, nessun codice): carichi una tavola (PDF o foto),
   imposti la scala toccando due punti di cui conosci la distanza, e misuri lunghezze, aree e conteggi con il dito.
   Tutto sul telefono (PDF.js già nell'app): niente va online. Le misure restano salvate per documento (nome + peso);
   «Copia per il computo» le mette in una tabella da incollare nel computo o nella chat coi tecnici.
   Indicativo: fanno fede il rilievo e il progetto firmato. Ciò che si toglie va in «＋ Aggiungi → Tolti». */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const PDF_DIR = () => new URL("vendor/pdf/", location.href).href;
  const IT = (n, d = 2) => Number(n).toLocaleString("it-IT", { maximumFractionDigits: d, minimumFractionDigits: 0 });
  const TIPI = { len: { nome: "Lunghezza", un: "m", min: 2 }, area: { nome: "Area", un: "m²", min: 3 }, conta: { nome: "Conteggio", un: "pz", min: 1 } };
  const LARG = 1600; // larghezza di disegno della pagina, in punti di schermo virtuali
  const S = { doc: null, nome: "", chiave: "", n: 1, tot: 1, cw: 0, ch: 0, rs: 1, zoom: 1, strum: "", pts: [], tappa: [], scalaPunti: [], msg: "", dati: null };
  const leggiTutto = () => { try { return JSON.parse(localStorage.getItem("mis_doc") || "{}") || {}; } catch (e) { return {}; } };
  const scriviTutto = (o) => { try { localStorage.setItem("mis_doc", JSON.stringify(o)); } catch (e) { /* spazio finito */ } };
  const D = () => { const t = leggiTutto(); return t[S.chiave] || { nome: S.nome, scala: {}, voci: [] }; };
  const salva = (d) => { const t = leggiTutto(); t[S.chiave] = d; const k = Object.keys(t); if (k.length > 40) delete t[k[0]]; scriviTutto(t); };
  const leggiTolte = () => { try { return JSON.parse(localStorage.getItem("mis_tolte") || "[]") || []; } catch (e) { return []; } };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const lungh = (p) => p.reduce((s, q, i) => (i ? s + dist(p[i - 1], q) : 0), 0);
  const area = (p) => Math.abs(p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + (q[0] * r[1] - r[0] * q[1]); }, 0)) / 2;
  const mpp = () => (D().scala[S.n] || {}).mpp || 0; // metri per punto di disegno, per la pagina corrente
  const valore = (v, m) => v.t === "len" ? lungh(v.pts) * m : v.t === "area" ? area(v.pts) * m * m : v.pts.length;
  let caricaP = null;
  function caricaPdfjs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    return (caricaP = caricaP || import(PDF_DIR() + "pdf.min.mjs").then((L) => { L.GlobalWorkerOptions.workerSrc = PDF_DIR() + "pdf.worker.min.mjs"; window.pdfjsLib = L; return L; }).catch(() => { caricaP = null; throw new Error("Nessuna connessione o servizio non raggiungibile"); }));
  }
  // ——— disegno ———
  function disegnaPagina() {
    const cv = $("#mis-cv"), sv = $("#mis-sv"); if (!cv || !S.doc) return Promise.resolve();
    return S.doc.render(S.n).then(({ canvas, w, h, rs }) => {
      S.cw = w; S.ch = h; S.rs = rs; cv.width = w; cv.height = h; const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.drawImage(canvas, 0, 0, w, h);
      sv.setAttribute("viewBox", `0 0 ${w} ${h}`); zoomaApplica(); sovra();
    });
  }
  function zoomaApplica() { const w = $("#mis-w"); if (w) w.style.width = Math.round(100 * S.zoom) + "%"; }
  function sovra() {
    const sv = $("#mis-sv"); if (!sv) return; const m = mpp(), r = S.cw / 70, v = D().voci.filter((x) => x.pag === S.n);
    const forma = (x, att) => {
      const col = att ? "#e5484d" : x.t === "len" ? "#1f6feb" : x.t === "area" ? "#1f9d6b" : "#d99a00", P = x.pts.map((q) => q.join(",")).join(" ");
      return (x.t === "area" && x.pts.length > 2 ? `<polygon points="${P}" fill="${col}" fill-opacity=".22" stroke="${col}" stroke-width="3" vector-effect="non-scaling-stroke"/>` : x.pts.length > 1 && x.t !== "conta" ? `<polyline points="${P}" fill="none" stroke="${col}" stroke-width="3" vector-effect="non-scaling-stroke"/>` : "") +
        x.pts.map((q, i) => `<circle cx="${q[0]}" cy="${q[1]}" r="${r}" fill="${col}" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/>${x.t === "conta" ? `<text x="${q[0]}" y="${q[1] + r / 3}" font-size="${r * 1.2}" fill="#fff" text-anchor="middle" font-weight="700">${i + 1}</text>` : ""}`).join("");
    };
    sv.innerHTML = v.map((x) => forma(x, false)).join("") + (S.pts.length ? forma({ t: S.strum, pts: S.pts }, true) : "") + (S.scalaPunti.length ? forma({ t: "len", pts: S.scalaPunti }, true) : "") + (m ? "" : "");
  }
  // ——— pagina ———
  function totaliHtml() {
    const d = D(), m = mpp(); const per = {}; d.voci.forEach((v) => { const mm = (d.scala[v.pag] || {}).mpp; if (v.t === "conta" || mm) per[v.t] = (per[v.t] || 0) + valore(v, mm || 0); });
    return Object.keys(per).map((t) => `<i class="rd-pill rd-ev">${TIPI[t].nome}: ${IT(per[t])} ${TIPI[t].un}</i>`).join("");
  }
  function lista() {
    const d = D();
    return d.voci.map((v, i) => { const mm = (d.scala[v.pag] || {}).mpp, val = v.t === "conta" ? v.pts.length : mm ? valore(v, mm) : null;
      return `<div class="rd-riga mis-voce"><span class="rd-tx"><b>${esc(v.nome)}</b><span class="rd-meta"><i class="rd-pill">${TIPI[v.t].nome}</i><i class="rd-pill">pagina ${v.pag}</i><i class="rd-pill rd-voto">${val == null ? "serve la scala" : IT(val) + " " + TIPI[v.t].un}</i></span></span><button class="mini" data-mis-togli="${i}" aria-label="Togli la misura">Togli</button></div>`; }).join("") || `<p class="ass-nota">Nessuna misura ancora: scegli «Lunghezza», «Area» o «Conta» e tocca i punti sul disegno.</p>`;
  }
  const SUGG = { "": "Scegli cosa misurare. Prima imposta la scala, se non l'hai fatto.", scala: "Tocca i due estremi di una distanza che conosci (una quota scritta sul disegno), poi scrivi quanto misura davvero.", len: "Tocca i punti lungo il percorso, poi «Fine».", area: "Tocca i vertici dell'area (almeno tre), poi «Fine»: si chiude da sola.", conta: "Tocca ogni elemento da contare, poi «Fine»." };
  function render() {
    const o = $("#mis-ov"); if (!o) return; const d = D(), m = mpp();
    if (!$("#mis-top")) o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>📏 Misura sul PDF</b><button class="mini" data-mis-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Carichi una tavola (PDF o foto), imposti la scala e misuri col dito lunghezze, aree e conteggi. Resta tutto sul telefono. I valori sono indicativi: fa fede il progetto firmato.</p>
      <div class="hm-es"><label class="pop-btn">📎 Scegli la tavola<input type="file" id="mis-file" accept="application/pdf,image/*" hidden></label></div>
      <div id="mis-top"></div><div id="mis-stagebox"></div><div id="mis-bottom"></div></div>`;
    $("#mis-top").innerHTML = alto(m);
    // il disegno (canvas) si crea una volta sola per documento: non si rifà a ogni tocco
    if (S.doc && !$("#mis-stage")) $("#mis-stagebox").innerHTML = `<div class="mis-stage" id="mis-stage"><div id="mis-w" class="mis-w"><canvas id="mis-cv"></canvas><svg id="mis-sv" class="mis-sv" preserveAspectRatio="none"></svg></div></div>`;
    if (!S.doc) $("#mis-stagebox").innerHTML = "";
    $("#mis-bottom").innerHTML = S.doc ? basso(d) : "";
    if (S.doc && $("#mis-sv").getAttribute("viewBox")) aggiornaBarra();
  }
  function alto(m) {
    if (!S.doc) return S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : "";
    return `<p class="ass-nota"><b>${esc(S.nome)}</b> · pagina ${S.n} di ${S.tot}</p>
      <div class="ass-vbtn"><button class="chip${S.strum === "scala" ? " on" : ""}" data-mis-s="scala">📐 Scala${m ? " ✔" : ""}</button><button class="chip${S.strum === "len" ? " on" : ""}" data-mis-s="len">Lunghezza</button><button class="chip${S.strum === "area" ? " on" : ""}" data-mis-s="area">Area</button><button class="chip${S.strum === "conta" ? " on" : ""}" data-mis-s="conta">Conta</button></div>
      ${S.tot > 1 ? `<div class="ass-vbtn"><button class="chip" data-mis-pag="-1">‹ Pagina prima</button><button class="chip" data-mis-pag="1">Pagina dopo ›</button></div>` : ""}
      <div class="ass-vbtn"><button class="chip" data-mis-zoom="-1">− Rimpicciolisci</button><button class="chip" data-mis-zoom="1">＋ Ingrandisci</button></div>
      <p class="ass-nota" id="mis-aiuto">${esc(S.msg || SUGG[S.strum] || SUGG[""])}</p>
      ${S.strum === "scala" ? scalaHtml() : ""}
      ${S.pts.length ? `<div class="ass-vbtn"><button class="mini ass-si" data-mis-fine>✔ Fine</button><button class="mini" data-mis-annulla>↩️ Annulla l'ultimo punto</button></div>` : ""}`;
  }
  const basso = (d) => `<h4 class="rd-h">Misure <small>${d.voci.length}</small></h4><div class="rd-meta">${totaliHtml()}</div><div id="mis-lista">${lista()}</div>
      ${d.voci.length ? `<div class="ass-vbtn"><button class="mini ass-si" data-mis-copia>📋 Copia per il computo</button></div>${pratichePerComputo()}` : ""}`;
  const scalaHtml = () => `<div class="rd-filtri"><p class="ass-nota">${S.scalaPunti.length === 2 ? "Quanto misura davvero la distanza che hai toccato?" : "Oppure, se il PDF è in scala e non è stato ridotto in stampa, scegli la scala del disegno:"}</p>
    ${S.scalaPunti.length === 2 ? `<div class="rd-cerca"><input type="text" inputmode="decimal" id="mis-reale" placeholder="Distanza reale in metri, es. 4,5" aria-label="Distanza reale in metri" autocomplete="off"><button class="mini ass-si" data-mis-imposta>Imposta</button></div>` : `<div class="ass-vbtn">${[50, 100, 200, 500].map((x) => `<button class="chip" data-mis-rapporto="${x}">1:${x}</button>`).join("")}</div>`}</div>`;
  function pratichePerComputo() {
    const L = typeof window.assPratichePerComputo === "function" ? window.assPratichePerComputo() : [];
    if (!L.length) return `<p class="ass-nota">Per mandare le misure dritte nel computo serve almeno una pratica nello Studio.</p>`;
    return `<div class="rd-cerca"><select id="mis-pr" aria-label="Pratica a cui mandare le misure">${L.map((p) => `<option value="${esc(p.id)}">${esc(p.titolo || "Pratica")}</option>`).join("")}</select><button class="mini ass-si" data-mis-manda>➡️ Manda al computo</button></div>`;
  }
  function righeComputo() {
    const d = D(); return d.voci.map((v) => { const mm = (d.scala[v.pag] || {}).mpp; const q = v.t === "conta" ? v.pts.length : mm ? valore(v, mm) : null; return q == null ? null : { descr: v.nome + " (da «" + d.nome + "», p. " + v.pag + ")", um: v.t === "conta" ? "cad" : TIPI[v.t].un, q: String(Math.round(q * 100) / 100).replace(".", ","), cap: "Misure sul PDF" }; }).filter(Boolean);
  }
  function aggiornaBarra() { sovra(); zoomaApplica(); }
  // ——— documento ———
  async function apriFile(f) {
    S.msg = "Apro il file…"; S.doc = null; render();
    S.nome = f.name; S.chiave = f.name + "|" + f.size; S.n = 1; S.pts = []; S.scalaPunti = []; S.strum = ""; S.zoom = 1;
    try {
      if (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name)) {
        const L = await caricaPdfjs(), data = new Uint8Array(await f.arrayBuffer()), pdf = await L.getDocument({ data, wasmUrl: PDF_DIR() + "wasm/", isEvalSupported: false }).promise;
        S.tot = pdf.numPages;
        S.doc = { render: async (n) => { const pg = await pdf.getPage(n), v1 = pg.getViewport({ scale: 1 }), rs = Math.min(4, LARG / v1.width), vp = pg.getViewport({ scale: rs }), c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height); await pg.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise; return { canvas: c, w: c.width, h: c.height, rs }; }, rs1: true };
      } else {
        const url = URL.createObjectURL(f), im = new Image(); await new Promise((ok, ko) => { im.onload = ok; im.onerror = () => ko(new Error("Non riesco a leggere questa immagine")); im.src = url; });
        S.tot = 1; const rs = Math.min(2, LARG / im.naturalWidth), c = document.createElement("canvas"); c.width = Math.round(im.naturalWidth * rs); c.height = Math.round(im.naturalHeight * rs); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        S.doc = { render: async () => ({ canvas: c, w: c.width, h: c.height, rs }) };
      }
      S.msg = ""; render(); await disegnaPagina();
    } catch (e) { S.doc = null; S.msg = window.Italiano ? window.Italiano.traduci(e.message || e) : String(e.message || e); render(); }
  }
  function toccoSuDisegno(e) {
    const sv = $("#mis-sv"); if (!sv || !S.strum) { S.msg = "Prima scegli cosa misurare (Scala, Lunghezza, Area o Conta)."; const a = $("#mis-aiuto"); if (a) a.textContent = S.msg; S.msg = ""; return; }
    const r = sv.getBoundingClientRect(), p = [Math.round((e.clientX - r.left) / r.width * S.cw), Math.round((e.clientY - r.top) / r.height * S.ch)];
    if (S.strum === "scala") { if (S.scalaPunti.length >= 2) S.scalaPunti = []; S.scalaPunti.push(p); } else S.pts.push(p);
    render();
  }
  function fine() {
    const T = TIPI[S.strum]; if (!T) return;
    if (S.pts.length < T.min) { S.msg = "Servono almeno " + T.min + " punti."; render(); return; }
    const d = D(), n = d.voci.filter((v) => v.t === S.strum).length + 1;
    d.voci.push({ id: Date.now().toString(36), t: S.strum, nome: T.nome + " " + n, pag: S.n, pts: S.pts.slice() }); salva(d); S.pts = []; S.msg = ""; render();
  }
  function imposta(metri) {
    const [a, b] = S.scalaPunti; if (!a || !b || !(metri > 0)) return false; const d = D();
    d.scala[S.n] = { mpp: metri / dist(a, b), come: "due punti" }; salva(d); S.scalaPunti = []; S.strum = ""; S.msg = "Scala impostata."; render(); return true;
  }
  function conRapporto(r) { const d = D(); d.scala[S.n] = { mpp: (r * 0.0254 / 72) / S.rs, come: "1:" + r }; salva(d); S.strum = ""; S.msg = "Scala 1:" + r + " impostata (vale se il PDF è a misura reale, non ridotto)."; render(); }
  function testoComputo() {
    const d = D(), R = d.voci.map((v) => { const mm = (d.scala[v.pag] || {}).mpp; return { v, val: v.t === "conta" ? v.pts.length : mm ? valore(v, mm) : null }; }).filter((x) => x.val != null);
    return `Misure da «${d.nome}» (indicative, prese col dito sul PDF) per il computo:\n\nDescrizione; Pagina; Unità; Quantità\n` + R.map((x) => `${x.v.nome}; ${x.v.pag}; ${TIPI[x.v.t].un}; ${IT(x.val)}`).join("\n");
  }
  // zoom col pizzico (due dita) sulla tavola; i tasti − e ＋ restano
  let pz = null;
  const dd = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  document.addEventListener("touchstart", (e) => { if (e.touches.length === 2 && e.target.closest && e.target.closest("#mis-stage")) pz = { d0: dd(e.touches), z0: S.zoom }; }, { passive: true });
  document.addEventListener("touchmove", (e) => { if (!pz || e.touches.length !== 2) return; e.preventDefault(); S.zoom = Math.max(1, Math.min(5, pz.z0 * dd(e.touches) / pz.d0)); zoomaApplica(); }, { passive: false });
  document.addEventListener("touchend", (e) => { if (e.touches.length < 2) pz = null; }, { passive: true });
  // ——— apertura ———
  function apri() {
    let o = $("#mis-ov"); if (!o) { o = document.createElement("div"); o.id = "mis-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Misura sul PDF"); document.body.appendChild(o); }
    document.body.style.overflow = "hidden"; S.doc = null; S.msg = ""; render();
  }
  function chiudi() { const o = $("#mis-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; S.doc = null; return true; }
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-misura]")) { apri(); return; }
    if (!b("#mis-ov")) return;
    if (b("[data-mis-x]")) { chiudi(); return; }
    if (b("#mis-sv")) { toccoSuDisegno(e); return; }
    const s = b("[data-mis-s]"); if (s) { S.strum = S.strum === s.dataset.misS ? "" : s.dataset.misS; S.pts = []; S.scalaPunti = []; S.msg = ""; render(); return; }
    const pg = b("[data-mis-pag]"); if (pg) { const n = S.n + +pg.dataset.misPag; if (n >= 1 && n <= S.tot) { S.n = n; S.pts = []; S.scalaPunti = []; render(); await disegnaPagina(); } return; }
    const z = b("[data-mis-zoom]"); if (z) { S.zoom = Math.max(1, Math.min(5, S.zoom + (+z.dataset.misZoom) * 0.5)); zoomaApplica(); return; }
    if (b("[data-mis-fine]")) { fine(); return; }
    if (b("[data-mis-annulla]")) { S.pts.pop(); render(); return; }
    if (b("[data-mis-imposta]")) { const v = parseFloat(String(($("#mis-reale") || {}).value || "").replace(",", ".")); if (!imposta(v)) { S.msg = "Scrivi la distanza reale in metri (un numero maggiore di zero)."; render(); } return; }
    const rr = b("[data-mis-rapporto]"); if (rr) { conRapporto(+rr.dataset.misRapporto); return; }
    const tg = b("[data-mis-togli]");
    if (tg) {
      const d = D(), v = d.voci[+tg.dataset.misTogli]; if (!v) return;
      const ok = window.Popup ? await window.Popup.conferma({ titolo: "Togliere la misura?", testo: "«" + v.nome + "» esce dall'elenco. La ritrovi in «＋ Aggiungi → Tolti».", ok: "Togli", pericolo: true }) : true;
      if (!ok) return;
      d.voci.splice(+tg.dataset.misTogli, 1); salva(d); const T = leggiTolte(); T.push({ chiave: S.chiave, doc: d.nome, voce: v, d: Date.now() }); try { localStorage.setItem("mis_tolte", JSON.stringify(T.slice(-40))); } catch (x) { /* spazio */ } render(); return;
    }
    if (b("[data-mis-manda]")) { const sel = $("#mis-pr"), R = righeComputo(); const n = sel && R.length && typeof window.assAggiungiAlComputo === "function" ? window.assAggiungiAlComputo(sel.value, R) : 0; S.msg = n ? "Mandate " + n + " misure al computo della pratica: le trovi in Studio → pratica → Modelli → Computo." : "Niente da mandare: imposta prima la scala."; render(); return; }
    if (b("[data-mis-copia]")) { try { await navigator.clipboard.writeText(testoComputo()); S.msg = "Copiato: incollalo nel computo o nella chat."; } catch (x) { S.msg = "Non riesco a copiare da solo."; } render(); return; }
  });
  document.addEventListener("change", (e) => { if (e.target.id === "mis-file" && e.target.files && e.target.files[0]) { apriFile(e.target.files[0]); e.target.value = ""; } });
  // «Tolti»: le misure tolte si rimettono da lì
  function tolte() {
    return leggiTolte().map((x) => ({ id: "mis:" + x.voce.id, gruppo: "Misure sul PDF tolte", nome: x.voce.nome + " · " + x.doc, nota: TIPI[x.voce.t].nome + ", pagina " + x.voce.pag, ico: "📏", rimetti: () => {
      const t = leggiTutto(), d = t[x.chiave] || { nome: x.doc, scala: {}, voci: [] }; d.voci.push(x.voce); t[x.chiave] = d; scriviTutto(t);
      try { localStorage.setItem("mis_tolte", JSON.stringify(leggiTolte().filter((y) => y.voce.id !== x.voce.id))); } catch (e) { /* spazio */ }
      if ($("#mis-ov") && S.chiave === x.chiave) render(); } }));
  }
  window.MisuraPdf = { apri, chiudi, tolte, _calcola: { lungh, area, valore } };
})();
