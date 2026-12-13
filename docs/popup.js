/* 💬 Finestre, conferme e avvisi (v353) — un'unica regola per tutta l'app, in stile One UI / iOS.
   • Popup.conferma({titolo, testo, ok, annulla, pericolo, icona}) → Promise<boolean>  (finestra di dialogo in vetro, al centro)
   • Popup.scelta({titolo, voci:[{id,nome,nota}]}) → Promise<id|null>                    (foglio dal basso con le opzioni)
   • Popup.toast(testo, {annulla: fn, ms})                                                (avviso in basso, con «Annulla»)
   Regole: azioni che cancellano o sovrascrivono = conferma rossa con il nome della cosa; scaricare cose pesanti = conferma con peso, Wi-Fi e spazio libero;
   tutto si chiude con Esc o toccando fuori; niente finestre del browser (window.confirm è sostituita da qui). */
(function () {
  const esc = (x) => String(x == null ? "" : x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let aperta = null;
  const chiudiTutto = (v) => { if (aperta) { const a = aperta; aperta = null; a.el.classList.add("pp-esce"); setTimeout(() => a.el.remove(), 180); document.body.classList.remove("pp-on"); a.fine(v); } };
  function monta(html, tipo, fine, esci) {
    chiudiTutto(false);
    const o = document.createElement("div"); o.className = "pp-ov pp-" + tipo; o.setAttribute("role", "alertdialog"); o.setAttribute("aria-modal", "true"); o.innerHTML = html;
    document.body.appendChild(o); document.body.classList.add("pp-on"); aperta = { el: o, fine };
    o.addEventListener("click", (e) => { if (e.target === o) chiudiTutto(esci); const b = e.target.closest && e.target.closest("[data-pp]"); if (b) chiudiTutto(b.dataset.pp === "ok" ? true : b.dataset.pp === "no" ? false : b.dataset.pp); });
    const f = o.querySelector("[data-pp=ok],[data-pp]"); if (f) setTimeout(() => f.focus({ preventScroll: true }), 50);
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* senza vibrazione */ }
  }
  function conferma(o) {
    o = o || {}; return new Promise((res) => {
      monta(`<div class="pp-box"><div class="pp-ic${o.pericolo ? " pp-rosso" : ""}">${o.icona || (o.pericolo ? "🗑️" : "❔")}</div><h3>${esc(o.titolo || "Confermi?")}</h3>${o.testo ? `<p>${esc(o.testo).replace(/\n/g, "<br>")}</p>` : ""}
        <div class="pp-az"><button data-pp="no">${esc(o.annulla || "Annulla")}</button><button data-pp="ok" class="pp-ok${o.pericolo ? " pp-rosso" : ""}">${esc(o.ok || "Conferma")}</button></div></div>`, "dialogo", res, false);
    });
  }
  function scelta(o) {
    o = o || {}; return new Promise((res) => {
      monta(`<div class="pp-box pp-foglio"><i class="pp-maniglia"></i><h3>${esc(o.titolo || "Scegli")}</h3>${(o.voci || []).map((v) => `<button class="pp-voce" data-pp="${esc(v.id)}"><b>${esc(v.nome)}</b>${v.nota ? `<small>${esc(v.nota)}</small>` : ""}</button>`).join("")}<button class="pp-voce pp-annulla" data-pp="no">Annulla</button></div>`, "foglio", (v) => res(v === false ? null : v), null);
    });
  }
  function toast(t, o) {
    o = o || {}; let box = document.getElementById("pp-toasts"); if (!box) { box = document.createElement("div"); box.id = "pp-toasts"; box.setAttribute("aria-live", "polite"); document.body.appendChild(box); }
    const e = document.createElement("div"); e.className = "pp-toast"; e.innerHTML = `<span>${esc(t)}</span>${o.annulla ? `<button>Annulla</button>` : ""}`; box.appendChild(e);
    const via = () => { e.classList.add("pp-esce"); setTimeout(() => e.remove(), 200); };
    if (o.annulla) e.querySelector("button").addEventListener("click", () => { try { o.annulla(); } catch (x) { /* niente */ } via(); });
    setTimeout(via, o.ms || (o.annulla ? 6000 : 3200)); return via;
  }

  // v353b: elenco lungo in foglio dal basso, con ricerca, preferiti/recenti in alto e gruppi. voci: [{id, nome, nota, attivo, gruppo, rec}]
  function elenco(o) {
    o = o || {}; return new Promise((res) => {
      const V = o.voci || [];
      monta(`<div class="pp-box pp-foglio pp-alto"><i class="pp-maniglia"></i><h3>${esc(o.titolo || "Scegli")}</h3>${V.length > 7 ? `<input class="pp-cerca" type="search" placeholder="Cerca…" autocomplete="off">` : ""}<div class="pp-lista"></div><button class="pp-voce pp-annulla" data-pp="no">Chiudi</button></div>`, "foglio", (v) => res(v === false ? null : v), null);
      const L = aperta.el.querySelector(".pp-lista"), C = aperta.el.querySelector(".pp-cerca");
      const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const disegna = () => {
        const q = norm(C ? C.value : ""), ok = V.filter((v) => !q || norm(v.nome + " " + (v.nota || "") + " " + (v.gruppo || "")).includes(q));
        const gr = {}; ok.filter((v) => !q && v.rec).forEach((v) => { (gr["Recenti"] = gr["Recenti"] || []).push(v); }); ok.forEach((v) => { const g = v.gruppo || ""; (gr[g] = gr[g] || []).push(v); });
        L.innerHTML = Object.keys(gr).map((g) => `${g ? `<small class="pp-gr">${esc(g)}</small>` : ""}${gr[g].map((v) => `<button class="pp-voce${v.attivo ? " pp-on" : ""}${v.ico ? " pp-ico" : ""}" data-pp="${esc(v.id)}">${v.ico ? `<span class="pp-i">${v.ico}</span>` : ""}<b>${esc(v.nome)}</b>${v.nota ? `<small>${esc(v.nota)}</small>` : ""}</button>`).join("")}`).join("") || `<p class="pp-vuoto">Nessun risultato.</p>`;
      };
      disegna(); if (C) C.addEventListener("input", disegna);
    });
  }
  // v353b: una domanda con un campo di testo
  function testo(o) {
    o = o || {}; return new Promise((res) => {
      monta(`<div class="pp-box"><h3>${esc(o.titolo || "Scrivi")}</h3>${o.testo ? `<p>${esc(o.testo)}</p>` : ""}<input class="pp-campo" maxlength="${o.max || 40}" placeholder="${esc(o.segnaposto || "")}" value="${esc(o.valore || "")}"><div class="pp-az"><button data-pp="no">Annulla</button><button data-pp="ok" class="pp-ok">${esc(o.ok || "Salva")}</button></div></div>`, "dialogo", (v) => { const c = aperta && aperta.el.querySelector(".pp-campo"); res(v === true ? valore : null); }, false);
      const c = aperta.el.querySelector(".pp-campo"); let valore = c.value; c.addEventListener("input", () => { valore = c.value; }); c.addEventListener("keydown", (e) => { if (e.key === "Enter") aperta.el.querySelector("[data-pp=ok]").click(); }); setTimeout(() => c.focus(), 80);
    });
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && aperta) { e.stopPropagation(); chiudiTutto(false); } }, true);
  // window.confirm → finestra bella. Il click che l'ha chiamata viene ripetuto una volta sola dopo il «sì».
  const nativa = window.confirm.bind(window); let ultimo = null, ok1 = 0;
  document.addEventListener("click", (e) => { ultimo = e.target && e.target.closest ? e.target.closest("button,a,[data-pp-x],.ui-riga,[role=button]") || e.target : null; }, true);
  const pericolosa = (m) => /elimin|cancell|toglier|rimuov|cestino|sovrascri|svuot/i.test(m);
  window.confirm = function (m) {
    if (Date.now() < ok1) { ok1 = 0; return true; }
    const el = ultimo; if (!el || !el.isConnected) return nativa(m);
    const p = pericolosa(String(m)); conferma({ titolo: p ? "Vuoi procedere?" : "Conferma", testo: String(m), ok: p ? "Sì, procedi" : "Conferma", pericolo: p }).then((s) => { if (s) { ok1 = Date.now() + 1500; el.click(); } });
    return false;
  };
  // pulsanti «Togli / Elimina» con doppio tocco: il primo tocco apre la finestra, il «sì» fa i due tocchi da solo
  const SEL = "button";
  const attrVia = (b) => Object.keys(b.dataset).find((k) => /Via$|Libera$|Vuota$|Del$|Elimina$/.test(k) && /^(gi|bib|cn|ric|fm|reg)/.test(k));
  window.Popup = { conferma, scelta, elenco, testo, toast, ok: false, chiudi: () => chiudiTutto(false) };
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest(SEL); if (!b || window.Popup.ok || !b.closest(".sk-ov")) return; const k = attrVia(b); if (!k) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const nome = ((b.closest(".ass-comp,.bib-doc,.bib-r") || {}).querySelector ? (b.closest(".ass-comp,.bib-doc,.bib-r").querySelector("b") || {}).textContent : "") || "", gen = /libera|vuota/i.test(k);
    conferma({ pericolo: true, icona: gen ? "🧹" : "🗑️", titolo: gen ? "Liberare spazio?" : "Eliminare?", testo: gen ? "Tolgo tutto tranne quello in uso. Si possono riscaricare dopo." : `«${nome.replace(/^[^\wÀ-ÿ]+/u, "").trim() || "questa voce"}» sarà tolta. Non si può annullare.`, ok: gen ? "Libera" : "Elimina" }).then(async (s) => {
      if (!s) return; const attr = "data-" + k.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase()), val = b.getAttribute(attr), q = () => document.querySelector(`[${attr}${val ? `="${CSS.escape(val)}"` : ""}]`);
      window.Popup.ok = true; try { b.click(); await new Promise((r) => setTimeout(r, 60)); const b2 = q(); if (b2 && /Sicuro|Tocca/i.test(b2.textContent)) b2.click(); } finally { setTimeout(() => { window.Popup.ok = false; }, 100); }
      toast(gen ? "Spazio liberato" : "Eliminato");
    });
  }, true);
})();
