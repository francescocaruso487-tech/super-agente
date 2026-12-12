/* 🛰️ Radar dei repo (v230): i progetti open source attivi trovati ogni lunedì dal bot scripts/radar.py (docs/data/radar.json).
   Francesco li sfoglia per area; quelli che gli piacciono li manda a Claude da valutare («Copia per Claude»). Niente si installa da solo. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const S = { dati: null, area: "", fonte: "", nuovi: false, libere: false, cons: false, msg: "" };
  const stelle = (n) => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(".", ",") + " mila" : String(n);
  function render() {
    const o = $("#radar-ov"); if (!o) return;
    const D = S.dati, V = (D && D.voci) || [], aree = [...new Set(V.flatMap((v) => v.aree || []))];
    const fonti = [...new Set(V.map((v) => v.fonte || "GitHub"))];
    const L = V.filter((v) => (!S.area || (v.aree || []).includes(S.area)) && (!S.fonte || (v.fonte || "GitHub") === S.fonte) && (!S.nuovi || v.nuovo) && (!S.libere || v.libera) && (!S.cons || (D.consigliati || []).includes(v.nome)));
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🛰️ Radar dei repo</b><button class="mini" data-radar-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Ogni lunedì il bot cerca su più piattaforme (GitHub, GitLab, Codeberg, Hugging Face) i progetti gratuiti attivi nell'ultimo mese che potrebbero servire all'app. Niente si installa da solo: tocca «Copia per Claude» e mandamelo, lo valuto io.${D && D.aggiornato ? ` Ultimo giro: ${new Date(D.aggiornato).toLocaleDateString("it-IT")}.` : ""}</p>
      ${!D ? `<p class="ass-nota">${S.msg || "Carico…"}</p>` : `<div class="ass-vbtn"><button class="chip${!S.area ? " on" : ""}" data-radar-a="">Tutte <small>${V.length}</small></button>${aree.map((a) => `<button class="chip${S.area === a ? " on" : ""}" data-radar-a="${esc(a)}">${esc(a)}</button>`).join("")}</div>
      ${fonti.length > 1 ? `<div class="ass-vbtn"><button class="chip${!S.fonte ? " on" : ""}" data-radar-f="">Ovunque</button>${fonti.map((f) => `<button class="chip${S.fonte === f ? " on" : ""}" data-radar-f="${esc(f)}">${esc(f)}</button>`).join("")}</div>` : ""}
      ${(D.consigliati || []).length ? `<label class="ass-chk"><input type="checkbox" data-radar-cons${S.cons ? " checked" : ""}> ⭐ Solo i consigliati per l'app (${D.consigliati.length}): gratis, nel browser e utili al tuo lavoro</label>` : ""}
      <label class="ass-chk"><input type="checkbox" data-radar-nuovi${S.nuovi ? " checked" : ""}> Solo i nuovi di questa settimana (${V.filter((v) => v.nuovo).length})</label>
      <label class="ass-chk"><input type="checkbox" data-radar-libere${S.libere ? " checked" : ""}> Solo licenza libera (MIT, Apache, BSD…)</label>
      ${L.slice(0, 80).map((v) => `<div class="bib-r"><b>${v.nuovo ? "🆕 " : ""}<a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.nome)}</a></b> · ⭐ ${stelle(v.stelle)} · ${v.fonte && v.fonte !== "GitHub" ? `<span class="chip">${esc(v.fonte)}</span> · ` : ""}${v.voto != null ? `<b>utile per te ${v.voto}/100</b> · ` : ""}${v.salute != null ? `salute ${v.salute}/100 · ` : ""}${v.libera ? esc(v.licenza) : `⚠️ licenza ${esc(v.licenza)} da controllare`}${v.lingua ? " · " + esc(v.lingua) : ""}
        <p>${esc(v.descr || "")}</p>${(v.perche || []).length ? `<p class="ass-nota">Perché: ${esc(v.perche.join("; "))}.</p>` : ""}<small class="ass-nota">${esc((v.aree || []).join(", "))} · aggiornato il ${esc(String(v.agg).split("-").reverse().join("/"))}</small> <button class="mini" data-radar-copia="${esc(v.url)}">📋 Copia per Claude</button></div>`).join("") || `<p class="ass-nota">Nessun repo con questi filtri.</p>`}`}
      ${S.msg && D ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}</div>`;
  }
  async function apri() {
    let o = $("#radar-ov"); if (!o) { o = document.createElement("div"); o.id = "radar-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Radar dei repo"); document.body.appendChild(o); }
    document.body.style.overflow = "hidden"; render();
    if (!S.dati) { try { const r = await fetch("data/radar.json", { cache: "no-cache" }); if (!r.ok) throw new Error(r.status); S.dati = await r.json(); } catch (e) { S.msg = "Il radar non ha ancora fatto il primo giro (lunedì mattina)."; } render(); }
  }
  function chiudi() { const o = $("#radar-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-radar]")) { apri(); return; }
    if (!b("#radar-ov")) return;
    if (b("[data-radar-x]")) { chiudi(); return; }
    const a = b("[data-radar-a]"); if (a) { S.area = a.dataset.radarA; render(); return; }
    const f = b("[data-radar-f]"); if (f) { S.fonte = f.dataset.radarF; render(); return; }
    const c = b("[data-radar-copia]"); if (c) { const t = `Valuta questo repo per Super Agente (skill nuova-idea-app): ${c.dataset.radarCopia}`; try { await navigator.clipboard.writeText(t); S.msg = "Copiato: incollalo nella chat con Claude."; } catch (x) { S.msg = t; } render(); return; }
  });
  document.addEventListener("change", (e) => {
    if (!e.target.closest || !e.target.closest("#radar-ov")) return;
    if (e.target.matches("[data-radar-nuovi]")) { S.nuovi = e.target.checked; render(); }
    if (e.target.matches("[data-radar-cons]")) { S.cons = e.target.checked; render(); }
    if (e.target.matches("[data-radar-libere]")) { S.libere = e.target.checked; render(); }
  });
  window.Radar = { apri, chiudi };
})();
