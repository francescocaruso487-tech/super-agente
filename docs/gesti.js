/* 🖐 Gesti e schede (v348, idee da Nova Launcher: gesti sullo schermo, effetti di scorrimento, badge, griglia). Rifatto da zero.
   • Doppio tocco sulla barra in alto → un'azione a scelta (di serie nessuna).
   • Scorrimento orizzontale veloce sullo sfondo → scheda precedente/successiva (di serie spento; mai su mappe, 3D, campi o liste che scorrono di lato).
   • Effetto del cambio scheda: nessuno, dissolvenza, scorrimento, zoom.
   • Badge sulla barra in basso: numero, punto o niente (Studio: scadute; Notizie/Cerca: nuove; Altro: da approvare).
   • Colonne della griglia di Altro (2-4).
   Tutto in `gesti_cfg`; «Ripristina» riporta ai valori di serie. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const K = "gesti_cfg", TABS = ["home", "novita", "studio", "archivio", "altro"];
  const NOMI = { home: "Home", novita: "Notizie", studio: "Studio", archivio: "Cerca", altro: "Altro" };
  const AZIONI = [["", "Nessuna"], ["home", "Vai alla Home"], ["novita", "Vai a Notizie"], ["studio", "Vai allo Studio"], ["archivio", "Vai a Cerca"], ["altro", "Vai ad Altro"], ["comando", "Scrivi un comando (barra della Home)"], ["qui", "Personalizza questa schermata"], ["notifiche", "Centro notifiche"], ["su", "Torna in cima"]];
  const DEF = () => ({ dt: "", scorri: false, eff: "", bdg: "num", alCol: 2, ic: {}, ib: {} });
  const cfg = () => { try { return Object.assign(DEF(), JSON.parse(localStorage.getItem(K) || "{}")); } catch (e) { return DEF(); } };
  const salva = (c) => { try { localStorage.setItem(K, JSON.stringify(c)); } catch (e) { /* pieno */ } };
  const tabAtt = () => document.body.dataset.tab || "home";
  function esegui(a) {
    if (!a) return;
    if (TABS.includes(a)) { if (window.vaiTab) window.vaiTab(a); return; }
    if (a === "comando") { if (window.vaiTab) window.vaiTab("home"); setTimeout(() => { const q = $("#hm-q"); if (q) q.focus(); }, 250); return; }
    if (a === "qui" && window.Pressione) { window.Pressione.apriQui(); return; }
    if (a === "notifiche" && window.Notifiche) { window.Notifiche.apri(); return; }
    if (a === "su") window.scrollTo({ top: 0, behavior: "smooth" });
  }
  // ---- applicazione ----
  let stile = null;
  function applica() {
    const c = cfg();
    if (!stile) { stile = document.createElement("style"); stile.id = "gs-st"; document.head.appendChild(stile); }
    stile.textContent = c.alCol && c.alCol !== 2 ? `.al-griglia{grid-template-columns:repeat(${c.alCol},1fr)!important}${c.alCol >= 3 ? ".al-tile{min-height:92px;padding:10px}" : ""}` : "";
    document.body.classList.toggle("gs-scorri", !!c.scorri);
    badge();
  }
  // ---- effetto del cambio scheda ----
  let ultima = null;
  function effetto() {
    const t = tabAtt(); if (t === ultima) return; const prima = ultima; ultima = t; if (prima == null) return;
    const c = cfg(); if (!c.eff) return;
    const el = $("#tab-" + t); if (!el) return; const dir = TABS.indexOf(t) >= TABS.indexOf(prima) ? "d" : "s";
    el.classList.remove("gs-fade", "gs-slide-d", "gs-slide-s", "gs-zoom"); void el.offsetWidth;
    el.classList.add(c.eff === "slide" ? "gs-slide-" + dir : "gs-" + c.eff); setTimeout(() => el.classList.remove("gs-fade", "gs-slide-d", "gs-slide-s", "gs-zoom"), 400);
  }
  try { new MutationObserver(effetto).observe(document.body, { attributes: true, attributeFilter: ["data-tab"] }); } catch (e) { /* senza effetto */ }
  // ---- badge ----
  function conta() {
    const R = {}, S = (() => { try { return window.homeStudio ? window.homeStudio() : null; } catch (e) { return null; } })();
    R.studio = S ? S.scadute.length : 0;
    try { const L = (typeof state !== "undefined" && state.lette) || null; const N = (typeof state !== "undefined" && state.news) || []; R.archivio = N.filter((n) => !(L && (L.has ? L.has(n.id) : L[n.id])) && Date.now() - Date.parse(n.pubblicata || n.visto || 0) < 864e5).length; } catch (e) { R.archivio = 0; }
    R.altro = window.Approvazioni ? window.Approvazioni.conta() : 0;
    return R;
  }
  function badge() {
    const c = cfg(), R = c.bdg === "off" ? {} : conta();
    document.querySelectorAll(".bottom button[data-tab]").forEach((b) => {
      let x = b.querySelector(".gs-bdg"); const n = R[b.dataset.tab] || 0;
      if (!n) { if (x) x.remove(); return; }
      if (!x) { x = document.createElement("i"); x.className = "gs-bdg"; x.setAttribute("aria-hidden", "true"); b.style.position = "relative"; b.appendChild(x); }
      x.textContent = c.bdg === "punto" ? "" : n > 99 ? "99+" : String(n); x.className = "gs-bdg" + (c.bdg === "punto" ? " gs-punto" : "");
    });
  }
  setInterval(badge, 20000); document.addEventListener("DOMContentLoaded", () => setTimeout(applica, 600)); setTimeout(applica, 1500);
  // ---- gesti ----
  let ult = 0, t0 = null;
  document.addEventListener("pointerup", (e) => {
    const c = cfg(); if (!c.dt || !e.target.closest || !e.target.closest(".top") || e.target.closest("button,input,a")) return;
    if (Date.now() - ult < 350) { ult = 0; esegui(c.dt); } else ult = Date.now();
  });
  const VIETATO = "input,textarea,select,[contenteditable=true],.ol-viewport,.bim-c,.vis-c,#lp-menu,#qui-ov,#asp-ov,#mod-barra,.sk-ov,canvas,.hm-es,.al-chip,[data-scroll-x],.ass-scroll-x";
  function scorribileX(el) { for (let n = el; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (/(auto|scroll)/.test(s.overflowX) && n.scrollWidth > n.clientWidth + 4) return true; } return false; }
  document.addEventListener("touchstart", (e) => { t0 = null; if (!cfg().scorri || e.touches.length !== 1 || e.target.closest(VIETATO) || scorribileX(e.target)) return; const t = e.touches[0]; t0 = { x: t.clientX, y: t.clientY, t: Date.now() }; }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!t0 || !cfg().scorri) return; const t = e.changedTouches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y, dt = Date.now() - t0.t; t0 = null;
    if (Math.abs(dx) < 110 || Math.abs(dy) > 50 || dt > 450 || Math.abs(dx) < Math.abs(dy) * 3) return;
    const i = TABS.indexOf(tabAtt()); if (i < 0) return; const j = i + (dx < 0 ? 1 : -1); if (j >= 0 && j < TABS.length && window.vaiTab) window.vaiTab(TABS[j]);
  }, { passive: true });
  // ---- gesti e badge sulle singole icone della Home (v349): scorri in su sull'icona = azione scelta; badge = un contatore a scelta ----
  const SORG = [["", "Nessun badge"], ["scadute", "Scadenze passate"], ["nuove", "Notizie nuove"], ["appr", "Da approvare"]];
  const valoreBadge = (k) => { const R = conta(); return k === "scadute" ? R.studio : k === "nuove" ? R.archivio : k === "appr" ? R.altro : 0; };
  function badgeIcone() {
    const c = cfg(); document.querySelectorAll("#home-box [data-hm-sc]").forEach((b) => {
      const k = b.dataset.hmSc, src = (c.ib || {})[k], n = src ? valoreBadge(src) : 0; let x = b.querySelector(".gs-bdg");
      if (!n) { if (x) x.remove(); return; } if (!x) { x = document.createElement("i"); b.style.position = "relative"; b.appendChild(x); }
      x.className = "gs-bdg gs-ic"; x.textContent = n > 99 ? "99+" : String(n);
    });
  }
  try { let tb = null; new MutationObserver(() => { clearTimeout(tb); tb = setTimeout(badgeIcone, 200); }).observe($("#home-box") || document.body, { childList: true, subtree: true }); } catch (e) { /* senza badge */ }
  let ps = null, ultimoSwipe = 0;
  document.addEventListener("pointerdown", (e) => { const b = e.target.closest && e.target.closest("#home-box [data-hm-sc]"); ps = b && (cfg().ic || {})[b.dataset.hmSc] ? { k: b.dataset.hmSc, x: e.clientX, y: e.clientY, t: Date.now() } : null; }, true);
  document.addEventListener("pointerup", (e) => {
    if (!ps) return; const d = ps; ps = null; const dy = e.clientY - d.y, dx = e.clientX - d.x;
    if (dy < -45 && Math.abs(dx) < 35 && Date.now() - d.t < 500) { ultimoSwipe = Date.now(); esegui((cfg().ic || {})[d.k]); }
  }, true);
  document.addEventListener("click", (e) => { if (Date.now() - ultimoSwipe < 400) { e.preventDefault(); e.stopPropagation(); } }, true);
  function impostaIcona(k, campo, v) { const c = cfg(); c[campo] = c[campo] || {}; if (v) c[campo][k] = v; else delete c[campo][k]; salva(c); badgeIcone(); }
  // ---- pannello ----
  function apri() {
    let o = $("#gs-ov"); if (!o) { o = document.createElement("div"); o.id = "gs-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Gesti e schede"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; render();
  }
  function chiudi() { const o = $("#gs-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  function render() {
    const o = $("#gs-ov"); if (!o) return; const c = cfg();
    const sel = (k, L, v) => `<select data-gs="${k}">${L.map(([a, t]) => `<option value="${a}"${String(v) === String(a) ? " selected" : ""}>${t}</option>`).join("")}</select>`;
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>Gesti e schede</b><button class="mini" data-gs-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Idee prese dai launcher Android (gesti, effetti, badge, griglia), rifatte da zero. Tutto si può ripristinare.</p>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Doppio tocco sulla barra in alto</b>${sel("dt", AZIONI, c.dt)}</div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><label class="ass-chk"><input type="checkbox" data-gs-scorri${c.scorri ? " checked" : ""}> Scorri di lato sullo sfondo per cambiare scheda</label><small class="ass-nota">Non scatta su mappe, 3D, campi di testo e liste che scorrono di lato.</small></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Effetto quando cambi scheda</b>${sel("eff", [["", "Nessuno"], ["fade", "Dissolvenza"], ["slide", "Scorrimento"], ["zoom", "Zoom"]], c.eff)}</div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Badge sulla barra in basso</b>${sel("bdg", [["num", "Numero"], ["punto", "Solo un punto"], ["off", "Nessuno"]], c.bdg)}<small class="ass-nota">Studio: scadenze passate · Cerca: notizie nuove · Altro: cose da approvare.</small></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Colonne della griglia di Altro</b>${sel("alCol", [[2, "2"], [3, "3"], [4, "4"]], c.alCol)}</div>
      <button class="mini" data-gs-rip>Ripristina il predefinito</button></div>`;
  }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-gs-apri]")) { apri(); return; } if (!b("#gs-ov")) return;
    if (b("[data-gs-x]")) { chiudi(); return; }
    if (b("[data-gs-rip]")) { localStorage.removeItem(K); applica(); render(); }
  });
  document.addEventListener("change", (e) => {
    const t = e.target; if (!t.closest || !t.closest("#gs-ov")) return; const c = cfg();
    if ("gs" in t.dataset) { const k = t.dataset.gs; c[k] = k === "alCol" ? +t.value : t.value; } else if ("gsScorri" in t.dataset) c.scorri = t.checked; else return;
    salva(c); applica(); render();
  });
  window.Gesti = { AZIONI, SORG, impostaIcona, badgeIcone, cfg, salva, applica, esegui, apri, chiudi, badge, conta };
})();
