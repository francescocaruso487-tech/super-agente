/* 🔎 Ricerca universale (v272): una frase nella barra della Home, «trova ovunque …», cerca in un colpo solo nelle pratiche (titolo, note, fatti, compiti),
   nei documenti della Biblioteca (con pagina) e nelle notizie. Tutto sul telefono, SENZA IA e senza consumare richieste: i nomi dei clienti non escono.
   `ovunque(q)` → { titolo, righe: [{ t, pid? | nid? | bib? }] }. Le righe sono già nel formato della Home. */
(() => {
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const STOP = new Set(["della", "dello", "delle", "degli", "dell", "del", "dei", "per", "con", "una", "uno", "alla", "nella", "sulla", "che", "come", "sono", "nei", "nel", "sul", "ovunque", "dappertutto", "trova", "cerca"]);
  const parole = (s) => [...new Set(norm(s).split(" ").filter((w) => w.length >= 3 && !STOP.has(w)))];
  const rad = (w) => w.length > 5 ? w.slice(0, w.length - 1) : w; // «sismica» trova anche «sismico»
  // v295 «secondo cervello»: parole affini del mestiere, così «condono» trova anche «sanatoria» e «accertamento di conformità» (ricerca per significato
  // approssimata, tutta sul telefono, senza IA né scaricamenti). Ogni gruppo è un insieme di parole che vogliono dire quasi la stessa cosa.
  const GRUPPI = [["sanatoria", "condono", "accertamento di conformita", "abuso edilizio", "abusivo", "difformita"], ["vincolo", "vincoli", "tutela", "paesaggistico", "paesaggistica", "soprintendenza"], ["sismica", "sismico", "antisismica", "terremoto", "sismabonus", "strutturale"],
    ["agibilita", "abitabilita", "scia agibilita"], ["permesso di costruire", "titolo edilizio", "titolo abilitativo", "cila", "scia", "cilas"], ["bonus", "detrazione", "agevolazione", "superbonus", "ecobonus", "incentivo", "contributo"], ["catasto", "catastale", "docfa", "visura", "planimetria", "rendita"],
    ["sicurezza", "cantiere", "psc", "pos", "dvr", "csp", "cse"], ["condominio", "assemblea", "millesimi", "amministratore"], ["imu", "tasi", "tributo", "tassa", "tari"], ["successione", "eredita", "erede", "testamento"], ["compravendita", "rogito", "preliminare", "caparra", "atto di vendita"],
    ["appalto", "gara", "bando", "codice dei contratti", "affidamento", "anac"], ["energia", "energetico", "ape", "cappotto", "isolamento", "fotovoltaico", "pompa di calore"], ["contratto", "clausola", "recesso", "penale", "scadenza", "disdetta"], ["firma digitale", "firma qualificata", "spid", "pec", "cie"]];
  // v320 ricerca per significato (senza modello): altri gruppi di parole che vogliono dire cose vicine, così «cambio d'uso» trova anche «mutamento di destinazione»
  GRUPPI.push(["variante", "varianti", "variante in corso d'opera", "modifica progetto"], ["frazionamento", "fusione", "cambio d'uso", "mutamento di destinazione", "destinazione d'uso"],
    ["catasto", "docfa", "pregeo", "visura", "planimetria catastale", "variazione catastale", "rendita"], ["demolizione", "ricostruzione", "ristrutturazione", "ampliamento", "sopraelevazione", "piano casa"],
    ["distanze", "distacco", "confine", "dm 1444", "altezza massima", "volume", "cubatura", "indice di edificabilita"], ["fognatura", "scarichi", "allaccio", "acque reflue", "depurazione"],
    ["mutuo", "finanziamento", "tasso", "taeg", "rata", "surroga"], ["locazione", "affitto", "cedolare secca", "canone", "sfratto", "registrazione contratto"],
    ["amianto", "eternit", "bonifica", "rifiuti", "terre e rocce da scavo"], ["antincendio", "scia antincendio", "cpi", "vigili del fuoco", "prevenzione incendi"],
    ["barriere architettoniche", "disabili", "accessibilita", "ascensore", "l 13/1989"], ["acustica", "rumore", "requisiti acustici", "clima acustico"],
    ["idoneita statica", "collaudo", "relazione di calcolo", "ntc", "deposito sismico"], ["pec", "firma digitale", "spid", "suap", "sue", "portale"],
    ["partita iva", "regime forfettario", "fattura", "iva", "f24", "fiscale"], ["pertinenza", "box", "garage", "tettoia", "pergolato", "veranda", "edilizia libera"]);
  const affini = (w) => { const r = rad(w), G = GRUPPI.find((g) => g.some((x) => norm(x).includes(r) || r.includes(rad(norm(x))))); return G ? G.map(norm).filter((x) => x && !x.includes(r)) : []; };
  const ha = (T, w) => T.includes(rad(w)) || affini(w).some((a) => T.includes(a));
  const stima = (testo, Q) => { const T = norm(testo); let n = 0; for (const w of Q) if (ha(T, w)) n++; return n; };
  const P = () => { try { const L = JSON.parse(localStorage.getItem("ass_pratiche") || "[]"); if (Array.isArray(L) && L.length) return L; } catch (e) { /* ripiego */ } try { return window.praticheTutte ? window.praticheTutte() : []; } catch (e) { return []; } };
  const N = () => { try { return (typeof state !== "undefined" && state.news) || []; } catch (e) { return []; } };
  function inPratiche(Q) {
    const R = [];
    P().forEach((p) => {
      const testi = [p.titolo, p.note, ...(p.fatti || []).map((f) => (typeof f === "string" ? f : f && f.t) || ""), ...(p.compiti || []).map((c) => (c && c.t) || "")];
      const tutto = testi.join(" \n "), n = stima(tutto, Q); if (n < Math.min(Q.length, 2) || !n) return;
      const T = norm(tutto), prima = testi.find((x) => x && Q.some((w) => ha(norm(x), w))) || "";
      R.push({ s: n + (Q.every((w) => ha(T, w)) ? 2 : 0), t: `${String(p.titolo).slice(0, 50)}${p.stato && p.stato !== "aperta" ? " (" + p.stato + ")" : ""}${prima && prima !== p.titolo ? " · " + String(prima).slice(0, 60) : ""}`, pid: p.id });
    });
    return R.sort((a, b) => b.s - a.s).slice(0, 5);
  }
  function inNotizie(Q) {
    return N().map((n) => ({ s: stima((n.titolo || "") + " " + (n.riassunto || ""), Q), n })).filter((x) => x.s >= Math.min(Q.length, 2) && x.s > 0)
      .sort((a, b) => b.s - a.s).slice(0, 4).map((x) => ({ s: x.s, t: String(x.n.titolo).slice(0, 90), nid: x.n.id }));
  }
  async function inBiblioteca(q) {
    if (!window.BIBLIO || !window.BIBLIO.cerca) return [];
    try { const T = await window.BIBLIO.cerca(q, { riservati: true, n: 6 }), top = T.length ? T[0].s : 0, R = T.filter((r) => r.s > 0 && r.s >= top * 0.25).slice(0, 4); return R.map((r) => ({ t: `${r.nome}, ${r.rif || "p. " + r.pag}: ${String(r.t).replace(/\s+/g, " ").slice(0, 90)}`, bib: true })); } catch (e) { return []; }
  }
  // sentenze del TAR e del Consiglio di Stato (scritte dal bot) e norme del Wiki citate nella domanda
  let SENT = null;
  async function inSentenze(Q) {
    try { if (!SENT) SENT = (await (await fetch("data/sentenze.json")).json()).sentenze || []; } catch (e) { SENT = []; }
    return SENT.slice(0, 600).map((x) => ({ s: stima(`${x.oggetto || ""} ${x.estratto || ""}`, Q), x })).filter((r) => r.s >= Math.min(Q.length, 2) && r.s > 0).sort((a, b) => b.s - a.s).slice(0, 3)
      .map((r) => ({ s: r.s, t: `${r.x.sede || "Sentenza"} n. ${r.x.num || "?"}${r.x.data ? " del " + String(r.x.data).slice(0, 10) : ""}: ${String(r.x.oggetto || "").slice(0, 80)}`, sent: r.x.url || "" }));
  }
  async function inWiki(q) {
    if (!window.Wiki || !window.Wiki.estrai) return [];
    const C = window.Wiki.estrai(q); if (!C.length) return [];
    try { const G = await window.Wiki.costruisci(); return C.map((c) => G.norme.find((n) => n.key === c.key)).filter(Boolean).map((n) => ({ s: 5, t: `${n.nome}: citata in ${n.docs.length} document${n.docs.length === 1 ? "o" : "i"} della Biblioteca${n.sent ? `, in ${n.sent.length} sentenze` : ""}`, wiki: n.key })); } catch (e) { return []; }
  }
  async function ovunque(q) {
    const Q = parole(q); if (!Q.length) return { titolo: "Scrivi cosa cerchi, ad esempio «trova ovunque sismica Maddaloni».", righe: [] };
    const pr = inPratiche(Q), no = inNotizie(Q), bi = await inBiblioteca(q), se = await inSentenze(Q), wk = await inWiki(q), righe = [];
    if (wk.length) { righe.push({ t: "— Norme (Wiki) —", sez: true }); righe.push(...wk); }
    if (pr.length) { righe.push({ t: "— Pratiche —", sez: true }); righe.push(...pr); }
    if (bi.length) { righe.push({ t: "— Documenti (Biblioteca) —", sez: true }); righe.push(...bi); }
    if (se.length) { righe.push({ t: "— Sentenze —", sez: true }); righe.push(...se); }
    if (no.length) { righe.push({ t: "— Notizie —", sez: true }); righe.push(...no); }
    const tot = pr.length + bi.length + no.length + se.length + wk.length;
    return { titolo: tot ? `Trovato ${tot} ${tot === 1 ? "risultato" : "risultati"} per «${String(q).slice(0, 40)}»:` : `Niente per «${String(q).slice(0, 40)}» in pratiche, Biblioteca e notizie.`, righe };
  }
  window.Ricerca = { ovunque, _affini: affini, _pratiche: inPratiche, _parole: parole };
})();
