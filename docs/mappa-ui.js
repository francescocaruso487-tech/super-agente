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
    { id: "cat", n: "Catasto", k: ["part", "fabb", "fogli", "omi"], opa: "cat", opaN: "Trasparenza del catasto", num: true },
    { id: "ris", n: "Rischi", k: ["rischio"], opa: "ris", opaN: "Trasparenza di frane e alluvioni" },
    { id: "ter", n: "Territorio", k: ["confini", "carb", "ricar"] },
    { id: "mie", n: "I miei dati", k: ["prat", "foto"] }
  ];
  const ATTREZZI = [["misura", "Misura", "distanze e superfici toccando i punti"], ["cammina", "Rilievo camminando", "segna il confine mentre cammini"], ["giro", "Giro sopralluoghi", "le pratiche da visitare, con i percorsi"],
    ["offline", "Zona senza internet", "scarica la mappa di una zona"], ["gis", "Fonti e file", "GPX, KML, GeoJSON, CSV, servizi WMS e WFS, percorsi su strada"]];
  const OPA0 = { cat: 0.9, sat: 1, ris: 0.55 };
  const classica = () => J("mappa_ui", "nuova") === "classica";
  const S = { aperto: "" };
  const api = () => window.MappaStrati || null;
  const chip = (k) => $(`#mappa-sheet [data-mp-strato="${k}"]`);
  const acceso = (k) => { const c = chip(k); return !!(c && c.classList.contains("on")); };
  const nomeChip = (k) => { const c = chip(k); return c ? c.textContent.trim().replace(/^[^\p{L}\p{N}]+/u, "") : k; };
  const opa = () => Object.assign({}, OPA0, J("mappa_opa", {}));
  const IC = { strati: '<path d="M12 4l8 4.5-8 4.5-8-4.5zM4 12.5l8 4.5 8-4.5M4 16.5l8 4.5 8-4.5"/>', attrezzi: '<path d="M14.5 6.5a4 4 0 0 0 4.8 5L21 13.2l-2.8 2.8L9 20 4 15l7.5-9.2z"/>', qui: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>', misura: '<path d="M3 16.5L16.5 3 21 7.5 7.5 21zM7 13l2 2M10 10l2 2M13 7l2 2"/>' };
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
  function riga(k) { const on = acceso(k); return `<div class="mu-r"><span>${esc(nomeChip(k))}</span><button class="mu-sw${on ? " on" : ""}" role="switch" aria-checked="${on}" aria-label="${esc(nomeChip(k))}" data-mu-sw="${k}"></button></div>`; }
  function corpoStrati() {
    const o = opa(), num = J("mappa_num", true);
    return GRUPPI.map((g) => {
      const K = g.k.filter(chip); if (!K.length) return "";
      return `<div class="mu-g"><b>${esc(g.n)}</b>${K.map(riga).join("")}${g.num ? `<div class="mu-r"><span>Numero e graffa della particella</span><button class="mu-sw${num ? " on" : ""}" role="switch" aria-checked="${num}" aria-label="Numero della particella" data-mu-num></button></div>` : ""}${g.opa ? `<label class="mu-op">${esc(g.opaN)} <input type="range" min="10" max="100" step="5" value="${Math.round(o[g.opa] * 100)}" data-mu-opa="${g.opa}" aria-label="${esc(g.opaN)}"><output>${Math.round(o[g.opa] * 100)}%</output></label>` : ""}</div>`;
    }).join("") + `<div class="mu-g"><button class="mini" data-mu-reset>Resetta la mappa</button><small class="ass-nota">Spegne tutti gli strati, rimette trasparenze e numeri come all'inizio e riporta il nord in alto.</small></div>`;
  }
  function corpoAttrezzi() {
    const P = ATTREZZI.filter(([k]) => $(`#mappa-sheet [data-mp="${k}"]`)).map(([k, n, d]) => `<button class="mu-t" data-mu-az="${k}"><b>${esc(n)}</b><small>${esc(d)}</small></button>`).join("");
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
    W("mappa_opa", {}); W("mappa_num", true); applicaTutteOpa(); const a = api(); if (a && a.aggiorna) a.aggiorna();
    const m = a && a.map && a.map(); if (m) m.getView().setRotation(0);
  }
  function monta(el) {
    if (!el || $("#mu-bar")) return;
    if (classica()) return;
    el.classList.add("mu");
    const bar = document.createElement("div"); bar.id = "mu-bar"; bar.className = "mu-bar";
    bar.innerHTML = [["strati", "Strati"], ["attrezzi", "Attrezzi"], ["qui", "Dove sono"], ["misura", "Misura"]].map(([k, n]) => `<button class="mu-b" data-mu-b="${k}" aria-label="${n}">${svg(k)}<span>${n}</span></button>`).join("");
    const at = el.querySelector(".mp-attr"); if (at) el.insertBefore(bar, at); else el.appendChild(bar);
    applicaTutteOpa();
  }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    const bb = b("[data-mu-b]");
    if (bb) { const k = bb.dataset.muB; if (k === "strati" || k === "attrezzi") { if (S.aperto === k) chiudi(); else apri(k); } else { chiudi(); const c = $(`#mappa-sheet [data-mp="${k}"]`); if (c) c.click(); } return; }
    if (!b("#mu-ov")) return;
    if (b("[data-mu-x]") || e.target.id === "mu-ov") { chiudi(); return; }
    const sw = b("[data-mu-sw]"); if (sw) { interruttore(sw.dataset.muSw); setTimeout(ridisegna, 60); return; }
    if (b("[data-mu-num]")) { W("mappa_num", !J("mappa_num", true)); const a = api(); if (a && a.aggiorna) a.aggiorna(); ridisegna(); return; }
    if (b("[data-mu-reset]")) { reset(); setTimeout(ridisegna, 80); return; }
    const az = b("[data-mu-az]"); if (az) { chiudi(); const c = $(`#mappa-sheet [data-mp="${az.dataset.muAz}"]`); if (c) c.click(); return; }
    if (b("[data-mu-ui]")) { W("mappa_ui", "classica"); chiudi(); const m = $("#mappa-sheet"); if (m) m.classList.remove("mu"); const bar = $("#mu-bar"); if (bar) bar.remove(); }
  });
  document.addEventListener("input", (e) => {
    const r = e.target.closest && e.target.closest("[data-mu-opa]"); if (!r) return;
    const k = r.dataset.muOpa, v = Math.max(0.1, Math.min(1, +r.value / 100)), o = J("mappa_opa", {}); o[k] = v; W("mappa_opa", o); applicaOpa(k, v);
    const out = r.parentElement.querySelector("output"); if (out) out.textContent = Math.round(v * 100) + "%";
  });
  window.MappaUI = { monta, apri, chiudi, reset, GRUPPI, riattiva: () => W("mappa_ui", "nuova") };
})();
