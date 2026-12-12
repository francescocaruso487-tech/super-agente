/* 🔎 Ricerca universale (v272): una frase nella barra della Home, «trova ovunque …», cerca in un colpo solo nelle pratiche (titolo, note, fatti, compiti),
   nei documenti della Biblioteca (con pagina) e nelle notizie. Tutto sul telefono, SENZA IA e senza consumare richieste: i nomi dei clienti non escono.
   `ovunque(q)` → { titolo, righe: [{ t, pid? | nid? | bib? }] }. Le righe sono già nel formato della Home. */
(() => {
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const STOP = new Set(["della", "dello", "delle", "degli", "dell", "del", "dei", "per", "con", "una", "uno", "alla", "nella", "sulla", "che", "come", "sono", "nei", "nel", "sul", "ovunque", "dappertutto", "trova", "cerca"]);
  const parole = (s) => [...new Set(norm(s).split(" ").filter((w) => w.length >= 3 && !STOP.has(w)))];
  const rad = (w) => w.length > 5 ? w.slice(0, w.length - 1) : w; // «sismica» trova anche «sismico»
  const stima = (testo, Q) => { const T = norm(testo); let n = 0; for (const w of Q) if (T.includes(rad(w))) n++; return n; };
  const P = () => { try { const L = JSON.parse(localStorage.getItem("ass_pratiche") || "[]"); if (Array.isArray(L) && L.length) return L; } catch (e) { /* ripiego */ } try { return window.praticheTutte ? window.praticheTutte() : []; } catch (e) { return []; } };
  const N = () => { try { return (typeof state !== "undefined" && state.news) || []; } catch (e) { return []; } };
  function inPratiche(Q) {
    const R = [];
    P().forEach((p) => {
      const testi = [p.titolo, p.note, ...(p.fatti || []).map((f) => (typeof f === "string" ? f : f && f.t) || ""), ...(p.compiti || []).map((c) => (c && c.t) || "")];
      const tutto = testi.join(" \n "), n = stima(tutto, Q); if (n < Math.min(Q.length, 2) || !n) return;
      const T = norm(tutto), prima = testi.find((x) => x && Q.some((w) => norm(x).includes(rad(w)))) || "";
      R.push({ s: n + (Q.every((w) => T.includes(rad(w))) ? 2 : 0), t: `${String(p.titolo).slice(0, 50)}${p.stato && p.stato !== "aperta" ? " (" + p.stato + ")" : ""}${prima && prima !== p.titolo ? " · " + String(prima).slice(0, 60) : ""}`, pid: p.id });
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
  async function ovunque(q) {
    const Q = parole(q); if (!Q.length) return { titolo: "Scrivi cosa cerchi, ad esempio «trova ovunque sismica Maddaloni».", righe: [] };
    const pr = inPratiche(Q), no = inNotizie(Q), bi = await inBiblioteca(q), righe = [];
    if (pr.length) { righe.push({ t: "— Pratiche —", sez: true }); righe.push(...pr); }
    if (bi.length) { righe.push({ t: "— Documenti (Biblioteca) —", sez: true }); righe.push(...bi); }
    if (no.length) { righe.push({ t: "— Notizie —", sez: true }); righe.push(...no); }
    const tot = pr.length + bi.length + no.length;
    return { titolo: tot ? `Trovato ${tot} ${tot === 1 ? "risultato" : "risultati"} per «${String(q).slice(0, 40)}»:` : `Niente per «${String(q).slice(0, 40)}» in pratiche, Biblioteca e notizie.`, righe };
  }
  window.Ricerca = { ovunque, _pratiche: inPratiche, _parole: parole };
})();
