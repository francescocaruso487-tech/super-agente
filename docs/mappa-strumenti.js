/* 🧰 Strumenti da professionista (v416, approvati da Francesco 18/12): raggio da un punto, distanza e direzione, percorso del sole, nota vocale sul punto, traccia GPS salvata.
   Tutto gratuito, calcolato sul telefono; niente dati dei clienti all'esterno. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* memoria piena */ } };
  const api = () => window.MappaStrati || null;
  const ID = () => Math.random().toString(36).slice(2, 9);
  const it = (n, d = 1) => (Number.isFinite(n) ? n.toLocaleString("it-IT", { maximumFractionDigits: d }) : "–");
  const R = 6371008.8, rad = (g) => g * Math.PI / 180, deg = (r) => r * 180 / Math.PI;
  function dist(a, b) { const dLa = rad(b[0] - a[0]), dLo = rad(b[1] - a[1]), h = Math.sin(dLa / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
  function rilev(a, b) { const y = Math.sin(rad(b[1] - a[1])) * Math.cos(rad(b[0])), x = Math.cos(rad(a[0])) * Math.sin(rad(b[0])) - Math.sin(rad(a[0])) * Math.cos(rad(b[0])) * Math.cos(rad(b[1] - a[1])); return (deg(Math.atan2(y, x)) + 360) % 360; }
  const CARD = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"], punto = (g) => CARD[Math.round(g / 45) % 8];
  function destinazione(c, d, br) { const dr = d / R, la1 = rad(c[0]), lo1 = rad(c[1]), b = rad(br), la2 = Math.asin(Math.sin(la1) * Math.cos(dr) + Math.cos(la1) * Math.sin(dr) * Math.cos(b)), lo2 = lo1 + Math.atan2(Math.sin(b) * Math.sin(dr) * Math.cos(la1), Math.cos(dr) - Math.sin(la1) * Math.sin(la2)); return [deg(la2), deg(lo2)]; }

  // ---------- scheda centrata ----------
  function scheda(titolo, html) {
    chiudi(); const o = document.createElement("div"); o.id = "ms-ov"; o.className = "mu-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", titolo);
    o.innerHTML = `<div class="mu-box"><div class="mu-top"><b>${esc(titolo)}</b><button class="mini" data-ms-x aria-label="Chiudi">✕</button></div><div>${html}</div></div>`; document.body.appendChild(o); return o;
  }
  function chiudi() { const o = $("#ms-ov"); if (!o) return false; o.remove(); return true; }
  document.addEventListener("click", (e) => { if (e.target.closest && (e.target.closest("[data-ms-x]") || e.target.id === "ms-ov")) chiudi(); }, true);
  const centro = () => { const a = api(); return a && a.G && a.map() ? a.G.centro() : null; };

  // ---------- livello di disegno ----------
  let lay = null;
  function livello() {
    const a = api(), m = a && a.map && a.map(); if (!m || !window.ol) return null;
    if (!lay || !m.getLayers().getArray().includes(lay)) { lay = new ol.layer.Vector({ zIndex: 8, source: new ol.source.Vector() }); m.addLayer(lay); } return lay.getSource();
  }
  const stile = (c) => new ol.style.Style({ stroke: new ol.style.Stroke({ color: c, width: 3 }), fill: new ol.style.Fill({ color: c + "22" }), image: new ol.style.Circle({ radius: 6, fill: new ol.style.Fill({ color: c }) }) });
  function pulisci(tipo) { const s = livello(); if (!s) return; s.getFeatures().filter((f) => f.get("ms") === tipo).forEach((f) => s.removeFeature(f)); }
  const acc = () => J("mappa_acc", "#a3e635");

  // ---------- ⭕ raggio da un punto ----------
  function raggio() {
    const c = centro(); if (!c) return;
    const o = scheda("Raggio da un punto", `<p class="ass-nota">Disegna un cerchio attorno al centro della mappa (o al punto dove hai tenuto premuto).</p><div class="mu-r"><input class="ass-in" inputmode="decimal" data-ms-r placeholder="Raggio in metri" aria-label="Raggio in metri" value="${esc(J("mappa_raggio", 50))}"><button class="mini ass-si" data-ms-rok>Disegna</button></div>
      <div class="ass-fr-l" role="group" aria-label="Raggi usuali">${[5, 10, 20, 50, 100, 500].map((m) => `<button class="chip" data-ms-rr="${m}">${m} m</button>`).join("")}</div><div data-ms-ro class="ass-nota"></div><div class="ass-vbtn"><button class="mini" data-ms-rpul>Togli il cerchio</button></div>`);
    o.addEventListener("click", (e) => {
      const rr = e.target.closest("[data-ms-rr]"); if (rr) o.querySelector("[data-ms-r]").value = rr.dataset.msRr;
      if (e.target.closest("[data-ms-rpul]")) { pulisci("raggio"); o.querySelector("[data-ms-ro]").textContent = "Cerchio tolto."; return; }
      if (!e.target.closest("[data-ms-rok]") && !rr) return;
      const r = parseFloat(String(o.querySelector("[data-ms-r]").value).replace(",", ".")); if (!(r > 0 && r <= 100000)) { o.querySelector("[data-ms-ro]").textContent = "Scrivi un raggio in metri (da 1 a 100.000)."; return; }
      W("mappa_raggio", r); const s = livello(), a = api(); if (!s) return; pulisci("raggio");
      const pts = []; for (let b = 0; b < 360; b += 5) pts.push(a.G.da(...destinazione(c, r, b)));
      const f = new ol.Feature(new ol.geom.Polygon([pts])); f.set("ms", "raggio"); f.setStyle(stile(acc())); s.addFeature(f);
      const dentro = J("mappa_luoghi", []).filter((l) => dist(c, [l.la, l.lo]) <= r);
      o.querySelector("[data-ms-ro]").innerHTML = `Area ${esc(it(Math.PI * r * r, 0))} m² · circonferenza ${esc(it(2 * Math.PI * r, 0))} m${dentro.length ? ` · dentro ci sono i tuoi luoghi: ${dentro.map((l) => esc(l.nome)).join(", ")}` : ""}.`;
      if (a.vola) { const z = Math.max(10, Math.min(20, Math.round(17 - Math.log2(r / 50)))); a.vola(c[0], c[1], z); }
    });
  }

  // ---------- 🧭 distanza e direzione ----------
  function direzione() {
    const a = api(), d = a && a.misuraDati ? a.misuraDati() : null;
    if (!d || d.pts.length < 2) { scheda("Distanza e direzione", `<p>Servono almeno due punti. Tocca «Misura» (o tieni premuto sulla mappa e scegli «Misura da qui»), metti due o più punti, poi torna qui.</p>`); return; }
    const righe = []; for (let i = 1; i < d.pts.length; i++) { const x = d.pts[i - 1], y = d.pts[i], g = rilev(x, y); righe.push(`<div class="mu-r"><span>${i} → ${i + 1}</span><b>${esc(it(dist(x, y), 1))} m · ${esc(it(g, 0))}° ${punto(g)}</b></div>`); }
    const tot = d.pts.slice(1).reduce((s, p, i) => s + dist(d.pts[i], p), 0), diretta = dist(d.pts[0], d.pts[d.pts.length - 1]), gt = rilev(d.pts[0], d.pts[d.pts.length - 1]);
    scheda("Distanza e direzione", righe.join("") + `<div class="mu-g"><div class="mu-r"><span>Lunghezza del percorso</span><b>${esc(it(tot, 1))} m</b></div><div class="mu-r"><span>In linea retta dal primo all'ultimo</span><b>${esc(it(diretta, 1))} m · ${esc(it(gt, 0))}° ${punto(gt)}</b></div></div><p class="ass-nota">La direzione è il rilevamento in gradi dal nord (0° = nord, 90° = est).</p>`);
  }

  // ---------- ☀️ percorso del sole ----------
  function sole(la, lo, data) { // posizione del sole (formule NOAA semplificate): altezza e azimut in gradi
    const n = Math.floor((Date.UTC(data.getUTCFullYear(), data.getUTCMonth(), data.getUTCDate()) - Date.UTC(data.getUTCFullYear(), 0, 0)) / 864e5), B = 2 * Math.PI * (n - 81) / 364;
    const dec = rad(23.44 * Math.sin(2 * Math.PI * (284 + n) / 365)), eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
    const min = data.getUTCHours() * 60 + data.getUTCMinutes(), H = rad((min + 4 * lo + eot) / 4 - 180), p = rad(la);
    const alt = Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(H));
    const az = (deg(Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(p) - Math.tan(dec) * Math.cos(p))) + 180) % 360;
    const c0 = (Math.sin(rad(-0.833)) - Math.sin(p) * Math.sin(dec)) / (Math.cos(p) * Math.cos(dec)), H0 = Math.abs(c0) <= 1 ? deg(Math.acos(c0)) : null, mezzo = 720 - 4 * lo - eot;
    return { alt: deg(alt), az, alba: H0 == null ? null : mezzo - 4 * H0, tramonto: H0 == null ? null : mezzo + 4 * H0, mezzo };
  }
  const hm = (minUtc, giorno) => { const d = new Date(Date.UTC(giorno.getUTCFullYear(), giorno.getUTCMonth(), giorno.getUTCDate()) + minUtc * 60000); return d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" }); };
  function soleScheda() {
    const c = centro(); if (!c) return; const oggi = new Date(), anno = oggi.getUTCFullYear();
    const GG = [["Oggi", oggi], ["21 marzo", new Date(Date.UTC(anno, 2, 21, 12))], ["21 giugno", new Date(Date.UTC(anno, 5, 21, 12))], ["21 dicembre", new Date(Date.UTC(anno, 11, 21, 12))]];
    const o = scheda("Percorso del sole", `<div class="ass-fr-l" role="group" aria-label="Giorno">${GG.map(([n], i) => `<button class="chip${i ? "" : " on"}" data-ms-g="${i}">${n}</button>`).join("")}</div><div data-ms-s></div><p class="ass-nota">Calcolo per il punto al centro della mappa. Altezza = quanto è alto il sole sull'orizzonte; direzione in gradi dal nord (90° est, 180° sud, 270° ovest). Indicativo: non sostituisce uno studio dell'ombreggiamento.</p>`);
    const mostra = (i) => {
      const g = GG[i][1], base = Date.UTC(g.getUTCFullYear(), g.getUTCMonth(), g.getUTCDate()), s0 = sole(c[0], c[1], new Date(base + 12 * 3600000)), righe = [];
      for (let h = 6; h <= 20; h++) { const dt = new Date(base + h * 3600000 - 3600000 * (i === 0 ? 0 : 0)); const s = sole(c[0], c[1], dt); if (s.alt > 0) righe.push(`<div class="mu-r"><span>${String(Math.round((h * 60 + 60 + (Math.abs(0))) / 60) % 24).padStart(2, "0")}:00</span><b>${esc(it(s.alt, 0))}° alto · ${esc(it(s.az, 0))}° ${punto(s.az)}</b></div>`); }
      o.querySelector("[data-ms-s]").innerHTML = `<div class="mu-r"><span>Alba</span><b>${s0.alba == null ? "–" : hm(s0.alba, g)}</b></div><div class="mu-r"><span>Tramonto</span><b>${s0.tramonto == null ? "–" : hm(s0.tramonto, g)}</b></div><div class="mu-r"><span>Altezza a mezzogiorno solare</span><b>${esc(it(sole(c[0], c[1], new Date(Date.UTC(g.getUTCFullYear(), g.getUTCMonth(), g.getUTCDate()) + s0.mezzo * 60000)).alt, 0))}°</b></div><div class="mu-g">${righe.join("")}</div>`;
    };
    mostra(0); o.addEventListener("click", (e) => { const b = e.target.closest("[data-ms-g]"); if (!b) return; o.querySelectorAll("[data-ms-g]").forEach((x) => x.classList.toggle("on", x === b)); mostra(+b.dataset.msG); });
  }

  // ---------- 🎙️ nota vocale sul punto ----------
  function notaVoce() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, c = centro(); if (!c) return;
    const o = scheda("Nota vocale sul punto", `<p class="ass-nota">La nota resta legata al centro della mappa (${esc(c[0].toFixed(5))}, ${esc(c[1].toFixed(5))}) e compare tra «I miei luoghi».</p><textarea class="ass-in" data-ms-t rows="4" maxlength="400" aria-label="Testo della nota" placeholder="${SR ? "Tocca «Detta» e parla, oppure scrivi" : "Scrivi la nota"}"></textarea>
      <div class="ass-vbtn">${SR ? `<button class="mini" data-ms-det>🎙️ Detta</button>` : ""}<button class="mini ass-si" data-ms-salva>Salva la nota</button></div><p class="ass-nota" data-ms-m></p>`);
    let rec = null; const m = o.querySelector("[data-ms-m]"), t = o.querySelector("[data-ms-t]");
    o.addEventListener("click", (e) => {
      if (e.target.closest("[data-ms-det]") && SR) {
        if (rec) { rec.stop(); return; } rec = new SR(); rec.lang = "it-IT"; rec.interimResults = false; rec.continuous = false;
        rec.onresult = (ev) => { t.value = (t.value + " " + Array.from(ev.results).map((r) => r[0].transcript).join(" ")).trim(); }; rec.onerror = () => { m.textContent = "Non riesco ad ascoltare: controlla il permesso del microfono."; }; rec.onend = () => { rec = null; m.textContent = ""; };
        try { rec.start(); m.textContent = "Ti ascolto… parla ora."; } catch (er) { rec = null; }
      }
      if (e.target.closest("[data-ms-salva]")) { const x = t.value.trim(); if (!x) { m.textContent = "Scrivi o detta qualcosa prima."; return; }
        const L = J("mappa_luoghi", []); L.push({ id: ID(), nome: x.slice(0, 40), testo: x, cartella: "Note a voce", colore: "#facc15", la: +c[0].toFixed(6), lo: +c[1].toFixed(6) }); W("mappa_luoghi", L); if (window.MappaMia) window.MappaMia.disegnaLuoghi(); m.textContent = "Nota salvata."; setTimeout(chiudi, 600); }
    });
  }

  // ---------- 👣 traccia GPS ----------
  let reg = null;
  const tracce = () => J("mappa_tracce", []);
  function disegnaTraccia(pts, tipo = "traccia") {
    const s = livello(), a = api(); if (!s || pts.length < 2) return; pulisci(tipo);
    const f = new ol.Feature(new ol.geom.LineString(pts.map((p) => a.G.da(p[0], p[1])))); f.set("ms", tipo); f.setStyle(stile(acc())); s.addFeature(f);
  }
  function gpx(t) { return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Super Agente" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${esc(t.nome)}</name><trkseg>${t.pts.map((p) => `<trkpt lat="${p[0]}" lon="${p[1]}"/>`).join("")}</trkseg></trk></gpx>`; }
  function traccia() {
    const L = tracce(), att = !!reg;
    const o = scheda("Traccia GPS", `<p class="ass-nota">Registra il percorso che fai con il telefono (serve il GPS acceso e la mappa aperta).</p><div class="ass-vbtn"><button class="mini ass-si" data-ms-rec>${att ? "Ferma e salva" : "Inizia a registrare"}</button></div><p class="ass-nota" data-ms-m>${att ? `In registrazione: ${reg.pts.length} punti.` : ""}</p>
      <div class="mu-g"><b>Tracce salvate</b>${L.length ? L.map((t) => `<div class="mu-r"><span>${esc(t.nome)}<small class="ass-nota"> · ${esc(it(t.m, 0))} m</small></span><button class="mini" data-ms-ap="${esc(t.id)}">Mostra</button><button class="mini" data-ms-gpx="${esc(t.id)}">GPX</button><button class="mini" data-ms-lev="${esc(t.id)}">Togli</button></div>`).join("") : `<p class="ass-nota">Ancora nessuna.</p>`}</div>`);
    o.addEventListener("click", async (e) => {
      const m = o.querySelector("[data-ms-m]");
      if (e.target.closest("[data-ms-rec]")) {
        if (!reg) { if (!navigator.geolocation) { m.textContent = "Il GPS non è disponibile qui."; return; } reg = { pts: [], id: navigator.geolocation.watchPosition((p) => { reg.pts.push([+p.coords.latitude.toFixed(6), +p.coords.longitude.toFixed(6)]); disegnaTraccia(reg.pts, "rec"); }, () => { m.textContent = "Non riesco a leggere il GPS: controlla il permesso della posizione."; }, { enableHighAccuracy: true, maximumAge: 2000 }) }; traccia(); return; }
        navigator.geolocation.clearWatch(reg.id); const pts = reg.pts; reg = null; pulisci("rec");
        if (pts.length < 2) { traccia(); return; }
        let nome = "Traccia del " + new Date().toLocaleString("it-IT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
        if (window.Popup) nome = (await window.Popup.testo({ titolo: "Nome della traccia", valore: nome, max: 40 })) || nome;
        const mt = pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0), T = tracce(); T.push({ id: ID(), nome, pts, m: mt, d: Date.now() }); W("mappa_tracce", T); disegnaTraccia(pts); traccia();
      }
      const ap = e.target.closest("[data-ms-ap]"); if (ap) { const t = tracce().find((x) => x.id === ap.dataset.msAp); if (t) { disegnaTraccia(t.pts); const a = api(); if (a && a.vola) a.vola(t.pts[0][0], t.pts[0][1], 16); chiudi(); } }
      const g = e.target.closest("[data-ms-gpx]"); if (g) { const t = tracce().find((x) => x.id === g.dataset.msGpx); if (t) { const f = new File([gpx(t)], t.nome.replace(/[^\w-]+/g, "_") + ".gpx", { type: "application/gpx+xml" }); try { if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: t.nome }); else { const u = URL.createObjectURL(f), a2 = document.createElement("a"); a2.href = u; a2.download = f.name; a2.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); } } catch (er) { /* annullato */ } } }
      const lv = e.target.closest("[data-ms-lev]"); if (lv) { const t = tracce().find((x) => x.id === lv.dataset.msLev); if (t && (!window.Popup || await window.Popup.conferma({ titolo: "Togliere la traccia?", testo: t.nome + " finisce in «Tolti»: la rimetti quando vuoi.", ok: "Sì, toglila" }))) { W("mappa_tracce", tracce().filter((x) => x.id !== t.id)); const T = J("mappa_tracce_tolte", []); T.push(t); W("mappa_tracce_tolte", T); traccia(); } }
    });
  }
  const tolte = () => J("mappa_tracce_tolte", []).map((t) => ({ id: "mt:" + t.id, gruppo: "Tracce GPS tolte", nome: t.nome, nota: it(t.m, 0) + " m", ico: "👣", rimetti: () => { W("mappa_tracce_tolte", J("mappa_tracce_tolte", []).filter((x) => x.id !== t.id)); const T = tracce(); T.push(t); W("mappa_tracce", T); } }));
  window.MappaStrumenti = { raggio, direzione, sole: soleScheda, notaVoce, traccia, calcolaSole: sole, dist, rilev, destinazione, chiudi, tolte, ATTREZZI: [["raggio", "Raggio da un punto", "cerchio di 5, 10, 50 m… attorno al centro"], ["direzione", "Distanza e direzione", "metri e gradi tra i punti della misura"], ["sole", "Percorso del sole", "alba, tramonto, altezza e direzione per ora"], ["notaVoce", "Nota vocale sul punto", "detti una nota legata al luogo"], ["traccia", "Traccia GPS", "registra il percorso e salvalo (GPX)"]] };
})();
