/* 🛰️ Radar dei repo (v230): i progetti open source attivi trovati ogni lunedì dal bot scripts/radar.py (docs/data/radar.json).
   Francesco li sfoglia per area; quelli che gli piacciono li manda a Claude da valutare («Copia per Claude»). Niente si installa da solo. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const S = { dati: null, area: "", fonte: "", nuovi: false, libere: false, cons: false, msg: "" };
  const stelle = (n) => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(".", ",") + " mila" : String(n);
  const MAX_TUTTE = 40;
  // v426: le repo che si vedono con i filtri scelti (stessa lista della pagina)
  function listaCorrente() {
    const D = S.dati, V = (D && D.voci) || [];
    return V.filter((v) => (!S.area || (v.aree || []).includes(S.area)) && (!S.fonte || (v.fonte || "GitHub") === S.fonte) && (!S.nuovi || v.nuovo) && (!S.libere || v.libera) && (!S.cons || (D.consigliati || []).includes(v.nome)) && (!S.classe || v.classe === S.classe));
  }
  function testoTutte() {
    const L = listaCorrente().slice(0, MAX_TUTTE);
    return `Valuta questi ${L.length} repo per Super Agente (skill nuova-idea-app). Per ognuno dimmi cosa porta all'app, se c'è già, cosa conviene prendere e i rischi (licenza, dati dei clienti, solo cose gratuite); poi una rosa breve con la tua raccomandazione.\n\n` +
      L.map((v, i) => `${i + 1}. ${v.nome} — ${v.url} (${v.libera ? v.licenza : "licenza " + v.licenza + " da controllare"}${v.classe ? ", classe " + v.classe : ""}${v.voto != null ? ", utile per te " + v.voto + "/100" : ""})`).join("\n");
  }
  function render() {
    const o = $("#radar-ov"); if (!o) return;
    const D = S.dati, V = (D && D.voci) || [], aree = [...new Set(V.flatMap((v) => v.aree || []))];
    const fonti = [...new Set(V.map((v) => v.fonte || "GitHub"))];
    const L = listaCorrente();
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🛰️ Radar dei repo</b><button class="mini" data-radar-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Ogni lunedì il bot cerca su più piattaforme (GitHub, GitLab, Codeberg, Hugging Face) i progetti gratuiti attivi nell'ultimo mese che potrebbero servire all'app. Niente si installa da solo: tocca «Copia per Claude» e mandamelo, lo valuto io.${D && D.aggiornato ? ` Ultimo giro: ${new Date(D.aggiornato).toLocaleDateString("it-IT")}.` : ""}</p>
      ${!D ? `<p class="ass-nota">${S.msg || "Carico…"}</p>` : `<div class="ass-vbtn"><button class="chip${!S.area ? " on" : ""}" data-radar-a="">Tutte <small>${V.length}</small></button>${aree.map((a) => `<button class="chip${S.area === a ? " on" : ""}" data-radar-a="${esc(a)}">${esc(a)}</button>`).join("")}</div>
      ${fonti.length > 1 ? `<div class="ass-vbtn"><button class="chip${!S.fonte ? " on" : ""}" data-radar-f="">Ovunque</button>${fonti.map((f) => `<button class="chip${S.fonte === f ? " on" : ""}" data-radar-f="${esc(f)}">${esc(f)}</button>`).join("")}</div>` : ""}
      ${V.some((v) => v.classe) ? `<div class="ass-vbtn"><button class="chip${!S.classe ? " on" : ""}" data-radar-cl="">Tutte le classi</button>${[["A", "A integrare"], ["B", "B adattare"], ["C", "C studiare"], ["D", "D scartare"]].map(([k, n]) => `<button class="chip${S.classe === k ? " on" : ""}" data-radar-cl="${k}">${n} <small>${V.filter((v) => v.classe === k).length}</small></button>`).join("")}</div>` : ""}
      ${(D.usati || []).length ? `<details><summary>🔄 Componenti già nell'app: ultima versione uscita (${D.usati.length})</summary>${D.usati.map((u) => `<p class="ass-nota"><a href="${esc(u.url)}" target="_blank" rel="noopener">${esc(u.nome)}</a> · ${esc(u.versione)} · ${esc(String(u.data).split("-").reverse().join("/"))}</p>`).join("")}<p class="ass-nota">Qui si vedono solo le uscite: niente si aggiorna da solo. Se una ti interessa, tocca il nome e dimmelo: la provo prima in isolamento.</p></details>` : ""}
      ${(D.consigliati || []).length ? `<label class="ass-chk"><input type="checkbox" data-radar-cons${S.cons ? " checked" : ""}> ⭐ Solo i consigliati per l'app (${D.consigliati.length}): gratis, nel browser e utili al tuo lavoro</label>` : ""}
      <label class="ass-chk"><input type="checkbox" data-radar-nuovi${S.nuovi ? " checked" : ""}> Solo i nuovi di questa settimana (${V.filter((v) => v.nuovo).length})</label>
      <label class="ass-chk"><input type="checkbox" data-radar-libere${S.libere ? " checked" : ""}> Solo licenza libera (MIT, Apache, BSD…)</label>
      ${L.slice(0, 80).map((v) => `<div class="bib-r"><b>${v.nuovo ? "🆕 " : ""}<a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.nome)}</a></b> · ⭐ ${stelle(v.stelle)} · ${v.fonte && v.fonte !== "GitHub" ? `<span class="chip">${esc(v.fonte)}</span> · ` : ""}${v.voto != null ? `<b>utile per te ${v.voto}/100</b> · ` : ""}${v.salute != null ? `salute ${v.salute}/100 · ` : ""}${v.libera ? esc(v.licenza) : `⚠️ licenza ${esc(v.licenza)} da controllare`}${v.lingua ? " · " + esc(v.lingua) : ""}
        ${v.classe ? `<p class="ass-nota"><b>Classe ${esc(v.classe)}</b>${v.tec ? ` · ${esc(v.tec.dove)}${v.tec.peso ? " · " + esc(v.tec.peso) : ""} → ${esc(v.tec.cosa_si_prende)}` : ""}</p>` : ""}<p>${esc(v.descr || "")}</p>${(v.perche || []).length ? `<p class="ass-nota">Perché: ${esc(v.perche.join("; "))}.</p>` : ""}<small class="ass-nota">${esc((v.aree || []).join(", "))} · aggiornato il ${esc(String(v.agg).split("-").reverse().join("/"))}</small> <button class="mini" data-radar-copia="${esc(v.url)}">📋 Copia per Claude</button></div>`).join("") || `<p class="ass-nota">Nessun repo con questi filtri.</p>`}${L.length ? `<div class="ass-vbtn"><button class="mini ass-si" data-radar-tutte>📋 Copia tutte le repo per Claude (${Math.min(L.length, MAX_TUTTE)})</button></div><p class="ass-nota">Mette in un solo testo tutte le repo che vedi qui sotto i filtri scelti (al massimo ${MAX_TUTTE}): le incolli una volta sola nella chat con Claude.</p>` : ""}`}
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
    const cl = b("[data-radar-cl]"); if (cl) { S.classe = cl.dataset.radarCl; render(); return; }
    if (b("[data-radar-tutte]")) { const t = testoTutte(); try { await navigator.clipboard.writeText(t); S.msg = "Copiate " + Math.min(listaCorrente().length, MAX_TUTTE) + " repo: incollale nella chat con Claude."; } catch (x) { S.msg = "Non riesco a copiare da solo: " + t.slice(0, 300) + "…"; } render(); return; }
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
