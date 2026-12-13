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

/* Le righe che scorrono a destra e sinistra (professionisti, calcolatori, sezioni, filtri):
   dopo ogni scelta la voce scelta resta al centro, invece di tornare all'inizio della riga. */
(() => {
  const SEL = ".chip.on, .on[data-ptab], [aria-selected='true'], [aria-current='true'], .chip.attivo";
  const fatti = new WeakSet();
  const scorrevole = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { if (p.scrollWidth > p.clientWidth + 2) { const ox = getComputedStyle(p).overflowX; if (ox === "auto" || ox === "scroll") return p; } } return null; };
  function centra() {
    document.querySelectorAll(SEL).forEach((el) => {
      if (fatti.has(el) || !el.isConnected || !el.offsetParent) return;
      fatti.add(el);
      const riga = scorrevole(el); if (!riga) return;
      const r = riga.getBoundingClientRect(), e = el.getBoundingClientRect();
      riga.scrollLeft += (e.left + e.width / 2) - (r.left + r.width / 2);
    });
  }
  // v376 regola di prestazione: un osservatore che guarda TUTTA la pagina non lavora a ogni mutazione: al massimo una volta ogni 250 ms, e mai a pagina nascosta
  let att = 0, ultimo = 0;
  const pianifica = () => { if (att || document.hidden) return; const attesa = Math.max(0, 250 - (Date.now() - ultimo)); att = setTimeout(() => { att = requestAnimationFrame(() => { att = 0; ultimo = Date.now(); centra(); }); }, attesa); };
  new MutationObserver(pianifica).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden"] });
  window.addEventListener("load", pianifica);
  window.centraScelte = centra;
})();
