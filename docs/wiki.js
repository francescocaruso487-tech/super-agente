/* 🕸️ Wiki della Biblioteca (v263): il «registro dei collegamenti» tra documenti, norme citate, Comuni e pratiche.
   Tutto calcolato sul telefono leggendo i testi già salvati (nessuna IA, niente esce dal telefono): per ogni documento trova le norme che cita
   (D.P.R., D.Lgs., L., L.R., D.M. con numero/anno), poi mostra: quali documenti citano una norma, i documenti collegati, i documenti e le pratiche dello stesso Comune,
   le norme citate ma mancanti in Biblioteca («buchi») e i documenti senza collegamenti. Si scarica anche come pagina Markdown con i [[collegamenti]]. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nc = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const S = { g: null, vista: "norme", q: "", aperto: "", corso: false, msg: "", auto: false };
  const anno = (a) => { a = String(a); if (a.length === 4) return a; const n = +a; return String(n > 30 ? 1900 + n : 2000 + n); };
  // ---------- estrazione delle norme citate ----------
  const TIPI = [
    ["DPR", /\b(?:d\.?\s?p\.?\s?r\.?|decreto\s+del\s+presidente\s+della\s+repubblica)\s*(?:n\.?\s*)?(\d{1,4})\s*\/\s*(\d{2,4})\b/gi, "D.P.R."],
    ["DLGS", /\b(?:d\.?\s?lgs\.?|decreto\s+legislativo)\s*(?:n\.?\s*)?(\d{1,4})\s*\/\s*(\d{2,4})\b/gi, "D.Lgs."],
    ["LR", /\b(?:l\.?\s?r\.?|legge\s+regionale)\s*(?:(?:Campania|reg\.?)\s*)?(?:n\.?\s*)?(\d{1,3})\s*\/\s*(\d{2,4})\b/gi, "L.R."],
    ["DM", /\b(?:d\.?\s?m\.?|decreto\s+ministeriale|decreto\s+interministeriale)\s*(?:n\.?\s*)?(\d{1,4})\s*\/\s*(\d{2,4})\b/gi, "D.M."],
    ["L", /\b(?:l\.|legge)\s*(?:n\.?\s*)?(\d{1,4})\s*\/\s*(\d{2,4})\b/gi, "L."],
  ];
  function estrai(testo) {
    const t = String(testo || "").slice(0, 600000), out = new Map(), occupati = [];
    for (const [k, rx, et] of TIPI) {
      rx.lastIndex = 0; let m;
      while ((m = rx.exec(t))) {
        const i = m.index; if (occupati.some(([a, b]) => i >= a && i < b)) continue; // «L.R. 19/2009» non è anche «L. 19/2009»
        occupati.push([i, i + m[0].length]);
        const n = +m[1], a = anno(m[2]); if (!n || +a < 1861 || +a > 2100) continue;
        const key = `${k} ${n}/${a}`, v = out.get(key) || { key, nome: `${et} ${n}/${a}`, n, a, tipo: k, volte: 0 }; v.volte++; out.set(key, v);
      }
    }
    return [...out.values()];
  }
  // ---------- costruzione del registro ----------
  async function costruisci() {
    const B = window.BIBLIO; if (!B) return { norme: [], docs: [], comuni: [], pratiche: [], buchi: [], orfani: [] };
    const D0 = (await B.elenco()).filter((d) => !d.rimpiazzato && (S.auto || !d.auto)), cache = get("wiki_ref", {}), nuova = {}, docs = [];
    for (const d of D0) {
      let r = cache[d.id] && cache[d.id].d === d.d ? cache[d.id].r : null;
      if (!r) { try { r = estrai(await B.testo(d.id)).map((x) => ({ key: x.key, nome: x.nome, volte: x.volte })); } catch (e) { r = []; } }
      nuova[d.id] = { d: d.d, r }; docs.push({ id: d.id, nome: d.nome, comune: d.comune || "", piano: d.piano || "", riservato: !!d.riservato, auto: !!d.auto, ver: d.ver || 1, norme: r });
    }
    try { localStorage.setItem("wiki_ref", JSON.stringify(nuova)); } catch (e) { /* senza memoria */ }
    const N = new Map();
    for (const d of docs) for (const x of d.norme) { const n = N.get(x.key) || { key: x.key, nome: x.nome, docs: [], volte: 0 }; n.docs.push({ id: d.id, volte: x.volte }); n.volte += x.volte; N.set(x.key, n); }
    // v290: sentenze del TAR e del Consiglio di Stato (data/sentenze.json, scritto dal bot) che citano ogni norma
    try {
      const SJ = await (await fetch("data/sentenze.json", { cache: "no-store" })).json();
      (SJ.sentenze || []).slice(0, 600).forEach((x) => {
        estrai(`${x.oggetto || ""} ${x.estratto || ""}`).forEach((y) => { const n = N.get(y.key); if (!n) return; (n.sent = n.sent || []).push({ t: `${x.sede || ""} n. ${x.num || ""} del ${String(x.data || "").split("-").reverse().join("/")}`, link: x.link || x.url || "" }); });
      });
    } catch (e) { /* senza sentenze il Wiki funziona uguale */ }
    const PR = (get("ass_pratiche", []) || []).filter((p) => p && p.id);
    // v295: norme citate nei fatti, nelle note e nei compiti di ogni pratica (i messaggi della chat restano fuori: sono già nella memoria a strati)
    const normePr = {}; PR.forEach((p) => { const tx = [p.titolo, p.note, ...(p.fatti || []).map((f) => (typeof f === "string" ? f : f && f.t) || ""), ...(p.compiti || []).map((c) => (c && c.t) || "")].join("\n"); normePr[p.id] = estrai(tx).map((x) => x.key); });
    PR.forEach((p) => (normePr[p.id] || []).forEach((k) => { let n = N.get(k); if (!n) { const m = k.match(/^(\w+) (\d+)\/(\d{4})$/), et = { DPR: "D.P.R.", DLGS: "D.Lgs.", LR: "L.R.", DM: "D.M.", L: "L." }[m && m[1]] || ""; n = { key: k, nome: `${et} ${m ? m[2] + "/" + m[3] : k}`, docs: [], volte: 0 }; N.set(k, n); } (n.pr = n.pr || []).push(p.id); }));
    const pratiche = PR.map((p) => ({ id: p.id, titolo: p.titolo || "(senza titolo)", comune: ((p.imm || {}).comune || "").trim(), stato: p.stato, norme: normePr[p.id] || [] }));
    const C = new Map();
    const com = (nome) => { const k = nc(nome); if (!k) return null; if (!C.has(k)) C.set(k, { k, nome: String(nome).trim(), docs: [], pratiche: [] }); return C.get(k); };
    docs.forEach((d) => { const c = com(d.comune); if (c) c.docs.push(d.id); });
    pratiche.forEach((p) => { const c = com(p.comune); if (c) c.pratiche.push(p.id); });
    // «buchi»: norma citata da almeno 2 documenti ma senza un documento con quel numero nel nome/fonte
    const tutti = await B.elenco(), haNome = (n) => tutti.some((d) => !d.rimpiazzato && new RegExp("\\b" + n.n + "\\b").test(d.nome + " " + (d.fonte || "")) && (new RegExp(n.a).test(d.nome + " " + (d.fonte || "")) || /\bTUE|testo unico|codice/i.test(d.nome + " " + (d.fonte || ""))));
    const norme = [...N.values()].sort((a, b) => b.docs.length - a.docs.length || b.volte - a.volte);
    norme.forEach((n) => { const m = n.key.match(/(\d+)\/(\d{4})/); n.n = +m[1]; n.a = m[2]; });
    const buchi = norme.filter((n) => n.docs.length >= 2 && !haNome(n));
    const legati = new Set(); norme.forEach((n) => n.docs.forEach((x) => legati.add(x.id))); C.forEach((c) => { if (c.docs.length + c.pratiche.length > 1) c.docs.forEach((i) => legati.add(i)); });
    return { norme, docs, comuni: [...C.values()].sort((a, b) => (b.docs.length + b.pratiche.length) - (a.docs.length + a.pratiche.length)), pratiche, buchi, orfani: docs.filter((d) => !legati.has(d.id)) };
  }
  const correlati = (G, id) => { // documenti che condividono norme (più norme in comune = più vicino) o il Comune
    const d = G.docs.find((x) => x.id === id); if (!d) return [];
    return G.docs.filter((x) => x.id !== id).map((x) => { const c = x.norme.filter((y) => d.norme.some((z) => z.key === y.key)).map((y) => y.nome); const stessoC = d.comune && nc(d.comune) === nc(x.comune); return { d: x, c, stessoC, p: c.length * 2 + (stessoC ? 1 : 0) }; }).filter((x) => x.p > 0).sort((a, b) => b.p - a.p).slice(0, 8);
  };
  // ---------- pagina Markdown con [[collegamenti]] ----------
  function markdown(G) {
    const L = [`# Wiki della Biblioteca`, ``, `Generata dall'app il ${new Date().toLocaleDateString("it-IT")}: ${G.docs.length} documenti, ${G.norme.length} norme citate.`, ``, `## Norme citate`, ``];
    for (const n of G.norme) L.push(`- [[${n.nome}]] — citata in ${n.docs.length} documenti: ${n.docs.map((x) => "[[" + (G.docs.find((d) => d.id === x.id) || {}).nome + "]]").join(", ")}`);
    L.push(``, `## Documenti`, ``);
    for (const d of G.docs) { const c = correlati(G, d.id); L.push(`### ${d.nome}`, d.comune ? `Comune: [[${d.comune}]]${d.piano ? " (" + d.piano + ")" : ""}` : "", d.norme.length ? `Norme citate: ${d.norme.map((x) => "[[" + x.nome + "]]").join(", ")}` : "Nessuna norma riconosciuta nel testo.", c.length ? `Collegati: ${c.map((x) => "[[" + x.d.nome + "]]").join(", ")}` : "", ``); }
    L.push(`## Comuni`, ``); for (const c of G.comuni) L.push(`- [[${c.nome}]]: ${c.docs.length} documenti, ${c.pratiche.length} pratiche`);
    if (G.buchi.length) { L.push(``, `## Norme citate ma non in Biblioteca`, ``); G.buchi.forEach((n) => L.push(`- ${n.nome} (citata in ${n.docs.length} documenti)`)); }
    return L.filter((x, i, a) => !(x === "" && a[i - 1] === "")).join("\n");
  }
  // ---------- pannello ----------
  const nomeDoc = (G, id) => (G.docs.find((d) => d.id === id) || {}).nome || "?";
  const riga = (t, sotto, att) => `<button class="rt-riga" ${att}><span>${t}</span>${sotto ? `<small>${sotto}</small>` : ""}</button>`;
  function render() {
    const o = $("#wk-ov"); if (!o) return; const G = S.g;
    const tab = (k, et) => `<button class="chip${S.vista === k ? " on" : ""}" data-wk-v="${k}">${et}</button>`, q = nc(S.q);
    let corpo = "";
    if (!G) corpo = `<p class="ass-nota">⏳ Leggo i documenti della Biblioteca…</p>`;
    else if (!G.docs.length && S.vista !== "pratiche") corpo = `<p class="ass-vuoto">La Biblioteca è vuota: carica qualche documento (norme, regolamenti, prezzari) e qui compaiono i collegamenti.</p>`;
    else if (S.vista === "norme") {
      const L = G.norme.filter((n) => !q || nc(n.nome).includes(q) || n.docs.some((x) => nc(nomeDoc(G, x.id)).includes(q)));
      corpo = (L.length ? L.slice(0, 80).map((n) => riga(`📜 <b>${esc(n.nome)}</b>`, `citata in ${n.docs.length} document${n.docs.length === 1 ? "o" : "i"}${n.pr ? ` e in ${n.pr.length} pratic${n.pr.length === 1 ? "a" : "he"}` : ""}`, `data-wk-n="${esc(n.key)}"`) + (S.aperto === n.key ? `<div class="bib-ed">${n.docs.map((x) => `<button class="mini" data-wk-d="${esc(x.id)}">${esc(nomeDoc(G, x.id))} (${x.volte}×)</button>`).join(" ")}${(n.sent || []).length ? `<p class="ass-nota">⚖️ Sentenze che la citano (${n.sent.length}): ${n.sent.slice(0, 6).map((z) => (z.link ? `<a href="${esc(z.link)}" target="_blank" rel="noopener">${esc(z.t)}</a>` : esc(z.t))).join(" · ")}</p>` : ""}</div>` : "")).join("") : `<p class="ass-vuoto">Nessuna norma riconosciuta nei testi${q ? " per questa ricerca" : ""}.</p>`);
      if (G.buchi.length && !q) corpo += `<h3 class="bib-h">⚠️ Citate ma non in Biblioteca</h3>` + G.buchi.slice(0, 12).map((n) => `<p class="ass-nota">${esc(n.nome)}: citata in ${n.docs.length} documenti. Carica il testo per far citare ai tecnici l'articolo giusto.</p>`).join("");
    } else if (S.vista === "docs") {
      const L = G.docs.filter((d) => !q || nc(d.nome).includes(q));
      corpo = L.slice(0, 80).map((d) => riga(`${d.riservato ? "🔒 " : ""}📄 <b>${esc(d.nome)}</b>`, `${d.norme.length} norme citate${d.comune ? " · " + esc(d.comune) : ""}`, `data-wk-d="${esc(d.id)}"`) + (S.aperto === d.id ? dettaglio(G, d) : "")).join("") || `<p class="ass-vuoto">Nessun documento.</p>`;
      if (G.orfani.length && !q) corpo += `<h3 class="bib-h">Senza collegamenti (${G.orfani.length})</h3><p class="ass-nota">${G.orfani.slice(0, 20).map((d) => esc(d.nome)).join(" · ")}. Mancano norme riconoscibili e il Comune: aggiungi il Comune dalla Biblioteca per collegarli.</p>`;
    } else if (S.vista === "pratiche") {
      const L = G.pratiche.filter((p) => p.norme.length && (!q || nc(p.titolo).includes(q) || p.norme.some((k) => nc(k).includes(q))));
      corpo = L.length ? L.slice(0, 60).map((p) => { const nomi = p.norme.map((k) => (G.norme.find((n) => n.key === k) || { nome: k.replace(/^\w+ /, "") }).nome);
        const doc = new Set(); p.norme.forEach((k) => { const n = G.norme.find((x) => x.key === k); if (n) n.docs.forEach((x) => doc.add(x.id)); });
        return riga(`🗂️ <b>${esc(p.titolo)}</b>`, `${nomi.length} norme citate: ${esc(nomi.slice(0, 6).join(", "))}`, `data-wk-p="${esc(p.id)}"`) + (doc.size ? `<p class="ass-nota">In Biblioteca ne parlano: ${[...doc].slice(0, 5).map((i) => esc(nomeDoc(G, i))).join(" · ")}</p>` : `<p class="ass-nota">Nessun documento della Biblioteca le cita: carica i testi di queste norme.</p>`); }).join("")
        : `<p class="ass-vuoto">Nessuna pratica cita norme nei fatti, nelle note o nei compiti.</p>`;
    } else {
      const L = G.comuni.filter((c) => !q || c.k.includes(q));
      corpo = L.map((c) => riga(`📍 <b>${esc(c.nome)}</b>`, `${c.docs.length} documenti · ${c.pratiche.length} pratiche`, `data-wk-c="${esc(c.k)}"`) + (S.aperto === "c:" + c.k ? `<div class="bib-ed">${c.docs.map((i) => `<button class="mini" data-wk-d="${esc(i)}">📄 ${esc(nomeDoc(G, i))}</button>`).join(" ")}${c.pratiche.map((i) => { const p = G.pratiche.find((x) => x.id === i); return `<button class="mini" data-wk-p="${esc(i)}">📁 ${esc(p ? p.titolo : "pratica")}</button>`; }).join(" ")}</div>` : "")).join("") || `<p class="ass-vuoto">Nessun Comune ancora: indicalo nei documenti (Biblioteca → Comune…) e nell'immobile delle pratiche.</p>`;
    }
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🕸️ Wiki della Biblioteca</b><button class="mini" data-wk-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">I collegamenti sono letti dai testi nel telefono (nessuna IA, niente esce): norme citate, Comuni e pratiche. Ti dice anche quali norme mancano.</p>
      <div class="hm-es">${tab("norme", "📜 Norme")}${tab("docs", "📄 Documenti")}${tab("comuni", "📍 Comuni")}${tab("pratiche", "🗂️ Pratiche")}</div>
      <label class="ass-chk"><input type="checkbox" id="wk-auto"${S.auto ? " checked" : ""}> Includi anche i documenti automatici (norme, novità, sentenze: più lento)</label>
      <form data-wk-form class="hm-barra"><input id="wk-q" type="search" autocomplete="off" placeholder="Cerca una norma, un documento, un Comune" value="${esc(S.q)}"><button class="hm-vai" aria-label="Cerca">🔍</button></form>
      ${G && G.docs.length ? `<p class="ass-nota">${G.docs.length} documenti · ${G.norme.length} norme · ${G.comuni.length} Comuni</p>` : ""}
      ${corpo}
      <div class="ass-az"><button class="mini" data-wk-md${G && G.docs.length ? "" : " disabled"}>⬇️ Scarica la Wiki (.md)</button><button class="mini" data-wk-ric>🔄 Rileggi tutto</button></div>${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}</div>`;
  }
  function dettaglio(G, d) {
    const c = correlati(G, d.id);
    return `<div class="bib-ed"><b>Norme citate:</b> ${d.norme.length ? d.norme.map((x) => `<button class="mini" data-wk-n="${esc(x.key)}" data-wk-vai="norme">${esc(x.nome)} (${x.volte}×)</button>`).join(" ") : "nessuna riconosciuta"}
      ${c.length ? `<br><b>Collegati:</b> ${c.map((x) => `<button class="mini" data-wk-d="${esc(x.d.id)}" title="${esc(x.c.join(", "))}">${esc(x.d.nome)}${x.c.length ? " · " + x.c.length + " norme in comune" : " · stesso Comune"}</button>`).join(" ")}` : ""}
      <br><button class="mini" data-wk-bib="${esc(d.id)}">📚 Apri nella Biblioteca</button></div>`;
  }
  async function carica() { S.corso = true; S.g = null; render(); try { S.g = await costruisci(); } catch (e) { S.g = { norme: [], docs: [], comuni: [], pratiche: [], buchi: [], orfani: [] }; S.msg = "Non sono riuscito a leggere la Biblioteca: " + (e.message || e); } S.corso = false; render(); }
  async function apri() { let o = $("#wk-ov"); if (!o) { o = document.createElement("div"); o.id = "wk-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Wiki della Biblioteca"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; render(); await carica(); }
  function chiudi() { const o = $("#wk-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-wiki]")) { apri(); return; }
    if (!b("#wk-ov")) return;
    if (b("[data-wk-x]")) { chiudi(); return; }
    const v = b("[data-wk-v]"); if (v) { S.vista = v.dataset.wkV; S.aperto = ""; render(); return; }
    const n = b("[data-wk-n]"); if (n) { if (n.dataset.wkVai) { S.vista = "norme"; S.q = ""; } S.aperto = S.aperto === n.dataset.wkN ? "" : n.dataset.wkN; render(); return; }
    const bb = b("[data-wk-bib]"); if (bb) { chiudi(); if (window.BIBLIO) window.BIBLIO.apri(); return; }
    const d = b("[data-wk-d]"); if (d) { S.vista = "docs"; S.q = ""; S.aperto = S.aperto === d.dataset.wkD ? "" : d.dataset.wkD; render(); return; }
    const c = b("[data-wk-c]"); if (c) { S.aperto = S.aperto === "c:" + c.dataset.wkC ? "" : "c:" + c.dataset.wkC; render(); return; }
    const p = b("[data-wk-p]"); if (p) { chiudi(); if (window.apriPraticaStudio) window.apriPraticaStudio(p.dataset.wkP); return; }
    if (b("[data-wk-ric]")) { try { localStorage.removeItem("wiki_ref"); } catch (x) { /* ok */ } await carica(); return; }
    if (b("[data-wk-md]") && S.g) {
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([markdown(S.g)], { type: "text/markdown" })); a.download = `wiki-biblioteca-${new Date().toISOString().slice(0, 10)}.md`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); S.msg = "Pagina scaricata."; render();
    }
  });
  document.addEventListener("submit", (e) => { if (!e.target.closest || !e.target.closest("[data-wk-form]")) return; e.preventDefault(); S.q = ($("#wk-q") || {}).value || ""; S.aperto = ""; render(); const i = $("#wk-q"); if (i) i.focus(); });
  document.addEventListener("change", async (e) => { if (e.target && e.target.id === "wk-auto") { S.auto = e.target.checked; await carica(); } });
  window.Wiki = { apri, chiudi, costruisci, estrai, markdown, correlati };
})();
