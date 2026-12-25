// 🗺️ Mappa: OpenStreetMap + cartografia catastale (Agenzia delle Entrate, CC BY 4.0) + zone e quotazioni OMI.
// Tutto gratuito e senza account. Il catasto si vede come immagine (servizio WMS); per riconoscere
// e cercare le particelle l'app usa l'indice per comune che il bot prepara (docs/data/catasto/CCCC.json).
(() => {
  "use strict";
  const WMS = "https://wms.cartografia.agenziaentrate.gov.it/inspire/wms/ows01.php";
  const OMI = "https://www1.agenziaentrate.gov.it/servizi/geopoi_omi/";
  const NOM = "https://nominatim.openstreetmap.org/";
  const SAT = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
  // ISPRA IdroGEO: mosaicatura nazionale delle aree a pericolosità PAI (frane) e idraulica (alluvioni), servizi pubblici
  const ISPRA = "https://sinacloud.isprambiente.it/arcgisina/rest/services/";
  const RISCHIO = { frane: ISPRA + "PAI_Frane/Aree_pericolosita_frana_PAI/MapServer", alluv: ISPRA + "Alluvioni/Aree_pericolosita_idraulica_/MapServer" };
  const ZMIN = 16; // sotto questo zoom il catasto non si chiede (immagine troppo grande)
  const MP = { aperta: false };
  let mis = null; // 📏 misura: { pts: [[la, lo]], layer }
  let dirG = null, dirT = 0, dirOn = false, gpsW = null, io = null, segui = false, attesaGps = null, satL = null, risL = [];
  // 🕰️ foto aeree storiche (v202): Esri Wayback (2014 → oggi, una per anno) + Geoportale Nazionale 1988-2012 (via il ponte)
  const WAYBACK = "https://s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json";
  const PCN = [["2012", "ortofoto_colore_12", "colori"], ["2006", "ortofoto_colore_06", "colori"], ["2000", "ortofoto_colore_00", "colori"], ["1994", "ortofoto_bn_94", "bianco e nero"], ["1988", "ortofoto_bn_88", "bianco e nero"]];
  const AN = { aperta: false, anni: null, scelto: "", conf: false, pos: 50 };
  let stoL = null;
  let map = null, img = null, sel = null, vicini = null, omiL = null, ctx = {}, idx = {}, comuni = null, omiCache = {}, ultimo = null, strati = null;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9/ ]/g, " ").replace(/\s+/g, " ").trim();
  const ls = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, put: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const titolo = (s) => String(s || "").toLowerCase().replace(/(^|[\s'-])\p{L}/gu, (x) => x.toUpperCase());
  const fmt = (n, d = 0) => Number(n).toLocaleString("it-IT", { maximumFractionDigits: d });

  // OpenLayers 10 (BSD-2, docs/vendor/ol): mappa che si ruota con due dita, catasto riproiettato dal servizio WMS in gradi
  function caricaOL() {
    if (window.ol) return Promise.resolve(window.ol);
    return new Promise((ok, ko) => {
      const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "vendor/ol/ol.css"; document.head.appendChild(l);
      const s = document.createElement("script"); s.src = "vendor/ol/ol.js"; s.onload = () => ok(window.ol); s.onerror = ko; document.head.appendChild(s);
    });
  }
  // piccolo strato sopra OpenLayers con i comandi usati qui (coordinate sempre [lat, lon])
  const G = {
    da: (la, lo) => ol.proj.fromLonLat([lo, la]),
    a: (c) => { const [lo, la] = ol.proj.toLonLat(c); return [la, lo]; },
    vai(la, lo, z) { const v = map.getView(); v.setCenter(G.da(la, lo)); if (z != null) v.setZoom(z); },
    adatta(b, opz = {}) { const e = ol.proj.transformExtent([b[0][1], b[0][0], b[1][1], b[1][0]], "EPSG:4326", "EPSG:3857"); map.getView().fit(e, { padding: [40, 40, 40, 40], maxZoom: opz.maxZoom || 19, duration: 0 }); },
    zoom: () => map.getView().getZoom(),
    centro: () => G.a(map.getView().getCenter()),
    bbox() { const e = ol.proj.transformExtent(map.getView().calculateExtent(map.getSize()), "EPSG:3857", "EPSG:4326"); return [e[1], e[0], e[3], e[2]]; },
    strato(nome, z) { if (!G.S[nome]) { G.S[nome] = new ol.layer.Vector({ source: new ol.source.Vector(), zIndex: z || 10 }); map.addLayer(G.S[nome]); } return G.S[nome]; },
    pulisci(nome) { if (G.S[nome]) G.S[nome].getSource().clear(); },
    poligono: (pts) => new ol.geom.Polygon([[...pts, pts[0]].map(([la, lo]) => G.da(la, lo))]),
    stile: (col, w, fill, dash, testo) => new ol.style.Style({ stroke: new ol.style.Stroke({ color: col, width: w, lineDash: dash }), fill: fill ? new ol.style.Fill({ color: fill }) : undefined,
      text: testo ? new ol.style.Text({ text: testo, font: "bold 13px system-ui, sans-serif", fill: new ol.style.Fill({ color: "#fff" }), backgroundFill: new ol.style.Fill({ color: "rgba(124,58,237,.85)" }), padding: [2, 4, 2, 4], overflow: true }) : undefined }),
    S: {},
  };

  // ---------- comuni (nome → codice catastale) ----------
  async function elencoComuni() {
    if (comuni) return comuni;
    try { const r = await fetch("data/comuni.json"); comuni = r.ok ? await r.json() : []; } catch (e) { comuni = []; }
    if (!Array.isArray(comuni)) comuni = [];
    return comuni;
  }
  async function comuneDaNome(nome) {
    const L = await elencoComuni(), n = norm(nome); if (!n) return null;
    return L.find((c) => norm(c[0]) === n) || L.find((c) => norm(c[0]).startsWith(n + " ")) || null;
  }
  async function comuneNelTesto(t) {
    const L = await elencoComuni(), n = " " + norm(t) + " "; let best = null;
    for (const c of L) { const k = norm(c[0]); if (k.length > 2 && n.includes(" " + k + " ") && (!best || k.length > norm(best[0]).length)) best = c; }
    return best;
  }

  // ---------- indice delle particelle ----------
  const fogDi = (fo) => { const m = /^([A-Z]?)(\d{4})(.)(.)$/.exec(fo || "") || []; return { sez: m[1] || "", n: +(m[2] || 0), all: m[3] || "", sv: m[4] || "" }; };
  const nomeFoglio = (fo) => { const f = fogDi(fo); return `${f.sez ? "sez. " + f.sez + " · " : ""}foglio ${f.n}${f.all && f.all !== "0" ? " (allegato " + f.all + ")" : ""}`; };
  const chiave = (sez, f, p) => `${sez || ""}${+f}|${String(p).toUpperCase()}`;
  // v461: dalla rete; se manca o è lentissima, la copia salvata sul telefono con la zona (mappa-catasto-tel.js)
  async function datiComune(cod) {
    const CT = window.CatastoTel, rete = fetch(`data/catasto/${cod}.json`).then((r) => (r.ok ? r.json() : null)).then((d) => (d && d.p ? d : null)).catch(() => null);
    if (!CT || !CT.elenco()[cod]) return rete;
    if (!navigator.onLine) return (await CT.leggi(cod)) || rete;
    const d = await Promise.race([rete, new Promise((ok) => setTimeout(() => ok(null), 6000))]);
    if (d) { CT.rinfresca(cod, d); return d; }
    return (await CT.leggi(cod)) || rete;
  }
  async function indice(cod) {
    if (idx[cod] !== undefined) return idx[cod];
    try {
      const d = await datiComune(cod); if (!d) { if (!navigator.onLine) return null; throw new Error("no"); } // senza rete non si ricorda il «no»: col segnale si riprova
      const P = d.p.map(([fo, num, fl]) => {
        let y = d.o[0], x = d.o[1]; const pts = []; const b = [90, 180, -90, -180];
        for (let i = 0; i < fl.length; i += 2) { y += fl[i]; x += fl[i + 1]; const la = y / d.q, lo = x / d.q; pts.push([la, lo]); if (la < b[0]) b[0] = la; if (lo < b[1]) b[1] = lo; if (la > b[2]) b[2] = la; if (lo > b[3]) b[3] = lo; }
        return { fo, num, pts, b };
      });
      const per = new Map(); P.forEach((p) => { const f = fogDi(p.fo), k = chiave(f.sez, f.n, p.num); if (!per.has(k)) per.set(k, []); per.get(k).push(p); });
      per.forEach((L, k) => { const fs = [...new Set(L.map((p) => p.fo))]; if (fs.length > 1) { const pri = fs.find((x) => fogDi(x).all === "0") || fs[0]; per.set(k, L.filter((p) => p.fo === pri)); per.set(k + "|altri", fs.filter((x) => x !== pri)); } });
      if (!Object.keys(d.f || {}).length) { d.f = {}; P.forEach((p) => { const b = [p.b[0] * d.q - d.o[0], p.b[1] * d.q - d.o[1], p.b[2] * d.q - d.o[0], p.b[3] * d.q - d.o[1]], o = d.f[p.fo]; d.f[p.fo] = o ? [Math.min(o[0], b[0]), Math.min(o[1], b[1]), Math.max(o[2], b[2]), Math.max(o[3], b[3])] : b; }); }
      const fogli = {}; Object.entries(d.f || {}).forEach(([fo, b]) => { const f = fogDi(fo), k = (f.sez || "") + f.n, bb = [(b[0] + d.o[0]) / d.q, (b[1] + d.o[1]) / d.q, (b[2] + d.o[0]) / d.q, (b[3] + d.o[1]) / d.q]; fogli[k] = fogli[k] ? [Math.min(fogli[k][0], bb[0]), Math.min(fogli[k][1], bb[1]), Math.max(fogli[k][2], bb[2]), Math.max(fogli[k][3], bb[3])] : bb; });
      const B = P.reduce((a, p) => [Math.min(a[0], p.b[0]), Math.min(a[1], p.b[1]), Math.max(a[2], p.b[2]), Math.max(a[3], p.b[3])], [90, 180, -90, -180]);
      idx[cod] = { c: d.c, n: d.n, d: d.d, fonte: d.fonte, P, per, fogli, B };
    } catch (e) { idx[cod] = null; }
    return idx[cod];
  }
  function dentro(pt, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [yi, xi] = poly[i], [yj, xj] = poly[j]; if ((yi > pt[0]) !== (yj > pt[0]) && pt[1] < ((xj - xi) * (pt[0] - yi)) / (yj - yi) + xi) c = !c; } return c; }
  function misure(pts) {
    const la0 = pts.reduce((s, p) => s + p[0], 0) / pts.length, kx = 111320 * Math.cos((la0 * Math.PI) / 180), ky = 110540;
    let a = 0, per = 0;
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], x1 = p[1] * kx, y1 = p[0] * ky, x2 = q[1] * kx, y2 = q[0] * ky; a += x1 * y2 - x2 * y1; per += Math.hypot(x2 - x1, y2 - y1); }
    return { area: Math.abs(a) / 2, per };
  }

  // ---------- richiesta al bot di preparare un comune ----------
  async function chiediComune(cod) {
    const fatti = ls.get("mappa_chiesti", {}); if (fatti[cod] && Date.now() - fatti[cod] < 6 * 3600e3) return "già";
    try {
      const cfg = await (await fetch("data/catasto/config.json")).json(); if (!cfg.topic) throw new Error("no");
      const r = await fetch("https://ntfy.sh/" + cfg.topic, { method: "POST", body: cod }); if (!r.ok) throw new Error("no");
      fatti[cod] = Date.now(); ls.put("mappa_chiesti", fatti); return "ok";
    } catch (e) { return "no"; }
  }

  // ---------- OMI: zone e quotazioni (servizio pubblico, nessun account) ----------
  async function omiJson(q) { const r = await fetch(OMI + "zoneomi.php?" + q); return r.json(); }
  async function zoneOmi(cod) {
    if (omiCache[cod]) return omiCache[cod];
    const sem = (await omiJson("richiesta=5").catch(() => [])).map((x) => x.SEMESTRE);
    for (const s of sem.slice(0, 3)) {
      try { const d = await omiJson(`richiesta=6&codcom=${cod}&semestre=${s}`); const F = (d.dat || {}).features || []; if (F.length) { const zon = await omiJson(`richiesta=3&codcom=${cod}`).catch(() => []); return (omiCache[cod] = { sem: s, F, zon }); } } catch (e) {}
    }
    const vuoto = { sem: null, F: [], zon: [] }; if (sem.length) omiCache[cod] = vuoto; return vuoto; // senza risposta (es. senza rete) si riprova la prossima volta
  }
  function zonaInPunto(Z, la, lo) {
    for (const f of Z.F) { const g = f.geometry, polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : []; for (const pg of polys) { if (dentro([la, lo], pg[0].map(([x, y]) => [y, x])) && !pg.slice(1).some((h) => dentro([la, lo], h.map(([x, y]) => [y, x])))) return f.properties || {}; } }
    return null;
  }
  async function quotazioni(cod, sem, zona, la, lo) {
    const T = await omiJson(`richiesta=8&codcom=${cod}&semestre=${sem}&zo=${zona}`).catch(() => []), out = [];
    for (const t of (T || []).slice(0, 4)) {
      try {
        const h = await (await fetch(`${OMI}stampaomi.php?${cod}/${t.LINK_ZONA}/${sem}/${t.DESCR_TIPOLOGIA[0]}/${zona}/${lo.toFixed(6)}/${la.toFixed(6)}`)).text();
        const doc = new DOMParser().parseFromString(h, "text/html");
        doc.querySelectorAll("table tr").forEach((tr) => { const td = [...tr.querySelectorAll("td")].map((x) => x.textContent.replace(/ /g, " ").trim()); if (td.length >= 7 && /\d/.test(td[2])) out.push({ dest: t.DESCR_TIPOLOGIA, tip: td[0], stato: td[1], vmin: td[2], vmax: td[3], sup: td[4], lmin: td[5], lmax: td[6] }); });
      } catch (e) {}
    }
    return out;
  }

  // ---------- geocodifica (OpenStreetMap Nominatim, uso leggero) ----------
  async function geocodifica(q) { const r = await fetch(`${NOM}search?format=json&limit=1&countrycodes=it&q=${encodeURIComponent(q)}`, { headers: { "Accept-Language": "it" } }); const d = await r.json(); return d[0] ? { la: +d[0].lat, lo: +d[0].lon, nome: d[0].display_name } : null; }
  const comuneGiaLetto = (la, lo) => { for (const ix of Object.values(idx)) if (ix && la >= ix.B[0] && la <= ix.B[2] && lo >= ix.B[1] && lo <= ix.B[3] && ix.P.some((p) => la >= p.b[0] && la <= p.b[2] && lo >= p.b[1] && lo <= p.b[3] && dentro([la, lo], p.pts))) return [ix.n, ix.c]; return null; };
  async function comuneInPunto(la, lo) {
    const g = comuneGiaLetto(la, lo); if (g) return g;
    if (!navigator.onLine && window.CatastoTel) { for (const cod of CatastoTel.nellaVista([la, lo, la, lo])) await indice(cod); return comuneGiaLetto(la, lo) || CatastoTel.comuneNelPunto(la, lo); }
    try { const r = await fetch(`${NOM}reverse?format=json&zoom=10&lat=${la}&lon=${lo}`, { headers: { "Accept-Language": "it" } }); const a = (await r.json()).address || {}; return await comuneDaNome(a.city || a.town || a.village || a.municipality || ""); } catch (e) { return null; }
  }

  // ---------- lettura della richiesta (scritta o dettata) ----------
  function leggi(t) {
    const n = norm(window.correggiDettatura ? window.correggiDettatura(t) : t);
    const fo = /\b(?:foglio|fg|f)\s*(?:n\s*)?(\d{1,4})\b/.exec(n), pa = /\b(?:particella|particelle|mappale|mapp|part|p lla|plla|numero)\s*(?:n\s*)?(\d{1,5}[a-z]?)\b/.exec(n);
    const sub = /\b(?:sub|subalterno)\s*(?:n\s*)?(\d{1,4})\b/.exec(n), sez = /\bsezione\s*([a-z])\b/.exec(n), br = !fo && !/\b(via|viale|piazza|corso|vico|vicolo|strada|largo|contrada|localita|traversa)\b/.test(n) && /\b(\d{1,4})\s*\/\s*(\d{1,5}[a-z]?)\b/.exec(n);
    return { foglio: fo ? +fo[1] : br ? +br[1] : null, part: pa ? pa[1].toUpperCase() : br ? br[2].toUpperCase() : null, sub: sub ? sub[1] : null, sez: sez ? sez[1].toUpperCase() : "", n };
  }

  // ---------- disegno ----------
  const STRATI = { part: ["CP.CadastralParcel"], fabb: ["fabbricati"], fogli: ["CP.CadastralZoning"], acque: ["acque"], strade: ["strade"] }; // v410: anche acque e strade del catasto (livelli del servizio WMS dell'Agenzia delle Entrate)
  const NUMERI = ["codice_plla", "simbolo_graffa"]; // v408: numero e graffa della particella si accendono a parte (impostazione «mappa_num», di base accesi)
  // 📵 v461 catasto senza internet: se manca la rete o il servizio dell'Agenzia non risponde, le particelle si disegnano dai confini salvati sul telefono
  let guasto = 0, telN = 0, tLento = null, tRiprova = null;
  const senzaCatasto = () => !navigator.onLine || Date.now() - guasto < 60000;
  function segnaGuasto() { guasto = Date.now(); clearTimeout(tRiprova); tRiprova = setTimeout(() => { if (map && !document.hidden) aggiornaWms(); }, 61000); disegnaTelefono(); }
  async function disegnaTelefono() {
    const giro = ++telN, via = () => { G.pulisci("catTel"); const a = $("#mp-avviso"); if (a) a.classList.remove("tel"); }; if (!map) return;
    if ((navigator.onLine && !guasto) || !strati.part || G.zoom() < ZMIN - 0.01) return via();
    const B = G.bbox(), CT = window.CatastoTel, tocca = (b) => b[2] >= B[0] && b[0] <= B[2] && b[3] >= B[1] && b[1] <= B[3];
    let cods = new Set([...Object.keys(idx).filter((c) => idx[c] && tocca(idx[c].B)), ...(CT ? CT.nellaVista(B) : [])]);
    if (!cods.size && navigator.onLine && CT) cods = new Set((await CT.comuniIn(B) || []).map((x) => x[1])); // il servizio è fermo ma la rete c'è: i confini si prendono dall'app
    const IX = []; for (const c of cods) { const ix = await indice(c); if (ix) IX.push(ix); }
    if (giro !== telN || !map) return;
    const P = IX.flatMap((ix) => ix.P.filter((p) => tocca(p.b))), av = $("#mp-avviso");
    if (!P.length) { via(); if (!navigator.onLine && av) { av.classList.remove("errore"); av.textContent = "Senza internet: qui il catasto non è salvato"; } return; }
    if (!G.S.catTel) { G.S.catTel = new ol.layer.Vector({ source: new ol.source.Vector(), zIndex: 5, declutter: true, opacity: (ls.get("mappa_opa", {}).cat ?? 0.9) }); map.addLayer(G.S.catTel); }
    const num = ls.get("mappa_num", true) && G.zoom() >= 17, riga = new ol.style.Stroke({ color: "#9f1239", width: 1.4 }), solo = new ol.style.Style({ stroke: riga }), bianco = new ol.style.Stroke({ color: "#fff", width: 3 }), nero = new ol.style.Fill({ color: "#4c0519" });
    const F = P.slice(0, 5000).map((p) => { const f = new ol.Feature(G.poligono(p.pts)); f.setStyle(num ? new ol.style.Style({ stroke: riga, text: new ol.style.Text({ text: String(p.num), font: "600 12px system-ui, sans-serif", fill: nero, stroke: bianco }) }) : solo); return f; });
    const src = G.S.catTel.getSource(); src.clear(true); src.addFeatures(F); if (img && senzaCatasto()) img.setVisible(false); // passato un minuto si riprova il servizio: le particelle restano finché non risponde
    if (av) { av.classList.remove("errore"); av.classList.add("tel"); av.textContent = `${navigator.onLine ? "Servizio del catasto fermo" : "Senza internet"}: particelle del ${String(IX[0].d || "").split("-").reverse().join("/")}, senza fabbricati`; }
  }
  // torna o va via la rete mentre la mappa è aperta
  ["online", "offline"].forEach((ev) => window.addEventListener(ev, () => { if (ev === "online") Object.keys(idx).forEach((c) => { if (!idx[c]) delete idx[c]; }); if (!map) return; if (ev === "online") { guasto = 0; const a = $("#mp-avviso"); if (a) a.textContent = ""; map.getLayers().getArray().forEach((l) => { if (l instanceof ol.layer.Tile) l.getSource().refresh(); }); } aggiornaWms(); }));
  function aggiornaWms() {
    if (!map) return;
    const z = G.zoom(), av = $("#mp-avviso");
    if (av && (z < ZMIN - 0.01 || !/Carico il catasto|^(Il servizio|Servizio|Senza internet)/.test(av.textContent))) { av.classList.remove("errore"); av.textContent = z < ZMIN - 0.01 ? "Avvicinati per vedere le particelle" : ""; }
    const L = Object.keys(STRATI).filter((k) => strati[k]).flatMap((k) => STRATI[k]); if (strati.part && ls.get("mappa_num", true)) L.push(...NUMERI);
    if (!img) {
      if (!ol.proj.get("EPSG:4258")) { const p = new ol.proj.Projection({ code: "EPSG:4258", units: "degrees", axisOrientation: "neu", extent: [-180, -90, 180, 90], global: true }); ol.proj.addProjection(p); ol.proj.addEquivalentProjections([ol.proj.get("EPSG:4326"), p]); ol.proj.addCoordinateTransforms(p, ol.proj.get("EPSG:3857"), (c) => ol.proj.fromLonLat(c), (c) => ol.proj.toLonLat(c)); }
      img = new ol.layer.Image({ minZoom: ZMIN - 0.01, opacity: (ls.get("mappa_opa", {}).cat ?? 0.9), zIndex: 5, className: "mp-wms",
        source: new ol.source.ImageWMS({ url: WMS, projection: "EPSG:4258", ratio: 1, serverType: "mapserver", params: { LAYERS: L.join(","), FORMAT: "image/png", TRANSPARENT: true, VERSION: "1.3.0", STYLES: "" } }) });
      // v455: indicatore di caricamento e di errore sul catasto (prima non si capiva se stava caricando o se il servizio non rispondeva)
      let inCorso = 0; const src = img.getSource(), av2 = () => $("#mp-avviso");
      src.on("imageloadstart", () => { inCorso++; clearTimeout(tLento); tLento = setTimeout(() => { if (map && inCorso) segnaGuasto(); }, 12000); const a = av2(); if (a && G.zoom() >= ZMIN - 0.01) { a.classList.remove("errore"); a.textContent = "⏳ Carico il catasto dell'Agenzia delle Entrate…"; } });
      src.on("imageloadend", () => { inCorso = Math.max(0, inCorso - 1); if (!inCorso) clearTimeout(tLento); if (guasto) { guasto = 0; const x = av2(); if (x) x.textContent = ""; if (map) { img.setVisible(Object.keys(STRATI).some((k) => strati[k])); disegnaTelefono(); } } const a = av2(); if (a && !inCorso && /Carico il catasto/.test(a.textContent)) a.textContent = ""; });
      src.on("imageloaderror", () => { inCorso = Math.max(0, inCorso - 1); const a = av2(); if (a) { a.classList.add("errore"); a.textContent = "Il servizio del catasto non risponde o è lento: riprova tra poco (muovi un poco la mappa)."; } if (map) segnaGuasto(); });
      map.addLayer(img);
    } else img.getSource().updateParams({ LAYERS: L.join(",") });
    img.setVisible(L.length > 0 && navigator.onLine && !(senzaCatasto() && G.S.catTel && G.S.catTel.getSource().getFeatures().length));
    disegnaTelefono();
  }
  // 🛰️ foto aerea e ⚠️ pericolosità frane/alluvioni: strati accesi e spenti dai bottoni
  function applicaStrati() {
    if (!map) return;
    if (!satL) { satL = new ol.layer.Tile({ zIndex: 1, preload: 1, opacity: (ls.get("mappa_opa", {}).sat ?? 1), source: new ol.source.XYZ({ url: SAT, maxZoom: 19, attributions: [] }) }); map.addLayer(satL); }
    satL.setVisible(!!strati.sat);
    if (!risL.length) risL = Object.values(RISCHIO).map((u) => { const l = new ol.layer.Image({ zIndex: 4, opacity: (ls.get("mappa_opa", {}).ris ?? 0.55), source: new ol.source.ImageArcGISRest({ url: u, ratio: 1, params: { FORMAT: "png32", TRANSPARENT: true } }) }); map.addLayer(l); return l; });
    risL.forEach((l) => l.setVisible(!!strati.rischio));
    const leg = $("#mp-leg"); if (leg) leg.hidden = !strati.rischio;
    if (G.S.prat) G.S.prat.setVisible(!!strati.prat);
    if (G.S.foto) G.S.foto.setVisible(!!strati.foto);
  }
  // cosa dice il PAI nel punto toccato (indicativo: fa fede il piano dell'Autorità di bacino)
  async function rischioInPunto(la, lo) {
    const q = (u) => { const url = `${u}/identify?f=json&geometry=${lo},${la}&geometryType=esriGeometryPoint&sr=4326&layers=all&tolerance=1&returnGeometry=false&mapExtent=${lo - 0.005},${la - 0.005},${lo + 0.005},${la + 0.005}&imageDisplay=400,400,96`; return window.Geo ? Geo.chiama(url) : fetch(url).then((r) => r.json()); };
    const [fr, al] = await Promise.all([q(RISCHIO.frane).catch(() => null), q(RISCHIO.alluv).catch(() => null)]);
    const f = fr && (fr.results || []).map((x) => (x.attributes || {}).per_fr_ita || x.value).filter(Boolean);
    const a = al && (al.results || []).sort((x, y) => x.layerId - y.layerId).map((x) => x.layerName).filter(Boolean);
    return { frane: f ? (f[0] || "") : null, alluv: a ? (a[0] || "") : null };
  }
  async function disegnaOmi() {
    G.pulisci("omi");
    if (!map || !strati.omi || !ultimo || !ultimo.cod) return;
    const Z = await zoneOmi(ultimo.cod); if (!Z.F.length || !map) return;
    const src = G.strato("omi", 8).getSource();
    Z.F.forEach((f) => { const g = new ol.format.GeoJSON().readGeometry(f.geometry, { dataProjection: "EPSG:4326", featureProjection: "EPSG:3857" }), ft = new ol.Feature(g); ft.setStyle(G.stile("#7c3aed", 2, "rgba(124,58,237,.06)", [6, 4], "OMI " + ((f.properties || {}).zona || ""))); src.addFeature(ft); });
    omiL = true;
  }
  function evidenzia(P) {
    G.pulisci("sel"); const src = G.strato("sel", 20).getSource();
    P.forEach((p) => { const f = new ol.Feature(G.poligono(p.pts)); f.setStyle(G.stile("#f97316", 4, "rgba(249,115,22,.25)")); src.addFeature(f); });
    const e = src.getExtent(), [lo1, la1] = ol.proj.toLonLat([e[0], e[1]]), [lo2, la2] = ol.proj.toLonLat([e[2], e[3]]);
    sel = { b: [[la1, lo1], [la2, lo2]], c: [(la1 + la2) / 2, (lo1 + lo2) / 2], n: P.length };
  }

  // ---------- pannello informazioni ----------
  // pannello in basso: si chiude con ✕ (o col tasto indietro), si riduce con ▾ e si riduce da solo quando sposti la mappa
  // volo morbido verso un punto (rispetta «riduci movimento»)
  function vola(la, lo, z) { if (!map) return; const v = map.getView(), ridotto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; if (ridotto) return G.vai(la, lo, z); v.animate({ center: G.da(la, lo), zoom: z != null ? z : v.getZoom(), duration: 700 }); }
  function pannello(html, lungo) { const el = $("#mp-info"); if (!el) return; if (window.MappaDividi && !/data-mdv/.test(html || "")) window.MappaDividi.chiudi(); el.classList.remove("ridotto"); el.classList.toggle("lungo", !!lungo); el.scrollTop = 0; el.innerHTML = html ? `<div class="mp-info-bar"><button class="mini" data-mp="riduci" aria-label="Riduci o apri le informazioni">▾</button><button class="mini" data-mp="chiudi-info" aria-label="Chiudi le informazioni">✕</button></div>` + html : ""; el.hidden = !html; }
  function riduci(si) { const el = $("#mp-info"); if (!el || el.hidden) return; const r = si == null ? !el.classList.contains("ridotto") : si; el.classList.toggle("ridotto", r); const b = $("[data-mp=riduci]", el); if (b) b.textContent = r ? "▴" : "▾"; }
  // v453: «Indietro» e ✕ tolgono ANCHE la particella evidenziata (prima restava selezionata fino alla chiusura della mappa)
  function deseleziona() { if (window.MappaDividi) window.MappaDividi.chiudi(); const c = !!(sel || ultimo); G.pulisci("sel"); G.pulisci("conf"); G.pulisci("ombra"); G.pulisci("omi"); sel = null; ultimo = null; omiL = null; return c; }
  function chiudiInfo() { const el = $("#mp-info"); if (!el || el.hidden) return false; deseleziona(); if (mis) { G.pulisci("mis"); mis = null; const ch = $("[data-mp=misura].chip"); if (ch) ch.classList.remove("on"); } pannello(""); return true; }
  // le «date vere» valgono solo per il punto dove sono state cercate: cambiando punto (o chiudendo la mappa) si tolgono
  function scordaDateVere() { DV.L = null; DV.punto = null; if (AN.anni) AN.anni = AN.anni.filter((x) => !x.vera); if (AN.scelto && AN.scelto.startsWith("dv")) { AN.scelto = ""; if (map) mettiAnno(); } }
  // 🏛️ v235 piani del Comune (PUC, PRG, RUEC…) caricati nella Biblioteca dello studio: si vedono toccando un punto del Comune
  async function pianiComune(comune, info) {
    if (!window.BIBLIO || !BIBLIO.perComune || !comune) return;
    let D = []; try { D = await BIBLIO.perComune(comune); } catch (e) { return; }
    const el = $("#mp-piani"); if (!el || ultimo !== info) return;
    el.innerHTML = D.length
      ? `<small>🏛️ <b>Piani di ${esc(comune)} nella Biblioteca:</b> ${D.map((d) => `${esc(d.piano || "documento")} «${esc(String(d.nome).slice(0, 40))}»`).join(" · ")} <button class="mini" data-mp="piani" data-comune="${esc(comune)}">Cerca nei piani</button></small>`
      : `<small>🏛️ Nessun piano di ${esc(comune)} nella Biblioteca. <button class="mini" data-mp="piani" data-comune="${esc(comune)}">Carica il PUC</button> <a class="mini" target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(`PUC "Comune di ${comune}" norme tecniche di attuazione filetype:pdf`)}">Cercalo online</a></small>`;
  }
  async function mostra(info) {
    if (DV.punto && Math.hypot(DV.punto[0] - info.la, DV.punto[1] - info.lo) > 0.0003) { scordaDateVere(); if (strati && strati.anni) barraAnni(); }
    ultimo = info; G.pulisci("conf"); G.pulisci("ombra");
    const { P, cod, comune, la, lo, sub } = info;
    let h = "";
    if (P && P.length) {
      const m = P.map((p) => misure(p.pts)).reduce((a, x) => ({ area: a.area + x.area, per: a.per + x.per }), { area: 0, per: 0 });
      info.area = m.area; info.per = m.per; info.foglio = fogDi(P[0].fo).n; info.sez = fogDi(P[0].fo).sez; info.part = P[0].num;
      h += `<b>📍 ${esc(comune || "")} · ${esc(nomeFoglio(P[0].fo))} · particella ${esc(P[0].num)}${sub ? " · sub " + esc(sub) : ""}</b>
        <small>Superficie grafica ≈ ${fmt(m.area)} m² · perimetro ≈ ${fmt(m.per)} m <i>(misura indicativa dalla mappa, non è la superficie catastale)</i></small>`;
      if (sub) h += `<small>ℹ️ Il subalterno è un'unità dentro il fabbricato: sulla mappa si vede la particella; il sub si verifica in visura o nell'elaborato planimetrico.</small>`;
    } else {
      h += `<b>📍 ${esc(comune || "Punto scelto")}</b><small>${info.noIdx && !navigator.onLine ? "Senza internet: il catasto di questo Comune non è salvato sul telefono. Con la rete, salva la «Zona senza internet»." : info.noIdx ? "Questo comune non è ancora pronto per riconoscere le particelle al tocco: leggi il numero sulla mappa. " + (info.chiesto === "ok" || info.chiesto === "già" ? "Ho chiesto di prepararlo: sarà pronto entro circa un'ora." : "") : "Qui non c'è una particella (strada, acqua o fuori mappa)."}</small>`;
    }
    h += `<div id="mp-piani"></div><div id="mp-omi"><small>⏳ Cerco la zona OMI…</small></div><div id="mp-ris"><small>⏳ Controllo frane e alluvioni…</small></div><div id="mp-punto"></div><div id="mp-app"></div><div class="mp-az"><button class="pop-btn" data-mp="scheda">🧭 Scheda completa: vincoli, rischi e fasce</button>`;
    if (P && P.length) {
      if (ctx.usa) h += `<button class="pop-btn" data-mp="usa">📁 Metti nella pratica</button>`;
      if (ctx.faldone) h += `<button class="pop-btn sec" data-mp="estratto">📎 Estratto nel Faldone</button><button class="pop-btn sec" data-mp="tavola">📐 Tavola di inquadramento nel Faldone</button>`;
      if (ctx.nuova) h += `<button class="pop-btn" data-mp="nuova">➕ Apri una pratica qui</button>`;
      h += `<button class="pop-btn sec" data-mp="copia">📋 Copia i dati</button>`;
    }
    if (P && P.length) h += `<button class="pop-btn sec" data-mp="confini">👥 Confinanti e capacità del lotto</button><button class="pop-btn sec" data-mp="dividi">📐 Dividi la particella</button>`;
    h += `<button class="pop-btn sec" data-mp="sole">☀️ Sole e fotovoltaico</button><button class="pop-btn sec" data-mp="ombre">🌗 Ombre e sole nelle ore del giorno</button>`;
    if (ctx.appunto) h += `<button class="pop-btn sec" data-mp="appunto">📝 Appunto qui</button>`;
    if (ctx.punto) h += `<button class="pop-btn${P && P.length ? " sec" : ""}" data-mp="punto">📌 Salva questo punto nella pratica</button>`;
    h += `<a class="pop-btn sec" href="https://www.google.com/maps/dir/?api=1&destination=${la},${lo}" target="_blank" rel="noopener">🧭 Portami qui</a>`;
    h += `<a class="pop-btn sec" href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${la},${lo}" target="_blank" rel="noopener">🚶 Street View</a>`;
    h += `<a class="pop-btn sec" href="https://sitap.cultura.gov.it/" target="_blank" rel="noopener">🏛️ Vincoli paesaggistici (SITAP)</a></div>`;
    pannello(h);
    pianiComune(comune, info);
    if (window.Geo) comuneEsigla(comune).then((cs) => Geo.rapido({ la, lo, comune: cs[0], sigla: cs[1] })).then((L) => { const el = $("#mp-punto"); if (!el || ultimo !== info) return;
      el.innerHTML = `<small>${L.map((r) => `${esc(r.k.replace(/ \(.*$/, "").replace(/ e gradi giorno$/, ""))}: <b>${esc(r.v.replace(/ \(.*$/, "").replace(/ · quota della casa.*$/, ""))}</b>`).join(" · ")}</small>`; }).catch(() => {});
    rischioInPunto(la, lo).then((r) => { const el = $("#mp-ris"); if (!el || ultimo !== info) return; info.rischio = r;
      if (r.frane == null && r.alluv == null) { el.innerHTML = `<small>⚠️ Frane e alluvioni: il servizio ISPRA non risponde ora.</small>`; return; }
      const t = (v, n) => v == null ? `${n}: non verificato` : v ? `${n}: <b>${esc(v)}</b>` : `${n}: nessuna area PAI`;
      el.innerHTML = `<small>⚠️ ${t(r.frane, "Frane")} · ${t(r.alluv, "Alluvioni")} <i>(mosaicatura ISPRA, indicativa: fa fede il PAI dell'Autorità di bacino)</i></small>`; });
    if (cod) {
      const Z = await zoneOmi(cod), z = Z.F.length ? zonaInPunto(Z, la, lo) : null, el = $("#mp-omi");
      if (!el || ultimo !== info) return;
      if (!z) { el.innerHTML = `<small>${navigator.onLine ? "Zona OMI: non trovata per questo punto." : "Zona OMI e quotazioni: servono internet."}</small>`; return; }
      const zd = (Z.zon || []).find((x) => x.ZONA === z.zona) || {};
      info.omi = { zona: z.zona, nome: zd.DIZIONE || "", fascia: zd.FASCIA || "", sem: Z.sem };
      el.innerHTML = `<small>🏷️ Zona OMI <b>${esc(z.zona)}</b> ${esc(zd.DIZIONE || "")} · semestre ${esc(String(Z.sem).slice(0, 4))}/${esc(String(Z.sem).slice(4))} · ⏳ quotazioni…</small>`;
      const Qv = await quotazioni(cod, Z.sem, z.zona, la, lo); if (ultimo !== info) return;
      info.omi.q = Qv;
      el.innerHTML = `<small>🏷️ Zona OMI <b>${esc(z.zona)}</b> ${esc(zd.DIZIONE || "")} · ${esc(String(Z.sem).slice(0, 4))}/${esc(String(Z.sem).slice(4))}</small>` + (Qv.length ? `<div class="mp-q">${Qv.map((q) => `<div><span>${esc(q.tip)} · ${esc(q.stato.toLowerCase())}</span><b>${esc(q.vmin)}–${esc(q.vmax)} €/m²</b><small>affitto ${esc(q.lmin)}–${esc(q.lmax)} €/m² al mese</small></div>`).join("")}</div><small class="mp-nota">Fonte: Agenzia delle Entrate – OMI. Sono un aiuto alla stima, non la sostituiscono.</small>` : `<small>Quotazioni non disponibili per questa zona.</small>`);
    }
  }

  // ---------- estratto vettoriale (dati CC BY dell'indice: si può salvare come immagine) ----------
  function estrattoSVG(info, div) { // div = ipotesi di divisione: le due parti colorate al posto della particella
    const ix = idx[info.cod]; if (!ix || !info.P) return null;
    const S = info.P.reduce((a, p) => [Math.min(a[0], p.b[0]), Math.min(a[1], p.b[1]), Math.max(a[2], p.b[2]), Math.max(a[3], p.b[3])], [90, 180, -90, -180]);
    const la0 = (S[0] + S[2]) / 2, kx = 111320 * Math.cos((la0 * Math.PI) / 180), ky = 110540;
    const lato = Math.max(80, (S[2] - S[0]) * ky * 2.2, (S[3] - S[1]) * kx * 2.2), dla = lato / ky / 2, dlo = lato / kx / 2, cy = la0, cx = (S[1] + S[3]) / 2;
    const B = [cy - dla, cx - dlo, cy + dla, cx + dlo], W = 800, X = (lo) => ((lo - B[1]) * kx) / lato * W, Y = (la) => ((B[2] - la) * ky) / lato * W;
    const V = ix.P.filter((p) => p.b[2] >= B[0] && p.b[0] <= B[2] && p.b[3] >= B[1] && p.b[1] <= B[3]);
    const poly = (p, st) => `<polygon points="${p.pts.map(([la, lo]) => X(lo).toFixed(1) + "," + Y(la).toFixed(1)).join(" ")}" ${st}/>`;
    const lab = (p, big) => { const c = p.pts.reduce((a, q) => [a[0] + q[0] / p.pts.length, a[1] + q[1] / p.pts.length], [0, 0]); const x = X(c[1]), y = Y(c[0]); return x > 10 && x < W - 10 && y > 10 && y < W - 10 ? `<text x="${x.toFixed(0)}" y="${y.toFixed(0)}" font-size="${big ? 22 : 13}" font-weight="${big ? 700 : 400}" text-anchor="middle" fill="${big ? "#9a3412" : "#334155"}">${esc(p.num)}</text>` : ""; };
    const scala = [10, 20, 50, 100, 200].find((m) => (m / lato) * W > 90) || 200, sw = (scala / lato) * W;
    const oggi = new Date().toLocaleDateString("it-IT");
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W + 90}" viewBox="0 0 ${W} ${W + 90}" font-family="Arial">
      <rect width="100%" height="100%" fill="#fff"/><g clip-path="url(#c)"><clipPath id="c"><rect width="${W}" height="${W}"/></clipPath>
      ${V.filter((p) => !info.P.includes(p)).map((p) => poly(p, 'fill="none" stroke="#64748b" stroke-width="1.2"')).join("")}
      ${div ? div.parti.map((x) => poly(x, `fill="${x.col}" fill-opacity=".35" stroke="${x.col}" stroke-width="3"`)).join("") : info.P.map((p) => poly(p, 'fill="#fed7aa" stroke="#ea580c" stroke-width="3"')).join("")}
      ${V.filter((p) => !info.P.includes(p)).map((p) => lab(p, false)).join("")}${div ? div.parti.filter((x) => x.scritta).map((x) => `<text x="${X(x.c[1]).toFixed(0)}" y="${Y(x.c[0]).toFixed(0)}" font-size="19" font-weight="700" text-anchor="middle" fill="#0f172a" stroke="#fff" stroke-width="4" paint-order="stroke">${esc(x.scritta)}</text>`).join("") : info.P.map((p) => lab(p, true)).join("")}</g>
      <rect x="0.5" y="0.5" width="${W - 1}" height="${W - 1}" fill="none" stroke="#0f172a"/>
      <g transform="translate(${W - 50},50)"><polygon points="0,-30 10,8 0,0 -10,8" fill="#0f172a"/><text y="26" text-anchor="middle" font-size="16" font-weight="700">N</text></g>
      <g transform="translate(20,${W - 24})"><rect width="${sw.toFixed(0)}" height="8" fill="#0f172a"/><text y="-6" font-size="13">${scala} m</text></g>
      <text x="16" y="${W + 30}" font-size="18" font-weight="700">${esc(info.comune || "")} – ${esc(nomeFoglio(info.P[0].fo))} – particella ${esc(info.P[0].num)}${info.sub ? " – sub " + esc(info.sub) : ""}</text>
      <text x="16" y="${W + 54}" font-size="13">${div ? esc(div.testo) + ". Indicativa, non è un frazionamento." : `Superficie grafica ≈ ${fmt(info.area || 0)} m² (indicativa). Estratto non ufficiale, solo orientativo.`}</text>
      <text x="16" y="${W + 76}" font-size="12" fill="#475569">Fonte: Agenzia delle Entrate – cartografia catastale (CC BY 4.0), dati del ${esc(ix.d)} · elaborato il ${oggi}</text></svg>`;
  }
  function svgInPng(svg, scala = 2) { return new Promise((ok, ko) => { const im = new Image(), u = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })); im.onload = () => { const c = document.createElement("canvas"); c.width = im.width * scala; c.height = im.height * scala; const g = c.getContext("2d"); g.scale(scala, scala); g.drawImage(im, 0, 0); URL.revokeObjectURL(u); c.toBlob((b) => ok({ blob: b, w: c.width, h: c.height }), "image/png"); }; im.onerror = ko; im.src = u; }); }

  // ---------- ricerca ----------
  function msg(t) { const el = $("#mp-msg"); if (el) { el.textContent = t || ""; el.hidden = !t; } }
  async function cerca(testo) {
    testo = String(testo || "").trim(); if (!testo) return;
    if (/^[\d\s.,;°'"′″NSEWOnsewo+-]+$/.test(testo) && /[.,°]/.test(testo) && window.MappaAttrezzi) { const co = window.MappaAttrezzi.leggiCoordinate(testo); if (co) { msg(""); vola(co[0], co[1], 18); tocco(co[0], co[1]); return; } }
    msg("⏳ Cerco…");
    const r = leggi(testo);
    let c = await comuneNelTesto(r.n);
    if (!c && ctx.comune) c = await comuneDaNome(ctx.comune);
    if (!c && ultimo && ultimo.cod) c = [ultimo.comune, ultimo.cod];
    if (c && r.foglio != null) {
      const ix = await indice(c[1]);
      if (!ix) {
        const ch = await chiediComune(c[1]);
        msg(`${c[0]} non è ancora pronto per la ricerca per foglio e particella. ${ch === "no" ? "Non riesco a chiederne la preparazione ora: riprova più tardi." : "L'ho chiesto: sarà pronto entro circa un'ora."} Intanto ti porto sul comune.`);
        const g = await geocodifica(c[0] + ", Italia"); if (g) G.vai(g.la, g.lo, 14);
        return;
      }
      // comuni divisi in sezioni (es. Caserta): se la sezione non è detta, si prova in tutte
      const sezioni = ix.sezioni || (ix.sezioni = [...new Set(ix.P.map((p) => fogDi(p.fo).sez))].sort());
      const prova = (fn) => { if (r.sez || sezioni.length < 2) return { sez: r.sez, v: fn(r.sez) }; const tr = sezioni.map((z) => ({ sez: z, v: fn(z) })).filter((x) => x.v); return tr.length ? Object.assign(tr[0], { altre: tr.slice(1).map((x) => x.sez) }) : { v: null }; };
      if (r.part) {
        const pr = prova((z) => ix.per.get(chiave(z, r.foglio, r.part))), P = pr.v; if (pr.sez) r.sez = pr.sez;
        if (!P) { msg(`Non trovo foglio ${r.foglio} particella ${r.part} a ${c[0]}. Controlla il numero (forse è stata soppressa o frazionata).`); const fb = ix.fogli[(r.sez || "") + r.foglio]; if (fb) G.adatta([[fb[0], fb[1]], [fb[2], fb[3]]]); return; }
        const altri = ix.per.get(chiave(r.sez, r.foglio, r.part) + "|altri");
        msg((altri ? `C'è una particella ${r.part} anche in ${altri.map(nomeFoglio).join(", ")}: ti mostro il foglio principale. ` : "") + (pr.altre && pr.altre.length ? `Trovata in sezione ${pr.sez}; esiste anche in sezione ${pr.altre.join(", ")}: se è un'altra, scrivi «sezione ${pr.altre[0]}».` : "")); evidenzia(P); G.adatta(sel.b, { maxZoom: 19 });
        mostra({ P, cod: c[1], comune: titolo(c[0]), la: sel.c[0], lo: sel.c[1], sub: r.sub }); disegnaOmi(); return;
      }
      const pf = prova((z) => ix.fogli[(z || "") + r.foglio]), fb = pf.v;
      if (fb) { msg(`${c[0]}, foglio ${r.foglio}: tocca una particella.`); G.adatta([[fb[0], fb[1]], [fb[2], fb[3]]]); } else msg(`Il foglio ${r.foglio} non risulta a ${c[0]}.`);
      return;
    }
    const g = await geocodifica(testo);
    if (!g) { msg("Non trovo questo indirizzo. Prova con via, numero e comune."); return; }
    msg(""); vola(g.la, g.lo, 18); tocco(g.la, g.lo);
  }
  async function tocco(la, lo) {
    const c = await comuneInPunto(la, lo); if (!c) { mostra({ la, lo }); return; }
    const ix = await indice(c[1]);
    let P = null;
    if (ix) { const p = ix.P.find((p) => la >= p.b[0] && la <= p.b[2] && lo >= p.b[1] && lo <= p.b[3] && dentro([la, lo], p.pts)); if (p) P = ix.P.filter((q) => q.fo === p.fo && q.num === p.num); }
    if (P) evidenzia(P); else { G.pulisci("sel"); sel = null; }
    const info = { P, cod: c[1], comune: ix ? titolo(ix.n) : c[0], la, lo, noIdx: !ix };
    if (!ix && navigator.onLine) info.chiesto = await chiediComune(c[1]);
    mostra(info); disegnaOmi();
  }

  // ---------- 📏 misura su mappa: distanze, superficie e perimetro di un poligono ----------
  function disegnaMisura() {
    G.pulisci("mis");
    const P = mis.pts; if (!P.length) { pannello(`<b>📏 Misura</b><small>Tocca la mappa per mettere i punti. Con 3 punti o più calcolo anche la superficie.</small><div class="mp-az"><button class="pop-btn sec" data-mp="misura">Fine</button></div>`); return; }
    const src = G.strato("mis", 30).getSource(), geo = P.length >= 3 ? G.poligono(P) : new ol.geom.LineString(P.map(([la, lo]) => G.da(la, lo)));
    const f = new ol.Feature(geo); f.setStyle(G.stile("#0ea5e9", 3, "rgba(14,165,233,.15)")); src.addFeature(f);
    P.forEach(([la, lo]) => { const pt = new ol.Feature(new ol.geom.Point(G.da(la, lo))); pt.setStyle(new ol.style.Style({ image: new ol.style.Circle({ radius: 6, fill: new ol.style.Fill({ color: "#fff" }), stroke: new ol.style.Stroke({ color: "#0369a1", width: 3 }) }) })); src.addFeature(pt); });
    let lin = 0; for (let i = 1; i < P.length; i++) lin += misure([P[i - 1], P[i]]).per / 2;
    const m = P.length >= 3 ? misure(P) : null;
    pannello(`<b>📏 Misura</b><small>${P.length} punti · lunghezza ${fmt(lin, 1)} m${m ? ` · superficie ≈ ${fmt(m.area)} m² · perimetro ≈ ${fmt(m.per, 1)} m` : ""}</small><small class="mp-nota">Misura indicativa sulla mappa, non sostituisce il rilievo.</small><div id="mp-prof"></div><div class="mp-az">${window.Geo && P.length >= 2 ? `<button class="pop-btn sec" data-mp="profilo">⛰️ Profilo del terreno</button>` : ""}<button class="pop-btn sec" data-mp="misu-annulla">🔁 Togli l'ultimo</button><button class="pop-btn" data-mp="misura">Fine</button></div>`);
  }
  function puntoMisura(la, lo) { mis.pts.push([la, lo]); disegnaMisura(); }

  // ---------- 🕰️ COM'ERA: foto aeree degli anni passati, con il confronto a tendina rispetto a oggi ----------
  const ponteMappa = () => { try { return String(JSON.parse(localStorage.getItem("ass_ponte") || '""') || "").replace(/\/+$/, ""); } catch (e) { return ""; } };
  async function anniDisponibili() {
    if (AN.anni) return AN.anni;
    const L = [];
    try {
      const d = await (await fetch(WAYBACK)).json(), per = {};
      for (const [k, v] of Object.entries(d)) { const m = /(\d{4})-(\d{2})-(\d{2})/.exec(v.itemTitle || ""); if (!m || !v.itemURL) continue; if (!per[m[1]] || per[m[1]].data < m[0]) per[m[1]] = { data: m[0], url: v.itemURL.replace("{level}", "{z}").replace("{row}", "{y}").replace("{col}", "{x}") }; }
      Object.entries(per).forEach(([a, v]) => L.push({ id: "wb" + a, anno: a, data: v.data, url: v.url, tipo: "wb", nota: "foto satellitare Esri del " + v.data.split("-").reverse().join("/") }));
    } catch (e) {}
    const pt = ponteMappa();
    PCN.forEach(([a, m, c]) => L.push({ id: "pcn" + a, anno: a, mappa: m, tipo: "pcn", off: !pt, nota: `ortofoto ${c} del Geoportale Nazionale (volo ${a})` }));
    L.sort((x, y) => y.anno.localeCompare(x.anno));
    return (AN.anni = L);
  }
  async function barraAnni() {
    const b = $("#mp-anni"); if (!b) return;
    b.hidden = !strati.anni;
    if (!strati.anni) { AN.scelto = ""; AN.conf = false; if (stoL && map) { map.removeLayer(stoL); stoL = null; } return; }
    b.innerHTML = `<small>Carico gli anni disponibili…</small>`;
    const L = await anniDisponibili();
    const LV = L.filter((x) => x.vera).sort((x, y) => y.data.localeCompare(x.data)), LA = L.filter((x) => !x.vera), cp = ultimo ? [ultimo.la, ultimo.lo] : (map ? G.centro() : [41.07, 14.33]);
    b.innerHTML = `<div class="mp-anni-l">${LA.map((x) => `<button class="chip${AN.scelto === x.id ? " on" : ""}" data-mp-anno="${x.id}"${x.off ? " disabled" : ""} title="${esc(x.nota)}">${x.anno}${x.tipo === "pcn" ? "*" : ""}</button>`).join("")}</div>
      ${LV.length ? `<div class="mp-anni-l" aria-label="Foto vere in questo punto"><small class="mp-dv-et">📅 Scattate qui:</small>${LV.map((x) => `<button class="chip${AN.scelto === x.id ? " on" : ""}" data-mp-anno="${x.id}" title="${esc(x.nota)}">${esc(gma(x.data))}</button>`).join("")}</div>` : ""}
      <div class="mp-anni-c"><button class="chip" data-mp="date-vere"${DV.corre ? " disabled" : ""}>${DV.corre ? "⏳ Cerco le date…" : "📅 Date vere qui"}</button><a class="chip mp-chip-a" href="${copernicus(cp[0], cp[1])}" target="_blank" rel="noopener" title="Foto Sentinel-2 ogni 5 giorni, dettaglio 10 m">🛰️ Copernicus (ogni 5 giorni)</a>${ctx.epoca ? `<button class="chip" data-mp="epoca">🕰️ Prova dell'epoca nel Faldone</button>` : ""}<button class="chip${AN.conf ? " on" : ""}" data-mp-conf>↔️ Confronta con oggi</button>${AN.conf ? `<input type="range" id="mp-tenda" min="0" max="100" value="${AN.pos}" aria-label="Sposta la tendina">` : ""}</div>
      <small id="mp-anni-n">${DV.L && DV.L.errore ? "Le date vere non sono arrivate (servizio Esri): riprova tra poco. " : Array.isArray(DV.L) && !DV.L.length ? "In questo punto Esri non ha foto con data. " : ""}${AN.scelto ? esc((L.find((x) => x.id === AN.scelto) || {}).nota || "") : "Scegli un anno: la foto di quell'anno copre la mappa. «📅 Date vere qui» trova le foto davvero diverse nel punto scelto, con il giorno dello scatto."}${L.some((x) => x.off) ? " · *1988-2012 si vedono solo con il ponte Cloudflare acceso." : " · *Geoportale Nazionale."}</small>`;
    const r = $("#mp-tenda"); if (r) r.oninput = () => { AN.pos = +r.value; if (map) map.render(); };
  }
  async function mettiAnno() {
    if (!map) return;
    if (stoL) { map.removeLayer(stoL); stoL = null; }
    const x = (AN.anni || []).find((y) => y.id === AN.scelto);
    if (x) {
      stoL = x.tipo === "wb"
        ? new ol.layer.Tile({ zIndex: 2, preload: 1, source: new ol.source.XYZ({ url: x.url, maxZoom: 19, attributions: [] }) })
        : new ol.layer.Image({ zIndex: 2, source: new ol.source.ImageWMS({ url: ponteMappa() + "/aeree?map=/ms_ogc/WMS_v1.3/raster/" + x.mappa + ".map", projection: "EPSG:4326", ratio: 1, params: { LAYERS: `OI.ORTOIMMAGINI.${x.anno}.33,OI.ORTOIMMAGINI.${x.anno}.32`, FORMAT: "image/jpeg", VERSION: "1.3.0", STYLES: "" } }) });
      // tendina: la foto storica si vede solo a sinistra della linea, a destra resta il satellite di oggi
      stoL.on("prerender", (e) => { if (!AN.conf) return; const c = e.context, w = c.canvas.width * AN.pos / 100; c.save(); c.beginPath(); c.rect(0, 0, w, c.canvas.height); c.clip(); });
      stoL.on("postrender", (e) => { if (!AN.conf) return; const c = e.context, w = c.canvas.width * AN.pos / 100; c.restore(); c.save(); c.fillStyle = "#fff"; c.fillRect(w - 1, 0, 2, c.canvas.height); c.restore(); });
      map.addLayer(stoL);
      if (AN.conf && !strati.sat) { strati.sat = true; applicaStrati(); const ch = $('[data-mp-strato="sat"]'); if (ch) ch.classList.add("on"); }
    }
    barraAnni();
  }
  window._mappaAnni = { anniDisponibili, AN };

  // ---------- 📅 DATE VERE DELLE FOTO (v227, idea dal metodo OSINT «foto satellitari per data»): Esri Wayback pubblica una nuova
  // versione ogni poche settimane, ma in un punto la foto cambia solo ogni tanto. Qui si chiede, per il punto scelto, in quali
  // versioni la foto è DAVVERO cambiata (servizio «tilemap») e la data in cui è stata SCATTATA (servizio dei metadati). Stesso
  // metodo dell'app ufficiale Esri Wayback (libreria @esri/wayback-core, Apache 2.0). Tutto gratuito e senza chiavi.
  const WB_MAP = "https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/MapServer";
  const DV = { punto: null, L: null, corre: false };
  let wbCfg = null;
  async function configWb() {
    if (wbCfg) return wbCfg;
    const d = await (await fetch(WAYBACK)).json(), L = [];
    for (const [k, v] of Object.entries(d)) { const m = /(\d{4})-(\d{2})-(\d{2})/.exec(v.itemTitle || ""); if (!m || !v.itemURL) continue; L.push({ rel: +k, uscita: m[0], url: v.itemURL.replace("{level}", "{z}").replace("{row}", "{y}").replace("{col}", "{x}"), meta: v.metadataLayerUrl || "" }); }
    L.sort((a, b) => a.uscita.localeCompare(b.uscita) || a.rel - b.rel);
    return (wbCfg = L);
  }
  const tileDi = (la, lo, z) => { const n = 2 ** z, s = Math.sin((la * Math.PI) / 180); return [Math.floor(((lo + 180) / 360) * n), Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n)]; };
  async function jsonDa(u, ms = 15000) { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms); try { const r = await fetch(u, { signal: ctl.signal }); if (!r.ok) throw new Error("HTTP " + r.status); return await r.json(); } finally { clearTimeout(t); } }
  async function metaWb(it, la, lo, z) {
    if (!it.meta) return null;
    const q = new URLSearchParams({ f: "json", where: "1=1", outFields: "SRC_DATE2,NICE_DESC,SRC_DESC,SAMP_RES", geometry: JSON.stringify({ spatialReference: { wkid: 4326 }, x: lo, y: la }), returnGeometry: "false", geometryType: "esriGeometryPoint", spatialRel: "esriSpatialRelIntersects" });
    const d = await jsonDa(`${it.meta}/${Math.min(13, Math.max(0, 23 - z))}/query?${q}`); const a = ((d.features || [])[0] || {}).attributes; if (!a || !a.SRC_DATE2) return null;
    return { data: new Date(a.SRC_DATE2).toISOString().slice(0, 10), chi: [a.NICE_DESC, a.SRC_DESC].filter((x) => x && x !== "---").join(" "), ris: a.SAMP_RES ? Math.round(a.SAMP_RES * 100) / 100 : null };
  }
  // ritorna le foto diverse nel punto: [{ rel, data (scatto), uscita, chi, ris, url }], dalla più recente
  async function dateVere(la, lo, z = 17) {
    const C = await configWb(), byRel = new Map(C.map((x) => [x.rel, x])), [x, y] = tileDi(la, lo, z), trovati = [];
    let rel = C[C.length - 1].rel, giri = 0;
    while (rel && giri++ < 40) {
      const d = await jsonDa(`${WB_MAP}/tilemap/${rel}/${z}/${y}/${x}`); if (!d || !d.data || !d.data[0]) break;
      const r = d.select && d.select[0] ? +d.select[0] : rel, it = byRel.get(r); if (!it) break;
      trovati.push(it); const i = C.indexOf(it); rel = i > 0 ? C[i - 1].rel : null;
    }
    const out = [], visti = new Set();
    for (const it of trovati) { let m = null; try { m = await metaWb(it, la, lo, z); } catch (e) {} const k = m ? m.data : "u" + it.uscita; if (visti.has(k)) continue; visti.add(k); out.push({ rel: it.rel, uscita: it.uscita, url: it.url, data: m ? m.data : "", chi: m ? m.chi : "", ris: m ? m.ris : null }); }
    return out;
  }
  const gma = (s) => String(s || "").split("-").reverse().join("/");
  async function cercaDateVere() {
    if (DV.corre) return; const c = ultimo ? [ultimo.la, ultimo.lo] : G.centro(); DV.corre = true; DV.punto = c; DV.L = null; barraAnni();
    try { DV.L = await dateVere(c[0], c[1]); } catch (e) { DV.L = { errore: true }; }
    DV.corre = false;
    if (Array.isArray(DV.L)) { const A = AN.anni || (AN.anni = []); for (const f of DV.L) { const id = "dv" + f.rel; if (!A.some((y) => y.id === id)) A.push({ id, anno: (f.data || f.uscita).slice(0, 4), data: f.data || f.uscita, url: f.url, tipo: "wb", vera: true, nota: `foto scattata il ${gma(f.data) || "?"}${f.chi ? " · " + f.chi : ""}${f.ris ? ` · dettaglio ${String(f.ris).replace(".", ",")} m` : ""} (Esri Wayback, uscita del ${gma(f.uscita)})` }); } }
    barraAnni();
  }
  window._dateVere = dateVere;
  const copernicus = (la, lo) => `https://browser.dataspace.copernicus.eu/?zoom=16&lat=${(+la).toFixed(5)}&lng=${(+lo).toFixed(5)}&datasetId=S2_L2A_CDAS&cloudCoverage=30`;

  // ---------- 🌗 OMBRE E SOLE (v227, idea da SunCalc): posizione del sole calcolata sul telefono (formule NOAA semplificate,
  // errore ~0,5°), ombra di un edificio alto H sul terreno piano, ore di sole del giorno. Niente internet, niente chiavi.
  function solePos(dt, la, lo) {
    const r = Math.PI / 180, n = dt.getTime() / 864e5 + 2440587.5 - 2451545.0;
    const L = (280.46 + 0.9856474 * n) % 360, g = ((357.528 + 0.9856003 * n) % 360) * r;
    const lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r, eps = (23.439 - 0.0000004 * n) * r;
    const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)), dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    const gmst = (((18.697374558 + 24.06570982441908 * n) % 24) + 24) % 24, H = (gmst * 15 + lo) * r - ra, phi = la * r;
    const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
    const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(H));
    return { alt: alt / r, az: ((az / r) % 360 + 360) % 360 };
  }
  // alba, tramonto e ore di sole (sole sopra l'orizzonte; con un orizzonte libero)
  function giornoSole(y, m, d, la, lo) {
    let alba = null, tram = null, max = { alt: -90, ora: null };
    for (let k = 0; k <= 24 * 12; k++) { const t = new Date(y, m, d, 0, k * 5), p = solePos(t, la, lo); if (p.alt > -0.833 && alba == null) alba = t; if (p.alt > -0.833) tram = t; if (p.alt > max.alt) max = { alt: p.alt, ora: t }; }
    return { alba, tram, ore: alba && tram ? (tram - alba) / 36e5 : 0, max };
  }
  function inviluppo(P) { // inviluppo convesso (catena monotona) di punti [x, y]
    const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p; const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], hi = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of p.slice().reverse()) { while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  }
  // ombra (in [lat, lon]) di una sagoma alta h metri con il sole in pos; base = punti [lat, lon] (1 punto = palo)
  function ombraDi(base, h, pos) {
    if (pos.alt <= 0.5) return null; const L = Math.min(h / Math.tan((pos.alt * Math.PI) / 180), 400), a = (pos.az * Math.PI) / 180;
    const la0 = base[0][0], k = Math.cos((la0 * Math.PI) / 180), dx = -L * Math.sin(a), dy = -L * Math.cos(a);
    const sp = base.map(([la, lo]) => [la + dy / 110540, lo + dx / (111320 * k)]);
    if (base.length === 1) return { linea: [base[0], sp[0]], L };
    const loc = (q) => [(q[1] - base[0][1]) * 111320 * k, (q[0] - la0) * 110540], H = inviluppo([...base, ...sp].map(loc));
    return { poli: H.map(([x, y]) => [la0 + y / 110540, base[0][1] + x / (111320 * k)]), L };
  }
  const OMB = { g: "oggi", ora: 10, h: 7, tutto: false };
  const giornoDi = (g) => { const n = new Date(), y = n.getFullYear(); return g === "dic" ? [y, 11, 21] : g === "mar" ? [y, 2, 21] : g === "giu" ? [y, 5, 21] : [y, n.getMonth(), n.getDate()]; };
  const hhmm = (t) => (t ? t.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }) : "—");
  const dirDa = (az) => ["nord", "nord-est", "est", "sud-est", "sud", "sud-ovest", "ovest", "nord-ovest"][Math.round(az / 45) % 8];
  function disegnaOmbre(I) {
    G.pulisci("ombra"); const src = G.strato("ombra", 15).getSource(), [y, m, d] = giornoDi(OMB.g);
    const base = I.P && I.P.length ? I.P[0].pts : [[I.la, I.lo]], ore = OMB.tutto ? Array.from({ length: 23 }, (_, i) => 7 + i * 0.5) : [OMB.ora];
    let ult = null;
    for (const o of ore) { const t = new Date(y, m, d, Math.floor(o), Math.round((o % 1) * 60)), p = solePos(t, I.la, I.lo), s = ombraDi(base, OMB.h, p); if (!s) continue; ult = { p, s, t };
      const f = new ol.Feature(s.poli ? G.poligono(s.poli) : new ol.geom.LineString(s.linea.map(([la, lo]) => G.da(la, lo))));
      f.setStyle(G.stile("rgba(30,41,59,.75)", s.poli ? 1 : 4, s.poli ? `rgba(30,41,59,${OMB.tutto ? 0.12 : 0.38})` : null)); src.addFeature(f); }
    return ult;
  }
  function mostraOmbre(I) {
    const [y, m, d] = giornoDi(OMB.g), gs = giornoSole(y, m, d, I.la, I.lo), t = new Date(y, m, d, Math.floor(OMB.ora), Math.round((OMB.ora % 1) * 60)), p = solePos(t, I.la, I.lo);
    const u = disegnaOmbre(I), L = u && !OMB.tutto ? u.s.L : null, bTot = (g, n) => `<button class="chip${OMB.g === g ? " on" : ""}" data-mp-omg="${g}">${n}</button>`;
    pannello(`<b>🌗 Ombre e sole${I.comune ? " · " + esc(I.comune) : ""}</b>
      <div class="ass-vbtn mp-omb-g">${bTot("dic", "21 dic")}${bTot("mar", "21 mar")}${bTot("giu", "21 giu")}${bTot("oggi", "Oggi")}<button class="chip${OMB.tutto ? " on" : ""}" data-mp="omb-tutto">Tutto il giorno</button></div>
      <label class="mp-campo">Ora: <b id="mp-omb-ora">${hhmm(t)}</b><input type="range" id="mp-omb-r" min="5" max="21" step="0.25" value="${OMB.ora}" aria-label="Ora del giorno"${OMB.tutto ? " disabled" : ""}></label>
      <label class="mp-campo">Altezza ${I.P && I.P.length ? "dell'edificio sulla particella" : "dell'oggetto nel punto (palo, muro, albero)"} in metri <input id="mp-omb-h" type="number" inputmode="decimal" min="1" max="200" step="0.5" value="${OMB.h}"></label>
      <small>Alba <b>${hhmm(gs.alba)}</b> · tramonto <b>${hhmm(gs.tram)}</b> · <b>${fmt(gs.ore, 1)} ore</b> di sole con l'orizzonte libero · a mezzogiorno il sole è alto ${fmt(gs.max.alt)}° (alle ${hhmm(gs.max.ora)}).</small>
      <small>${p.alt > 0 ? `Alle ${hhmm(t)} il sole è a <b>${dirDa(p.az)}</b> (${fmt(p.az)}°), alto ${fmt(p.alt)}°${L != null ? `: l'ombra è lunga circa <b>${fmt(L, 1)} m</b> verso ${dirDa((p.az + 180) % 360)}` : ""}.` : `Alle ${hhmm(t)} il sole è sotto l'orizzonte.`}${OMB.tutto ? " Sulla mappa: le ombre dalle 7 alle 18, ogni mezz'ora; dove sono più scure l'ombra resta più a lungo." : ""}</small>
      <small class="mp-nota">Calcolo indicativo sul telefono: terreno piano, senza le ombre di edifici, alberi e colline vicini. ${I.P && I.P.length ? "La sagoma usata è la particella: se il fabbricato è più piccolo, l'ombra reale è minore." : ""} Per il fotovoltaico usa anche ☀️ Sole e fotovoltaico.</small>
      <div class="mp-az"><button class="pop-btn sec" data-mp="indietro-punto">📍 Torna al punto</button></div>`, true);
    const r = $("#mp-omb-r"); if (r) r.oninput = () => { OMB.ora = +r.value; const tt = new Date(y, m, d, Math.floor(OMB.ora), Math.round((OMB.ora % 1) * 60)), el = $("#mp-omb-ora"); if (el) el.textContent = hhmm(tt); disegnaOmbre(I); };
    if (r) r.onchange = () => mostraOmbre(I);
    const h = $("#mp-omb-h"); if (h) h.onchange = () => { const v = +String(h.value).replace(",", "."); if (v > 0 && v <= 200) { OMB.h = v; mostraOmbre(I); } };
  }
  window._ombre = { solePos, giornoSole, ombraDi };

  // ---------- 🕰️ PROVA DELL'EPOCA (idea 10): una tavola con le foto aeree di più anni sulla stessa particella ----------
  const EP = { ult: null };
  const merc = (la, lo, z) => { const n = 256 * 2 ** z, s = Math.sin((la * Math.PI) / 180); return [((lo + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; };
  const bitmap = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error("HTTP " + r.status); const bl = await r.blob(); if (!/^image\//.test(bl.type) && bl.size < 2000) throw new Error("non è un'immagine"); return createImageBitmap(bl); };
  async function fotoAnno(x, B, W) {
    const c = document.createElement("canvas"); c.width = c.height = W; const g = c.getContext("2d"); g.fillStyle = "#ddd"; g.fillRect(0, 0, W, W);
    if (x.tipo === "pcn") { const pt = ponteMappa(); if (!pt) return null;
      const u = `${pt}/aeree?map=/ms_ogc/WMS_v1.3/raster/${x.mappa}.map&SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.ORTOIMMAGINI.${x.anno}.33,OI.ORTOIMMAGINI.${x.anno}.32&STYLES=&CRS=EPSG:4326&BBOX=${B[0]},${B[1]},${B[2]},${B[3]}&WIDTH=${W}&HEIGHT=${W}&FORMAT=image/jpeg`;
      g.drawImage(await bitmap(u), 0, 0, W, W); return { c, pr: (la, lo) => [((lo - B[1]) / (B[3] - B[1])) * W, ((B[2] - la) / (B[2] - B[0])) * W] }; }
    const lato = (B[2] - B[0]) * 110540, zz = Math.max(12, Math.min(19, Math.floor(Math.log2((156543 * Math.cos((B[0] * Math.PI) / 180) * W * 1.5) / lato))));
    for (const z of [zz, zz - 1]) {
      const [x1, y1] = merc(B[2], B[1], z), [x2, y2] = merc(B[0], B[3], z), sx = W / (x2 - x1), sy = W / (y2 - y1); let ok = 0; const J = [];
      for (let tx = Math.floor(x1 / 256); tx <= Math.floor(x2 / 256); tx++) for (let ty = Math.floor(y1 / 256); ty <= Math.floor(y2 / 256); ty++)
        J.push(bitmap(x.url.replace("{z}", z).replace("{y}", ty).replace("{x}", tx)).then((im) => { g.drawImage(im, (tx * 256 - x1) * sx, (ty * 256 - y1) * sy, 256 * sx + 1, 256 * sy + 1); ok++; }).catch(() => {}));
      await Promise.all(J); if (ok) return { c, pr: (la, lo) => { const [mx, my] = merc(la, lo, z); return [(mx - x1) * sx, (my - y1) * sy]; } };
    }
    return null;
  }
  async function tavolaEpoca(I) {
    const L = await anniDisponibili(), wb = L.filter((x) => x.tipo === "wb").sort((a, b) => a.anno.localeCompare(b.anno)), pcn = L.filter((x) => x.tipo === "pcn").sort((a, b) => a.anno.localeCompare(b.anno));
    const scelti = [...pcn, ...[wb[0], wb[Math.floor(wb.length / 3)], wb[Math.floor((2 * wb.length) / 3)], wb[wb.length - 1]].filter((x, i, a) => x && a.indexOf(x) === i)].slice(0, 9);
    const P = I.P.flatMap((p) => p.pts), b = [Math.min(...P.map((q) => q[0])), Math.min(...P.map((q) => q[1])), Math.max(...P.map((q) => q[0])), Math.max(...P.map((q) => q[1]))];
    const cla = (b[0] + b[2]) / 2, clo = (b[1] + b[3]) / 2, kx = Math.cos((cla * Math.PI) / 180), mezzo = Math.max(45, ((Math.max(b[2] - b[0], (b[3] - b[1]) * kx) * 110540) / 2) * 1.6) / 110540;
    const B = [cla - mezzo, clo - mezzo / kx, cla + mezzo, clo + mezzo / kx], W = 360, fatti = [], saltati = [];
    for (const x of scelti) { try { const f = await fotoAnno(x, B, W); if (!f) { saltati.push(x.anno); continue; }
      const g = f.c.getContext("2d"); g.strokeStyle = "#f97316"; g.lineWidth = 3; I.P.forEach((p) => { g.beginPath(); p.pts.forEach((q, i) => { const [px, py] = f.pr(q[0], q[1]); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); g.stroke(); });
      fatti.push({ c: f.c, etichetta: x.tipo === "wb" ? x.data.split("-").reverse().join("/") : "volo " + x.anno, fonte: x.tipo === "wb" ? "Esri World Imagery Wayback" : "Geoportale Nazionale (MASE)" }); } catch (e) { saltati.push(x.anno); } }
    if (!fatti.length) return null;
    const col = 2, rig = Math.ceil(fatti.length / col), T = 56, E = 30, Wt = col * W + (col + 1) * 10, Ht = T + rig * (W + E + 10) + 40, c = document.createElement("canvas"); c.width = Wt; c.height = Ht;
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, Wt, Ht); g.fillStyle = "#111"; g.font = "13px sans-serif"; g.fillText(`Foto aeree e satellitari sulla stessa area (lato ≈ ${Math.round(mezzo * 2 * 110540)} m). Particella contornata in arancione.`, 10, 46);
    fatti.forEach((f, i) => { const x = 10 + (i % col) * (W + 10), y = T + Math.floor(i / col) * (W + E + 10); g.drawImage(f.c, x, y); g.fillStyle = "#111"; g.font = "bold 15px sans-serif"; g.fillText(f.etichetta, x, y + W + 18); g.font = "11px sans-serif"; g.fillStyle = "#555"; g.fillText(f.fonte, x + 120, y + W + 18); });
    g.fillStyle = "#555"; g.font = "11px sans-serif"; g.fillText(`Preparata con Super Agente il ${new Date().toLocaleDateString("it-IT")}. Le date delle foto Esri sono quelle del rilascio; per atti ufficiali usare le ortofoto certificate.`, 10, Ht - 14);
    const png = () => new Promise((ok, ko) => c.toBlob((x) => (x ? ok(x) : ko(new Error("immagine"))), "image/png"));
    const blobIA = await png(); // copia per i tecnici: senza Comune, foglio e particella
    g.fillStyle = "#111"; g.font = "bold 20px sans-serif"; g.fillText(`Prova dell'epoca – ${I.comune || ""} foglio ${I.foglio} particella ${I.part}`, 10, 26);
    const blob = await png();
    return { blob, blobIA, w: Wt, h: Ht, anni: fatti.map((f) => ({ etichetta: f.etichetta, fonte: f.fonte })), saltati };
  }

  // ---------- apertura ----------
  // 🗺️ v231 territorio (bot scripts/territorio.py, solo Campania): ⛽ distributori con i prezzi MIMIT, 🔌 colonnine OSM, 🧭 confini ISTAT
  const TER = {};
  async function datiTer(nome) { if (!TER[nome]) TER[nome] = fetch(`data/${nome}.json`, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).catch(() => null); return TER[nome]; }
  const euroL = (v) => (v == null ? "—" : v.toFixed(3).replace(".", ","));
  const CARB = { B: "Benzina", G: "Gasolio", L: "GPL", M: "Metano" };
  // stili fatti una volta sola (con ~2000 distributori creare stili a ogni fotogramma fa scattare la mappa)
  const ST = {};
  const stileUna = (k, fn) => ST[k] || (ST[k] = fn());
  const inCarica = {};
  // 🧭 v286 confini d'Italia: ogni regione ha il suo file (bot territorio.py); l'app carica solo quelle che si vedono nella mappa
  const confiniFatti = {};
  function disegnaConfini(d) {
        const src = G.strato("confini", 3).getSource(), fmt = new ol.format.GeoJSON(), linea = new ol.style.Stroke({ color: "rgba(30,41,59,.75)", width: 1.6, lineDash: [6, 4] }), solo = new ol.style.Style({ stroke: linea });
        d.comuni.forEach((c) => { const f = new ol.Feature(fmt.readGeometry({ type: "MultiPolygon", coordinates: c.g }, { dataProjection: "EPSG:4326", featureProjection: "EPSG:3857" })); f.set("comune", c);
          const conNome = new ol.style.Style({ stroke: linea, text: new ol.style.Text({ text: c.n, font: "600 12px system-ui, sans-serif", fill: new ol.style.Fill({ color: "#1e293b" }), stroke: new ol.style.Stroke({ color: "#fff", width: 3 }) }) });
          f.setStyle((ft, res) => (res < 40 ? conNome : solo)); src.addFeature(f); });
  }
  async function regioniVista() {
    if (!map || !strati.confini || !G.S.confini || G.zoom() < 9) return; // da lontano non si caricano regioni intere
    const ind = await datiTer("confini_indice"); if (!ind || !ind.regioni) return;
    const e = ol.proj.transformExtent(map.getView().calculateExtent(map.getSize()), "EPSG:3857", "EPSG:4326");
    for (const [nm, r] of Object.entries(ind.regioni)) {
      if (r.f === "confini_campania" || confiniFatti[r.f]) continue;
      const b = r.b; if (e[0] > b[2] || e[2] < b[0] || e[1] > b[3] || e[3] < b[1]) continue;
      confiniFatti[r.f] = true;
      try { const d = await datiTer(r.f); if (d && Array.isArray(d.comuni)) disegnaConfini(d); else { confiniFatti[r.f] = false; delete TER[r.f]; } } catch (er) { confiniFatti[r.f] = false; }
    }
  }
  async function disegnaTerritorio() {
    if (!map) return;
    for (const k of ["confini", "carb", "ricar"]) { if (G.S[k]) G.S[k].setVisible(!!strati[k]); }
    const passi = [
      ["confini", "confini_campania", (d) => Array.isArray(d.comuni), "I confini dei Comuni arrivano col primo giro del bot (ogni mattina).", (d) => { disegnaConfini(d); setTimeout(regioniVista, 300); }],
      ["carb", "carburanti", (d) => Array.isArray(d.impianti), "I prezzi dei carburanti arrivano col primo giro del bot (ogni mattina dopo le 8).", (d) => {
        const L = G.strato("carb", 30); L.setMinZoom(10.5); const src = L.getSource(), med = d.medie_self || {};
        d.impianti.forEach((x) => { const k = x.pr.B ? "B" : x.pr.G ? "G" : Object.keys(x.pr)[0], self = (x.pr[k] || [])[0], v = self ?? (x.pr[k] || [])[1], m = (med[x.p] || {})[k];
          const col = self == null || m == null ? "#64748b" : self <= m - 0.02 ? "#16a34a" : self >= m + 0.03 ? "#dc2626" : "#d97706"; // colore solo col prezzo self (la media è dei self)
          const f = new ol.Feature(new ol.geom.Point(G.da(x.la, x.lo))); f.set("carb", x); let et = null;
          f.setStyle((ft, res) => { const sp = stileUna("c" + col, () => spillo(col, "⛽")); if (res >= 20) return sp; if (!et) et = etichetta(`${(x.b || "").slice(0, 12)} ${euroL(v)}`); return [sp, et]; }); src.addFeature(f); });
      }],
      ["ricar", "colonnine", (d) => Array.isArray(d.colonnine), "Le colonnine arrivano col primo giro del bot (ogni mattina).", (d) => {
        const L = G.strato("ricar", 31); L.setMinZoom(9.5); const src = L.getSource();
        d.colonnine.forEach((x) => { const f = new ol.Feature(new ol.geom.Point(G.da(x.la, x.lo))); f.set("ricar", x); const col = x.kw >= 50 ? "#7c3aed" : "#0891b2"; f.setStyle(stileUna("r" + col, () => spillo(col, "🔌"))); src.addFeature(f); });
      }],
    ];
    for (const [k, file, buono, avviso, disegna] of passi) {
      if (!strati[k] || G.S[k] || inCarica[k]) continue;
      inCarica[k] = true;
      try {
        const d = await datiTer(file);
        if (!map) return;
        if (!d || !buono(d)) { delete TER[file]; avvisoTer(avviso); continue; } // senza rete il service worker può dare «{}»: si riprova la prossima volta
        disegna(d); G.S[k].setVisible(!!strati[k]); // spento mentre arrivava il file: resta spento
      } catch (e) { avvisoTer("Strato non disponibile ora: " + (e.message || e)); } finally { inCarica[k] = false; }
    }
  }
  function avvisoTer(t) { const a = $("#mp-avviso"); if (a) { a.textContent = t; a.hidden = false; setTimeout(() => { if (a.textContent === t) a.textContent = ""; }, 6000); } }
  async function schedaTer(ft) {
    const x = ft.get("carb"), r = ft.get("ricar"), vai = (la, lo) => `<a class="pop-btn sec" href="https://www.google.com/maps/dir/?api=1&destination=${la},${lo}" target="_blank" rel="noopener">Portami qui</a>`;
    if (x) {
      const d = await datiTer("carburanti"), med = ((d && d.medie_self) || {})[x.p] || {};
      // i 3 più economici entro 5 km per lo stesso carburante (benzina, se no gasolio)
      const k = x.pr.B ? "B" : "G", vicini = ((d && d.impianti) || []).filter((y) => y.id !== x.id && y.pr[k] && y.pr[k][0] && Math.hypot((y.la - x.la) * 111, (y.lo - x.lo) * 84) < 5).sort((a, b) => a.pr[k][0] - b.pr[k][0]).slice(0, 3);
      pannello(`<b>⛽ ${esc(x.b || "")} · ${esc(x.n || "")}</b><small>${esc(x.i || "")}, ${esc(x.c || "")} (${esc(x.p)}) · prezzi del ${esc(String(x.d || "").split("-").reverse().join("/"))}</small>
        <table class="mp-tab"><tr><th></th><th>self</th><th>servito</th><th>media ${esc(x.p)}</th></tr>${Object.keys(CARB).filter((c) => x.pr[c]).map((c) => `<tr><td>${CARB[c]}</td><td>${euroL(x.pr[c][0])}</td><td>${euroL(x.pr[c][1])}</td><td>${euroL(med[c])}</td></tr>`).join("")}</table>
        ${vicini.length ? `<small>Più economici entro 5 km (${CARB[k]} self): ${vicini.map((y) => `${esc(y.b)} ${esc(y.c)} ${euroL(y.pr[k][0])}`).join(" · ")}</small>` : ""}
        <div class="mp-az">${vai(x.la, x.lo)}</div><small class="mp-fonte">Fonte: prezzi comunicati dai gestori al Ministero (MIMIT, open data). Il prezzo alla pompa può essere cambiato.</small>`);
      return;
    }
    if (r) {
      pannello(`<b>🔌 ${esc(r.n || r.op || "Colonnina di ricarica")}</b><small>${[r.op && "Gestore: " + r.op, r.cap && r.cap + " posti", r.prese.length && "Prese: " + r.prese.join(", "), r.kw && "fino a " + r.kw + " kW", r.fee === "no" ? "gratuita" : r.fee === "yes" ? "a pagamento" : "", r.h && "Orari: " + r.h].filter(Boolean).map(esc).join(" · ") || "Dettagli non indicati in OpenStreetMap"}</small>
        <div class="mp-az">${vai(r.la, r.lo)}</div><small class="mp-fonte">Fonte: © OpenStreetMap. Disponibilità in tempo reale non nota: controlla nell'app del gestore.</small>`);
    }
  }
  async function apri(opz = {}) {
    ctx = opz; strati = Object.assign({ part: true, fabb: true, fogli: false, omi: true, sat: false, rischio: false, prat: true, foto: true, confini: false, carb: false, ricar: false }, ls.get("mappa_strati", {})); strati.anni = false;
    let el = $("#mappa-sheet"); if (el) el.remove();
    el = document.createElement("div"); el.id = "mappa-sheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Mappa catastale");
    el.innerHTML = `<div class="mp-top"><button class="mini" data-mp="chiudi" aria-label="Chiudi la mappa">✕</button><input id="mp-q" type="search" enterkeyhint="search" placeholder="Via e comune, oppure «Marcianise foglio 5 particella 1009»" autocomplete="off"><button class="mini" data-mp="mic" aria-label="Detta">🎙️</button><button class="mini" data-mp="vai" aria-label="Cerca">🔎</button></div>
      <div class="mp-strati"><button class="chip" data-mp="qui">📍 Dove sono</button>${[["sat", "🛰️ Satellite"], ["anni", "🕰️ Com'era"]].map(([k, n]) => `<button class="chip${strati[k] ? " on" : ""}" data-mp-strato="${k}">${n}</button>`).join("")}<button class="chip" data-mp="misura">📏 Misura</button><button class="chip${ls.get("mappa_altri", false) ? " on" : ""}" data-mp="altri">🗂️ Strati e attrezzi</button>
        <div class="mp-altri"${ls.get("mappa_altri", false) ? "" : " hidden"}>${[["part", "Particelle"], ["fabb", "Fabbricati"], ["fogli", "Fogli"], ["acque", "Acque (catasto)"], ["strade", "Strade (catasto)"], ["omi", "Zone OMI"], ["rischio", "⚠️ Frane e alluvioni"], ["confini", "🧭 Confini dei Comuni"], ["carb", "⛽ Carburanti"], ["ricar", "🔌 Colonnine"], ...(opz.pratiche ? [["prat", "📁 Pratiche"]] : []), ...(opz.foto && opz.foto.length ? [["foto", "📷 Foto"]] : [])].map(([k, n]) => `<button class="chip${strati[k] ? " on" : ""}" data-mp-strato="${k}">${n}</button>`).join("")}<button class="chip" data-mp="cammina">👣 Rilievo camminando</button>${opz.pratiche && opz.pratiche.length ? `<button class="chip" data-mp="giro">🚗 Giro sopralluoghi</button>` : ""}<button class="chip" data-mp="offline">📥 Zona senza internet</button><button class="chip" data-mp="gis">🗂️ Fonti e file</button></div></div>
      <div id="mp-anni" class="mp-anni" hidden></div>
      <div id="mp-leg" class="mp-leg" hidden><small>⚠️ Aree a pericolo di frana (PAI) e di alluvione (ISPRA). Tocca un punto per leggere il livello: P1 basso … P4 molto elevato.</small></div>
      <div id="mp-map"></div><div id="mp-avviso" class="mp-avviso"></div><div id="mp-msg" class="mp-msg" hidden></div><div id="mp-info" class="mp-info" hidden></div>
      <div class="mp-attr">Confini © ISTAT/openpolis (CC BY 4.0) · Carburanti © MIMIT (IODL 2.0) · Catasto e OMI © Agenzia delle Entrate (CC BY 4.0) · Frane e alluvioni © ISPRA IdroGEO · Mappa © OpenStreetMap · Satellite © Esri, Maxar · Foto storiche © Esri Wayback, Geoportale Nazionale (MASE) · Sentinel-2 © Copernicus</div>`;
    document.body.appendChild(el); MP.aperta = true;
    try { await caricaOL(); } catch (e) { $("#mp-map").innerHTML = `<p class="mp-msg">Non riesco a caricare la mappa: controlla la connessione.</p>`; return; }
    G.S = {}; guasto = 0; clearTimeout(tLento); img = null; satL = null; risL = []; io = null; segui = false; stoL = null; AN.scelto = ""; AN.conf = false;
    map = new ol.Map({ target: "mp-map", pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5) /* v455: sul S25 (schermo 3,4×) l'immagine del catasto era di oltre 3 milioni di punti: ora un quarto, molto più veloce */, layers: [new ol.layer.Tile({ source: new ol.source.OSM({ attributions: [] }), zIndex: 0 })],
      view: new ol.View({ center: ol.proj.fromLonLat([12.5, 41.9]), zoom: 6, maxZoom: 21, constrainRotation: false, enableRotation: true }),
      controls: [new ol.control.Zoom(), new ol.control.Rotate({ autoHide: true, label: "⬆", tipLabel: "Riporta il nord in alto" }), new ol.control.ScaleLine({ units: "metric" })] });
    aggiornaWms(); applicaStrati(); if (window.MappaGis) window.MappaGis.applica(map, G);
    map.on("moveend", aggiornaWms); if (window.CatastoTel) setTimeout(() => { if (map && !document.hidden) CatastoTel.completa(); }, 5000);
    map.on("singleclick", (e) => { if (window.MappaGesti && window.MappaGesti.bloccato()) return; if (window.MappaCatasto && window.MappaCatasto.attivo()) return; const [la, lo] = G.a(e.coordinate); if (window.MappaDividi && window.MappaDividi.attivo()) return window.MappaDividi.punto(la, lo); if (mis) return puntoMisura(la, lo); const ft = map.forEachFeatureAtPixel(e.pixel, (f) => (f.get("prat") || f.get("foto") || f.get("app") || f.get("carb") || f.get("ricar") ? f : null), { hitTolerance: 10 }); if (ft) return ft.get("carb") || ft.get("ricar") ? schedaTer(ft) : segnaposto(ft); tocco(la, lo); });
    map.on("pointerdrag", () => { riduci(true); if (segui) { segui = false; chipQui(); } });
    avviaGps(); disegnaPratiche(); disegnaFoto(); disegnaAppunti(); disegnaTerritorio();
    el.addEventListener("click", clic);
    window.MappaStrati = { tocco, puntoMisura: (la, lo) => { if (mis) puntoMisura(la, lo); }, misuraAttiva: () => !!mis, vola, map: () => map, aggiorna: aggiornaWms, applica: applicaStrati, G, strato: (k) => !!strati[k], misuraDati: () => { const P = mis ? mis.pts.slice() : []; let lin = 0; for (let i = 1; i < P.length; i++) lin += misure([P[i - 1], P[i]]).per / 2; const m = P.length >= 3 ? misure(P) : null; return { pts: P, lin, area: m ? m.area : 0, per: m ? m.per : 0 }; } };
    if (window.MappaUI) window.MappaUI.monta(el);
    $("#mp-q").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); cerca(e.target.value); } });
    const im = opz.imm || {};
    if (opz.cerca) { $("#mp-q").value = opz.cerca; cerca(opz.cerca); }
    else if (im.comune && im.foglio && im.particella) { const q = `${im.comune}${im.sezione ? " sezione " + im.sezione : ""} foglio ${im.foglio} particella ${im.particella}${im.sub ? " sub " + im.sub : ""}`; $("#mp-q").value = q; cerca(q); }
    else if (im.coord && im.coord.length === 2) { G.vai(im.coord[0], im.coord[1], 18); tocco(im.coord[0], im.coord[1]); }
    else if (im.indirizzo) { const q = `${im.indirizzo}${im.comune ? ", " + im.comune : ""}`; $("#mp-q").value = q; cerca(q); }
    else if (im.comune) cerca(im.comune);
    else { const g = ls.get("mappa_vista", null); if (g) { G.vai(g[0], g[1], g[2]); map.getView().setRotation(g[3] || 0); } if (opz.gps !== false) dovSono(!!g); }
    map.on("moveend", () => { if (strati.confini) regioniVista(); if (!map) return; const c = G.centro(); ls.put("mappa_vista", [c[0], c[1], G.zoom(), map.getView().getRotation()]); });
  }
  function chiudi() { const el = $("#mappa-sheet"); if (!el) return false; if (window.MappaDividi) window.MappaDividi.chiudi(); clearTimeout(tLento); clearTimeout(tRiprova); scordaDateVere(); cam = null; fermaGps(); if (map) { map.setTarget(null); map = null; } img = sel = omiL = null; mis = null; G.S = {}; el.remove(); MP.aperta = false; return true; }
  // 📍 posizione del telefono: puntino blu che segue mentre la mappa è aperta. Dallo Studio (e nelle pratiche
  // senza luogo) la mappa parte da qui; se il GPS non risponde resta l'ultimo punto guardato
  function avviaGps() {
    if (!navigator.geolocation || gpsW != null) return;
    avviaDir(); if (map && !map._dirRes) { map._dirRes = true; map.getView().on("change:resolution", () => { if (dirG != null && io) disegnaIo(); }); }
    gpsW = navigator.geolocation.watchPosition((p) => {
      io = { la: p.coords.latitude, lo: p.coords.longitude, acc: Math.round(p.coords.accuracy || 0), t: Date.now() }; disegnaIo(); if (cam && !cam.fermo) passoCam();
      if (attesaGps) { const prima = attesaGps; attesaGps = null; clearTimeout(prima.timer); msg(""); G.vai(io.la, io.lo, Math.max(18, G.zoom())); tocco(io.la, io.lo); if (ctx.cantiere) setTimeout(arrivoCantiere, 1500); }
      else if (segui && map) map.getView().setCenter(G.da(io.la, io.lo));
    }, (e) => { if (attesaGps) { clearTimeout(attesaGps.timer); const u = attesaGps.ultimo; attesaGps = null; segui = false; chipQui(); msg((e && e.code === 1 ? "Il permesso della posizione è negato: abilitalo nelle impostazioni del browser." : "Posizione non disponibile.") + (u ? " Ti mostro l'ultimo punto guardato." : "")); } },
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  }
  // 🧭 v455: cono di direzione (dove guarda il telefono, dalla bussola) accanto al puntino «dove sono»
  function gestoreDir(e) {
    let g = null; if (typeof e.webkitCompassHeading === "number") g = e.webkitCompassHeading; else if (e.alpha != null && (e.absolute || e.type === "deviceorientationabsolute")) g = (360 - e.alpha) % 360;
    if (g == null || !io || !map) return; const adesso = Date.now(); if (adesso - dirT < 120) return;
    if (dirG != null) { const d = ((g - dirG + 540) % 360) - 180; if (Math.abs(d) < 2) return; g = (dirG + d * 0.5 + 360) % 360; } // piccola media per non tremare
    dirG = g; dirT = adesso; disegnaIo();
  }
  function avviaDir() { if (dirOn) return; dirOn = true; window.addEventListener("deviceorientationabsolute", gestoreDir, true); window.addEventListener("deviceorientation", gestoreDir, true); }
  function fermaDir() { dirOn = false; dirG = null; window.removeEventListener("deviceorientationabsolute", gestoreDir, true); window.removeEventListener("deviceorientation", gestoreDir, true); }
  function fermaGps() { fermaDir(); if (gpsW != null && navigator.geolocation) navigator.geolocation.clearWatch(gpsW); gpsW = null; io = null; segui = false; if (attesaGps) clearTimeout(attesaGps.timer); attesaGps = null; }
  function chipQui() { const c = $("[data-mp=qui].chip"); if (c) c.classList.toggle("on", segui); }
  function disegnaIo() {
    if (!map || !io) return; G.pulisci("io"); const src = G.strato("io", 40).getSource(), c = G.da(io.la, io.lo);
    const cerchio = new ol.Feature(new ol.geom.Circle(c, Math.max(io.acc, 3) / Math.cos((io.la * Math.PI) / 180)));
    cerchio.setStyle(new ol.style.Style({ fill: new ol.style.Fill({ color: "rgba(37,99,235,.12)" }), stroke: new ol.style.Stroke({ color: "rgba(37,99,235,.5)", width: 1 }) }));
    const pt = new ol.Feature(new ol.geom.Point(c)); pt.setStyle(new ol.style.Style({ image: new ol.style.Circle({ radius: 8, fill: new ol.style.Fill({ color: "#2563eb" }), stroke: new ol.style.Stroke({ color: "#fff", width: 3 }) }) }));
    src.addFeatures([cerchio, pt]);
    if (dirG != null && ls.get("mappa_cono", true)) { // cono largo 60°, lungo circa 90 punti dello schermo (si adatta allo zoom)
      const res = map.getView().getResolution() || 1, r = 90 * res, a0 = dirG - 30, pts = [c];
      for (let k = 0; k <= 12; k++) { const a = (a0 + k * 5) * Math.PI / 180; pts.push([c[0] + Math.sin(a) * r, c[1] + Math.cos(a) * r]); }
      pts.push(c); const cono = new ol.Feature(new ol.geom.Polygon([pts]));
      cono.setStyle(new ol.style.Style({ fill: new ol.style.Fill({ color: "rgba(37,99,235,.28)" }), stroke: new ol.style.Stroke({ color: "rgba(37,99,235,.7)", width: 1 }) })); src.addFeature(cono);
      src.removeFeature(pt); src.addFeature(pt); // il puntino resta sopra il cono
    }
  }
  function dovSono(ultimoVisto) {
    if (!navigator.geolocation) return msg("Il telefono non dà la posizione.");
    segui = true; chipQui(); avviaGps();
    if (io && Date.now() - io.t < 30000) { msg(""); G.vai(io.la, io.lo, Math.max(18, G.zoom())); tocco(io.la, io.lo); return; }
    msg("⏳ Cerco la tua posizione…");
    if (attesaGps) clearTimeout(attesaGps.timer);
    attesaGps = { ultimo: ultimoVisto, timer: setTimeout(() => { if (!attesaGps) return; attesaGps = null; segui = false; chipQui(); msg("Il GPS non risponde ancora." + (ultimoVisto ? " Ti mostro l'ultimo punto guardato." : "")); }, 20000) };
  }

  // nome del Comune e sigla della provincia (per la zona sismica e climatica)
  async function comuneEsigla(nome) { const c = nome ? await comuneDaNome(nome) : null; return c ? [titolo(c[0]), c[2] || ""] : [nome || "", ""]; }
  // centro di una particella (per le pratiche che hanno foglio e particella ma non il punto)
  async function centroParticella(comune, foglio, particella, sez) { return dovePratica({ comune, foglio, particella, sez }); }

  // ---------- 🚧 arrivo in cantiere (idea 14): aprendo la mappa vicino a una pratica, la propone ----------
  async function arrivoCantiere() {
    const me = io; if (!me || !ctx.cantiere || !(ctx.pratiche || []).length) return; const V = [];
    for (const x of ctx.pratiche.slice(0, 60)) { const d = await dovePratica(x).catch(() => null); if (!d) continue; const m = Math.hypot((d[0] - me.la) * 110540, (d[1] - me.lo) * 111320 * Math.cos((me.la * Math.PI) / 180)); if (m <= Math.max(150, me.acc * 2)) V.push({ ...x, m }); }
    if (!V.length || !map || !MP.aperta) return; V.sort((a, b) => a.m - b.m); const x = V[0];
    pannello(`<b>🚧 Sei al cantiere di «${esc(x.titolo || "pratica")}»</b><small>A circa ${fmt(x.m)} m da te${V.length > 1 ? ` (vicino anche: ${V.slice(1, 3).map((y) => esc(y.titolo || "pratica")).join(", ")})` : ""}.</small><div class="mp-az"><button class="pop-btn" data-mp="cantiere-tempo" data-id="${esc(x.id)}">⏱️ Apri e conta il tempo</button><button class="pop-btn sec" data-mp="cantiere-apri" data-id="${esc(x.id)}">📁 Apri la pratica</button></div>`, true);
  }
  // ---------- 📥 zona senza internet (idea 4): salva il satellite della zona sul telefono ----------
  // v247: zone salvate ricordate (con tasto per toglierle), tetto di spazio scelto da Francesco, tre livelli di dettaglio
  const OFFC = () => Object.assign({ cap: 20000, det: "norm" }, ls.get("mappa_off_conf", {}));
  const zoneOff = () => ls.get("mappa_off_zone", []);
  const urlsZona = (b, z0, z1) => { const U = []; for (let z = z0; z <= z1; z++) { const [x1, y1] = merc(b[2], b[1], z), [x2, y2] = merc(b[0], b[3], z);
    for (let tx = Math.floor(x1 / 256); tx <= Math.floor(x2 / 256); tx++) for (let ty = Math.floor(y1 / 256); ty <= Math.floor(y2 / 256); ty++) U.push(SAT.replace("{z}", z).replace("{y}", ty).replace("{x}", tx)); } return U; };
  const livelli = (z, det) => det === "ampio" ? [Math.max(10, Math.min(17, z - 3)), 17] : [Math.min(19, Math.max(14, z - 1)), 19];
  async function salvaOffline(b) {
    if (!map || !("caches" in window)) return msg("Questo telefono non può salvare la mappa.");
    const e = map.getView().calculateExtent(map.getSize()), [lo1, la1] = ol.proj.toLonLat([e[0], e[1]]), [lo2, la2] = ol.proj.toLonLat([e[2], e[3]]), conf = OFFC(), [z0, z1] = livelli(Math.floor(G.zoom()), conf.det);
    const box = [la1, lo1, la2, lo2], U = urlsZona(box, z0, z1);
    if (U.length > 4000) return msg("Zona troppo grande: avvicina la mappa al cantiere e riprova.");
    const c = await caches.open("mappa-offline"); let ok = 0; b.disabled = true;
    // tetto di spazio scelto in «Mappe senza internet»: si tolgono le immagini più vecchie
    const K = await c.keys(), troppe = K.length + U.length - conf.cap; if (troppe > 0) for (const k of K.slice(0, troppe)) await c.delete(k);
    for (let i = 0; i < U.length; i += 6) { await Promise.all(U.slice(i, i + 6).map((u) => fetch(u, { mode: "cors" }).then((r) => { if (r.ok) { ok++; return c.put(u, r); } }).catch(() => {}))); b.textContent = `⏳ ${Math.round(((i + 6) / U.length) * 100)}%`; }
    // v461: insieme alle foto anche i confini delle particelle dei Comuni della zona
    b.textContent = "⏳ Catasto…"; let cat = { ok: [], mancano: [], errore: true };
    try { if (window.CatastoTel) { const m = [(la1 + la2) / 2, (lo1 + lo2) / 2]; const inZ = await CatastoTel.comuniIn(box); cat = await CatastoTel.salvaZona(box, inZ && inZ.length ? null : await comuneInPunto(m[0], m[1])); cat.ok.forEach(([, c]) => { if (!idx[c]) delete idx[c]; }); } } catch (x) { /* resta la foto */ }
    for (const [, cod] of cat.mancano) chiediComune(cod);
    b.disabled = false; b.textContent = ok || cat.ok.length ? "📥 Zona salvata ✓" : "📥 Non riuscito";
    if (ok || cat.ok.length) { const Z = zoneOff(); Z.push({ id: "z" + Date.now().toString(36), box, z0, z1, n: ok, tot: U.length, d: Date.now(), det: conf.det, ...(cat.errore ? {} : { com: cat.ok.map((x) => x[1]), man: cat.mancano.map((x) => x[1]), tr: Date.now() }) }); ls.put("mappa_off_zone", Z.slice(-40)); }
    const tCat = (cat.ok.length ? ` Salvato anche il catasto di ${cat.ok.map((x) => x[0]).join(", ")}: senza internet le particelle si vedono e si toccano.` : "") + (cat.mancano.length ? ` Il catasto di ${cat.mancano.map((x) => x[0]).join(", ")} non è ancora pronto: l'ho chiesto, risalva la zona tra un'ora.` : "") + (cat.errore ? " Una parte del catasto non si è scaricata: riprovo da solo quando riapri la mappa con la rete." : "");
    msg(ok || cat.ok.length ? `Salvate ${ok} immagini del satellite: senza internet le vedi con «🛰️ Satellite».${tCat} Le zone salvate si vedono e si tolgono da Altro → Mappe senza internet.` : "Non sono riuscito a salvare la zona: riprova con internet.");
  }
  // toglie una zona, ma non le immagini che servono anche a un'altra zona salvata
  async function togliZonaOff(id) {
    const Z = zoneOff(), z = Z.find((x) => x.id === id); if (!z) return 0;
    const altre = new Set(Z.filter((x) => x.id !== id).flatMap((x) => urlsZona(x.box, x.z0, x.z1))), c = await caches.open("mappa-offline"); let n = 0;
    for (const u of urlsZona(z.box, z.z0, z.z1)) if (!altre.has(u) && await c.delete(u)) n++;
    const resta = zoneOff().filter((x) => x.id !== id); ls.put("mappa_off_zone", resta); if (window.CatastoTel) await CatastoTel.tieni(resta); return n;
  }
  // ---------- 📐 tavola di inquadramento (idea 3): territorio, dettaglio ed estratto catastale in una pagina ----------
  async function fotoSat(cla, clo, lato, W) {
    const kx = Math.cos((cla * Math.PI) / 180), mz = lato / 2 / 110540, B = [cla - mz, clo - mz / kx, cla + mz, clo + mz / kx];
    return fotoAnno({ tipo: "wb", url: SAT }, B, W).then((f) => f && Object.assign(f, { B }));
  }
  async function tavolaInquadramento(I) {
    const P = I.P.flatMap((p) => p.pts), cla = P.reduce((a, q) => a + q[0], 0) / P.length, clo = P.reduce((a, q) => a + q[1], 0) / P.length, W = 380;
    const [ter, det] = await Promise.all([fotoSat(cla, clo, 1500, W), fotoSat(cla, clo, 160, W)]);
    const svg = estrattoSVG(I), est = svg ? await svgInPng(svg, 1).then((x) => createImageBitmap(x.blob)).catch(() => null) : null;
    const Wt = W * 2 + 30, Ht = 70 + W + 40 + W + 60, c = document.createElement("canvas"); c.width = Wt; c.height = Ht; const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, Wt, Ht); g.fillStyle = "#111"; g.font = "bold 20px sans-serif"; g.fillText(`Tavola di inquadramento – ${I.comune || ""} foglio ${I.foglio} particella ${I.part}`, 10, 28);
    const u = window.Geo ? Geo.utm(cla, clo) : null; g.font = "13px sans-serif"; g.fillText(`Coordinate ${cla.toFixed(6)}, ${clo.toFixed(6)}${u ? ` · UTM 33 E ${Math.round(u.E)} N ${Math.round(u.N)}` : ""} · superficie grafica ≈ ${fmt(I.area)} m²`, 10, 50);
    const box = (img, x, y, tit, cont) => { g.strokeStyle = "#999"; g.lineWidth = 1; g.strokeRect(x, y, W, W); if (img) cont ? cont(img, x, y) : g.drawImage(img, x, y, W, W); else { g.fillStyle = "#eee"; g.fillRect(x, y, W, W); g.fillStyle = "#555"; g.fillText("non disponibile ora", x + 120, y + W / 2); } g.fillStyle = "#111"; g.font = "bold 14px sans-serif"; g.fillText(tit, x, y + W + 18); g.font = "13px sans-serif"; };
    const contorno = (f) => { g.strokeStyle = "#f97316"; g.lineWidth = 3; I.P.forEach((p) => { g.beginPath(); p.pts.forEach((q, i) => { const [px, py] = f.pr(q[0], q[1]); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); g.stroke(); }); };
    if (ter) { const gx = ter.c.getContext("2d"), [px, py] = ter.pr(cla, clo); gx.strokeStyle = "#f97316"; gx.lineWidth = 3; gx.beginPath(); gx.arc(px, py, 14, 0, 7); gx.stroke(); }
    box(ter && ter.c, 10, 70, "Inquadramento territoriale (lato 1,5 km)"); box(det && det.c, W + 20, 70, "Ortofoto di dettaglio (lato 160 m)", (im, x, y) => { g.drawImage(im, x, y, W, W); });
    if (det) { const sx = W + 20, sy = 70; g.save(); g.translate(sx, sy); contorno(det); g.restore(); }
    box(est, 10, 70 + W + 40, "Estratto di mappa catastale", (im, x, y) => { const k = Math.min(W / im.width, W / im.height); g.drawImage(im, x + (W - im.width * k) / 2, y + (W - im.height * k) / 2, im.width * k, im.height * k); });
    const L = (I.scheda && I.scheda.righe) || [], dx = W + 20, dy = 70 + W + 40; g.fillStyle = "#111"; g.font = "bold 14px sans-serif"; g.fillText("Dati del luogo", dx, dy + 16); g.font = "12px sans-serif"; let yy = dy + 36;
    const righe = [[`Comune`, I.comune || ""], [`Foglio / particella`, `${I.foglio} / ${I.part}${I.sub ? " sub " + I.sub : ""}`], [`Superficie grafica`, `≈ ${fmt(I.area)} m² · perimetro ≈ ${fmt(I.per)} m`], ...(I.omi ? [[`Zona OMI`, `${I.omi.zona} ${I.omi.nome || ""}`]] : []), ...L.filter((r) => ["vincoli", "rischi", "sismica"].includes(r.g) && r.esito !== "errore").slice(0, 9).map((r) => [r.k.replace(/ \(.*$/, ""), (window.Geo ? Geo.ESITO[r.esito] || "" : "") + " " + String(r.v).slice(0, 40)])];
    righe.forEach(([k, v]) => { if (yy > dy + W - 6) return; g.fillStyle = "#555"; g.fillText(k, dx, yy); g.fillStyle = "#111"; g.fillText(String(v).slice(0, 48), dx, yy + 14); yy += 34; });
    if (!L.length) { g.fillStyle = "#555"; g.fillText("Per vincoli e rischi tocca «🧭 Scheda completa» prima della tavola.", dx, Math.min(yy + 4, dy + W - 6)); }
    g.fillStyle = "#555"; g.font = "11px sans-serif"; g.fillText(`Preparata con Super Agente il ${new Date().toLocaleDateString("it-IT")}. Fonti: Esri World Imagery, Agenzia delle Entrate (cartografia catastale CC BY 4.0). Elaborato indicativo.`, 10, Ht - 16);
    const blob = await new Promise((ok, ko) => c.toBlob((x) => (x ? ok(x) : ko(new Error("immagine"))), "image/png")); return { blob, w: Wt, h: Ht };
  }

  // ---------- 📝 appunti sulla mappa (idea 6) ----------
  function disegnaAppunti() {
    if (!map) return; G.pulisci("app"); const L = (ctx.appunti || []).filter((a) => a.la != null); if (!L.length) return;
    const src = G.strato("app", 37).getSource(); L.forEach((a) => { const f = new ol.Feature(new ol.geom.Point(G.da(a.la, a.lo))); f.set("app", a); f.setStyle(spillo("#0284c7", "📝")); src.addFeature(f); });
  }
  // ---------- 👣 rilievo camminando (idea 5): il GPS segna il perimetro mentre cammini lungo il confine ----------
  let cam = null, CAMF = null;
  function avviaCam(b) {
    if (!navigator.geolocation) return msg("Il GPS non è disponibile su questo telefono.");
    if (mis) { G.pulisci("mis"); mis = null; }
    cam = { pts: [], acc: [], fermo: false }; CAMF = null; const ch = $("[data-mp=cammina].chip"); if (ch) ch.classList.add("on");
    if (!segui) { segui = true; chipQui(); } avviaGps(); pannello(""); disegnaCam(); if (io) passoCam();
  }
  function passoCam() {
    if (!cam || !io) return; const u = cam.pts[cam.pts.length - 1];
    if (io.acc > 25) { disegnaCam(`Il GPS è poco preciso adesso (±${io.acc} m): aspetto un segnale migliore.`); return; }
    if (u && misure([u, [io.la, io.lo]]).per / 2 < Math.max(2, io.acc / 2)) return;
    cam.pts.push([io.la, io.lo]); cam.acc.push(io.acc); disegnaCam();
  }
  function disegnaCam(avviso) {
    if (!cam) return; G.pulisci("mis"); const P = cam.pts;
    if (P.length && map) { const src = G.strato("mis", 30).getSource(), geo = P.length >= 3 ? G.poligono(P) : new ol.geom.LineString(P.map(([la, lo]) => G.da(la, lo))); const f = new ol.Feature(geo); f.setStyle(G.stile("#16a34a", 3, "rgba(22,163,74,.15)")); src.addFeature(f); }
    const m = P.length >= 3 ? misure(P) : null, accM = cam.acc.length ? Math.round(cam.acc.reduce((a, x) => a + x, 0) / cam.acc.length) : null;
    const riga = `${P.length} punti${m ? ` · superficie ≈ ${fmt(m.area)} m² · perimetro ≈ ${fmt(m.per, 1)} m` : ""}${accM != null ? ` · precisione media ±${accM} m` : ""}${avviso ? ` · ⚠️ ${esc(avviso)}` : ""}`;
    const n = $("#mp-cam-n"); if (n) { n.innerHTML = riga; return; }
    const info = $("#mp-info"); if (info && !info.hidden && info.innerHTML && (info.querySelector("input,textarea") || !info.querySelector("[data-mp=cam-fine]"))) return; // c'è un altro pannello aperto (appunto, particella): non lo tocco
    pannello(`<b>👣 Rilievo camminando</b><small>Cammina lungo il confine con il telefono in mano: segno un punto ogni pochi metri.</small><small id="mp-cam-n">${riga}</small><div class="mp-az"><button class="pop-btn sec" data-mp="cam-pausa">${cam.fermo ? "▶ Riprendi" : "⏸ Pausa"}</button><button class="pop-btn" data-mp="cam-fine">🏁 Fine</button></div>`, true);
  }
  function fineCam() {
    if (!cam) return; const P = cam.pts, m = P.length >= 3 ? misure(P) : null, accM = cam.acc.length ? Math.round(cam.acc.reduce((a, x) => a + x, 0) / cam.acc.length) : 0;
    CAMF = m ? { pts: P.map(([la, lo]) => [+la.toFixed(6), +lo.toFixed(6)]), area: Math.round(m.area), per: Math.round(m.per * 10) / 10, acc: accM, d: Date.now() } : null;
    cam = null; const ch = $("[data-mp=cammina].chip"); if (ch) ch.classList.remove("on");
    pannello(CAMF ? `<b>👣 Rilievo finito</b><small>${CAMF.pts.length} punti · superficie ≈ <b>${fmt(CAMF.area)} m²</b> · perimetro ≈ ${fmt(CAMF.per, 1)} m · precisione media ±${CAMF.acc} m</small><small class="mp-nota">Rilievo indicativo col GPS del telefono (errore di qualche metro): utile per confronti, non sostituisce il rilievo topografico.</small><div class="mp-az">${ctx.rilievoGps ? `<button class="pop-btn" data-mp="cam-salva">📁 Salva nella pratica</button>` : ""}</div>` : `<b>👣 Rilievo</b><small>Servono almeno 3 punti per avere una superficie.</small>`, true);
  }
  // ---------- 🔍 visura e mappa (idea 11): in quale particella cade un punto, senza mostrare niente ----------
  async function particellaInPunto(la, lo) {
    const c = await comuneInPunto(la, lo); if (!c) return null; const ix = await indice(c[1]); if (!ix) return { comune: titolo(c[0]), pronto: false };
    const p = ix.P.find((q) => la >= q.b[0] && la <= q.b[2] && lo >= q.b[1] && lo <= q.b[3] && dentro([la, lo], q.pts)); if (!p) return { comune: titolo(c[0]), pronto: true };
    const f = fogDi(p.fo); return { comune: titolo(c[0]), pronto: true, foglio: String(f.n), sez: f.sez, particella: p.num, area: Math.round(misure(p.pts).area) };
  }

  // ---------- 👥 confinanti e capacità del lotto (idee 12 e 17) ----------
  function confinantiDi(I) {
    const ix = idx[I.cod]; if (!ix || !I.P || !I.P.length || !window.Geo) return [];
    const mie = I.P.map((p) => [...p.pts, p.pts[0]]), tol = 1.2, m = 0.00003;
    const B = I.P.reduce((a, p) => [Math.min(a[0], p.b[0]), Math.min(a[1], p.b[1]), Math.max(a[2], p.b[2]), Math.max(a[3], p.b[3])], [90, 180, -90, -180]);
    // confine in comune contato nei due sensi (lati del vicino sul mio contorno e lati miei sul suo), si tiene il più lungo
    const latoSu = (pts, contorni) => { let l = 0; const v = (pt) => contorni.some((L) => Geo.distanza(pt[0], pt[1], L, false) <= tol); for (let i = 1; i < pts.length; i++) if (v(pts[i - 1]) && v(pts[i])) l += Geo.distanza(pts[i - 1][0], pts[i - 1][1], [pts[i]], false); return l; };
    const out = new Map();
    ix.P.forEach((p) => { if (I.P.includes(p) || p.b[0] > B[2] + m || p.b[2] < B[0] - m || p.b[1] > B[3] + m || p.b[3] < B[1] - m) return;
      const sua = [...p.pts, p.pts[0]], lato = Math.max(latoSu(sua, mie), ...mie.map((L) => latoSu(L, [sua])));
      if (lato < 0.8) return; const f = fogDi(p.fo), k = `${f.sez}|${f.n}|${p.num}`, o = out.get(k); if (o) { o.lato = Math.max(o.lato, lato); o.P.push(p); } else out.set(k, { foglio: f.n, sez: f.sez, part: p.num, lato, P: [p] }); });
    return [...out.values()].sort((a, b) => b.lato - a.lato);
  }
  // ✂️ v461 dividi la particella (mappa-dividi.js): qui solo i ganci con la mappa
  function dividi() {
    if (!window.MappaDividi || !map || !ultimo || !ultimo.P || !ultimo.P.length) return false;
    if (mis) { G.pulisci("mis"); mis = null; const ch = $("[data-mp=misura].chip"); if (ch) ch.classList.remove("on"); } G.pulisci("conf"); G.pulisci("ombra"); G.pulisci("sel");
    return window.MappaDividi.avvia(ultimo, { G, pannello, msg, faldone: ctx.faldone || null, torna: (I) => { evidenzia(I.P); mostra(I); }, dentro: ((idx[ultimo.cod] || {}).P || []).filter((p) => ultimo.P.some((q) => q !== p && q.fo === p.fo && p.b[0] >= q.b[0] && p.b[1] >= q.b[1] && p.b[2] <= q.b[2] && p.b[3] <= q.b[3] && dentro(G.a(G.poligono(p.pts).getInteriorPoint().getCoordinates()), q.pts))).map((p) => p.num), risoluzione: () => { const c = G.centro(); return (map.getView().getResolution() || 1) * Math.cos((c[0] * Math.PI) / 180); },
      schema: async (I, d) => { const svg = estrattoSVG(I, d); return svg ? svgInPng(svg) : null; } });
  }
  function mostraConfini(I) {
    let C = confinantiDi(I); G.pulisci("conf");
    if (C.length && map) { const src = G.strato("conf", 19).getSource(); C.forEach((c) => c.P.forEach((p) => { const f = new ol.Feature(G.poligono(p.pts)); f.setStyle(G.stile("#16a34a", 2, "rgba(22,163,74,.12)", [5, 4], c.part)); src.addFeature(f); })); }
    const ifv = ls.get("mappa_if", ""), strade = C.filter((c) => /^(strada|acqua)/i.test(c.part)); C = C.filter((c) => !strade.includes(c));
    pannello(`<b>👥 Confinanti di ${esc(I.comune || "")} fg ${esc(I.foglio)} part. ${esc(I.part)}</b>${C.length ? `<small>${C.map((c) => `fg ${esc(c.foglio)} part. <b>${esc(c.part)}</b> (confine ≈ ${fmt(c.lato, 1)} m)`).join(" · ")}</small><small class="mp-nota">Dalla mappa catastale: i proprietari si leggono in visura. Utile per comunicazioni ai confinanti, distanze e servitù. Le particelle sul bordo di un altro foglio potrebbero mancare.</small>` : `<small>Non trovo altre particelle che confinano (forse il lotto è sul bordo del foglio).</small>`}${strade.length ? `<small>Confina anche con: ${strade.map((c) => (/^acqua/i.test(c.part) ? "corso d'acqua" : "strada") + ` (≈ ${fmt(c.lato, 1)} m)`).join(" · ")}</small>` : ""}
      <b>🏗️ Capacità del lotto</b><small>Superficie grafica ≈ ${fmt(I.area)} m² · perimetro ≈ ${fmt(I.per)} m</small>
      <label class="mp-campo">Indice di fabbricabilità del PRG/PUC (m³/m²) <input id="mp-if" inputmode="decimal" value="${esc(ifv)}" placeholder="es. 1,5"></label>
      <div id="mp-cap"></div><div class="mp-az"><button class="pop-btn" data-mp="capacita">🧮 Calcola</button><button class="pop-btn sec" data-mp="indietro-punto">📍 Torna al punto</button></div>`, true);
    if (ifv) { const el = $("#mp-cap"); if (el) el.innerHTML = `<small>Ho riscritto l'indice usato l'ultima volta (${esc(ifv)}): controlla che sia quello di questa zona e tocca «Calcola».</small>`; }
  }
  function capacita(I) {
    const el = $("#mp-cap"), v = parseFloat(String(($("#mp-if") || {}).value || "").replace(",", ".")); if (!el) return;
    if (!(v > 0)) { el.innerHTML = `<small>Scrivi l'indice della zona (lo trovi nelle norme del piano o nel CDU).</small>`; return; }
    ls.put("mappa_if", String(v).replace(".", ","));
    const A = I.area || 0, P = I.per || 0, d5 = Math.max(0, A - P * 5 + 100);
    el.innerHTML = `<small>Volume costruibile ≈ <b>${fmt(A * v)} m³</b> (${fmt(A)} m² × ${fmt(v, 2)} m³/m²) · con 3 m di altezza per piano ≈ ${fmt((A * v) / 3)} m² di superficie lorda.</small>
      <small>📏 Distanze minime: 5 m dai confini (spesso nei piani) e 10 m tra pareti finestrate (DM 1444/1968 art. 9). Area del lotto oltre i 5 m dai confini ≈ <b>${fmt(d5)} m²</b> <i>(stima per lotti quasi rettangolari)</i>.</small>
      <small class="mp-nota">Conti indicativi sulla superficie grafica: fanno fede superficie catastale o rilevata, norme del piano e CDU.</small>`;
  }
  // ⛰️ disegno del profilo del terreno
  function svgProfilo(r) {
    const W = 320, H = 110, px = (x) => 8 + (x / (r.tot || 1)) * (W - 16), sp = Math.max(1, r.max - r.min), py = (q) => H - 18 - ((q - r.min) / sp) * (H - 34);
    const d = r.C.map((c, i) => `${i ? "L" : "M"}${px(c.x).toFixed(1)},${py(c.q).toFixed(1)}`).join(" ");
    return `<svg class="mp-prof" viewBox="0 0 ${W} ${H}" role="img" aria-label="Profilo del terreno"><path d="${d} L${px(r.tot).toFixed(1)},${H - 18} L8,${H - 18} Z" fill="rgba(14,165,233,.18)"/><path d="${d}" fill="none" stroke="#0ea5e9" stroke-width="2"/><text x="8" y="12" font-size="10">${fmt(r.max)} m</text><text x="8" y="${H - 4}" font-size="10">${fmt(r.min)} m · lunghezza ${fmt(r.tot)} m</text></svg>
      <small>Dislivello tra inizio e fine ${r.disl >= 0 ? "+" : ""}${fmt(r.disl, 1)} m · pendenza media ${fmt(r.pmed * 100, 1)}% ${r.pmax == null ? " · linea troppo corta per misurare il tratto più ripido (il modello del terreno ha celle da 90 m)" : ` · tratto più ripido ${fmt(r.pmax * 100, 1)}% (su 90 m)`}</small><small class="mp-nota">Fonte: ${esc(r.fonte)}. Indicativo: per progetti serve il rilievo.</small>`;
  }
  // 🚗 giro dei sopralluoghi (idea 7): le pratiche più vicine in ordine, aperte in Google Maps con le tappe
  let giroL = [];
  async function mostraGiro() {
    pannello(`<b>🚗 Giro dei sopralluoghi</b><small>⏳ Cerco dove sono le pratiche…</small>`, true);
    const L = []; for (const x of (ctx.pratiche || []).slice(0, 60)) { const d = await dovePratica(x).catch(() => null); if (d) L.push({ ...x, la: d[0], lo: d[1] }); }
    const c = map ? ol.proj.toLonLat(map.getView().getCenter()) : [0, 0], o = io ? [io.la, io.lo] : [c[1], c[0]], km = (a, b) => Math.hypot((a[0] - b[0]) * 111.32, (a[1] - b[1]) * 111.32 * Math.cos((a[0] * Math.PI) / 180));
    const ord = []; let cur = o; const rest = L.slice(); while (rest.length) { rest.sort((a, b) => km(cur, [a.la, a.lo]) - km(cur, [b.la, b.lo])); const n = rest.shift(); ord.push({ ...n, km: km(cur, [n.la, n.lo]) }); cur = [n.la, n.lo]; }
    giroL = ord;
    pannello(`<b>🚗 Giro dei sopralluoghi</b>${ord.length ? `<small>Scegli le pratiche: le metto in ordine dalla più vicina${io ? " a te" : " al centro della mappa"} (massimo 10 tappe).</small><div class="mp-giro">${ord.map((x, i) => `<label><input type="checkbox" data-mp-giro="${i}"${i < 3 ? " checked" : ""}> ${esc(x.titolo || "Pratica")} <small>(+${fmt(x.km, 1)} km)</small></label>`).join("")}</div><div class="mp-az"><button class="pop-btn" data-mp="giro-vai">🧭 Apri il giro in Google Maps</button><button class="pop-btn sec" data-mp="giro-strada">🛣️ Calcola su strada qui</button></div>` : `<small>Nessuna pratica ha ancora il punto o foglio e particella.</small>`}`, true);
  }

  // ---------- 📁 pratiche e 📷 foto del sopralluogo sulla mappa ----------
  const spillo = (col, ic, testo) => new ol.style.Style({ image: new ol.style.Circle({ radius: 13, fill: new ol.style.Fill({ color: col }), stroke: new ol.style.Stroke({ color: "#fff", width: 2 }) }),
    text: new ol.style.Text({ text: ic, font: "14px system-ui, sans-serif" }) });
  const etichetta = (testo) => new ol.style.Style({ text: new ol.style.Text({ text: testo, offsetY: -24, font: "bold 12px system-ui, sans-serif", fill: new ol.style.Fill({ color: "#1f2937" }), stroke: new ol.style.Stroke({ color: "#fff", width: 3 }), overflow: true }) });
  async function dovePratica(x) {
    if (x.la != null) return [x.la, x.lo];
    if (!x.comune || !x.foglio || !x.particella) return null;
    const c = await comuneDaNome(x.comune); if (!c) return null; const ix = await indice(c[1]); if (!ix) return null;
    const P = ix.per.get(chiave(x.sez || "", x.foglio, x.particella)); if (!P || !P.length) return null;
    const pts = P[0].pts; return [pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length];
  }
  async function disegnaPratiche() {
    const L = ctx.pratiche; if (!L || !L.length) return;
    const src = G.strato("prat", 35).getSource(); G.S.prat.setVisible(!!strati.prat);
    for (const x of L.slice(0, 60)) { const d = await dovePratica(x).catch(() => null); if (!d || !map) continue;
      const f = new ol.Feature(new ol.geom.Point(G.da(d[0], d[1]))); f.set("prat", { ...x, la: d[0], lo: d[1] });
      const t = String(x.titolo || "Pratica"); f.setStyle([spillo("#ea580c", "📁"), etichetta(t.length > 28 ? t.slice(0, 27) + "…" : t)]); src.addFeature(f); }
  }
  function disegnaFoto() {
    const L = (ctx.foto || []).filter((f) => f.la != null); if (!L.length) return;
    const src = G.strato("foto", 36).getSource(); G.S.foto.setVisible(!!strati.foto);
    L.forEach((x) => { const f = new ol.Feature(new ol.geom.Point(G.da(x.la, x.lo))); f.set("foto", x); f.setStyle(spillo("#0d9488", "📷")); src.addFeature(f); });
  }
  function segnaposto(ft) {
    const p = ft.get("prat"), fo = ft.get("foto"), ap = ft.get("app");
    if (ap) { ultimo = null; pannello(`<b>📝 Appunto${ap.d ? " del " + new Date(ap.d).toLocaleDateString("it-IT") : ""}</b><small>${esc(ap.t)}</small><div class="mp-az"><a class="pop-btn sec" href="https://www.google.com/maps/dir/?api=1&destination=${ap.la},${ap.lo}" target="_blank" rel="noopener">🧭 Portami qui</a></div>`); return; }
    if (p) { ultimo = null; pannello(`<b>📁 ${esc(p.titolo || "Pratica")}</b><small>${esc([p.comune, p.foglio && "foglio " + p.foglio, p.particella && "particella " + p.particella].filter(Boolean).join(" · ") || "Posizione salvata nella pratica")}</small><div class="mp-az">${ctx.apriPratica ? `<button class="pop-btn" data-mp-prat="${esc(p.id)}">Apri la pratica</button>` : ""}<a class="pop-btn sec" href="https://www.google.com/maps/dir/?api=1&destination=${p.la},${p.lo}" target="_blank" rel="noopener">🧭 Portami qui</a></div>`); return; }
    if (fo) { ultimo = null; pannello(`<b>📷 Foto ${esc(fo.n || "")}${fo.ts ? " · " + new Date(fo.ts).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : ""}</b>${fo.url ? `<img class="mp-foto" src="${esc(fo.url)}" alt="Foto del sopralluogo">` : ""}${fo.nota ? `<small>${esc(fo.nota)}</small>` : ""}<div class="mp-az"><a class="pop-btn sec" href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${fo.la},${fo.lo}" target="_blank" rel="noopener">🚶 Street View</a></div>`); }
  }
  async function clic(e) {
    const t = e.target, st = t.closest("[data-mp-strato]");
    const rid = t.closest("#mp-info.ridotto"); if (rid && !t.closest("button,a,input")) { riduci(false); e.preventDefault(); return; }
    if (st && st.dataset.mpStrato === "anni") { strati.anni = !strati.anni; st.classList.toggle("on", strati.anni); return barraAnni(); }
    const og = t.closest("[data-mp-omg]"); if (og && ultimo) { OMB.g = og.dataset.mpOmg; mostraOmbre(ultimo); return; }
    const ay = t.closest("[data-mp-anno]"); if (ay) { AN.scelto = AN.scelto === ay.dataset.mpAnno ? "" : ay.dataset.mpAnno; return mettiAnno(); }
    if (t.closest("[data-mp-conf]")) { AN.conf = !AN.conf; return mettiAnno(); }
    if (st) { const k = st.dataset.mpStrato; strati[k] = !strati[k]; ls.put("mappa_strati", strati); st.classList.toggle("on", strati[k]); if (k === "omi") disegnaOmi(); else if (["confini", "carb", "ricar"].includes(k)) disegnaTerritorio(); else if (["sat", "rischio", "prat", "foto"].includes(k)) applicaStrati(); else aggiornaWms(); return; }
    const pr = t.closest("[data-mp-prat]"); if (pr && ctx.apriPratica) { const id = pr.dataset.mpPrat; chiudi(); ctx.apriPratica(id); return; }
    const b = t.closest("[data-mp]"); if (!b) return; const az = b.dataset.mp;
    if (az === "chiudi") { chiudi(); return; }
    if (az === "chiudi-info") { chiudiInfo(); return; }
    if (az === "scheda" && window.Geo && ultimo) { const I = ultimo; b.textContent = "⏳ Interrogo i portali…"; b.disabled = true;
      try { const cs = await comuneEsigla(I.comune), S = await Geo.scheda({ la: I.la, lo: I.lo, comune: cs[0], sigla: cs[1], foglio: I.foglio ? String(I.foglio) : "", particella: I.part || "", superficie: Math.round(I.area || 0), omi: I.omi });
        if (ultimo !== I) return; I.scheda = S;
        pannello(`<b>🧭 Scheda del punto${I.comune ? " · " + esc(I.comune) : ""}${I.foglio ? ` · fg ${esc(I.foglio)} part. ${esc(I.part)}` : ""}</b>${Geo.html(S, esc)}<div class="mp-az">${ctx.luogo ? `<button class="pop-btn" data-mp="luogo">📁 Metti la scheda nella pratica</button>` : ""}<button class="pop-btn sec" data-mp="indietro-punto">📍 Torna al punto</button></div>`, true);
      } catch (x) { b.textContent = "Non riuscito: riprova"; b.disabled = false; } return; }
    if (az === "luogo" && ctx.luogo && ultimo && ultimo.scheda) { ctx.luogo(ultimo.scheda, { la: ultimo.la, lo: ultimo.lo }); b.textContent = "Nella pratica ✓"; return; }
    if (az === "piani") { if (window.BIBLIO) BIBLIO.apri({ comune: b.dataset.comune, tipo: "PUC" }); return; }
    if (az === "indietro-punto" && ultimo) { mostra(ultimo); return; }
    if (az === "riduci") { riduci(); return; }
    if (az === "confini" && ultimo) { mostraConfini(ultimo); return; }
    if (az === "dividi") { dividi(); return; }
    if (az === "ombre" && ultimo) { mostraOmbre(ultimo); return; }
    if (az === "omb-tutto" && ultimo) { OMB.tutto = !OMB.tutto; mostraOmbre(ultimo); return; }
    if (az === "date-vere") { cercaDateVere(); return; }
    if (az === "capacita" && ultimo) { capacita(ultimo); return; }
    if (az === "sole" && window.Geo && ultimo) { const I = ultimo; b.textContent = "⏳ Chiedo a PVGIS…"; b.disabled = true;
      try { const r = await Geo.sole(I.la, I.lo); if (ultimo !== I) return; const mx = Math.max(...r.mesi, 1);
        pannello(`<b>☀️ Sole e fotovoltaico${I.comune ? " · " + esc(I.comune) : ""}</b><small>Ogni <b>1 kW</b> di pannelli produce circa <b>${fmt(r.Ey)} kWh all'anno</b> (inclinazione migliore ${fmt(r.incl)}°, orientamento ${fmt(r.azim)}° dal sud; perdite 14%). Esempio: 3 kW ≈ ${fmt(r.Ey * 3)} kWh, 6 kW ≈ ${fmt(r.Ey * 6)} kWh.</small>
          <div class="mp-mesi">${r.mesi.map((v, i) => `<span title="${"GFMAMGLASOND"[i]}: ${fmt(v)} kWh" style="height:${Math.round((v / mx) * 100)}%"><i>${"GFMAMGLASOND"[i]}</i></span>`).join("")}</div>
          <small class="mp-nota">Fonte: ${esc(r.fonte)}. Stima su dati satellitari: ombre di edifici e alberi vicini non sono considerate.</small><div class="mp-az"><button class="pop-btn sec" data-mp="indietro-punto">📍 Torna al punto</button></div>`, true);
      } catch (x) { b.disabled = false; b.textContent = x.ponte ? "Serve il ponte Cloudflare (pannello 🔑)" : "PVGIS non risponde: riprova"; } return; }
    if (az === "profilo" && window.Geo && mis && mis.pts.length >= 2) { const el = $("#mp-prof"); b.textContent = "⏳ Leggo le quote…"; b.disabled = true;
      try { const r = await Geo.profilo(mis.pts.slice()); if (el) el.innerHTML = svgProfilo(r); b.textContent = "⛰️ Rifai il profilo"; } catch (x) { b.textContent = x.ponte ? "Serve il ponte Cloudflare (pannello 🔑)" : "Quote non disponibili: riprova"; } b.disabled = false; return; }
    if (az === "giro") { mostraGiro(); return; }
    if (az === "altri") { const g = $(".mp-altri"), on = g.hidden; g.hidden = !on; b.classList.toggle("on", on); ls.put("mappa_altri", on); return; }
    if (az === "gis") { if (window.MappaGis) window.MappaGis.apri(); return; }
    if (az === "offline") { salvaOffline(b); return; }
    if (az === "cantiere-apri" || az === "cantiere-tempo") { const id = b.dataset.id; chiudi(); ctx.cantiere(id, { tempo: az === "cantiere-tempo" }); return; }
    if (az === "tavola" && ctx.faldone && ultimo && ultimo.P && ultimo.P.length) { const I = ultimo; b.textContent = "⏳ Preparo la tavola…"; b.disabled = true;
      try { const t = await tavolaInquadramento(I); await ctx.faldone(t, `Tavola di inquadramento - ${I.comune} Fg ${I.foglio} Part ${I.part}.png`); b.textContent = "Tavola nel Faldone ✓"; } catch (x) { b.textContent = "Non riuscita: riprova"; b.disabled = false; } return; }
    if (az === "appunto" && ultimo) { const el = $("#mp-app"); if (el) { el.innerHTML = `<label class="mp-campo">Appunto su questo punto (resta nella pratica) <input id="mp-app-t" maxlength="300" placeholder="es. pozzetto, crepa sul muro, accesso dal retro"></label><div class="mp-az"><button class="pop-btn" data-mp="appunto-salva">💾 Salva l'appunto</button></div>`; const i = $("#mp-app-t"); if (i) i.focus(); } return; }
    if (az === "appunto-salva" && ctx.appunto && ultimo) { const i = $("#mp-app-t"), t = i ? i.value.trim() : ""; if (!t) return msg("Scrivi l'appunto.");
      const a = { la: +ultimo.la.toFixed(6), lo: +ultimo.lo.toFixed(6), t: t.slice(0, 300), d: Date.now() }; ctx.appunto(a); (ctx.appunti = ctx.appunti || []).push(a); disegnaAppunti(); const el = $("#mp-app"); if (el) el.innerHTML = `<small>📝 Appunto salvato nella pratica ✓</small>`; return; }
    if (az === "cammina") { if (cam) { fineCam(); return; } avviaCam(b); return; }
    if (az === "cam-pausa" && cam) { cam.fermo = !cam.fermo; b.textContent = cam.fermo ? "▶ Riprendi" : "⏸ Pausa"; return; }
    if (az === "cam-fine" && cam) { fineCam(); return; }
    if (az === "cam-salva" && ctx.rilievoGps && CAMF) { ctx.rilievoGps(CAMF); b.textContent = "Salvato nella pratica ✓"; b.disabled = true; return; }
    if (az === "epoca" && ctx.epoca) { const I = ultimo && ultimo.P && ultimo.P.length ? ultimo : null; if (!I) return msg("Tocca prima la particella o l'immobile: poi preparo la tavola con le foto degli anni.");
      b.textContent = "⏳ Preparo le foto degli anni…"; b.disabled = true;
      try { const t = await tavolaEpoca(I); if (!t) throw new Error("nessuna foto"); EP.ult = t;
        await ctx.epoca(t, `Prova dell'epoca - ${I.comune} Fg ${I.foglio} Part ${I.part}.png`, t.anni);
        pannello(`<b>🕰️ Prova dell'epoca nel Faldone ✓</b><small>Foto di: ${t.anni.map((a) => esc(a.etichetta)).join(" · ")}. La particella è contornata in arancione in ogni foto.</small>${t.saltati.length ? `<small>Non disponibili ora: ${t.saltati.map(esc).join(", ")}${!ponteMappa() ? " (le foto 1988-2012 arrivano col ponte Cloudflare)" : ""}.</small>` : ""}<div class="mp-az">${ctx.chiediEpoca ? `<button class="pop-btn" data-mp="epoca-chiedi">🔎 Chiedi ai tecnici da che anno si vede l'opera</button>` : ""}</div>`, true);
        b.textContent = "🕰️ Nel Faldone ✓"; } catch (x) { b.textContent = "Foto non disponibili ora: riprova"; } b.disabled = false; return; }
    if (az === "epoca-chiedi" && ctx.chiediEpoca && EP.ult) { const t = EP.ult; chiudi(); ctx.chiediEpoca(t, t.anni.map((a) => a.etichetta)); return; }
    if (az === "giro-strada") { const L = [...document.querySelectorAll("[data-mp-giro]:checked")].map((x) => giroL[+x.dataset.mpGiro]).filter(Boolean); if (!L.length) return msg("Scegli almeno una pratica.");
      const P = [...(io ? [{ la: io.la, lo: io.lo, titolo: "Tu" }] : []), ...L.slice(0, 10)]; msg("⏳ Calcolo il percorso…");
      window.MappaGis.percorso(P, { ottimizza: true }).then((r) => msg(`🛣️ ${r.km} km, circa ${r.durata}. Ordine: ${r.ordine.filter((x) => x.titolo !== "Tu").map((x) => x.titolo || "Pratica").join(" → ")}`)).catch((x) => msg(x.message || String(x))); return; }
    if (az === "giro-vai") { const L = [...document.querySelectorAll("[data-mp-giro]:checked")].map((x) => giroL[+x.dataset.mpGiro]).filter(Boolean); if (!L.length) return msg("Scegli almeno una pratica.");
      const g6 = (x) => `${(+x.la).toFixed(6)},${(+x.lo).toFixed(6)}`, st = L.slice(0, 10), dest = st.pop(), u = `https://www.google.com/maps/dir/?api=1${io ? `&origin=${g6(io)}` : ""}&destination=${g6(dest)}${st.length ? "&waypoints=" + st.map(g6).join("%7C") : ""}&travelmode=driving`;
      window.open(u, "_blank", "noopener"); return; }
    if (az === "vai") return cerca($("#mp-q").value);
    if (az === "misura") { if (mis) { G.pulisci("mis"); mis = null; b.classList && b.classList.remove("on"); pannello(""); const ch = $("[data-mp=misura].chip"); if (ch) ch.classList.remove("on"); } else { mis = { pts: [] }; const ch = $("[data-mp=misura].chip"); if (ch) ch.classList.add("on"); disegnaMisura(); } return; }
    if (az === "misu-annulla") { if (mis) { mis.pts.pop(); disegnaMisura(); } return; }
    if (az === "qui") { if (segui) { segui = false; chipQui(); return; } dovSono(); return; }
    if (az === "punto" && ctx.punto && ultimo) { const vicino = io && Math.hypot((io.la - ultimo.la) * 111320, (io.lo - ultimo.lo) * 111320 * Math.cos((io.la * Math.PI) / 180)) < Math.max(25, io.acc || 0);
      ctx.punto({ la: +ultimo.la.toFixed(6), lo: +ultimo.lo.toFixed(6), da: vicino ? "gps" : "mappa", acc: vicino ? io.acc : null, comune: ultimo.comune || "", foglio: ultimo.foglio ? String(ultimo.foglio) : "", particella: ultimo.part || "" }); b.textContent = "Salvato nella pratica ✓"; return; }
    if (az === "mic") {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return msg("La dettatura non è disponibile su questo browser.");
      const r = new SR(); r.lang = "it-IT"; r.interimResults = false; b.textContent = "⏺️";
      r.onresult = (ev) => { const tx = [...ev.results].map((x) => x[0].transcript).join(" "); const v = window.correggiDettatura ? window.correggiDettatura(tx) : tx; $("#mp-q").value = v; cerca(v); };
      r.onend = () => { b.textContent = "🎙️"; }; r.onerror = () => { b.textContent = "🎙️"; }; r.start(); return;
    }
    const I = ultimo; if (!I || !I.P) return;
    const dati = { comune: I.comune, cod: I.cod, foglio: String(I.foglio), particella: I.part, sub: I.sub || "", sezione: I.sez || "", superficie: Math.round(I.area || 0), la: I.la, lo: I.lo, omi: I.omi || null };
    if (az === "copia") { const tx = `${dati.comune} – foglio ${dati.foglio} – particella ${dati.particella}${dati.sub ? " – sub " + dati.sub : ""} (superficie grafica ≈ ${dati.superficie} m²)${dati.omi ? ` – zona OMI ${dati.omi.zona}` : ""}`; try { await navigator.clipboard.writeText(tx); b.textContent = "Copiato ✓"; } catch (x) { prompt("Copia:", tx); } return; }
    if (az === "usa" && ctx.usa) { ctx.usa(dati); b.textContent = "Messo nella pratica ✓"; return; }
    if (az === "nuova" && ctx.nuova) { chiudi(); ctx.nuova(dati); return; }
    if (az === "estratto" && ctx.faldone) { const svg = estrattoSVG(I); if (!svg) return; b.textContent = "⏳…"; try { const pn = await svgInPng(svg); await ctx.faldone(pn, `Estratto di mappa - ${dati.comune} Fg ${dati.foglio} Part ${dati.particella}.png`, dati); b.textContent = "Nel Faldone ✓"; } catch (x) { b.textContent = "Non riuscito"; } }
  }

  // ---------- 📍 dalla chat alla mappa: via e comune → punto → foglio e particella ----------
  const STOP = new Set(["numero", "n", "civico", "presumo", "di", "fronte", "al", "e", "a", "in", "comune", "un", "una", "il", "la", "lo", "che", "terreno", "casa", "vicino", "angolo", "dove", "c", "ce", "zona", "nel", "nella", "del", "della", "per", "mi", "si", "sito"]);
  function indirizzoNelTesto(t) {
    const T = String(t || ""), re = /\b(via|viale|piazza|piazzale|corso|largo|vico|vicolo|traversa|strada provinciale|strada statale|strada comunale|strada|contrada|localit[aà]|loc\.)\s+/gi; let m, best = null;
    while ((m = re.exec(T))) {
      const resto = T.slice(m.index + m[0].length, m.index + m[0].length + 120), W = resto.split(/\s+/), nome = [];
      for (const w0 of W) { const w = w0.replace(/[,.;:!?]+$/, ""); const k = norm(w); if (!k) break; if (/^\d/.test(w)) break; const conn = /^(de|di|del|della|dei|degli|delle|dello|san|santa|santo|s|xx|iv|vi)$/i.test(w);
        if (/^[A-ZÀ-Ù]/.test(w) || (conn && nome.length) || (nome.length < 3 && !STOP.has(k) && !/^[A-ZÀ-Ù]/.test(w) && !nome.some((x) => /^[A-ZÀ-Ù]/.test(x)))) nome.push(w); else break; if (/[,.;:]$/.test(w0)) break; if (nome.length >= 5) break; }
      while (nome.length && /^(de|di|del|della|dei|degli|delle|dello|san|santa|santo|s)$/i.test(nome[nome.length - 1])) nome.pop();
      if (!nome.length) continue;
      const dopo = resto.slice(nome.join(" ").length, nome.join(" ").length + 70), nn = /(?:^|[\s,])(?:n\.?|numero|civico|al)?\s*(\d{1,4})(?:\s*[a-z]\b)?/i.exec(dopo);
      const r = { via: (m[1].toLowerCase().startsWith("loc") ? "località" : m[1].toLowerCase()) + " " + nome.join(" "), n: nn ? nn[1] : "", pos: m.index };
      if (!best || /^[A-ZÀ-Ù]/.test(nome[0])) best = r; if (/^[A-ZÀ-Ù]/.test(nome[0])) break;
    }
    return best;
  }
  async function comuneVicino(t, pos) {
    const L = await elencoComuni(), T = String(t || ""); let best = null, bd = 1e9;
    const n = " " + norm(T) + " ";
    // il nome del Comune dentro il nome della via non vale («via Roma 12 a Marcianise» → Marcianise, non Roma)
    const VIA = /(?:^| )(via|viale|piazza|piazzale|corso|largo|vico|vicolo|traversa|strada|contrada|localita|loc|rione|parco)(?: (?:de|di|del|della|dei|degli|delle|dello|san|santa|santo))? $/;
    for (const c of L) { const k = norm(c[0]); if (k.length < 3 || !n.includes(" " + k + " ")) continue;
      let i = -1, j = n.indexOf(" " + k + " "); while (j >= 0) { if (!VIA.test(n.slice(Math.max(0, j - 40), j + 1))) { i = j; break; } j = n.indexOf(" " + k + " ", j + 1); } if (i < 0) continue;
      const d = pos == null ? 0 : Math.abs(i - norm(T.slice(0, pos)).length); if (d < bd || (d === bd && best && k.length > norm(best[0]).length)) { best = c; bd = d; } }
    return best;
  }
  async function localizza(testo, comuneNoto) {
    const ind = indirizzoNelTesto(testo);
    let c = null; if (comuneNoto) { const k = norm(comuneNoto); c = (await elencoComuni()).find((x) => norm(x[0]) === k) || null; }
    if (!c) c = await comuneVicino(testo, ind ? ind.pos : null);
    if (!ind && !c) return null;
    const out = { comune: c ? titolo(c[0]) : "", cod: c ? c[1] : "", indirizzo: ind ? ind.via + (ind.n ? " " + ind.n : "") : "" };
    if (!ind) return out;
    const prova = async (q) => { try { const r = await fetch(`${NOM}search?format=json&limit=1&addressdetails=1&countrycodes=it&q=${encodeURIComponent(q)}`, { headers: { "Accept-Language": "it" } }); const d = (await r.json())[0]; return d ? { la: +d.lat, lo: +d.lon, civico: !!(d.address && d.address.house_number), nome: d.display_name } : null; } catch (e) { return null; } };
    const dove = c ? c[0] + ", Italia" : "Italia";
    const g = (ind.n && (await prova(`${ind.via} ${ind.n}, ${dove}`))) || (await prova(`${ind.via}, ${dove}`));
    if (!g) return out;
    Object.assign(out, { la: g.la, lo: g.lo, civico: g.civico });
    const cc = c || (await comuneInPunto(g.la, g.lo)); if (!cc) return out;
    out.comune = titolo(cc[0]); out.cod = cc[1];
    const ix = await indice(cc[1]); if (!ix) { out.noIdx = true; return out; }
    const dentroP = ix.P.find((p) => g.la >= p.b[0] && g.la <= p.b[2] && g.lo >= p.b[1] && g.lo <= p.b[3] && dentro([g.la, g.lo], p.pts));
    const dist = (p) => { const la = (p.b[0] + p.b[2]) / 2, lo = (p.b[1] + p.b[3]) / 2; return Math.hypot((la - g.la) * 111320, (lo - g.lo) * 111320 * Math.cos(g.la * Math.PI / 180)); };
    const vic = ix.P.filter((p) => p !== dentroP && Math.abs(p.b[0] - g.la) < 0.002 && Math.abs(p.b[1] - g.lo) < 0.003).map((p) => ({ p, d: dist(p) })).filter((x) => x.d < 150).sort((a, b) => a.d - b.d);
    const cand = [...(dentroP ? [{ p: dentroP, d: 0 }] : []), ...vic].filter((x, i, A) => A.findIndex((y) => y.p.fo === x.p.fo && y.p.num === x.p.num) === i).slice(0, 3)
      .map(({ p, d }) => ({ foglio: String(fogDi(p.fo).n), sez: fogDi(p.fo).sez, particella: p.num, d: Math.round(d) }));
    out.candidati = cand; if (cand[0]) Object.assign(out, { foglio: cand[0].foglio, particella: cand[0].particella, sez: cand[0].sez, sicuro: !!dentroP && g.civico });
    return out;
  }

  // tasto indietro del telefono: prima chiude il pannello delle informazioni, poi la mappa
  MP.indietro = () => chiudiInfo() || deseleziona() || chiudi();
  Object.assign(MP, { ridisegnaIo: () => disegnaIo(), _io: () => (G.S.io ? G.S.io.getSource().getFeatures().length : 0), deseleziona, particellaInPunto, centroParticella, comuneEsigla, localizza, indirizzoNelTesto, apri, chiudi, leggi, cerca, _tocco: (la, lo) => (mis ? puntoMisura(la, lo) : tocco(la, lo)), _sel: () => (G.S.sel ? G.S.sel.getSource().getFeatures().length : 0), _ruota: (r) => map && map.getView().setRotation(r), _vista: () => map && { z: G.zoom(), r: map.getView().getRotation(), wms: !!(img && img.getVisible()) }, _idx: idx, _indice: indice, _estrattoSVG: () => (ultimo ? estrattoSVG(ultimo) : null), _ultimo: () => ultimo, _spilli: () => (G.S.prat ? G.S.prat.getSource().getFeatures().length : 0), _spilliApp: () => (G.S.app ? G.S.app.getSource().getFeatures().length : 0) });
  MP.zoneOffline = { elenco: zoneOff, conf: OFFC, setConf: (c) => ls.put("mappa_off_conf", Object.assign(OFFC(), c)), togli: togliZonaOff, urls: urlsZona };
  Object.assign(MP, { dividi, avviso: (t) => msg(t), _catTel: () => (G.S.catTel ? G.S.catTel.getSource().getFeatures().length : 0) });
  MP._map = () => map; MP._schedaTer = schedaTer; // per le prove automatiche
  window.Mappa = MP;
})();
