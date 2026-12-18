/* 🧰 Attrezzi della mappa (v410, idee da GPS Fields Area Measure e forMaps): bussola, unità di misura, coordinate, condividi la misura,
   mappa di base «Terreno» e nomi dei luoghi sulla foto aerea. Tutto gratuito e senza chiavi; niente dati dei clienti. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* memoria piena */ } };
  const api = () => window.MappaStrati || null;
  const mappa = () => { const a = api(); return a && a.map ? a.map() : null; };
  const num = (v) => { const n = parseFloat(String(v).replace(",", ".")); return Number.isFinite(n) ? n : NaN; };
  const it = (n, d = 2) => (Number.isFinite(n) ? n.toLocaleString("it-IT", { maximumFractionDigits: d }) : "–");

  // ---------- scheda centrata (id «…-ov»: si chiude anche con Indietro) ----------
  let chiusura = null;
  function scheda(titolo, html, alChiudere) {
    chiudi(); chiusura = alChiudere || null;
    const o = document.createElement("div"); o.id = "ma-ov"; o.className = "mu-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", titolo);
    o.innerHTML = `<div class="mu-box"><div class="mu-top"><b>${esc(titolo)}</b><button class="mini" data-ma-x aria-label="Chiudi">✕</button></div><div data-ma-c>${html}</div></div>`;
    document.body.appendChild(o); return o;
  }
  function chiudi() { const o = $("#ma-ov"); if (!o) return false; o.remove(); if (chiusura) { try { chiusura(); } catch (e) { /* niente */ } chiusura = null; } return true; }
  const dentro = () => $("#ma-ov [data-ma-c]");

  // ---------- 🧭 bussola ----------
  const CARD = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
  const punto = (g) => CARD[Math.round(((g % 360) + 360) % 360 / 45) % 8];
  function bussola() {
    let h = null, ok = false;
    const o = scheda("Bussola", `<div class="ma-bu"><div class="ma-dial" data-ma-dial aria-hidden="true"><i>N</i></div><b class="ma-gr" data-ma-gr>–</b></div>
      <p class="ass-nota" data-ma-n>Tieni il telefono in piano e muovilo a otto: la bussola si calibra.</p>
      <div class="ass-vbtn"><button class="mini ass-si" data-ma-ruota>Ruota la mappa come guardi tu</button> <button class="mini" data-ma-nord>Nord in alto</button></div>`, () => { window.removeEventListener("deviceorientationabsolute", gestore, true); window.removeEventListener("deviceorientation", gestore, true); });
    function gestore(e) {
      let g = null; if (typeof e.webkitCompassHeading === "number") g = e.webkitCompassHeading; else if (e.alpha != null && (e.absolute || e.type === "deviceorientationabsolute")) g = (360 - e.alpha) % 360;
      if (g == null) return; ok = true; h = g;
      const d = o.querySelector("[data-ma-dial]"), t = o.querySelector("[data-ma-gr]"); if (d) d.style.transform = `rotate(${-g}deg)`; if (t) t.textContent = `${Math.round(g)}° ${punto(g)}`;
    }
    window.addEventListener("deviceorientationabsolute", gestore, true); window.addEventListener("deviceorientation", gestore, true);
    setTimeout(() => { if (!ok) { const n = o.querySelector("[data-ma-n]"); if (n) n.textContent = "Il telefono non dà la direzione (o non hai concesso il permesso). La mappa si può comunque ruotare con due dita."; } }, 2500);
    o.addEventListener("click", (e) => {
      if (e.target.closest("[data-ma-ruota]")) { const m = mappa(); if (m && h != null) m.getView().setRotation(-h * Math.PI / 180); }
      if (e.target.closest("[data-ma-nord]")) { const m = mappa(); if (m) m.getView().setRotation(0); }
    });
  }

  // ---------- 📐 unità di misura ----------
  const AREA = [["m²", 1], ["are", 100], ["ettari", 10000], ["km²", 1e6], ["acri", 4046.8564224], ["piedi quadrati", 0.09290304]];
  const LUNG = [["metri", 1], ["chilometri", 1000], ["piedi", 0.3048], ["iarde", 0.9144], ["miglia", 1609.344], ["miglia nautiche", 1852]];
  function unita() {
    const o = scheda("Unità di misura", `<div class="mu-g"><b>Superficie</b><div class="mu-r"><input class="ass-in" inputmode="decimal" data-ma-v="a" placeholder="Valore" aria-label="Valore della superficie"><select class="ass-in" data-ma-u="a" aria-label="Unità della superficie">${AREA.map(([n], i) => `<option value="${i}">${esc(n)}</option>`).join("")}<option value="loc">unità locale (la scrivi tu)</option></select></div>
      <div class="mu-r" data-ma-loc hidden><span>1 unità locale = quanti m²?</span><input class="ass-in" inputmode="decimal" data-ma-lm="1" placeholder="m²" aria-label="Metri quadrati di una unità locale"></div><div data-ma-ra class="ass-nota"></div></div>
      <div class="mu-g"><b>Lunghezza</b><div class="mu-r"><input class="ass-in" inputmode="decimal" data-ma-v="l" placeholder="Valore" aria-label="Valore della lunghezza"><select class="ass-in" data-ma-u="l" aria-label="Unità della lunghezza">${LUNG.map(([n], i) => `<option value="${i}">${esc(n)}</option>`).join("")}</select></div><div data-ma-rl class="ass-nota"></div></div>
      <div class="ass-vbtn"><button class="mini" data-ma-misura>Usa la misura fatta sulla mappa</button></div>
      <p class="ass-nota">Il tomolo, il moggio e la «catena» cambiano da zona a zona: scegli «unità locale» e scrivi tu quanti m² vale dalle tue parti.</p>`);
    const calc = () => {
      const va = num(o.querySelector('[data-ma-v="a"]').value), ua = o.querySelector('[data-ma-u="a"]').value, loc = num(o.querySelector("[data-ma-lm]").value);
      o.querySelector("[data-ma-loc]").hidden = ua !== "loc";
      const m2 = ua === "loc" ? va * loc : va * (AREA[+ua] || [0, 1])[1];
      o.querySelector("[data-ma-ra]").innerHTML = Number.isFinite(m2) ? AREA.map(([n, f]) => `${it(m2 / f, 4)} ${esc(n)}`).join(" · ") + (Number.isFinite(loc) && loc > 0 ? ` · ${it(m2 / loc, 4)} unità locali` : "") : "";
      const vl = num(o.querySelector('[data-ma-v="l"]').value), ul = +o.querySelector('[data-ma-u="l"]').value, ml = vl * LUNG[ul][1];
      o.querySelector("[data-ma-rl]").innerHTML = Number.isFinite(ml) ? LUNG.map(([n, f]) => `${it(ml / f, 4)} ${esc(n)}`).join(" · ") : "";
    };
    o.addEventListener("input", calc); o.addEventListener("change", calc);
    o.addEventListener("click", (e) => { if (!e.target.closest("[data-ma-misura]")) return; const a = api(), d = a && a.misuraDati ? a.misuraDati() : null;
      if (!d || !d.pts.length) { dentro().querySelector("[data-ma-ra]").textContent = "Prima fai una misura con «Misura» e poi torna qui."; return; }
      if (d.area) { o.querySelector('[data-ma-v="a"]').value = String(Math.round(d.area * 100) / 100).replace(".", ","); o.querySelector('[data-ma-u="a"]').value = "0"; }
      o.querySelector('[data-ma-v="l"]').value = String(Math.round((d.per || d.lin) * 100) / 100).replace(".", ","); o.querySelector('[data-ma-u="l"]').value = "0"; calc(); });
  }

  // ---------- 📌 coordinate ----------
  // accetta «41.07, 14.33», «41,07 14,33», «41°04'12"N 14°19'48"E», «41 04 12 N 14 19 48 E»
  function leggiCoordinate(t) {
    t = String(t || "").trim().replace(/[′’']/g, "'").replace(/[″”]/g, '"').replace(/\s+/g, " "); if (!t) return null;
    const dms = [...t.matchAll(/(\d{1,3})\s*(?:°|\s)\s*(\d{1,2})\s*(?:'|\s)\s*(\d{1,2}(?:[.,]\d+)?)?\s*"?\s*([NSEWO])/gi)];
    if (dms.length >= 2) { const v = dms.slice(0, 2).map((m) => { const x = +m[1] + (+m[2]) / 60 + (num(m[3] || "0")) / 3600; return /[SWO]/i.test(m[4]) ? -x : x; }); const [a, b] = /[EWO]/i.test(dms[0][4]) ? [v[1], v[0]] : v; return ok(a, b); }
    const n = t.replace(/(\d),(\d)/g, "$1.$2").match(/-?\d+(?:\.\d+)?/g); if (!n || n.length < 2) return null; return ok(+n[0], +n[1]);
  }
  const ok = (la, lo) => (Math.abs(la) <= 90 && Math.abs(lo) <= 180 ? [la, lo] : null);
  const dms = (v, pos, neg) => { const s = v < 0 ? neg : pos, a = Math.abs(v), g = Math.floor(a), m = Math.floor((a - g) * 60), x = ((a - g) * 60 - m) * 60; return `${g}°${String(m).padStart(2, "0")}'${x.toFixed(1)}"${s}`; };
  function utm(la, lo) { // UTM WGS84 (formule di Krüger, precisione sotto il metro)
    const a = 6378137, f = 1 / 298.257223563, k0 = 0.9996, e2 = f * (2 - f), zona = Math.floor((lo + 180) / 6) + 1, l0 = ((zona - 1) * 6 - 180 + 3) * Math.PI / 180, p = la * Math.PI / 180, l = lo * Math.PI / 180;
    const N = a / Math.sqrt(1 - e2 * Math.sin(p) ** 2), T = Math.tan(p) ** 2, C = e2 / (1 - e2) * Math.cos(p) ** 2, A = (l - l0) * Math.cos(p);
    const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * p) - 35 * e2 ** 3 / 3072 * Math.sin(6 * p));
    const ep = e2 / (1 - e2), x = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep) * A ** 5 / 120) + 500000;
    let y = k0 * (M + N * Math.tan(p) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep) * A ** 6 / 720)); if (la < 0) y += 1e7;
    return { zona, banda: la >= 0 ? "N" : "S", est: Math.round(x), nord: Math.round(y) };
  }
  function coordinate() {
    const a = api(), c = a && a.G && mappa() ? a.G.centro() : null;
    const o = scheda("Coordinate", `<div class="mu-g"><b>Vai a un punto</b><div class="mu-r"><input class="ass-in" data-ma-co placeholder="41.07, 14.33  oppure  41°04'12&quot;N 14°19'48&quot;E" aria-label="Coordinate da raggiungere"><button class="mini ass-si" data-ma-vai>Vai</button></div><p class="ass-nota" data-ma-m></p></div>
      <div class="mu-g"><b>Dove è il centro della mappa</b><div data-ma-ce class="ass-nota"></div><div class="ass-vbtn"><button class="mini" data-ma-copia>Copia</button> <button class="mini" data-ma-maps>Apri in Google Maps</button></div></div>`);
    const mostra = () => { const m = mappa(), cc = m && a.G ? a.G.centro() : c; if (!cc) return; const u = utm(cc[0], cc[1]);
      o.querySelector("[data-ma-ce]").innerHTML = `Gradi decimali: <b>${cc[0].toFixed(6)}, ${cc[1].toFixed(6)}</b><br>Gradi, primi, secondi: ${esc(dms(cc[0], "N", "S"))} ${esc(dms(cc[1], "E", "O"))}<br>UTM WGS84: fuso ${u.zona}${u.banda} · Est ${u.est} · Nord ${u.nord}`; o._c = cc; };
    mostra();
    o.addEventListener("click", (e) => {
      if (e.target.closest("[data-ma-vai]")) { const v = leggiCoordinate(o.querySelector("[data-ma-co]").value), m = o.querySelector("[data-ma-m]"); if (!v) { m.textContent = "Non capisco le coordinate: scrivi per esempio 41.07, 14.33."; return; } a.G.vai(v[0], v[1], 18); m.textContent = "Fatto: la mappa è al punto indicato."; mostra(); }
      if (e.target.closest("[data-ma-copia]") && o._c) { try { navigator.clipboard.writeText(`${o._c[0].toFixed(6)}, ${o._c[1].toFixed(6)}`); o.querySelector("[data-ma-m]").textContent = "Copiate."; } catch (er) { o.querySelector("[data-ma-m]").textContent = "Non riesco a copiare da qui."; } }
      if (e.target.closest("[data-ma-maps]") && o._c) window.open(`https://www.google.com/maps?q=${o._c[0]},${o._c[1]}`, "_blank", "noopener");
    });
  }

  // ---------- 📤 condividi la misura ----------
  function testoMisura() {
    const a = api(), d = a && a.misuraDati ? a.misuraDati() : null; if (!d || !d.pts.length) return "";
    const r = [`Misura sulla mappa (${d.pts.length} punti)`, `Lunghezza: ${it(d.lin, 1)} m`]; if (d.area) r.push(`Superficie: ${it(d.area, 0)} m² (${it(d.area / 10000, 4)} ha)`, `Perimetro: ${it(d.per, 1)} m`);
    r.push("Punti:", ...d.pts.map(([la, lo], i) => `${i + 1}. ${la.toFixed(6)}, ${lo.toFixed(6)}`), "Misura indicativa, non sostituisce il rilievo.");
    return r.join("\n");
  }
  async function condividi() {
    const t = testoMisura();
    if (!t) { scheda("Condividi la misura", `<p>Non c'è ancora nessuna misura. Tocca «Misura», metti i punti sulla mappa e poi torna qui.</p>`); return; }
    const o = scheda("Condividi la misura", `<pre class="ma-pre" data-ma-t></pre><div class="ass-vbtn"><button class="mini ass-si" data-ma-sh>Condividi</button> <button class="mini" data-ma-cp>Copia il testo</button></div><p class="ass-nota" data-ma-m></p>`);
    o.querySelector("[data-ma-t]").textContent = t;
    o.addEventListener("click", async (e) => {
      const m = o.querySelector("[data-ma-m]");
      if (e.target.closest("[data-ma-sh]")) { try { if (navigator.share) await navigator.share({ title: "Misura sulla mappa", text: t }); else { await navigator.clipboard.writeText(t); m.textContent = "Non c'è il menu di condivisione: ho copiato il testo."; } } catch (er) { if (er && er.name !== "AbortError") m.textContent = "Non riesco a condividere da qui."; } }
      if (e.target.closest("[data-ma-cp]")) { try { await navigator.clipboard.writeText(t); m.textContent = "Testo copiato."; } catch (er) { m.textContent = "Non riesco a copiare da qui."; } }
    });
  }

  // ---------- 🗺️ mappa di base: strade (OpenStreetMap) o terreno (OpenTopoMap), nomi dei luoghi sulla foto aerea ----------
  const TOPO = "https://tile.opentopomap.org/{z}/{x}/{y}.png", NOMI = "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";
  function base() {
    const m = mappa(); if (!m || !window.ol) return;
    const tutti = m.getLayers().getArray(), osm = tutti.find((l) => l.getZIndex() === 0 && !l._topo), sat = tutti.find((l) => l.getZIndex() === 1);
    let topo = tutti.find((l) => l._topo), nomi = tutti.find((l) => l._nomi);
    if (J("mappa_base", "osm") === "terreno" && !topo) { topo = new ol.layer.Tile({ zIndex: 0, source: new ol.source.XYZ({ url: TOPO, maxZoom: 17, attributions: [] }) }); topo._topo = true; m.addLayer(topo); }
    if (topo) topo.setVisible(J("mappa_base", "osm") === "terreno"); if (osm) osm.setVisible(J("mappa_base", "osm") !== "terreno");
    const vuoi = J("mappa_nomi", false) && sat && sat.getVisible();
    if (vuoi && !nomi) { nomi = new ol.layer.Tile({ zIndex: 2, source: new ol.source.XYZ({ url: NOMI, maxZoom: 19, attributions: [] }) }); nomi._nomi = true; m.addLayer(nomi); }
    if (nomi) nomi.setVisible(!!vuoi);
  }
  window.MappaAttrezzi = { bussola, unita, coordinate, condividi, base, chiudi, leggiCoordinate, utm, testoMisura, ATTREZZI: [["bussola", "Bussola", "la direzione in cui guardi; ruota la mappa come te"], ["unita", "Unità di misura", "m², are, ettari, acri, unità locale (tomolo)"], ["coordinate", "Coordinate", "vai a un punto e leggi quelle del centro (anche UTM)"], ["condividi", "Condividi la misura", "testo con punti, lunghezza e superficie"]] };
  document.addEventListener("click", (e) => { if (!e.target.closest) return; if (e.target.closest("[data-ma-x]") || e.target.id === "ma-ov") chiudi(); });
})();
