/* v315 — «Aspetto»: l'app si adatta a come la vuoi tu (idea da Good Lock di Samsung: Theme Park, Home Up, NavStar).
   Per ogni area (Home, Notizie, Studio, Cerca, Altro): dimensione del testo e densità. In più: angoli più o meno tondi e barra in basso con o senza scritte / più compatta.
   Si vede subito mentre si regola. «Ripristina il predefinito» toglie tutto. Memoria: `aspetto` (nel telefono, non lascia mai il telefono). Nessuna funzione viene tolta. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const AREE = [["home", "Home"], ["archivio", "Notizie"], ["studio", "Studio"], ["cerca", "Cerca"], ["altro", "Altro"]];
  const DENS = [[0.75, "Compatta"], [1, "Normale"], [1.25, "Comoda"]];
  const VUOTO = () => ({ ts: {}, d: {}, r: 1, lab: true, bar: "normale" });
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
    stile.textContent = css.join("\n");
    const r = document.documentElement.style; if (a.r !== 1) { r.setProperty("--r", Math.round(26 * a.r) + "px"); r.setProperty("--r2", Math.round(20 * a.r) + "px"); } else { r.removeProperty("--r"); r.removeProperty("--r2"); }
    document.body.classList.toggle("asp-nolab", a.lab === false); document.body.classList.toggle("asp-barc", a.bar === "compatta");
  }
  function chiudi() { const o = $("#asp-ov"); if (o) o.remove(); }
  function render() {
    const o = $("#asp-ov"); if (!o) return; const a = leggi();
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>Aspetto</b><button class="mini" data-asp-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Regola come vuoi vedere l'app. Il cambiamento si vede subito. Nessuna funzione viene tolta.</p>
      ${AREE.map(([k, n]) => `<div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>${n}</b>
        <label class="ass-nota">Testo <input type="range" min="0.85" max="1.4" step="0.05" value="${+a.ts[k] || 1}" data-asp-ts="${k}" style="width:100%"> <small>${Math.round((+a.ts[k] || 1) * 100)}%</small></label>
        <div class="hm-es">${DENS.map(([v, t]) => `<button class="chip${(+a.d[k] || 1) === v ? " on" : ""}" data-asp-d="${k}" data-v="${v}">${t}</button>`).join("")}</div></div>`).join("")}
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Angoli dei riquadri</b>
        <label class="ass-nota"><input type="range" min="0.2" max="1.4" step="0.1" value="${a.r}" data-asp-r style="width:100%"> <small>${a.r < 0.5 ? "quasi dritti" : a.r > 1.1 ? "molto tondi" : "normali"}</small></label></div>
      <div class="ass-comp" style="flex-direction:column;align-items:stretch"><b>Barra in basso</b>
        <label class="ass-chk"><input type="checkbox" data-asp-lab${a.lab === false ? "" : " checked"}> Mostra le scritte sotto le icone</label>
        <label class="ass-chk"><input type="checkbox" data-asp-barc${a.bar === "compatta" ? " checked" : ""}> Barra più bassa (compatta)</label></div>
      <div class="ass-az"><button class="mini" data-asp-reset>Ripristina il predefinito</button><button class="mini on" data-asp-x>Fatto</button></div></div>`;
  }
  function apri() { let o = $("#asp-ov"); if (!o) { o = document.createElement("div"); o.id = "asp-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); document.body.appendChild(o); } render(); }
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest("[data-aspetto],#asp-ov [data-asp-x],#asp-ov [data-asp-d],#asp-ov [data-asp-reset]"); if (!t) return;
    if (t.matches("[data-aspetto]")) { apri(); return; }
    if (t.matches("[data-asp-x]")) { chiudi(); return; }
    const a = leggi();
    if (t.matches("[data-asp-reset]")) { localStorage.removeItem("aspetto"); localStorage.removeItem("home_sz"); applica(); render(); if (window.aggiornaHome) window.aggiornaHome(); return; }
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
    else if ("aspR" in t.dataset) render();
  });
  // il tema può cambiare la dimensione base del testo: si riapplica
  try { new MutationObserver(() => { if (base() !== ultimaBase) applica(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["style"] }); } catch (e) { /* senza osservatore si riapplica ai cambi di area */ }
  window.Aspetto = { apri, chiudi, applica, leggi };
  applica();
})();
