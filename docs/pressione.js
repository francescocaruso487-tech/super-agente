/* 👆 Menu a pressione lunga (v345, richiesta di Francesco 13/12: come Telegram e le app Samsung).
   Tenendo premuto circa mezzo secondo su un elemento compare un piccolo menu con le azioni utili (quelle che l'elemento già offre: apri, modifica,
   fissa, elimina con la SUA conferma; copia, condividi) e «Personalizza questo elemento» (dimensione, colore, nome, nascondi) con regole per elemento
   salvate in `el_regole` e ripristinabili una per una. Si accende e regola da «Personalizza tutto». Non scatta durante lo scorrimento, nei campi di testo,
   sulle mappe/3D, nella modalità modifica e sui riquadri della Home (che hanno già il loro menu). */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const K = "el_regole";
  const esc = (x) => String(x == null ? "" : x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const reg = () => { try { return JSON.parse(localStorage.getItem(K) || "{}"); } catch (e) { return {}; } };
  const salvaReg = (r) => { try { localStorage.setItem(K, JSON.stringify(r)); } catch (e) { /* pieno */ } };
  const imp = () => (window.Aspetto && Aspetto.leggi ? Aspetto.leggi() : {}) || {};
  const attivo = () => imp().lp !== false;
  const durata = () => Math.max(300, Math.min(1500, +imp().lpms || 550));
  const PROTETTI = "#lp-menu,#asp-ov,#mod-barra,input,textarea,select,[contenteditable=true],.ol-viewport,.bim-c,.vis-c,.bottom,.sk-top";
  const ELEM = "button,.card,.al-tile,.ui-riga,.chip,h1,h2,h3,.msg,.ass-riga,.ass-faldone,.ass-scheda,.card-mini,.po-t,[data-pid]";
  const VIETATI_TAG = /^(html|body|main)$/i;

  // chiave stabile dell'elemento: #id, oppure percorso corto dal genitore con id
  function chiave(el) {
    if (!el || VIETATI_TAG.test(el.tagName)) return null;
    if (el.id && /^[\w-]+$/.test(el.id)) return "#" + el.id;
    // v350: un attributo data-* con valore proprio (es. data-hm-prof="risparmio") identifica l'elemento anche se la schermata si ridisegna o cambia l'ordine
    for (const at of Array.from(el.attributes)) {
      if (/^data-(?!lp)/.test(at.name) && /^[\w:.-]{1,40}$/.test(at.value) && at.value) { const sel = el.tagName.toLowerCase() + "[" + at.name + '="' + at.value + '"]'; try { if (document.querySelectorAll(sel).length === 1) return sel; } catch (e) { /* prova il percorso */ } }
    }
    const p = []; let n = el;
    for (let i = 0; i < 7 && n && !VIETATI_TAG.test(n.tagName); i++) {
      if (n.id && /^[\w-]+$/.test(n.id)) { p.unshift("#" + n.id); return p.join(">"); }
      const sib = n.parentElement ? Array.from(n.parentElement.children).filter((c) => c.tagName === n.tagName) : [n];
      p.unshift(n.tagName.toLowerCase() + ":nth-of-type(" + (sib.indexOf(n) + 1) + ")"); n = n.parentElement;
    }
    return null;
  }
  const trova = (k) => { try { return document.querySelector(k); } catch (e) { return null; } };
  const nodoTesto = (el) => Array.from(el.childNodes).find((n) => n.nodeType === 3 && n.nodeValue.trim().length > 1);

  function applicaUno(k, r) {
    const el = trova(k); if (!el) return;
    if (r.z && r.z !== 1) el.style.zoom = r.z; else el.style.removeProperty("zoom");
    if (r.h != null) el.style.filter = `hue-rotate(${r.h}deg)`; else el.style.removeProperty("filter");
    el.classList.toggle("lp-off", !!r.off);
    if (r.nome) { const t = nodoTesto(el); if (t) { if (el.dataset.lpOrig == null) el.dataset.lpOrig = t.nodeValue; t.nodeValue = " " + r.nome + " "; } }
    else if (el.dataset.lpOrig != null) { const t = nodoTesto(el); if (t) t.nodeValue = el.dataset.lpOrig; delete el.dataset.lpOrig; }
  }
  function toglli(k) { const el = trova(k); if (!el) return; el.style.removeProperty("zoom"); el.style.removeProperty("filter"); el.classList.remove("lp-off"); if (el.dataset.lpOrig != null) { const t = nodoTesto(el); if (t) t.nodeValue = el.dataset.lpOrig; delete el.dataset.lpOrig; } }
  let tm = null;
  function applicaTutte() { const R = reg(); Object.keys(R).forEach((k) => applicaUno(k, R[k])); }
  let dentro = false;
  function schedula() { if (dentro) return; dentro = true; try { applicaTutte(); } finally { dentro = false; } } // v350: subito (prima che il telefono disegni), niente più «lampo» del nome vecchio
  function imposta(k, patch) {
    const el0 = trova(k);
    if (patch && patch.off && el0) patch = Object.assign({ lab: titoloEl(el0) }, patch); // il nome resta, così lo ritrovi in «Tolti»
    if (el0 && el0.dataset && el0.dataset.hmProf && "nome" in patch && window.HOME && HOME.rinominaProfilo) { HOME.rinominaProfilo(el0.dataset.hmProf, patch.nome || ""); const R0 = reg(), r0 = Object.assign({}, R0[k] || {}); delete r0.nome; if (r0.off || (r0.z && r0.z !== 1) || r0.h != null) R0[k] = r0; else delete R0[k]; salvaReg(R0); return; }
    const R = reg(), r = Object.assign({}, R[k] || {}, patch); if (!r.off && (!r.z || r.z === 1) && r.h == null && !r.nome) delete R[k]; else R[k] = r; salvaReg(R); if (R[k]) applicaUno(k, R[k]); else toglli(k); }
  function ripristina(k) { const e1 = trova(k); if (e1 && e1.dataset && e1.dataset.hmProf && window.HOME && HOME.rinominaProfilo) HOME.rinominaProfilo(e1.dataset.hmProf, ""); const R = reg(); delete R[k]; salvaReg(R); toglli(k); }
  function ripristinaTutte() { Object.keys(reg()).forEach(toglli); salvaReg({}); localStorage.removeItem("home_prof_nomi"); if (window.aggiornaHome) window.aggiornaHome(); }

  // ---- menu ----
  let menu = null, elCorrente = null, kCorrente = null;
  function chiudi() { if (menu) { menu.remove(); menu = null; } document.removeEventListener("pointerdown", fuori, true); }
  function fuori(e) { if (menu && !menu.contains(e.target)) { chiudi(); e.preventDefault(); e.stopPropagation(); } }
  const vib = () => { try { navigator.vibrate && navigator.vibrate(14); } catch (e) { /* senza vibrazione */ } };
  function azioniEsistenti(el) {
    // le azioni che l'elemento offre già (con la SUA conferma): modifica, fissa, elimina
    const B = Array.from(el.querySelectorAll("button,[role=button]")).filter((b) => !b.disabled);
    const trovaB = (re) => B.find((b) => re.test((b.getAttribute("aria-label") || "") + " " + (b.title || "") + " " + (b.textContent || "")));
    const o = [];
    const m = trovaB(/modific|✏|edit/i), f = trovaB(/fiss|pin|📌/i), d = trovaB(/elimin|cancell|rimuov|🗑|cestin/i);
    if (m) o.push(["Modifica", () => m.click()]); if (f) o.push(["Fissa in alto", () => f.click()]); if (d) o.push(["Elimina…", () => d.click(), true]);
    return o;
  }
  function condividi(testo, url) { if (navigator.share) navigator.share({ text: testo, url: url || undefined }).catch(() => {}); else copia((url ? url + "\n" : "") + testo); }
  function copia(t) { try { navigator.clipboard.writeText(t); } catch (e) { /* senza appunti */ } }
  function sceltaElementi(target) {
    const el0 = target.closest(ELEM) || target, el = el0.matches("h1,h2,h3,.chip") ? (el0.closest(".card,.ass-riga,.ass-faldone,.msg,[data-pid]") || el0) : el0, A = [];
    const link = (target.closest("a[href]") || el.querySelector("a[href]")), titolo = (el.querySelector("h2,h3,b") || el).textContent.trim().slice(0, 140);
    if (el.matches(".msg")) {
      const tx = el.innerText.trim();
      A.push(["Copia il testo", () => copia(tx)], ["Condividi", () => condividi(tx)], ["Seleziona il testo", () => { el.classList.add("lp-sel"); const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }]);
    } else {
      if (link && link.href && /^https?:/.test(link.href)) A.push(["Apri il link", () => window.open(link.href, "_blank")], ["Copia il link", () => copia(link.href)], ["Condividi", () => condividi(titolo, link.href)]);
      else if (el.matches("[data-pid],.ass-riga,.card,.al-tile,.ui-riga")) A.push(["Apri", () => el.click()]);
      if (el.matches(".card,.card-mini") && titolo) A.push(["Copia il titolo", () => copia(titolo)]);
      A.push(...azioniEsistenti(el));
    }
    return { el, A };
  }
  // titolo del menu: aria-label, poi la prima riga di testo VISIBILE (innerText separa i blocchi: niente parole incollate)
  function titoloEl(e) {
    const a = (e.getAttribute("aria-label") || "").trim(); if (a) return a.slice(0, 38);
    const riga = String(e.innerText || e.textContent || "").split(/\n+/).map((x) => x.trim()).filter(Boolean)[0] || "Elemento"; return riga.replace(/\s+/g, " ").slice(0, 38);
  }
  function disegna(sub) {
    if (!menu) return; menu.classList.toggle("lp-foglio", !!sub && sub !== "info");
    const k = kCorrente, r = (reg()[k] || {}), e = elCorrente;
    if (!sub) {
      const { A } = sceltaElementi(e);
      menu.innerHTML = `<b class="lp-t">${esc(titoloEl(e))}</b>` +
        A.map((a, i) => `<button class="lp-b${a[2] ? " lp-peg" : ""}" data-lp-a="${i}">${esc(a[0])}</button>`).join("") +
        `<button class="lp-b" data-lp-pers>Personalizza questo elemento…</button>${window.Gesti && e.closest("[data-hm-sc],.ui-riga,.bottom button,.chip,.cmd-k,.hm-sc,#home-box button[data-hm-tab],.sm-az") ? `<button class="lp-b" data-lp-ic>Gesto e badge di questa icona…</button>` : ""}${window.Collegati && window.Collegati.possibile(e) ? `<button class="lp-b" data-lp-col>Collegati…</button>` : ""}${window.Funzioni && window.Funzioni.di(e) ? `<button class="lp-b" data-lp-pin>${window.Funzioni.agganciata(window.Funzioni.di(e).id) ? "Stacca dalla Home" : "Aggancia alla Home"}</button>` : ""}${window.IconeMie && window.IconeMie.holder(e) ? `<button class="lp-b" data-lp-ico>Cambia questa icona…</button>` : ""}<button class="lp-b" data-lp-qui>Personalizza questa schermata…</button><button class="lp-b" data-lp-lay>Layout di questa schermata…</button><button class="lp-b" data-lp-icst>Stile di tutte le icone…</button><button class="lp-b" data-lp-tutto>Personalizza tutto</button>` +
        (Modifica_ok(e) ? `<button class="lp-b" data-lp-mod>Sposta e ridimensiona la schermata</button>` : "") +
        `<button class="lp-b" data-lp-info>Informazioni</button>`;
      menu._A = A;
    } else if (sub === "pers") {
      menu.innerHTML = `<b class="lp-t">Personalizza</b>` + (k ? `
        <small>Dimensione</small><div class="lp-r">${[[0.85, "Piccolo"], [1, "Normale"], [1.15, "Grande"], [1.3, "Molto"]].map(([v, t]) => `<button class="lp-c${(r.z || 1) === v ? " on" : ""}" data-lp-z="${v}">${t}</button>`).join("")}</div>
        <small>Colore</small><div class="lp-r">${[["Nessuno", null], ["Caldo", 150], ["Verde", 80], ["Blu", 200], ["Viola", 260], ["Rosa", 320]].map(([t, h]) => `<button class="lp-c${(r.h == null ? null : r.h) === h ? " on" : ""}" data-lp-h="${h}">${t}</button>`).join("")}</div>
        ${nodoTesto(e) ? `<small>Nome</small><div class="lp-r"><input id="lp-nome" value="${esc(r.nome || "")}" placeholder="Nuovo nome" maxlength="30"><button class="lp-c" data-lp-nome>Cambia</button></div>` : ""}
        <button class="lp-b" data-lp-off>${r.off ? "Mostra di nuovo" : "Nascondi questo elemento"}</button>
        <button class="lp-b lp-peg" data-lp-rip>Ripristina questo elemento</button>` : `<p class="lp-n">Questo elemento non si può personalizzare da solo. Usa «Sposta e ridimensiona la schermata» o «Personalizza tutto».</p>`) +
        `<button class="lp-b" data-lp-indietro>‹ Indietro</button>`;
    } else if (sub === "ic") {
      const ic = e.closest("[data-hm-sc],.ui-riga,.bottom button,.chip,.cmd-k,.hm-sc,#home-box button[data-hm-tab],.sm-az"), kk = ic ? Gesti.chiaveEl(ic) : "", c = Gesti.cfg(), AZ = Gesti.azioni();
      const riga = (tit, att, attr) => `<small>${tit}</small><div class="lp-r">${AZ.map(([a, t]) => `<button class="lp-c${(att || "") === a ? " on" : ""}" ${attr}="${esc(a)}">${esc(t)}</button>`).join("")}</div>`, gx = (c.gx || {})[kk] || {};
      menu.innerHTML = `<b class="lp-t">Questa voce</b>` + riga("Scorri in su per…", (c.ic || {})[kk], "data-lp-icg") + riga("Scorri in giù per…", gx.giu, "data-lp-gx-giu") + riga("Scorri a sinistra per…", gx.sx, "data-lp-gx-sx") + riga("Scorri a destra per…", gx.dx, "data-lp-gx-dx") + `<small>Badge</small><div class="lp-r">${Gesti.SORG.map(([a, t]) => `<button class="lp-c${((c.ib || {})[kk] || "") === a ? " on" : ""}" data-lp-icb="${a}">${esc(t)}</button>`).join("")}</div><button class="lp-b" data-lp-indietro>‹ Indietro</button>`; menu._ic = kk;
    } else if (sub === "info") {
      const r2 = e.getBoundingClientRect();
      menu.innerHTML = `<b class="lp-t">Informazioni</b><p class="lp-n">${esc(e.tagName.toLowerCase() + (e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).slice(0, 3).join(".") : ""))}<br>${Math.round(r2.width)} × ${Math.round(r2.height)} px<br>${k ? "Regola salvata: " + (reg()[k] ? "sì" : "no") : "Non personalizzabile da solo"}</p><button class="lp-b" data-lp-indietro>‹ Indietro</button>`;
    }
    posiziona();
  }
  const Modifica_ok = (e) => !!(window.Modifica && e.closest("#tab-novita,#tab-archivio,#studio-box"));
  function posiziona() {
    if (!menu || !elCorrente) return;
    if (menu.classList.contains("lp-foglio")) { // foglio in basso: l'elemento che modifichi resta visibile sopra
      ["left", "top", "width"].forEach((x) => menu.style.removeProperty(x)); const alto = menu.offsetHeight, rr = elCorrente.getBoundingClientRect(), lim = innerHeight - alto - 12;
      if (rr.bottom > lim) { try { window.scrollBy(0, Math.min(rr.bottom - lim, Math.max(0, rr.top - 90))); } catch (x) { /* ok */ } }
      return;
    }
    const r = elCorrente.getBoundingClientRect(), w = Math.min(280, innerWidth - 16);
    menu.style.width = w + "px"; menu.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px";
    const h = menu.offsetHeight, sotto = r.bottom + 8 + h < innerHeight - 8; menu.style.top = Math.max(8, sotto ? r.bottom + 8 : Math.min(innerHeight - h - 8, r.top - h - 8)) + "px";
  }
  function apri(target) {
    chiudi(); const { el } = sceltaElementi(target); elCorrente = el; kCorrente = chiave(el);
    menu = document.createElement("div"); menu.id = "lp-menu"; menu.setAttribute("role", "menu"); document.body.appendChild(menu); disegna();
    setTimeout(() => document.addEventListener("pointerdown", fuori, true), 0); vib();
  }
  // ---- gesto ----
  let t0 = null, x0 = 0, y0 = 0, bersaglio = null, appenaAperto = 0;
  const annulla = () => { clearTimeout(t0); t0 = null; };
  document.addEventListener("pointerdown", (e) => {
    annulla(); if (!attivo() || e.button > 0 || !e.target.closest) return;
    if (e.target.closest("#home-box .hm-w[data-hm-w]") && !e.target.closest("button")) return; // sui riquadri vale il menu della Home
    if (e.target.closest(PROTETTI) || document.body.classList.contains("mod-on")) return;
    bersaglio = e.target; x0 = e.clientX; y0 = e.clientY;
    t0 = setTimeout(() => { t0 = null; if (bersaglio && bersaglio.isConnected) { appenaAperto = Date.now(); apri(bersaglio); } }, durata());
  }, true);
  document.addEventListener("pointermove", (e) => { if (t0 && Math.hypot(e.clientX - x0, e.clientY - y0) > 9) annulla(); }, true);
  ["pointerup", "pointercancel", "scroll", "wheel", "touchmove"].forEach((n) => document.addEventListener(n, annulla, { capture: true, passive: true }));
  // il tocco che chiude il gesto non deve far scattare il pulsante premuto
  document.addEventListener("click", (e) => { if (Date.now() - appenaAperto < 450 && !e.target.closest("#lp-menu")) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener("contextmenu", (e) => { if (attivo() && menu) e.preventDefault(); }, true);

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#lp-menu [data-lp-a],#lp-menu [data-lp-pers],#lp-menu [data-lp-tutto],#lp-menu [data-lp-qui],#lp-menu [data-lp-ic],#lp-menu [data-lp-icg],#lp-menu [data-lp-icb],#lp-menu [data-lp-ico],#lp-menu [data-lp-pin],#lp-menu [data-lp-col],#lp-menu [data-lp-lay],#lp-menu [data-lp-icst],#lp-menu [data-lp-gx-giu],#lp-menu [data-lp-gx-sx],#lp-menu [data-lp-gx-dx],#lp-menu [data-lp-mod],#lp-menu [data-lp-info],#lp-menu [data-lp-indietro],#lp-menu [data-lp-z],#lp-menu [data-lp-h],#lp-menu [data-lp-nome],#lp-menu [data-lp-off],#lp-menu [data-lp-rip]"); if (!b || !menu) return;
    const d = b.dataset, k = kCorrente;
    if (d.lpA != null) { const a = menu._A[+d.lpA], el = elCorrente; chiudi(); if (a) a[1](el); return; }
    if (d.lpPers != null) { disegna("pers"); return; }
    if (d.lpInfo != null) { disegna("info"); return; }
    if (d.lpIndietro != null) { disegna(); return; }
    if (d.lpIc != null) { disegna("ic"); return; }
    if (d.lpIcg != null) { Gesti.impostaIcona(menu._ic, "ic", d.lpIcg); disegna("ic"); return; }
    for (const dir of ["giu", "sx", "dx"]) { const v = d["lpGx" + dir[0].toUpperCase() + dir.slice(1)]; if (v != null) { Gesti.impostaIcona(menu._ic, dir, v); disegna("ic"); return; } }
    if (d.lpIcb != null) { Gesti.impostaIcona(menu._ic, "ib", d.lpIcb); disegna("ic"); return; }
    if (d.lpCol != null) { const el = elCorrente; chiudi(); window.Collegati.apri(el); return; }
    if (d.lpPin != null) { const f = window.Funzioni.di(elCorrente); chiudi(); if (f) { const era = window.Funzioni.agganciata(f.id); era ? window.Funzioni.stacca(f.id) : window.Funzioni.aggancia(f.id); window.Popup && window.Popup.toast(era ? "Tolta dalla Home" : "Agganciata alla Home", { annulla: () => (era ? window.Funzioni.aggancia(f.id) : window.Funzioni.stacca(f.id)) }); } return; }
    if (d.lpIco != null) { const el = elCorrente; chiudi(); window.IconeMie.scegli(el); return; }
    if (d.lpLay != null) { chiudi(); window.Layout.apri(); return; }
    if (d.lpIcst != null) { chiudi(); window.IconeMie.apri(); return; }
    if (d.lpQui != null) { chiudi(); apriQui(); return; }
    if (d.lpTutto != null) { chiudi(); if (window.Aspetto) Aspetto.apri(); return; }
    if (d.lpMod != null) { const tab = (elCorrente.closest("#tab-novita") ? "novita" : elCorrente.closest("#tab-archivio") ? "archivio" : "studio"); chiudi(); Modifica.entra(tab); return; }
    if (!k) return;
    if (d.lpZ != null) imposta(k, { z: +d.lpZ });
    else if (d.lpH != null) imposta(k, { h: d.lpH === "null" || d.lpH === "" ? null : +d.lpH });
    else if (d.lpNome != null) { const v = ($("#lp-nome", menu) || {}).value; imposta(k, { nome: (v || "").trim().slice(0, 30) || null }); }
    else if (d.lpOff != null) { const o = !(reg()[k] || {}).off; imposta(k, { off: o }); if (o) { chiudi(); return; } }
    else if (d.lpRip != null) { ripristina(k); }
    disegna("pers");
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") chiudi(); });


  // ---- 🎛 Personalizza qui (v345): pannello basso con ANTEPRIMA dal vivo; Applica / Annulla / Ripristina ----
  const SWQ = [["Blu", 215], ["Viola", 265], ["Rosa", 335], ["Rosso", 5], ["Arancio", 25], ["Verde", 145], ["Acqua", 185], ["Grafite", 220]];
  const NOMI_AREA = { home: "Home", novita: "Notizie", studio: "Studio", archivio: "Cerca", altro: "Altro" };
  let snap = null, qMsg = "";
  const asp = () => window.Aspetto;
  function aspLeggi() { return asp() ? asp().leggi() : {}; }
  function aspScrivi(a) { asp().salva(a); asp().applica(); }
  function areaCorrente() { return document.body.dataset.tab || "home"; }
  function quiHtml() {
    const a = aspLeggi(), k = areaCorrente();
    a.ts = a.ts || {}; a.d = a.d || {}; a.col = a.col || {};
    const ts = +a.ts[k] || 1, d = +a.d[k] || 1, h = a.col[k];
    const rg = (lab, attr, min, max, step, v) => { const pc = Math.round(((v - min) / (max - min)) * 100); return `<label class="pn-r"><span>${lab}</span><input type="range" class="pn-sl" min="${min}" max="${max}" step="${step}" value="${v}" ${attr} style="--p:${pc}%"><output>${Math.round(v * 100)}%</output></label>`; };
    return `<i class="pn-man" aria-hidden="true"></i><div class="qui-t"><b>Personalizza: ${esc(NOMI_AREA[k] || k)}</b><small>Le modifiche si vedono subito qui sopra</small></div>
      <div class="pn-sez"><h4>Aspetto</h4>${rg("Testo", "data-qui-ts", 0.8, 1.4, 0.05, ts)}${rg("Spazi", "data-qui-d", 0.8, 1.4, 0.05, d)}${rg("Icone", "data-qui-ico", 0.8, 1.5, 0.1, a.ico || 1)}${rg("Angoli", "data-qui-r", 0.4, 1.5, 0.1, a.r == null ? 1 : a.r)}</div>
      <div class="pn-sez"><h4>Colore</h4><div class="pn-sw">${SWQ.map(([t, x]) => `<button class="pn-c${h === x ? " on" : ""}" data-qui-h="${x}" aria-label="${t}" title="${t}" style="--c:hsl(${x} 70% 45%)"></button>`).join("")}<button class="pn-c pn-tema${h == null ? " on" : ""}" data-qui-h="" aria-label="Del tema" title="Del tema"></button></div></div>
      <div class="pn-sez"><h4>Descrivi lo stile</h4><div class="pn-f"><input id="qui-desc" placeholder="«scuro, grande, verde»" maxlength="120"><button class="lp-c on" data-qui-desc>Applica</button></div><small data-qui-descm class="lp-n">${esc(qMsg)}</small></div>
      <div class="pn-sez"><h4>Altro</h4><div class="pn-go"><button data-qui-icone><b>Icone</b><small>stile, forma, colore</small></button><button data-qui-layout><b>Layout</b><small>griglia, lista, magazine…</small></button>${Modifica_tab(k) ? `<button data-qui-mod><b>Blocchi</b><small>sposta e ridimensiona</small></button>` : ""}<button data-qui-tutto><b>Tutto</b><small>tutte le impostazioni</small></button></div></div>
      <div class="qui-az pn-az"><button class="lp-c" data-qui-ann>Annulla</button><button class="lp-c" data-qui-rip>Ripristina</button><button class="lp-c on" data-qui-ok>Applica</button></div>`;
  }
  // ---- ✨ Descrivi il tuo stile (v349, idea da «Nova Agents»): parole chiave subito, senza IA; se non basta, l'IA propone e noi controlliamo i valori ----
  const COLORI = { verde: 145, blu: 215, azzurro: 195, rosso: 5, viola: 265, rosa: 335, arancio: 25, arancione: 25, acqua: 185, turchese: 185, grafite: 220, giallo: 45 };
  function stileDaParole(t) {
    const x = String(t || "").toLowerCase(), P = {}, k = areaCorrente(), has = (re) => re.test(x);
    if (has(/grand|legg|leggibil|ingrand|vista/)) { P.ts = 1.25; P.ico = 1.2; } if (has(/piccol|rimpicc|più contenuto/)) { P.ts = 0.9; }
    if (has(/compatt|dens|stretto|più cose/)) { P.d = 0.85; P.bar = "compatta"; } if (has(/spazios|ariosa|aria|respir/)) { P.d = 1.2; }
    if (has(/scur|nero|oled|amoled|notte/)) { P.amoled = true; } if (has(/arrotond|morbid|tond/)) { P.r = 1.4; P.fnt = "tondo"; } if (has(/squadr|spigol|netto/)) { P.r = 0.5; }
    if (has(/elegant|serif|classic[oa] elegante/)) P.fnt = "grazie"; if (has(/futurist|sci-?fi|avanguardia/)) P.fnt = "tech"; if (has(/geometric/)) P.fnt = "geo"; if (has(/tecnic|mono|ingegner/)) P.fnt = "mono"; if (has(/trasparen|vetro|vetr/)) P.trasp = 0.8; if (has(/stile classico|come prima|semplice/)) P.cls = true;
    for (const c of Object.keys(COLORI)) if (new RegExp("\\b" + c).test(x)) { P.col = COLORI[c]; break; }
    return Object.keys(P).length ? P : null;
  }
  const SIS_STILE = "Sei un assistente che sceglie impostazioni grafiche. Rispondi SOLO con un oggetto JSON, senza altro testo, usando solo queste chiavi facoltative: ts (0.8-1.4 dimensione testo), d (0.8-1.4 spazi), ico (0.8-1.5), r (0.4-1.5 angoli), col (0-360 tinta), amoled (true/false nero puro), trasp (0.5-1), bar (\"compatta\" o \"normale\"), fnt (\"\", \"tondo\", \"grazie\", \"mono\"), cls (true/false). Niente nomi di persone.";
  const cl = (v, a, b) => Math.max(a, Math.min(b, +v));
  function validaStile(o) {
    const P = {}; if (!o || typeof o !== "object") return null;
    if (o.ts != null) P.ts = cl(o.ts, 0.8, 1.4); if (o.d != null) P.d = cl(o.d, 0.8, 1.4); if (o.ico != null) P.ico = cl(o.ico, 0.8, 1.5); if (o.r != null) P.r = cl(o.r, 0.4, 1.5); if (o.col != null) P.col = Math.round(cl(o.col, 0, 360));
    if (typeof o.amoled === "boolean") P.amoled = o.amoled; if (o.trasp != null) P.trasp = cl(o.trasp, 0.5, 1); if (o.bar === "compatta" || o.bar === "normale") P.bar = o.bar; if (["", "tondo", "grazie", "mono", "tech", "geo", "pulito"].includes(o.fnt)) P.fnt = o.fnt; if (typeof o.cls === "boolean") P.cls = o.cls;
    for (const k of Object.keys(P)) if (typeof P[k] === "number" && !isFinite(P[k])) delete P[k];
    return Object.keys(P).length ? P : null;
  }
  function applicaStile(P) {
    const a = aspLeggi(), k = areaCorrente(); a.ts = a.ts || {}; a.d = a.d || {}; a.col = a.col || {};
    if (P.ts != null) a.ts[k] = P.ts; if (P.d != null) a.d[k] = P.d; if (P.col != null) a.col[k] = P.col;
    ["ico", "r", "amoled", "trasp", "bar", "fnt", "cls"].forEach((c) => { if (P[c] != null) a[c] = P[c]; });
    aspScrivi(a); rinfresca();
  }
  async function descrivi(testo) {
    let P = stileDaParole(testo), via = "parole";
    if (!P && window.DossierApi && DossierApi.haIA() && !DossierApi.riservato()) {
      try { const r = await DossierApi.rispondi("Descrizione dello stile voluto: " + String(testo).slice(0, 300), { senzaStoria: true, sistema: SIS_STILE, web: false }); const m = String(r.testo || "").match(/\{[\s\S]*\}/); P = m ? validaStile(JSON.parse(m[0])) : null; via = "IA"; } catch (e) { P = null; }
    }
    return P ? { P, via } : null;
  }
  const Modifica_tab = (k) => !!(window.Modifica && ["novita", "archivio", "studio"].includes(k));
  function apriQui() {
    chiudi(); if (!asp()) return; if ($("#qui-ov")) chiudiQui(false);
    snap = localStorage.getItem("aspetto");
    const o = document.createElement("div"); o.id = "qui-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Personalizza questa schermata");
    o.innerHTML = quiHtml(); document.body.appendChild(o); document.body.classList.add("qui-on");
  }
  function chiudiQui(annulla) {
    const o = $("#qui-ov"); if (!o) return;
    if (annulla) { if (snap == null) localStorage.removeItem("aspetto"); else localStorage.setItem("aspetto", snap); if (asp()) asp().applica(); }
    o.remove(); document.body.classList.remove("qui-on"); snap = null;
  }
  const rinfresca = () => { const o = $("#qui-ov"); if (o) { const y = o.scrollTop; o.innerHTML = quiHtml(); o.scrollTop = y; } };
  document.addEventListener("input", (e) => {
    const t = e.target; if (!t.closest || !t.closest("#qui-ov")) return; const a = aspLeggi(), k = areaCorrente(); a.ts = a.ts || {}; a.d = a.d || {};
    if ("quiTs" in t.dataset) a.ts[k] = +t.value; else if ("quiD" in t.dataset) a.d[k] = +t.value; else if ("quiIco" in t.dataset) a.ico = +t.value; else if ("quiR" in t.dataset) a.r = +t.value; else return;
    aspScrivi(a); const sm = t.parentElement.querySelector("output,small"); if (sm) sm.textContent = Math.round(+t.value * 100) + "%"; t.style.setProperty("--p", Math.round(((+t.value - +t.min) / (+t.max - +t.min)) * 100) + "%");
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest && e.target.closest("[data-qui-desc]")) { const v = ($("#qui-desc") || {}).value || ""; if (!v.trim()) return; qMsg = "Cerco le impostazioni…"; rinfresca(); descrivi(v).then((r) => { if (r) { qMsg = "Applicato (" + (r.via === "IA" ? "con l'IA" : "dalle parole") + "): guarda l'anteprima, poi Applica o Annulla."; applicaStile(r.P); } else { qMsg = "Non ho capito lo stile: prova con parole come «scuro», «grande», «verde», «compatto»."; rinfresca(); } }); return; }
    const b = e.target.closest && e.target.closest("#btn-qui,[data-qui-h],[data-qui-icone],[data-qui-layout],[data-qui-ok],[data-qui-ann],[data-qui-rip],[data-qui-mod],[data-qui-tutto]"); if (!b) return;
    if (b.id === "btn-qui") { if ($("#qui-ov")) chiudiQui(true); else apriQui(); return; }
    const d = b.dataset, k = areaCorrente();
    if (d.quiIcone != null) { chiudiQui(false); window.IconeMie && window.IconeMie.apri(); return; }
    if (d.quiLayout != null) { chiudiQui(false); window.Layout && window.Layout.apri(); return; }
    if (d.quiOk != null) { chiudiQui(false); return; }
    if (d.quiAnn != null) { chiudiQui(true); return; }
    if (d.quiMod != null) { chiudiQui(false); Modifica.entra(k); return; }
    if (d.quiTutto != null) { chiudiQui(false); asp().apri(); return; }
    const a = aspLeggi(); a.ts = a.ts || {}; a.d = a.d || {}; a.col = a.col || {};
    if (d.quiH != null) { if (d.quiH === "") delete a.col[k]; else a.col[k] = +d.quiH; }
    if (d.quiRip != null) { delete a.ts[k]; delete a.d[k]; delete a.col[k]; a.ico = 1; a.r = 1; }
    aspScrivi(a); rinfresca();
  });

  // ---- elenco delle regole (per Personalizza tutto) ----
  function elenco() { const R = reg(); return Object.keys(R).map((k) => ({ k, r: R[k], presente: !!trova(k) })); }
  // elenco delle regole per elemento: una per una si ripristinano, oppure tutte
  function apriElenco() {
    let o = $("#lp-reg"); if (!o) { o = document.createElement("div"); o.id = "lp-reg"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); document.body.appendChild(o); }
    const L = elenco();
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>Regole per elemento</b><button class="mini" data-lp-regx aria-label="Chiudi">✕</button></div>
      ${L.length ? L.map((x, i) => `<div class="bib-r"><b>${esc(x.k.replace(/:nth-of-type\(\d+\)/g, "").slice(-48))}</b> <small class="ass-nota">${[x.r.z && x.r.z !== 1 ? "dimensione " + Math.round(x.r.z * 100) + "%" : "", x.r.h != null ? "colore" : "", x.r.nome ? "nome «" + esc(x.r.nome) + "»" : "", x.r.off ? "nascosto" : "", x.presente ? "" : "non in questa schermata"].filter(Boolean).join(" · ")}</small> <button class="mini" data-lp-regrip="${i}">Ripristina</button></div>`).join("") + `<button class="mini ass-si" data-lp-regtutte>Ripristina tutte</button>` : `<p class="ass-nota">Nessuna regola: tieni premuto su un elemento e scegli «Personalizza questo elemento».</p>`}</div>`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-asp-lpreg],[data-lp-regx],[data-lp-regrip],[data-lp-regtutte]"); if (!b) return;
    if (b.matches("[data-asp-lpreg]")) { apriElenco(); return; }
    if (b.matches("[data-lp-regx]")) { const o = $("#lp-reg"); if (o) o.remove(); return; }
    if (b.matches("[data-lp-regtutte]")) { ripristinaTutte(); apriElenco(); return; }
    const x = elenco()[+b.dataset.lpRegrip]; if (x) ripristina(x.k); apriElenco();
  });
  try { new MutationObserver(schedula).observe(document.body, { childList: true, subtree: true }); } catch (e) { /* si riapplica ai cambi di schermata */ }
  document.addEventListener("DOMContentLoaded", applicaTutte); setTimeout(applicaTutte, 800);
  window.Pressione = { _stileDaParole: stileDaParole, _validaStile: validaStile, descrivi, apriQui, chiudiQui, apri, chiudi, imposta, ripristina, ripristinaTutte, elenco, chiave, reg, applicaTutte };
})();
