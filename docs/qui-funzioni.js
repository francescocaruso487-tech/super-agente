/* ⚡ Funzioni a portata di mano (v358): un tasto in alto, in OGNI schermata, che apre tutte le funzioni dell'app con ricerca:
   prima quelle agganciate alla Home, poi quelle che c'entrano con la schermata in cui sei, poi le suggerite, poi tutte per area.
   Così non serve più andare in Altro a cercarle. Usa il registro unico (funzioni.js). */
(function () {
  "use strict";
  const ICO = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><path d="M16.8 13.5v6.5M13.5 16.8H20"/></svg>';
  const PER_TAB = { novita: ["documenti", "mappa"], studio: ["pratiche", "cantiere", "finanza"], archivio: ["documenti", "mappa"], home: ["pratiche"] };
  const NOME_TAB = { home: "Home", novita: "Notizie", studio: "Studio", archivio: "Cerca", altro: "Altro" };
  function voci() {
    const F = window.Funzioni; if (!F) return []; const tab = document.body.dataset.tab || "home", L = F.lista().filter((f) => f.tipo === "funzione" || f.tipo === "schermata");
    const pin = new Set(F.pin()), out = [], vis = new Set();
    const add = (f, g, nota) => { const id = f.id + "|" + g; if (vis.has(id)) return; vis.add(id); out.push({ id: f.id, nome: f.nome, nota: nota || (f.area && f.area.nome) || "", gruppo: g, ico: f.ic || "", attivo: pin.has(f.id) }); };
    L.filter((f) => pin.has(f.id)).forEach((f) => add(f, "Agganciate alla Home"));
    const U = F.usi ? F.usi() : {}; L.filter((f) => U[f.id]).sort((a, b) => U[b.id].t - U[a.id].t).slice(0, 6).forEach((f) => add(f, "Usate di recente", "ultimo uso " + new Date(U[f.id].t).toLocaleDateString("it-IT", { day: "numeric", month: "short" })));
    const aree = PER_TAB[tab] || []; L.filter((f) => f.area && aree.includes(f.area.id)).forEach((f) => add(f, "Per questa schermata (" + (NOME_TAB[tab] || tab) + ")"));
    try { (F.suggerite(window.HOME ? window.HOME.studio() : null, 4) || []).forEach(({ f, perche }) => add(f, "Suggerite per te", perche)); } catch (e) { /* senza contesto */ }
    L.forEach((f) => add(f, (f.area && f.area.nome) || "Altro"));
    return out;
  }
  async function apri() {
    if (!window.Popup || !window.Funzioni) return; const v = voci(), id = await window.Popup.elenco({ titolo: "Funzioni", voci: v });
    if (id && id !== "no") window.Funzioni.apri(id);
  }
  function monta() { const az = document.querySelector(".top-az"); if (!az || document.getElementById("btn-fn")) return; const b = document.createElement("button"); b.id = "btn-fn"; b.className = "icon-btn"; b.setAttribute("aria-label", "Tutte le funzioni"); b.innerHTML = ICO; az.insertBefore(b, az.firstChild); }
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("#btn-fn")) { e.preventDefault(); apri(); } });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", monta); else monta();
  // 🎯 v363 azioni sparse nelle schermate: una striscia sotto il titolo con le funzioni più utili per QUELLA schermata (più le usate di recente) + «Tutte»
  const PREF = { novita: ["fn:data-norme", "fn:data-sentinelle", "fn:data-rete", "fn:data-biblioteca"], archivio: ["fn:data-biblioteca", "fn:data-wiki", "fn:data-norme", "fn:data-confronto"], studio: ["fn:data-schede", "fn:data-approvazioni", "fn:data-cantiere", "fn:data-pianifica"] };
  const SEDE = { novita: () => document.getElementById("tab-novita"), archivio: () => document.getElementById("tab-archivio"), studio: () => document.getElementById("tab-studio") };
  function striscia(tab) {
    const F = window.Funzioni, sede = SEDE[tab] && SEDE[tab](); if (!F || !sede) return; let s = document.getElementById("qf-" + tab);
    const U = F.usi ? F.usi() : {}, pref = (PREF[tab] || []).map((i) => F.poi(i)).filter(Boolean), rec = F.lista().filter((f) => U[f.id] && f.tipo === "funzione").sort((a, b) => U[b.id].t - U[a.id].t);
    const L = []; [...rec.slice(0, 1), ...pref, ...rec].forEach((f) => { if (f && !L.some((x) => x.id === f.id) && L.length < 3) L.push(f); });
    const html = L.map((f) => `<button class="qf-b" data-fn-apri="${f.id}"><span class="qf-i">${f.ic || ""}</span><span class="qf-n">${f.nome.replace(/\s*\(.*$/, "")}</span></button>`).join("") + `<button class="qf-b qf-tutte" id="btn-fn-striscia"><span class="qf-i">${ICO}</span><span class="qf-n">Tutte</span></button>`;
    if (!s) { s = document.createElement("div"); s.id = "qf-" + tab; s.className = "qf-striscia"; s.setAttribute("data-mod-ui", ""); sede.insertBefore(s, sede.firstChild); }
    if (s.dataset.h !== html) { s.dataset.h = html; s.innerHTML = html; }
  }
  const tutte = () => Object.keys(SEDE).forEach(striscia);
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("#btn-fn-striscia")) { e.preventDefault(); apri(); } });
  new MutationObserver(() => setTimeout(tutte, 80)).observe(document.body, { attributes: true, attributeFilter: ["data-tab"] });
  setTimeout(tutte, 1200); setTimeout(tutte, 3500);
  window.QuiFunzioni = { apri, voci, striscia: tutte };
})();
