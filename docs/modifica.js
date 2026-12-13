/* ✎ Modalità modifica (v340): sposta, ingrandisci, rimpicciolisci o nascondi i BLOCCHI di Notizie, Cerca e Studio (idea da Home Up / Theme Park di Good Lock).
   Si lavora sui blocchi grandi della schermata (barra di ricerca, filtri, elenco…), mai sulle singole righe generate dai dati: l'elenco resta stabile.
   Ordine, misura e blocchi nascosti si salvano in `aspetto.blk`; «Ripristina questa schermata» o «Ripristina il predefinito» in Aspetto rimettono tutto com'era. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const TABS = { novita: ["#tab-novita", "Notizie"], archivio: ["#tab-archivio", "Cerca"], studio: ["#studio-box", "Studio"] };
  const ZOOM = [0.85, 1, 1.15, 1.3];
  const A = () => (window.Aspetto && window.Aspetto.leggi ? window.Aspetto.leggi() : { blk: {} });
  const salvaA = (a) => { if (window.Aspetto && window.Aspetto.salva) window.Aspetto.salva(a); };
  let edit = null, sel = null; // edit = nome del tab in modifica
  const blocchi = (tab) => { const c = $(TABS[tab][0]); return c ? [...c.children].filter((e) => e.nodeType === 1 && !e.hasAttribute("data-mod-ui")) : []; };
  // v372: la chiave di un blocco = nome + numero d'ordine TRA I BLOCCHI CON LO STESSO NOME (non la posizione assoluta): così resta uguale anche quando lo Studio
  // si ridisegna con più o meno blocchi (prima l'ordine «tornava come prima» perché la posizione cambiava)
  const nomeBlocco = (el) => el.id || ((el.className && String(el.className).split(/\s+/).filter((x) => x && !x.startsWith("mod-"))[0]) || el.tagName.toLowerCase());
  const chiaveLista = (B) => { const n = {}; return B.map((el) => { const b = nomeBlocco(el); if (el.id) return b; n[b] = (n[b] || 0) + 1; return b + ":" + (n[b] - 1); }); };
  const chiave = (el, i) => chiaveLista(blocchi(el.parentElement === $(TABS.novita[0]) ? "novita" : el.parentElement === $(TABS.archivio[0]) ? "archivio" : "studio"))[i];
  const chiavi = (tab) => chiaveLista(blocchi(tab));
  const conf = (tab) => { const b = (A().blk || {})[tab]; return { ord: (b && b.ord) || [], off: (b && b.off) || [], z: (b && b.z) || {} }; };
  function applica() {
    for (const tab of Object.keys(TABS)) {
      const c = $(TABS[tab][0]); if (!c) continue; const cf = conf(tab), usa = cf.ord.length || cf.off.length || Object.keys(cf.z).length;
      const B = blocchi(tab), K = chiaveLista(B);
      if (usa) { c.style.display = "flex"; c.style.flexDirection = "column"; } else if (c.dataset.modFlex) { c.style.display = ""; c.style.flexDirection = ""; }
      c.dataset.modFlex = usa ? "1" : "";
      B.forEach((el, i) => {
        const k = K[i], o = cf.ord.indexOf(k), nascosto = cf.off.includes(k), z = cf.z[k];
        el.style.order = usa ? String(o < 0 ? 500 + i : o) : "";
        el.style.zoom = z && z !== 1 ? String(z) : "";
        el.classList.toggle("mod-off", nascosto && edit !== tab);
        el.classList.toggle("mod-off-edit", nascosto && edit === tab);
        el.classList.toggle("mod-edit", edit === tab);
        el.classList.toggle("mod-sel", edit === tab && sel === k);
      });
    }
  }
  function aggiorna(tab, fn) { const a = A(); a.blk = a.blk || {}; const cf = conf(tab); fn(cf); a.blk[tab] = { ord: cf.ord, off: cf.off, z: cf.z }; salvaA(a); applica(); barra(); }
  function sposta(tab, dir) { const K = chiavi(tab); aggiorna(tab, (cf) => { const ord = K.slice().sort((x, y) => { const i = cf.ord.indexOf(x), j = cf.ord.indexOf(y); return (i < 0 ? 999 : i) - (j < 0 ? 999 : j); }); const i = ord.indexOf(sel), j = i + dir; if (i < 0 || j < 0 || j >= ord.length) return; [ord[i], ord[j]] = [ord[j], ord[i]]; cf.ord = ord; }); }
  function misura(tab, dir) { aggiorna(tab, (cf) => { const z = cf.z[sel] || 1, i = ZOOM.indexOf(z), n = ZOOM[Math.max(0, Math.min(ZOOM.length - 1, (i < 0 ? 1 : i) + dir))]; if (n === 1) delete cf.z[sel]; else cf.z[sel] = n; }); }
  function nascondi(tab) { aggiorna(tab, (cf) => { cf.off = cf.off.includes(sel) ? cf.off.filter((x) => x !== sel) : cf.off.concat(sel); }); }
  function azzera(tab) { const a = A(); if (a.blk) { delete a.blk[tab]; salvaA(a); } sel = null; applica(); barra(); }
  function barra() {
    let b = $("#mod-barra"); if (!edit) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("div"); b.id = "mod-barra"; b.setAttribute("data-mod-ui", ""); b.className = "mod-barra"; document.body.appendChild(b); }
    const cf = conf(edit), off = sel && cf.off.includes(sel);
    b.innerHTML = `<b>Modifica «${TABS[edit][1]}»</b><small>${sel ? "Blocco scelto: " + sel.split(":")[0] : "Tocca un blocco per sceglierlo"}</small>
      <div class="mod-az"><button data-mod="su"${sel ? "" : " disabled"}>↑ Su</button><button data-mod="giu"${sel ? "" : " disabled"}>↓ Giù</button><button data-mod="meno"${sel ? "" : " disabled"}>− Più piccolo</button><button data-mod="piu"${sel ? "" : " disabled"}>+ Più grande</button><button data-mod="off"${sel ? "" : " disabled"}>${off ? "Mostra" : "Nascondi"}</button></div>
      <div class="mod-az"><button data-mod="zero">Ripristina questa schermata</button><button class="on" data-mod="fine">Fatto</button></div>`;
  }
  function entra(tab) { if (!TABS[tab]) return; edit = tab; sel = null; if (window.vaiTab) window.vaiTab(tab); const ov = document.getElementById("asp-ov"); if (ov) ov.remove(); document.body.style.overflow = ""; setTimeout(() => { applica(); barra(); window.scrollTo(0, 0); }, 150); }
  function esci() { const t = edit; edit = null; sel = null; applica(); barra(); return t; }
  document.addEventListener("click", (e) => {
    const m = e.target.closest && e.target.closest("[data-mod]");
    if (m) { e.preventDefault(); e.stopPropagation(); const v = m.dataset.mod; if (v === "su") sposta(edit, -1); else if (v === "giu") sposta(edit, 1); else if (v === "meno") misura(edit, -1); else if (v === "piu") misura(edit, 1); else if (v === "off") nascondi(edit); else if (v === "zero") azzera(edit); else if (v === "fine") esci(); return; }
    const e1 = e.target.closest && e.target.closest("[data-mod-entra]"); if (e1) { entra(e1.dataset.modEntra); return; }
    if (!edit) return;
    const c = $(TABS[edit][0]); if (!c || !c.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation(); // in modifica i tocchi scelgono il blocco, non aprono nulla
    let el = e.target; while (el && el.parentElement !== c) el = el.parentElement; if (!el) return;
    const B = blocchi(edit), i = B.indexOf(el); if (i < 0) return; sel = chiaveLista(B)[i]; applica(); barra();
  }, true);
  // quando la schermata si ridisegna (nuove notizie, sezioni dello Studio) si rimettono ordine e misure
  let t0 = null; const riap = () => { applica(); /* subito, prima del disegno: niente lampo del vecchio ordine */ };
  const avvia = () => { for (const tab of Object.keys(TABS)) { const c = $(TABS[tab][0]); if (c) try { new MutationObserver(riap).observe(c, { childList: true }); } catch (e) { /* senza osservatore si riapplica ai cambi di scheda */ } } applica(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", avvia); else avvia();
  document.addEventListener("click", () => { queueMicrotask(applica); setTimeout(applica, 200); });
  // trascinamento diretto (trascina.js): ordine nuovo dei blocchi, dall'alto in basso
  const chiaveDi = (tab, el) => { const B = blocchi(tab); return chiaveLista(B)[B.indexOf(el)]; };
  const mostra = (tab, k) => aggiorna(tab, (cf) => { cf.off = cf.off.filter((x) => x !== k); });
  const riordina = (tab, K) => aggiorna(tab, (cf) => { cf.ord = K.slice(); });
  window.Modifica = { chiaveDi, mostra, riordina, tabs: TABS, entra, esci, applica, chiavi, conf, _stato: () => ({ edit, sel }) };
})();
