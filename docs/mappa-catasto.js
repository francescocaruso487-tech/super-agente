/* 🗺️ Catasto e geometra (v417, scelti da Francesco 18/12 dai link GIS/catasto):
   scarico delle particelle dell'area (idea pigreco/wfs_catasto_download_particelle_bbox, MIT), riferimento catastale in chiaro (idea NCR-CadastralGML),
   coordinate da geometra (Gauss-Boaga, UTM ETRF89/ED50, MGRS con proj4 MIT in vendor/proj4), disegno con gli strumenti di OpenLayers, «Portami lì». */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* memoria piena */ } };
  const api = () => window.MappaStrati || null;
  const it = (n, d = 1) => (Number.isFinite(n) ? n.toLocaleString("it-IT", { maximumFractionDigits: d }) : "–");
  const ID = () => Math.random().toString(36).slice(2, 9);
  const acc = () => J("mappa_acc", "#a3e635");
  const ponteUrl = () => { try { let u = String(JSON.parse(localStorage.getItem("ass_ponte") || '""') || "").trim().replace(/\/+$/, ""); if (u && !/^https?:\/\//i.test(u)) u = "https://" + u; return u; } catch (e) { return ""; } };
  async function vai(url) { try { return await fetch(url); } catch (e) { const pt = ponteUrl(); if (!(e instanceof TypeError) || !pt) throw e; return fetch(pt + "/geo?u=" + encodeURIComponent(url)); } }

  // ---------- scheda centrata ----------
  function scheda(titolo, html) {
    chiudi(); const o = document.createElement("div"); o.id = "mc-ov"; o.className = "mu-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", titolo);
    o.innerHTML = `<div class="mu-box"><div class="mu-top"><b>${esc(titolo)}</b><button class="mini" data-mc-x aria-label="Chiudi">✕</button></div><div>${html}</div></div>`; document.body.appendChild(o); return o;
  }
  function chiudi() { const o = $("#mc-ov"); if (!o) return false; o.remove(); return true; }
  document.addEventListener("click", (e) => { if (e.target.closest && (e.target.closest("[data-mc-x]") || e.target.id === "mc-ov")) chiudi(); }, true);
  const centro = () => { const a = api(); return a && a.G && a.map() ? a.G.centro() : null; };

  // ---------- riferimento catastale in chiaro ----------
  // formato nazionale: CCCC S FFFF A D . PPPPP  (Belfiore, sezione, foglio, allegato, sviluppo, particella)
  function decodifica(ref) {
    const m = String(ref || "").trim().toUpperCase().match(/^([A-Z]\d{3})([A-Z_ ]?)(\d{4})(\w)(\w)\.(\d+)$/); if (!m) return null;
    return { comune: m[1], sezione: m[2] === "_" || m[2] === " " ? "" : m[2], foglio: String(+m[3]), allegato: m[4] === "0" ? "" : m[4], sviluppo: m[5] === "0" ? "" : m[5], particella: String(+m[6]) };
  }
  const riga = (d) => d ? `Comune (codice catastale) ${d.comune}${d.sezione ? " sez. " + d.sezione : ""} · foglio ${d.foglio}${d.allegato ? " allegato " + d.allegato : ""}${d.sviluppo ? " sviluppo " + d.sviluppo : ""} · particella ${d.particella}` : "";
  function riferimento() {
    const o = scheda("Riferimento catastale", `<p class="ass-nota">Incolla il codice nazionale della particella (per esempio <b>A509_000100.12</b>) e lo leggo in chiaro.</p><div class="mu-r"><input class="ass-in" data-mc-ref placeholder="A509_000100.12" aria-label="Riferimento catastale nazionale"><button class="mini ass-si" data-mc-leggi>Leggi</button></div><p data-mc-ro class="ass-nota"></p>`);
    o.addEventListener("click", (e) => { if (!e.target.closest("[data-mc-leggi]")) return; const d = decodifica(o.querySelector("[data-mc-ref]").value); o.querySelector("[data-mc-ro]").textContent = d ? riga(d) + "." : "Non riconosco il codice: ha la forma lettera e tre cifre, poi sezione, foglio a 4 cifre, allegato, sviluppo, un punto e la particella."; });
  }

  // ---------- scarico delle particelle dell'area ----------
  const WFS = "https://wfs.cartografia.agenziaentrate.gov.it/inspire/wfs/owfs01.php";
  let ultimeParticelle = null;
  function csv(rows) { const H = Object.keys(rows[0] || {}); return [H.join(";"), ...rows.map((r) => H.map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(";"))].join("\n"); }
  async function scarica() {
    const a = api(), m = a && a.map && a.map(); if (!m || !window.ol) return;
    const z = m.getView().getZoom(); if (z < 16) { scheda("Scarica le particelle", `<p>Avvicinati di più: a questa distanza le particelle sono troppe. Ingrandisci finché vedi le singole particelle (livello 16 o più) e riprova.</p>`); return; }
    const o = scheda("Scarica le particelle", `<p class="ass-nota">Scarico le particelle che vedi ora sullo schermo dal catasto dell'Agenzia delle Entrate (fino a 1000).</p><p data-mc-st>⏳ Cerco…</p><div class="ass-vbtn" data-mc-az hidden></div>`);
    const st = o.querySelector("[data-mc-st]"), az = o.querySelector("[data-mc-az]");
    try {
      const ext = m.getView().calculateExtent(m.getSize()), url = `${WFS}?service=WFS&version=2.0.0&request=GetFeature&typeNames=${encodeURIComponent("CP:CadastralParcel")}&srsName=EPSG:3857&count=1000&bbox=${ext.join(",")},EPSG:3857`;
      const r = await vai(url); if (!r.ok) throw new Error("il servizio ha risposto " + r.status); const t = await r.text();
      const ft = t.trim().startsWith("{") ? new ol.format.GeoJSON().readFeatures(t, { featureProjection: "EPSG:3857", dataProjection: "EPSG:3857" }) : new ol.format.WFS().readFeatures(t, { featureProjection: "EPSG:3857", dataProjection: "EPSG:3857" });
      if (!ft.length) { st.textContent = "Nessuna particella trovata qui (o il servizio non ha risposto): riprova più da vicino."; return; }
      const righe = ft.map((f) => { const p = f.getProperties(), ref = p.nationalCadastralReference || p.NATIONALCADASTRALREFERENCE || p.label || "", d = decodifica(ref) || {}, g = f.getGeometry(); let area = 0; try { area = ol.sphere.getArea(g, { projection: "EPSG:3857" }); } catch (e) { /* senza area */ } return { riferimento: ref, comune: d.comune || "", foglio: d.foglio || "", allegato: d.allegato || "", sviluppo: d.sviluppo || "", particella: d.particella || "", area_m2: Math.round(area) }; });
      ultimeParticelle = { ft, righe }; st.textContent = `Trovate ${ft.length} particelle${ft.length >= 1000 ? " (il massimo: avvicinati per avere il resto)" : ""}.`; az.hidden = false;
      az.innerHTML = `<button class="mini ass-si" data-mc-f="geojson">GeoJSON</button><button class="mini" data-mc-f="kml">KML</button><button class="mini" data-mc-f="csv">CSV</button>`;
    } catch (er) { st.textContent = "Non riesco a scaricare: " + (er && er.message ? er.message : "errore") + ". Se il servizio blocca il telefono serve il ponte Cloudflare acceso."; }
    o.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-mc-f]"); if (!b || !ultimeParticelle) return; const k = b.dataset.mcF, { ft, righe } = ultimeParticelle; let blob, nome = "particelle." + (k === "geojson" ? "geojson" : k);
      if (k === "csv") blob = new Blob(["\ufeff" + csv(righe)], { type: "text/csv" });
      else { const cl = ft.map((f, i) => { const c = f.clone(); c.setProperties(righe[i]); return c; }); const fm = k === "kml" ? new ol.format.KML({ writeStyles: false }) : new ol.format.GeoJSON(); const txt = fm.writeFeatures(cl, { featureProjection: "EPSG:3857", dataProjection: "EPSG:4326" }); blob = new Blob([typeof txt === "string" ? txt : JSON.stringify(txt)], { type: k === "kml" ? "application/vnd.google-earth.kml+xml" : "application/geo+json" }); }
      const f = new File([blob], nome, { type: blob.type });
      try { if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: nome }); else { const u = URL.createObjectURL(f), a2 = document.createElement("a"); a2.href = u; a2.download = nome; a2.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); } } catch (er) { /* annullato */ }
    });
  }

  // ---------- coordinate da geometra ----------
  const DEF = { "EPSG:3003": "+proj=tmerc +lat_0=0 +lon_0=9 +k=0.9996 +x_0=1500000 +y_0=0 +ellps=intl +towgs84=-104.1,-49.1,-9.9,0.971,-2.917,0.714,-11.68 +units=m +no_defs", "EPSG:3004": "+proj=tmerc +lat_0=0 +lon_0=15 +k=0.9996 +x_0=2520000 +y_0=0 +ellps=intl +towgs84=-104.1,-49.1,-9.9,0.971,-2.917,0.714,-11.68 +units=m +no_defs", "EPSG:25832": "+proj=utm +zone=32 +ellps=GRS80 +units=m +no_defs", "EPSG:25833": "+proj=utm +zone=33 +ellps=GRS80 +units=m +no_defs", "EPSG:23032": "+proj=utm +zone=32 +ellps=intl +towgs84=-87,-98,-121,0,0,0,0 +units=m +no_defs", "EPSG:23033": "+proj=utm +zone=33 +ellps=intl +towgs84=-87,-98,-121,0,0,0,0 +units=m +no_defs" };
  function p4() { const P = window.proj4; if (!P) return null; Object.keys(DEF).forEach((k) => { if (!P.defs(k)) P.defs(k, DEF[k]); }); return P; }
  const SISTEMI = [["EPSG:3003", "Gauss-Boaga Ovest (Roma40, fuso 1)"], ["EPSG:3004", "Gauss-Boaga Est (Roma40, fuso 2)"], ["EPSG:25832", "UTM ETRF89 fuso 32"], ["EPSG:25833", "UTM ETRF89 fuso 33"], ["EPSG:23032", "UTM ED50 fuso 32"], ["EPSG:23033", "UTM ED50 fuso 33"]];
  const gbDa = (lo) => (lo < 12 ? "EPSG:3003" : "EPSG:3004");
  function daWgs(sis, la, lo) { const P = p4(); return P ? P(sis, [lo, la]) : null; } // → [est, nord]
  function aWgs(sis, e, n) { const P = p4(); if (!P) return null; const r = P(sis).inverse([e, n]); return [r[1], r[0]]; } // → [la, lo]
  function mgrs(la, lo) {
    const zona = Math.floor((lo + 180) / 6) + 1, P = p4(); if (!P || la < -80 || la > 84) return ""; const def = `+proj=utm +zone=${zona} ${la < 0 ? "+south " : ""}+ellps=WGS84 +units=m +no_defs`, [e, n] = P("EPSG:4326", def, [lo, la]);
    const banda = "CDEFGHJKLMNPQRSTUVWXX"[Math.floor((la + 80) / 8)], col = "ABCDEFGHJKLMNPQRSTUVWXYZ"[((zona - 1) % 3) * 8 + Math.floor(e / 100000) - 1], righe = "ABCDEFGHJKLMNPQRSTUV", riga = righe[(Math.floor(n / 100000) + (zona % 2 ? 0 : 5)) % 20];
    return `${zona}${banda} ${col}${riga} ${String(Math.floor(e % 100000)).padStart(5, "0")} ${String(Math.floor(n % 100000)).padStart(5, "0")}`;
  }
  function coordGeometra() {
    const c = centro(), P = p4(); if (!c || !P) { scheda("Coordinate da geometra", `<p>La conversione non è ancora pronta: riapri la mappa e riprova.</p>`); return; }
    const gb = gbDa(c[1]), r = (s) => daWgs(s, c[0], c[1]), tab = (SISTEMI.filter(([s]) => s === gb || /258|230/.test(s))).map(([s, n]) => { const v = r(s); return `<div class="mu-r"><span>${esc(n)}</span><b>E ${esc(it(v[0], 1))} · N ${esc(it(v[1], 1))}</b></div>`; }).join("");
    const o = scheda("Coordinate da geometra", `<p class="ass-nota">Centro della mappa: ${esc(c[0].toFixed(6))}, ${esc(c[1].toFixed(6))}</p>${tab}<div class="mu-r"><span>MGRS</span><b>${esc(mgrs(c[0], c[1]))}</b></div>
      <p class="ass-nota">Gauss-Boaga (Roma40) ed ED50 sono calcolati con una trasformazione media: l'errore può essere di qualche metro. Per un rilievo ufficiale servono le griglie dell'IGM.</p>
      <div class="mu-g"><b>Vai a un punto in questo sistema</b><div class="mu-r"><select class="ass-in" data-mc-s aria-label="Sistema di coordinate">${SISTEMI.map(([s, n]) => `<option value="${s}"${s === gb ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></div><div class="mu-r"><input class="ass-in" inputmode="decimal" data-mc-e placeholder="Est" aria-label="Est"><input class="ass-in" inputmode="decimal" data-mc-n placeholder="Nord" aria-label="Nord"><button class="mini ass-si" data-mc-vai>Vai</button></div><p class="ass-nota" data-mc-m></p></div>`);
    o.addEventListener("click", (e) => { if (!e.target.closest("[data-mc-vai]")) return; const E = parseFloat(o.querySelector("[data-mc-e]").value.replace(",", ".")), N = parseFloat(o.querySelector("[data-mc-n]").value.replace(",", ".")), m = o.querySelector("[data-mc-m]");
      if (!Number.isFinite(E) || !Number.isFinite(N)) { m.textContent = "Scrivi Est e Nord (numeri)."; return; } const v = aWgs(o.querySelector("[data-mc-s]").value, E, N); if (!v || Math.abs(v[0]) > 90) { m.textContent = "Coordinate fuori zona."; return; }
      const a = api(); if (a && a.vola) a.vola(v[0], v[1], 18); m.textContent = `Fatto: ${v[0].toFixed(6)}, ${v[1].toFixed(6)}.`; });
  }

  // ---------- ✏️ disegna (strumenti di OpenLayers: Draw, Modify, Snap) ----------
  let D = null; // { src, lay, draw, mod, snap, tipo }
  const salvati = () => J("mappa_disegni", []);
  const gj = () => new ol.format.GeoJSON();
  const stileD = () => new ol.style.Style({ stroke: new ol.style.Stroke({ color: acc(), width: 3 }), fill: new ol.style.Fill({ color: acc() + "26" }), image: new ol.style.Circle({ radius: 6, fill: new ol.style.Fill({ color: acc() }), stroke: new ol.style.Stroke({ color: "#0b1220", width: 2 }) }) });
  function iniziaD() {
    const a = api(), m = a && a.map && a.map(); if (!m || !window.ol) return false;
    if (D && m.getLayers().getArray().includes(D.lay)) return true;
    const src = new ol.source.Vector(); try { src.addFeatures(gj().readFeatures({ type: "FeatureCollection", features: salvati() }, { dataProjection: "EPSG:4326", featureProjection: "EPSG:3857" })); } catch (e) { /* vuoto */ }
    const lay = new ol.layer.Vector({ source: src, zIndex: 11, style: stileD }); m.addLayer(lay); D = { src, lay, draw: null, mod: null, snap: null, tipo: "" }; src.on("changefeature", salvaD); src.on("addfeature", salvaD); src.on("removefeature", salvaD); return true;
  }
  // forme arrivate da un altro strumento (v461: le due parti di «Dividi la particella»); pts = [[lat, lon], …]
  function aggiungi(pts, prop) { if (!iniziaD()) return false; const f = new ol.Feature(api().G.poligono(pts)); f.setProperties(prop || {}); D.src.addFeature(f); return true; }
  function salvaD() { if (!D) return; try { W("mappa_disegni", gj().writeFeaturesObject(D.src.getFeatures(), { dataProjection: "EPSG:4326", featureProjection: "EPSG:3857" }).features); } catch (e) { /* niente */ } }
  function fermaD() { const a = api(), m = a && a.map && a.map(); if (!m || !D) return; [D.draw, D.mod, D.snap].forEach((i) => { if (i) m.removeInteraction(i); }); D.draw = D.mod = D.snap = null; D.tipo = ""; const b = $("#md-bar"); if (b) b.remove(); misuraD(); }
  const attivo = () => !!(D && (D.draw || D.mod));
  function misuraD(f) {
    const t = $("#md-info"); if (!t) return; const g = f && f.getGeometry(); if (!g) { t.textContent = ""; return; }
    const tp = g.getType(); let s = "";
    try { if (tp === "Polygon" || tp === "Circle") { const gg = tp === "Circle" ? ol.geom.Polygon.fromCircle(g, 64) : g; s = `${it(ol.sphere.getArea(gg, { projection: "EPSG:3857" }), 0)} m²`; } else if (tp === "LineString") s = `${it(ol.sphere.getLength(g, { projection: "EPSG:3857" }), 1)} m`; } catch (e) { /* senza misura */ }
    t.textContent = s;
  }
  function modoD(tipo) {
    const a = api(), m = a.map(); [D.draw, D.mod, D.snap].forEach((i) => { if (i) m.removeInteraction(i); }); D.draw = D.mod = D.snap = null; D.tipo = tipo;
    if (tipo === "modifica") { D.mod = new ol.interaction.Modify({ source: D.src }); D.mod.on("modifyend", (e) => misuraD(e.features.item(0))); m.addInteraction(D.mod); }
    else { const o = { source: D.src, type: { poligono: "Polygon", linea: "LineString", punto: "Point", cerchio: "Circle", rettangolo: "Circle", mano: "LineString" }[tipo], freehand: tipo === "mano" }; if (tipo === "rettangolo") o.geometryFunction = ol.interaction.Draw.createBox(); D.draw = new ol.interaction.Draw(o); D.draw.on("drawend", (e) => { setTimeout(() => misuraD(e.feature), 0); }); m.addInteraction(D.draw); }
    D.snap = new ol.interaction.Snap({ source: D.src }); m.addInteraction(D.snap);
    document.querySelectorAll("#md-bar [data-md-t]").forEach((b) => { b.classList.toggle("on", b.dataset.mdT === tipo); b.setAttribute("aria-pressed", b.dataset.mdT === tipo); });
  }
  function disegna() {
    if (!iniziaD()) return; if ($("#md-bar")) { fermaD(); return; }
    const b = document.createElement("div"); b.id = "md-bar"; b.className = "md-bar"; b.setAttribute("role", "toolbar"); b.setAttribute("aria-label", "Disegno");
    b.innerHTML = `<div class="md-r">${[["poligono", "Area"], ["linea", "Linea"], ["rettangolo", "Rettangolo"], ["cerchio", "Cerchio"], ["mano", "A mano"], ["punto", "Punto"], ["modifica", "Modifica"]].map(([k, n]) => `<button class="chip" data-md-t="${k}" aria-pressed="false">${n}</button>`).join("")}</div><div class="md-r"><b id="md-info" aria-live="polite"></b><button class="chip" data-md-undo>Annulla l'ultimo</button><button class="chip" data-md-exp>Manda</button><button class="chip" data-md-pul>Pulisci</button><button class="chip" data-md-fine>Fine</button></div>`;
    const sh = $("#mappa-sheet"); (sh || document.body).appendChild(b); modoD("poligono");
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest && e.target.closest("#md-bar [data-md-t],#md-bar [data-md-undo],#md-bar [data-md-exp],#md-bar [data-md-pul],#md-bar [data-md-fine]"); if (!b || !D) return;
    if (b.dataset.mdT) return modoD(b.dataset.mdT);
    if ("mdFine" in b.dataset) return fermaD();
    if ("mdUndo" in b.dataset) { if (D.draw && D.draw.getOverlay && D.draw.getOverlay().getSource().getFeatures().length) { D.draw.removeLastPoint(); return; } const F = D.src.getFeatures(); if (F.length) { D.src.removeFeature(F[F.length - 1]); misuraD(); } return; }
    if ("mdPul" in b.dataset) { const F = D.src.getFeatures(); if (!F.length) return; if (!window.Popup || await window.Popup.conferma({ titolo: "Pulire il disegno?", testo: "Le forme finiscono in «Tolti»: le rimetti quando vuoi.", ok: "Sì, pulisci" })) { const T = J("mappa_disegni_tolti", []); T.push({ id: ID(), d: Date.now(), fs: salvati() }); W("mappa_disegni_tolti", T); D.src.clear(); misuraD(); } return; }
    if ("mdExp" in b.dataset) { const F = D.src.getFeatures(); if (!F.length) return; const txt = JSON.stringify(gj().writeFeaturesObject(F, { dataProjection: "EPSG:4326", featureProjection: "EPSG:3857" })), f = new File([txt], "disegno.geojson", { type: "application/geo+json" }); try { if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: "Disegno" }); else { const u = URL.createObjectURL(f), a2 = document.createElement("a"); a2.href = u; a2.download = f.name; a2.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); } } catch (er) { /* annullato */ } }
  }, true);
  const tolte = () => J("mappa_disegni_tolti", []).map((t) => ({ id: "md:" + t.id, gruppo: "Disegni della mappa tolti", nome: `Disegno del ${new Date(t.d).toLocaleDateString("it-IT")} (${(t.fs || []).length} forme)`, nota: "disegno sulla mappa", ico: "✏️", rimetti: () => { W("mappa_disegni_tolti", J("mappa_disegni_tolti", []).filter((x) => x.id !== t.id)); W("mappa_disegni", [...salvati(), ...(t.fs || [])]); if (D && D.src) { try { D.src.addFeatures(gj().readFeatures({ type: "FeatureCollection", features: t.fs || [] }, { dataProjection: "EPSG:4326", featureProjection: "EPSG:3857" })); } catch (er) { /* niente */ } } } }));

  // ---------- 🚗 portami lì ----------
  async function portami(la, lo) {
    const c = centro(); if (la == null) { if (!c) return; la = c[0]; lo = c[1]; }
    const P = window.Popup; const url = { google: `https://www.google.com/maps/dir/?api=1&destination=${la},${lo}&travelmode=driving`, waze: `https://waze.com/ul?ll=${la},${lo}&navigate=yes`, piedi: `https://www.google.com/maps/dir/?api=1&destination=${la},${lo}&travelmode=walking` };
    const s = P ? await P.scelta({ titolo: "Portami lì", voci: [{ id: "google", nome: "Google Maps", nota: "in auto" }, { id: "waze", nome: "Waze", nota: "in auto" }, { id: "piedi", nome: "A piedi", nota: "Google Maps" }] }) : "google"; if (s && url[s]) window.open(url[s], "_blank", "noopener");
  }
  window.MappaCatasto = { scarica, riferimento, coordGeometra, disegna, aggiungi, portami, decodifica, riga, mgrs, daWgs, aWgs, attivo, fermaD, tolte, chiudi, ATTREZZI: [["scarica", "Scarica le particelle", "quelle che vedi, in GeoJSON, KML o CSV"], ["riferimento", "Riferimento catastale", "il codice nazionale letto in chiaro"], ["coordGeometra", "Coordinate da geometra", "Gauss-Boaga, UTM ETRF89/ED50, MGRS"], ["disegna", "Disegna", "aree, linee, cerchi, rettangoli, a mano, con punti trascinabili"], ["portami", "Portami lì", "navigazione in auto o a piedi verso il centro"]] };
})();
