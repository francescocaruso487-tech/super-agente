/* ⬅️ Indietro unico (v369, regola di Francesco 13/12, come la Home di Samsung): ogni «Indietro» chiude PRIMA l'elemento più in alto
   (popup, menu, foglio, pannello, modalità modifica) e poi risale di un livello (pila delle schermate visitate), fino alla Home;
   dalla Home un altro Indietro apre «Vuoi chiudere l'app?». Qui la parte «cosa c'è sopra»: la pila delle schermate sta in app.js (vaiTab).
   Un solo punto per tutta l'app: nuovi pannelli con id che finisce in «-ov» si chiudono da soli anche senza essere elencati. */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const prova = (f) => { try { return !!f(); } catch (e) { return false; } };
  const visibile = (el) => !!el && el.isConnected && !el.hidden && el.style.display !== "none";
  const CHIUSURE = [
    ["popup", () => $(".pp-ov") && window.Popup && (window.Popup.chiudi(), true)],
    ["menu a pressione", () => { const m = $("#lp-menu"); if (!m) return false; if (window.Pressione) window.Pressione.chiudi(); else m.remove(); return true; }],
    ["menu riquadro", () => { const m = $("#hm-menu-riq"); if (!m) return false; m.remove(); return true; }],
    ["qui", () => { if (!$("#qui-ov")) return false; if (window.Pressione && window.Pressione.chiudiQui) window.Pressione.chiudiQui(); else $("#qui-ov").remove(); return true; }],
    ["widget", () => { if (!$("#wd-ov")) return false; if (window.Widget) window.Widget.chiudi(true); else $("#wd-ov").remove(); return true; }],
    ["icone", () => { if (!$("#ic-ov")) return false; if (window.IconeMie) window.IconeMie.chiudi(false); else $("#ic-ov").remove(); return true; }],
    ["layout", () => { if (!$("#ly-ov")) return false; if (window.Layout) window.Layout.chiudi(false); else $("#ly-ov").remove(); return true; }],
    ["schermate", () => { if (!$("#sm-ov")) return false; if (window.Schermate && window.Schermate.chiudi) window.Schermate.chiudi(false); if ($("#sm-ov")) $("#sm-ov").remove(); return true; }],
    ["personalizza", () => { if (!$("#asp-ov")) return false; if (window.Aspetto) window.Aspetto.chiudi(); else $("#asp-ov").remove(); return true; }],
    ["guarda", () => { if (!$("#guarda-ov")) return false; if (window.Guarda) window.Guarda.chiudi(); else $("#guarda-ov").remove(); return true; }],
    ["notifiche", () => { if (!$("#nt-ov")) return false; if (window.Notifiche && window.Notifiche.chiudi) window.Notifiche.chiudi(); if ($("#nt-ov")) $("#nt-ov").remove(); return true; }],
  ];
  // pannelli nuovi con id «…-ov» non elencati sopra (e non già gestiti da app.js come .sk-ov): si chiudono col loro tasto ✕ oppure si tolgono
  function generico() {
    const o = [...document.querySelectorAll('[id$="-ov"]:not(.sk-ov):not(#uscita)')].filter(visibile).pop(); if (!o) return false;
    const x = o.querySelector('[aria-label^="Chiudi"],[data-chiudi],[data-x]'); if (x) x.click(); else { o.remove(); document.body.style.overflow = ""; } return true;
  }
  function modifiche() {
    if (document.body.classList.contains("home-edit") && window.Widget) { window.Widget.modifica(false); return true; }
    if (window.Modifica && window.Modifica._stato && window.Modifica._stato().edit && window.Modifica.esci) { window.Modifica.esci(); return true; }
    return false;
  }
  // 1 = chiuso qualcosa «sopra»; le schermate/pannelli a pagina intera li gestisce unPassoIndietro in app.js subito dopo
  function sopra() { for (const [, f] of CHIUSURE) if (prova(f)) return true; return generico(); }
  window.Indietro = { sopra, modifiche, _chiusure: CHIUSURE.map((c) => c[0]) };
})();
