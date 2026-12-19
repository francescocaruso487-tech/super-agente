/* Mappa catastale della pratica, studio quotidiano, studio del settore
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssStudioGiorno = (ctx) => {
  const { FIGURE, FONTI, get, put, A, haIA, nuovoId, PR, salvaLista, msgsDi, pratica, addDoc, caricaDocs, b64, rispondi, MOD, PAROLE, aggiorna, avviaFerma, titoloAnon, notifica, h24Attivo, correggiDettatura, problema, invia, puoFig, maschera, giaImparata, quandoLibero, nomeFig, consegnaDocx, intestaDocx, sopr, urlDoc } = ctx;
  // ---------- 🗺️ MAPPA catastale (mappa.js): dalla pratica o libera dallo Studio ----------
  window.correggiDettatura = (t) => correggiDettatura(t);
  // 📍 IL LUOGO DELLA PRATICA (motore delle mappe, docs/geo.js): vincoli, rischi, fasce di rispetto, zona sismica e climatica, con le fonti.
  // Si raccoglie da solo quando la pratica ha il punto o foglio e particella; i tecnici lo leggono senza coordinate (luogoIA).
  const luogoIn = {}, luogoKo = {}, luogoRifai = {};
  // la scheda vale solo per il punto da cui è stata raccolta: se cambia particella o punto, è scaduta
  const chiaveLuogo = (p) => { const im = (p && p.imm) || {}; return im.coord && im.coord.length === 2 ? `${(+im.coord[0]).toFixed(5)},${(+im.coord[1]).toFixed(5)}` : [im.comune, im.sezione, im.foglio, im.particella].map((x) => String(x || "").trim().toLowerCase()).join("|"); };
  const luogoGiusto = (p) => !!(p && p.luogo && p.luogo.chiave === chiaveLuogo(p));
  const luogoFresco = (p) => !!(luogoGiusto(p) && window.Geo && p.luogo.v === window.Geo.VERSIONE && Date.now() - (p.luogo.d || 0) < 30 * 864e5);
  async function puntoPratica(p) {
    const im = (p && p.imm) || {};
    if (im.coord && im.coord.length === 2 && isFinite(+im.coord[0])) return { la: +im.coord[0], lo: +im.coord[1] };
    if (window.Mappa && window.Mappa.centroParticella && im.comune && im.foglio && im.particella) { try { const c = await window.Mappa.centroParticella(im.comune, im.foglio, im.particella, im.sezione || ""); if (c && isFinite(c[0])) return { la: +c[0], lo: +c[1] }; } catch (e) { /* comune non ancora pronto */ } }
    return null;
  }
  const haPunto = (p) => { const im = (p && p.imm) || {}; return !!((im.coord && im.coord.length === 2) || (im.comune && im.foglio && im.particella)); };
  async function aggiornaLuogo(p, forza) {
    if (p && luogoIn[p.id] && forza) luogoRifai[p.id] = true; // il punto è cambiato mentre cercavo: rifaccio alla fine
    if (!p || !window.Geo || luogoIn[p.id]) return p && p.luogo;
    if (!forza && (luogoFresco(p) || Date.now() - (luogoKo[p.id] || 0) < 6e5)) return p.luogo;
    luogoIn[p.id] = true; if (A.aperta === p.id) aggiorna(); const chiave = chiaveLuogo(p);
    try {
      const pt = await puntoPratica(p); if (!pt) { luogoKo[p.id] = Date.now(); return p.luogo; }
      const im = p.imm || {}, cs = window.Mappa && window.Mappa.comuneEsigla ? await window.Mappa.comuneEsigla(im.comune || "") : [im.comune || "", ""];
      const S = await window.Geo.scheda({ la: pt.la, lo: pt.lo, comune: cs[0], sigla: cs[1], foglio: im.foglio || "", particella: im.particella || "", superficie: im.supGrafica || 0, omi: im.omi });
      if (!S || !(S.righe || []).some((r) => r.esito !== "errore" && r.g !== "punto")) throw new Error("nessun portale ha risposto");
      const q = pratica(p.id); if (!q) return null;
      if (chiaveLuogo(q) !== chiave) { luogoRifai[p.id] = true; return q.luogo; } // nel frattempo è cambiato il punto: questa scheda non vale
      S.chiave = chiave; q.luogo = S; delete luogoKo[p.id]; salvaLista(); return S;
    } catch (e) { luogoKo[p.id] = Date.now(); return p.luogo; } finally { delete luogoIn[p.id]; if (luogoRifai[p.id]) { delete luogoRifai[p.id]; setTimeout(() => aggiornaLuogo(pratica(p.id), true), 0); } if (A.aperta === p.id) aggiorna(); }
  }
  function luogoIA(p) { return luogoGiusto(p) && window.Geo ? maschera("\n\n" + window.Geo.perIA(p.luogo) + "\nUsa questi dati quando servono (vincoli, distanze, zona sismica, rischi): citali come [Mx] e ricorda che vanno confermati con CDU e certificati.", p.id) : ""; }
  function renderLuogo(p) {
    if (!window.Geo) return "";
    const S = p.luogo, inC = !!luogoIn[p.id], vecchia = S && !luogoGiusto(p);
    if ((!S || vecchia) && !inC && haPunto(p) && Date.now() - (luogoKo[p.id] || 0) > 6e5) setTimeout(() => aggiornaLuogo(pratica(p.id)), 50);
    return `<div class="ass-luogo"><b>📍 Il luogo: vincoli, rischi e fasce di rispetto</b>${vecchia ? `<small class="ass-nota">⚠️ Questa scheda è di un punto diverso da quello attuale della pratica: tocca 🔄 per rifarla. Ai tecnici non la passo.</small>` : ""}${S ? window.Geo.html(S, esc) : `<small class="ass-nota">${inC ? "⏳ Interrogo i portali delle mappe (Regione, ISPRA, INGV, OpenStreetMap)…" : haPunto(p) ? "Non sono riuscito a raccogliere i dati: riprova con 🔄." : "Metti il punto o foglio e particella dalla 🗺️ mappa: poi raccolgo da solo vincoli, rischi e fasce di rispetto."}</small>`}
      <div class="ass-luogo-az">${haPunto(p) ? `<button class="mini" data-ass-luogo-agg${inC ? " disabled" : ""}>${inC ? "⏳ Aggiorno…" : "🔄 Aggiorna"}</button>` : ""}${S ? `<button class="mini" data-ass-luogo-doc>📄 Quadro dei vincoli nel Faldone</button>` : ""}</div></div>`;
  }
  // 🔍 visura e mappa (idea 11): i dati catastali della pratica e la mappa dicono la stessa cosa?
  const ctrlCat = {}, chiaveCat = (p) => { const im = p.imm || {}; return chiaveLuogo(p) + "|" + [im.comune, im.foglio, im.particella, im.mq, im.supGrafica, im.coordDa, im.rilievoGps && im.rilievoGps.d].join("|"); };
  async function controlloCatasto(p) {
    if (!p) return []; const im = p.imm || {}, k = chiaveCat(p); if (ctrlCat[p.id] && ctrlCat[p.id].k === k) return ctrlCat[p.id].R;
    ctrlCat[p.id] = { k, R: null }; const R = [], M = window.Mappa;
    try {
      if (M && M.centroParticella && im.comune && im.foglio && im.particella) { const c = await M.centroParticella(im.comune, im.foglio, im.particella, im.sezione || "").catch(() => null);
        R.push(c ? { e: "no", t: `Foglio ${im.foglio} particella ${im.particella} esiste sulla mappa di ${im.comune}.` } : { e: "si", t: `Non trovo foglio ${im.foglio} particella ${im.particella} sulla mappa di ${im.comune}: numero da controllare in visura (particella soppressa, frazionata o di un'altra sezione?).` }); }
      if (M && M.particellaInPunto && im.coord && im.coord.length === 2) { const x = await M.particellaInPunto(+im.coord[0], +im.coord[1]).catch(() => null);
        if (x && x.particella && im.particella) R.push(x.particella === String(im.particella).trim() && (!im.foglio || x.foglio === String(+im.foglio)) ? { e: "no", t: `Il punto salvato cade proprio nella particella ${x.particella}.` } : { e: "verifica", t: `Il punto salvato${im.coordDa === "gps" ? " col GPS" : ""} cade nel foglio ${x.foglio} particella ${x.particella}, non in quella della pratica (${im.foglio || "?"}/${im.particella}). Controlla quale è giusta.` });
        if (x && x.comune && im.comune && x.comune.toLowerCase() !== String(im.comune).toLowerCase()) R.push({ e: "verifica", t: `Il punto è nel Comune di ${x.comune}, la pratica dice ${im.comune}.` }); }
      const mq = parseFloat(String(im.mq || "").replace(",", ".")), sg = +im.supGrafica || 0;
      if (mq > 0 && sg > 0) { const d = Math.abs(sg - mq) / mq; R.push(d > 0.1 ? { e: "verifica", t: `Superficie: ${mq} m² nei dati della pratica, ≈ ${sg} m² dalla mappa (${Math.round(d * 100)}% di differenza). Oltre il 10% conviene controllare visura e rilievo.` } : { e: "no", t: `Superficie coerente: ${mq} m² nei dati, ≈ ${sg} m² dalla mappa.` }); }
      if (im.rilievoGps && sg) { const d = Math.abs(im.rilievoGps.area - sg) / sg; R.push({ e: d > 0.15 ? "verifica" : "no", t: `Rilievo camminando ≈ ${im.rilievoGps.area} m² contro ≈ ${sg} m² della mappa${d > 0.15 ? `: ${Math.round(d * 100)}% di differenza, da controllare (GPS ±${im.rilievoGps.acc} m)` : ""}.` }); }
    } catch (e) { /* controllo non riuscito: si riprova al prossimo giro */ }
    ctrlCat[p.id] = { k, R }; if (A.aperta === p.id) aggiorna(); return R;
  }
  function renderCatasto(p) {
    const im = p.imm || {}; if (!window.Mappa || !(im.particella || (im.coord && im.coord.length === 2))) return "";
    const c = ctrlCat[p.id]; if (!c || c.k !== chiaveCat(p)) { setTimeout(() => controlloCatasto(pratica(p.id)), 80); return `<small class="ass-nota">🔍 Controllo visura e mappa…</small>`; }
    if (!c.R || !c.R.length) return "";
    const IC = { no: "✔", si: "⛔", verifica: "🔎" };
    return `<div class="ass-luogo"><b>🔍 Visura e mappa</b>${c.R.map((r) => `<div class="geo-r es-${r.e}"><span class="geo-e">${IC[r.e]}</span><span><small>${esc(r.t)}</small></span></div>`).join("")}</div>`;
  }
  // 🏢 idee 13 e 25: ogni giorno (app aperta) lo studio ricontrolla i luoghi delle pratiche aperte con la scheda più vecchia di 30 giorni;
  // se cambia un vincolo, un rischio o una fascia di rispetto, lo scrive nella pratica e manda l'avviso (senza nome del cliente)
  async function giroLuoghi() {
    if (!window.Geo || get("ass_giro_luoghi", "") === new Date().toISOString().slice(0, 10)) return;
    put("ass_giro_luoghi", new Date().toISOString().slice(0, 10));
    const L = PR.filter((p) => p.stato === "aperta" && p.luogo && luogoGiusto(p) && Date.now() - Math.max(p.luogo.d || 0, p.luogo.prova || 0) > 30 * 864e5).sort((a, b) => Math.max(a.luogo.d || 0, a.luogo.prova || 0) - Math.max(b.luogo.d || 0, b.luogo.prova || 0)).slice(0, 3);
    for (const p of L) { p.luogo.prova = Date.now(); salvaLista(); // segno il tentativo: se i portali non rispondono, domani tocca alle altre
      const prima = {}; (p.luogo.righe || []).filter((r) => ["vincoli", "rischi", "fasce"].includes(r.g) && r.esito !== "errore").forEach((r) => { prima[r.k] = r.esito; });
      const S = await aggiornaLuogo(p, true); const q = pratica(p.id); if (!S || !q || q.luogo !== S) continue;
      const cambi = (S.righe || []).filter((r) => prima[r.k] && r.esito !== "errore" && prima[r.k] !== r.esito);
      if (!cambi.length) continue;
      const t = cambi.map((r) => `${r.k}: da «${Geo.ESITO[prima[r.k]] || prima[r.k]}» a «${Geo.ESITO[r.esito] || r.esito}» (${r.fonte})`).join("; ");
      (q.fatti = q.fatti || []).push({ t: `📍 Cambiato il luogo: ${t}`.slice(0, 300), fig: "", d: Date.now() }); salvaLista();
      if (get("ass_avvisi", "si") === "si") notifica("avviso", titoloAnon(q), ["📍 Ricontrollando le mappe del luogo è cambiato qualcosa:", ...cambi.slice(0, 4).map((r) => `• ${r.k}: ora ${Geo.ESITO[r.esito] || r.esito}`), "👉 Apri la pratica: tab Dati, «Il luogo»."], { pid: q.id, fonte: "Motore delle mappe" });
    }
  }
  setTimeout(() => { quandoLibero(() => giroLuoghi().catch((e) => problema("Ricontrollo dei luoghi", e))); }, 200000);
  function quadroDocx(p) {
    const S = p && p.luogo; if (!S || !window.Geo) return;
    const B = [...intestaDocx(p, "Quadro dei vincoli, dei rischi e delle fasce di rispetto")];
    window.Geo.GRUPPI.forEach(([g, t]) => { const L = (S.righe || []).filter((r) => r.g === g); if (L.length) B.push({ h: t.replace(/^\S+\s+/, "") }, { tab: [["Voce", "Esito", "Dettaglio", "Fonte"], ...L.map((r) => [r.k, window.Geo.ESITO[r.esito] || r.esito, r.v, r.fonte || ""])] }); });
    B.push({ p: `Dati raccolti automaticamente il ${new Date(S.d).toLocaleDateString("it-IT")} dai portali pubblici indicati in ogni riga. Sono indicativi: fanno fede il certificato di destinazione urbanistica (CDU), gli atti del Comune e degli enti competenti. Le voci «da verificare» vanno controllate prima di firmare.`, i: true, size: 9 });
    Promise.resolve(consegnaDocx(p.id, "Quadro dei vincoli " + (p.titolo || ""), B)).catch(() => { A.errore = "Non sono riuscito a creare il quadro dei vincoli: riprova."; aggiorna(); });
  }
  window.apriMappaPratica = (pid) => { const p = pratica(pid); if (p) apriMappa(p); }; // v283: dalla Home, «Mappa» accanto alla pratica
  window.praticaHaPunto = (pid) => { const p = pratica(pid); return !!p && haPunto(p); };
  function apriMappa(p) {
    if (!window.Mappa) return;
    if (!p) return window.Mappa.apri({ gps: true,
      pratiche: PR.filter((x) => x.imm && ((x.imm.coord && x.imm.coord.length === 2) || (x.imm.comune && x.imm.foglio && x.imm.particella))).map((x) => ({ id: x.id, titolo: x.titolo, comune: x.imm.comune, foglio: x.imm.foglio, particella: x.imm.particella, sez: x.imm.sezione || "", ...(x.imm.coord ? { la: x.imm.coord[0], lo: x.imm.coord[1] } : {}) })),
      apriPratica: (id) => { const pa = pratica(id); if (!pa) return; A.acc = false; A.imparare = false; A.bacheca = false; A.agenda = false; A.tutte = false; A.nuova = false; A.ptab = "dati"; A.aperta = id; A.fig = pa.fig || A.fig; A.errore = ""; aggiorna(); window.scrollTo(0, 0); },
      cantiere: (id, o) => { const pa = pratica(id); if (!pa) return; A.acc = false; A.imparare = false; A.bacheca = false; A.agenda = false; A.tutte = false; A.nuova = false; A.aperta = id; A.fig = pa.fig || A.fig; A.ptab = o && o.tempo ? "attrezzi" : "dati";
        if (o && o.tempo && !(pa.tempo || {}).on) { avviaFerma(pa); salvaLista(); } A.errore = ""; aggiorna(); window.scrollTo(0, 0); },
      nuova: (d) => { A.acc = false; A.imparare = false; A.bacheca = false; A.agenda = false; A.tutte = false; A.aperta = null; A.nuova = true; A.nuovoTit = `Immobile ${d.comune} Fg ${d.foglio} Part ${d.particella}`; A.tmpImm = { comune: d.comune, foglio: d.foglio, particella: d.particella, sub: d.sub || "" }; aggiorna(); window.scrollTo(0, 0); } });
    const im = p.imm || {};
    if (!im.comune && !im.foglio && !im.indirizzo && !(A.mapProv = A.mapProv || {})[p.id]) { A.mapProv[p.id] = true; const tx = [p.titolo, ...msgsDi(p.id).filter((m) => m.r === "u").map((m) => m.t)].join(". "), ind = window.Mappa.indirizzoNelTesto && window.Mappa.indirizzoNelTesto(tx); if (ind) { window.Mappa.localizza(tx).then((r) => { if (r && (r.comune || r.la)) { Object.assign(p.imm = p.imm || {}, r.comune ? { comune: r.comune } : {}, r.indirizzo ? { indirizzo: r.indirizzo } : {}, r.foglio ? { foglio: r.foglio, particella: r.particella, sezione: r.sez || "", daVerificare: true } : {}); salvaLista(); } apriMappa(p); }).catch(() => {}); return; } }
    window.Mappa.apri({ imm: im, comune: im.comune,
      usa: (d) => { p.imm = Object.assign({}, p.imm || {}, { comune: d.comune, foglio: d.foglio, particella: d.particella }, d.sub ? { sub: d.sub } : {}, { supGrafica: d.superficie, coord: [+d.la.toFixed(6), +d.lo.toFixed(6)], daVerificare: false, sezione: d.sezione || "" }, d.omi ? { omi: { zona: d.omi.zona, nome: d.omi.nome, sem: d.omi.sem, q: (d.omi.q || []).slice(0, 6) } } : {});
        p.fatti = p.fatti || []; const t = `Immobile: ${d.comune}, foglio ${d.foglio}, particella ${d.particella}${d.sub ? ", sub " + d.sub : ""}; superficie grafica ≈ ${d.superficie} m² (dalla mappa)${d.omi ? `; zona OMI ${d.omi.zona}${(d.omi.q || [])[0] ? ` (${d.omi.q[0].tip} ${d.omi.q[0].stato.toLowerCase()} ${d.omi.q[0].vmin}–${d.omi.q[0].vmax} €/m², semestre ${d.omi.sem})` : ""}` : ""}`;
        if (!p.fatti.some((f) => f.t === t)) p.fatti.push({ t: t.slice(0, 300), fig: "", d: Date.now() }); salvaLista(); aggiorna(); aggiornaLuogo(p, true); },
      luogo: (S, pt) => { const q = pratica(p.id); if (!q) return; const im2 = q.imm = q.imm || {}; if (!im2.coord && pt) { im2.coord = [+pt.la.toFixed(6), +pt.lo.toFixed(6)]; im2.coordDa = "mappa"; }
        q.luogo = Object.assign({}, S, { chiave: pt ? `${(+pt.la).toFixed(5)},${(+pt.lo).toFixed(5)}` : "" }); salvaLista(); aggiorna(); if (!luogoGiusto(q)) aggiornaLuogo(q, true); },
      punto: (d) => { const im2 = p.imm = p.imm || {}; im2.coord = [d.la, d.lo]; im2.coordDa = d.da; if (!im2.comune && d.comune) im2.comune = d.comune; if (!im2.foglio && d.foglio && d.particella) Object.assign(im2, { foglio: d.foglio, particella: d.particella, daVerificare: true });
        p.fatti = p.fatti || []; p.fatti.push({ t: `Posizione ${d.da === "gps" ? "GPS del telefono (sul posto" + (d.acc ? ", precisione ±" + d.acc + " m" : "") + ")" : "scelta sulla mappa"}: ${d.la}, ${d.lo} – https://www.google.com/maps?q=${d.la},${d.lo}`.slice(0, 300), fig: "", d: Date.now() }); salvaLista(); aggiorna(); aggiornaLuogo(p, true); },
      foto: (() => { try { const D = A.docs[p.id] || [], S = sopr(p).foto, ids = new Set(S.map((f) => f.id)); return [...S.filter((f) => f.gps).map((f, i) => { const d = D.find((x) => x.id === f.id); return { la: f.gps.lat, lo: f.gps.lon, n: i + 1, nota: f.nota || "", ts: f.ts, url: d ? urlDoc(d) : "" }; }),
        ...D.filter((d) => d.gps && !ids.has(d.id)).map((d) => ({ la: d.gps.lat, lo: d.gps.lon, n: "da Telegram", nota: d.descr || d.nome || "", ts: d.creato, url: urlDoc(d) }))]; } catch (e) { return []; } })(),
      faldone: async ({ blob, w, h }, nome) => { await addDoc({ id: nuovoId(), pid: p.id, nome, mime: "image/png", size: blob.size, blob, w, h, creato: Date.now(), escluso: true, priv: true, cat: "Catasto" }); caricaDocs(p.id); },
      appunti: (p.appunti || []).slice(-60),
      appunto: (a) => { const q = pratica(p.id); if (!q) return; (q.appunti = q.appunti || []).push(a); q.appunti = q.appunti.slice(-100); (q.fatti = q.fatti || []).push({ t: `Appunto sul posto: ${a.t}`.slice(0, 300), fig: "", d: Date.now() }); salvaLista(); },
      rilievoGps: (r) => { const q = pratica(p.id); if (!q) return; const im2 = q.imm = q.imm || {}; im2.rilievoGps = r; if (!im2.coord) { const c = r.pts.reduce((a, x) => [a[0] + x[0] / r.pts.length, a[1] + x[1] / r.pts.length], [0, 0]); im2.coord = [+c[0].toFixed(6), +c[1].toFixed(6)]; im2.coordDa = "gps"; }
        (q.fatti = q.fatti || []).push({ t: `Rilievo camminando col GPS: superficie ≈ ${r.area} m², perimetro ≈ ${r.per} m (${r.pts.length} punti, precisione ±${r.acc} m, indicativo)`, fig: "", d: Date.now() }); salvaLista(); aggiorna(); },
      // 🕰️ prova dell'epoca: la tavola va nel Faldone; i tecnici la guardano solo quando Francesco lo chiede, in una copia senza Comune, foglio e particella
      epoca: async ({ blob, w, h }, nome) => { await addDoc({ id: nuovoId(), pid: p.id, nome, mime: "image/png", size: blob.size, blob, w, h, creato: Date.now(), escluso: true, priv: true, cat: "Catasto" }); caricaDocs(p.id); },
      chiediEpoca: async ({ blobIA }, anni) => { const q = pratica(p.id); if (!q) return; A.aperta = q.id; A.ptab = "chat"; aggiorna();
        invia(`🕰️ Guarda la tavola «Prova dell'epoca» (foto aeree: ${anni.join(", ")}; la particella è contornata in arancione). Dimmi da quale foto si vede l'opera o il fabbricato e cosa cambia da un anno all'altro, e cosa significa per la regolarità: opera prima del 1967, condoni 1985/1994/2003, sanatoria, prova dell'epoca di costruzione. Se una foto non basta a dirlo, scrivilo.`, { pid: q.id, daApp: true, immagine: { mime: "image/png", data: await b64(blobIA) } }); } });
  }
  // 🗂️ UFFICIO AUTONOMO: dopo ogni scambio il capo ufficio decide quali documenti preparare adesso e chi li fa;
  // ogni professionista prepara la sua BOZZA da solo (in coda, uno dopo l'altro) e dice cosa gli manca. L'utente rivede.
  const tUff = {};
  function programmaUfficio(pid) { clearTimeout(tUff[pid]); tUff[pid] = setTimeout(() => ufficio(pid).catch(() => {}), 6000); }
  async function ufficio(pid) {
    const p = pratica(pid); if (!p || p.stato !== "aperta" || !haIA() || get("ass_ufficio", "si") !== "si" || !puoFig(p.fig, "ufficio") || get("ass_riservato", false)) return; // 🔒 v229 riservata: niente bozze online
    const oggi = new Date().toISOString().slice(0, 10); p.ufficio = p.ufficio || { fatti: [] }; if ((p.ufficio.giorni || {})[oggi] >= 4) return;
    const team = [p.fig, ...(p.team || [])], M = MOD(), fatti = new Set([...(p.ufficio.fatti || []), ...msgsDi(pid).filter((m) => m.doc).map((m) => m.mid || "")]);
    const elenco = Object.entries(M).filter(([k, m]) => (m.per || []).some((f) => team.includes(f)) && !fatti.has(k)).slice(0, 80);
    if (!elenco.length) return;
    const conv = msgsDi(pid).filter((m) => !m.nascosto).slice(-12).map((m) => `${m.r === "u" ? "CLIENTE/UTENTE" : nomeFig(m.fig)}: ${String(m.t).slice(0, 500)}`).join("\n");
    let r; try { r = await rispondi(`PRATICA: ${p.titolo}\nDATI: ${JSON.stringify(p.imm || {})}\nCONVERSAZIONE:\n${conv}\n\nMODELLI DISPONIBILI (chiave — nome — professionisti):\n${elenco.map(([k, m]) => `${k} — ${m.nome} — ${(m.per || []).filter((f) => team.includes(f)).join(",")}`).join("\n")}`, { senzaStoria: true, sistema: `Sei il capo ufficio di uno studio tecnico. In base alla conversazione decidi quali documenti conviene iniziare a preparare SUBITO come bozza, come farebbero dei dipendenti esperti senza aspettare ordini: solo quelli che servono davvero a questa pratica in questa fase e per cui ci sono già abbastanza informazioni. Rispondi SOLO con righe: id_professionista | chiave_modello | perché in poche parole. Massimo 2 righe. Se non c'è niente da preparare adesso scrivi NESSUNO.` }); } catch (e) { return; }
    const L = []; String(r.testo || "").split("\n").forEach((riga) => { const m = /^\s*[-*•]?\s*([a-z_]+)\s*\|\s*([a-z0-9_]+)\s*\|\s*(.*)$/i.exec(riga); if (m && team.includes(m[1].toLowerCase()) && M[m[2]] && !fatti.has(m[2]) && L.length < 2) L.push({ fig: m[1].toLowerCase(), k: m[2], perche: m[3].slice(0, 160) }); });
    if (!L.length) return;
    p.ufficio.fatti = [...(p.ufficio.fatti || []), ...L.map((x) => x.k)]; p.ufficio.giorni = { [oggi]: ((p.ufficio.giorni || {})[oggi] || 0) + L.length }; salvaLista();
    const Ms = msgsDi(pid); Ms.push({ r: "a", fig: p.fig, t: `🗂️ Ci mettiamo al lavoro: ${L.map((x) => `${nomeFig(x.fig)} prepara la bozza di «${M[x.k].nome}» (${x.perche})`).join("; ")}. Ve le lascio nel Faldone da rivedere.`, d: Date.now() }); put("ass_p_" + pid, Ms); aggiorna();
    for (const x of L) invia("", { pid, fig: x.fig, modulo: x.k, scalOk: true, nascondi: true, intervento: "bozza preparata di sua iniziativa", extra: "LAVORO AUTONOMO: stai preparando questa bozza di tua iniziativa dopo la riunione. Usa i dati della pratica e della conversazione; non inventare dati: lascia i segnaposto dove mancano e chiudi con «Mi manca:» e l'elenco puntato delle informazioni o dei documenti da chiedere al cliente." });
  }
  window._ufficio = ufficio;
  // 📍 via e comune detti in chat → punto sulla mappa → foglio e particella (da confermare), in automatico
  async function trovaSullaMappa(p, testo) {
    if (!p || !window.Mappa || !Mappa.localizza || get("ass_riservato", false)) return; // 🔒 v229 riservata: l'indirizzo scritto non va ai servizi online
    const im = (p.imm = p.imm || {}); if (im.foglio && im.particella && !im.daVerificare) return;
    if (!Mappa.indirizzoNelTesto(testo)) return;
    let r; try { r = await Mappa.localizza(testo, im.comune); } catch (e) { return; } if (!r || (!r.la && !r.comune)) return;
    const prima = JSON.stringify([im.comune, im.foglio, im.particella]);
    if (r.comune) im.comune = r.comune; if (r.indirizzo) im.indirizzo = r.indirizzo; if (r.la) im.coord = [+r.la.toFixed(6), +r.lo.toFixed(6)];
    if (r.foglio) { im.foglio = r.foglio; im.particella = r.particella; im.sezione = r.sez || ""; im.daVerificare = true; }
    salvaLista(); if (JSON.stringify([im.comune, im.foglio, im.particella]) === prima) return;
    const C = r.candidati || [], t = r.foglio
      ? `📍 Ho cercato sulla mappa catastale «${r.indirizzo}${r.comune ? ", " + r.comune : ""}»: ${r.sicuro ? "il civico cade in" : "la particella più vicina al punto trovato è in"} ${r.sez ? "sezione " + r.sez + ", " : ""}foglio ${r.foglio}, particella ${r.particella}${C.length > 1 ? ` (altre vicine: ${C.slice(1).map((x) => `foglio ${x.foglio} part. ${x.particella}, ${x.d} m`).join("; ")})` : ""}. L'ho messo nei Dati della pratica come DA CONFERMARE: tocca 🗺️ per vederla e, se è quella giusta, «Usa nella pratica».`
      : r.noIdx ? `📍 Ho trovato «${r.indirizzo}» a ${r.comune} sulla mappa, ma per questo Comune l'elenco delle particelle si sta ancora preparando: tocca 🗺️ e poi la particella per leggerne foglio e numero.`
      : `📍 Ho trovato ${r.indirizzo ? "«" + r.indirizzo + "» a " : ""}${r.comune}: tocca 🗺️ per vedere la zona e scegliere la particella.`;
    const M = msgsDi(p.id); M.push({ r: "a", fig: p.fig, t, d: Date.now() }); put("ass_p_" + p.id, M); if (A.aperta === p.id) aggiorna();
  }
  // dettatura e messaggi: «foglio 5 particella 1009 sub 3» finisce nei dati dell'immobile
  function catastaliDaTesto(p, testo) {
    if (!p || !window.Mappa || !/foglio|particell|mappale|\bsub\b|subaltern/i.test(testo || "")) return false;
    const r = window.Mappa.leggi(testo); if (r.foglio == null && !r.part && !r.sub) return false;
    const im = (p.imm = p.imm || {}); let n = 0;
    if (r.foglio != null && !im.foglio) { im.foglio = String(r.foglio); n++; } if (r.part && !im.particella) { im.particella = r.part; n++; } if (r.sub && !im.sub) { im.sub = r.sub; n++; }
    if (n) salvaLista(); return n > 0;
  }

  // ---------- 📚 STUDIO QUOTIDIANO: ogni giorno gli assistenti leggono le novità e ne tengono le regole nuove (1 domanda al giorno) ----------
  const studioDi = (fid) => get("ass_studio", []).filter((x) => x.fig === fid && Date.now() - x.d < 45 * 864e5).slice(-25); // v226: 25 (lo studio del settore porta tutte le novità)
  async function studioQuotidiano(forza) {
    const oggi = new Date().toISOString().slice(0, 10), st = get("ass_studio_stato", {});
    if ((!forza && st.giorno === oggi) || A.studiando || !haIA() || !(state.news || []).length) return;
    const dopo = forza ? 0 : st.ultimaNews || Date.now() - 3 * 864e5;
    const N = (state.news || []).filter((n) => (n.nicchia === "edilizia" || !n.nicchia) && (n.normativa || n.tipo === "ufficiale" || n.tipo === "software") && Date.parse(n.pubblicata || n.visto) > dopo)
      .sort((a, b) => Date.parse(b.pubblicata || b.visto) - Date.parse(a.pubblicata || a.visto)).slice(0, 30);
    put("ass_studio_stato", { giorno: oggi, ultimaNews: Date.now(), n: N.length, ok: st.ok });
    if (!N.length) return;
    A.studiando = true;
    try {
      const an = state.anteprime || {}, testo = N.map((n, i) => `[N${i + 1}] ${String(n.pubblicata || n.visto || "").slice(0, 10)} · ${n.fonte_nome || ""}${n.tipo === "ufficiale" ? " (ufficiale)" : ""} · ${n.titolo}${(an[n.id] || {}).desc || n.sintesi ? " — " + ((an[n.id] || {}).desc || n.sintesi).slice(0, 300) : ""}`).join("\n");
      const elenco = FIGURE.map((f) => `${f.id}: ${f.nome}`).join("; ");
      const r = await rispondi(testo, { sistema: `Sei il responsabile della formazione di uno studio tecnico multidisciplinare italiano. Leggi le NOVITÀ di oggi e, per ciascun professionista interessato, estrai al massimo 3 cose NUOVE e CONCRETE da sapere da domani (una norma cambiata o abrogata, un nuovo obbligo o scadenza, un bando o contributo, una semplificazione, una nuova versione di un software o portale con cosa cambia). Professionisti: ${elenco}. Prima VERIFICA con la ricerca web il testo ufficiale (Gazzetta Ufficiale, Normattiva, enti, ordini professionali, siti dei software): scarta ciò che non trovi confermato. Scrivi SOLO righe nel formato: id | cosa sapere in una frase precisa con numeri, articolo e norma | Nx. Niente righe per notizie generiche o pubblicitarie.
Poi la RIUNIONE DEL CAFFÈ di domattina: ogni professionista passa ai colleghi di altre materie le novità che servono anche a loro (es. il geometra avvisa l'ingegnere di una modifica al Testo unico edilizia). Righe nel formato: CAFFE | id_chi_parla | id_chi_ascolta | cosa gli dice in una frase | Nx (massimo 8 righe). Se non c'è niente di utile, scrivi NESSUNA.`, senzaStoria: true, web: true });
      const L = get("ass_studio", []), ids = new Set(FIGURE.map((f) => f.id)); let n = 0;
      String(r.testo || "").split("\n").forEach((riga) => { const m = /^\s*[-*•]?\s*([a-z_]+)\s*\|\s*(.+?)\s*\|\s*\[?N(\d+)\]?\s*$/i.exec(riga); if (!m || !ids.has(m[1].toLowerCase())) return; const nn = N[+m[3] - 1]; const t = m[2].replace(/\*\*/g, "").slice(0, 260);
        if (L.some((x) => x.fig === m[1].toLowerCase() && x.t === t)) return; L.push({ fig: m[1].toLowerCase(), t, fonte: nn ? `${nn.fonte_nome || ""}, ${String(nn.pubblicata || nn.visto || "").slice(0, 10)}` : "", link: nn ? nn.link : "", nid: nn ? nn.id : "", d: Date.now(), g: new Date().toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" }) }); n++; });
      const C = [];
      String(r.testo || "").split("\n").forEach((riga) => { const m = /^\s*[-*•]?\s*CAFF[EÈ]\s*\|\s*([a-z_]+)\s*\|\s*([a-z_]+)\s*\|\s*(.+?)\s*\|\s*\[?N(\d+)\]?\s*$/i.exec(riga); if (!m || !ids.has(m[1].toLowerCase()) || !ids.has(m[2].toLowerCase())) return; const nn = N[+m[4] - 1], da = m[1].toLowerCase(), a = m[2].toLowerCase(), t = m[3].replace(/\*\*/g, "").slice(0, 260);
        C.push({ da, a, t, link: nn ? nn.link : "" }); L.push({ fig: a, t: `Da ${nomeFig(da)}: ${t}`, fonte: nn ? `${nn.fonte_nome || ""}, ${String(nn.pubblicata || nn.visto || "").slice(0, 10)}` : "", link: nn ? nn.link : "", nid: nn ? nn.id : "", d: Date.now(), g: new Date().toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" }) }); });
      put("ass_caffe", { giorno: oggi, righe: C.slice(0, 8), fonti: (r.web || []).slice(0, 5).map((w) => ({ t: w.title, u: w.uri })) });
      put("ass_studio", tagliaStudio(L)); put("ass_studio_stato", { giorno: oggi, ultimaNews: Date.now(), n: N.length, ok: n, quando: Date.now() });
      if (n && !A.aperta) aggiorna();
    } catch (e) { put("ass_studio_stato", { giorno: "", ultimaNews: dopo }); problema("Studio quotidiano e riunione del caffè", e); } finally { A.studiando = false; }
  }
  // ---------- 📚 v226 STUDIO DEL SETTORE (scelta di Francesco, 9/12): ogni tecnico, ogni giorno, studia TUTTE le novità del suo settore
  // sui SUOI portali e fonti (FONTI), con la ricerca web (verifica mai tolta). Con l'ufficio H24 acceso lo fa Cloudflare (2 tecnici all'ora,
  // tutti in un giorno); se no il telefono, 3 tecnici a ogni apertura. Le novità entrano nello studio del tecnico (ass_studio, 45 giorni)
  // e i nuovi strumenti tra le competenze da imparare (ass_imparare). Stato in ass_studio_set { fid: quando }.
  const STUDIO_OGNI = 20 * 36e5;
  // tetto PER TECNICO (non uno per tutti): 40 righe dello studio del settore e 15 dalle notizie, così nessuno spinge fuori gli altri
  function tagliaStudio(L) { const c = {}; return L.slice().reverse().filter((x) => { const k = x.fig + (x.set ? "|s" : "|n"); c[k] = (c[k] || 0) + 1; return c[k] <= (x.set ? 40 : 15); }).reverse(); }
  // «Da imparare»: le voci dello studio non ancora fatte restano al massimo 40; le altre (chat, fatte) non si toccano
  function tagliaImparare(I) { const st = I.filter((x) => x.da === "studio" && !x.fatto); if (st.length <= 40) return I; const via = new Set(st.slice(0, st.length - 40).map((x) => x.id)); return I.filter((x) => !via.has(x.id)); }
  function preparaStudio(f) {
    const F = FONTI[f.id] || [], ora = new Date(), mese = ora.toLocaleDateString("it-IT", { month: "long", year: "numeric" });
    const gia = studioDi(f.id).slice(-12).map((x) => "- " + String(x.t).slice(0, 160)).join("\n");
    const sistema = `Sei ${f.nome} in uno studio multidisciplinare in provincia di Caserta. Il tuo mestiere: ${String(f.ruolo || "").slice(0, 700)}
Oggi è il ${ora.toLocaleDateString("it-IT")}. È la tua ora di STUDIO quotidiano: come un vero consulente devi sapere SEMPRE tutto quello che è cambiato nel tuo settore, non una cosa sola. Le tue fonti di fiducia: ${F.map((x) => x[0] + " (" + x[1] + ")").join(", ") || "siti ufficiali del tuo settore"}.
Leggi i RISULTATI DELLA RICERCA WEB e scrivi TUTTE le novità concrete degli ultimi 30 giorni che un professionista del tuo settore deve sapere da domani: norme nuove o cambiate, scadenze, importi e aliquote, tassi e rendimenti, bandi e contributi, prodotti e offerte nuove con il loro nome preciso, sentenze e chiarimenti ufficiali, nuove versioni di portali e software. Solo cose confermate da una fonte dei risultati e ancora in vigore oggi: preferisci le fonti ufficiali e le tue fonti di fiducia. Niente notizie generiche o pubblicità.${gia ? `\nGIÀ LO SAI (non ripeterle, salvo che siano cambiate):\n${gia}` : ""}
Scrivi SOLO righe in questo formato:
SAPERE | cosa sapere in una frase precisa con numeri, date, norma o nome del prodotto | Wn
STRUMENTO | nome del nuovo software, portale, app o servizio | a cosa serve, massimo 15 parole | Wn
Wn è il numero del risultato web che lo conferma. Massimo 12 righe SAPERE e 3 STRUMENTO. Se non c'è niente di nuovo e confermato scrivi solo NESSUNA.`;
    const parole = (PAROLE[f.id] || []).filter((w) => w.length > 4).slice(0, 3).map((w) => w.trim()).join(" ");
    return { sistema, domanda: `Studia adesso tutte le novità del tuo settore (${f.nome}) uscite nell'ultimo mese.`, q: [`novità ${f.nome.toLowerCase()} ${mese}`, `${parole || f.nome} novità ${mese} ${F.slice(0, 3).map((x) => x[0]).join(" ")}`] };
  }
  // legge le righe SAPERE / STRUMENTO; web = [{title, uri}] nell'ordine dei [Wn]
  function applicaStudio(fid, testo, web, meta = {}) {
    if (!FIGURE.some((f) => f.id === fid)) return 0;
    const L = get("ass_studio", []), I = get("ass_imparare", []), g = new Date().toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" }); let n = 0, ni = 0;
    const fonte = (k) => { const w = (web || [])[+k - 1] || null; return w ? { f: String(w.title || "").slice(0, 80), u: w.uri || w.url || "" } : null; };
    String(testo || "").split("\n").forEach((riga) => {
      const s = /^\s*[-*•]?\s*\**SAPERE\**\s*\|\s*(.+?)\s*\|\s*\[?W(\d+)\]?\s*$/i.exec(riga);
      if (s) { const t = s[1].replace(/\*\*/g, "").slice(0, 300), w = fonte(s[2]); if (!w || L.some((x) => x.fig === fid && x.t === t)) return;
        L.push({ fig: fid, t, fonte: w.f, link: w.u, d: meta.d || Date.now(), g, set: true, h24: !!meta.h24 }); n++; return; }
      const m = /^\s*[-*•]?\s*\**STRUMENTO\**\s*\|\s*([^|]+?)\s*\|\s*(.+?)\s*\|\s*\[?W(\d+)\]?\s*$/i.exec(riga);
      if (m) { const w = fonte(m[3]), x = { id: nuovoId(), fig: fid, t: m[1].replace(/\*\*/g, "").trim().slice(0, 140), m: m[2].replace(/\*\*/g, "").trim().slice(0, 160), da: "studio", link: w ? w.u : "" };
        if (w && !I.some((y) => y.t === x.t) && !giaImparata(x)) { I.push(x); ni++; } }
    });
    if (n) put("ass_studio", tagliaStudio(L)); if (ni) put("ass_imparare", tagliaImparare(I));
    const S = get("ass_studio_set", {}); S[fid] = meta.d || Date.now(); put("ass_studio_set", S);
    return n + ni;
  }
  async function studioSettore(f, manuale) {
    if (!f || !haIA() || (A.studioSet = A.studioSet || {})[f.id]) return null;
    if (A.attesa && !manuale) return null;
    A.studioSet[f.id] = true; if (manuale) aggiorna();
    try {
      const x = preparaStudio(f);
      const r = await rispondi(x.domanda, { sistema: x.sistema, senzaStoria: true, senzaAnagrafica: true, web: true, queryWeb: x.q[0], leggero: !manuale });
      if (!(r.web || []).length) throw new Error("nessuna fonte web trovata: lo studio non si salva senza verifica");
      return applicaStudio(f.id, r.testo, r.web);
    } catch (e) { problema(`Studio del settore (${f.nome})`, e); return null; } finally { delete A.studioSet[f.id]; if (manuale) aggiorna(); }
  }
  // senza ufficio H24: a ogni apertura studiano i 3 tecnici che non studiano da più tempo
  async function studioSettoriGiro() {
    if (h24Attivo() || !haIA() || get("ass_avvisi", "si") !== "si") return;
    const S = get("ass_studio_set", {}), ora = Date.now();
    for (const f of FIGURE.filter((x) => ora - (S[x.id] || 0) > STUDIO_OGNI).sort((a, b) => (S[a.id] || 0) - (S[b.id] || 0)).slice(0, 3)) {
      if (A.attesa) return; await studioSettore(f, false);
    }
  }
  function pannelloStudio() {
    const L = get("ass_studio", []).slice(-30).reverse(), st = get("ass_studio_stato", {});
    return `<div class="ass-area"><div class="ass-area-t"><span>📚 Studio quotidiano</span><small>${st.quando ? "ultimo: " + new Date(st.quando).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "non ancora fatto"}</small></div>
      <p class="ass-nota">Ogni giorno ogni tecnico studia TUTTE le novità del suo settore sui suoi portali (con l'ufficio H24 acceso lo fa Cloudflare, anche ad app chiusa), con la ricerca web, e tiene a mente le cose nuove per 45 giorni. In più, alla prima apertura, tutti leggono le novità normative della rassegna. Le fonti di ognuno sono nella sua stanza.</p>
      ${L.length ? L.map((x) => { const f = FIGURE.find((y) => y.id === x.fig) || {}; return `<div class="ass-comp"><span><b>${f.ic || "📚"} ${esc(x.t)}</b><small>${esc(f.nome || "")} · ${esc(x.g || "")}${x.fonte ? " · " + esc(x.fonte) : ""}${x.link ? ` · <a href="${esc(x.link)}" target="_blank" rel="noopener">fonte</a>` : ""}</small></span></div>`; }).join("") : `<p class="ass-nota">Ancora niente: comparirà dopo il primo studio.</p>`}
      <details class="ass-nota"><summary>Facoltativo: studia ora</summary><button class="mini ass-si" data-ass-studiaora${A.studiando || A.studiaTutto ? " disabled" : ""}>${A.studiando || A.studiaTutto ? "⏳ Sto studiando…" : "📚 Studia adesso le novità"}</button></details></div>`;
  }
  return { luogoGiusto, luogoFresco, haPunto, aggiornaLuogo, luogoIA, renderLuogo, renderCatasto, quadroDocx, apriMappa, programmaUfficio, trovaSullaMappa, catastaliDaTesto, studioDi, studioQuotidiano, tagliaImparare, preparaStudio, applicaStudio, studioSettore, studioSettoriGiro, pannelloStudio };
};
