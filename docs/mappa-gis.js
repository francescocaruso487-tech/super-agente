/* 🗂️ Mappa: fonti e file (v398, dal testo ChatGPT sulla mappa; solo Campania come area di lavoro).
   1) Importa tracciati e punti da file GPX, KML, GeoJSON e CSV (latitudine/longitudine) e li disegna sulla mappa; restano salvati sul telefono.
   2) Esporta quello che c'è sulla mappa (selezione, misure, pratiche, foto, file importati) in GeoJSON, GPX, KML o CSV.
   3) Gestore di fonti WMS/WFS: incolli l'indirizzo di un servizio (per esempio la carta tecnica o il catasto vettoriale), l'app legge l'elenco
      degli strati e tu accendi quelli che ti servono, con la trasparenza. Un tocco su una forma mostra area, perimetro e dati.
   Niente passa dall'IA e da nessun ponte: la richiesta parte dal telefono verso il servizio che scegli tu. Se il servizio non lo permette
   (blocco del browser), l'app lo dice. Una fonte o un file tolti restano in «Tolti». */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const KI = "map_imp", KF = "map_fonti";
  const PRESET = [{ nome: "Catasto vettoriale (Agenzia delle Entrate)", url: "https://wfs.cartografia.agenziaentrate.gov.it/inspire/wfs/owfs01.php", tipo: "WFS" },
    { nome: "Catasto a immagine (Agenzia delle Entrate)", url: "https://wms.cartografia.agenziaentrate.gov.it/inspire/wms/ows01.php", tipo: "WMS" }];
  const S = { msg: "", url: "", ris: null, occ: false };
  let M = null, G = null; const livelli = {};
  const FC = (features) => ({ type: "FeatureCollection", features });
  const nuovoId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);

  // ---------- lettura dei file ----------
  const xml = (t) => new DOMParser().parseFromString(t, "application/xml");
  const num = (x) => { const n = parseFloat(String(x).replace(",", ".")); return Number.isFinite(n) ? n : null; };
  function daGPX(t) {
    const d = xml(t), F = [], nome = (e) => { const n = e.getElementsByTagName("name")[0]; return n ? n.textContent.trim() : ""; };
    d.querySelectorAll("wpt").forEach((w) => { const la = num(w.getAttribute("lat")), lo = num(w.getAttribute("lon")); if (la != null && lo != null) F.push({ type: "Feature", properties: { nome: nome(w) }, geometry: { type: "Point", coordinates: [lo, la] } }); });
    const linea = (e, tag) => { const c = [...e.getElementsByTagName(tag)].map((p) => [num(p.getAttribute("lon")), num(p.getAttribute("lat"))]).filter((x) => x[0] != null && x[1] != null); if (c.length > 1) F.push({ type: "Feature", properties: { nome: nome(e) }, geometry: { type: "LineString", coordinates: c } }); };
    d.querySelectorAll("trk").forEach((t2) => [...t2.getElementsByTagName("trkseg")].forEach((s) => linea(s, "trkpt"))); d.querySelectorAll("rte").forEach((r) => linea(r, "rtept"));
    return FC(F);
  }
  function daKML(t) {
    const d = xml(t), F = [], coord = (s) => String(s || "").trim().split(/\s+/).map((p) => p.split(",").map(num)).filter((p) => p[0] != null && p[1] != null).map((p) => [p[0], p[1]]);
    d.querySelectorAll("Placemark").forEach((pm) => {
      const n = pm.getElementsByTagName("name")[0], nome = n ? n.textContent.trim() : "", p = { nome };
      pm.querySelectorAll("Point coordinates").forEach((c) => { const k = coord(c.textContent)[0]; if (k) F.push({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: k } }); });
      pm.querySelectorAll("LineString coordinates").forEach((c) => { const k = coord(c.textContent); if (k.length > 1) F.push({ type: "Feature", properties: p, geometry: { type: "LineString", coordinates: k } }); });
      pm.querySelectorAll("Polygon outerBoundaryIs coordinates").forEach((c) => { const k = coord(c.textContent); if (k.length > 2) F.push({ type: "Feature", properties: p, geometry: { type: "Polygon", coordinates: [k] } }); });
    });
    return FC(F);
  }
  function daCSV(t) {
    const righe = String(t).replace(/^\uFEFF/, "").split(/\r?\n/).filter((r) => r.trim()); if (righe.length < 2) return FC([]);
    const sep = (righe[0].match(/;/g) || []).length >= (righe[0].match(/,/g) || []).length ? ";" : ",", H = righe[0].split(sep).map((h) => h.trim().toLowerCase().replace(/"/g, ""));
    const ix = (re) => H.findIndex((h) => re.test(h)), a = ix(/^(lat|latitudine|y)$/), o = ix(/^(lon|lng|long|longitudine|x)$/), n = ix(/^(nome|name|titolo|descrizione)$/);
    if (a < 0 || o < 0) throw new Error("nel CSV mancano le colonne lat e lon");
    const F = []; righe.slice(1).forEach((r) => { const c = r.split(sep).map((x) => x.trim().replace(/^"|"$/g, "")), la = num(c[a]), lo = num(c[o]); if (la != null && lo != null) F.push({ type: "Feature", properties: { nome: n >= 0 ? c[n] : "" }, geometry: { type: "Point", coordinates: [lo, la] } }); });
    return FC(F);
  }
  function leggiFile(nome, t) {
    const e = String(nome).toLowerCase().split(".").pop(); let fc;
    if (e === "gpx") fc = daGPX(t); else if (e === "kml") fc = daKML(t); else if (e === "csv") fc = daCSV(t);
    else { const g = JSON.parse(t); fc = g.type === "FeatureCollection" ? g : g.type === "Feature" ? FC([g]) : FC([{ type: "Feature", properties: {}, geometry: g }]); }
    if (!fc.features.length) throw new Error("nel file non ho trovato punti, linee o aree");
    return fc;
  }

  // ---------- esportazione ----------
  const pezzi = (g) => g.type === "Point" ? [[g.coordinates]] : g.type === "LineString" ? [g.coordinates] : g.type === "Polygon" ? [g.coordinates[0]] : g.type === "MultiPolygon" ? g.coordinates.map((p) => p[0]) : g.type === "MultiLineString" ? g.coordinates : [];
  function aGPX(fc) {
    const o = [`<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Super Agente" xmlns="http://www.topografix.com/GPX/1/1">`];
    fc.features.forEach((f) => { const g = f.geometry, n = esc((f.properties || {}).nome || "");
      if (g.type === "Point") o.push(`<wpt lat="${g.coordinates[1]}" lon="${g.coordinates[0]}"><name>${n}</name></wpt>`);
      else pezzi(g).forEach((c) => o.push(`<trk><name>${n}</name><trkseg>${c.map((p) => `<trkpt lat="${p[1]}" lon="${p[0]}"/>`).join("")}</trkseg></trk>`)); });
    o.push("</gpx>"); return o.join("");
  }
  function aKML(fc) {
    const c = (a) => a.map((p) => p[0] + "," + p[1] + ",0").join(" ");
    return `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>${fc.features.map((f) => { const g = f.geometry, n = `<name>${esc((f.properties || {}).nome || "")}</name>`;
      if (g.type === "Point") return `<Placemark>${n}<Point><coordinates>${g.coordinates[0]},${g.coordinates[1]},0</coordinates></Point></Placemark>`;
      if (g.type === "Polygon" || g.type === "MultiPolygon") return pezzi(g).map((r) => `<Placemark>${n}<Polygon><outerBoundaryIs><LinearRing><coordinates>${c(r)}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`).join("");
      return pezzi(g).map((r) => `<Placemark>${n}<LineString><coordinates>${c(r)}</coordinates></LineString></Placemark>`).join(""); }).join("")}</Document></kml>`;
  }
  const aCSV = (fc) => "nome;lat;lon\n" + fc.features.flatMap((f) => pezzi(f.geometry).flat().map((p) => `${String((f.properties || {}).nome || "").replace(/;/g, ",")};${p[1]};${p[0]}`)).join("\n");
  const FORMATI = { geojson: ["GeoJSON", "application/geo+json", (fc) => JSON.stringify(fc)], gpx: ["GPX", "application/gpx+xml", aGPX], kml: ["KML", "application/vnd.google-earth.kml+xml", aKML], csv: ["CSV", "text/csv", aCSV] };
  const QUI = ["sel", "mis", "prat", "app", "foto", "io"];
  function raccogli() {
    const F = [], gj = new ol.format.GeoJSON();
    const aggiungi = (src, etichetta) => src.getFeatures().forEach((f) => { const g = f.getGeometry(); if (!g) return; const o = gj.writeGeometryObject(g, { dataProjection: "EPSG:4326", featureProjection: "EPSG:3857" }); F.push({ type: "Feature", properties: { nome: f.get("nome") || f.get("titolo") || etichetta }, geometry: o }); });
    if (G) QUI.forEach((k) => { if (G.S[k]) aggiungi(G.S[k].getSource(), k); });
    Object.keys(livelli).filter((k) => livelli[k].tipo === "imp").forEach((k) => aggiungi(livelli[k].lay.getSource(), livelli[k].nome));
    return FC(F);
  }
  function scarica(fmt) {
    const fc = raccogli(); if (!fc.features.length) { S.msg = "Sulla mappa non c'è ancora niente da esportare: seleziona una particella, misura o importa un file."; return; }
    const [n, mime, fn] = FORMATI[fmt], testo = fn(fc), nome = `mappa-${new Date().toISOString().slice(0, 10)}.${fmt}`;
    try { const f = new File([testo], nome, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: nome }).catch(() => {}); S.msg = `${n}: scegli dove mandarlo.`; return; } } catch (e) { /* si scarica */ }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([testo], { type: mime })); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    S.msg = `${n} salvato come ${nome} (${fc.features.length} elementi).`;
  }

  // ---------- fonti WMS/WFS ----------
  function leggiCapabilities(t) {
    const d = xml(t); if (d.getElementsByTagName("parsererror").length) throw new Error("la risposta non è un elenco di strati valido");
    const radice = d.documentElement.localName, tit = (e) => { const x = [...e.children].find((c) => c.localName === "Title" || c.localName === "Name"); return x ? x.textContent.trim() : ""; };
    if (/WMS_Capabilities|WMT_MS_Capabilities/.test(radice)) {
      const L = []; d.querySelectorAll("Layer").forEach((l) => { const n = [...l.children].find((c) => c.localName === "Name"), t2 = [...l.children].find((c) => c.localName === "Title"); if (n && n.textContent.trim()) L.push({ nome: n.textContent.trim(), titolo: t2 ? t2.textContent.trim() : n.textContent.trim() }); });
      return { tipo: "WMS", titolo: tit(d.documentElement.getElementsByTagName("Service")[0] || d.documentElement), layers: L };
    }
    if (/WFS_Capabilities/.test(radice)) {
      const L = []; d.querySelectorAll("FeatureType").forEach((l) => { const n = [...l.children].find((c) => c.localName === "Name"), t2 = [...l.children].find((c) => c.localName === "Title"); if (n) L.push({ nome: n.textContent.trim(), titolo: t2 ? t2.textContent.trim() : n.textContent.trim() }); });
      return { tipo: "WFS", titolo: "", layers: L };
    }
    throw new Error("non è un servizio WMS o WFS");
  }
  // 🌉 v407: i servizi che non permettono la lettura dal browser (es. catasto dell'Agenzia delle Entrate) si leggono passando dal ponte Cloudflare (/geo)
  const ponteUrl = () => { try { let u = String(JSON.parse(localStorage.getItem("ass_ponte") || '""') || "").trim().replace(/\/+$/, ""); if (u && !/^https?:\/\//i.test(u)) u = "https://" + u; return u; } catch (e) { return ""; } };
  async function vai(url) { try { return await fetch(url); } catch (e) { const pt = ponteUrl(); if (!(e instanceof TypeError) || !pt) throw e; return fetch(pt + "/geo?u=" + encodeURIComponent(url)); } }
  const sep = (u) => u + (u.includes("?") ? (/[?&]$/.test(u) ? "" : "&") : "?");
  async function leggiServizio(url) {
    url = String(url || "").trim(); if (!/^https:\/\//i.test(url)) throw new Error("serve un indirizzo che inizia con https://");
    const base = url.split("?")[0];
    for (const t of ["WMS", "WFS"]) {
      try { const r = await vai(`${sep(base)}service=${t}&request=GetCapabilities`); if (!r.ok) continue; const c = leggiCapabilities(await r.text()); if (c.layers.length) return { url: base, ...c }; } catch (e) { if (e instanceof TypeError) { const er = new Error("il servizio non si lascia leggere dal telefono (blocco del browser) e il ponte Cloudflare non è collegato o non risponde"); er.cors = true; throw er; } }
    }
    throw new Error("non ho trovato strati: controlla l'indirizzo");
  }
  const fonti = () => J(KF, []);
  async function aggiungiFonte(url) {
    const c = await leggiServizio(url), L = fonti(); if (L.some((f) => f.url === c.url && !f.off)) throw new Error("questa fonte c'è già");
    const f = { id: nuovoId("f"), url: c.url, tipo: c.tipo, nome: c.titolo || c.url.replace(/^https:\/\//, "").split("/")[0], layers: c.layers.slice(0, 400), attivi: {}, off: false }; L.unshift(f); W(KF, L); return f;
  }
  function stratoFonte(f, nome, op) {
    const chiave = "f:" + f.id + ":" + nome; if (livelli[chiave]) { livelli[chiave].lay.setOpacity(op); return; }
    let lay;
    if (f.tipo === "WMS") lay = new ol.layer.Image({ source: new ol.source.ImageWMS({ url: f.url, params: { LAYERS: nome, VERSION: "1.3.0", FORMAT: "image/png", TRANSPARENT: true }, ratio: 1, crossOrigin: "anonymous" }), zIndex: 6, opacity: op });
    else {
      const src = new ol.source.Vector({ strategy: ol.loadingstrategy.bbox, loader: async function (ext, res, proj) {
        try { const r = await vai(`${sep(f.url)}service=WFS&version=2.0.0&request=GetFeature&typeNames=${encodeURIComponent(nome)}&srsName=EPSG:3857&count=400&bbox=${ext.join(",")},EPSG:3857`), t = await r.text();
          const ft = t.trim().startsWith("{") ? new ol.format.GeoJSON().readFeatures(t, { featureProjection: proj }) : new ol.format.WFS().readFeatures(t, { featureProjection: proj, dataProjection: "EPSG:3857" }); this.addFeatures(ft);
        } catch (e) { this.removeLoadedExtent(ext); } } });
      lay = new ol.layer.Vector({ source: src, zIndex: 7, opacity: op, minZoom: 15, style: new ol.style.Style({ stroke: new ol.style.Stroke({ color: "#0f766e", width: 2 }), fill: new ol.style.Fill({ color: "rgba(15,118,110,.10)" }) }) });
    }
    M.addLayer(lay); livelli[chiave] = { lay, tipo: "fonte", nome };
  }
  function togliStrato(chiave) { if (livelli[chiave] && M) M.removeLayer(livelli[chiave].lay); delete livelli[chiave]; }
  function impostaAttivo(id, nome, op) {
    const L = fonti(), f = L.find((x) => x.id === id); if (!f) return; if (op > 0) f.attivi[nome] = op; else delete f.attivi[nome]; W(KF, L);
    if (M) { if (op > 0) stratoFonte(f, nome, op); else togliStrato("f:" + f.id + ":" + nome); }
  }

  // ---------- file importati ----------
  const importati = () => J(KI, []);
  function disegnaImp(r) {
    if (!M || !G || livelli["i:" + r.id]) return;
    const gj = new ol.format.GeoJSON(), ft = gj.readFeatures(r.gj, { dataProjection: "EPSG:4326", featureProjection: "EPSG:3857" }); ft.forEach((f) => f.set("nome", (f.get("nome") || r.nome)));
    const lay = new ol.layer.Vector({ source: new ol.source.Vector({ features: ft }), zIndex: 12, style: new ol.style.Style({ stroke: new ol.style.Stroke({ color: "#dc2626", width: 3 }), fill: new ol.style.Fill({ color: "rgba(220,38,38,.12)" }), image: new ol.style.Circle({ radius: 6, fill: new ol.style.Fill({ color: "#dc2626" }), stroke: new ol.style.Stroke({ color: "#fff", width: 2 }) }) }) });
    M.addLayer(lay); livelli["i:" + r.id] = { lay, tipo: "imp", nome: r.nome };
  }
  function importa(nome, testo) {
    const fc = leggiFile(nome, testo), gj = JSON.stringify(fc);
    if (gj.length > 600000) throw new Error("il file è troppo grande per il telefono (oltre 600 KB di punti)");
    const r = { id: nuovoId("i"), nome: String(nome).replace(/\.[^.]+$/, "").slice(0, 60), gj: fc, n: fc.features.length, off: false, d: Date.now() }, L = importati(); L.unshift(r);
    if (!W(KI, L.slice(0, 30))) throw new Error("memoria del telefono piena");
    disegnaImp(r);
    if (M && livelli["i:" + r.id]) { const e = livelli["i:" + r.id].lay.getSource().getExtent(); if (e && isFinite(e[0])) M.getView().fit(e, { padding: [50, 50, 50, 50], maxZoom: 18, duration: 300 }); }
    return r;
  }
  const cambiaImp = (id, f) => { const L = importati(), r = L.find((x) => x.id === id); if (!r) return false; f(r); W(KI, L); return true; };
  const togliImp = (id) => { const ok = cambiaImp(id, (r) => { r.off = true; }); if (livelli["i:" + id]) { M && M.removeLayer(livelli["i:" + id].lay); delete livelli["i:" + id]; } return ok; };
  const rimettiImp = (id) => { const ok = cambiaImp(id, (r) => { r.off = false; }); const r = importati().find((x) => x.id === id); if (r) disegnaImp(r); return ok; };
  const togliFonte = (id) => { const L = fonti(), f = L.find((x) => x.id === id); if (!f) return false; f.off = true; W(KF, L); Object.keys(livelli).filter((k) => k.startsWith("f:" + id + ":")).forEach(togliStrato); return true; };
  const rimettiFonte = (id) => { const L = fonti(), f = L.find((x) => x.id === id); if (!f) return false; f.off = false; W(KF, L); applicaFonti(); return true; };
  const tolte = () => [...importati().filter((r) => r.off).map((r) => ({ id: "i:" + r.id, nome: r.nome, nota: "file importato sulla mappa", rimetti: () => rimettiImp(r.id) })), ...fonti().filter((f) => f.off).map((f) => ({ id: "f:" + f.id, nome: f.nome, nota: "fonte di mappa (" + f.tipo + ")", rimetti: () => rimettiFonte(f.id) }))];
  function applicaFonti() { importati().filter((r) => !r.off).forEach(disegnaImp); fonti().filter((f) => !f.off).forEach((f) => Object.keys(f.attivi || {}).forEach((n) => stratoFonte(f, n, f.attivi[n]))); }

  // area e perimetro di una forma toccata
  function misura(g) {
    const t = g.getType(); let s = "";
    if (/Polygon/.test(t)) s = `area ${Math.round(ol.sphere.getArea(g, { projection: "EPSG:3857" })).toLocaleString("it-IT")} m² · perimetro ${Math.round(ol.sphere.getLength(new ol.geom.LineString((t === "Polygon" ? g.getCoordinates()[0] : g.getCoordinates()[0][0])), { projection: "EPSG:3857" })).toLocaleString("it-IT")} m`;
    else if (/LineString/.test(t)) s = `lunghezza ${Math.round(ol.sphere.getLength(g, { projection: "EPSG:3857" })).toLocaleString("it-IT")} m`;
    return s;
  }
  function applica(map, g) {
    M = map; G = g; Object.keys(livelli).forEach((k) => delete livelli[k]); applicaFonti();
    M.on("singleclick", (e) => {
      const ft = M.forEachFeatureAtPixel(e.pixel, (f, l) => (l && Object.values(livelli).some((v) => v.lay === l) ? f : null)); if (!ft) return;
      const p = ft.getProperties(), dati = Object.keys(p).filter((k) => k !== "geometry" && typeof p[k] !== "object" && p[k] !== "").slice(0, 5).map((k) => `${k}: ${p[k]}`).join(" · ");
      if (window.Popup) window.Popup.toast([misura(ft.getGeometry()), dati].filter(Boolean).join(" — ") || "Elemento della fonte");
    });
  }

  // ---------- percorsi su strada (OpenRouteService, chiave gratuita senza carta, tenuta sul telefono) ----------
  const ORS_H = ["https://api.heigit.org/openrouteservice", "https://api.openrouteservice.org"], KO = "ass_orskey"; // v406: il servizio è passato a api.heigit.org (maggio 2026): si prova il nuovo indirizzo e poi il vecchio
  async function ors(path, corpo) {
    const k = localStorage.getItem(KO) || ""; if (!k) { const e = new Error("serve la chiave gratuita di OpenRouteService: scrivila nel pannello «Fonti e file»"); e.manca = true; throw e; }
    let r, ultimo = "", pref = localStorage.getItem("ass_orshost"); const H = pref && ORS_H.includes(pref) ? [pref, ...ORS_H.filter((h) => h !== pref)] : ORS_H;
    for (const h of H) { try { r = await fetch(h + path, { method: "POST", headers: { Authorization: k, "Content-Type": "application/json" }, body: JSON.stringify(corpo) }); try { localStorage.setItem("ass_orshost", h); } catch (e) { /* memoria piena */ } break; } catch (x) { ultimo = h.replace("https://", ""); r = null; } }
    if (!r) throw new Error("OpenRouteService non si raggiunge dal telefono (provati api.heigit.org e api.openrouteservice.org): o la rete lo blocca o il servizio non accetta le chiamate dal browser");
    if (r.status === 401 || r.status === 403) throw new Error("la chiave di OpenRouteService non è valida"); if (r.status === 429) throw new Error("hai finito le richieste gratuite di oggi (limite del servizio)");
    if (!r.ok) throw new Error("OpenRouteService non risponde (" + r.status + ")"); return r.json();
  }
  const stratoRoute = (nome, z, stile) => { if (!livelli[nome]) { const lay = new ol.layer.Vector({ source: new ol.source.Vector(), zIndex: z, style: stile }); M.addLayer(lay); livelli[nome] = { lay, tipo: "calc", nome }; } return livelli[nome].lay.getSource(); };
  const min = (s) => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min` : `${m} min`; };
  // ordine con i tempi di guida veri: parte dal primo punto (la tua posizione) e va sempre alla tappa più vicina in minuti
  function ordinaPerTempi(D) { const n = D.length, usato = [1], ord = [0]; while (ord.length < n) { const c = ord[ord.length - 1]; let b = -1; for (let j = 0; j < n; j++) if (!usato[j] && (b < 0 || D[c][j] < D[c][b])) b = j; usato[b] = 1; ord.push(b); } return ord; }
  async function percorso(punti, opz = {}) {
    if (!M) throw new Error("apri prima la mappa"); let P = punti.filter((p) => p && p.la != null && p.lo != null); if (P.length < 2) throw new Error("servono almeno due punti");
    if (P.length > 12) throw new Error("massimo 12 tappe alla volta");
    if (opz.ottimizza && P.length > 2) { const m = await ors("/v2/matrix/driving-car", { locations: P.map((p) => [+p.lo, +p.la]), metrics: ["duration"] }); P = ordinaPerTempi(m.durations).map((i) => P[i]); }
    const d = await ors("/v2/directions/driving-car/geojson", { coordinates: P.map((p) => [+p.lo, +p.la]) }), f = (d.features || [])[0]; if (!f) throw new Error("non ho trovato un percorso");
    const src = stratoRoute("percorso", 13, new ol.style.Style({ stroke: new ol.style.Stroke({ color: "#2563eb", width: 5 }) })); src.clear();
    const ft = new ol.format.GeoJSON().readFeature(f, { dataProjection: "EPSG:4326", featureProjection: "EPSG:3857" }); ft.set("nome", "Percorso su strada"); src.addFeature(ft);
    M.getView().fit(src.getExtent(), { padding: [60, 60, 60, 60], maxZoom: 17, duration: 300 });
    const s = f.properties.summary || {}; return { km: Math.round((s.distance || 0) / 100) / 10, durata: min(s.duration || 0), ordine: P };
  }
  async function isocrone(la, lo, minuti = [15, 30, 60]) {
    if (!M) throw new Error("apri prima la mappa");
    const d = await ors("/v2/isochrones/driving-car", { locations: [[+lo, +la]], range: minuti.map((x) => x * 60) });
    const src = stratoRoute("isocrone", 5, (f) => { const v = (f.get("value") || 0) / 60; return new ol.style.Style({ stroke: new ol.style.Stroke({ color: v <= 15 ? "#16a34a" : v <= 30 ? "#ca8a04" : "#dc2626", width: 2 }), fill: new ol.style.Fill({ color: v <= 15 ? "rgba(22,163,74,.12)" : v <= 30 ? "rgba(202,138,4,.10)" : "rgba(220,38,38,.08)" }) }); }); src.clear();
    src.addFeatures(new ol.format.GeoJSON().readFeatures(d, { dataProjection: "EPSG:4326", featureProjection: "EPSG:3857" }).sort((a, b) => b.get("value") - a.get("value")));
    M.getView().fit(src.getExtent(), { padding: [40, 40, 40, 40], maxZoom: 14, duration: 300 }); return minuti;
  }
  const puliscRoute = () => { ["percorso", "isocrone"].forEach((k) => { if (livelli[k]) { M && M.removeLayer(livelli[k].lay); delete livelli[k]; } }); };

  // ---------- schermata ----------
  function render() {
    const o = $("#gis-ov"); if (!o) return; const I = importati().filter((r) => !r.off), F = fonti().filter((f) => !f.off);
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>Fonti e file della mappa</b><button class="mini" data-gis-x aria-label="Chiudi">✕</button></div>
      ${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}
      <h3 class="bib-h">File</h3><p class="ass-nota">Importa un file GPX, KML, GeoJSON o CSV (con colonne lat e lon). Resta sul telefono.</p>
      <input class="ass-in" type="file" accept=".gpx,.kml,.geojson,.json,.csv" data-gis-file aria-label="Scegli un file da importare">
      ${I.map((r) => `<div class="bib-r"><b>${esc(r.nome)}</b> · ${r.n} elementi <button class="mini" data-gis-impvia="${esc(r.id)}">Togli</button></div>`).join("")}
      <p><small class="ass-nota">Esporta quello che vedi sulla mappa:</small></p><div class="ass-vbtn">${Object.keys(FORMATI).map((k) => `<button class="mini" data-gis-exp="${k}">${FORMATI[k][0]}</button>`).join("")}</div>
      <h3 class="bib-h">Percorsi su strada</h3><p class="ass-nota">Il giro dei sopralluoghi si calcola con le strade vere. Serve una chiave gratuita (senza carta) di openrouteservice.org: la scrivi qui e resta sul telefono.</p>
      <ol class="ass-nota"><li>Tocca «Crea l'account gratis» e registrati (nome, email, password: niente carta).</li><li>Tocca «Prendi la chiave»: nella pagina crea un token (chiamalo «Super Agente») e copialo.</li><li>Incollalo qui sotto e tocca «Prova la chiave».</li></ol>
      <div class="ass-vbtn"><a class="mini ass-si" href="https://openrouteservice.org/dev/#/signup" target="_blank" rel="noopener">Crea l'account gratis</a><a class="mini ass-si" href="https://openrouteservice.org/dev/#/home" target="_blank" rel="noopener">Prendi la chiave</a></div>
      <input class="ass-in" type="password" autocomplete="off" data-gis-ors placeholder="Chiave OpenRouteService" value="${esc(localStorage.getItem(KO) || "")}"><div class="ass-vbtn"><button class="mini" data-gis-orsprova>Prova la chiave</button></div>
      <div class="ass-vbtn"><button class="mini" data-gis-iso>Aree raggiungibili in 15, 30 e 60 minuti dal centro della mappa</button><button class="mini" data-gis-routepuli>Togli percorso e aree</button></div>
      <h3 class="bib-h">Fonti WMS e WFS</h3><p class="ass-nota">Incolla l'indirizzo di un servizio (per esempio la carta tecnica regionale) e scegli gli strati. Le fonti suggerite sono da provare sul telefono.</p>
      <input class="ass-in" type="url" data-gis-url placeholder="https://…" value="${esc(S.url)}"><div class="ass-vbtn"><button class="mini ass-si" data-gis-leggi${S.occ ? " disabled" : ""}>${S.occ ? "Leggo…" : "Leggi gli strati"}</button></div>
      <div class="ass-fr-l">${PRESET.map((p, i) => `<button class="chip" data-gis-preset="${i}">${esc(p.nome)}</button>`).join("")}</div>
      ${F.map((f) => `<div class="bib-r"><b>${esc(f.nome)}</b> · ${f.tipo} <button class="mini" data-gis-fvia="${esc(f.id)}">Togli</button>
        <div>${f.layers.slice(0, 60).map((l) => `<label class="ass-nota" style="display:block"><input type="checkbox" data-gis-att="${esc(f.id)}" data-n="${esc(l.nome)}"${f.attivi[l.nome] ? " checked" : ""}> ${esc(l.titolo)}</label>`).join("")}${f.layers.length > 60 ? `<small class="ass-nota">… e altri ${f.layers.length - 60} strati</small>` : ""}</div></div>`).join("") || `<p class="ass-nota">Nessuna fonte aggiunta.</p>`}</div>`;
  }
  function apri() { let o = $("#gis-ov"); if (!o) { o = document.createElement("div"); o.id = "gis-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Fonti e file della mappa"); document.body.appendChild(o); } S.msg = ""; render(); }
  function chiudi() { const o = $("#gis-ov"); if (!o) return false; o.remove(); return true; }
  async function leggiUrl(url) { S.occ = true; S.msg = ""; render(); try { const f = await aggiungiFonte(url); S.msg = `Fonte aggiunta: ${f.layers.length} strati. Accendi quelli che servono.`; S.url = ""; } catch (x) { S.msg = x.message || String(x); } S.occ = false; render(); }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s); if (!b("#gis-ov")) return;
    if (b("[data-gis-x]")) { chiudi(); return; }
    const x = b("[data-gis-exp]"); if (x) { scarica(x.dataset.gisExp); render(); return; }
    const iv = b("[data-gis-impvia]"); if (iv) { togliImp(iv.dataset.gisImpvia); S.msg = "File tolto dalla mappa: lo ritrovi in «Tolti»."; render(); return; }
    const fv = b("[data-gis-fvia]"); if (fv) { togliFonte(fv.dataset.gisFvia); S.msg = "Fonte tolta: la ritrovi in «Tolti»."; render(); return; }
    const pr = b("[data-gis-preset]"); if (pr) { S.url = PRESET[+pr.dataset.gisPreset].url; render(); return; }
    if (b("[data-gis-orsprova]")) { S.msg = "Provo la chiave…"; render(); ors("/v2/directions/driving-car/geojson", { coordinates: [[14.33, 41.07], [14.335, 41.07]] }).then(() => { S.msg = "La chiave funziona."; }).catch((x) => { S.msg = x.message; }).finally(() => { render(); }); return; }
    if (b("[data-gis-iso]")) { const c = M ? ol.proj.toLonLat(M.getView().getCenter()) : null; if (!c) return; S.msg = "Calcolo le aree…"; render(); isocrone(c[1], c[0]).then(() => { S.msg = "Verde 15 minuti, giallo 30, rosso 60 (in auto)."; }).catch((x) => { S.msg = x.message; }).finally(() => { render(); }); return; }
    if (b("[data-gis-routepuli]")) { puliscRoute(); S.msg = "Percorso e aree tolti dalla mappa."; render(); return; }
    if (b("[data-gis-leggi]")) { const u = $("[data-gis-url]"); S.url = u ? u.value : S.url; leggiUrl(S.url); }
  });
  document.addEventListener("change", async (e) => {
    if (!e.target.closest || !e.target.closest("#gis-ov")) return;
    if (e.target.matches("[data-gis-file]")) { const f = e.target.files && e.target.files[0]; if (!f) return; try { const r = importa(f.name, await f.text()); S.msg = `«${r.nome}» importato: ${r.n} elementi.`; } catch (x) { S.msg = x.message || String(x); } render(); return; }
    if (e.target.matches("[data-gis-att]")) { impostaAttivo(e.target.dataset.gisAtt, e.target.dataset.n, e.target.checked ? 0.8 : 0); }
  });
  document.addEventListener("input", (e) => {
    if (!e.target.matches) return; if (e.target.matches("#gis-ov [data-gis-url]")) S.url = e.target.value;
    if (e.target.matches("#gis-ov [data-gis-ors]")) { try { localStorage.setItem(KO, e.target.value.trim()); } catch (x) { /* pieno */ } }
  });
  window.MappaGis = { apri, chiudi, applica, tolte, importa, leggiFile, daGPX, daKML, daCSV, aGPX, aKML, aCSV, leggiCapabilities, leggiServizio, aggiungiFonte, impostaAttivo, importati, fonti, raccogli, scarica, PRESET, percorso, isocrone, ordinaPerTempi, puliscRoute };
})();
