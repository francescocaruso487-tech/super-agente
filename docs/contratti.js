/* 📑 Contratti (v276): scegli un documento della Biblioteca (o incolla un testo) e l'app ne ricava, SENZA IA e senza uscire dal telefono:
   scadenze e date, importi, durata/rinnovo/preavviso, e le clausole che meritano attenzione (penale, caparra, recesso, risoluzione, foro, garanzie,
   mora, cessione, subappalto, non concorrenza, modifica unilaterale…), ognuna con la frase originale. Poi, se vuoi, l'avvocato dello studio le commenta
   (solo il testo delle clausole, già mascherato da codici fiscali, email e telefoni; con la modalità riservata non parte).
   Non decide e non sostituisce un legale: segnala cosa guardare. Le date possono diventare compiti di una pratica, ma solo dalla coda delle approvazioni. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const maschera = (t) => String(t).replace(/\b[A-Z]{6}\d{2}[A-EHLMPRST]\d{2}[A-Z]\d{3}[A-Z]\b/gi, "{{CF}}").replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "{{EMAIL}}").replace(/(?<!\d)(\+?39)?\s?3\d{2}[\s.-]?\d{6,7}(?!\d)/g, "{{TEL}}");
  const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
  const pad = (n) => String(n).padStart(2, "0");
  // clausole da segnalare: nome, parole che le riconoscono, perché contano
  const CLAUSOLE = [
    ["Penale", /\bpenal[ei]\b|\bpena convenzionale\b/i, "somma dovuta in caso di ritardo o inadempimento: controlla importo e quando scatta"],
    ["Caparra", /\bcaparra\b/i, "se si recede la caparra confirmatoria si perde (o si restituisce doppia): controlla chi e quando"],
    ["Recesso", /\brecess\w+\b/i, "chi può uscire dal contratto, con quale preavviso e a che costo"],
    ["Risoluzione", /\brisolu\w+\b|\bclausola risolutiva\b|\bdiffida ad adempiere\b/i, "casi in cui il contratto si scioglie e cosa succede ai pagamenti"],
    ["Rinnovo automatico", /\btacit\w+ rinnov\w+|\brinnov\w+ (automatic|tacit)\w*|\bsi intender\w+ rinnovat\w+/i, "se non disdici in tempo si rinnova da solo"],
    ["Foro competente", /\bforo\b|\bcompetenza (territoriale|esclusiva)\b|\bcompetente il tribunale\b/i, "dove si fa causa: può essere lontano o scomodo"],
    ["Garanzie e fideiussioni", /\bfideiussi\w+|\bgaranzia (bancaria|assicurativa)\b|\bpolizza\b|\bcauzione\b/i, "chi deve dare garanzie, di che importo e fino a quando"],
    ["Interessi di mora", /\binteressi (di mora|moratori)\b|\bmora\b/i, "tasso sui ritardi di pagamento"],
    ["Cessione e subappalto", /\bcessione del contratto\b|\bsubappalt\w+|\bsubcontratt\w+/i, "se l'altra parte può far fare il lavoro o passare il contratto ad altri"],
    ["Esclusiva e non concorrenza", /\besclusiv\w+|\bnon concorrenza\b|\bpatto di non\b/i, "limiti a lavorare con altri"],
    ["Modifica unilaterale", /\bmodific\w+ unilateral\w+|\bunilateralmente\b|\bfacoltà di variare\b|\bius variandi\b/i, "una parte può cambiare le condizioni senza il tuo consenso"],
    ["Manleva e responsabilità", /\bmanlev\w+|\bsolleva\w* da (ogni )?responsabilit\w+|\blimitazione di responsabilit\w+|\bresponsabil\w+[^.;]{0,40}\b(esclusiv|illimitat)\w+/i, "chi risponde dei danni e fino a che importo"],
    ["Riservatezza", /\briservatezza\b|\bconfidenzial\w+|\bnon divulg\w+/i, "obblighi di segreto, anche dopo la fine del contratto"],
    ["Pagamenti e IVA", /\bpagament\w+ (entro|a)\b|\bfattura\w*\b|\bacconto\b|\bsaldo\b|\bIVA\b/i, "tempi, acconti e saldo: controlla che le date siano chiare"],
    ["Collaudo e difetti", /\bcollaudo\b|\bvizi\b|\bdifformit\w+|\bgaranzia (decennale|biennale)\b|\bdifetti\b/i, "tempi per contestare difetti e durata delle garanzie"],
  ];
  const frasi = (t) => String(t).replace(/\s+/g, " ").split(/(?<=[.;:])\s+(?=[A-ZÀ-Ý0-9«"(])/).map((x) => x.trim()).filter((x) => x.length > 15);
  function date(f) {
    const out = [], re1 = /\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})\b/g, re2 = new RegExp("\\b(\\d{1,2})\\s*(?:°|º)?\\s+(" + MESI.join("|") + ")\\s+(\\d{4})\\b", "gi");
    let m; while ((m = re1.exec(f))) { const g = +m[1], me = +m[2], a = +m[3]; if (g >= 1 && g <= 31 && me >= 1 && me <= 12) out.push(`${a}-${pad(me)}-${pad(g)}`); }
    while ((m = re2.exec(f))) out.push(`${m[3]}-${pad(MESI.indexOf(m[2].toLowerCase()) + 1)}-${pad(+m[1])}`);
    return out;
  }
  const importi = (f) => { const o = [], re = /(?:€|euro|eur)\s*([\d.]+(?:,\d{1,2})?)|([\d.]+(?:,\d{1,2})?)\s*(?:€|euro\b)/gi; let m; while ((m = re.exec(f))) { const v = (m[1] || m[2]).replace(/\./g, "").replace(",", "."); if (v && +v > 0) o.push({ v: +v, t: (m[0] || "").trim() }); } return o; };
  const durate = (f) => { const o = [], re = /\b(?:durata|preavviso|termine|entro|decorrenza|scadenza)\b[^.;]{0,60}?\b(\d{1,3})\s*(giorni|gg|mesi|anni|settimane)\b/gi; let m; while ((m = re.exec(f))) o.push(`${m[1]} ${m[2]}`); return o; };
  const AVVISI = [[/\bvessator\w+|\bunilateral\w+|\bsenza (alcun )?preavviso\b/i, "formula sbilanciata o senza preavviso"], [/\bpenal\w+[^.;]{0,80}?\b(\d{2,3})\s*%/i, "penale in percentuale alta: controlla il tetto"], [/\billiminat\w+|\bsenza limit\w+/i, "responsabilità o durata illimitata"], [/\brinuncia (espressa )?(a|ad|alla)\b/i, "una parte rinuncia a un diritto"]];
  function analizza(testo) {
    const F = frasi(testo), cl = [], dt = [], im = [], du = [], av = [];
    F.forEach((f) => {
      CLAUSOLE.forEach(([nome, re, perche]) => { if (re.test(f) && !cl.some((c) => c.nome === nome && c.f === f)) cl.push({ nome, perche, f: f.slice(0, 400) }); });
      date(f).forEach((d) => dt.push({ d, f: f.slice(0, 260) }));
      importi(f).forEach((x) => im.push({ ...x, f: f.slice(0, 220) }));
      durate(f).forEach((x) => du.push({ x, f: f.slice(0, 220) }));
      AVVISI.forEach(([re, perche]) => { if (re.test(f)) av.push({ perche, f: f.slice(0, 300) }); });
    });
    const per = {}; cl.forEach((c) => { (per[c.nome] = per[c.nome] || []).push(c); });
    const mancano = CLAUSOLE.filter(([n]) => ["Recesso", "Risoluzione", "Foro competente"].includes(n) && !per[n]).map(([n]) => n);
    return { frasi: F.length, clausole: per, date: dt.sort((a, b) => a.d.localeCompare(b.d)), importi: im, durate: du, avvisi: av, mancano };
  }
  const S = { docs: [], sel: "", testo: "", nome: "", ris: null, msg: "", ia: "", corso: false };
  const dataIt = (d) => d.split("-").reverse().join("/");
  function render() {
    const o = $("#ct-ov"); if (!o) return; const R = S.ris;
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>Contratti</b><button class="mini" data-ct-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Scegli un documento della Biblioteca o incolla un testo: l'app segnala scadenze, importi e clausole da guardare. Fa tutto sul telefono, senza IA. Non sostituisce un legale.</p>
      <select class="ass-in" id="ct-doc"><option value="">— documento della Biblioteca —</option>${S.docs.map((d) => `<option value="${esc(d.id)}"${S.sel === d.id ? " selected" : ""}>${esc(d.nome)}</option>`).join("")}</select>
      <textarea class="ass-in" id="ct-txt" rows="4" placeholder="…oppure incolla qui il testo del contratto">${esc(S.sel ? "" : S.testo)}</textarea>
      <div class="ass-az"><button class="mini" data-ct-vai>Analizza</button></div>
      ${S.msg ? `<p class="ass-nota" data-ct-msg>${esc(S.msg)}</p>` : ""}${R ? risultato(R) : ""}</div>`;
  }
  function risultato(R) {
    const noms = Object.keys(R.clausole), n = noms.length;
    return `<div class="ass-scheda" data-ct-ris><b>${esc(S.nome || "Testo incollato")}</b><br><small class="ass-nota">${R.frasi} frasi lette · ${n} ${n === 1 ? "tipo di clausola" : "tipi di clausole"} · ${R.date.length} date · ${R.importi.length} importi</small>
      ${R.avvisi.length ? `<h3 class="bib-h">Da guardare per primo</h3>${R.avvisi.slice(0, 5).map((a) => `<div class="bib-r"><small><b>${esc(a.perche)}</b></small><br><small>${esc(a.f)}</small></div>`).join("")}` : ""}
      ${R.mancano.length ? `<p class="ass-nota" data-ct-manca>Non ho trovato: ${esc(R.mancano.join(", "))}. Può essere normale, ma controlla che il tema non sia lasciato al codice civile senza saperlo.</p>` : ""}
      ${R.date.length ? `<h3 class="bib-h">Date e scadenze</h3>${R.date.slice(0, 12).map((d, i) => `<div class="bib-r" data-ct-data><b>${esc(dataIt(d.d))}</b> <small>${esc(d.f)}</small> <button class="mini" data-ct-comp="${i}">Metti nei compiti</button></div>`).join("")}` : ""}
      ${R.durate.length ? `<h3 class="bib-h">Durate e preavvisi</h3>${R.durate.slice(0, 8).map((d) => `<div class="bib-r"><b>${esc(d.x)}</b> <small>${esc(d.f)}</small></div>`).join("")}` : ""}
      ${R.importi.length ? `<h3 class="bib-h">Importi</h3>${R.importi.slice(0, 10).map((d) => `<div class="bib-r"><b>${esc(d.t)}</b> <small>${esc(d.f)}</small></div>`).join("")}` : ""}
      ${n ? `<h3 class="bib-h">Clausole</h3>${noms.map((nm) => `<details data-ct-cl="${esc(nm)}"><summary><b>${esc(nm)}</b> (${R.clausole[nm].length})</summary><p class="ass-nota"><small>${esc(R.clausole[nm][0].perche)}</small></p>${R.clausole[nm].slice(0, 4).map((c) => `<p><small>${esc(c.f)}</small></p>`).join("")}</details>`).join("")}` : ""}
      <div class="ass-az"><button class="mini" data-ct-avv${S.corso ? " disabled" : ""}>${S.corso ? "L'avvocato legge…" : "Fai commentare le clausole all'avvocato (1 richiesta)"}</button></div>
      ${S.ia ? `<p style="white-space:pre-wrap" data-ct-ia>${esc(S.ia)}</p>` : ""}</div>`;
  }
  async function analizzaOra() {
    const B = window.BIBLIO, sel = $("#ct-doc") ? $("#ct-doc").value : S.sel, tx = $("#ct-txt") ? $("#ct-txt").value : "";
    S.ia = ""; let testo = "", nome = "";
    if (sel && B && B.testo) { S.sel = sel; testo = (await B.testo(sel)) || ""; nome = (S.docs.find((d) => d.id === sel) || {}).nome || ""; }
    else { S.sel = ""; testo = tx; S.testo = tx; }
    if (String(testo).trim().length < 80) { S.msg = "Serve un testo un po' più lungo (almeno qualche riga)."; S.ris = null; render(); return; }
    S.nome = nome; S.testoRis = testo; S.ris = analizza(testo); S.msg = ""; render();
  }
  async function avvocato() {
    const a = window.DossierApi, R = S.ris; if (!a || !R || S.corso) return;
    if (a.riservato()) { S.msg = "Modalità riservata accesa: il commento dell'avvocato usa IA online, quindi non parte."; render(); return; }
    const pezzi = Object.keys(R.clausole).map((n) => `${n}: ${R.clausole[n].slice(0, 2).map((c) => c.f).join(" | ")}`).join("\n");
    if (!pezzi) { S.msg = "Non ci sono clausole da commentare."; render(); return; }
    S.corso = true; S.msg = ""; render();
    try {
      const sis = "Sei un avvocato civilista in uno studio multidisciplinare in provincia di Caserta. Ti arrivano alcune clausole di un contratto (testo già anonimo). Per ogni clausola scrivi UNA riga: se è equilibrata o sbilanciata, e cosa chiedere di cambiare. Cita l'articolo di legge solo se sei sicuro, altrimenti scrivi «DA VERIFICARE». Niente consulenza finale: è un'indicazione per il titolare.";
      const r = await a.rispondi(maschera(pezzi).slice(0, 5000), { senzaStoria: true, sistema: sis, web: false, fig: "avvocato" });
      S.ia = String((r && r.testo) || "").trim() || "L'avvocato non ha risposto.";
    } catch (e) { S.ia = "Non è riuscito a rispondere (" + (e && e.message ? e.message : "errore") + ")."; }
    S.corso = false; render();
  }
  async function apri() {
    let o = $("#ct-ov");
    if (!o) { o = document.createElement("div"); o.id = "ct-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Contratti"); document.body.appendChild(o); document.body.style.overflow = "hidden"; }
    try { S.docs = window.BIBLIO && window.BIBLIO.elenco ? await window.BIBLIO.elenco() : []; } catch (e) { S.docs = []; }
    render();
  }
  function chiudi() { const o = $("#ct-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s); let t;
    if (b("[data-contratti]")) { apri(); return; }
    if (!b("#ct-ov")) return;
    if (b("[data-ct-x]")) { chiudi(); return; }
    if (b("[data-ct-vai]")) { analizzaOra(); return; }
    if (b("[data-ct-avv]")) { avvocato(); return; }
    if ((t = b("[data-ct-comp]")) && S.ris && window.Approvazioni) {
      const d = S.ris.date[+t.dataset.ctComp]; if (!d) return;
      window.Approvazioni.proponi({ da: "Contratti", titolo: "Compito dal contratto: " + dataIt(d.d), dettaglio: d.f.slice(0, 300), tipo: "compito", dati: { testo: `${dataIt(d.d)} — ${d.f.slice(0, 140)}${S.nome ? " (" + S.nome.slice(0, 40) + ")" : ""}` } });
      S.msg = "Proposta messa nella coda delle approvazioni: scegli tu la pratica."; render();
    }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && chiudi()) e.preventDefault(); });
  window.Contratti = { apri, chiudi, analizza, _S: S };
})();
