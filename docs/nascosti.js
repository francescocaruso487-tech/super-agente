/* 🗃️ Tolti (v366, regola di Francesco): NIENTE si elimina davvero. Tutto ciò che togli o nascondi (riquadri della Home, funzioni agganciate, suggerimenti,
   elementi nascosti con la pressione lunga, voci della barra e aree di Altro, blocchi di Notizie/Cerca/Studio, schermate mie, scorciatoie)
   resta qui e si rimette con un tocco. Si apre da «＋ Aggiungi → Tolti». Insieme alla regola dei doppioni: ciò che è già messo non compare tra le scelte, ciò che è tolto ricompare qui. */
(function () {
  "use strict";
  const J = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* pieno */ } };
  const pulito = (s) => String(s || "").replace(/^[^\wÀ-ÿ]+/u, "").trim();
  const BAR = { home: "Home", novita: "Notizie", studio: "Studio", archivio: "Cerca", altro: "Altro" };
  const agg = () => { if (window.aggiornaHome) window.aggiornaHome(); else if (window.HOME) window.HOME.disegna(); };
  function lista() {
    const L = [], H = window.HOME, F = window.Funzioni, P = window.Pressione;
    if (H) { const O = H.ordine(H.studio()), T = J("home_tolti", []); T.filter((k) => O.off.includes(k) && H.NOMI[k]).forEach((k) => L.push({ id: "w:" + k, gruppo: "Riquadri della Home", nome: pulito(((J("home_wc", {})[k]) || {}).nome || H.NOMI[k]), nota: "tolto dalla Home", prova: k, rimetti: () => window.Widget && window.Widget.accendi(k) })); }
    if (F) { F.tolte().forEach((i) => { const f = F.poi(i); L.push({ id: "f:" + i, gruppo: "Funzioni staccate dalla Home", nome: f.nome, nota: (f.area && f.area.nome) || "", ico: f.ic, rimetti: () => { F.aggancia(i); agg(); } }); });
      F.scartate().forEach((i) => { const f = F.poi(i); L.push({ id: "g:" + i, gruppo: "Suggerimenti nascosti", nome: f.nome, nota: "non mi interessava", ico: f.ic, rimetti: () => { F.riammetti(i); agg(); } }); }); }
    if (P) { const R = P.reg(); Object.keys(R).filter((k) => R[k].off).forEach((k) => L.push({ id: "p:" + k, gruppo: "Elementi nascosti con la pressione lunga", nome: R[k].lab || R[k].nome || k.replace(/^[a-z]+\[data-[\w-]+="?|"?\]$/g, "").replace(/[:#>\[\]\"]/g, " ").trim().slice(0, 40) || "Elemento", nota: "nascosto", rimetti: () => P.imposta(k, { off: false }) })); }
    if (window.Aspetto) { const a = window.Aspetto.leggi();
      (a.boff || []).forEach((k) => { if (BAR[k]) L.push({ id: "b:" + k, gruppo: "Voci della barra in basso", nome: BAR[k], nota: "nascosta", rimetti: () => { const x = window.Aspetto.leggi(); x.boff = (x.boff || []).filter((y) => y !== k); window.Aspetto.salva(x); window.Aspetto.applica(); } }); });
      (a.alOff || []).forEach((k) => { const ar = (window.Altro && window.Altro.aree || []).find((x) => x.id === k); if (ar) L.push({ id: "a:" + k, gruppo: "Aree di Altro", nome: ar.nome, nota: "nascosta", rimetti: () => { const x = window.Aspetto.leggi(); x.alOff = (x.alOff || []).filter((y) => y !== k); window.Aspetto.salva(x); if (window.Altro && window.Altro.mostraHub) window.Altro.mostraHub(); } }); }); }
    if (window.Modifica) { const a = window.Aspetto ? window.Aspetto.leggi() : { blk: {} }; Object.keys(a.blk || {}).forEach((tab) => ((a.blk[tab] || {}).off || []).forEach((k) => L.push({ id: "m:" + tab + ":" + k, gruppo: "Blocchi di Notizie, Cerca e Studio", nome: k.split(":")[0].replace(/[-_]/g, " ") + " (" + ({ novita: "Notizie", archivio: "Cerca", studio: "Studio" }[tab] || tab) + ")", nota: "nascosto", rimetti: () => window.Modifica.mostra(tab, k) }))); }
    if (window.Schermate) window.Schermate.cestino().forEach((s) => L.push({ id: "s:" + s.id, gruppo: "Schermate mie eliminate", nome: s.nome, nota: (s.blocchi || []).length + " componenti", rimetti: () => window.Schermate.rimetti(s.id) }));
    if (H) { const T = H.leggi("home_sc", null); if (Array.isArray(T)) { const tutte = (window.HOME && window.HOME.scorciatoieTutte) ? window.HOME.scorciatoieTutte() : []; tutte.filter((x) => !T.includes(x[0])).forEach((x) => L.push({ id: "c:" + x[0], gruppo: "Scorciatoie spente", nome: x[2], nota: "spenta", rimetti: () => { H.scrivi("home_sc", [...new Set(T.concat(x[0]))]); H.disegna(); } })); } }
    if (window.ImparareArchivio) window.ImparareArchivio.lista().forEach((x, i) => L.push({ id: "i:" + i, gruppo: "Da imparare: archiviate", nome: x.t, nota: x.motivo, ico: "🗃️", rimetti: () => window.ImparareArchivio.rimetti(window.ImparareArchivio.lista().indexOf(x)) }));
    if (window.PraticaNote) window.PraticaNote.tolte().forEach((x) => L.push({ id: "n:" + x.id, gruppo: "Note interne tolte", nome: String(x.t).slice(0, 60), nota: "nota di una pratica", ico: "📝", rimetti: () => window.PraticaNote.rimetti(x.id) }));
    if (window.AppuntiVeloci) window.AppuntiVeloci.tolte().forEach((x) => L.push({ id: "av:" + x.id, gruppo: "Appunti veloci tolti", nome: String(x.t).slice(0, 60), nota: "appunto veloce", ico: "⚡", rimetti: () => window.AppuntiVeloci.rimetti(x.id) }));
    if (window.MappaGis) window.MappaGis.tolte().forEach((x) => L.push({ id: x.id, gruppo: "Fonti e file della mappa", nome: x.nome, nota: x.nota, ico: "🗂️", rimetti: x.rimetti }));
    if (window.MappaMia) window.MappaMia.tolte().forEach((x) => L.push(x));
    if (window.MappaStrumenti) window.MappaStrumenti.tolte().forEach((x) => L.push(x));
    if (window.MappaCatasto) window.MappaCatasto.tolte().forEach((x) => L.push(x));
    if (window.MisuraPdf) window.MisuraPdf.tolte().forEach((x) => L.push(x));
    if (window.RadarRepo) window.RadarRepo.tolte().forEach((x) => L.push(x));
    return L;
  }
  const rimetti = (id) => { const x = lista().find((y) => y.id === id); if (!x) return false; x.rimetti(); return true; };
  const rimettiTutti = () => { let n = 0; lista().forEach((x) => { try { x.rimetti(); n++; } catch (e) { /* uno non torna: gli altri sì */ } }); return n; };
  window.Nascosti = { lista, rimetti, rimettiTutti, conta: () => lista().length };
})();
