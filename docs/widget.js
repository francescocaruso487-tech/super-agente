/* 🧩 Home a widget (v357): «＋ Aggiungi» (galleria con anteprima), «Modifica» (togli, sposta, misura, forma, colore, nome).
   Tutto cambia dal vivo sulla Home sopra il foglio; Applica / Annulla / Ripristina. Niente viene perso: ogni riquadro e ogni funzione resta raggiungibile.
   Memoria: home_w (ordine e spenti, della Home), home_sz (misure), home_wc (forma/colore/nome per riquadro), fun_pin (funzioni agganciate). */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const H = () => window.HOME;
  const WC = () => H().leggi("home_wc", {});
  const FORME = [[0, "Squadrata"], [1, "Arrotondata"], [2, "Morbida"]];
  const COLORI = [["", "Del tema"], ["#2563eb", "Blu"], ["#0d9488", "Verde acqua"], ["#16a34a", "Verde"], ["#d97706", "Ambra"], ["#dc2626", "Rosso"], ["#9333ea", "Viola"], ["#db2777", "Rosa"]];
  const CHIAVI = ["home_w", "home_sz", "home_wc", "fun_pin"];
  let snap = null, cur = null, tab = "widget", ricerca = "";

  const nomeDi = (k) => { const n = (WC()[k] || {}).nome; return n || String(H().NOMI[k] || k).replace(/^[^\wÀ-ÿ]+/u, "").trim(); };
  const salvaSnap = () => { snap = {}; CHIAVI.forEach((k) => { snap[k] = localStorage.getItem(k); }); };
  const ripristinaSnap = () => { if (!snap) return; CHIAVI.forEach((k) => { if (snap[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, snap[k]); }); snap = null; };
  const ridisegna = () => { H().disegna(); rifinisci(); };

  // ordine/spenti: salva sempre l'elenco completo, così «aggiungi» e «togli» non perdono nulla
  function salva(ord, off) { H().tracciaTolti(H().ordine(H().studio()).off, off); H().scrivi("home_w", { ord, off }); ridisegna(); }
  const stato = () => { const O = H().ordine(H().studio()); return { ord: O.ord.slice(), off: O.off.slice() }; };
  const acceso = (k) => !stato().off.includes(k);
  function accendi(k) { const s = stato(); salva(s.ord.includes(k) ? s.ord : [...s.ord, k], s.off.filter((x) => x !== k)); }
  function spegni(k) { const s = stato(); salva(s.ord, s.off.includes(k) ? s.off : [...s.off, k]); }
  function muovi(k, d) {
    const s = stato(), vis = s.ord.filter((x) => !s.off.includes(x)), i = vis.indexOf(k), j = i + d; if (i < 0 || j < 0 || j >= vis.length) return;
    const a = s.ord.indexOf(k), b = s.ord.indexOf(vis[j]); const o = s.ord.slice(); o[a] = vis[j]; o[b] = k; salva(o, s.off);
  }

  // forma, colore e nome per riquadro: applicati ogni volta che la Home viene ridisegnata
  function rifinisci() {
    const box = $("#home-box"); if (!box) return; const C = WC(), edit = document.body.classList.contains("home-edit");
    box.querySelectorAll(".hm-pila:not([data-pronta])").forEach((p) => { p.dataset.pronta = "1"; const i = +p.dataset.ini || 0; p.scrollLeft = i * p.clientWidth; const sl = p.children[i]; if (sl) p.style.height = sl.offsetHeight + "px"; });
    box.querySelectorAll(".hm-w[data-hm-w]").forEach((sec) => {
      const k = sec.dataset.hmW, c = C[k] || {};
      if (c.forma === 0 || c.forma === 1 || c.forma === 2) sec.dataset.wf = c.forma; else delete sec.dataset.wf;
      if (c.col) { sec.dataset.wc = "1"; sec.style.setProperty("--wc", c.col); } else { delete sec.dataset.wc; sec.style.removeProperty("--wc"); }
      const h3 = sec.querySelector(":scope > h3"); if (h3 && c.nome) h3.textContent = c.nome;
      let bar = sec.querySelector(":scope > .wd-bar");
      if (edit) {
        if (!bar) { bar = document.createElement("div"); bar.className = "wd-bar"; sec.insertBefore(bar, sec.firstChild); }
        const bloc = k === "comando" || k === "barra";
        bar.innerHTML = `<span class="wd-n">${esc(nomeDi(k))}</span><button data-wd-su="${k}" aria-label="Sposta su">Su</button><button data-wd-giu="${k}" aria-label="Sposta giù">Giù</button><button data-wd-imp="${k}">Modifica</button>${bloc ? "" : `<button class="wd-x" data-wd-via="${k}">Togli</button>`}`;
      } else if (bar) bar.remove();
    });
  }
  function osserva() { const box = $("#home-box"); if (!box || box._wd) return; box._wd = 1; new MutationObserver(() => rifinisci()).observe(box, { childList: true }); rifinisci(); }
  const avvia = () => { osserva(); setTimeout(osserva, 600); setTimeout(osserva, 1800); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", avvia); else avvia();

  document.addEventListener("scroll", (e) => { const p = e.target; if (!p || !p.classList || !p.classList.contains("hm-pila")) return; const i = Math.round(p.scrollLeft / Math.max(1, p.clientWidth)), d = p.parentElement.querySelectorAll("[data-hm-dots] i"); d.forEach((x, j) => x.classList.toggle("on", j === i)); const sl = p.children[i]; if (sl) p.style.height = sl.offsetHeight + "px"; }, true);
  // ✎ modo modifica
  function modifica(on) { document.body.classList.toggle("home-edit", on == null ? !document.body.classList.contains("home-edit") : !!on); ridisegna(); }

  // 📑 foglio comune (stesso aspetto degli altri pannelli dal vivo)
  function foglio(titolo, sotto) {
    let o = $("#wd-ov"); if (!o) { o = document.createElement("div"); o.id = "wd-ov"; o.setAttribute("role", "dialog"); document.body.appendChild(o); }
    document.body.classList.add("wd-on"); o.innerHTML = `<i class="pn-man" aria-hidden="true"></i><div class="qui-t"><b>${esc(titolo)}</b><small>${esc(sotto)}</small></div><div class="wd-corpo"></div>`; return o;
  }
  function chiudi(ok) { const o = $("#wd-ov"); if (o) o.remove(); document.body.classList.remove("wd-on"); if (!ok) ripristinaSnap(); else snap = null; cur = null; ridisegna(); }
  function apriGalleria() { if (!snap) salvaSnap(); tab = "widget"; ricerca = ""; cur = null; disegnaGalleria(); if (document.body.dataset.tab !== "home" && window.vaiTab) window.vaiTab("home"); }

  function anteprima(k) { try { return H().riquadro(k, H().studio()); } catch (e) { return ""; } }
  function disegnaGalleria() {
    const o = foglio("Aggiungi alla Home", "La Home sopra cambia subito. Poi Applica o Annulla."); const c = $(".wd-corpo", o), F = window.Funzioni;
    const seg = `<div class="pn-seg"><button class="pn-sg${tab === "widget" ? " on" : ""}" data-wd-tab="widget">Riquadri</button><button class="pn-sg${tab === "funz" ? " on" : ""}" data-wd-tab="funz">Funzioni</button><button class="pn-sg${tab === "tolti" ? " on" : ""}" data-wd-tab="tolti">Tolti${window.Nascosti && window.Nascosti.conta() ? " (" + window.Nascosti.conta() + ")" : ""}</button></div>`;
    let corpo = "";
    if (tab === "widget") {
      const z = H().dimRiq;
      const carta = (k) => { const on = acceso(k), ant = anteprima(k);
        return `<div class="wd-card${on ? " on" : ""}" data-wd-k="${k}"><div class="wd-ant" aria-hidden="true">${ant || `<small>Si mostra quando serve</small>`}</div><b>${esc(nomeDi(k))}</b>
        <div class="wd-az">${on ? `<button class="pn-sg" data-wd-via="${k}">Togli</button><button class="pn-sg" data-wd-imp="${k}">Modifica</button>` : `<button class="pn-sg on" data-wd-agg="${k}">＋ Aggiungi</button>`}</div>
        ${on ? `<div class="pn-seg wd-mis">${[[0, "S"], [1, "M"], [2, "L"]].map(([v, t]) => `<button class="pn-sg${z(k) === v ? " on" : ""}" data-wd-dim="${k}" data-v="${v}">${t}</button>`).join("")}</div>` : ""}</div>`; };
      // come sui widget Samsung: ciò che è già in Home non è più tra le scelte (compare nella sua riga «Nella tua Home»); se lo togli torna disponibile
      const T = H().leggi("home_tolti", []), dentro = H().TUTTI.filter((k) => acceso(k)), fuori = H().TUTTI.filter((k) => !acceso(k) && !T.includes(k)); // i tolti da te stanno nella scheda «Tolti»
      corpo = (fuori.length ? `<h4 class="wd-h">Da aggiungere</h4><div class="wd-gal">${fuori.map(carta).join("")}</div>` : `<p class="hm-riga">Hai già aggiunto tutti i riquadri.</p>`) + (dentro.length ? `<h4 class="wd-h">Nella tua Home</h4><div class="wd-gal">${dentro.map(carta).join("")}</div>` : "");
    } else if (tab === "tolti") {
      const N = window.Nascosti ? window.Nascosti.lista() : [], gr = {}; N.forEach((x) => { (gr[x.gruppo] = gr[x.gruppo] || []).push(x); });
      corpo = N.length ? `<p class="hm-riga">Niente si elimina davvero: ciò che togli resta qui e torna con un tocco.</p><div class="wd-az" style="margin-bottom:var(--sp2)"><button class="pn-sg on" data-wd-rimetti-tutti>Rimetti tutto (${N.length})</button></div>` + Object.keys(gr).map((g) => `<h4 class="wd-h">${esc(g)}</h4><div class="wd-gal">${gr[g].map((x) => `<div class="wd-card"><div class="wd-ant" aria-hidden="true">${x.prova ? anteprima(x.prova) : `<span class="wd-fi" style="padding:var(--sp2)">${x.ico || ""}</span>`}</div><b>${esc(x.nome)}</b><small class="ass-nota">${esc(x.nota || "")}</small><div class="wd-az"><button class="pn-sg on" data-wd-rimetti="${esc(x.id)}">Rimetti</button></div></div>`).join("")}</div>`).join("") : `<p class="hm-riga">Non hai tolto niente. Quello che toglierai (riquadri, funzioni, suggerimenti, elementi nascosti) comparirà qui.</p>`;
    } else if (F) {
      const L0 = (ricerca ? F.cerca(ricerca, 40) : F.lista()).filter((f) => f.tipo === "funzione" || f.tipo === "schermata"), L = [...L0.filter((f) => F.agganciata(f.id)), ...L0.filter((f) => !F.agganciata(f.id))].slice(0, 70);
      corpo = `<input class="wd-q" id="wd-q" placeholder="Cerca una funzione (es. fattura, scadenze, mappa)" value="${esc(ricerca)}"><div class="wd-fn">${L.map((f) => { const p = F.agganciata(f.id); return `<button class="wd-f${p ? " on" : ""}" data-wd-fn="${esc(f.id)}"><span class="wd-fi">${f.ic || ""}</span><span><b>${esc(f.nome)}</b><small>${esc((f.area && f.area.nome) || "")}</small></span><em>${p ? "In Home" : "＋"}</em></button>`; }).join("") || "<small>Nessuna funzione trovata.</small>"}</div>`;
    }
    c.innerHTML = `${seg}${corpo}<div class="qui-az"><button class="lp-c" data-wd-ann>Annulla</button><button class="lp-c on" data-wd-ok>Applica</button></div>`;
    const q = $("#wd-q", c); if (q) { q.focus(); try { q.setSelectionRange(q.value.length, q.value.length); } catch (e) { /* ok */ } }
  }

  // ⚙ scheda del singolo riquadro
  function apriScheda(k) {
    if (!snap) salvaSnap(); cur = k; const o = foglio(nomeDi(k), "Cambia dal vivo sulla Home"); const c = $(".wd-corpo", o), C = WC()[k] || {}, z = H().dimRiq(k), bloc = k === "comando" || k === "barra";
    c.innerHTML = `<div class="pn-sez"><h4>Misura</h4><div class="pn-seg">${[[0, "Piccolo"], [1, "Medio"], [2, "Grande"]].map(([v, t]) => `<button class="pn-sg${z === v ? " on" : ""}" data-wd-dim="${k}" data-v="${v}">${t}</button>`).join("")}</div></div>
      <div class="pn-sez"><h4>Forma</h4><div class="pn-seg">${FORME.map(([v, t]) => `<button class="pn-sg${C.forma === v ? " on" : ""}" data-wd-forma="${v}">${t}</button>`).join("")}</div></div>
      <div class="pn-sez"><h4>Colore</h4><div class="pn-sw">${COLORI.map(([v, t]) => `<button class="pn-c${(C.col || "") === v ? " on" : ""}${v ? "" : " pn-tema"}" data-wd-col="${esc(v)}" aria-label="${esc(t)}" title="${esc(t)}"${v ? ` style="--c:${v}"` : ""}></button>`).join("")}</div></div>
      <div class="pn-sez"><h4>Nome</h4><input class="wd-q" id="wd-nome" maxlength="24" placeholder="${esc(String(H().NOMI[k] || k).replace(/^[^\wÀ-ÿ]+/u, "").trim())}" value="${esc(C.nome || "")}"></div>
      <div class="qui-az"><button class="lp-c" data-wd-rip>Ripristina</button>${bloc ? "" : `<button class="lp-c" data-wd-via="${k}">Togli</button>`}<button class="lp-c" data-wd-ann>Annulla</button><button class="lp-c on" data-wd-ok>Applica</button></div>`;
  }
  function imposta(k, campo, v) { const C = WC(); const c = C[k] || (C[k] = {}); if (v === "" || v == null) delete c[campo]; else c[campo] = v; if (!Object.keys(c).length) delete C[k]; H().scrivi("home_wc", C); ridisegna(); }
  function togli(k) {
    const prima = {}; CHIAVI.forEach((x) => { prima[x] = localStorage.getItem(x); }); spegni(k);
    if (window.Popup) window.Popup.toast("«" + nomeDi(k) + "» tolto dalla Home", { annulla: () => { CHIAVI.forEach((x) => { if (prima[x] == null) localStorage.removeItem(x); else localStorage.setItem(x, prima[x]); }); ridisegna(); } });
  }

  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s); let t;
    if ((t = b("[data-wd-aggiungi]"))) { e.preventDefault(); apriGalleria(); return; }
    if ((t = b("[data-wd-modifica]"))) { e.preventDefault(); modifica(); return; }
    if ((t = b("[data-wd-su]"))) { muovi(t.dataset.wdSu, -1); return; }
    if ((t = b("[data-wd-giu]"))) { muovi(t.dataset.wdGiu, 1); return; }
    if ((t = b("[data-wd-imp]"))) { e.preventDefault(); const m = $("#hm-menu-riq"); if (m) m.remove(); apriScheda(t.dataset.wdImp); return; }
    if ((t = b("[data-wd-via]"))) { const k = t.dataset.wdVia; if ($("#wd-ov")) { spegni(k); if (cur) { chiudi(true); } else disegnaGalleria(); } else togli(k); return; }
    if (!b("#wd-ov")) return;
    if ((t = b("[data-wd-tab]"))) { tab = t.dataset.wdTab; disegnaGalleria(); return; }
    if (b("[data-wd-rimetti-tutti]")) { window.Nascosti.rimettiTutti(); ridisegna(); disegnaGalleria(); return; }
    if ((t = b("[data-wd-rimetti]"))) { window.Nascosti.rimetti(t.dataset.wdRimetti); ridisegna(); disegnaGalleria(); return; }
    if ((t = b("[data-wd-agg]"))) { accendi(t.dataset.wdAgg); disegnaGalleria(); return; }
    if ((t = b("[data-wd-dim]"))) { H().impostaDim(t.dataset.wdDim, +t.dataset.v); if (cur) apriScheda(cur); else disegnaGalleria(); rifinisci(); return; }
    if ((t = b("[data-wd-forma]"))) { imposta(cur, "forma", +t.dataset.wdForma); apriScheda(cur); return; }
    if ((t = b("[data-wd-col]"))) { imposta(cur, "col", t.dataset.wdCol); apriScheda(cur); return; }
    if ((t = b("[data-wd-fn]"))) { const F = window.Funzioni, id = t.dataset.wdFn; if (F.agganciata(id)) F.stacca(id); else { F.aggancia(id); if (!acceso("funzioni")) accendi("funzioni"); } ridisegna(); disegnaGalleria(); return; }
    if (b("[data-wd-rip]")) { const C = WC(); delete C[cur]; H().scrivi("home_wc", C); const z = JSON.parse(localStorage.getItem("home_sz") || "{}"); delete z[cur]; H().scrivi("home_sz", z); ridisegna(); apriScheda(cur); return; }
    if (b("[data-wd-ann]")) { chiudi(false); return; }
    if (b("[data-wd-ok]")) { chiudi(true); return; }
  });
  document.addEventListener("input", (e) => {
    const t = e.target; if (!t || !t.id) return;
    if (t.id === "wd-nome" && cur) imposta(cur, "nome", t.value.trim().slice(0, 24));
    else if (t.id === "wd-q") { ricerca = t.value; disegnaGalleria(); }
  });
  window.Widget = { apriGalleria, apriScheda, modifica, accendi, spegni, muovi, imposta, acceso, chiudi };
})();
