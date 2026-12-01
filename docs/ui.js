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
      if (k === "gare") { window.vaiTab("novita"); const n = document.querySelector('[data-n="edilizia"]'); if (n) n.click(); setTimeout(() => { const b = document.querySelector('[data-vista="bandi"]'); if (b) b.click(); window.scrollTo(0, 0); }, 150); }
      if (k === "calcoli" && window.apriCalcoli) { window.apriCalcoli(); window.vaiTab("studio"); }
    }
  });
  // vibrazione leggera sui tasti principali (Android)
  document.addEventListener("pointerdown", (e) => { if (localStorage.getItem("vibra") === "1" && e.target.closest(".nicchie button, .pop-btn") && navigator.vibrate) try { navigator.vibrate(4); } catch {} }, { passive: true });
  const vb = document.getElementById("vibra"); if (vb) { vb.checked = localStorage.getItem("vibra") === "1"; vb.addEventListener("change", () => { localStorage.setItem("vibra", vb.checked ? "1" : "0"); if (vb.checked && navigator.vibrate) try { navigator.vibrate(8); } catch {} }); }
  const gh = document.getElementById("gare-home");
  if (gh) { gh.checked = localStorage.getItem("gare_home") === "1"; gh.addEventListener("change", () => { localStorage.setItem("gare_home", gh.checked ? "1" : "0"); if (window.renderTutto) window.renderTutto(); }); }
  const v = document.getElementById("ui-ver"); if (v) setTimeout(() => { v.textContent = "Rassegna · versione " + (window.VERSIONE_APP || ""); }, 800);
})();
