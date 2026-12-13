/* ✋ Trascinamento diretto (v362, richiesta di Francesco): tieni premuto su un riquadro, una tessera o un'icona e, senza lasciare, trascinalo: si sposta come sulla home dei Samsung.
   Tocco lungo SENZA muoverti = menu a pressione lunga (come prima). Tocco lungo + movimento = trascinamento.
   Funziona su: riquadri della Home, tessere delle funzioni agganciate, barra in basso, aree di Altro, blocchi di Notizie/Cerca/Studio.
   Mentre trascini: copia sollevata sotto il dito, linea dove cadrà, scorrimento automatico ai bordi. Dopo: avviso con «Annulla».
   Lo scorrimento normale della pagina non cambia (si arma solo dopo ~0,3 s fermo). Si spegne da Aspetto («Trascinamento con pressione lunga»). */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const J = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const attivo = () => (!window.EdOn || window.EdOn()) && J("trascina_off", false) !== true && document.body.dataset.tab !== undefined;
  const ARMA_MS = () => { const a = J("aspetto", {}); const lp = +(a && a.lpms) || 550; return Math.max(180, Math.min(320, Math.round(lp * 0.6))); };
  const bloccoTab = (tab) => ({ nome: "blocchi di " + tab, cont: () => $(window.Modifica.tabs[tab][0]), item: (c) => [...c.children].filter((e) => e.nodeType === 1 && !e.hasAttribute("data-mod-ui") && e.offsetHeight > 0), key: (el) => window.Modifica.chiaveDi(tab, el), salva: (K) => window.Modifica.riordina(tab, K), solo: "[data-mod-entra]" });
  const ADATTATORI = [
    { nome: "riquadri della Home", cont: () => $("#home-box"), item: (c) => [...c.querySelectorAll(":scope > .hm-w[data-hm-w]")], key: (el) => el.dataset.hmW, protegge: "button,input,textarea,select,a,.hm-menu-riq,.wd-bar",
      salva(K) { const H = window.HOME; if (!H) return; const O = H.ordine(H.studio()); let i = 0; const merged = O.ord.map((k) => (K.includes(k) ? K[i++] : k)); H.scrivi("home_w", { ord: merged, off: O.off }); H.disegna(); } },
    { nome: "funzioni della Home", cont: (el) => el.closest(".hm-fn"), item: (c) => [...c.querySelectorAll(":scope > [data-hm-fn]")], key: (el) => el.dataset.hmFn, salva(K) { if (window.Funzioni) window.Funzioni.setPin(K); if (window.HOME) window.HOME.disegna(); } },
    { nome: "barra in basso", cont: () => $(".bottom"), item: (c) => [...c.querySelectorAll(":scope > button[data-tab]")], key: (el) => el.dataset.tab, salva(K) { const A = window.Aspetto; if (!A) return; const a = A.leggi(); a.bord = K.slice(); A.salva(a); A.applica(); } },
    { nome: "aree di Altro", cont: () => $(".al-griglia"), item: (c) => [...c.querySelectorAll(":scope > .al-tile")], key: (el) => el.dataset.area, salva(K) { const A = window.Aspetto; if (!A) return; const a = A.leggi(); const resto = (a.alOrd || []).filter((k) => !K.includes(k)); a.alOrd = K.concat(resto); A.salva(a); if (window.Altro && window.Altro.mostraHub) window.Altro.mostraHub(); } },
  ];
  function adattatoreDi(el) {
    for (const A of [ADATTATORI[1], ADATTATORI[2], ADATTATORI[3], ADATTATORI[0]]) { const sel = { "riquadri della Home": "#home-box > .hm-w[data-hm-w]", "funzioni della Home": ".hm-fn > [data-hm-fn]", "barra in basso": ".bottom > button[data-tab]", "aree di Altro": ".al-griglia > .al-tile" }[A.nome]; const it = el.closest(sel); if (it) return { A, it }; }
    if (window.Modifica) for (const tab of Object.keys(window.Modifica.tabs)) { const c = $(window.Modifica.tabs[tab][0]); if (c && c.contains(el) && !(window.Modifica._stato().edit)) { let it = el; while (it && it.parentElement !== c) it = it.parentElement; if (it && !it.hasAttribute("data-mod-ui") && it.offsetHeight < innerHeight * 0.6 && document.body.dataset.tab === tab) return { A: bloccoTab(tab), it }; } }
    return null;
  }
  // ordine di lettura (alto→basso, poi sinistra→destra) delle voci visibili: funziona anche con CSS «order»
  const lettura = (items) => items.map((el) => ({ el, r: el.getBoundingClientRect() })).sort((a, b) => (Math.abs(a.r.top - b.r.top) > 14 ? a.r.top - b.r.top : a.r.left - b.r.left));
  let S = null, armato = null, blocca = false;
  function pulisci() { if (S) { if (S.ghost) S.ghost.remove(); if (S.linea) S.linea.remove(); if (S.it) S.it.classList.remove("td-src"); if (S.raf) cancelAnimationFrame(S.raf); } S = null; document.body.classList.remove("td-on"); }
  function destinazione() {
    const L = lettura(S.items.filter((e) => e !== S.it)), x = S.x, y = S.y; if (!L.length) return { i: 0, ref: null, dopo: false };
    let best = null, bd = 1e12; L.forEach((o, i) => { const cx = (o.r.left + o.r.right) / 2, cy = (o.r.top + o.r.bottom) / 2, d = (x - cx) ** 2 + (y - cy) ** 2 * 1.2; if (d < bd) { bd = d; best = { i, o, cx, cy }; } });
    const stessaRiga = y > best.o.r.top - 6 && y < best.o.r.bottom + 6, dopo = stessaRiga && best.o.r.width < innerWidth * 0.8 ? x > best.cx : y > best.cy;
    return { i: best.i + (dopo ? 1 : 0), ref: best.o, dopo, L };
  }
  function linea(d) {
    if (!S.linea) { S.linea = document.createElement("div"); S.linea.className = "td-linea"; document.body.appendChild(S.linea); }
    if (!d.ref) { S.linea.style.display = "none"; return; } const r = d.ref.r, orizz = r.width < innerWidth * 0.8; S.linea.style.display = "block";
    if (orizz) { S.linea.style.cssText = `display:block;left:${(d.dopo ? r.right : r.left) - 2}px;top:${r.top}px;width:4px;height:${r.height}px`; } else { S.linea.style.cssText = `display:block;left:${r.left}px;top:${(d.dopo ? r.bottom : r.top) - 2}px;width:${r.width}px;height:4px`; }
  }
  function inizia(it, A, e) {
    const items = A.item(A.cont(it)); if (items.length < 2) return false;
    const r = it.getBoundingClientRect(), g = it.cloneNode(true); g.removeAttribute("id"); g.className += " td-ghost"; g.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${Math.min(r.height, 150)}px;overflow:hidden;margin:0;pointer-events:none;z-index:10080`;
    document.body.appendChild(g); it.classList.add("td-src"); document.body.classList.add("td-on");
    const prima = lettura(items).map((o) => A.key(o.el));
    S = { fisso: !!it.closest(".bottom,.top,[data-fisso]"), A, it, items, ghost: g, dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY, prima, w: r.width, h: r.height };
    if (navigator.vibrate) try { navigator.vibrate(14); } catch (x) { /* ok */ }
    const giro = () => { if (!S) return; const m = 84, top = 70; if (S.fisso) { /* barra fissa (dock): la pagina NON scorre mai durante lo spostamento */ } else if (S.y < top + m) window.scrollBy(0, -Math.ceil((top + m - S.y) / 6)); else if (S.y > innerHeight - m - 60) window.scrollBy(0, Math.ceil((S.y - (innerHeight - m - 60)) / 6)); const d = destinazione(); S.d = d; linea(d); S.raf = requestAnimationFrame(giro); };
    S.raf = requestAnimationFrame(giro); return true;
  }
  function muovi(e) { if (!S) return; S.x = e.clientX; S.y = e.clientY; S.ghost.style.left = e.clientX - S.dx + "px"; S.ghost.style.top = e.clientY - S.dy + "px"; }
  function fine(annulla) {
    if (!S) return; const { A, it, prima } = S, d = S.d || destinazione(); let K = null;
    if (!annulla && d.L) { const arr = d.L.map((o) => A.key(o.el)); arr.splice(d.i, 0, A.key(it)); K = arr; }
    pulisci(); blocca = true; setTimeout(() => { blocca = false; }, 350);
    if (K && K.join("|") !== prima.join("|")) { A.salva(K); if (window.Popup) window.Popup.toast("Spostato", { annulla: () => A.salva(prima) }); }
  }
  document.addEventListener("pointerdown", (e) => {
    clearTimeout(armato); armato = null; if (!attivo() || e.button > 0 || !e.target.closest || e.target.closest("#lp-menu,.pp-ov,#asp-ov,.sk-ov,#wd-ov,#sm-ov,#ic-ov,#ly-ov,#qui-ov,input,textarea,select")) return;
    const f = adattatoreDi(e.target); if (!f) return; if (f.A.protegge && e.target.closest(f.A.protegge)) return; if (f.A.solo && e.target.closest(f.A.solo)) return;
    const x0 = e.clientX, y0 = e.clientY, ev = e;
    armato = setTimeout(() => { armato = null; S = null; const ok = inizia(f.it, f.A, ev); if (ok) { S.pronto = true; S.x0 = x0; S.y0 = y0; } }, ARMA_MS());
    f.x0 = x0; f.y0 = y0; document._tdp = { x0, y0 };
  }, true);
  document.addEventListener("pointermove", (e) => {
    if (armato && document._tdp && Math.hypot(e.clientX - document._tdp.x0, e.clientY - document._tdp.y0) > 9) { clearTimeout(armato); armato = null; } // si muoveva prima: è uno scorrimento normale
    if (S) { e.preventDefault(); const m = $("#lp-menu"); if (m) { m.remove(); } muovi(e); }
  }, true);
  /* Sul telefono vero, appena il dito si muove Android spesso manda «pointercancel» (prende lui lo scorrimento): prima questo annullava lo spostamento e NIENTE si salvava.
     Ora il pointercancel non annulla: si continua con i tocchi (touchmove) e si salva al rilascio (touchend/pointerup). Solo Esc o il tocco di sistema annullano. */
  document.addEventListener("pointerup", () => { clearTimeout(armato); armato = null; if (S) fine(false); }, true);
  document.addEventListener("pointercancel", () => { clearTimeout(armato); armato = null; if (S) { S.cancellato = true; clearTimeout(S.sicuro); S.sicuro = setTimeout(() => { if (S && S.cancellato) fine(false); }, 700); } }, true);
  ["touchend", "touchcancel"].forEach((t) => document.addEventListener(t, () => { clearTimeout(armato); armato = null; if (S) fine(false); }, true));
  document.addEventListener("click", (e) => { if (blocca) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener("contextmenu", (e) => { if (S || armato) e.preventDefault(); }, true);
  document.addEventListener("touchmove", (e) => { if (!S) return; if (e.cancelable) e.preventDefault(); const t = e.touches && e.touches[0]; if (t) { if (S.sicuro) { clearTimeout(S.sicuro); S.sicuro = null; } muovi({ clientX: t.clientX, clientY: t.clientY }); } }, { passive: false, capture: true });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && S) fine(true); }, true);
  window.Trascina = { attivo, adattatori: ADATTATORI.map((a) => a.nome), _stato: () => !!S };
})();
