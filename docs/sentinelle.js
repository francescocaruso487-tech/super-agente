/* 🛰️ Sentinelle (v201): pagine degli enti che NON pubblicano notizie (albi pretori, modulistica, bandi, portali, regole)
   controllate ogni 3 ore dal bot su GitHub (scripts/sentinelle.py). Qui si vede cosa è cambiato e quali pagine rispondono.
   Idea da changedetection.io (Apache 2.0), rifatta in piccolo: nessuna richiesta all'IA da questo pannello. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const quando = (d) => { const m = (Date.now() - Date.parse(d)) / 6e4; if (!(m >= 0)) return "—"; if (m < 60) return `${Math.max(1, Math.round(m))} min fa`; if (m < 1440) return `${Math.round(m / 60)} ore fa`; return `${Math.round(m / 1440)} giorni fa`; };
  const S = { D: null, fil: "tutte", stato: false };

  async function carica() {
    if (S.D) return S.D;
    try { const r = await fetch("data/sentinelle.json?t=" + Date.now()); S.D = r.ok ? await r.json() : null; } catch { S.D = null; }
    return S.D;
  }
  // i cambiamenti diventano novità «ufficiali» per i tecnici (abbinamento alle pratiche, citazioni, avvisi)
  function inNovita(D) {
    if (typeof state === "undefined" || !state || !Array.isArray(state.news) || !D) return;
    const vis = new Set(state.news.map((n) => n.id)), lim = Date.now() - 30 * 864e5;
    for (const c of D.cambi || []) {
      if (Date.parse(c.d) < lim) continue;
      (c.righe || []).slice(0, 6).forEach((r, i) => {
        const id = "sen-" + c.id + "-" + i; if (vis.has(id)) return;
        state.news.push({ id, titolo: `🛰️ ${c.pnome}: ${r.t}`, link: r.u || c.url, fonte: "sentinella-" + c.pag, fonte_nome: c.pnome, tipo: "ufficiale", sentinella: true,
          aree: [], prof: ["geometra", "ingegnere", "architetto"], sintesi: `Novità comparsa sulla pagina «${c.pnome}» (controllata dalla sentinella ${c.snome}).`, pubblicata: c.d, visto: c.d, luogo: /Caserta|Campania|Comun/.test(c.snome + c.pnome) ? "Campania" : "", sotto: [], metodo: "sentinella" });
      });
    }
  }
  // v434 bollettino dei cambi di fonte: negli ultimi 7 giorni quali enti hanno cambiato pagina e quali pagine non rispondono
  function bollettino(D) {
    const lim = Date.now() - 7 * 864e5, C = (D.cambi || []).filter((c) => Date.parse(c.d) >= lim), P = D.pagine || {};
    const per = {}; C.forEach((c) => { const k = c.snome || "Altro"; (per[k] = per[k] || { ic: c.sic || "", n: 0, pag: new Set() }); per[k].n += c.n || (c.righe || []).length || 1; per[k].pag.add(c.pnome); });
    const rotte = Object.values(P).filter((p) => p && p.ok === false);
    const righe = Object.entries(per).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `<li>${esc(v.ic)} <b>${esc(k)}</b>: ${v.n} ${v.n === 1 ? "novità" : "novità"} su ${v.pag.size} ${v.pag.size === 1 ? "pagina" : "pagine"}</li>`).join("");
    return `<details class="sen-bol" open><summary>📰 Bollettino della settimana <small>${C.length} ${C.length === 1 ? "cambio" : "cambi"} · ${rotte.length} ${rotte.length === 1 ? "pagina non risponde" : "pagine non rispondono"}</small></summary>
      ${righe ? `<ul class="sen-bl">${righe}</ul>` : `<p class="ass-nota">Negli ultimi 7 giorni nessuna pagina controllata è cambiata.</p>`}
      ${rotte.length ? `<p class="ass-nota">⚠️ Non rispondono: ${rotte.slice(0, 6).map((p) => esc(p.nome)).join("; ")}${rotte.length > 6 ? "…" : ""}. Può essere un blocco del sito o un indirizzo cambiato.</p>` : ""}</details>`;
  }
  function render() {
    const o = $("#sen-ov"); if (!o) return;
    const D = S.D;
    if (!D) { o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🛰️ Sentinelle</b><button class="mini" data-sen-x aria-label="Chiudi">✕</button></div><p class="ass-vuoto">Le sentinelle non hanno ancora fatto il primo giro. Tornano ogni 3 ore: il primo giro fa da base, dal secondo segnalano le novità.</p></div>`; return; }
    const SE = D.sentinelle || [], P = D.pagine || {};
    const cambi = (D.cambi || []).filter((c) => S.fil === "tutte" || c.sent === S.fil).slice().reverse().slice(0, 60);
    const chip = (id, t) => `<button class="chip${S.fil === id ? " on" : ""}" data-sen-f="${esc(id)}">${esc(t)}</button>`;
    const okTot = Object.values(P).filter((p) => p.ok).length;
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🛰️ Sentinelle</b><button class="mini" data-sen-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">${SE.length} sentinelle guardano ${Object.keys(P).length} pagine di enti che non mandano notizie (albi pretori, modulistica, bandi, portali). Ultimo giro ${quando(D.aggiornato)}: rispondono ${okTot} pagine. Le novità arrivano sul canale 📰 Notizie e i tecnici le abbinano alle pratiche.</p>
      ${bollettino(D)}
      <div class="ass-vbtn">${chip("tutte", "Tutte")}${SE.map((s) => chip(s.id, s.ic + " " + s.nome)).join("")}</div>
      ${cambi.length ? cambi.map((c) => `<div class="sen-c"><div class="sen-h"><b>${esc(c.sic)} ${esc(c.pnome)}</b><small>${quando(c.d)}${c.n > (c.righe || []).length ? ` · ${c.n} righe nuove` : ""}</small></div>
        ${(c.righe || []).map((r) => r.u && /^https?:\/\//.test(r.u) ? `<a class="sen-r" href="${esc(r.u)}" target="_blank" rel="noopener">${/\.pdf(\?|$)/i.test(r.u) ? "📄" : "🔗"} ${esc(r.t)}</a>` : `<div class="sen-r">• ${esc(r.t)}</div>`).join("")}
        ${c.foto ? `<a class="sen-foto" href="${esc(c.foto)}" target="_blank" rel="noopener"><img src="${esc(c.foto)}" alt="Foto della pagina" loading="lazy"><small>📸 Com'era la pagina ${quando(c.d)}${c.sha ? ` · impronta ${esc(c.sha.slice(0, 12))}…` : ""}</small></a>` : ""}
        <a class="mini" href="${esc(c.url)}" target="_blank" rel="noopener">Apri la pagina</a></div>`).join("") : `<p class="ass-vuoto">Nessun cambiamento ${S.fil === "tutte" ? "negli ultimi 60 giorni" : "per questa sentinella"}.</p>`}
      <button class="mini" data-sen-stato>${S.stato ? "Nascondi" : "Mostra"} lo stato delle pagine</button>
      ${S.stato ? `<div class="sen-st">${SE.filter((s) => S.fil === "tutte" || s.id === S.fil).map((s) => `<b>${esc(s.ic)} ${esc(s.nome)}</b>${s.pagine.map((k) => { const p = P[k] || {}; return `<div class="sen-p"><span>${p.ok ? "🟢" : "🔴"} ${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.nome || k)}</a>` : esc(p.nome || k)}</span><small>${p.ok ? (p.ultimo_cambio ? "ultimo cambio " + quando(p.ultimo_cambio) : "nessun cambio") + (p.js ? " · letta col browser" : "") : esc(p.err || "non controllata")}</small></div>`; }).join("")}`).join("")}</div>` : ""}</div>`;
  }
  async function apri() {
    let o = $("#sen-ov"); if (!o) { o = document.createElement("div"); o.id = "sen-ov"; o.className = "sk-ov"; document.body.appendChild(o); }
    document.body.style.overflow = "hidden"; o.innerHTML = `<div class="sk-box"><p class="ass-nota">Carico le sentinelle…</p></div>`;
    S.D = null; await carica(); render();
  }
  function chiudi() { const o = $("#sen-ov"); if (o) o.remove(); document.body.style.overflow = ""; }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest(s);
    if (b("[data-sentinelle]")) { apri(); return; }
    if (!b("#sen-ov")) return;
    if (b("[data-sen-x]")) return chiudi();
    const f = b("[data-sen-f]"); if (f) { S.fil = f.dataset.senF; return render(); }
    if (b("[data-sen-stato]")) { S.stato = !S.stato; return render(); }
  });
  // all'avvio: unisce i cambiamenti alle novità (dopo che le notizie sono arrivate)
  let prove = 0;
  const unisci = async () => { if (typeof state !== "undefined" && state && state.news && state.news.length) { const D = await carica(); inNovita(D); if (window.abbinaSentinelle) window.abbinaSentinelle(D); return; } if (++prove < 30) setTimeout(unisci, 1000); };
  setTimeout(unisci, 1500);
  window.SENTINELLE = { apri, chiudi, carica, inNovita };
})();
