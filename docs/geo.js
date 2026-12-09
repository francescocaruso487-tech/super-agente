// 🧭 MOTORE DELLE MAPPE (v216, idee 1, 2, 8, 9, 17, 19, 20, 21, 24 di Francesco): il «QGIS dello studio» che lavora da solo.
// Dato un punto (o una particella), interroga INSIEME i portali pubblici gratuiti e restituisce la «scheda del luogo»:
// ogni riga ha il dato, la fonte, il link e un esito (sì / no / da verificare / info / non risponde). I tecnici la leggono
// prima di rispondere, i moduli la usano per i segnaposto {{LUOGO.*}}, il quadro dei vincoli si compila da qui.
// Portali: Regione Campania (vincolo idrogeologico, Natura 2000, parchi, reticolo idrografico, strumento urbanistico, uso del suolo),
// ISPRA (frane e alluvioni), INGV (pericolosità sismica), Protezione Civile e DPR 412/93 (zona sismica e climatica del Comune),
// Open-Meteo (quota), OpenStreetMap/Overpass (fiumi, cimiteri, ferrovie, strade, elettrodotti, boschi).
// Quali portali il telefono può chiamare direttamente e quali passano dal ponte Cloudflare lo dice docs/data/portali.json
// (bot «Portali delle mappe», ogni lunedì). Tutto è INDICATIVO: fanno fede atti, certificati e il CDU del Comune.
(() => {
  "use strict";
  const REG = "https://geomaps.regione.campania.it/server/rest/services/SIT/Cartografia_Tematica/MapServer";
  const ISPRA = "https://sinacloud.isprambiente.it/arcgisina/rest/services/";
  const FRANE = ISPRA + "PAI_Frane/Aree_pericolosita_frana_PAI/MapServer", ALLUV = ISPRA + "Alluvioni/Aree_pericolosita_idraulica_/MapServer";
  const INGV = "https://carto.cs.ingv.it/arcgis/rest/services/ARCH/ARCH_THIS_IT_RIS/MapServer/1";
  const QUOTA = "https://api.open-meteo.com/v1/elevation";
  const PVGIS = "https://re.jrc.ec.europa.eu/api/v5_3/PVcalc";
  const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
  const SITAP = "https://sitap.cultura.gov.it/";
  // piani comunali conosciuti (idea 23): si allunga Comune per Comune, partendo da Caserta
  const PIANI = {
    "caserta|CE": { v: "PRG vigente (il PUC è in preparazione): zona e indici nelle Norme tecniche di attuazione del PRG; per la zona esatta fa fede il CDU", f: "Comune di Caserta – SIT, NTA del PRG", link: "https://sit.comune.caserta.it/documenti/435/nta.pdf" },
  };
  const VERSIONE = 1; // se cambiano le regole, le schede salvate si rifanno
  let portali = null, zone = null;
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const fmt = (n, d = 0) => Number(n).toLocaleString("it-IT", { maximumFractionDigits: d });
  const ponte = () => { try { let u = String(JSON.parse(localStorage.getItem("ass_ponte") || '""') || "").trim().replace(/\/+$/, ""); if (u && !/^https?:\/\//i.test(u)) u = "https://" + u; return u; } catch (e) { return ""; } };

  async function caricaPortali() {
    if (portali) return portali;
    try { const r = await fetch("data/portali.json", { cache: "no-cache" }); portali = r.ok ? await r.json() : {}; } catch (e) { portali = {}; }
    return portali;
  }
  async function caricaZone() {
    if (zone) return zone;
    try { const r = await fetch("data/zone_comuni.json"); zone = r.ok ? await r.json() : { z: {} }; } catch (e) { zone = { z: {} }; }
    return zone;
  }
  // il telefono chiama diretto i portali che lo permettono (CORS); gli altri passano dal ponte /geo, se c'è
  const SENZA_CORS = /sinacloud\.isprambiente\.it|api\.open-meteo\.com|overpass|re\.jrc\.ec\.europa\.eu|sitap\.|ec\.europa\.eu\/taxation_customs\/vies/; // v227: + VIES
  async function chiama(url, opz = {}) {
    const P = await caricaPortali(), host = new URL(url).hostname;
    const noto = (P.portali || []).find((x) => x.url && new URL(x.url).hostname === host);
    const diretto = noto ? !!noto.cors : !SENZA_CORS.test(url);
    const prova = async (u, o) => { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), opz.ms || 20000); try { const r = await fetch(u, { ...o, signal: ctl.signal }); if (!r.ok) throw new Error("HTTP " + r.status); return opz.testo ? await r.text() : await r.json(); } finally { clearTimeout(t); } };
    const o = opz.corpo ? { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: opz.corpo } : {};
    if (diretto) { try { return await prova(url, o); } catch (e) { if (!ponte()) throw e; } }
    const pt = ponte(); if (!pt) throw Object.assign(new Error("serve il ponte Cloudflare"), { ponte: true });
    return prova(pt + "/geo?u=" + encodeURIComponent(url), o);
  }
  const identify = (base, la, lo, tol = 2) => `${base}/identify?f=json&geometry=${lo},${la}&geometryType=esriGeometryPoint&sr=4326&layers=all&tolerance=${tol}&returnGeometry=false&mapExtent=${lo - 0.005},${la - 0.005},${lo + 0.005},${la + 0.005}&imageDisplay=400,400,96`;

  // ---------- coordinate: WGS84 → UTM fuso 33 (ETRF2000/RDN2008 coincide al metro con WGS84) ----------
  function utm(la, lo, fuso = 33) {
    const a = 6378137, f = 1 / 298.257223563, k0 = 0.9996, e2 = f * (2 - f), ep2 = e2 / (1 - e2), r = Math.PI / 180;
    const L = la * r, l0 = ((fuso - 1) * 6 - 180 + 3) * r, N = a / Math.sqrt(1 - e2 * Math.sin(L) ** 2), T = Math.tan(L) ** 2, C = ep2 * Math.cos(L) ** 2, A = Math.cos(L) * (lo * r - l0);
    const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * L - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * L) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * L) - (35 * e2 ** 3 / 3072) * Math.sin(6 * L));
    const E = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T ** 2 + 72 * C - 58 * ep2) * A ** 5 / 120) + 500000;
    const Nn = k0 * (M + N * Math.tan(L) * (A ** 2 / 2 + (5 - T + 9 * C + 4 * C ** 2) * A ** 4 / 24 + (61 - 58 * T + T ** 2 + 600 * C - 330 * ep2) * A ** 6 / 720));
    return { E: Math.round(E * 100) / 100, N: Math.round(Nn * 100) / 100, fuso };
  }
  // distanza in metri da un punto a una linea o a un poligono (0 se dentro)
  const metri = (la0) => ({ kx: 111320 * Math.cos((la0 * Math.PI) / 180), ky: 110540 });
  function dentro(pt, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [yi, xi] = poly[i], [yj, xj] = poly[j]; if ((yi > pt[0]) !== (yj > pt[0]) && pt[1] < ((xj - xi) * (pt[0] - yi)) / (yj - yi) + xi) c = !c; } return c; }
  function distanza(la, lo, pts, chiuso) {
    if (!pts || !pts.length) return Infinity; const { kx, ky } = metri(la);
    if (chiuso && pts.length > 2 && dentro([la, lo], pts)) return 0;
    let m = Infinity;
    for (let i = 0; i < pts.length - 1 || (i === 0 && pts.length === 1); i++) {
      const a = pts[i], b = pts[i + 1] || a, ax = (a[1] - lo) * kx, ay = (a[0] - la) * ky, bx = (b[1] - lo) * kx, by = (b[0] - la) * ky;
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
      m = Math.min(m, Math.hypot(ax + t * dx, ay + t * dy));
    }
    return m;
  }

  // ---------- le fonti ----------
  // Regione Campania: un solo «identify» su tutti gli strati tematici, poi si leggono quelli utili
  async function regione(la, lo) {
    const j = await chiama(identify(REG, la, lo, 3)), R = (j && j.results) || [], out = [];
    const di = (n) => R.filter((x) => norm(x.layerName).includes(n));
    const link = "https://sit.regione.campania.it/servizi-wms", fonte = "Regione Campania – SIT, cartografia tematica";
    const vi = di("vincolo idrogeologico");
    out.push({ g: "vincoli", k: "Vincolo idrogeologico (R.D. 3267/1923)", v: vi.length ? "Sì: serve il nulla osta/autorizzazione per movimenti di terra" : "No, secondo la carta regionale", esito: vi.length ? "si" : "no", fonte, link });
    const n2 = di("natura 2000");
    out.push({ g: "vincoli", k: "Rete Natura 2000 (SIC/ZSC/ZPS)", v: n2.length ? n2.map((x) => `${x.attributes.denominazi || x.value} (${x.attributes.codice || ""})`).join("; ") + ": serve la Valutazione di incidenza (DPR 357/1997 art. 5)" : "No", esito: n2.length ? "si" : "no", fonte, link });
    const pa = [...di("parchi nazionali"), ...di("parchi e riserve")];
    out.push({ g: "vincoli", k: "Parco o riserva naturale", v: pa.length ? pa.map((x) => x.attributes.nome_parco || x.value).join("; ") + ": nulla osta dell'Ente Parco (L. 394/1991 art. 13) e vincolo paesaggistico (D.Lgs. 42/2004 art. 142 lett. f)" : "No", esito: pa.length ? "si" : "no", fonte, link });
    const su = di("strumentazione urbanistica");
    if (su.length) { const a = su[0].attributes || {}, t = Object.entries(a).filter(([k, v]) => v && !/^(objectid|shape|gid|fid)/i.test(k) && !/shape_/i.test(k) && String(v).length < 120).map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`).join(" · ");
      out.push({ g: "urbanistica", k: "Strumento urbanistico del Comune (carta regionale)", v: t || su[0].value, esito: "info", fonte, link }); }
    const cu = di("uso agricolo");
    if (cu.length) { const a = cu[0].attributes || {}; out.push({ g: "territorio", k: "Uso del suolo (CUAS)", v: a.des_classe || a.legenda || cu[0].value, esito: "info", fonte, link }); }
    const ca = [...di("aree carsiche"), ...di("cavita"), ...di("grotte")];
    if (ca.length) out.push({ g: "territorio", k: "Aree carsiche, cavità o grotte", v: ca.map((x) => x.layerName + (x.value ? ": " + x.value : "")).join("; ") + " — serve attenzione nella relazione geologica", esito: "verifica", fonte, link });
    const asl = di("asl"); if (asl.length) out.push({ g: "territorio", k: "ASL competente", v: asl[0].value, esito: "info", fonte, link });
    return out;
  }
  async function rischio(la, lo) {
    const [fr, al] = await Promise.all([chiama(identify(FRANE, la, lo, 1)).catch((e) => ({ err: e })), chiama(identify(ALLUV, la, lo, 1)).catch((e) => ({ err: e }))]);
    const out = [], fonte = "ISPRA – IdroGEO, mosaicatura nazionale dei PAI", link = "https://idrogeo.isprambiente.it/app/";
    if (fr.err) out.push({ g: "rischi", k: "Pericolosità da frana (PAI)", v: "Il servizio non risponde ora", esito: "errore", fonte, link, errore: fr.err.ponte ? "ponte" : "rete" });
    else { const f = (fr.results || []).map((x) => (x.attributes || {}).per_fr_ita || x.value).filter(Boolean); out.push({ g: "rischi", k: "Pericolosità da frana (PAI)", v: f[0] ? f[0] + ": verifica le norme del PAI dell'Autorità di bacino (studio di compatibilità)" : "Nessuna area perimetrata", esito: f[0] ? (/P3|P4|elevat/i.test(f[0]) ? "si" : "verifica") : "no", fonte, link }); }
    if (al.err) out.push({ g: "rischi", k: "Pericolosità da alluvione", v: "Il servizio non risponde ora", esito: "errore", fonte, link, errore: al.err.ponte ? "ponte" : "rete" });
    else { const a = (al.results || []).sort((x, y) => x.layerId - y.layerId).map((x) => x.layerName).filter(Boolean); out.push({ g: "rischi", k: "Pericolosità da alluvione", v: a[0] ? a[0] + ": verifica le norme del PGRA/PAI" : "Nessuna area perimetrata", esito: a[0] ? (/P3|elevat/i.test(a[0]) ? "si" : "verifica") : "no", fonte, link }); }
    return out;
  }
  async function sismica(la, lo, comune, sigla) {
    const out = [], Z = await caricaZone(), k = norm(comune) + "|" + String(sigla || "").toUpperCase();
    let z = comune ? Z.z[k] : null; if (!z && comune) { const kk = Object.keys(Z.z).find((x) => x.startsWith(norm(comune) + "|")); z = kk ? Z.z[kk] : null; }
    if (z && z.s) out.push({ g: "sismica", k: "Zona sismica del Comune", v: "Zona " + z.s, esito: "info", fonte: "Protezione Civile – classificazione sismica dei Comuni (CC BY 4.0)", link: "https://rischi.protezionecivile.gov.it/it/sismico/attivita/classificazione-sismica/" });
    try {
      const j = await chiama(`${INGV}/query?f=json&geometry=${lo},${la}&geometryType=esriGeometryPoint&inSR=4326&distance=6000&units=esriSRUnit_Meter&outFields=ag,lat,lon&returnGeometry=false`);
      const F = ((j && j.features) || []).map((x) => x.attributes).filter((a) => a && a.ag != null).sort((a, b) => Math.hypot(a.lat - la, a.lon - lo) - Math.hypot(b.lat - la, b.lon - lo));
      if (F[0]) { const ag = F[0].ag, zi = ag > 0.25 ? 1 : ag > 0.15 ? 2 : ag > 0.05 ? 3 : 4;
        out.push({ g: "sismica", k: "Accelerazione di riferimento ag (INGV, 10% in 50 anni)", v: `${fmt(ag, 3)} g → corrisponde alla zona ${zi} (OPCM 3519/2006)`, esito: "info", fonte: "INGV – mappa di pericolosità sismica MPS04", link: "https://esse1-gis.mi.ingv.it/" });
        if (z && z.s && String(zi) !== String(z.s).replace(/\D.*/, "")) out.push({ g: "sismica", k: "Controllo tra fonti", v: `La zona del Comune (${z.s}) e quella dal valore INGV (${zi}) non coincidono: per i progetti valgono le NTC 2018 (azione sismica dal punto) e per le procedure la zona del Comune.`, esito: "verifica", fonte: "Confronto automatico", link: "" }); }
    } catch (e) { out.push({ g: "sismica", k: "Accelerazione di riferimento ag (INGV)", v: "Il servizio non risponde ora", esito: "errore", fonte: "INGV", link: "" }); }
    if (z && z.c) out.push({ g: "energia", k: "Zona climatica e gradi giorno", v: `Zona ${z.c}${z.gg ? " · " + z.gg + " gradi giorno" : ""}${z.alt ? " · quota della casa comunale " + z.alt + " m" : ""}`, esito: "info", fonte: "DPR 412/1993, allegato A", link: "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1993-08-26;412" });
    return out;
  }
  async function quota(la, lo) {
    try { const j = await chiama(`${QUOTA}?latitude=${la}&longitude=${lo}`); const q = ((j && j.elevation) || [])[0];
      return q == null ? [] : [{ g: "punto", k: "Quota sul mare", v: `circa ${fmt(q)} m (modello del terreno Copernicus, ±5 m)`, esito: "info", fonte: "Open-Meteo – Copernicus DEM", link: "https://open-meteo.com/en/docs/elevation-api", q }]; }
    catch (e) { return [{ g: "punto", k: "Quota sul mare", v: "Il servizio non risponde ora", esito: "errore", fonte: "Open-Meteo", link: "" }]; }
  }
  // OpenStreetMap: cosa c'è intorno, con le fasce di rispetto di legge (indicative: dipendono da classificazioni e centro abitato)
  async function intorno(la, lo) {
    const q = `[out:json][timeout:25];(way(around:600,${la},${lo})["waterway"~"^(river|stream|canal)$"];way(around:400,${la},${lo})["landuse"="cemetery"];way(around:400,${la},${lo})["amenity"="grave_yard"];way(around:300,${la},${lo})["railway"~"^(rail|light_rail|narrow_gauge)$"];way(around:250,${la},${lo})["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"];way(around:200,${la},${lo})["power"="line"];way(around:150,${la},${lo})["natural"="wood"];way(around:150,${la},${lo})["landuse"="forest"];);out geom tags;`;
    let j = null, ult = null;
    for (const u of OVERPASS) { try { j = await chiama(u, { corpo: "data=" + encodeURIComponent(q), ms: 30000 }); break; } catch (e) { ult = e; } }
    const fonte = "OpenStreetMap (Overpass) – dati liberi ODbL", link = `https://www.openstreetmap.org/?mlat=${la}&mlon=${lo}#map=17/${la}/${lo}`;
    if (!j) return [{ g: "fasce", k: "Fasce di rispetto", v: ult && ult.ponte ? "Serve il ponte Cloudflare per interrogare OpenStreetMap" : "OpenStreetMap non risponde ora: riprova tra poco", esito: "errore", fonte, link }];
    const W = (j.elements || []).filter((e) => e.geometry).map((e) => { const p = e.geometry.map((g) => [g.lat, g.lon]); const t = e.tags || {}; const chiuso = p.length > 3 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]; return { t, d: distanza(la, lo, p, chiuso) }; });
    const min = (f) => W.filter(f).sort((a, b) => a.d - b.d)[0];
    const out = [], m = (x) => `${fmt(x.d)} m`;
    const fi = min((x) => x.t.waterway);
    out.push(fi ? { g: "fasce", k: "Corso d'acqua più vicino", v: `${x2(fi.t.name) || ({ river: "fiume", stream: "torrente/canale", canal: "canale" })[fi.t.waterway]} a ${m(fi)}${fi.d <= 150 ? ". Entro 150 m: possibile vincolo paesaggistico (D.Lgs. 42/2004 art. 142 lett. c) se è nelle acque pubbliche; entro 10 m niente costruzioni (R.D. 523/1904 art. 96)" : ""}`, esito: fi.d <= 150 ? "verifica" : "no", fonte, link }
      : { g: "fasce", k: "Corso d'acqua più vicino", v: "Nessuno entro 600 m sulla mappa", esito: "no", fonte, link });
    const ci = min((x) => x.t.landuse === "cemetery" || x.t.amenity === "grave_yard");
    out.push(ci ? { g: "fasce", k: "Cimitero", v: `a ${m(ci)}${ci.d <= 200 ? ": dentro i 200 m della fascia di rispetto cimiteriale (R.D. 1265/1934 art. 338, riducibile dal Comune fino a 50 m)" : ""}`, esito: ci.d <= 200 ? "si" : "no", fonte, link }
      : { g: "fasce", k: "Cimitero", v: "Nessuno entro 400 m", esito: "no", fonte, link });
    const fe = min((x) => x.t.railway);
    out.push(fe ? { g: "fasce", k: "Ferrovia", v: `a ${m(fe)}${fe.d <= 30 ? ": dentro i 30 m dalla rotaia (DPR 753/1980 art. 49): serve la deroga di RFI" : ""}`, esito: fe.d <= 30 ? "si" : "no", fonte, link }
      : { g: "fasce", k: "Ferrovia", v: "Nessuna entro 300 m", esito: "no", fonte, link });
    const st = min((x) => x.t.highway);
    if (st) { const cl = { motorway: ["autostrada", 60], trunk: ["strada extraurbana principale", 40], primary: ["strada principale", 30], secondary: ["strada secondaria", 30], tertiary: ["strada locale", 20] }[st.t.highway] || ["strada", 20];
      out.push({ g: "fasce", k: "Strada importante più vicina", v: `${x2(st.t.ref || st.t.name) || cl[0]} (${cl[0]}) a ${m(st)}${st.d <= cl[1] ? `: fuori dal centro abitato la fascia di rispetto arriva a ${cl[1]} m (Codice della strada, DPR 495/1992 art. 26); in centro abitato vale il piano del Comune` : ""}`, esito: st.d <= cl[1] ? "verifica" : "no", fonte, link }); }
    const el = min((x) => x.t.power === "line");
    if (el) out.push({ g: "fasce", k: "Elettrodotto", v: `a ${m(el)}${el.t.voltage ? " (" + fmt(+String(el.t.voltage).split(";")[0] / 1000) + " kV)" : ""}${el.d <= 50 ? ": chiedi al gestore la distanza di prima approssimazione (DPA, DM 29/5/2008)" : ""}`, esito: el.d <= 50 ? "verifica" : "no", fonte, link });
    const bo = min((x) => x.t.natural === "wood" || x.t.landuse === "forest");
    if (bo) out.push({ g: "vincoli", k: "Bosco", v: bo.d === 0 ? "Il punto cade in un'area segnata come bosco: possibile vincolo paesaggistico (D.Lgs. 42/2004 art. 142 lett. g)" : `a ${m(bo)}`, esito: bo.d === 0 ? "verifica" : "no", fonte, link });
    return out;
  }
  const x2 = (s) => String(s || "").slice(0, 60);

  // ---------- la scheda del luogo ----------
  async function scheda(punto, opz = {}) {
    const { la, lo } = punto; if (la == null || lo == null) throw new Error("manca il punto");
    const u = utm(la, lo), righe = [
      { g: "punto", k: "Coordinate (WGS84)", v: `${la.toFixed(6)}, ${lo.toFixed(6)}`, esito: "info", fonte: "GPS o mappa", link: `https://www.google.com/maps?q=${la},${lo}`, privato: true },
      { g: "punto", k: "Coordinate UTM fuso 33 (RDN2008/ETRF2000)", v: `E ${fmt(u.E, 2)} · N ${fmt(u.N, 2)}`, esito: "info", fonte: "Calcolo dell'app (precisione al metro)", link: "", privato: true },
    ];
    if (punto.foglio && punto.particella) righe.push({ g: "catasto", k: "Catasto", v: `${punto.comune || ""} foglio ${punto.foglio} particella ${punto.particella}${punto.superficie ? ` · superficie grafica ≈ ${fmt(punto.superficie)} m²` : ""}`, esito: "info", fonte: "Agenzia delle Entrate – cartografia catastale (CC BY 4.0)", link: "https://geoportale.cartografia.agenziaentrate.gov.it/" });
    if (punto.omi) righe.push({ g: "valori", k: "Zona OMI", v: `${punto.omi.zona} ${punto.omi.nome || ""}${punto.omi.q && punto.omi.q[0] ? ` · ${punto.omi.q[0].tip} ${String(punto.omi.q[0].stato || "").toLowerCase()}: ${punto.omi.q[0].vmin}–${punto.omi.q[0].vmax} €/m²` : ""}`, esito: "info", fonte: "Agenzia delle Entrate – OMI", link: "https://www1.agenziaentrate.gov.it/servizi/geopoi_omi/" });
    const lavori = [regione(la, lo).catch((e) => [{ g: "vincoli", k: "Carte della Regione Campania", v: "Il servizio non risponde ora", esito: "errore", fonte: "Regione Campania", link: "", errore: e.ponte ? "ponte" : "rete" }]),
      rischio(la, lo), sismica(la, lo, punto.comune, punto.sigla), quota(la, lo), opz.senzaIntorno ? Promise.resolve([]) : intorno(la, lo)];
    for (const L of await Promise.all(lavori)) righe.push(...L);
    righe.push({ g: "vincoli", k: "Vincoli paesaggistici e beni culturali (MiC)", v: "Da controllare sul SITAP e su «Vincoli in rete»: il servizio del Ministero non si può interrogare in automatico", esito: "verifica", fonte: "Ministero della Cultura – SITAP", link: SITAP });
    const piano = PIANI[norm(punto.comune) + "|" + String(punto.sigla || "").toUpperCase()];
    if (piano) righe.push({ g: "urbanistica", k: "Piano del Comune", v: piano.v, esito: "verifica", fonte: piano.f, link: piano.link });
    righe.push({ g: "urbanistica", k: "Destinazione urbanistica (zona di PRG/PUC)", v: "Per la zona esatta e i vincoli del piano fa fede il Certificato di destinazione urbanistica (DPR 380/2001 art. 30)", esito: "verifica", fonte: "Comune", link: "" });
    return { v: VERSIONE, d: Date.now(), punto: { la, lo, comune: punto.comune || "", foglio: punto.foglio || "", particella: punto.particella || "" }, righe };
  }
  // quadro dei vincoli (idea 20): una riga per vincolo, con l'esito e la fonte
  const ESITO = { si: "🚩 Presente", no: "✔ Assente", verifica: "🔎 Da verificare", errore: "❔ Non verificato", info: "ℹ Informazione" };
  function quadro(S) { return (S && S.righe ? S.righe : []).filter((r) => ["vincoli", "rischi", "fasce"].includes(r.g)); }
  // testo per i tecnici (idea 9): niente coordinate né dati che identificano il luogo, solo quello che serve a ragionare
  function perIA(S) {
    if (!S || !S.righe) return "";
    const R = S.righe.filter((r) => !r.privato && r.g !== "catasto");
    return `=== DATI DELLA MAPPA (raccolti dall'app il ${new Date(S.d).toLocaleDateString("it-IT")}; indicativi, citali con la fonte) ===\n` + R.map((r, i) => `[M${i + 1}] ${r.k}: ${r.v} — esito: ${ESITO[r.esito] || r.esito} — fonte: ${r.fonte}`).join("\n");
  }
  // segnaposto per i moduli (idea 21)
  function segnaposto(S) {
    const t = (re) => { const r = (S && S.righe || []).find((x) => re.test(x.k)); return r ? r.v : ""; };
    return {
      "LUOGO.COORD": [t(/^Coordinate \(WGS84/), "coordinate del luogo (WGS84)"], "LUOGO.UTM": [t(/UTM/), "coordinate UTM fuso 33"], "LUOGO.QUOTA": [t(/^Quota/), "quota sul mare"],
      "LUOGO.ZONA_SISMICA": [t(/^Zona sismica/), "zona sismica del Comune"], "LUOGO.AG": [t(/^Accelerazione/), "accelerazione di riferimento ag"], "LUOGO.ZONA_CLIMATICA": [t(/^Zona climatica/), "zona climatica e gradi giorno"],
      "LUOGO.FRANE": [t(/frana/), "pericolosità da frana (PAI)"], "LUOGO.ALLUVIONI": [t(/alluvione/), "pericolosità da alluvione"], "LUOGO.IDROGEOLOGICO": [t(/^Vincolo idrogeologico/), "vincolo idrogeologico"],
      "LUOGO.NATURA2000": [t(/Natura 2000/), "Rete Natura 2000"], "LUOGO.URBANISTICA": [t(/^Strumento urbanistico/), "strumento urbanistico del Comune"],
      "LUOGO.VINCOLI": [quadro(S).map((r) => `${r.k}: ${ESITO[r.esito] || ""} ${r.v}`).join("; "), "quadro dei vincoli e delle fasce di rispetto"],
    };
  }
  // scheda veloce al tocco sulla mappa (idea 1): coordinate, quota, zona sismica e climatica
  async function rapido(punto) {
    const u = utm(punto.la, punto.lo), [q, z] = await Promise.all([quota(punto.la, punto.lo), sismica(punto.la, punto.lo, punto.comune, punto.sigla).catch(() => [])]);
    return [{ g: "punto", k: "UTM 33", v: `E ${fmt(u.E)} · N ${fmt(u.N)}`, esito: "info", fonte: "calcolo dell'app" }, ...q, ...z.filter((r) => r.k !== "Controllo tra fonti")];
  }
  const GRUPPI = [["vincoli", "🛡️ Vincoli"], ["rischi", "⚠️ Rischi"], ["fasce", "📏 Fasce di rispetto"], ["urbanistica", "🏛️ Urbanistica"], ["sismica", "🌍 Sismica"], ["energia", "🌡️ Energia"], ["catasto", "📐 Catasto"], ["valori", "🏷️ Valori"], ["territorio", "🌳 Territorio"], ["punto", "📍 Punto"]];
  const ICO = { si: "🚩", no: "✔", verifica: "🔎", errore: "❔", info: "ℹ" };
  // la scheda in HTML, divisa per gruppi; esc arriva da chi la usa
  function html(S, esc, opz = {}) {
    const R = (S && S.righe) || []; if (!R.length) return "";
    return GRUPPI.map(([g, t]) => { const L = R.filter((r) => r.g === g); if (!L.length || (opz.soloVincoli && !["vincoli", "rischi", "fasce"].includes(g))) return "";
      return `<div class="geo-gr"><b>${t}</b>${L.map((r) => `<div class="geo-r es-${r.esito}"><span class="geo-e" title="${esc(ESITO[r.esito] || "")}">${ICO[r.esito] || "•"}</span><span><b>${esc(r.k)}</b><small>${esc(r.v)}${r.fonte ? ` · ${r.link ? `<a href="${esc(r.link)}" target="_blank" rel="noopener">${esc(r.fonte)}</a>` : esc(r.fonte)}` : ""}</small></span></div>`).join("")}</div>`; }).join("")
      + (R.some((r) => r.errore === "ponte") ? `<small class="geo-nota">Alcuni portali si interrogano solo passando dal ponte Cloudflare: collegalo dal pannello 🔑.</small>` : "")
      + `<small class="geo-nota">Dati indicativi raccolti il ${new Date(S.d).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}: fanno fede atti, certificati e il CDU del Comune.</small>`;
  }
  // ⛰️ profilo del terreno lungo una linea (idea 16): 30 punti, quota Copernicus da Open-Meteo
  async function profilo(pts, n = 30) {
    if (!pts || pts.length < 2) throw new Error("servono almeno due punti");
    const seg = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = distanza(pts[i - 1][0], pts[i - 1][1], [pts[i]], false); seg.push(d); tot += d; }
    const C = []; for (let k = 0; k < n; k++) { let x = (tot * k) / (n - 1), i = 0; while (i < seg.length - 1 && x > seg[i]) { x -= seg[i]; i++; } const t = seg[i] ? Math.min(1, x / seg[i]) : 0, a = pts[i], b = pts[i + 1]; C.push({ la: a[0] + (b[0] - a[0]) * t, lo: a[1] + (b[1] - a[1]) * t, x: (tot * k) / (n - 1) }); }
    const j = await chiama(`${QUOTA}?latitude=${C.map((c) => c.la.toFixed(6)).join(",")}&longitude=${C.map((c) => c.lo.toFixed(6)).join(",")}`), Q = (j && j.elevation) || [];
    if (Q.length !== C.length) throw new Error("quote non arrivate");
    C.forEach((c, i) => { c.q = Q[i]; });
    // il modello del terreno ha celle da 90 m: la pendenza si misura solo tra punti lontani almeno 90 m
    let pmax = null; if (tot >= 100) { pmax = 0; for (let i = 0; i < C.length; i++) for (let k = i + 1; k < C.length; k++) if (C[k].x - C[i].x >= 90) { pmax = Math.max(pmax, Math.abs(C[k].q - C[i].q) / (C[k].x - C[i].x)); break; } }
    const qs = C.map((c) => c.q);
    return { C, tot, min: Math.min(...qs), max: Math.max(...qs), disl: C[C.length - 1].q - C[0].q, pmed: tot ? Math.abs(C[C.length - 1].q - C[0].q) / tot : 0, pmax, fonte: "Open-Meteo – Copernicus DEM GLO-90 (celle da 90 m, ±5 m)" };
  }
  // ☀️ sole e fotovoltaico (idea 15): PVGIS della Commissione europea, 1 kWp con inclinazione e orientamento migliori
  async function sole(la, lo) {
    const j = await chiama(`${PVGIS}?lat=${la.toFixed(5)}&lon=${lo.toFixed(5)}&peakpower=1&loss=14&optimalangles=1&outputformat=json`, { ms: 30000 });
    const o = (j && j.outputs) || {}, f = (o.totals || {}).fixed || {}, m = (((j.inputs || {}).mounting_system || {}).fixed) || {};
    if (f.E_y == null) throw new Error("PVGIS non ha risposto");
    return { Ey: f.E_y, Hy: f["H(i)_y"], incl: (m.slope || {}).value, azim: (m.azimuth || {}).value, mesi: ((o.monthly || {}).fixed || []).map((x) => x.E_m), fonte: "Commissione europea – PVGIS 5.3" };
  }
  window.Geo = { profilo, sole, rapido, html, GRUPPI, scheda, quadro, perIA, segnaposto, utm, distanza, chiama, caricaPortali, caricaZone, ESITO, VERSIONE };
})();
