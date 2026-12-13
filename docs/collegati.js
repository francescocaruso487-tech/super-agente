/* 🔗 Collegati (v356): da una pratica, una scadenza, una notizia o qualunque scheda, un foglio mostra tutto ciò che è collegato nell'app:
   altre pratiche con le stesse parole, notizie che ne parlano, norme citate nel testo, funzioni utili. Un tocco apre la cosa collegata.
   Si apre con la pressione lunga → «Collegati…». I collegamenti si calcolano sul telefono, senza IA e senza mandare nulla fuori. */
(function () {
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const STOP = new Set("della delle degli dello dalla dalle sulla sulle nella nelle questo questa quello quella sono essere stato stati hanno anche come dopo prima quando verifica verificare pratica nuova nuovo ancora tutte tutti oltre senza verso fatto fare serve".split(" "));
  const parole = (t, n) => { const c = {}; norm(t).split(" ").forEach((w) => { if (w.length > 4 && !STOP.has(w) && !/^\d+$/.test(w)) c[w] = (c[w] || 0) + 1; }); return Object.keys(c).sort((a, b) => c[b] - c[a] || b.length - a.length).slice(0, n || 6); };
  const pid = (el) => { const x = el && el.closest && el.closest("[data-pid],[data-hm-p],[data-ass-ap],[data-ass-apri]"); return x ? (x.dataset.pid || x.dataset.hmP || x.dataset.assAp || x.dataset.assApri || "") : ""; };
  const news = () => { try { return (typeof state !== "undefined" && state.news) || []; } catch (e) { return []; } };
  function calcola(el) {
    const host = (el && el.closest && el.closest("[data-pid],[data-hm-p],.ass-riga,.card,.cmd-el,.hm-el,.msg,.ass-docbody")) || el, testo = String((host && host.textContent) || "").replace(/\s+/g, " ").slice(0, 500), P = pid(el), K = parole(testo, 6), out = [];
    const prat = window.praticheTutte ? window.praticheTutte() : [], mia = prat.find((p) => p.id === P);
    const K2 = mia ? parole(mia.titolo + " " + (mia.obiettivo || "") + " " + (mia.compiti || []).map((c) => c.t).join(" "), 8) : K;
    if (K2.length) {
      prat.filter((p) => p.id !== P && p.stato === "aperta").map((p) => ({ p, s: K2.filter((w) => norm(p.titolo + " " + (p.obiettivo || "") + " " + (p.compiti || []).map((c) => c.t).join(" ")).includes(w)).length })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 5).forEach((x) => out.push({ id: "p:" + x.p.id, nome: x.p.titolo, nota: "pratica con le stesse parole", gruppo: "Pratiche" }));
      news().map((n) => ({ n, s: K2.filter((w) => norm(n.titolo || n.title || "").includes(w)).length })).filter((x) => x.s >= (K2.length > 2 ? 2 : 1)).sort((a, b) => b.s - a.s).slice(0, 5).forEach((x) => out.push({ id: "n:" + x.n.id, nome: x.n.titolo || x.n.title, nota: (x.n.fonte || x.n.source || "notizia"), gruppo: "Notizie" }));
    }
    if (window.Norme && window.Norme.richiami) window.Norme.richiami(testo).slice(0, 4).forEach((r) => out.push({ id: "norma:" + r, nome: r, nota: "norma citata nel testo", gruppo: "Norme" }));
    if (window.Funzioni) window.Funzioni.cerca((K2.length ? K2 : K).join(" "), 4).forEach((f) => out.push({ id: "f:" + f.id, nome: f.nome, nota: f.area.nome, ico: f.ic, gruppo: "Funzioni utili" }));
    return { out, K: K2.length ? K2 : K };
  }
  // documenti della Biblioteca e pagine della Wiki che parlano della stessa cosa (solo sul telefono, i riservati restano locali)
  async function extra(el, out, K) {
    try {
      if (window.BIBLIO && K.length) (await window.BIBLIO.cerca(K.join(" "), { n: 5, riservati: true, sePronto: true })).forEach((r) => out.push({ id: "b:" + r.doc, nome: r.nome + (r.pag ? " · p. " + r.pag : ""), nota: "documento della Biblioteca" + (r.rs ? " (riservato)" : ""), gruppo: "Biblioteca" }));
      if (window.Wiki && window.Wiki.costruisci && window.Norme && window.Norme.richiami) {
        const host = (el && el.closest && el.closest("[data-pid],.card,.cmd-el,.hm-el,.ass-docbody")) || el, R = window.Norme.richiami(String((host && host.textContent) || "").slice(0, 600));
        if (R.length) { const G = await window.Wiki.costruisci(); R.slice(0, 3).forEach((r) => { const n = G.norme.find((x) => String(x.nome || x.key).includes(r) || r.includes(String(x.key))); if (n) n.docs.slice(0, 3).forEach((d) => out.push({ id: "b:" + d.id, nome: ((G.docs.find((x) => x.id === d.id) || {}).nome) || "Documento", nota: "cita " + r, gruppo: "Wiki: dove è citata" })); }); }
      }
    } catch (e) { /* senza Biblioteca o Wiki */ }
    const vis = new Set(); return out.filter((o) => { const k = o.id + "|" + o.gruppo; if (vis.has(k)) return false; vis.add(k); return true; });
  }
  async function apri(el) {
    if (!window.Popup) return; let { out, K } = calcola(el); out = await extra(el, out, K);
    if (!out.length) { window.Popup.toast("Nessun collegamento trovato per questa voce"); return; }
    const s = await window.Popup.elenco({ titolo: "Collegati" + (K.length ? " · " + K.slice(0, 3).join(", ") : ""), voci: out }); if (!s) return;
    const [t, ...r] = s.split(":"), v = r.join(":");
    if (t === "p" && window.apriPraticaStudio) { window.vaiTab("studio"); window.apriPraticaStudio(v); }
    else if (t === "b" && window.BIBLIO) window.BIBLIO.apri();
    else if (t === "n") { const n = news().find((x) => String(x.id) === v); if (n && typeof apriNews === "function") apriNews(n); }
    else if (t === "norma" && window.Norme && window.Norme.apri) window.Norme.apri();
    else if (t === "f" && window.Funzioni) window.Funzioni.apri(s.slice(2));
  }
  const possibile = (el) => !!(el && el.closest && el.closest("[data-pid],[data-hm-p],.ass-riga,.card,.cmd-el,.hm-el,.ass-docbody"));
  window.Collegati = { apri, calcola, possibile, parole };
})();
