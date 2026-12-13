/* 🎨 Icone tue (v355): ogni icona dell'app si può cambiare, e lo stile di tutte si cambia dal vivo.
   • Stile di tutte: linea sottile · piena · duotone · spessore · forma del contenitore (nessuna, cerchio, quadrato, squircle) · colore · dimensione.
     Pannello in basso (la schermata vera resta visibile sopra e cambia in tempo reale): Applica / Annulla / Ripristina.
   • Una singola icona: pressione lunga → «Cambia questa icona…» → scegli da un elenco con ricerca (tutte le icone dell'app), oppure scrivi una emoji, oppure carica una tua immagine, e un colore solo per lei.
   • Tutto si ripristina (per icona o tutto). Nessuna icona viene tolta: cambia solo come si vede. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (x) => String(x == null ? "" : x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const K = "ico_cfg", DEF = () => ({ stile: "linea", forma: "", col: "", sing: {} });
  const cfg = () => { try { return Object.assign(DEF(), JSON.parse(localStorage.getItem(K) || "{}")); } catch (e) { return DEF(); } };
  const salva = (c) => { try { localStorage.setItem(K, JSON.stringify(c)); } catch (e) { /* pieno */ } };
  const HOLDER = "[data-hm-sc],.ui-riga,.bottom button,.cmd-a,.chip,.sm-az,button,.ass-riga";
  const holder = (el) => { const h = el && el.closest && el.closest(HOLDER); return h && h.querySelector(".ic, .ui-ic, .ic-mio") ? h : null; };
  const chiave = (h) => (window.Gesti && window.Gesti.chiaveEl) ? window.Gesti.chiaveEl(h) : (window.Pressione ? "k:" + window.Pressione.chiave(h) : "");
  const FORME = [["", "Nessuna"], ["cerchio", "Cerchio"], ["squircle", "Squircle"], ["quadrato", "Quadrato"]], STILI = [["linea", "Linea sottile"], ["piena", "Piena"], ["duotone", "Duotone"]];
  const COLORI = [["", "Del tema"], ["#2563eb", "Blu"], ["#7c3aed", "Viola"], ["#db2777", "Rosa"], ["#dc2626", "Rosso"], ["#ea580c", "Arancio"], ["#16a34a", "Verde"], ["#0891b2", "Ciano"], ["#14213a", "Inchiostro"]];
  let st = null, bozza = null, snap = null;
  // ---- stile globale ----
  function css(c) {
    const r = [];
    if (c.stile === "piena") r.push(".ic.ie,.ui-ic .ic,.bottom .ic{fill:currentColor!important;fill-opacity:.92;stroke-width:1.4!important}");
    if (c.stile === "duotone") r.push(".ic.ie,.ui-ic .ic,.bottom .ic{fill:currentColor!important;fill-opacity:.17}");
    if (c.col) r.push(`.ui-ic,.cmd-a>span,.hm-sc>span:first-child{color:${c.col}!important}.ui-ic{background:color-mix(in srgb,${c.col} 14%,var(--card))!important}`);
    return r.join("\n");
  }
  function applicaStile(c) {
    c = c || cfg(); if (!st) { st = document.createElement("style"); st.id = "ico-st"; document.head.appendChild(st); } st.textContent = css(c);
    const h = document.documentElement; ["cerchio", "squircle", "quadrato"].forEach((f) => h.classList.toggle("ic-f-" + f, c.forma === f));
    applicaSingole();
  }
  // ---- singole icone ----
  function contenuto(o) {
    if (!o) return null;
    if (o.i && window.ICONE && window.ICONE.I[o.i]) return window.ICONE.svg(o.i);
    if (o.e) return `<span class="ic-mio no-ic" aria-hidden="true">${esc(o.e)}</span>`;
    if (o.img) return `<img class="ic-mio ic-img" alt="" src="${esc(o.img)}">`;
    return null;
  }
  // v383: solo sui nodi NUOVI, a pezzi da 8 ms con pausa, mai a pagina nascosta; senza icone tue non si fa niente (prima: tutta la pagina a ogni modifica = blocchi da 1-3 s)
  const haSing = () => { try { const r = localStorage.getItem(K); return !!r && r.indexOf('"sing":{"') >= 0; } catch (e) { return false; } };
  function applicaUno(h, S) {
    if (h.closest("#lp-menu,#ic-ov,.pp-ov")) return; const k = chiave(h), o = k && S[k]; if (!o) return;
    const sorg = h.querySelector(":scope > .ui-ic, :scope .ui-ic") || h; const bersaglio = h.querySelector(".ic, .ic-mio"); if (!bersaglio) return;
    const x = contenuto(o); const firma = JSON.stringify(o);
    if (x && h.dataset.icMio !== firma) { bersaglio.outerHTML = x; h.dataset.icMio = firma; }
    const t = h.querySelector(".ic, .ic-mio"); if (t && o.c) { t.style.color = o.c; if (sorg !== h) sorg.style.color = o.c; }
  }
  let coda = [], inCorso = false;
  function lavora() {
    if (document.hidden) { inCorso = false; coda = []; return; }
    const c = cfg(), S = c.sing || {}, t0 = performance.now();
    while (coda.length && performance.now() - t0 < 8) { const h = coda.shift(); if (h.isConnected) { try { applicaUno(h, S); } catch (e) { /* mai fermare l'app */ } } }
    if (coda.length) setTimeout(lavora, 30); else inCorso = false;
  }
  function metti(radici) {
    if (!haSing()) return; const visti = new Set(coda);
    radici.forEach((r) => { if (!r.isConnected) return; if (r.matches && r.matches(HOLDER) && !visti.has(r)) { coda.push(r); visti.add(r); } if (r.querySelectorAll) r.querySelectorAll(HOLDER).forEach((h) => { if (!visti.has(h)) { coda.push(h); visti.add(h); } }); });
    if (coda.length && !inCorso) { inCorso = true; setTimeout(lavora, 0); }
  }
  function applicaSingole() { if (haSing()) metti([document.body]); }
  let tm = null, nuovi = new Set();
  new MutationObserver((ms) => { if (document.hidden || !haSing()) return; for (const m of ms) m.addedNodes.forEach((n) => { if (n.nodeType === 1) nuovi.add(n); }); if (tm || !nuovi.size) return; tm = setTimeout(() => { tm = null; const r = [...nuovi]; nuovi = new Set(); metti(r); }, 120); }).observe(document.body, { childList: true, subtree: true });
  function imposta(k, o) { const c = cfg(); if (o) c.sing[k] = o; else delete c.sing[k]; salva(c); document.querySelectorAll("[data-ic-mio]").forEach((h) => { if (chiave(h) === k) { delete h.dataset.icMio; } }); applicaSingole(); }
  async function scegli(el) {
    const h = holder(el); if (!h || !window.Popup) return; const k = chiave(h), prima = cfg().sing[k] || null, I = (window.ICONE && window.ICONE.I) || {};
    const voci = [{ id: "@emoji", nome: "Scrivi una emoji…", nota: "qualsiasi emoji o lettera", gruppo: "Tue" }, { id: "@img", nome: "Carica un'immagine…", nota: "la riduco a 96 px", gruppo: "Tue" }, { id: "@col", nome: "Colore di questa icona…", nota: "solo per questa", gruppo: "Tue" }]
      .concat(prima ? [{ id: "@rip", nome: "Ripristina questa icona", nota: "torna quella originale", gruppo: "Tue" }] : [])
      .concat(Object.keys(I).sort().map((n) => ({ id: n, nome: n.replace(/-/g, " "), ico: window.ICONE.svg(n), gruppo: "Icone" })));
    const s = await window.Popup.elenco({ titolo: "Cambia questa icona", voci }); if (!s) return;
    let nuovo = prima ? Object.assign({}, prima) : {};
    if (s === "@rip") nuovo = null;
    else if (s === "@emoji") { const t = await window.Popup.testo({ titolo: "Emoji o lettera", segnaposto: "es. 🏗️", max: 4, ok: "Usa" }); if (!t || !t.trim()) return; nuovo = { e: t.trim(), c: nuovo.c }; }
    else if (s === "@img") { const d = await scegliImmagine(); if (!d) return; nuovo = { img: d, c: nuovo.c }; }
    else if (s === "@col") { const c = await window.Popup.scelta({ titolo: "Colore dell'icona", voci: COLORI.map(([v, n]) => ({ id: v || "tema", nome: n })) }); if (!c) return; nuovo.c = c === "tema" ? "" : c; if (!nuovo.i && !nuovo.e && !nuovo.img) { const orig = h.querySelector(".ic"); nuovo.i = orig && orig.dataset.n ? orig.dataset.n : ""; } if (!nuovo.i && !nuovo.e && !nuovo.img) { h.querySelectorAll(".ic,.ic-mio").forEach((x) => { x.style.color = nuovo.c; }); const cc = cfg(); cc.sing[k] = { c: nuovo.c, solo: 1 }; salva(cc); return; } }
    else nuovo = { i: s, c: nuovo.c };
    imposta(k, nuovo);
    window.Popup.toast("Icona cambiata", { annulla: () => imposta(k, prima) });
  }
  function scegliImmagine() {
    return new Promise((res) => { const f = document.createElement("input"); f.type = "file"; f.accept = "image/*"; f.onchange = () => { const file = f.files && f.files[0]; if (!file) return res(null); const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const cv = document.createElement("canvas"), m = Math.min(96, Math.max(im.width, im.height)), sc = m / Math.max(im.width, im.height); cv.width = Math.round(im.width * sc); cv.height = Math.round(im.height * sc); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL("image/png")); }; im.onerror = () => res(null); im.src = r.result; }; r.readAsDataURL(file); }; f.click(); });
  }
  // ---- pannello dal vivo ----
  function apri() {
    snap = localStorage.getItem(K); bozza = cfg(); let o = $("#ic-ov"); if (!o) { o = document.createElement("div"); o.id = "ic-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Stile delle icone"); document.body.appendChild(o); }
    document.body.classList.add("ic-on"); render();
  }
  function chiudi(ok) { const o = $("#ic-ov"); if (o) o.remove(); document.body.classList.remove("ic-on"); if (!ok) { if (snap == null) localStorage.removeItem(K); else localStorage.setItem(K, snap); } applicaStile(); bozza = null; }
  function render() {
    const o = $("#ic-ov"); if (!o || !bozza) return; const c = bozza, A = (() => { try { return JSON.parse(localStorage.getItem("aspetto") || "{}"); } catch (e) { return {}; } })();
    const chip = (att, attr, v, n) => `<button class="pn-sg${att ? " on" : ""}" ${attr}="${esc(v)}">${esc(n)}</button>`;
    o.innerHTML = `<i class="pn-man" aria-hidden="true"></i><div class="qui-t"><b>Stile delle icone</b><small>Cambia dal vivo sulla schermata sopra</small></div>
      <div class="pn-sez"><h4>Stile</h4><div class="pn-seg">${STILI.map(([v, n]) => chip(c.stile === v, "data-ic-stile", v, n)).join("")}</div></div>
      <div class="pn-sez"><h4>Forma del contenitore</h4><div class="pn-seg">${FORME.map(([v, n]) => chip(c.forma === v, "data-ic-forma", v, n)).join("")}</div></div>
      <div class="pn-sez"><h4>Colore</h4><div class="pn-sw">${COLORI.map(([v, n]) => `<button class="pn-c${c.col === v ? " on" : ""}${v ? "" : " pn-tema"}" data-ic-col="${esc(v)}" aria-label="${esc(n)}" title="${esc(n)}"${v ? ` style="--c:${v}"` : ""}></button>`).join("")}</div></div>
      <div class="pn-sez"><h4>Misure</h4><label class="pn-r"><span>Spessore</span><input type="range" class="pn-sl" min="1" max="2.6" step="0.2" value="${A.sp || 2}" data-ic-sp style="--p:${Math.round((((A.sp || 2) - 1) / 1.6) * 100)}%"><output>${A.sp || 2}</output></label>
      <label class="pn-r"><span>Dimensione</span><input type="range" class="pn-sl" min="0.8" max="1.5" step="0.1" value="${A.ico || 1}" data-ic-dim style="--p:${Math.round((((A.ico || 1) - 0.8) / 0.7) * 100)}%"><output>${Math.round((A.ico || 1) * 100)}%</output></label></div>
      <small class="lp-n">Per cambiare una sola icona: tieni premuto su di lei → «Cambia questa icona…».</small>
      <div class="qui-az"><button class="lp-c" data-ic-rip>Ripristina</button><button class="lp-c" data-ic-ann>Annulla</button><button class="lp-c on" data-ic-ok>Applica</button></div>`;
  }
  function asp(campo, v) { try { const a = JSON.parse(localStorage.getItem("aspetto") || "{}"); a[campo] = v; localStorage.setItem("aspetto", JSON.stringify(a)); if (window.Aspetto && window.Aspetto.applica) window.Aspetto.applica(); } catch (e) { /* niente */ } }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s); if (!b("#ic-ov")) return; const d = (s) => b(s).dataset;
    if (b("[data-ic-stile]")) { bozza.stile = d("[data-ic-stile]").icStile; } else if (b("[data-ic-forma]")) { bozza.forma = d("[data-ic-forma]").icForma; } else if (b("[data-ic-col]")) { bozza.col = d("[data-ic-col]").icCol; }
    else if (b("[data-ic-ok]")) { salva(bozza); chiudi(true); return; } else if (b("[data-ic-ann]")) { chiudi(false); return; }
    else if (b("[data-ic-rip]")) { localStorage.removeItem(K); bozza = cfg(); asp("sp", 0); asp("ico", 1); }
    else return;
    salva(bozza); applicaStile(bozza); render();
  });
  document.addEventListener("input", (e) => { const t = e.target; if (!t.closest || !t.closest("#ic-ov")) return; if (t.matches("[data-ic-sp]")) asp("sp", +t.value); else if (t.matches("[data-ic-dim]")) asp("ico", +t.value); const s = t.parentElement && t.parentElement.querySelector("output,small"); if (s) s.textContent = t.matches("[data-ic-dim]") ? Math.round(t.value * 100) + "%" : t.value; t.style.setProperty("--p", Math.round(((+t.value - +t.min) / (+t.max - +t.min)) * 100) + "%"); });
  setTimeout(() => applicaStile(), 300); window.addEventListener("load", () => applicaStile());
  window.IconeMie = { cfg, salva, apri, chiudi, scegli, imposta, applicaStile, holder, chiave, ripristina: () => { localStorage.removeItem(K); applicaStile(); location.reload(); } };
})();
