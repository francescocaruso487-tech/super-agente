/* 🔎 Verifiche e controlli (v227): idee prese da OSINT4ALL (raccolta di strumenti di ricerca su fonti aperte), scelte da Francesco il 9/12.
   1) Prima di firmare: elenco dei controlli prima di comprare un immobile o entrare in un'azienda, con i tasti per farli.
   2) Impresa o fornitore: partita IVA (cifra di controllo + VIES, Commissione europea), codice LEI (GLEIF), gare vinte (ANAC).
      Professionista: albi ufficiali e incarichi pubblici. SOLO dati pubblici e professionali: niente ricerche sulla vita privata.
   3) Appalti in Campania: bandi, esiti con le imprese vincitrici e affidamenti (bot scripts/appalti.py, Pubblicità Legale ANAC).
   4) Soldi pubblici nei Comuni: lavori e incarichi pagati dagli enti del Comune (dagli stessi dati ANAC) + OpenCoesione, OpenCUP, PNRR.
   Ogni risultato dice la fonte e quando è stato controllato. Tutto gratuito, senza chiavi; VIES passa dal ponte Cloudflare. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const euro = (n) => n == null || isNaN(n) ? "" : Number(n).toLocaleString("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const gma = (s) => String(s || "").slice(0, 10).split("-").reverse().join("/");
  const adesso = () => new Date().toLocaleString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const S = { tab: get("ver_tab", "impresa"), q: "", res: null, busy: false, pro: { nome: "", ord: "ingegneri" }, firma: get("ver_firma", { tipo: "immobile", fatti: {} }), ap: { prov: "CE", t: "tutti", q: "" }, fondi: get("ver_fondi", "Caserta") };
  let AP = null;

  // ---------- partita IVA: cifra di controllo (algoritmo ufficiale, sul telefono) ----------
  function pivaOk(p) {
    if (!/^\d{11}$/.test(p)) return false; let s = 0;
    for (let i = 0; i < 10; i++) { let d = +p[i]; if (i % 2) { d *= 2; if (d > 9) d -= 9; } s += d; }
    return (10 - (s % 10)) % 10 === +p[10];
  }
  const pulisciPiva = (t) => String(t || "").toUpperCase().replace(/^IT/, "").replace(/[\s.-]/g, "");

  // ---------- fonti ----------
  async function appalti() {
    if (AP) return AP;
    try { const r = await fetch("data/appalti.json", { cache: "no-cache" }); AP = r.ok ? await r.json() : { avvisi: [] }; } catch { AP = { avvisi: [] }; }
    if (!Array.isArray(AP.avvisi)) AP.avvisi = [];
    return AP;
  }
  async function vies(p) {
    if (!window.Geo) throw new Error("motore delle mappe non caricato");
    return Geo.chiama(`https://ec.europa.eu/taxation_customs/vies/rest-api/ms/IT/vat/${p}`, { ms: 25000 });
  }
  async function gleif(q) {
    const u = /^\d{11}$/.test(q) ? `https://api.gleif.org/api/v1/lei-records?filter%5Bentity.registeredAs%5D=${q}&page%5Bsize%5D=3`
      : `https://api.gleif.org/api/v1/lei-records?filter%5Bfulltext%5D=${encodeURIComponent(q)}&filter%5Bentity.legalAddress.country%5D=IT&page%5Bsize%5D=5`;
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
    try { const r = await fetch(u, { signal: ctl.signal, headers: { Accept: "application/vnd.api+json" } }); if (!r.ok) throw new Error("HTTP " + r.status); return (await r.json()).data || []; } finally { clearTimeout(t); }
  }
  // gare vinte (come impresa) e gare bandite (come ente), dagli avvisi ANAC che il bot tiene
  function inAppalti(D, piva, nome) {
    const n = norm(nome), parole = n.split(" ").filter((w) => w.length > 3 && !/^(srl|spa|snc|sas|societa|impresa|ditta|costruzioni|soc|coop|cooperativa)$/.test(w));
    const simile = (x) => parole.length && parole.every((w) => norm(x).includes(w));
    const suo = (g) => (piva && g.cf === piva) || ((!piva || !g.cf) && nome && simile(g.n));
    const vinte = D.avvisi.filter((a) => (a.agg || []).some(suo));
    const ente = nome ? D.avvisi.filter((a) => (a.sa || []).some((s) => simile(s))) : [];
    return { vinte, ente, totale: vinte.reduce((s, a) => s + (a.agg || []).filter(suo).reduce((x, g) => x + (+g.imp || 0), 0), 0) };
  }

  // ---------- 🏢 impresa o fornitore ----------
  async function verificaImpresa(q) {
    q = String(q || "").trim(); if (!q || S.busy) return;
    const p = pulisciPiva(q), num = /^\d{11}$/.test(p), R = { q, quando: adesso(), righe: [], nome: num ? "" : q, piva: num ? p : "" };
    S.res = R; S.busy = true; render();
    if (num) R.righe.push(pivaOk(p) ? { e: "ok", t: "Partita IVA scritta bene", d: "La cifra di controllo torna (controllo fatto sul telefono).", f: "Algoritmo dell'Agenzia delle Entrate" }
      : { e: "no", t: "Partita IVA sbagliata", d: "La cifra di controllo NON torna: c'è un errore di battitura oppure il numero è falso.", f: "Algoritmo dell'Agenzia delle Entrate" });
    else if (/^[A-Z0-9]{16}$/i.test(q.replace(/\s/g, ""))) R.righe.push({ e: "info", t: "È un codice fiscale di persona", d: "Per le ditte individuali serve la partita IVA (11 cifre): chiedila al fornitore o leggila in fattura.", f: "" });
    const lavori = [];
    if (num && pivaOk(p)) lavori.push(vies(p).then((v) => {
      if (v && v.isValid) { if (v.name && v.name !== "---") R.nome = R.nome || v.name; R.righe.push({ e: "ok", t: "Partita IVA ATTIVA", d: `${v.name && v.name !== "---" ? `<b>${esc(v.name)}</b>` : "Nome non comunicato"}${v.address && v.address !== "---" ? " · " + esc(String(v.address).replace(/\n/g, " ").trim()) : ""}`, f: `VIES, Commissione europea (dati dell'Agenzia delle Entrate) · controllata il ${gma((v.requestDate || "").slice(0, 10)) || R.quando}`, html: true }); }
      else if (v && v.userError && v.userError !== "INVALID" && v.userError !== "VALID") R.righe.push({ e: "err", t: "VIES non raggiungibile ora", d: `Il servizio dell'Agenzia delle Entrate dentro il VIES non risponde (${esc(v.userError)}): riprova più tardi. Non vuol dire che la partita IVA sia chiusa.`, f: "VIES" });
      else R.righe.push({ e: "no", t: "Partita IVA NON attiva in VIES", d: "Non risulta valida per le operazioni nell'Unione europea: può essere cessata, sospesa o mai aperta. Chiedi spiegazioni prima di pagare anticipi.", f: "VIES, Commissione europea" });
    }).catch((e) => R.righe.push({ e: "err", t: "VIES non raggiungibile ora", d: e && e.ponte ? "Per chiedere al VIES serve il ponte Cloudflare (pannello 🔑 dello Studio)." : "Il servizio della Commissione europea non risponde: riprova tra poco.", f: "VIES" })));
    lavori.push(gleif(num ? p : q).then((L) => {
      if (!L.length) { R.righe.push({ e: "info", t: "Nessun codice LEI", d: "Normale per le piccole imprese: il LEI ce l'hanno le società che operano con banche e titoli.", f: "GLEIF" }); return; }
      L.slice(0, 3).forEach((x) => { const a = x.attributes || {}, en = a.entity || {}, ad = en.legalAddress || {}, st = en.status === "ACTIVE" && (a.registration || {}).status === "ISSUED";
        if (!R.nome) R.nome = (en.legalName || {}).name || "";
        R.righe.push({ e: st ? "ok" : "warn", t: `LEI ${esc(a.lei || x.id)} · ${st ? "attivo" : "da rinnovare o cessato"}`, d: `<b>${esc((en.legalName || {}).name || "")}</b> · ${esc([...(ad.addressLines || []), ad.postalCode, ad.city].filter(Boolean).join(" "))}${en.registeredAs ? ` · codice ${esc(en.registeredAs)}` : ""}`, f: "GLEIF (registro mondiale delle società)", html: true, link: `https://search.gleif.org/#/record/${encodeURIComponent(a.lei || x.id)}` }); });
    }).catch(() => R.righe.push({ e: "err", t: "GLEIF non raggiungibile ora", d: "Riprova tra poco.", f: "GLEIF" })));
    await Promise.all(lavori);
    const D = await appalti(), { vinte, ente, totale } = inAppalti(D, R.piva, R.nome);
    R.vinte = vinte; R.ente = ente;
    R.righe.push(vinte.length ? { e: "ok", t: `${vinte.length} gare o incarichi pubblici in Campania negli ultimi 90 giorni`, d: `${totale ? `Per un totale di circa ${euro(totale)}. ` : ""}Elenco qui sotto.${R.piva ? "" : " Trovate per nome: controlla che sia proprio questa impresa."}`, f: D.fonte || "ANAC" }
      : { e: "info", t: "Nessuna gara vinta in Campania negli ultimi 90 giorni", d: D.avvisi.length ? "Non vuol dire niente di male: molte imprese lavorano solo per privati." : "I dati ANAC non sono ancora arrivati: il bot li prepara ogni mattina.", f: "ANAC · Pubblicità legale" });
    S.busy = false; render();
  }

  // ---------- testi per i tecnici (con ricerca web e fonti, come sempre) ----------
  function domandaImpresa(R) {
    return `Controllo completo dell'impresa «${R.nome || R.q}»${R.piva ? ` (partita IVA ${R.piva})` : ""}. Cerca SOLO su fonti pubbliche e ufficiali e dimmi, con la fonte di ogni cosa:
1) se esiste ed è attiva (Registro Imprese: stato, sede, attività ATECO, data di inizio, capitale; procedure concorsuali o liquidazione);
2) white list antimafia della Prefettura (obbligatoria per alcune attività edili) e annotazioni nel casellario ANAC;
3) gare vinte e incarichi pubblici, attestazione SOA se lavora con gli enti;
4) notizie, sentenze (TAR, Consiglio di Stato) o sanzioni pubbliche che la riguardano;
5) cosa farti dare prima di firmare o pagare (DURC, visura aggiornata, polizza, referenze) e i campanelli d'allarme.
Quello che ho già controllato in app: ${(R.righe || []).map((x) => x.t.replace(/<[^>]+>/g, "")).join("; ")}.`;
  }
  const ORDINI = {
    ingegneri: ["Ordine degli Ingegneri", "https://www.cni.it/", "ingegnere"], architetti: ["Ordine degli Architetti", "https://www.awn.it/", "architetto"],
    geometri: ["Collegio dei Geometri", "https://www.cng.it/", "geometra"], periti: ["Periti industriali", "https://www.cnpi.eu/", "ingegnere"],
    geologi: ["Ordine dei Geologi", "https://www.cngeologi.it/", "geologo"], agronomi: ["Agronomi e forestali", "https://www.conaf.it/", "agronomo"],
    avvocati: ["Avvocati", "https://www.consiglionazionaleforense.it/", "avvocato"], commercialisti: ["Commercialisti", "https://www.commercialisti.it/", "commercialista"],
    notai: ["Notai", "https://www.notariato.it/", "notaio"], lavoro: ["Consulenti del lavoro", "https://www.consulentidellavoro.it/", "lavoro"],
  };
  function domandaPro(nome, ord) {
    const o = ORDINI[ord] || ORDINI.ingegneri;
    return `Verifica professionale di «${nome}» (${o[0]}). Usa SOLO fonti pubbliche e ufficiali (albo dell'Ordine o Collegio provinciale, albo unico nazionale, elenchi pubblici di abilitazioni) e dimmi con la fonte: se è iscritto/a all'albo, Ordine o Collegio e numero, da quando; eventuali sospensioni o provvedimenti disciplinari pubblicati; abilitazioni utili (antincendio, coordinatore sicurezza, certificatore energetico, CTU); incarichi pubblici (ANAC). Solo dati professionali: niente vita privata, niente indirizzi di casa, niente social personali.`;
  }
  const FIRMA = {
    immobile: { fig: "immobiliare", tit: "Prima di comprare un immobile", passi: [
      ["mappa", "Dove si trova davvero", "Particella, vincoli, frane e alluvioni, fasce di rispetto, zona OMI e prezzi della zona: «🧭 Scheda completa» nella mappa."],
      ["epoca", "Com'era negli anni", "Foto aeree e satellitari per data: quando è comparso il fabbricato o l'ampliamento (🕰️ Com'era → 📅 Date vere qui)."],
      ["ipoteche", "Ipoteche, pignoramenti, servitù", "Visura catastale e ispezione ipotecaria (Agenzia delle Entrate, pochi euro): chi è il proprietario e cosa grava sull'immobile."],
      ["conforme", "Conformità urbanistica e catastale", "Titoli edilizi dal Comune (accesso agli atti) e planimetria catastale uguale allo stato dei luoghi: se no, prima si sana."],
      ["agibile", "Agibilità, APE e impianti", "Agibilità o SCA, attestato energetico valido, dichiarazioni degli impianti."],
      ["condominio", "Condominio", "Spese non pagate, lavori straordinari già deliberati, regolamento e cause in corso."],
      ["venditore", "Chi vende", "Se vende un'impresa o un costruttore: verifica dell'impresa qui accanto (partita IVA, gare, notizie)."],
      ["prezzo", "Prezzo giusto e bonus", "Quotazioni OMI della zona, mutuo, bonus e agevolazioni prima casa: chiedi ai consulenti."]] },
    azienda: { fig: "azienda", tit: "Prima di entrare in un'azienda o di affidarle un lavoro", passi: [
      ["attiva", "Esiste ed è attiva", "Partita IVA nel VIES e codice LEI: tasto «🏢 Impresa o fornitore»."],
      ["visura", "Visura camerale", "Soci, amministratori, capitale, procedure concorsuali o liquidazione (Registro Imprese)."],
      ["bilanci", "Bilanci e debiti", "Ultimi bilanci depositati, protesti e pregiudizievoli, debiti fiscali e contributivi."],
      ["durc", "DURC e regolarità", "Regolarità contributiva (DURC) e, per i lavori, la congruità della manodopera."],
      ["antimafia", "White list e ANAC", "White list antimafia della Prefettura per le attività a rischio e annotazioni nel casellario ANAC."],
      ["gare", "Lavori pubblici", "Gare vinte, SOA, ritardi o penali: tasto «📑 Appalti» qui sopra."],
      ["cause", "Cause e notizie", "Sentenze TAR e Consiglio di Stato (sono già nell'app), notizie e recensioni."],
      ["contratto", "Garanzie nel contratto", "Polizza fideiussoria, penali, SAL, ritenute a garanzia."]] },
  };

  // ---------- disegno del pannello ----------
  function chip(id, t, on, attr = "data-ver-tab") { return `<button class="chip${on ? " on" : ""}" ${attr}="${esc(id)}">${t}</button>`; }
  const ESITO = { ok: "🟢", no: "🔴", warn: "🟠", err: "⚪", info: "ℹ️" };
  function cardAvviso(a) {
    const T = { bando: "📢 Bando", esito: "🏆 Aggiudicato", affidamento: "✍️ Affidamento diretto", modifica: "✏️ Modifica", indagine: "🔍 Indagine di mercato", preavviso: "📣 Preavviso", elenco: "📋 Elenco operatori", inhouse: "🏛️ In house", altro: "📄 Avviso" };
    return `<div class="sen-c"><div class="sen-h"><b>${T[a.t] || T.altro}${a.rett ? " (rettifica)" : ""} · ${esc(a.luogo || a.prov)}</b><small>${gma(a.d)}${a.scad ? ` · scade ${gma(a.scad)}` : ""}</small></div>
      <div class="sen-r">${esc(a.desc)}</div><small>${esc((a.sa || []).join(" · "))}${a.val ? ` · <b>${euro(a.val)}</b>` : ""}${(a.cat || []).length ? ` · ${esc(a.cat.join(", "))}` : ""}</small>
      ${(a.agg || []).length ? `<small>🏆 ${a.agg.map((g) => `${esc(g.n)}${g.imp ? " (" + euro(g.imp) + ")" : ""}`).join(" · ")}</small>` : ""}
      ${a.link && /^https?:\/\//.test(a.link) ? `<a class="mini" href="${esc(a.link)}" target="_blank" rel="noopener">Documenti di gara</a>` : ""}</div>`;
  }
  function htmlImpresa() {
    const R = S.res;
    return `<label class="mp-campo">Partita IVA (11 cifre) o nome dell'impresa<input id="ver-q" value="${esc(S.q)}" inputmode="text" autocomplete="off" placeholder="es. 01234567890 oppure Rossi Costruzioni"></label>
      <div class="ass-vbtn"><button class="pop-btn" data-ver-az="impresa"${S.busy ? " disabled" : ""}>${S.busy ? "⏳ Controllo…" : "🔎 Verifica"}</button></div>
      ${R ? `<p class="ass-nota">Controllo di <b>${esc(R.nome || R.q)}</b> · ${esc(R.quando)}</p>${R.righe.map((x) => `<div class="sen-c"><b>${ESITO[x.e] || ""} ${x.t}</b><small>${x.html ? x.d : esc(x.d)}</small>${x.f ? `<small class="mp-nota">Fonte: ${esc(x.f)}${x.link ? ` · <a href="${esc(x.link)}" target="_blank" rel="noopener">apri</a>` : ""}</small>` : ""}</div>`).join("")}
        ${!S.busy ? `${(R.vinte || []).slice(0, 15).map(cardAvviso).join("")}${(R.ente || []).length ? `<p class="ass-nota">Come ente appaltante: ${R.ente.length} avvisi.</p>` : ""}
        <div class="ass-vbtn"><button class="pop-btn" data-ver-az="chiedi-impresa">🤖 Controllo completo dal Consulente aziendale</button><button class="pop-btn sec" data-ver-az="copia">📋 Copia il risultato</button></div>` : ""}` : ""}
      <p class="ass-nota">Altri registri ufficiali (si aprono nel browser): <a href="https://www.registroimprese.it/" target="_blank" rel="noopener">Registro Imprese</a> (ricerca gratis, visura a pagamento) · <a href="https://www.anticorruzione.it/" target="_blank" rel="noopener">ANAC</a> (casellario delle imprese, SOA) · <a href="https://www.prefettura.it/caserta/" target="_blank" rel="noopener">Prefettura di Caserta</a> (white list antimafia).</p>`;
  }
  function htmlPro() {
    const o = ORDINI[S.pro.ord] || ORDINI.ingegneri;
    return `<label class="mp-campo">Nome e cognome del professionista<input id="ver-pn" value="${esc(S.pro.nome)}" autocomplete="off" placeholder="es. Mario Rossi"></label>
      <div class="ass-vbtn">${Object.entries(ORDINI).map(([k, v]) => chip(k, v[0], S.pro.ord === k, "data-ver-ord")).join("")}</div>
      <div class="ass-vbtn"><a class="pop-btn sec" href="${o[1]}" target="_blank" rel="noopener">📖 Albo: ${esc(o[0])}</a><button class="pop-btn" data-ver-az="chiedi-pro">🤖 Fai verificare al tecnico</button><button class="pop-btn sec" data-ver-az="pro-gare">📑 Incarichi pubblici</button></div>
      <div id="ver-pro-r">${S.proR || ""}</div>
      <p class="ass-nota">Solo dati pubblici e professionali (iscrizione all'albo, abilitazioni, incarichi pubblici). Niente ricerche sulla vita privata delle persone.</p>`;
  }
  function htmlFirma() {
    const F = FIRMA[S.firma.tipo] || FIRMA.immobile, fatti = (S.firma.fatti || {})[S.firma.tipo] || {}, n = F.passi.filter(([k]) => fatti[k]).length;
    return `<div class="ass-vbtn">${chip("immobile", "🏠 Immobile", S.firma.tipo === "immobile", "data-ver-ft")}${chip("azienda", "🏢 Azienda o impresa", S.firma.tipo === "azienda", "data-ver-ft")}</div>
      <p class="ass-nota"><b>${esc(F.tit)}</b> · fatti ${n} su ${F.passi.length}</p>
      ${F.passi.map(([k, t, d]) => `<label class="sen-c ver-passo"><span><input type="checkbox" data-ver-fk="${k}"${fatti[k] ? " checked" : ""}> <b>${esc(t)}</b></span><small>${esc(d)}</small>${k === "mappa" || k === "epoca" || k === "prezzo" ? `<button class="mini" data-ver-az="mappa">🗺️ Apri la mappa</button>` : k === "venditore" || k === "attiva" ? `<button class="mini" data-ver-tab="impresa">🏢 Verifica impresa</button>` : k === "gare" ? `<button class="mini" data-ver-tab="appalti">📑 Appalti</button>` : ""}</label>`).join("")}
      <div class="ass-vbtn"><button class="pop-btn" data-ver-az="chiedi-firma">🤖 Prepara il controllo completo con il tecnico</button><button class="pop-btn sec" data-ver-az="firma-azzera">↺ Ricomincia</button></div>`;
  }
  function filtraAppalti(D) {
    const oggi = new Date().toISOString().slice(0, 10), q = norm(S.ap.q), CL = get("ass_clienti", []) || [];
    const pive = new Set(CL.map((c) => pulisciPiva(c.piva)).filter((x) => /^\d{11}$/.test(x)));
    return D.avvisi.filter((a) => (S.ap.prov === "tutte" || a.prov === S.ap.prov) &&
      (S.ap.t === "tutti" || (S.ap.t === "aperti" ? a.t === "bando" && (!a.scad || a.scad >= oggi) : S.ap.t === "clienti" ? (a.agg || []).some((g) => pive.has(g.cf)) : a.t === S.ap.t)) &&
      (!q || norm([a.desc, (a.sa || []).join(" "), a.luogo, (a.agg || []).map((g) => g.n).join(" "), (a.cat || []).join(" ")].join(" ")).includes(q)));
  }
  function htmlAppalti() {
    const D = AP; if (!D) return `<p class="ass-nota">Carico gli appalti…</p>`;
    if (!D.avvisi.length) return `<p class="ass-vuoto">Gli appalti non sono ancora arrivati: il bot li legge ogni mattina dalla piattaforma ANAC.</p>`;
    const L = filtraAppalti(D), tot = L.reduce((s, a) => s + (a.val || 0), 0);
    return `<div class="ass-vbtn">${chip("CE", "Provincia di Caserta", S.ap.prov === "CE", "data-ver-prov")}${chip("tutte", "Tutta la Campania", S.ap.prov === "tutte", "data-ver-prov")}</div>
      <div class="ass-vbtn">${[["tutti", "Tutti"], ["aperti", "📢 Bandi aperti"], ["esito", "🏆 Aggiudicati"], ["affidamento", "✍️ Affidamenti"], ["clienti", "🏢 Imprese clienti"]].map(([k, t]) => chip(k, t, S.ap.t === k, "data-ver-at")).join("")}</div>
      <input id="ver-apq" type="search" value="${esc(S.ap.q)}" placeholder="Cerca: comune, ente, impresa, OG1, scuola…" autocomplete="off">
      <p class="ass-nota">${L.length} avvisi${tot ? ` · in tutto circa ${euro(tot)}` : ""} · aggiornati ${gma((D.aggiornato || "").slice(0, 10))} · fonte: ${esc(D.fonte || "ANAC")}</p>
      ${L.slice(0, 60).map(cardAvviso).join("") || `<p class="ass-vuoto">${S.ap.t === "clienti" ? "Nessun avviso per le imprese della Rubrica (serve la partita IVA nella scheda del cliente)." : "Nessun avviso con questi filtri."}</p>`}
      ${L.length > 60 ? `<p class="ass-nota">Mostrati i primi 60: restringi con la ricerca.</p>` : ""}
      <p class="ass-nota">${esc(D.nota || "")}</p>`;
  }
  function htmlFondi() {
    const D = AP, c = norm(S.fondi), L = D ? D.avvisi.filter((a) => c && (norm(a.luogo) === c || (a.sa || []).some((s) => norm(s).includes("comune di " + c)))) : [];
    const lav = L.filter((a) => a.nat === "Lavori"), tot = L.reduce((s, a) => s + (a.val || 0), 0);
    return `<label class="mp-campo">Comune<input id="ver-com" value="${esc(S.fondi)}" autocomplete="off" placeholder="es. Caserta, Marcianise, Aversa"></label>
      <p class="ass-nota">${L.length ? `Negli ultimi 90 giorni a <b>${esc(S.fondi)}</b>: <b>${L.length}</b> avvisi pubblici (${lav.length} di lavori) per circa <b>${euro(tot)}</b>. Lavori finanziati = cantieri, incarichi e clienti possibili.` : D ? `Nessun avviso a ${esc(S.fondi)} negli ultimi 90 giorni (lavori e servizi tecnici).` : "Carico…"}</p>
      ${L.slice(0, 30).map(cardAvviso).join("")}
      <div class="ass-vbtn"><button class="pop-btn" data-ver-az="chiedi-fondi">🤖 Bandi e fondi per questo Comune (Finanza agevolata)</button></div>
      <p class="ass-nota">Progetti finanziati con fondi europei e nazionali: <a href="https://opencoesione.gov.it/it/" target="_blank" rel="noopener">OpenCoesione</a> · <a href="https://www.opencup.gov.it/" target="_blank" rel="noopener">OpenCUP</a> · <a href="https://www.italiadomani.gov.it/" target="_blank" rel="noopener">Italia Domani (PNRR)</a>. Dati ufficiali; i lavori qui sopra vengono dalla piattaforma ANAC.</p>`;
  }
  // v333: prove e foto — (1) foto pulita: si toglie posizione GPS, data e modello (la foto viene ridisegnata e non porta più i metadati); (2) prova datata di una pagina (Internet Archive, apre il sito: l'app non invia nulla)
  function exifGps(buf) { // true se il JPEG ha il blocco GPS nei metadati (tag 0x8825 nella prima tabella)
    const v = new DataView(buf); if (v.getUint16(0) !== 0xFFD8) return null; let p = 2;
    while (p + 4 < v.byteLength) { const m = v.getUint16(p), len = v.getUint16(p + 2); if (m === 0xFFE1 && v.getUint32(p + 4) === 0x45786966) { const t = p + 10, le = v.getUint16(t) === 0x4949, g = (o, l) => (l ? v.getUint16(o, le) : v.getUint16(o, le)); const ifd = t + v.getUint32(t + 4, le), n = v.getUint16(ifd, le); for (let i = 0; i < n; i++) if (v.getUint16(ifd + 2 + i * 12, le) === 0x8825) return true; return false; } if ((m & 0xFF00) !== 0xFF00) break; p += 2 + len; }
    return false;
  }
  async function pulisciFoto(file) {
    const buf = await file.arrayBuffer(); let gps = null; try { gps = exifGps(buf); } catch (e) { gps = null; }
    const bmp = await createImageBitmap(new Blob([buf])), M = 2400, k = Math.min(1, M / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.9)); return { blob, gps, nome: (file.name || "foto").replace(/\.[^.]+$/, "") + "-pulita.jpg" };
  }
  const htmlProve = () => `<p class="ass-nota">Prima di mandare una foto a qualcuno: togli posizione, data e modello del telefono.</p>
    <label class="ass-nota">Scegli una foto <input type="file" accept="image/*" data-ver-foto></label>${S.fotoMsg ? `<p class="ass-nota">${esc(S.fotoMsg)}</p>` : ""}${S.fotoUrl ? `<a class="pop-btn" href="${S.fotoUrl}" download="${esc(S.fotoNome)}">⬇️ Scarica la foto pulita</a>` : ""}
    <h3 class="bib-h">Prova datata di una pagina</h3><p class="ass-nota">Per dimostrare cosa c'era scritto in una pagina in un certo giorno: si salva una copia sul sito Internet Archive (si apre una nuova scheda; l'app non invia nulla).</p>
    <input class="ass-in" id="ver-purl" type="url" placeholder="https://…" value="${esc(S.purl || "")}" data-ver-purl>
    ${/^https?:\/\//i.test(S.purl || "") ? `<div class="ass-vbtn"><a class="pop-btn" href="https://web.archive.org/save/${esc(S.purl)}" target="_blank" rel="noopener">📸 Salva una copia datata ora</a><a class="pop-btn sec" href="https://web.archive.org/web/*/${esc(S.purl)}" target="_blank" rel="noopener">🕰️ Vedi le copie già salvate</a></div>` : ""}`;
  function render() {
    const o = $("#ver-ov"); if (!o) return;
    const T = [["firma", "🧾 Prima di firmare"], ["impresa", "🏢 Impresa o fornitore"], ["pro", "👷 Professionista"], ["appalti", "📑 Appalti"], ["fondi", "💶 Soldi pubblici nei Comuni"], ["prove", "📸 Foto e prove"]];
    const corpo = { impresa: htmlImpresa, pro: htmlPro, firma: htmlFirma, appalti: htmlAppalti, fondi: htmlFondi, prove: htmlProve }[S.tab] || htmlImpresa;
    const att = document.activeElement && document.activeElement.id, pos = att && document.activeElement.selectionStart;
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🔎 Verifiche e controlli</b><button class="mini" data-ver-x aria-label="Chiudi">✕</button></div>
      <div class="ass-vbtn">${T.map(([k, t]) => chip(k, t, S.tab === k)).join("")}</div>${corpo()}</div>`;
    if (att) { const el = document.getElementById(att); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} } }
  }
  async function apri(tab) {
    let o = $("#ver-ov"); if (!o) { o = document.createElement("div"); o.id = "ver-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Verifiche e controlli"); document.body.appendChild(o); }
    if (tab) S.tab = tab; document.body.style.overflow = "hidden"; render(); await appalti(); render();
  }
  function chiudi() { const o = $("#ver-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  const chiedi = (titolo, q, fig) => { chiudi(); if (window.chiediVerifica) window.chiediVerifica(titolo, q, fig); };

  document.addEventListener("change", async (e) => {
    const f = e.target.closest && e.target.closest("#ver-ov [data-ver-foto]"); if (!f || !f.files[0]) return;
    try { const r = await pulisciFoto(f.files[0]); if (S.fotoUrl) URL.revokeObjectURL(S.fotoUrl); S.fotoUrl = URL.createObjectURL(r.blob); S.fotoNome = r.nome; S.fotoMsg = r.gps === true ? "La foto aveva la posizione GPS: l'ho tolta insieme a data e modello." : r.gps === false ? "La foto non aveva la posizione GPS. Ho tolto comunque data e modello." : "Ho tolto tutti i metadati (posizione, data, modello)."; } catch (x) { S.fotoMsg = "Non riesco a leggere questa foto."; S.fotoUrl = ""; }
    render();
  });
  document.addEventListener("input", (e) => { const u = e.target.closest && e.target.closest("#ver-ov [data-ver-purl]"); if (u) { S.purl = u.value.trim(); render(); } });
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest(s);
    if (b("[data-verifiche]")) { apri(b("[data-verifiche]").dataset.verifiche || null); return; }
    if (!b("#ver-ov")) return;
    if (b("[data-ver-x]")) return chiudi();
    const t = b("[data-ver-tab]"); if (t) { S.tab = t.dataset.verTab; put("ver_tab", S.tab); return render(); }
    const od = b("[data-ver-ord]"); if (od) { S.pro.ord = od.dataset.verOrd; S.proR = ""; return render(); }
    const ft = b("[data-ver-ft]"); if (ft) { S.firma.tipo = ft.dataset.verFt; put("ver_firma", S.firma); return render(); }
    const pv = b("[data-ver-prov]"); if (pv) { S.ap.prov = pv.dataset.verProv; return render(); }
    const at = b("[data-ver-at]"); if (at) { S.ap.t = at.dataset.verAt; return render(); }
    const az = b("[data-ver-az]"); if (!az) return; const a = az.dataset.verAz;
    if (a === "impresa") { S.q = ($("#ver-q") || {}).value || ""; return verificaImpresa(S.q); }
    if (a === "copia" && S.res) { const R = S.res, tx = `Verifica di ${R.nome || R.q} (${R.quando})\n` + R.righe.map((x) => `- ${x.t.replace(/<[^>]+>/g, "")}: ${String(x.d).replace(/<[^>]+>/g, "")}${x.f ? ` [${x.f}]` : ""}`).join("\n");
      try { await navigator.clipboard.writeText(tx); az.textContent = "Copiato ✓"; } catch { prompt("Copia:", tx); } return; }
    if (a === "chiedi-impresa" && S.res) return chiedi("🔎 Verifica: " + (S.res.nome || S.res.q).slice(0, 60), domandaImpresa(S.res), "azienda");
    if (a === "chiedi-pro") { S.pro.nome = ($("#ver-pn") || {}).value.trim(); if (!S.pro.nome) return; return chiedi("🔎 Verifica: " + S.pro.nome.slice(0, 60), domandaPro(S.pro.nome, S.pro.ord), (ORDINI[S.pro.ord] || [])[2] || "avvocato"); }
    if (a === "pro-gare") { S.pro.nome = ($("#ver-pn") || {}).value.trim(); if (!S.pro.nome) return; const D = await appalti(), { vinte } = inAppalti(D, "", S.pro.nome);
      S.proR = vinte.length ? `<p class="ass-nota">${vinte.length} incarichi pubblici in Campania negli ultimi 90 giorni (fonte ANAC).</p>` + vinte.slice(0, 15).map(cardAvviso).join("") : `<p class="ass-nota">Nessun incarico pubblico in Campania negli ultimi 90 giorni con questo nome (fonte ANAC).</p>`; return render(); }
    if (a === "mappa") { chiudi(); if (window.Mappa && window.Mappa.apri) window.Mappa.apri({ gps: true }); return; }
    if (a === "firma-azzera") { (S.firma.fatti = S.firma.fatti || {})[S.firma.tipo] = {}; put("ver_firma", S.firma); return render(); }
    if (a === "chiedi-firma") { const F = FIRMA[S.firma.tipo], fatti = (S.firma.fatti || {})[S.firma.tipo] || {}, manca = F.passi.filter(([k]) => !fatti[k]);
      return chiedi("🧾 " + F.tit, `${F.tit}: preparami il controllo completo, passo per passo, con le fonti ufficiali da consultare, i documenti da chiedere, i costi e i tempi, e i campanelli d'allarme. Mancano ancora: ${manca.map(([, t, d]) => `${t} (${d})`).join("; ") || "niente, ricontrolla tutto"}.${fatti && Object.keys(fatti).length ? ` Già fatti: ${F.passi.filter(([k]) => fatti[k]).map(([, t]) => t).join(", ")}.` : ""} Alla fine dimmi se conviene firmare, rinegoziare o fermarsi.`, F.fig); }
    if (a === "chiedi-fondi") { const c = (($("#ver-com") || {}).value || S.fondi).trim(); S.fondi = c; put("ver_fondi", c);
      return chiedi("💶 Fondi pubblici a " + c.slice(0, 40), `Soldi pubblici nel Comune di ${c}: quali bandi, fondi europei (FESR, FSE+, coesione), PNRR, fondi regionali della Campania e contributi sono aperti o in arrivo per il Comune, le imprese e i privati? Quali progetti finanziati ci sono (OpenCoesione, OpenCUP, Italia Domani) e quali opportunità ne vengono per i nostri clienti (lavori, incarichi tecnici, contributi a fondo perduto)? Fonti ufficiali e scadenze.`, "finanza"); }
  });
  document.addEventListener("input", (e) => {
    if (!e.target.closest || !e.target.closest("#ver-ov")) return;
    const id = e.target.id;
    if (id === "ver-apq") { S.ap.q = e.target.value; clearTimeout(S.tm); S.tm = setTimeout(render, 250); }
    else if (id === "ver-com") { S.fondi = e.target.value; put("ver_fondi", S.fondi); clearTimeout(S.tm); S.tm = setTimeout(render, 400); }
    else if (id === "ver-q") S.q = e.target.value;
    else if (id === "ver-pn") S.pro.nome = e.target.value;
  });
  document.addEventListener("change", (e) => {
    const k = e.target.dataset && e.target.dataset.verFk; if (!k) return;
    const f = (S.firma.fatti = S.firma.fatti || {}); f[S.firma.tipo] = f[S.firma.tipo] || {}; f[S.firma.tipo][k] = e.target.checked; put("ver_firma", S.firma); render();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "ver-q") { e.preventDefault(); S.q = e.target.value; verificaImpresa(S.q); } });
  window.VERIFICHE = { exifGps, pulisciFoto, apri, chiudi, pivaOk, inAppalti, verificaImpresa, appalti, _S: S };
})();
