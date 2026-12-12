/* 🗣️ Comandi a frase libera per la barra della Home (v267): capisce frasi normali SENZA IA (parole chiave e nomi delle pratiche), così non consuma richieste
   e i nomi dei clienti non escono dal telefono. Esempi: «apri la pratica Rossi», «aggiungi un compito alla pratica Rossi: chiamare il comune domani»,
   «ricordami di inviare la CILA per Rossi tra 3 giorni», «scrivi nella pratica Rossi: il cliente ha firmato», «cosa scade questa settimana»,
   «quali pratiche sono ferme», «chi aspetta il cliente», «compiti aperti», «come vanno i cantieri». Quello che non capisce lo lascia al tecnico, come prima.
   `prova(q)` restituisce { titolo, righe: [{t, pid?}] } oppure null. Scrive solo quando la frase è un ordine esplicito (compito, nota). */
(() => {
  const DAY = 864e5, STOP = new Set(["della", "dello", "delle", "degli", "dell", "del", "dei", "per", "con", "una", "uno", "alla", "nella", "sulla", "pratica", "pratiche", "cliente", "lavori", "lavoro"]);
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const P = () => { try { return window.praticheTutte ? window.praticheTutte().filter((p) => p.stato === "aperta") : []; } catch (e) { return []; } };
  const parole = (s) => norm(s).split(" ").filter((w) => w.length >= 3 && !STOP.has(w));
  // pratiche che somigliano al nome scritto: contano le parole del nome che compaiono nel titolo
  function trova(nome) {
    const w = parole(nome); if (!w.length) return [];
    const R = P().map((p) => { const t = norm(p.titolo); return { p, n: w.filter((x) => t.includes(x)).length }; }).filter((x) => x.n > 0);
    const max = Math.max(0, ...R.map((x) => x.n)); return R.filter((x) => x.n === max).map((x) => x.p);
  }
  const dIt = (iso) => iso ? new Date(iso + "T12:00").toLocaleDateString("it-IT", { day: "numeric", month: "numeric" }) : "";
  const ymd = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  const compitiAperti = () => P().flatMap((p) => (p.compiti || []).filter((c) => !c.ok).map((c) => ({ pid: p.id, tit: p.titolo, t: c.t, d: c.d || "" })));
  const riga = (c) => ({ t: `${c.d ? dIt(c.d) + " · " : ""}${c.t} — ${String(c.tit).slice(0, 30)}`, pid: c.pid });
  const scelta = (nome, L) => ({ titolo: `Quale pratica intendi con «${nome}»?`, righe: L.slice(0, 6).map((p) => ({ t: String(p.titolo).slice(0, 60), pid: p.id })) });
  const manca = (nome) => ({ titolo: `Non trovo una pratica aperta con «${nome}».`, righe: [] });
  // una data scritta in fondo al nome («… per Rossi tra 3 giorni») appartiene al compito, non al nome della pratica
  const DATA_FINE = /\s+((?:entro\s+)?(?:domani|oggi|dopodomani|stasera|tra\s+\d+\s+(?:giorn\w+|settiman\w+|mes\w+)|il\s+\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?|\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?|la prossima settimana))$/i;
  const separaData = (nome) => { const m = DATA_FINE.exec(nome); return m ? { nome: nome.slice(0, m.index).trim(), data: m[1] } : { nome, data: "" }; };
  // dopo il nome della pratica: «: testo» oppure «, testo»
  function conPratica(nome, testo, fn) { const L = trova(nome); if (!L.length) return manca(nome); if (L.length > 1) return scelta(nome, L); return fn(L[0], testo); }

  function prova(q) {
    const l = norm(q); if (!l) return null;
    let m;
    // --- incarico complesso: apre il pannello Incarichi con il testo già scritto (il piano parte solo se premi tu) ---
    if ((m = /^incarico\s*[:\-]\s*(.{10,})$/i.exec(String(q).trim())) && window.Orchestra) { window.Orchestra.apri(m[1]); return { titolo: "📌 Ho aperto Incarichi con il tuo lavoro: premi «Prepara il piano».", righe: [] }; }
    // --- scrivere: compito e nota (ordine esplicito) ---
    if ((m = /^(aggiungi|metti|crea|nuovo|inserisci)\s+(un\s+|il\s+)?(compito|promemoria)\s+(alla|nella|sulla|per la|per|in)\s+(pratica\s+)?(.+?)\s*[:;]\s*(.+)$/i.exec(String(q).trim()))) {
      const nome = m[6].replace(/^(di|del|dello|della)\s+/i, ""), testo = m[7].trim();
      return conPratica(nome, testo, (p, t) => { const r = window.aggiungiCompitoPratica && window.aggiungiCompitoPratica(p.id, t); return r ? { titolo: `✅ Compito aggiunto alla pratica «${String(p.titolo).slice(0, 40)}»${r.d ? ", scade il " + dIt(r.d) : ""}.`, righe: [{ t: t.slice(0, 80), pid: p.id }] } : { titolo: "Non sono riuscito ad aggiungerlo.", righe: [] }; });
    }
    if ((m = /^ricordami\s+(di\s+)?(.+?)\s+(?:per|nella pratica|sulla pratica|alla pratica|pratica)\s+(?:la\s+pratica\s+)?(.+)$/i.exec(String(q).trim()))) {
      const sd = separaData(m[3].trim()), nome = sd.nome, testo = (m[2].trim() + " " + sd.data).trim();
      return conPratica(nome, testo, (p, t) => { const r = window.aggiungiCompitoPratica && window.aggiungiCompitoPratica(p.id, t); return r ? { titolo: `✅ Te lo ricordo: compito nella pratica «${String(p.titolo).slice(0, 40)}»${r.d ? ", scade il " + dIt(r.d) : " (senza data)"}.`, righe: [{ t: t.slice(0, 80), pid: p.id }] } : null; });
    }
    if ((m = /^(scrivi|annota|appunta|nota)\s+(nella|sulla|alla|per la|in)\s+pratica\s+(.+?)\s*[:;]\s*(.+)$/i.exec(String(q).trim()))) {
      return conPratica(m[3].trim(), m[4].trim(), (p, t) => window.aggiungiFattoPratica && window.aggiungiFattoPratica(p.id, t) ? { titolo: `✅ Scritto tra i fatti della pratica «${String(p.titolo).slice(0, 40)}».`, righe: [{ t: t.slice(0, 80), pid: p.id }] } : null);
    }
    // --- aprire una pratica per nome ---
    if ((m = /^(apri|vai a|vai alla|mostrami|mostra|fammi vedere)\s+(la\s+|lo\s+|il\s+)?(pratica\s+)?(di\s+|del\s+|dello\s+|della\s+)?(.+)$/.exec(l))) {
      const esplicita = !!m[3], L = trova(m[5]);
      if (L.length === 1) return { titolo: `Apro «${String(L[0].titolo).slice(0, 50)}»`, righe: [{ t: String(L[0].titolo).slice(0, 60), pid: L[0].id }], apri: L[0].id };
      if (esplicita) return L.length ? scelta(m[5], L) : manca(m[5]);
    }
    // --- domande sull'attività (solo lettura) ---
    const ora = Date.now(), pr = P();
    if (/\b(scad\w*|cosa devo fare|da fare)\b.*\b(oggi|domani|settimana|prossimi giorni)\b|\bcosa scade\b|\bscadenze\b/.test(l)) {
      const gg = /\boggi\b/.test(l) ? 0 : /\bdomani\b/.test(l) ? 1 : 7, lim = ymd(new Date(ora + gg * DAY));
      const L = compitiAperti().filter((c) => c.d && c.d <= lim).sort((a, b) => a.d.localeCompare(b.d));
      return { titolo: L.length ? `${L.length} ${L.length === 1 ? "compito" : "compiti"} ${gg === 0 ? "per oggi (o già scaduti)" : gg === 1 ? "entro domani" : "entro 7 giorni"}:` : `Niente in scadenza ${gg === 0 ? "oggi" : gg === 1 ? "entro domani" : "nei prossimi 7 giorni"}.`, righe: L.slice(0, 10).map(riga) };
    }
    if (/\b(ferm[ae]|bloccat[ae]|non si muov)/.test(l) && /\bpratic/.test(l)) {
      const R = window.Regole ? window.Regole.TIPI.ferma.cerca({ P: window.praticheTutte(), ora }, 14) : [];
      return { titolo: R.length ? `${R.length} ${R.length === 1 ? "pratica ferma" : "pratiche ferme"} da più di 14 giorni:` : "Nessuna pratica ferma da più di 14 giorni.", righe: R.slice(0, 10).map((x) => ({ t: x.t, pid: x.pid })) };
    }
    if (/\b(aspett\w*|attesa)\b.*\bcliente\b|\bcliente\b.*\b(non risponde|silenzio)\b|\bsollecit/.test(l)) {
      const L = pr.filter((p) => p.fase === "cliente");
      return { titolo: L.length ? `${L.length} ${L.length === 1 ? "pratica aspetta" : "pratiche aspettano"} il cliente:` : "Nessuna pratica aspetta il cliente.", righe: L.slice(0, 10).map((p) => ({ t: `${String(p.titolo).slice(0, 50)} — da ${Math.max(0, Math.floor((ora - (p.faseD || ora)) / DAY))} giorni`, pid: p.id })) };
    }
    if (/\bcompiti\b.*\b(aperti|da fare|ancora)\b|\bcosa devo fare\b|\bche compiti\b/.test(l)) {
      const L = compitiAperti().sort((a, b) => (a.d || "9999").localeCompare(b.d || "9999"));
      return { titolo: L.length ? `${L.length} compiti aperti (i primi 10):` : "Nessun compito aperto.", righe: L.slice(0, 10).map(riga) };
    }
    if (/\b(quante|numero)\b.*\bpratich|\bpratiche aperte\b/.test(l)) return { titolo: `Hai ${pr.length} ${pr.length === 1 ? "pratica aperta" : "pratiche aperte"}.`, righe: pr.slice(0, 8).map((p) => ({ t: String(p.titolo).slice(0, 60), pid: p.id })) };
    if (/\bcantier\w*\b/.test(l) && /\b(come vanno|stato|avanzamento|a che punto|quanti)\b/.test(l) && window.Cantiere) {
      const L = window.Cantiere.lista(), k = window.Cantiere.calcola;
      return { titolo: L.length ? "Cantieri:" : "Non hai ancora creato cantieri (Altro → Cantiere).", righe: L.map((c) => ({ t: `${c.nome}: ${k.prossimoSal(c).pc}% · ${(c.sal || []).length} SAL${k.sottoScorta(c).length ? " · ⚠️ materiali sotto scorta" : ""}${k.docVicini(c).length ? " · ⏰ documenti in scadenza" : ""}` })) };
    }
    return null;
  }
  window.Comandi = { prova, trova };
})();
