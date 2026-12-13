/* ⚖️ Norme (v232): articoli di TUE 380/2001, codice beni culturali, codice ambiente, sicurezza lavoro, codice contratti, letti ogni giorno dal bot
   scripts/norme.py dal corpus pubblico italia-corpus (docs/data/norme/). Cerca negli articoli, «cosa è cambiato» e confronto di due testi
   (anche due PDF della Biblioteca, ad esempio due versioni dello stesso regolamento). Tutto sul telefono, nessuna IA. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const S = { idx: null, atti: {}, tab: "cerca", q: "", ris: [], aperto: "", msg: "", cmpA: "", cmpB: "", cmpHtml: "", carico: false, docs: [] };

  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const parole = (s) => norm(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2).map((w) => w.length > 5 ? w.slice(0, -1) : w); // radice grezza: «sanzione» e «sanzioni» coincidono

  // ---------- confronto ----------
  // LCS su sequenze di parole (o di frasi): tolgo prima l'inizio e la fine uguali, poi la tabella; sopra 2500x2500 elementi dico che è troppo grande.
  function diffSeq(a, b) {
    let i0 = 0; while (i0 < a.length && i0 < b.length && a[i0] === b[i0]) i0++;
    let ea = a.length, eb = b.length; while (ea > i0 && eb > i0 && a[ea - 1] === b[eb - 1]) { ea--; eb--; }
    const A = a.slice(i0, ea), B = b.slice(i0, eb), n = A.length, m = B.length;
    const out = a.slice(0, i0).map((x) => [0, x]);
    if (n * m > 6.25e6) return null;
    const T = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    let i = 0, j = 0;
    while (i < n && j < m) { if (A[i] === B[j]) { out.push([0, A[i]]); i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) out.push([-1, A[i++]]); else out.push([1, B[j++]]); }
    while (i < n) out.push([-1, A[i++]]); while (j < m) out.push([1, B[j++]]);
    return out.concat(a.slice(ea).map((x) => [0, x]));
  }
  const htmlDiff = (d, sep) => d.map(([t, x]) => t === 0 ? esc(x) : t < 0 ? `<del class="nm-del">${esc(x)}</del>` : `<ins class="nm-ins">${esc(x)}</ins>`).join(sep);
  function confronta(a, b) {
    const pa = String(a).split(/\s+/).filter(Boolean), pb = String(b).split(/\s+/).filter(Boolean);
    const d = diffSeq(pa, pb); if (!d) return null;
    return { html: htmlDiff(d, " "), agg: d.filter((x) => x[0] > 0).length, tol: d.filter((x) => x[0] < 0).length };
  }
  // frasi di un testo lungo (due PDF): confronto per frasi, poi dentro le frasi cambiate lo si vede a occhio
  const frasi = (t) => String(t).replace(/\s+/g, " ").split(/(?<=[.;:!?])\s+(?=[A-ZÀ-Ý0-9(«"])/).map((x) => x.trim()).filter((x) => x.length > 20);
  function confrontaFrasi(a, b) {
    const d = diffSeq(frasi(a), frasi(b)); if (!d) return null;
    const cam = d.filter((x) => x[0] !== 0);
    return { html: cam.length ? cam.map(([t, x]) => `<p>${htmlDiff([[t, x]], "")}</p>`).join("") : "", agg: d.filter((x) => x[0] > 0).length, tol: d.filter((x) => x[0] < 0).length };
  }

  // ---------- dati ----------
  async function indice() {
    if (S.idx) return S.idx;
    try { const r = await fetch("data/norme/indice.json", { cache: "no-cache" }); if (!r.ok) throw new Error(r.status); S.idx = await r.json(); } catch (e) { S.msg = "Le norme non sono ancora state caricate dal bot (parte ogni mattina)."; }
    return S.idx;
  }
  async function carica() {
    const I = await indice(); if (!I || S.carico) return;
    S.carico = true; render();
    for (const a of I.atti) {
      if (S.atti[a.id]) continue;
      try { const r = await fetch(`data/norme/${a.id}.json`); if (!r.ok) throw new Error(r.status); const j = await r.json(); j.articoli.forEach((x) => { x.w = parole(x.t + " " + x.x); x.tw = new Set(parole(x.t)); }); S.atti[a.id] = j; } catch (e) { S.msg = "Non sono riuscito a leggere " + a.nome + " (serve la rete la prima volta)."; }
    }
    S.carico = false; render();
  }
  function cerca(q) {
    const T = [...new Set(parole(q))]; if (!T.length) return [];
    const num = (norm(q).match(/art(?:icolo|\.)?\s*(\d+(?:[- ]?[a-z]+)?)/) || [])[1];
    const out = [];
    for (const id in S.atti) {
      const at = S.atti[id];
      for (const a of at.articoli) {
        let sc = 0;
        for (const t of T) { let c = 0; for (const w of a.w) if (w === t) c++; if (c) sc += 1 + Math.log(c) + (a.tw.has(t) ? 2 : 0); else sc -= 0.3; }
        if (num && a.n === num.replace(/\s+/g, "-")) sc += 6;
        if (sc > 1.5) out.push({ id, a, sc, nome: at.nome });
      }
    }
    return out.sort((x, y) => y.sc - x.sc).slice(0, 25);
  }
  function brano(x, q) {
    const T = parole(q), n = norm(x); let p = -1;
    for (const t of T) { p = n.indexOf(t); if (p >= 0) break; }
    const a = Math.max(0, (p < 0 ? 0 : p) - 80); return (a ? "…" : "") + x.slice(a, a + 260).replace(/\s+/g, " ") + "…";
  }
  const dataIt = (d) => String(d || "").split("-").reverse().join("/");

  // ---------- schermata ----------
  // v325: legami tra norme — dentro un articolo aperto, gli articoli e gli atti richiamati diventano tasti che avviano la ricerca
  function richiami(x) {
    const o = new Set(), t = String(x || "");
    for (const m of t.matchAll(/\bart(?:icolo|\.|t\.)\s*(\d+(?:[- ]?(?:bis|ter|quater|quinquies))?)/gi)) o.add("art. " + m[1].replace(/\s+/g, "-").toLowerCase());
    for (const m of t.matchAll(/\b(d\.?\s?p\.?\s?r\.?|d\.?\s?lgs\.?|decreto legislativo|decreto del presidente della repubblica|legge)\s*(?:n\.\s*)?(\d{1,4})(?:\s*(?:\/|del\s+(?:\d{1,2}\s+\w+\s+)?)(\d{4}))?/gi)) o.add((/lgs|legislativo/i.test(m[1]) ? "D.Lgs. " : /p\.?\s?r|presidente/i.test(m[1]) ? "D.P.R. " : "legge ") + m[2] + (m[3] ? "/" + m[3] : ""));
    return [...o].slice(0, 10);
  }
  // v328: atti importanti che il corpus pubblico non ha: scheda con riassunto breve e link ufficiale (il testo vero si legge sul sito ufficiale)
  const SCHEDE = [
    ["D.M. 1444/1968 (2 aprile 1968)", "Limiti inderogabili di densità edilizia, altezza e distanza tra fabbricati e rapporti tra spazi per insediamenti e spazi pubblici. Definisce le zone territoriali omogenee (A-F) e, all'art. 9, le distanze minime tra edifici (tra pareti finestrate, 10 m).", "https://www.normattiva.it/uri-res/N2Ls?urn:nir:ministero.lavori.pubblici:decreto:1968-04-02;1444"],
    ["D.M. 37/2008 (22 gennaio 2008)", "Sicurezza degli impianti negli edifici (elettrico, gas, termico, idrico…). Prevede il progetto per i casi indicati e la dichiarazione di conformità rilasciata dall'impresa installatrice a fine lavori.", "https://www.normattiva.it/uri-res/N2Ls?urn:nir:ministero.sviluppo.economico:decreto:2008-01-22;37"],
    ["D.Lgs. 192/2005 (19 agosto 2005)", "Rendimento energetico nell'edilizia: requisiti minimi di prestazione energetica, attestato di prestazione energetica (APE), obblighi in caso di costruzione, ristrutturazione e vendita o locazione.", "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-08-19;192"],
    ["D.Lgs. 28/2011 (3 marzo 2011)", "Fonti rinnovabili di energia: obblighi di integrare quote di energia da fonti rinnovabili negli edifici nuovi o sottoposti a ristrutturazioni rilevanti, e procedure autorizzative degli impianti.", "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2011-03-03;28"],
    ["L. 241/1990 (7 agosto 1990)", "Procedimento amministrativo: responsabile del procedimento, termini per concludere, silenzio-assenso, partecipazione e diritto di accesso agli atti.", "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1990-08-07;241"],
  ];
  const schedeHtml = () => `<p class="ass-nota">Questi atti non sono nel corpus con il testo integrale. Sotto c'è un riassunto breve e il link ufficiale: <b>verifica sul testo</b> prima di usarli in una pratica.</p>${SCHEDE.map(([n, r, u]) => `<div class="bib-r"><b>${esc(n)}</b><p>${esc(r)}</p><a class="mini" href="${esc(u)}" target="_blank" rel="noopener">Apri il testo ufficiale (Normattiva)</a></div>`).join("")}`;
  function corpo() {
    const I = S.idx;
    if (S.tab === "schede") return schedeHtml();
    if (!I) return `<p class="ass-nota">${esc(S.msg || "Carico…")}</p>`;
    if (S.tab === "cerca") {
      const n = Object.keys(S.atti).length;
      let h = `<form data-nm-form><input id="nm-q" class="ass-in" type="search" placeholder="Es. «CILA interventi di manutenzione» oppure «art. 6 bis»" value="${esc(S.q)}" autocomplete="off"><button class="mini ass-si">Cerca</button></form>
        <p class="ass-nota">${S.carico ? "Sto caricando i testi (una volta sola)…" : n ? `${n} atti in memoria: ${I.atti.map((a) => esc(a.nome)).join("; ")}.` : "Scrivi cosa cerchi: si caricano i testi."}</p>`;
      if (S.q && !S.carico) h += S.ris.length ? S.ris.map((r) => { const k = r.id + ":" + r.a.n, ap = S.aperto === k; return `<div class="bib-r"><b>${esc(r.nome)} · art. ${esc(r.a.n)}</b>${r.a.t ? ` — ${esc(r.a.t)}` : ""}<p>${ap ? esc(r.a.x).replace(/\n/g, "<br>") : esc(brano(r.a.x, S.q))}</p><button class="mini" data-nm-ap="${esc(k)}">${ap ? "Chiudi" : "Leggi tutto"}</button> <button class="mini" data-nm-cp="${esc(k)}">📋 Copia con la citazione</button>${ap && richiami(r.a.x).length ? `<div class="hm-es"><small>Richiama:</small> ${richiami(r.a.x).map((q) => `<button class="chip" data-nm-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>` : ""}</div>`; }).join("") : `<p class="ass-nota">Nessun articolo trova queste parole.</p>`;
      return h;
    }
    if (S.tab === "cambi") {
      const M = (I.modifiche || []).slice().reverse();
      return `<p class="ass-nota">Ogni mattina il bot confronta gli articoli con quelli del giorno prima. Qui compaiono solo quelli che sono cambiati (il primo giro serve da punto di partenza: non c'è niente da confrontare).</p>` +
        (M.length ? M.slice(0, 40).map((m) => { const at = I.atti.find((a) => a.id === m.atto), d = m.prima && m.dopo ? confronta(m.prima, m.dopo) : null;
          return `<div class="bib-r"><b>${esc(at ? at.nome : m.atto)} · art. ${esc(m.art)}</b> · ${esc(dataIt(m.data))}${m.nuovo ? " · nuovo articolo" : m.tolto ? " · articolo tolto" : ""}<p class="nm-d">${d ? d.html : esc(m.dopo || m.prima)}</p></div>`; }).join("") : `<p class="ass-nota">Nessun articolo è cambiato da quando il bot li legge${I.aggiornato ? " (ultimo giro " + esc(new Date(I.aggiornato).toLocaleDateString("it-IT")) + ")" : ""}.</p>`);
    }
    const opt = (v) => `<option value="">— scegli un documento della Biblioteca —</option>` + S.docs.map((d) => `<option value="${esc(d.id)}"${v === d.id ? " selected" : ""}>${esc(d.nome || d.id)}</option>`).join("");
    return `<p class="ass-nota">Incolla due testi, oppure scegli due documenti della Biblioteca (ad esempio due versioni dello stesso PDF). In verde quello che c'è di nuovo, in rosso quello che è sparito.</p>
      <label class="ass-nota">Versione vecchia</label><select class="ass-in" data-nm-da>${opt(S.dA)}</select><textarea class="ass-in" rows="4" data-nm-a placeholder="oppure incolla qui il testo vecchio">${esc(S.cmpA)}</textarea>
      <label class="ass-nota">Versione nuova</label><select class="ass-in" data-nm-db>${opt(S.dB)}</select><textarea class="ass-in" rows="4" data-nm-b placeholder="oppure incolla qui il testo nuovo">${esc(S.cmpB)}</textarea>
      <button class="mini ass-si" data-nm-go>Confronta</button>${S.cmpHtml ? `<div class="bib-r nm-d">${S.cmpHtml}</div>` : ""}`;
  }
  function render() {
    const o = $("#nm-ov"); if (!o) return;
    const bozza = $("#nm-q") && document.activeElement === $("#nm-q") ? $("#nm-q").value : null; if (bozza != null) S.q = bozza;
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>⚖️ Norme</b><button class="mini" data-nm-x aria-label="Chiudi">✕</button></div>
      <div class="ass-vbtn">${[["cerca", "Cerca"], ["cambi", "Cosa è cambiato"], ["conf", "Confronta due testi"], ["schede", "Atti senza testo"]].map(([k, n]) => `<button class="chip${S.tab === k ? " on" : ""}" data-nm-t="${k}">${n}</button>`).join("")}</div>
      ${corpo()}${S.msg && S.idx ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}<p class="ass-nota">Testi dal corpus pubblico italia-corpus (da Normattiva). Non sono testi ufficiali: per un atto importante controlla sempre la Gazzetta o Normattiva.</p></div>`;
  }
  async function testoDoc(id) {
    if (!window.BIBLIO || !BIBLIO.testo) return "";
    return BIBLIO.testo(id);
  }
  async function apri(tab) {
    let o = $("#nm-ov"); if (!o) { o = document.createElement("div"); o.id = "nm-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Norme"); document.body.appendChild(o); }
    document.body.style.overflow = "hidden"; if (tab) S.tab = tab; render();
    await indice(); render();
    try { S.docs = window.BIBLIO ? await BIBLIO.elenco() : []; } catch (e) { S.docs = []; }
    render();
  }
  function chiudi() { const o = $("#nm-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }

  document.addEventListener("submit", async (e) => {
    const f = e.target.closest && e.target.closest("[data-nm-form]"); if (!f) return;
    e.preventDefault(); S.q = ($("#nm-q") || {}).value || ""; S.aperto = "";
    if (!Object.keys(S.atti).length) await carica();
    S.ris = cerca(S.q); render();
  });
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-norme]")) { apri(); return; }
    if (!b("#nm-ov")) return;
    const rq = b("[data-nm-q]"); if (rq) { S.q = rq.dataset.nmQ; S.aperto = ""; S.ris = cerca(S.q); render(); const i = $("#nm-q"); if (i) i.value = S.q; return; }
    if (b("[data-nm-x]")) { chiudi(); return; }
    const t = b("[data-nm-t]"); if (t) { S.tab = t.dataset.nmT; render(); return; }
    const ap = b("[data-nm-ap]"); if (ap) { S.aperto = S.aperto === ap.dataset.nmAp ? "" : ap.dataset.nmAp; render(); return; }
    const cp = b("[data-nm-cp]"); if (cp) { const [id, n] = cp.dataset.nmCp.split(":"), at = S.atti[id], a = at && at.articoli.find((x) => x.n === n); if (a) { const tx = `${at.nome}, art. ${a.n}${a.t ? " — " + a.t : ""}\n\n${a.x}\n\n(Fonte: corpus italia-corpus da Normattiva, da verificare)`; try { await navigator.clipboard.writeText(tx); cp.textContent = "Copiato"; } catch (x) { cp.textContent = "Non riesco a copiare"; } } return; }
    if (b("[data-nm-go]")) {
      if (S.dA) S.cmpA = await testoDoc(S.dA); if (S.dB) S.cmpB = await testoDoc(S.dB);
      const lungo = S.dA || S.dB || S.cmpA.length > 6000 || S.cmpB.length > 6000;
      const r = lungo ? confrontaFrasi(S.cmpA, S.cmpB) : confronta(S.cmpA, S.cmpB);
      S.cmpHtml = !S.cmpA.trim() || !S.cmpB.trim() ? `<p>Servono tutti e due i testi.</p>` : !r ? `<p>I testi sono troppo lunghi per il confronto sul telefono: prova con una parte.</p>` : `<p><b>${r.agg}</b> ${lungo ? "frasi nuove" : "parole nuove"}, <b>${r.tol}</b> ${lungo ? "frasi tolte" : "parole tolte"}.</p>${r.html || "<p>Nessuna differenza.</p>"}`;
      render();
    }
  });
  document.addEventListener("input", (e) => {
    if (!e.target.closest || !e.target.closest("#nm-ov")) return;
    if (e.target.matches("[data-nm-a]")) S.cmpA = e.target.value;
    if (e.target.matches("[data-nm-b]")) S.cmpB = e.target.value;
  });
  document.addEventListener("change", (e) => {
    if (!e.target.closest || !e.target.closest("#nm-ov")) return;
    if (e.target.matches("[data-nm-da]")) { S.dA = e.target.value; }
    if (e.target.matches("[data-nm-db]")) { S.dB = e.target.value; }
  });
  window.Norme = { richiami, apri, chiudi, _confronta: confronta, _confrontaFrasi: confrontaFrasi, _cerca: cerca, _S: S };
})();
