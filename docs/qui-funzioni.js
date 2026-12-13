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
  window.QuiFunzioni = { apri, voci };
})();
