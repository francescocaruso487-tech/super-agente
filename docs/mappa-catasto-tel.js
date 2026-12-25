/* 📵 Catasto senza internet (v461, scelto da Francesco 25/12; idea nata valutando PMTiles, senza librerie nuove):
   quando salvi una «Zona senza internet» si salvano sul telefono anche i confini delle particelle dei Comuni della zona (docs/data/catasto, Agenzia delle Entrate CC BY 4.0).
   Senza segnale, o se il servizio del catasto non risponde, mappa.js li disegna da qui. Niente dati dei clienti: solo confini pubblici.
   Chiave `mappa_cat_tel` = { codice: { n, d, b } } (nome, data dei dati, riquadro); i file stanno nella cache «catasto-telefono». */
(() => {
  const CACHE = "catasto-telefono", K = "mappa_cat_tel";
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const url = (cod) => new URL(`data/catasto/${cod}.json`, location.href).href;
  const elenco = () => J(K, {});
  const tocca = (a, b) => a[2] >= b[0] && a[0] <= b[2] && a[3] >= b[1] && a[1] <= b[3]; // riquadri [lat min, lon min, lat max, lon max]

  async function leggi(cod) {
    if (!("caches" in window) || !elenco()[cod]) return null;
    try { const r = await (await caches.open(CACHE)).match(url(cod)); const d = r ? await r.json() : null; return d && d.p ? d : null; } catch (e) { return null; }
  }
  async function scrivi(cod, d) { await (await caches.open(CACHE)).put(url(cod), new Response(JSON.stringify(d), { headers: { "content-type": "application/json" } })); }
  // con la rete è arrivata una copia più nuova di un Comune salvato: si aggiorna anche quella sul telefono
  async function rinfresca(cod, d) { const L = elenco(); if (!L[cod] || L[cod].d === d.d) return; try { await scrivi(cod, d); const N = elenco(); if (N[cod]) { N[cod].d = d.d; W(K, N); } } catch (e) { /* resta la copia di prima */ } }

  // ---------- quali Comuni ci sono in un riquadro (confini ISTAT della Campania, già nell'app) ----------
  let conf = null;
  async function confini() {
    if (conf) return conf;
    try { const r = await fetch("data/confini_campania.json"), d = r.ok ? await r.json() : null; if (!d || !Array.isArray(d.comuni)) return null; // null = «non letti» (rete debole, o «{}» del service worker), diverso da «nessun Comune»
      conf = d.comuni.filter((c) => c.cat).map((c) => { const b = [90, 180, -90, -180]; c.g.forEach((pg) => pg[0].forEach(([lo, la]) => { if (la < b[0]) b[0] = la; if (lo < b[1]) b[1] = lo; if (la > b[2]) b[2] = la; if (lo > b[3]) b[3] = lo; })); return { n: c.n, cod: c.cat, g: c.g, b }; });
    } catch (e) { return null; }
    return conf;
  }
  const inAnello = (la, lo, R) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [xi, yi] = R[i], [xj, yj] = R[j]; if ((yi > la) !== (yj > la) && lo < ((xj - xi) * (la - yi)) / (yj - yi) + xi) c = !c; } return c; };
  const inComune = (c, la, lo) => c.g.some((pg) => inAnello(la, lo, pg[0]) && !pg.slice(1).some((h) => inAnello(la, lo, h)));
  // null se i confini non si sono letti
  async function comuniIn(b) {
    const T = await confini(); if (!T) return null; const N = 6, C = T.filter((c) => tocca(c.b, b));
    return C.filter((c) => {
      for (let i = 0; i <= N; i++) for (let k = 0; k <= N; k++) if (inComune(c, b[0] + (b[2] - b[0]) * i / N, b[1] + (b[3] - b[1]) * k / N)) return true;
      return c.g.some((pg) => pg[0].some(([lo, la]) => la >= b[0] && la <= b[2] && lo >= b[1] && lo <= b[3]));
    }).map((c) => [c.n, c.cod]);
  }
  async function comuneNelPunto(la, lo) { const c = (await confini() || []).find((x) => la >= x.b[0] && la <= x.b[2] && lo >= x.b[1] && lo <= x.b[3] && inComune(x, la, lo)); return c ? [c.n, c.cod] : null; }

  // ---------- salvataggio ----------
  // salva i Comuni del riquadro; `ripiego` = [nome, codice] del centro quando la zona è fuori dalla Campania
  async function salvaZona(b, ripiego) {
    const out = { ok: [], mancano: [], errore: false }; if (!("caches" in window)) return out;
    let C = await comuniIn(b); if (!C) { out.errore = true; C = []; } if (!C.length && ripiego) C = [ripiego];
    for (const [n, cod] of C) {
      if (elenco()[cod] && await leggi(cod)) { out.ok.push([n, cod]); continue; }
      try {
        const r = await fetch(`data/catasto/${cod}.json`); if (r.status === 404) { out.mancano.push([n, cod]); continue; }
        const d = r.ok ? await r.json() : null; if (!d || !d.p) throw new Error("vuoto");
        await scrivi(cod, d); const L = elenco(); L[cod] = { n, d: d.d, b: riquadro(d) }; if (!W(K, L)) { await (await caches.open(CACHE)).delete(url(cod)); throw new Error("memoria"); } out.ok.push([n, cod]);
      } catch (e) { out.errore = true; }
    }
    return out;
  }
  function riquadro(d) {
    const b = [90, 180, -90, -180];
    d.p.forEach(([, , fl]) => { let y = d.o[0], x = d.o[1]; for (let i = 0; i < fl.length; i += 2) { y += fl[i]; x += fl[i + 1]; const la = y / d.q, lo = x / d.q; if (la < b[0]) b[0] = la; if (lo < b[1]) b[1] = lo; if (la > b[2]) b[2] = la; if (lo > b[3]) b[3] = lo; } });
    return b;
  }
  // zone salvate prima di questa versione (o rimesse da un backup): si completano da sole, una volta, quando apri la mappa con la rete
  let inCorso = false;
  async function completa() {
    if (inCorso || !navigator.onLine || document.hidden) return; inCorso = true;
    try {
      const L = elenco();
      for (const z of J("mappa_off_zone", []).filter((x) => !x.com || x.com.some((c) => !L[c]) || ((x.man || []).length && Date.now() - (x.tr || 0) > 864e5))) {
        const r = await salvaZona(z.box); if (r.errore) break;
        const Z = J("mappa_off_zone", []), q = Z.find((x) => x.id === z.id); if (q) { q.com = r.ok.map((x) => x[1]); q.man = r.mancano.map((x) => x[1]); q.tr = Date.now(); W("mappa_off_zone", Z); } else await tieni(Z);
      }
    } finally { inCorso = false; }
  }
  // tolta una zona: restano solo i Comuni che servono alle altre
  async function tieni(Z) {
    const serve = new Set(Z.flatMap((z) => z.com || [])), via = Object.keys(elenco()).filter((c) => !serve.has(c));
    for (const cod of via) { try { await (await caches.open(CACHE)).delete(url(cod)); } catch (e) { /* già tolta */ } }
    const L = elenco(); via.forEach((c) => delete L[c]); W(K, L); return via.length;
  }
  const nellaVista = (b) => Object.entries(elenco()).filter(([, x]) => tocca(x.b, b)).map(([cod]) => cod);
  const nomi = (cods) => { const L = elenco(); return (cods || []).filter((c) => L[c]).map((c) => L[c].n); };
  window.CatastoTel = { elenco, leggi, rinfresca, comuniIn, comuneNelPunto, salvaZona, completa, tieni, nellaVista, nomi };
})();
