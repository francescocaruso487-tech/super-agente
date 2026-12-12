/* 🔊 Lettura a voce dei documenti della Biblioteca (v297, idea «lettura dei PDF a voce»).
   Usa la voce italiana del telefono (Web Speech): gratis, nessun scaricamento, e se la voce è installata sul telefono funziona anche senza internet.
   I documenti 🔒 riservati si leggono SOLO con una voce che gira sul telefono (localService): se il telefono ha solo voci di rete, non si legge
   (il testo uscirebbe dal telefono). Il lettore resta in basso anche se chiudi la Biblioteca: Indietro, Pausa, Avanti, pagina precedente/successiva, velocità. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const L = { doc: "", nome: "", ris: false, F: [], i: 0, stato: "fermo", vel: 1, tok: 0, msg: "" }; // F = frasi {pag, t}
  const tts = () => ("speechSynthesis" in window ? window.speechSynthesis : null);
  // spezza in frasi di al massimo ~220 caratteri (Android interrompe i testi lunghi)
  function frasi(pezzi) {
    const out = [];
    for (const p of pezzi) {
      const t = String(p.t || "").replace(/\s+/g, " ").trim(); if (!t) continue;
      let cur = "";
      const metti = (x) => { if (cur && (cur + " " + x).length > 220) { out.push({ pag: p.pag, t: cur }); cur = ""; } cur = cur ? cur + " " + x : x; };
      for (let f of t.split(/(?<=[.;:!?])\s+/)) {
        while (f.length > 220) { let b = f.lastIndexOf(" ", 220); if (b < 100) b = 220; metti(f.slice(0, b).trim()); f = f.slice(b).trim(); }
        if (f) metti(f);
      }
      if (cur) out.push({ pag: p.pag, t: cur });
    }
    return out;
  }
  // voce: italiana; per i riservati solo locale; tra le altre meglio quella sul telefono (funziona anche offline)
  function voce(ris) {
    const V = (tts() ? tts().getVoices() : []).filter((v) => /^it/i.test(v.lang)), loc = V.filter((v) => v.localService);
    if (ris) return loc[0] || null;
    return loc[0] || V[0] || null;
  }
  const pulisci = (t) => String(t).replace(/https?:\/\/\S+/g, " collegamento ").replace(/\b(art|artt|comma|c|lett|n|nr|p|pag)\.\s?(?=\d)/gi, (m, a) => ({ art: "articolo ", artt: "articoli ", c: "comma ", comma: "comma ", lett: "lettera ", n: "numero ", nr: "numero ", p: "pagina ", pag: "pagina " }[a.toLowerCase()] || m)).replace(/\bD\.?\s?Lgs\.?/g, "decreto legislativo").replace(/\bD\.?\s?P\.?\s?R\.?/g, "D P R").replace(/\bn\./g, "numero ");
  function barra() {
    let b = $("#lt-bar");
    if (!L.F.length && L.stato === "fermo" && !L.msg) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("div"); b.id = "lt-bar"; b.setAttribute("role", "region"); b.setAttribute("aria-label", "Lettura a voce"); b.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:9999;background:var(--card,#fff);color:var(--ink,#1b2333);border-top:2px solid var(--accent,#1d4fb8);padding:8px 10px;box-shadow:0 -2px 10px #0003;font-size:.9em"; document.body.appendChild(b); }
    const f = L.F[L.i] || {};
    b.innerHTML = L.msg ? `<p class="ass-nota">${esc(L.msg)}</p><button class="mini" data-lt="x">Chiudi</button>`
      : `<div><b>🔊 ${esc(L.nome)}</b> · pag. ${f.pag || "?"} · frase ${L.i + 1}/${L.F.length}${L.ris ? " · 🔒 solo voce del telefono" : ""}</div><div class="ass-nota" style="max-height:3.2em;overflow:hidden">${esc(String(f.t || "").slice(0, 160))}</div>
      <div class="hm-es"><button class="mini" data-lt="pp" aria-label="Pagina precedente">Pag. ◀</button><button class="mini" data-lt="ind">Indietro</button><button class="chip on" data-lt="pausa">${L.stato === "gioca" ? "⏸ Pausa" : "▶ Leggi"}</button><button class="mini" data-lt="av">Avanti ⏭</button><button class="mini" data-lt="ps" aria-label="Pagina successiva">Pag. ▶</button>
      <button class="mini" data-lt="vel">Velocità ${L.vel}×</button><button class="mini" data-lt="x" aria-label="Chiudi">Chiudi</button></div>`;
  }
  function parla() {
    const S = tts(); if (!S) return; const tok = ++L.tok; S.cancel();
    const f = L.F[L.i]; if (!f) { L.stato = "fermo"; barra(); return; }
    const u = new SpeechSynthesisUtterance(pulisci(f.t)), v = voce(L.ris); u.lang = "it-IT"; if (v) u.voice = v; u.rate = L.vel;
    u.onend = () => { if (tok !== L.tok || L.stato !== "gioca") return; if (L.i + 1 < L.F.length) { L.i++; barra(); parla(); } else { L.stato = "fermo"; L.i = 0; barra(); } };
    u.onerror = (e) => { if (tok !== L.tok) return; if (e && /interrupted|canceled/.test(e.error || "")) return; L.stato = "fermo"; L.msg = "La voce del telefono si è fermata: riprova con «Leggi»."; barra(); };
    L.stato = "gioca"; barra(); S.speak(u);
  }
  async function avvia(id, nome, ris) {
    const S = tts(); L.msg = "";
    if (!S) { L.F = []; L.msg = "Questo telefono non ha la lettura a voce nel browser."; barra(); return; }
    if (window.BIBLIO && window.BIBLIO.leggibile) {
      const P = await window.BIBLIO.leggibile(id); L.F = frasi(P);
    }
    S.cancel(); L.tok++; L.doc = id; L.nome = String(nome || "Documento").slice(0, 50); L.ris = !!ris; L.i = 0; L.stato = "fermo";
    if (!L.F.length) { L.msg = "Questo documento non ha testo da leggere (se è una scansione, ricaricalo con la lettura dei testi)."; barra(); return; }
    // le voci possono arrivare un attimo dopo
    if (!S.getVoices().length) await new Promise((ok) => { const t = setTimeout(ok, 1200); S.addEventListener("voiceschanged", () => { clearTimeout(t); ok(); }, { once: true }); });
    if (L.ris && !voce(true)) { L.F = []; L.msg = "Documento riservato: si legge solo con una voce italiana installata sul telefono, e qui ce n'è solo di rete. Installa una voce italiana nelle impostazioni del telefono (sintesi vocale)."; barra(); return; }
    parla();
  }
  function ferma() { const S = tts(); L.tok++; if (S) S.cancel(); L.stato = "fermo"; L.F = []; L.msg = ""; L.i = 0; barra(); }
  const vaiPag = (d) => { const att = (L.F[L.i] || {}).pag || 1, t = att + d; const k = L.F.findIndex((x) => x.pag === t) >= 0 ? L.F.findIndex((x) => x.pag === t) : (d > 0 ? L.F.findIndex((x) => x.pag > att) : L.F.map((x) => x.pag).lastIndexOf(Math.max(1, att - 1))); if (k >= 0) { L.i = k; if (d < 0) { const p = L.F[k].pag; L.i = L.F.findIndex((x) => x.pag === p); } if (L.stato === "gioca") parla(); else barra(); } };
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#lt-bar [data-lt]"); if (!b) return; const a = b.dataset.lt;
    if (a === "x") ferma();
    else if (a === "pausa") { if (L.stato === "gioca") { L.tok++; tts().cancel(); L.stato = "pausa"; barra(); } else parla(); }
    else if (a === "ind") { L.i = Math.max(0, L.i - 1); if (L.stato === "gioca") parla(); else barra(); }
    else if (a === "av") { L.i = Math.min(L.F.length - 1, L.i + 1); if (L.stato === "gioca") parla(); else barra(); }
    else if (a === "ps") vaiPag(1); else if (a === "pp") vaiPag(-1);
    else if (a === "vel") { const O = [0.8, 1, 1.2, 1.5]; L.vel = O[(O.indexOf(L.vel) + 1) % O.length]; if (L.stato === "gioca") parla(); else barra(); }
  });
  window.Lettura = { avvia, ferma, _frasi: frasi, _stato: () => ({ ...L, F: L.F.length }), _imposta: (F) => { L.F = F; L.i = 0; } };
})();
