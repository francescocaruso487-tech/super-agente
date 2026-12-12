/* v311 — S Pen, DeX e tastiera. Funziona anche su PC e tablet.
   • Penna: sulle superfici di disegno (firma, segni sulle foto, annotazioni) mentre la penna è vicina il palmo della mano non scrive («palm rejection»).
   • Tastiera (DeX o PC): «/» o Ctrl+K = vai alla barra «Chiedi o comanda»; Alt+1…5 = Home, Notizie, Studio, Cerca, Altro; Esc chiude la finestra aperta.
   • Schermo largo (DeX, tablet in orizzontale): la Home usa due colonne (stile nel foglio di stile, qui solo la scelta della modalità). */
(function () {
  let penna = 0;
  const vicina = () => Date.now() - penna < 1500;
  // la penna segna l'ora in cui è stata vista (anche in volo sopra lo schermo); il tocco con la mano sui disegni, mentre la penna è vicina, si ignora
  const guarda = (e) => {
    if (e.pointerType === "pen") { penna = Date.now(); return; }
    if (e.pointerType === "touch" && vicina() && e.target && e.target.tagName === "CANVAS") { e.stopImmediatePropagation(); e.preventDefault(); }
  };
  ["pointerdown", "pointermove"].forEach((t) => document.addEventListener(t, guarda, true));
  document.addEventListener("pointerover", (e) => { if (e.pointerType === "pen") penna = Date.now(); }, true);
  const scrive = (e) => { const t = e.target; return !!(t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)); };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { const o = document.querySelector(".sk-ov .sk-box [data-bk-x], .sk-ov [data-x], .sk-ov .mini[aria-label='Chiudi']"); if (o && !scrive(e)) o.click(); return; }
    if (e.altKey && /^[1-5]$/.test(e.key) && !e.ctrlKey && !e.metaKey) { const b = document.querySelectorAll(".bottom button[data-tab]")[+e.key - 1]; if (b) { e.preventDefault(); b.click(); } return; }
    if ((e.key === "/" && !scrive(e)) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
      e.preventDefault(); if (window.vaiTab) window.vaiTab("home");
      setTimeout(() => { const q = document.getElementById("hm-q"); if (q) { q.focus(); q.select && q.select(); } }, 60);
    }
  });
  window.Penna = { vicina, _penna: () => { penna = Date.now(); }, schermoLargo: () => window.matchMedia("(min-width: 1000px)").matches, haPenna: () => window.matchMedia("(pointer: fine)").matches };
})();
