/* 📈 Finanza (v268): regole e strumenti per i tecnici che parlano di soldi (consulente finanziario, mutui, immobili, azienda).
   Nasce dalle idee scelte da Francesco il 12/12 (dai repo TradingAgents, ai-hedge-fund, FinGPT): niente si installa, si prendono le idee.
   • Profilo del cliente (idea 4): orizzonte, quanto può perdere, scorta di liquidità, esperienza. Solo sul telefono (`ass_fin_prof`), mai nomi: va ai tecnici come testo anonimo.
   • Regole fisse nel prompt (idee 2 e 4): informare e confrontare (la raccomandazione personalizzata su titoli è riservata agli iscritti all'albo OCF), ogni cifra con fonte e data.
   • Sotto ogni risposta finanziaria (idee 2 e 4): l'avvertenza fissa scritta dall'APP (non dall'IA, quindi non si può dimenticare) e il controllo delle cifre senza fonte o senza data.
   • Tavolo d'investimento (idea 1): le «4 voci» con le lenti della finanza (opportunità, prudente, economia e tassi, fisco e costi).
   Senza IA tutto quello che è controllo: l'IA scrive, l'app controlla. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lg = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v ?? d; } catch (e) { return d; } };
  const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* memoria piena */ } };
  const FIN = ["patrimonio", "mutui", "immobiliare", "azienda"];
  const eFin = (id) => FIN.includes(id);
  const KP = "ass_fin_prof";
  const profili = () => { const o = lg(KP, {}); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; };
  const prof = (pid) => profili()[pid] || null;

  // ---------- profilo del cliente ----------
  const OPZ = {
    oriz: ["Meno di 3 anni", "Da 3 a 7 anni", "Più di 7 anni"],
    perd: ["Niente: il capitale non deve scendere", "Fino al 10%", "Fino al 25%", "Oltre il 25%"],
    liq: ["Nessuna scorta di emergenza", "Scorta per meno di 6 mesi", "Scorta di 6 mesi o più"],
    esp: ["Nessuna", "Poca", "Buona"],
  };
  const NOMI = { oriz: "Per quanto tempo può lasciare i soldi fermi", perd: "Quanto può vedere scendere senza problemi", liq: "Scorta di emergenza (spese di casa)", esp: "Esperienza con gli investimenti" };
  // vale la risposta più PRUDENTE delle quattro (regola semplice e trasparente, non un test ufficiale): chi non può perdere nulla o ha poco tempo resta prudente
  function livello(p) {
    if (!p) return null;
    const L = ["prudente", "equilibrato", "dinamico"], v = (x, d) => Math.max(0, Math.min(2, x == null ? d : x));
    const perd = [0, 0, 1, 2][Math.max(0, Math.min(3, +p.perd || 0))];
    return L[Math.min(perd, v([0, 1, 2][+p.oriz || 0], 0), v([0, 1, 2][+p.liq || 0], 0), v([1, 1, 2][+p.esp || 0], 1))];
  }
  const riassunto = (p) => p ? `orizzonte ${OPZ.oriz[+p.oriz || 0].toLowerCase()}; può sopportare ${OPZ.perd[+p.perd || 0].toLowerCase()}; ${OPZ.liq[+p.liq || 0].toLowerCase()}; esperienza ${OPZ.esp[+p.esp || 0].toLowerCase()}${p.obj ? "; obiettivo: " + String(p.obj).slice(0, 200) : ""}${p.imp ? "; somma indicativa: " + String(p.imp).slice(0, 40) : ""}` : "";
  function salva(pid, v) {
    if (!pid) throw new Error("scegli una pratica");
    const O = profili(), n = (x, m) => Math.max(0, Math.min(m, parseInt(x, 10) || 0));
    O[pid] = { oriz: n(v.oriz, 2), perd: n(v.perd, 3), liq: n(v.liq, 2), esp: n(v.esp, 2), obj: String(v.obj || "").replace(/\s+/g, " ").trim().slice(0, 240), imp: String(v.imp || "").trim().slice(0, 40), d: Date.now() };
    sv(KP, O);
    if (window.Registro) window.Registro.annota("fatto", "Profilo finanziario del cliente aggiornato");
    if (window.Eventi) window.Eventi.emit("finanza.profilo", { pid });
    return O[pid];
  }

  // ---------- regole nel prompt dei tecnici ----------
  const REGOLE = `=== FINANZA: REGOLE FISSE (valgono sempre, scelte dal titolare) ===
- Tu INFORMI e CONFRONTI. La raccomandazione personalizzata su singoli strumenti finanziari (azioni, obbligazioni, BTP, fondi, ETF, polizze finanziarie) è un servizio riservato a chi è iscritto all'albo OCF o a intermediari autorizzati. Per questi strumenti spiega categorie, costi, rischi e numeri veri, metti a confronto 2-3 alternative e di' quale TIPO risponde meglio a quel profilo e perché, ma non scrivere «compra proprio X»: chiudi con «per l'acquisto rivolgiti a un consulente abilitato o alla tua banca». Per tutto il resto (conti deposito, mutui, immobili, fisco, bonus, liquidità d'impresa, previdenza, assicurazioni) dai pure consigli specifici e di' cosa conviene.
- OGNI cifra (rendimenti, tassi, costi, prezzi, aliquote, importi) porta nella stessa riga la FONTE e la DATA, per esempio «(BTP Valore 3,1% lordo, MEF, 9/12/2026)». Le cifre vengono dalla ricerca web di oggi o dagli aggiornamenti dell'app, mai dalla memoria. Se non hai la fonte scrivi «da verificare»: non arrotondare e non inventare.
- Mai promettere guadagni; mai «sicuro» o «garantito» se non lo è per legge (e allora cita la norma o l'ente). Accanto allo scenario favorevole mostra sempre quello sfavorevole, con costi e tasse.
- Per confrontare le alternative usa una tabella con i numeri NETTI di costi e tasse. Se un rendimento o un'offerta sembra troppo bello, avvisa e rimanda a consob.it e all'albo OCF; non nominare prodotti o siti di cui non hai verificato che esistano.
- I calcoli (rata, rendimento, scenari) si fanno con i calcolatori dell'app (Altro → Calcolatori): rimandaci quando servono.`;
  function blocco(pid, f) {
    const p = prof(pid);
    if (p) return `\n\n=== PROFILO DEL CLIENTE (scritto dal titolare, anonimo; livello: ${livello(p)}) ===\n${riassunto(p)}\n${+p.liq === 0 ? "ATTENZIONE: manca la scorta di emergenza: prima di ogni investimento va costruita. " : ""}${+p.oriz === 0 ? "Orizzonte breve: niente strumenti che possono perdere molto in pochi anni. " : ""}Adatta la risposta a questo profilo e dì perché.`;
    if (f && f.id === "patrimonio") return "\n\n=== PROFILO DEL CLIENTE: MANCANTE ===\nIl titolare non ha ancora scritto orizzonte, rischio sopportabile, scorta di emergenza ed esperienza. Se la richiesta è un consiglio su misura, non darlo a occhio: chiedi queste quattro cose (vedi regola dei chiarimenti) oppure di' che il titolare può inserirle in «🧭 Profilo del cliente».";
    return "";
  }
  function istruzione(f, pid, domanda) {
    if (!f || !eFin(f.id)) return "";
    let t = "\n\n" + REGOLE + blocco(pid, f);
    try { if (window.Umore) { const u = window.Umore.testo(["economia_pol", "immobiliare", "energia", "imprese_fisco", "casa_fisco", "bonus", "pensioni"]); if (u) t += "\n\n" + u; } } catch (e) { /* niente clima: non è indispensabile */ }
    return t;
  }
  // il profilo manca e la richiesta è un consiglio su misura? (serve alla regola dei chiarimenti)
  const profiloMancante = (f, pid) => !!f && f.id === "patrimonio" && !prof(pid);

  // ---------- avvertenze fisse e cifre senza fonte (scritte dall'APP, non dall'IA) ----------
  const AVVERTENZE = {
    patrimonio: "Informazione generale, non consulenza personalizzata su strumenti finanziari (riservata agli iscritti all'albo OCF e agli intermediari autorizzati). I rendimenti passati non garantiscono quelli futuri e si può perdere parte del capitale. Prima di investire leggi i documenti dell'offerta (KID) e controlla chi te la propone su consob.it e sull'albo OCF.",
    mutui: "Stime per ragionare: rata e TAEG veri sono quelli dell'offerta scritta della banca (documento ESIS). Confronta almeno tre offerte e controlla spese, assicurazioni obbligatorie e cosa succede se il tasso cambia.",
    immobiliare: "Valori indicativi dai dati pubblici e dagli annunci, non una perizia. Prima di comprare servono la verifica urbanistica e catastale e un controllo di un tecnico.",
    azienda: "Quadro generale: per decisioni su bilancio, finanziamenti o fisco dell'impresa conferma con il commercialista dell'azienda.",
  };
  const RX_CIFRA = /(\d+(?:[.,]\d+)?\s?%|€\s?\d|\d[\d.,]*\s?(?:€|euro\b)|\b[A-Z]{2}[A-Z0-9]{9}\d\b)/;
  const RX_DERIVATA = /[=×]|\besemp|\bipotes|\bscenario|\bsimulaz|\bse (?:il|lo|la|i|gli|le) |\bad esempio/i;
  const RX_FONTE = /https?:\/\/|\[[NABW]\d+\]|\bfonte\b|\bfonti\b|\bsecondo\b|\b(?:MEF|Tesoro|Banca d['’]Italia|BCE|Borsa Italiana|Consob|COVIP|ISTAT|Agenzia|OMI|Eurostat|INPS|ABI|Normattiva|Gazzetta|KID|ESIS|sito)\b|da verificare/i;
  const RX_DATA = /\b(?:20\d\d|\d{1,2}[/.]\d{1,2}[/.](?:\d{2}|20\d\d)|(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre))\b|da verificare|\boggi\b|\battual/i;
  // restituisce [{riga, senzaFonte, senzaData}]
  function cifreSenzaFonte(testo) {
    let t = String(testo || ""); const k = t.indexOf("🧭 Su cosa si basa"); if (k > 0) t = t.slice(0, k);
    const R = t.split("\n").map((x) => x.trim()).filter(Boolean), out = [];
    R.forEach((r, i) => {
      if (!RX_CIFRA.test(r) || RX_DERIVATA.test(r) || /^[-|:\s]*$/.test(r) || r.length < 12) return;
      const ctx = r + " " + (/^\W*(fonte|fonti|secondo|source|\()/i.test(R[i + 1] || "") ? R[i + 1] : ""); // la fonte può stare nella riga dopo, ma solo se la riga dopo è una nota di fonte
      const sf = !RX_FONTE.test(ctx), sd = !RX_DATA.test(ctx);
      if (sf || sd) out.push({ riga: r.replace(/[*_`#|]/g, "").replace(/\s+/g, " ").slice(0, 160), senzaFonte: sf, senzaData: sd });
    });
    return out;
  }
  function sotto(m, pid) {
    if (!m || m.r !== "a" || !m.t || m.req || m.sintesi && !eFin(m.fig)) return "";
    if (!eFin(m.fig) || m.nota || m.verbale) return "";
    const C = cifreSenzaFonte(m.t), av = AVVERTENZE[m.fig] || "";
    return `<div class="fin-sotto">${C.length ? `<details class="fin-cifre"><summary>📎 ${C.length} ${C.length === 1 ? "cifra" : "cifre"} senza fonte o senza data: da verificare</summary>${C.slice(0, 6).map((c) => `<p>• ${esc(c.riga)} <small>(${[c.senzaFonte ? "manca la fonte" : "", c.senzaData ? "manca la data" : ""].filter(Boolean).join(", ")})</small></p>`).join("")}<button class="mini" data-fin-dv="${esc(pid || "")}" data-fin-mi="${esc(String(m.d || ""))}">❓ Metti tra i fatti da verificare</button><small class="ass-nota">Prima di usarle chiedi al tecnico la fonte e la data, oppure controllale tu.</small></details>` : ""}${av ? `<small class="fin-avv">ℹ️ ${esc(av)}</small>` : ""}</div>`;
  }

  // ---------- tavolo d'investimento (le «4 voci» con le lenti della finanza) ----------
  const VOCI = [
    ["📈", "Opportunità", "Sostieni la strada che potrebbe rendere di più per questo cliente: scenario favorevole e medio, con rendimenti NETTI di costi e tasse. Ogni cifra con fonte e data."],
    ["🛡️", "Prudente", "Guarda a cosa può andare male: perdite possibili, liquidità (quanto ci vuole per riavere i soldi), concentrazione, scorta di emergenza, proposte troppo belle per essere vere. Di' cosa NON farebbe il cliente."],
    ["🏦", "Economia e tassi", "Guarda il quadro: tassi BCE e inflazione di oggi, rendimenti dei titoli di Stato, andamento del settore (mutui, immobili, energia). Solo dati verificati con data; di' cosa potrebbe cambiare nei prossimi mesi."],
    ["🧾", "Fisco e costi", "Calcola costi e tasse: tassazione dei rendimenti (12,5% titoli di Stato, 26% il resto), bollo, IVAFE, commissioni, imposte sugli immobili. Di' cosa resta davvero in tasca dopo tutto."],
  ];
  const COORD = "Sei il COORDINATORE di uno studio in provincia di Caserta. Hai sentito 4 voci indipendenti (Opportunità, Prudente, Economia e tassi, Fisco e costi) su una scelta di soldi di un cliente. Scrivi in italiano semplice:\n**Consiglio finale:** il TIPO di soluzione che risponde meglio al profilo del cliente, in 2-3 frasi (per i singoli strumenti finanziari non dire quale comprare: di' di rivolgersi a un consulente abilitato OCF o alla banca);\n**Su cosa sono d'accordo:** 1-3 punti;\n**Dove non sono d'accordo e chi ha ragione:** 1-3 punti;\n**Scenari:** favorevole, medio e sfavorevole in una riga ciascuno, con i numeri netti e la fonte;\n**Cosa ci farebbe cambiare idea:** 1-2 dati da verificare;\n**Primi passi:** al massimo 3.\nNon inventare cifre: se le voci si contraddicono su un numero o manca la fonte, scrivi «da verificare».";

  // ---------- pannello del profilo ----------
  const S = { pid: "", msg: "" };
  const sel = (nome, L, cur) => `<label class="fin-r"><span>${esc(NOMI[nome])}</span><select class="ass-in" data-fin-c="${nome}">${L.map((x, i) => `<option value="${i}"${i === (+cur || 0) ? " selected" : ""}>${esc(x)}</option>`).join("")}</select></label>`;
  function render() {
    const o = $("#fin-ov"); if (!o) return;
    const P = (window.praticheTutte ? window.praticheTutte() : []).slice().sort((a, b) => (eFin(b.fig) ? 1 : 0) - (eFin(a.fig) ? 1 : 0)), p = S.pid ? prof(S.pid) : null;
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🧭 Profilo del cliente (investimenti)</b><button class="mini" data-fin-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Quattro risposte che i tecnici usano per consigliare in modo adatto a quella persona. Restano sul telefono, senza nomi. Se mancano, il consulente prima ti fa le domande.</p>
      <select class="ass-in" data-fin-sel><option value="">— scegli la pratica —</option>${P.map((x) => `<option value="${esc(x.id)}"${S.pid === x.id ? " selected" : ""}>${eFin(x.fig) ? "📈 " : ""}${esc(x.titolo)}</option>`).join("")}</select>
      ${S.pid ? `${sel("oriz", OPZ.oriz, (p || {}).oriz)}${sel("perd", OPZ.perd, (p || {}).perd)}${sel("liq", OPZ.liq, (p || {}).liq)}${sel("esp", OPZ.esp, (p || {}).esp)}
        <input class="ass-in" data-fin-obj maxlength="240" placeholder="Obiettivo, senza nomi (es. comprare casa tra 5 anni)" value="${esc((p || {}).obj || "")}" autocomplete="off">
        <input class="ass-in" data-fin-imp maxlength="40" placeholder="Somma indicativa (facoltativa)" value="${esc((p || {}).imp || "")}" autocomplete="off">
        <button class="mini ass-si" data-fin-sal>Salva il profilo</button>` : ""}
      ${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}
      ${p ? `<p class="ass-nota">Livello che ne esce: <b>${livello(p)}</b> (segue la risposta più prudente delle quattro, non è un test ufficiale). Aggiornato il ${new Date(p.d).toLocaleDateString("it-IT")}.</p>` : ""}</div>`;
  }
  function apri(pid) { let o = $("#fin-ov"); if (!o) { o = document.createElement("div"); o.id = "fin-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Profilo del cliente"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.pid = pid || S.pid; S.msg = ""; render(); }
  function chiudi() { const o = $("#fin-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    const f0 = b("[data-finprof]"); if (f0) { apri(f0.getAttribute("data-finprof") || ""); return; }
    const dv = b("[data-fin-dv]");
    if (dv) {
      const pid = dv.getAttribute("data-fin-dv"), md = dv.getAttribute("data-fin-mi"), msg = pid ? (lg("ass_p_" + pid, []) || []).find((x) => String(x.d) === md) : null;
      if (msg && window.Fatti) { const C = cifreSenzaFonte(msg.t).slice(0, 3); C.forEach((c, i) => { try { window.Fatti.metti(pid, "Cifra da verificare " + (i + 1) + " (" + new Date(msg.d).toLocaleDateString("it-IT") + ")", c.riga, { daVerificare: true, fonte: "risposta del tecnico, senza fonte" }); } catch (x) { /* dato troppo corto */ } }); dv.textContent = "✅ Messi tra i fatti da verificare"; dv.disabled = true; }
      return;
    }
    if (!b("#fin-ov")) return;
    if (b("[data-fin-x]")) { chiudi(); return; }
    if (b("[data-fin-sal]")) {
      const g = (s) => ($(s) || {}).value || "", c = (n) => g(`[data-fin-c="${n}"]`);
      try { salva(S.pid, { oriz: c("oriz"), perd: c("perd"), liq: c("liq"), esp: c("esp"), obj: g("[data-fin-obj]"), imp: g("[data-fin-imp]") }); S.msg = "✅ Profilo salvato: da ora i tecnici lo usano."; } catch (x) { S.msg = x.message || String(x); }
      render();
    }
  });
  document.addEventListener("change", (e) => { if (e.target.closest && e.target.closest("#fin-ov") && e.target.matches("[data-fin-sel]")) { S.pid = e.target.value; S.msg = ""; render(); } });
  window.Finanza = { FIN, eFin, prof, salva, livello, riassunto, istruzione, blocco, profiloMancante, sotto, cifreSenzaFonte, AVVERTENZE, REGOLE, VOCI, COORD, apri, chiudi };
})();
