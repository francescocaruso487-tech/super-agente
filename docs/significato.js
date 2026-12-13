/* 🧩 Notizie per significato (v336): raggruppa le notizie che parlano della stessa cosa anche con parole diverse.
   Con il modello «Abbinamenti» già scaricato (multilingual-e5, solo sul telefono) usa il significato; senza, usa le parole in comune del titolo.
   Non cambia né cancella nulla: mostra solo «N notizie sullo stesso tema». */
(function () {
  const STOP = new Set("il lo la i gli le un uno una di a da in con su per tra fra e o ma se che non come del dello della dei degli delle al allo alla ai agli alle nel nello nella nei negli nelle sul sullo sulla sui sugli sulle dal dallo dalla dai dagli dalle più sono è ha anche ecco nuovo nuova nuovi nuove".split(" "));
  const parole = (t) => new Set(String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !STOP.has(w)));
  const jacc = (a, b) => { let n = 0; a.forEach((w) => { if (b.has(w)) n++; }); const u = a.size + b.size - n; return u ? n / u : 0; };
  const coseno = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  // gruppi di indici: legge i titoli (max 60), lega con la prima notizia abbastanza simile
  async function raggruppa(titoli, opz = {}) {
    const T = titoli.slice(0, 60); let sim, modo = "parole";
    if (!opz.senzaModello && !(window.Leggera && window.Leggera()) && window.Locale && Locale.attivo && Locale.attivo("emb") && Locale.vettori) {
      try { const V = await Locale.vettori(T, "p"); sim = (i, j) => coseno(V[i], V[j]); modo = "significato"; } catch (e) { sim = null; }
    }
    const soglia = modo === "significato" ? 0.86 : 0.45;
    if (!sim) { const W = T.map(parole); sim = (i, j) => jacc(W[i], W[j]); }
    const G = [], ass = new Array(T.length).fill(-1);
    for (let i = 0; i < T.length; i++) { for (let g = 0; g < G.length; g++) if (G[g].some((j) => sim(i, j) >= soglia)) { G[g].push(i); ass[i] = g; break; } if (ass[i] < 0) { ass[i] = G.length; G.push([i]); } }
    return { gruppi: G.filter((g) => g.length > 1), modo };
  }
  window.Significato = { raggruppa };
})();
