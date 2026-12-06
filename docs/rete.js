/* 🕸️ Mappa dei collegamenti dello studio (idea dal progetto open source «graphify», MIT):
   clienti, pratiche, comuni, vantaggi (bonus, contributi…) e novità diventano una rete che si tocca col dito.
   Ogni collegamento dice da dove viene: 📎 «scritto nei dati» (l'hai inserito tu) oppure 💭 «dedotto dall'IA» (Vantaggi, avvisi).
   Tutto calcolato sul telefono con i dati già salvati: nessuna richiesta all'IA, niente esce dal telefono. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const corto = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
  const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const TIPI = {
    cliente: { ic: "👤", col: "#3b6fd8", nome: "Clienti" },
    pratica: { ic: "📁", col: "#1f8a5b", nome: "Pratiche" },
    comune: { ic: "📍", col: "#8a6d1f", nome: "Comuni" },
    vantaggio: { ic: "💰", col: "#c2410c", nome: "Vantaggi" },
    notizia: { ic: "📣", col: "#7c3aed", nome: "Novità" },
  };
  const FONTE = { dati: "📎 scritto nei dati", ia: "💭 dedotto dall'IA", iaok: "💭 dedotto dall'IA e ricontrollato da un'altra IA", iadub: "💭 dedotto dall'IA, ⚠️ in dubbio al doppio controllo" };
  const S = { tutte: false, sel: null, zoom: 1, G: null };

  // ---------- costruzione della rete dai dati del telefono ----------
  function costruisci(tutte) {
    const PR = (get("ass_pratiche", []) || []).filter((p) => p && p.id && (tutte || p.stato === "aperta"));
    const CL = get("ass_clienti", []) || [], news = (typeof state !== "undefined" && state && state.news) || [];
    const FIG = window.FIGURE_STUDIO || [];
    const N = new Map(), E = [];
    const nodo = (id, tipo, et, extra) => { if (!N.has(id)) N.set(id, { id, tipo, et, ...extra }); return N.get(id); };
    const lega = (a, b, fonte, perche) => { if (a && b && a !== b && !E.some((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))) E.push({ a, b, fonte, perche }); };
    for (const p of PR) {
      const f = FIG.find((x) => x.id === p.fig) || {};
      nodo("p:" + p.id, "pratica", corto(p.titolo, 40), { pid: p.id, sotto: `${f.nome || ""}${p.stato === "aperta" ? " · in corso" : " · archiviata"}` });
      const c = CL.find((x) => x.id === p.cliente);
      if (c) { nodo("c:" + c.id, "cliente", corto(c.nome, 28), { sotto: c.comune || "" }); lega("c:" + c.id, "p:" + p.id, "dati", "è il cliente della pratica"); }
      const com = ((p.imm || {}).comune || "").trim();
      if (com) { nodo("m:" + norm(com), "comune", corto(com, 24), {}); lega("p:" + p.id, "m:" + norm(com), "dati", "l'immobile è in questo comune"); }
      for (const v of ((p.vant || {}).voci || []).slice(0, 10)) {
        if (!v || !v.tit) continue;
        const k = "v:" + norm(v.tit).slice(0, 50);
        nodo(k, "vantaggio", corto(v.tit, 34), { sotto: v.quanto || "" });
        lega("p:" + p.id, k, v.ctrl === "ok" ? "iaok" : v.ctrl === "dubbio" ? "iadub" : "ia", corto(v.perche || "", 160));
      }
      for (const nid of ((p.opp || {}).avvisati || []).slice(-8)) {
        const n = news.find((x) => x.id === nid); if (!n) continue;
        nodo("n:" + nid, "notizia", corto(n.titolo, 40), { sotto: n.fonte_nome || "", link: n.link || "" });
        lega("p:" + p.id, "n:" + nid, "ia", "l'IA l'ha segnalata come novità per questa pratica");
      }
    }
    // i clienti senza pratiche (in questa vista) restano fuori: la mappa mostra i collegamenti, non l'elenco
    const nodi = [...N.values()].map((n) => ({ ...n, gr: E.filter((e) => e.a === n.id || e.b === n.id).length }));
    return { nodi, archi: E };
  }

  // ---------- disposizione: piccola simulazione a molle (i nodi collegati si avvicinano, gli altri si respingono) ----------
  function disponi(G, W, H) {
    const L = G.nodi, idx = new Map(L.map((n, i) => [n.id, i])), n = L.length;
    L.forEach((p, i) => { const a = (i / Math.max(1, n)) * Math.PI * 2 * 3.1, r = 60 + (i % 7) * 18; p.x = W / 2 + Math.cos(a) * r; p.y = H / 2 + Math.sin(a) * r; });
    const k = Math.sqrt((W * H) / Math.max(1, n)) * 0.75;
    for (let it = 0; it < 260; it++) {
      const t = 8 * (1 - it / 260) + 0.4, dx = new Float32Array(n), dy = new Float32Array(n);
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        let x = L[i].x - L[j].x, y = L[i].y - L[j].y; const d2 = x * x + y * y || 0.01, d = Math.sqrt(d2), f = (k * k) / d2;
        x /= d; y /= d; dx[i] += x * f; dy[i] += y * f; dx[j] -= x * f; dy[j] -= y * f;
      }
      for (const e of G.archi) {
        const i = idx.get(e.a), j = idx.get(e.b); let x = L[i].x - L[j].x, y = L[i].y - L[j].y; const d = Math.sqrt(x * x + y * y) || 0.01, f = (d * d) / k / 10;
        x /= d; y /= d; dx[i] -= x * f; dy[i] -= y * f; dx[j] += x * f; dy[j] += y * f;
      }
      for (let i = 0; i < n; i++) {
        dx[i] += (W / 2 - L[i].x) * 0.01; dy[i] += (H / 2 - L[i].y) * 0.01; // un filo di gravità verso il centro
        const d = Math.sqrt(dx[i] * dx[i] + dy[i] * dy[i]) || 1, m = Math.min(d, t * 6);
        L[i].x = Math.max(24, Math.min(W - 24, L[i].x + (dx[i] / d) * m)); L[i].y = Math.max(24, Math.min(H - 24, L[i].y + (dy[i] / d) * m));
      }
    }
    // allarga la rete per riempire il riquadro (con poche pratiche resterebbe tutta al centro)
    if (n > 1) {
      const xs = L.map((p) => p.x), ys = L.map((p) => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), M = 70;
      const s = Math.min((W - 2 * M) / Math.max(1, x1 - x0), (H - 2 * M) / Math.max(1, y1 - y0), 4);
      L.forEach((p) => { p.x = W / 2 + (p.x - (x0 + x1) / 2) * s; p.y = H / 2 + (p.y - (y0 + y1) / 2) * s; });
    }
  }

  // ---------- disegno ----------
  const W = 720, H = 720;
  function svg(G) {
    const sel = S.sel, vicini = new Set(sel ? G.archi.flatMap((e) => (e.a === sel ? [e.b] : e.b === sel ? [e.a] : [])) : []);
    const pos = new Map(G.nodi.map((n) => [n.id, n]));
    const archi = G.archi.map((e) => { const a = pos.get(e.a), b = pos.get(e.b), on = sel && (e.a === sel || e.b === sel), ia = e.fonte !== "dati";
      return `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${on ? "#111827" : "#9aa3b2"}" stroke-width="${on ? 2.4 : 1.2}" ${ia ? 'stroke-dasharray="5 4"' : ""} opacity="${sel && !on ? 0.18 : 0.85}"/>`; }).join("");
    const nodi = G.nodi.map((n) => { const T = TIPI[n.tipo], r = 14 + Math.min(12, n.gr * 2), sp = sel && n.id !== sel && !vicini.has(n.id);
      return `<g class="rt-n" data-rt-n="${esc(n.id)}" opacity="${sp ? 0.25 : 1}" style="cursor:pointer"><circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="${r}" fill="${T.col}" stroke="${n.id === sel ? "#111827" : "#fff"}" stroke-width="${n.id === sel ? 3 : 1.5}"/><text x="${n.x.toFixed(1)}" y="${(n.y + 4).toFixed(1)}" text-anchor="middle" font-size="${r}" style="pointer-events:none">${T.ic}</text>${(!sel && (n.gr >= 2 || G.nodi.length <= 25)) || n.id === sel || vicini.has(n.id) ? `<text x="${n.x.toFixed(1)}" y="${(n.y + r + 12).toFixed(1)}" text-anchor="middle" class="rt-et">${esc(corto(n.et, 26))}</text>` : ""}</g>`; }).join("");
    const z = S.zoom, vw = W / z, vh = H / z, cx = sel && pos.get(sel) ? pos.get(sel).x : W / 2, cy = sel && pos.get(sel) ? pos.get(sel).y : H / 2;
    const vx = Math.max(0, Math.min(W - vw, cx - vw / 2)), vy = Math.max(0, Math.min(H - vh, cy - vh / 2));
    return `<svg class="rt-svg" viewBox="${vx.toFixed(0)} ${vy.toFixed(0)} ${vw.toFixed(0)} ${vh.toFixed(0)}" role="img" aria-label="Mappa dei collegamenti dello studio"><style>.rt-et{font:600 15px system-ui,sans-serif;fill:var(--fg,#1d2330);paint-order:stroke;stroke:var(--bg,#fff);stroke-width:3px}</style>${archi}${nodi}</svg>`;
  }
  function dettaglio(G) {
    const n = G.nodi.find((x) => x.id === S.sel); if (!n) return "";
    const T = TIPI[n.tipo], L = G.archi.filter((e) => e.a === n.id || e.b === n.id).map((e) => ({ e, o: G.nodi.find((x) => x.id === (e.a === n.id ? e.b : e.a)) }));
    return `<div class="rt-det"><div class="rt-dh"><b>${T.ic} ${esc(n.et)}</b>${n.sotto ? `<small>${esc(n.sotto)}</small>` : ""}</div>
      <div class="ass-vbtn">${n.pid ? `<button class="pop-btn" data-rt-apri="${esc(n.pid)}">Apri la pratica</button>` : ""}${n.link && /^https?:\/\//.test(n.link) ? `<a class="mini" href="${esc(n.link)}" target="_blank" rel="noopener">🔗 Leggi la novità</a>` : ""}<button class="mini" data-rt-desel>✕ Togli la selezione</button></div>
      <b class="rt-sub">Collegato a ${L.length}:</b>${L.map(({ e, o }) => `<button class="rt-riga" data-rt-n="${esc(o.id)}"><span>${TIPI[o.tipo].ic} <b>${esc(o.et)}</b>${o.sotto ? ` <small>${esc(o.sotto)}</small>` : ""}</span><small class="rt-fonte rt-${e.fonte === "dati" ? "dati" : "ia"}">${FONTE[e.fonte]}${e.perche ? " · " + esc(e.perche) : ""}</small></button>`).join("")}</div>`;
  }
  // collegamenti importanti: lo stesso vantaggio o la stessa novità che vale per più pratiche, i comuni con più lavori
  function spunti(G) {
    const out = [];
    for (const n of G.nodi.filter((x) => ["vantaggio", "notizia", "comune"].includes(x.tipo) && x.gr >= 2).sort((a, b) => b.gr - a.gr).slice(0, 6))
      out.push(`<button class="rt-riga" data-rt-n="${esc(n.id)}"><span>${TIPI[n.tipo].ic} <b>${esc(n.et)}</b></span><small>${n.tipo === "vantaggio" ? `vale per ${n.gr} pratiche: proponilo a tutti insieme` : n.tipo === "notizia" ? `tocca ${n.gr} pratiche` : `${n.gr} pratiche in questo comune`}</small></button>`);
    return out.length ? `<div class="rt-spunti"><b>💡 Collegamenti da sfruttare</b>${out.join("")}</div>` : "";
  }
  function render() {
    const o = $("#rete-ov"); if (!o) return;
    const G = S.G = S.G || (() => { const g = costruisci(S.tutte); disponi(g, W, H); return g; })();
    const conta = Object.entries(TIPI).map(([k, T]) => [T, G.nodi.filter((n) => n.tipo === k).length]).filter(([, c]) => c);
    o.innerHTML = `<div class="sk-box rt-box"><div class="sk-top"><b>🕸️ Mappa dei collegamenti</b><button class="mini" data-rt-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Clienti, pratiche, comuni, vantaggi e novità collegati tra loro. Tocca un pallino per vedere con cosa è collegato e da dove viene il collegamento: <b>linea piena</b> = 📎 scritto nei dati, <b>linea tratteggiata</b> = 💭 dedotto dall'IA.</p>
      <div class="ass-vbtn"><button class="chip${S.tutte ? "" : " on"}" data-rt-tutte="0">Pratiche in corso</button><button class="chip${S.tutte ? " on" : ""}" data-rt-tutte="1">Anche le archiviate</button><button class="mini" data-rt-z="1" aria-label="Ingrandisci">＋</button><button class="mini" data-rt-z="-1" aria-label="Rimpicciolisci">－</button></div>
      ${G.nodi.length ? `<div class="rt-leg">${conta.map(([T, c]) => `<span><i style="background:${T.col}"></i>${T.ic} ${T.nome} ${c}</span>`).join("")}</div>
      <div class="rt-fig" id="rt-fig">${svg(G)}</div>${dettaglio(G)}${S.sel ? "" : spunti(G)}`
      : `<p class="ass-vuoto">Ancora niente da collegare: apri qualche pratica con il cliente e il comune, e lascia lavorare la scheda 💰 Vantaggi. La mappa si riempie da sola.</p>`}</div>`;
  }
  function apri() {
    let o = $("#rete-ov"); if (!o) { o = document.createElement("div"); o.id = "rete-ov"; o.className = "sk-ov"; document.body.appendChild(o); }
    S.sel = null; S.zoom = 1; S.G = null; document.body.style.overflow = "hidden"; render();
  }
  function chiudi() { const o = $("#rete-ov"); if (o) o.remove(); document.body.style.overflow = ""; }
  document.addEventListener("click", (e) => {
    const t = e.target, b = (s) => t.closest(s);
    if (b("[data-rete]")) { apri(); return; }
    if (!b("#rete-ov")) return;
    if (b("[data-rt-x]")) return chiudi();
    const ap = b("[data-rt-apri]"); if (ap) { chiudi(); if (window.apriPraticaStudio) window.apriPraticaStudio(ap.dataset.rtApri); return; }
    if (b("[data-rt-desel]")) { S.sel = null; S.zoom = 1; return render(); }
    const tt = b("[data-rt-tutte]"); if (tt) { S.tutte = tt.dataset.rtTutte === "1"; S.G = null; S.sel = null; return render(); }
    const z = b("[data-rt-z]"); if (z) { S.zoom = Math.max(1, Math.min(4, S.zoom * (z.dataset.rtZ === "1" ? 1.5 : 1 / 1.5))); return render(); }
    const n = b("[data-rt-n]"); if (n) { S.sel = n.dataset.rtN; if (S.zoom < 1.5) S.zoom = 1.5; render(); const f = $("#rt-fig"); if (f) f.scrollIntoView({ block: "start", behavior: "smooth" }); }
  });
  window.RETE = { apri, chiudi, costruisci };
})();
