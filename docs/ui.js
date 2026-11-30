/* Interazioni in stile One UI: titolo grande che si riduce, menu Altro, vibrazione leggera, pressione dei tasti. */
(() => {
  const top = document.querySelector(".top"), hero = document.querySelector(".hero");
  const suScroll = () => { const s = window.scrollY > (hero ? hero.offsetHeight - 24 : 60); document.body.classList.toggle("compatto", s); };
  window.addEventListener("scroll", suScroll, { passive: true }); suScroll();
  document.addEventListener("click", (e) => {
    const g = e.target.closest("[data-goto]");
    if (g) { window.vaiTab(g.dataset.goto); return; }
    const u = e.target.closest("[data-ui]");
    if (u) {
      const k = u.dataset.ui;
      if (k === "tema") document.getElementById("btn-tema").click();
      if (k === "oggi") { window.vaiTab("novita"); const b = document.getElementById("btn-oggi"); if (b) b.click(); }
      if (k === "backup" && window.esportaStudio) window.esportaStudio();
      if (k === "calcoli" && window.apriCalcoli) { window.apriCalcoli(); window.vaiTab("studio"); }
    }
  });
  // vibrazione leggera sui tasti principali (Android)
  document.addEventListener("pointerdown", (e) => { if (e.target.closest(".nicchie button, .chip, .pop-btn, .ass-faldone") && navigator.vibrate) try { navigator.vibrate(4); } catch {} }, { passive: true });
  const v = document.getElementById("ui-ver"); if (v) setTimeout(() => { v.textContent = "Rassegna · versione " + (window.VERSIONE_APP || ""); }, 800);
})();
