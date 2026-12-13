/* ▦ Layout alternativi per ogni schermata (v355): Home, Notizie, Cerca, Studio, Altro.
   Modi: predefinito · griglia (2 colonne) · lista (righe strette) · schede grandi · compatto · magazine (primo grande, poi 2 colonne) · colonne (a mattoni).
   Si sceglie da un pannello in basso: il cambio si vede SUBITO sulla schermata vera; Applica / Annulla / Ripristina. Una scelta per schermata, salvata nel telefono (`lay_cfg`).
   Nessuna funzione cambia: cambia solo come sono disposte le schede. Le misure seguono la scala di Fibonacci (5-8-13-21-34). */
(function () {
  const K = "lay_cfg", TABS = { home: "Home", novita: "Notizie", archivio: "Cerca", studio: "Studio", altro: "Altro" };
  const MODI = [["", "Predefinito", "come l'ho pensato io"], ["griglia", "Griglia", "2 colonne"], ["lista", "Lista", "righe strette"], ["grandi", "Schede grandi", "più aria"], ["compatto", "Compatto", "tutto più fitto"], ["magazine", "Magazine", "primo grande, poi 2 colonne"], ["colonne", "Colonne", "a mattoni"]];
  const SOLO = { studio: ["", "grandi", "compatto"] };
  const cfg = () => { try { return JSON.parse(localStorage.getItem(K) || "{}"); } catch (e) { return {}; } };
  const salva = (c) => { try { localStorage.setItem(K, JSON.stringify(c)); } catch (e) { /* pieno */ } };
  const tab = () => document.body.dataset.tab || "home";
  let snap = null, bozza = null;
  const imposta = (c) => { document.body.dataset.lay = (c || cfg())[tab()] || ""; };
  new MutationObserver(() => imposta(bozza || undefined)).observe(document.body, { attributes: true, attributeFilter: ["data-tab"] });
  function apri() {
    snap = localStorage.getItem(K); bozza = cfg(); let o = document.getElementById("ly-ov"); if (!o) { o = document.createElement("div"); o.id = "ly-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Layout della schermata"); document.body.appendChild(o); }
    document.body.classList.add("ly-on"); render(); imposta(bozza);
  }
  function chiudi(ok) { const o = document.getElementById("ly-ov"); if (o) o.remove(); document.body.classList.remove("ly-on"); if (!ok) { if (snap == null) localStorage.removeItem(K); else localStorage.setItem(K, snap); } bozza = null; imposta(); }
  function render() {
    const o = document.getElementById("ly-ov"); if (!o) return; const t = tab(), att = bozza[t] || "", ok = SOLO[t] || MODI.map((m) => m[0]);
    o.innerHTML = `<i class="pn-man" aria-hidden="true"></i><div class="qui-t"><b>Layout di «${TABS[t] || t}»</b><small>Scegli e guarda subito sopra</small></div>
      <div class="ly-modi">${MODI.filter((m) => ok.includes(m[0])).map(([v, n, d]) => `<button class="ly-m${att === v ? " on" : ""}" data-ly="${v}"><i class="ly-p ly-p-${v || "std"}"><b></b><b></b><b></b><b></b></i><span>${n}</span><small>${d}</small></button>`).join("")}</div>
      <div class="qui-az"><button class="lp-c" data-ly-rip>Ripristina</button><button class="lp-c" data-ly-ann>Annulla</button><button class="lp-c on" data-ly-ok>Applica</button></div>`;
  }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s); if (!b("#ly-ov")) return;
    if (b("[data-ly]")) { const v = b("[data-ly]").dataset.ly; if (v) bozza[tab()] = v; else delete bozza[tab()]; salva(bozza); imposta(bozza); render(); }
    else if (b("[data-ly-ok]")) { salva(bozza); chiudi(true); } else if (b("[data-ly-ann]")) chiudi(false);
    else if (b("[data-ly-rip]")) { delete bozza[tab()]; salva(bozza); imposta(bozza); render(); }
  });
  imposta(); setTimeout(() => imposta(), 400);
  window.Layout = { apri, chiudi, cfg, salva, MODI, imposta: () => imposta(), ripristina: () => { localStorage.removeItem(K); imposta(); } };
})();
