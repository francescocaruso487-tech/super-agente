/* 🗺️ Mappa a strumenti (v408, scelta di Francesco 18/12: «pulita, visibile, strumento tecnico, con impostazioni attivabili e disattivabili»).
   Idee prese da forMaps (opacità dei livelli, numero di particella, «Resetta la mappa») e dalle app di misura (barra con le scelte principali).
   - In basso una barra con 4 scelte: Strati, Attrezzi, Dove sono, Misura. I tre righi di tasti di prima restano nella pagina ma nascosti:
     ogni voce di questa schermata li usa, quindi nessuna funzione si perde. Con l'impostazione «mappa_ui» = «classica» si torna alla vista di prima.
   - Strati a gruppi (Base, Catasto, Rischi, Territorio, I miei dati) con interruttore, opacità per gruppo e «Resetta la mappa».
   - Attrezzi: tutte le azioni della mappa in un foglio centrato, con le fonti dei dati (che prima occupavano quattro righe sotto la mappa). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* memoria piena */ } };
  const GRUPPI = [
    { id: "base", n: "Base", k: ["sat", "anni"], opa: "sat", opaN: "Trasparenza della foto aerea" },
    { id: "cat", n: "Catasto", k: ["part", "fabb", "fogli", "acque", "strade", "omi"], opa: "cat", opaN: "Trasparenza del catasto", num: true },
    { id: "ris", n: "Rischi", k: ["rischio"], opa: "ris", opaN: "Trasparenza di frane e alluvioni" },
    { id: "ter", n: "Territorio", k: ["confini", "carb", "ricar"] },
    { id: "mie", n: "I miei dati", k: ["prat", "foto"] }
  ];
  const ATTREZZI = [["misura", "Misura", "distanze e superfici toccando i punti"], ["cammina", "Rilievo camminando", "segna il confine mentre cammini"], ["giro", "Giro sopralluoghi", "le pratiche da visitare, con i percorsi"],
    ["offline", "Zona senza internet", "satellite e particelle di una zona, sul telefono"], ["gis", "Fonti e file", "GPX, KML, GeoJSON, CSV, servizi WMS e WFS, percorsi su strada"]];
  const OPA0 = { cat: 0.9, sat: 1, ris: 0.55 };
  const classica = () => J("mappa_ui", "nuova") === "classica";
  const S = { aperto: "" };
  const api = () => window.MappaStrati || null;
  const chip = (k) => $(`#mappa-sheet [data-mp-strato="${k}"]`);
  const acceso = (k) => { const c = chip(k); return !!(c && c.classList.contains("on")); };
  const nomeChip = (k) => { const c = chip(k); return c ? c.textContent.trim().replace(/^[^\p{L}\p{N}]+/u, "") : k; };
  const opa = () => Object.assign({}, OPA0, J("mappa_opa", {}));
  const IC = { raggio: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1.5"/><path d="M12 12l6-4"/>', direzione: '<path d="M5 19L19 5M19 5h-7M19 5v7"/>', sole: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>', notaVoce: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', traccia: '<path d="M4 20c4 0 4-5 8-5s4-6 8-6M4 20h.01M20 9h.01"/>', gesti: '<path d="M9 11V5a2 2 0 0 1 4 0v6M13 10a2 2 0 0 1 4 0v3a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-2-3a2 2 0 0 1 3-2l1 1"/>', guida: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/>', bussola: '<circle cx="12" cy="12" r="9"/><path d="M15 9l-2 6-4 0 2-6z"/>', unita: '<path d="M4 7h16M4 12h10M4 17h6M17 14l3 3-3 3"/>', coordinate: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2"/>', condividi: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.3 11l7.4-4M8.3 13l7.4 4"/>', luoghi: '<path d="M6 3h12v18l-6-4-6 4z"/>', profili: '<path d="M4 6h16M7 12h10M10 18h4"/>', personalizza: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', strati: '<path d="M12 4l8 4.5-8 4.5-8-4.5zM4 12.5l8 4.5 8-4.5M4 16.5l8 4.5 8-4.5"/>', attrezzi: '<path d="M14.5 6.5a4 4 0 0 0 4.8 5L21 13.2l-2.8 2.8L9 20 4 15l7.5-9.2z"/>', qui: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>', misura: '<path d="M3 16.5L16.5 3 21 7.5 7.5 21zM7 13l2 2M10 10l2 2M13 7l2 2"/>' };
  const ICS = { acque: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z', strade: 'M8 3L5 21M16 3l3 18M12 4v3M12 11v3M12 18v3', part: 'M4 4h16v16H4zM4 12h16M12 4v16', fabb: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6', fogli: 'M4 6l8-3 8 3v12l-8 3-8-3zM12 3v18', omi: 'M3 12V4h8l10 10-8 8zM7.5 8h.01', sat: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
    anni: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2', rischio: 'M12 3l10 18H2zM12 10v5M12 18h.01', confini: 'M4 5l5-2 6 2 5-2v16l-5 2-6-2-5 2zM9 3v16M15 5v16', carb: 'M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h14M15 9h2a2 2 0 0 1 2 2v6a1 1 0 0 0 2 0V8l-3-3', ricar: 'M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3',
    prat: 'M3 6h6l2 2h10v11H3z', foto: 'M4 8h3l2-3h6l2 3h3v11H4zM12 11a3 3 0 1 0 0 6 3 3 0 0 0 0-6z' };
  const RAPIDI0 = ["sat", "part", "fabb", "rischio", "confini", "carb"];
  const rapidi = () => { const r = J("mappa_rapidi", null); return Array.isArray(r) ? r : RAPIDI0; };
  const icona = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICS[k] || ICS.part}"/></svg>`;
  const svg = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;

  function applicaOpa(k, v) {
    const a = api(), m = a && a.map && a.map(); if (!m) return;
    const z = { cat: [5], sat: [1], ris: [4] }[k] || [];
    m.getLayers().getArray().forEach((l) => { if (z.includes(l.getZIndex())) l.setOpacity(v); });
  }
  function applicaTutteOpa() { const o = opa(); Object.keys(OPA0).forEach((k) => applicaOpa(k, o[k])); }
  function interruttore(k) {
    const c = chip(k); if (!c) return; c.click();
    if (k === "anni") return; // la barra degli anni si apre da sola
  }
  function riga(k) { const on = acceso(k), st = rapidi().includes(k); return `<div class="mu-r"><span>${esc(nomeChip(k))}</span><button class="mu-st${st ? " on" : ""}" data-mu-st="${k}" aria-pressed="${st}" aria-label="Metti ${esc(nomeChip(k))} nella striscia in alto">${st ? "★" : "☆"}</button><button class="mu-sw${on ? " on" : ""}" role="switch" aria-checked="${on}" aria-label="${esc(nomeChip(k))}" data-mu-sw="${k}"></button></div>`; }
  function baseHtml() {
    const b = J("mappa_base", "osm"), n = J("mappa_nomi", false);
    return `<div class="ass-fr-l" role="group" aria-label="Mappa di base"><button class="chip${b !== "terreno" ? " on" : ""}" data-mu-base="osm">Strade</button><button class="chip${b === "terreno" ? " on" : ""}" data-mu-base="terreno">Terreno</button></div>
      <div class="mu-r"><span>Nomi dei luoghi sulla foto aerea</span><button class="mu-sw${n ? " on" : ""}" role="switch" aria-checked="${n}" aria-label="Nomi dei luoghi sulla foto aerea" data-mu-nomi></button></div>`;
  }
  function corpoStrati() {
    const o = opa(), num = J("mappa_num", true);
    return GRUPPI.map((g) => {
      const K = g.k.filter(chip); if (!K.length) return "";
      return `<div class="mu-g"><b>${esc(g.n)}</b>${g.id === "base" ? baseHtml() : ""}${K.map(riga).join("")}${g.num ? `<div class="mu-r"><span>Numero e graffa della particella</span><button class="mu-sw${num ? " on" : ""}" role="switch" aria-checked="${num}" aria-label="Numero della particella" data-mu-num></button></div>` : ""}${g.opa ? `<label class="mu-op">${esc(g.opaN)} <input type="range" min="10" max="100" step="5" value="${Math.round(o[g.opa] * 100)}" data-mu-opa="${g.opa}" aria-label="${esc(g.opaN)}"><output>${Math.round(o[g.opa] * 100)}%</output></label>` : ""}</div>`;
    }).join("") + `<div class="mu-g"><b>Dove sono</b><div class="mu-r"><span>Cono di direzione (dove guarda il telefono)</span><button class="mu-sw${J("mappa_cono", true) ? " on" : ""}" role="switch" aria-checked="${J("mappa_cono", true)}" aria-label="Cono di direzione" data-mu-cono></button></div></div><div class="mu-g"><button class="mini" data-mu-reset>Resetta la mappa</button><small class="ass-nota">Spegne tutti gli strati, rimette trasparenze e numeri come all'inizio e riporta il nord in alto.</small></div>`;
  }
  function corpoAttrezzi() {
    const nuovi = [...(window.MappaAttrezzi ? window.MappaAttrezzi.ATTREZZI : []), ...(window.MappaGesti ? window.MappaGesti.ATTREZZI : []), ...(window.MappaMia ? window.MappaMia.ATTREZZI : []), ...(window.MappaStrumenti ? window.MappaStrumenti.ATTREZZI : []), ...(window.MappaCatasto ? window.MappaCatasto.ATTREZZI : []), ...(window.MappaDividi ? window.MappaDividi.ATTREZZI : [])].map(([k, n, d]) => `<button class="mu-t" data-mu-fn="${k}"><b>${esc(n)}</b><small>${esc(d)}</small></button>`).join("");
    const P = ATTREZZI.filter(([k]) => $(`#mappa-sheet [data-mp="${k}"]`)).map(([k, n, d]) => `<button class="mu-t" data-mu-az="${k}"><b>${esc(n)}</b><small>${esc(d)}</small></button>`).join("") + nuovi;
    const at = $("#mappa-sheet .mp-attr");
    return `<div class="mu-g mu-gr">${P}</div><div class="mu-g"><b>Da dove arrivano i dati</b><small class="ass-nota">${at ? esc(at.textContent) : ""}</small></div>
      <div class="mu-g"><b>Aspetto della mappa</b><div class="mu-r"><span>Vista a strumenti (barra in basso)</span><button class="mu-sw on" role="switch" aria-checked="true" aria-label="Vista a strumenti" data-mu-ui></button></div><small class="ass-nota">Spegnila per tornare ai tasti sopra la mappa, come prima.</small></div>`;
  }
  function apri(cosa) {
    chiudi(); S.aperto = cosa;
    const o = document.createElement("div"); o.id = "mu-ov"; o.className = "mu-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", cosa === "strati" ? "Strati della mappa" : "Attrezzi della mappa");
    o.innerHTML = `<div class="mu-box"><div class="mu-top"><b>${cosa === "strati" ? "Strati" : "Attrezzi"}</b><button class="mini" data-mu-x aria-label="Chiudi">✕</button></div><div data-mu-c>${cosa === "strati" ? corpoStrati() : corpoAttrezzi()}</div></div>`;
    document.body.appendChild(o);
  }
  function chiudi() { const o = $("#mu-ov"); if (!o) return false; o.remove(); S.aperto = ""; return true; }
  function ridisegna() { const c = $("#mu-ov [data-mu-c]"); if (c) c.innerHTML = S.aperto === "strati" ? corpoStrati() : corpoAttrezzi(); }
  function reset() {
    document.querySelectorAll("#mappa-sheet [data-mp-strato].on").forEach((c) => c.click());
    W("mappa_opa", {}); W("mappa_cono", true); W("mappa_num", true); W("mappa_base", "osm"); W("mappa_nomi", false); if (window.MappaAttrezzi) window.MappaAttrezzi.base(); applicaTutteOpa(); const a = api(); if (a && a.aggiorna) a.aggiorna();
    const m = a && a.map && a.map(); if (m) m.getView().setRotation(0);
  }
  function striscia() {
    const b = $("#mu-strip"); if (!b) return;
    b.innerHTML = rapidi().filter(chip).slice(0, 8).map((k) => `<button class="mu-q${acceso(k) ? " on" : ""}" data-mu-q="${k}" aria-pressed="${acceso(k)}" aria-label="${esc(nomeChip(k))}" title="${esc(nomeChip(k))}">${icona(k)}</button>`).join("");
  }
  const BARRA0 = ["strati", "attrezzi", "qui", "misura"];
  const vociBarra = () => (window.MappaMia ? window.MappaMia.barra() : BARRA0);
  const nomeVoce = (k) => (window.MappaMia && window.MappaMia.VOCI[k]) || { strati: "Strati", attrezzi: "Attrezzi", qui: "Dove sono", misura: "Misura" }[k] || k;
  const barraHtml = () => vociBarra().map((k) => `<button class="mu-b" data-mu-b="${k}" aria-label="${nomeVoce(k)}">${svg(k)}<span>${nomeVoce(k)}</span></button>`).join("");
  const chiamaFn = (k) => { for (const N of ["MappaAttrezzi", "MappaGesti", "MappaMia", "MappaStrumenti", "MappaCatasto", "MappaDividi"]) { const O = window[N]; if (O && typeof O[k] === "function") return O[k](); } };
  function ricostruisci() {
    const bar = $("#mu-bar"); if (!bar) return; bar.innerHTML = barraHtml();
    const st = $("#mu-strip"); if (st) { const pos = J("mappa_striscia_pos", "alto"); st.classList.toggle("mu-pos-destra", pos === "destra"); st.classList.toggle("mu-pos-sinistra", pos === "sinistra"); }
    striscia(); aggiornaHud();
  }
  let tPress = 0, lungo = false;
  function monta(el) {
    if (!el || $("#mu-bar")) return;
    if (classica()) { if (!$("#mu-torna")) { const t = document.createElement("button"); t.id = "mu-torna"; t.className = "mini"; t.setAttribute("data-mu-torna", ""); t.textContent = "Torna alla vista a strumenti"; const top = el.querySelector(".mp-top"); if (top && top.nextSibling) el.insertBefore(t, top.nextSibling); else el.appendChild(t); } return; }
    el.classList.add("mu");
    const bar = document.createElement("div"); bar.id = "mu-bar"; bar.className = "mu-bar";
    bar.innerHTML = barraHtml();
    const at = el.querySelector(".mp-attr"); if (at) el.insertBefore(bar, at); else el.appendChild(bar);
    const st = document.createElement("div"); st.id = "mu-strip"; st.className = "mu-strip"; st.setAttribute("role", "toolbar"); st.setAttribute("aria-label", "Strati rapidi");
    const top = el.querySelector(".mp-top"); if (top && top.nextSibling) el.insertBefore(st, top.nextSibling); else el.appendChild(st);
    const hud = document.createElement("div"); hud.id = "mu-hud"; hud.className = "mu-hud"; hud.setAttribute("aria-live", "off");
    el.insertBefore(hud, st);
    aggiornaHud(); const m = mappa0(); if (m) m.on("moveend", () => { if (!document.hidden) aggiornaHud(); });
    striscia();
    applicaTutteOpa(); if (window.MappaGesti) window.MappaGesti.tema(); if (window.MappaMia) { window.MappaMia.stile(); window.MappaMia.disegnaLuoghi(); } ricostruisci();
  }
  const mappa0 = () => { const a = api(); return a && a.map ? a.map() : null; };
  function aggiornaHud() {
    const h = $("#mu-hud"), a = api(); if (!h || !a || !a.G || !mappa0()) return;
    const c = a.G.centro(); if (!c) return; const A = window.MappaAttrezzi, u = A ? A.utm(c[0], c[1]) : null, cfg = Object.assign({ coord: true, utm: true, scala: false, dir: false, misura: false }, J("mappa_hud", {}));
    const v = [];
    if (cfg.coord) v.push(`${Math.abs(c[0]).toFixed(4)} ${c[0] < 0 ? "S" : "N"}  ${Math.abs(c[1]).toFixed(4)} ${c[1] < 0 ? "O" : "E"}`);
    if (cfg.utm && u) v.push(`UTM ${u.zona}${u.banda} ${u.est}`);
    if (cfg.scala) { const r = mappa0().getView().getResolution(), mpp = r * Math.cos(c[0] * Math.PI / 180); v.push(`1 px ≈ ${mpp < 10 ? mpp.toFixed(1) : Math.round(mpp)} m`); }
    if (cfg.dir) { const g = Math.round(((-mappa0().getView().getRotation() * 180 / Math.PI) % 360 + 360) % 360); v.push(`dir ${g}°`); }
    if (cfg.misura && a.misuraAttiva && a.misuraAttiva()) { const d = a.misuraDati(); v.push(d.area ? `${Math.round(d.area)} m²` : `${Math.round(d.lin)} m`); }
    h.hidden = !v.length; h.innerHTML = v.map((x) => `<span>${esc(x)}</span>`).join("");
  }
  // tocco = accende/spegne; pressione lunga = apre il foglio Strati (con la trasparenza)
  document.addEventListener("pointerdown", (e) => { const q = e.target.closest && e.target.closest("[data-mu-q]"); if (!q) return; lungo = false; clearTimeout(tPress); tPress = setTimeout(() => { lungo = true; apri("strati"); }, 550); });
  ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => document.addEventListener(ev, () => clearTimeout(tPress), true));
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    const qq = b("[data-mu-q]"); if (qq) { if (window.MappaGesti && !lungo) window.MappaGesti.vibra(8); if (lungo) { lungo = false; return; } interruttore(qq.dataset.muQ); setTimeout(striscia, 80); return; }
    const sx = b("[data-mu-st]"); if (sx) { const k = sx.dataset.muSt, r = rapidi().slice(); const i = r.indexOf(k); if (i < 0) r.push(k); else r.splice(i, 1); W("mappa_rapidi", r); ridisegna(); striscia(); return; }
    const bb = b("[data-mu-b]");
    if (bb) { const k = bb.dataset.muB; if (k === "strati" || k === "attrezzi") { if (S.aperto === k) chiudi(); else apri(k); } else if (k === "qui" || k === "misura") { chiudi(); const c = $(`#mappa-sheet [data-mp="${k}"]`); if (c) c.click(); } else { chiudi(); chiamaFn(k); } return; }
    if (b("[data-mu-torna]")) { W("mappa_ui", "nuova"); const t = $("#mu-torna"); if (t) t.remove(); monta($("#mappa-sheet")); return; }
    if (!b("#mu-ov")) return;
    if (b("[data-mu-x]") || e.target.id === "mu-ov") { chiudi(); return; }
    const bs = b("[data-mu-base]"); if (bs) { W("mappa_base", bs.dataset.muBase); if (window.MappaAttrezzi) window.MappaAttrezzi.base(); ridisegna(); return; }
    if (b("[data-mu-cono]")) { W("mappa_cono", !J("mappa_cono", true)); if (window.Mappa && window.Mappa.ridisegnaIo) window.Mappa.ridisegnaIo(); ridisegna(); return; }
    if (b("[data-mu-nomi]")) { W("mappa_nomi", !J("mappa_nomi", false)); if (window.MappaAttrezzi) window.MappaAttrezzi.base(); ridisegna(); return; }
    const sw = b("[data-mu-sw]"); if (sw) { if (window.MappaGesti) window.MappaGesti.vibra(8); interruttore(sw.dataset.muSw); setTimeout(() => { ridisegna(); striscia(); if (window.MappaAttrezzi) window.MappaAttrezzi.base(); }, 60); return; }
    if (b("[data-mu-num]")) { W("mappa_num", !J("mappa_num", true)); const a = api(); if (a && a.aggiorna) a.aggiorna(); ridisegna(); return; }
    if (b("[data-mu-reset]")) { reset(); setTimeout(() => { ridisegna(); striscia(); }, 80); return; }
    const fn = b("[data-mu-fn]"); if (fn) { chiudi(); chiamaFn(fn.dataset.muFn); return; }
    const az = b("[data-mu-az]"); if (az) { chiudi(); const c = $(`#mappa-sheet [data-mp="${az.dataset.muAz}"]`); if (c) c.click(); return; }
    if (b("[data-mu-ui]")) { W("mappa_ui", "classica"); chiudi(); const m = $("#mappa-sheet"); if (m) m.classList.remove("mu"); const bar = $("#mu-bar"); if (bar) bar.remove(); const sp = $("#mu-strip"); if (sp) sp.remove(); monta($("#mappa-sheet")); }
  });
  document.addEventListener("input", (e) => {
    const r = e.target.closest && e.target.closest("[data-mu-opa]"); if (!r) return;
    const k = r.dataset.muOpa, v = Math.max(0.1, Math.min(1, +r.value / 100)), o = J("mappa_opa", {}); o[k] = v; W("mappa_opa", o); applicaOpa(k, v);
    const out = r.parentElement.querySelector("output"); if (out) out.textContent = Math.round(v * 100) + "%";
  });
  window.MappaUI = { ricostruisci, aggiorna: aggiornaHud, monta, apri, chiudi, reset, GRUPPI, riattiva: () => W("mappa_ui", "nuova") };
})();
