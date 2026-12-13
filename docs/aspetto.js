/* v315 — «Aspetto»: l'app si adatta a come la vuoi tu (idea da Good Lock di Samsung: Theme Park, Home Up, NavStar).
   Per ogni area (Home, Notizie, Studio, Cerca, Altro): dimensione del testo e densità. In più: angoli più o meno tondi e barra in basso con o senza scritte / più compatta.
   Si vede subito mentre si regola. «Ripristina il predefinito» toglie tutto. Memoria: `aspetto` (nel telefono, non lascia mai il telefono). Nessuna funzione viene tolta. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const AREE = [["home", "Home"], ["archivio", "Notizie"], ["studio", "Studio"], ["cerca", "Cerca"], ["altro", "Altro"]];
  const DENS = [[0.75, "Compatta"], [1, "Normale"], [1.25, "Comoda"]];
  const VUOTO = () => ({ ts: {}, d: {}, col: {}, r: 1, lab: true, bar: "normale", sez: 3, sezt: 1, fnt: "", cls: false });
  const SW = [["Blu", 215], ["Viola", 265], ["Rosa", 335], ["Rosso", 5], ["Arancio", 25], ["Verde", 145], ["Acqua", 185], ["Grafite", 220]];
  const FONT = [["", "Normale", ""], ["tondo", "Tondo", "ui-rounded,\"SF Pro Rounded\",\"Segoe UI\",system-ui,sans-serif"], ["grazie", "Con grazie", "Georgia,\"Times New Roman\",serif"], ["mono", "Tecnico", "ui-monospace,Consolas,monospace"]];
  const PRESET = { lavoro: { n: "Lavoro", a: {} }, cantiere: { n: "Cantiere", a: { ts: { home: 1.25, studio: 1.2, cerca: 1.2 }, d: { home: 1.25, studio: 1.25 }, bar: "compatta", lab: false } }, sera: { n: "Sera", a: { ts: { home: 1.1, archivio: 1.1 }, d: { home: 0.85, archivio: 0.85 }, r: 1.1 } } };
  const leggi = () => { try { return Object.assign(VUOTO(), JSON.parse(localStorage.getItem("aspetto") || "{}")); } catch (e) { return VUOTO(); } };
  const salva = (a) => { try { localStorage.setItem("aspetto", JSON.stringify(a)); } catch (e) { /* pieno */ } };
  let stile = null, ultimaBase = null;
  const base = () => parseFloat(document.documentElement.style.getPropertyValue("--ts")) || 1; // dimensione scelta nel tema: l'aspetto per area ci si somma
  function applica() {
    const a = leggi();
    if (!stile) { stile = document.createElement("style"); stile.id = "asp-st"; document.head.appendChild(stile); }
    const b = base(), css = []; ultimaBase = b;
    // il tab «cerca» e «archivio» hanno questo nome nell'attributo data-tab del corpo della pagina
    for (const [k] of AREE) {
      const f = +a.ts[k] || 1, d = +a.d[k] || 1; if (f === 1 && d === 1) continue;
      css.push(`body[data-tab="${k}"]{${f !== 1 ? `--ts:${(b * f).toFixed(3)};` : ""}${d !== 1 ? `--d:${d};` : ""}}`);
    }
    let tema = {}; try { tema = JSON.parse(localStorage.getItem("tema") || "{}"); } catch (e) { /* tema di base */ }
    const sat = Math.min(tema.s || 72, 85), n = Math.min(tema.s || 72, 40), H = (h, x, l) => `hsl(${h} ${Math.round(x)}% ${l}%)`;
    for (const [k] of AREE) {
      const h = a.col && a.col[k]; if (h == null) continue;
      css.push(`body[data-tab="${k}"]{--accent:${H(h, sat, 42)};--brand:${H(h, sat, 42)};--ink-accent:${H(h, sat, 38)};--accent-soft:${H(h, n * 0.9, 88)}}`);
      css.push(`html.sc body[data-tab="${k}"]{--accent:${H(h, sat, 74)};--brand:${H(h, sat, 74)};--ink-accent:${H(h, sat, 74)};--accent-soft:${H(h, n * 0.7, 24)};--on-accent:${H(h, 45, 12)}}`);
    }
    if (a.sez && a.sez !== 3) css.push(`.ass-sez{grid-template-columns:repeat(${a.sez},1fr)!important}`);
    if (a.sezt && a.sezt !== 1) css.push(`.ass-sez-b small{font-size:calc(13px*var(--ts,1)*${a.sezt})!important}.ass-sez-b span .ie{width:${Math.round(22 * a.sezt)}px!important;height:${Math.round(22 * a.sezt)}px!important}.ass-sez-b{min-height:${Math.round(64 * a.sezt)}px!important}`);
    const fx = FONT.find((f) => f[0] === a.fnt); if (fx && fx[2]) css.push(`body,button,input,textarea,select{font-family:${fx[2]}!important}`);
    stile.textContent = css.join("\n");
    const r = document.documentElement.style; if (a.r !== 1) { r.setProperty("--r", Math.round(26 * a.r) + "px"); r.setProperty("--r2", Math.round(20 * a.r) + "px"); } else { r.removeProperty("--r"); r.removeProperty("--r2"); }
    document.body.classList.toggle("asp-classico", !!a.cls); document.body.classList.toggle("asp-nolab", a.lab === false); document.body.classList.toggle("asp-barc", a.bar === "compatta");
  }
  function chiudi() { const o = $("#asp-ov"); if (o) o.remove(); }
  function render() {
    const o = $("#asp-ov"); if (!o) return; const a = leggi();
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>Aspetto</b><button class="mini" data-asp-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Regola come vuoi vedere l'app. Il cambiamento si vede subito. Nessuna funzione viene tolta.</p>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Profili</b><div class="hm-es">${Object.entries(PRESET).map(([k, v]) => `<button class="chip" data-asp-prof="${k}">${v.n}</button>`).join("")}${localStorage.getItem("aspetto_mio") ? '<button class="chip" data-asp-prof="mio">Il mio</button>' : ""}<button class="chip" data-asp-salvamio>Salva questo come «Il mio»</button></div></div>
      ${AREE.map(([k, n]) => `<div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>${n}</b>
        <label class="ass-nota">Testo <input type="range" min="0.85" max="1.4" step="0.05" value="${+a.ts[k] || 1}" data-asp-ts="${k}" style="width:100%"> <small>${Math.round((+a.ts[k] || 1) * 100)}%</small></label>
        <div class="hm-es" aria-label="Colore">${SW.map(([t, h]) => `<button class="chip${a.col && a.col[k] === h ? " on" : ""}" data-asp-col="${k}" data-h="${h}" style="border-left:6px solid hsl(${h} 70% 45%)">${t}</button>`).join("")}<button class="chip${a.col && a.col[k] != null ? "" : " on"}" data-asp-col="${k}" data-h="">Come il tema</button></div>
        <div class="hm-es">${DENS.map(([v, t]) => `<button class="chip${(+a.d[k] || 1) === v ? " on" : ""}" data-asp-d="${k}" data-v="${v}">${t}</button>`).join("")}</div></div>`).join("")}
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Griglia dei tasti dello Studio</b>
        <div class="hm-es">${[2, 3, 4, 5].map((n) => `<button class="chip${(a.sez || 3) === n ? " on" : ""}" data-asp-sez="${n}">${n} per riga</button>`).join("")}</div>
        <div class="hm-es">${[[0.85, "Piccoli"], [1, "Normali"], [1.2, "Grandi"]].map(([v, t]) => `<button class="chip${(a.sezt || 1) === v ? " on" : ""}" data-asp-sezt="${v}">${t}</button>`).join("")}</div></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Carattere</b><div class="hm-es">${FONT.map(([v, t]) => `<button class="chip${(a.fnt || "") === v ? " on" : ""}" data-asp-fnt="${v}">${t}</button>`).join("")}</div></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Angoli dei riquadri</b>
        <label class="ass-nota"><input type="range" min="0.2" max="1.4" step="0.1" value="${a.r}" data-asp-r style="width:100%"> <small>${a.r < 0.5 ? "quasi dritti" : a.r > 1.1 ? "molto tondi" : "normali"}</small></label></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Stile delle schede</b><label class="ass-chk"><input type="checkbox" data-asp-cls${a.cls ? " checked" : ""}> Stile classico (schede come prima)</label></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Barra in basso</b>
        <label class="ass-chk"><input type="checkbox" data-asp-lab${a.lab === false ? "" : " checked"}> Mostra le scritte sotto le icone</label>
        <label class="ass-chk"><input type="checkbox" data-asp-barc${a.bar === "compatta" ? " checked" : ""}> Barra più bassa (compatta)</label></div>
      <div class="ass-az"><button class="mini" data-asp-reset>Ripristina il predefinito</button><button class="mini on" data-asp-x>Fatto</button></div></div>`;
  }
  function apri() { let o = $("#asp-ov"); if (!o) { o = document.createElement("div"); o.id = "asp-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); document.body.appendChild(o); } render(); }
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest("[data-aspetto],#asp-ov [data-asp-x],#asp-ov [data-asp-d],#asp-ov [data-asp-reset],#asp-ov [data-asp-col],#asp-ov [data-asp-prof],#asp-ov [data-asp-salvamio],#asp-ov [data-asp-sez],#asp-ov [data-asp-sezt],#asp-ov [data-asp-fnt]"); if (!t) return;
    if (t.matches("[data-aspetto]")) { apri(); return; }
    if (t.matches("[data-asp-x]")) { chiudi(); return; }
    const a = leggi();
    if (t.matches("[data-asp-reset]")) { localStorage.removeItem("aspetto"); localStorage.removeItem("home_sz"); localStorage.removeItem("home_sc"); applica(); render(); if (window.aggiornaHome) window.aggiornaHome(); return; }
    if (t.matches("[data-asp-col]")) { a.col = a.col || {}; if (t.dataset.h === "") delete a.col[t.dataset.aspCol]; else a.col[t.dataset.aspCol] = +t.dataset.h; salva(a); applica(); render(); return; }
    if (t.matches("[data-asp-fnt]")) { a.fnt = t.dataset.aspFnt; salva(a); applica(); render(); return; }
    if (t.matches("[data-asp-sez]")) { a.sez = +t.dataset.aspSez; salva(a); applica(); render(); return; }
    if (t.matches("[data-asp-sezt]")) { a.sezt = +t.dataset.aspSezt; salva(a); applica(); render(); return; }
    if (t.matches("[data-asp-salvamio]")) { localStorage.setItem("aspetto_mio", JSON.stringify(a)); render(); return; }
    if (t.matches("[data-asp-prof]")) { const k = t.dataset.aspProf; let v; try { v = k === "mio" ? JSON.parse(localStorage.getItem("aspetto_mio")) : PRESET[k].a; } catch (x) { v = null; } if (v) { salva(Object.assign(VUOTO(), v)); applica(); render(); } return; }
    if (t.matches("[data-asp-d]")) { a.d[t.dataset.aspD] = +t.dataset.v; salva(a); applica(); render(); }
  });
  document.addEventListener("input", (e) => {
    const t = e.target; if (!t.closest || !t.closest("#asp-ov")) return; const a = leggi();
    if (t.dataset.aspTs) { a.ts[t.dataset.aspTs] = +t.value; salva(a); applica(); const s = t.parentElement.querySelector("small"); if (s) s.textContent = Math.round(+t.value * 100) + "%"; }
    else if ("aspR" in t.dataset) { a.r = +t.value; salva(a); applica(); }
  });
  document.addEventListener("change", (e) => {
    const t = e.target; if (!t.closest || !t.closest("#asp-ov")) return; const a = leggi();
    if ("aspLab" in t.dataset) { a.lab = t.checked; salva(a); applica(); }
    else if ("aspBarc" in t.dataset) { a.bar = t.checked ? "compatta" : "normale"; salva(a); applica(); }
    else if ("aspCls" in t.dataset) { a.cls = t.checked; salva(a); applica(); }
    else if ("aspR" in t.dataset) render();
  });
  // il tema può cambiare la dimensione base del testo: si riapplica
  try { new MutationObserver(() => { if (base() !== ultimaBase) applica(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["style"] }); } catch (e) { /* senza osservatore si riapplica ai cambi di area */ }
  window.Aspetto = { apri, chiudi, applica, leggi };
  applica();
})();
