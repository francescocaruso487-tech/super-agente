/* Barra messaggi, verbalizzante, nuove competenze, salvataggio di riserva, faldone che si legge
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssBarraChat = (ctx) => {
  const { FIGURE, STOP, get, put, A, haIA, nuovoId, PR, salvaLista, msgsDi, pratica, docsDi, addDoc, caricaDocs, CL, salvaClienti, cliente, dataB, passo, rispondi, jsonDa, MOD, datiMod, completezza, smista, sceltaTecnicoIA, aggiorna, pillNuovi, catDa, studioQuotidiano, pannelloStudio, titoloAnon, correggiDettatura, ymd, problema, invia, puoFig, L, lettoreInAlto, leggi, vocAuto, lettoreAttivo, zitto, parlando, salvaCampo } = ctx;
  // ---------- barra messaggi stile WhatsApp: scrivi o detta, rileggi, poi invia tu ----------
  const ICO = { mic: '<svg viewBox="0 0 24 24" class="wa-ic"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/></svg>', invia: '<svg viewBox="0 0 24 24" class="wa-ic"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg>', stop: '<svg viewBox="0 0 24 24" class="wa-ic"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>' };
  // porta in vista l'ultimo messaggio, sopra la barra di scrittura
  function vaiUltimo() { setTimeout(() => { if (lettoreAttivo()) return; if (!A.seguo) { A.nuovi = (A.nuovi || 0) + 1; pillNuovi(); return; } const L = document.querySelectorAll("#studio-box .ass-a, #studio-box .ass-u, #studio-box .ass-scrive"), x = L[L.length - 1]; if (x) x.scrollIntoView({ block: "end", behavior: "smooth" }); }, 80); }
  // 🎧 conversazione continua (tipo Gemini Live): finita la risposta, il microfono si riapre da solo
  const SR_OK = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  function pillLibere() {
    if (!SR_OK()) return "";
    return `<div class="ass-libere"><button class="chip${ctx.V.libere ? " on" : ""}" data-ass-libere>🎧 Conversazione continua${ctx.V.libere ? (ctx.V.libPausa ? ": in pausa, tocca 🎤 per riprendere" : ": sì") : ""}</button></div>`;
  }
  setInterval(() => {
    if (!ctx.V.libere || ctx.V.libPausa || ctx.V.rec || !A.aperta || A.attesa || L || ctx.V.coda.length || ctx.V.occupato || document.hidden || document.body.dataset.tab !== "studio") return;
    if (ctx.V.fronte[A.aperta] != null || (A.ptab && A.ptab !== "chat") || A.modulo || A.vediDoc != null) return;
    const p = pratica(A.aperta); if (!p || p.giro) return; // i colleghi stanno ancora entrando
    if (!$("#ass-in")) return;
    detta("ass-in", null, true);
  }, 900);
  function barraMsg(id, testo, ph) {
    const reg = ctx.V.rec && ctx.V.recCampo === id, modo = reg ? "stop" : String(testo || "").trim() ? "invia" : "mic";
    return `<div class="wa-bar${reg ? " wa-reg" : ""}"><textarea id="${id}" rows="1" placeholder="${esc(ph)}">${esc(testo || "")}</textarea><button class="wa-btn wa-${modo}" data-ass-wa="${id}" aria-label="${modo === "mic" ? "Parla" : modo === "stop" ? "Ho finito di parlare" : "Invia"}" >${ICO[modo]}</button></div>${A.whisperStato ? `<small class="wa-hint wa-whisper">${esc(A.whisperStato)}</small>` : ""}${reg ? `<small class="wa-hint">🔴 Ti sto ascoltando… tocca ⏹ quando hai finito: il testo resta qui da rileggere prima di inviarlo.</small>` : ""}`;
  }
  function aggiornaBarra(el) {
    if (!el || !el.id) return; const b = document.querySelector(`[data-ass-wa="${el.id}"]`); if (!b || (ctx.V.rec && ctx.V.recCampo === el.id)) return;
    const modo = el.value.trim() ? "invia" : "mic"; b.className = "wa-btn wa-" + modo; b.innerHTML = ICO[modo]; b.setAttribute("aria-label", modo === "mic" ? "Parla" : "Invia");
    el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 160) + "px";
  }
  // dettatura "premi per parlare": tocchi Parla, parli quanto vuoi, tocchi "Ho finito" e parte. Nessun riavvio automatico del microfono.
  function detta(idCampo, poi, auto) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { A.errore = "La dettatura non è disponibile qui: usa il microfono della tastiera."; aggiorna(); return; }
    if (ctx.V.rec) { try { ctx.V.rec.stop(); } catch (e) {} return; }
    if (L) { zitto(); lettoreInAlto(); } // v206: parli tu → l'audio si ferma e la striscia in alto sparisce
    if (!auto && window.Whisper && (Whisper.motore() === "whisper" || (Whisper.motore() === "cloudflare" && Whisper.cloudflare())) && Whisper.disponibile()) return dettaWhisper(idCampo);
    const r = new SR(), el = $("#" + idCampo), base = el ? el.value.trim() : ""; let fin = "";
    r.lang = "it-IT"; r.interimResults = true; r.continuous = true; ctx.V.invia = false; ctx.V.auto = !!auto; ctx.V.sentito = false; ctx.V.dettato = "";
    // mani libere: se non dici niente per 12 secondi mi fermo; dopo che hai parlato, una pausa di 2 secondi = invia
    if (auto) { clearTimeout(ctx.V.silT); ctx.V.silT = setTimeout(() => { if (ctx.V.rec === r && !ctx.V.sentito) { ctx.V.libPausa = true; try { r.stop(); } catch (e) {} } }, 12000); }
    r.onresult = (ev) => { if (auto) { ctx.V.sentito = true; clearTimeout(ctx.V.silT); ctx.V.silT = setTimeout(() => { if (ctx.V.rec === r) try { r.stop(); } catch (e) {} }, 2000); } let tmp = ""; fin = ""; for (let k = 0; k < ev.results.length; k++) { const x = ev.results[k]; if (x.isFinal) fin += x[0].transcript + " "; else tmp += x[0].transcript; } ctx.V.dettato = correggiDettatura((base ? base + " " : "") + fin + tmp).replace(/\s+/g, " ").trimStart(); if (idCampo === "ass-in") A.bozza = ctx.V.dettato; const e2 = $("#" + idCampo); if (e2) e2.value = ctx.V.dettato; if (idCampo === "ass-in") A.bozza = ctx.V.dettato; };
    r.onerror = (ev) => { if (ctx.V.auto && ev.error !== "no-speech") ctx.V.libPausa = true; if (ev.error === "not-allowed" || ev.error === "service-not-allowed") A.errore = "Consenti all'app l'uso del microfono per dettare."; };
    r.onend = () => {
      ctx.V.rec = null; const e2 = $("#" + idCampo); if (e2) e2.value = correggiDettatura(e2.value || ctx.V.dettato || ""); const txt = e2 ? e2.value.trim() : String(ctx.V.dettato || "").trim(); ctx.V.dettato = "";
      clearTimeout(ctx.V.silT);
      if (ctx.V.auto && idCampo === "ass-in" && A.aperta) { ctx.V.auto = false; // conversazione continua: parte da solo
        if (txt && /^\s*(basta|stop|fine conversazione|smetti di ascoltare)\b/i.test(txt)) { ctx.V.libere = false; put("ass_mani_libere", false); A.bozza = ""; aggiorna(); return; }
        if (txt) { if (e2) e2.value = ""; A.bozza = ""; if (/\b(fine|chiudi(amo)?|termina) (la )?riunione\b|\babbiamo finito\b/i.test(txt)) chiudiRiunione(); else invia(txt); return; }
        ctx.V.libPausa = true; aggiorna(); return; }
      ctx.V.auto = false;
      if (idCampo === "ass-in") A.bozza = txt; else if (/^ass-t-/.test(idCampo)) salvaCampo(idCampo, txt); else A.accTesto = txt;
      aggiorna(); // il testo resta nel riquadro: lo rileggi, lo correggi e tocchi Invia (oppure parli ancora)
      const e3 = $("#" + idCampo); if (e3) { aggiornaBarra(e3); }
    };
    ctx.V.rec = r; ctx.V.recCampo = idCampo; r.start();
    aggiorna();
  }
  // 🎙️ stessa dettatura, ma trascritta da Whisper sul telefono (anche senza rete)
  function dettaWhisper(idCampo) {
    const el = $("#" + idCampo), base = el ? el.value.trim() : "";
    const fine = (txt) => {
      ctx.V.rec = null; A.whisperStato = ""; const e2 = $("#" + idCampo), v = correggiDettatura(((base ? base + " " : "") + (txt || "")).replace(/\s+/g, " ").trim());
      if (e2) e2.value = v;
      if (idCampo === "ass-in") A.bozza = v; else if (/^ass-t-/.test(idCampo)) salvaCampo(idCampo, v); else A.accTesto = v;
      aggiorna(); const e3 = $("#" + idCampo); if (e3) aggiornaBarra(e3);
    };
    ctx.V.rec = { stop: () => { ctx.V.rec = { stop: () => {} }; ctx.V.recCampo = ""; A.whisperStato = "⏳ Trascrivo sul telefono…"; aggiorna();
      Whisper.ferma((st) => { A.whisperStato = "⏳ " + st; const h = document.querySelector(".wa-whisper"); if (h) h.textContent = A.whisperStato; })
        .then(fine).catch((e) => { A.errore = "Whisper: " + (e && e.message ? e.message : e) + ". Puoi tornare alla dettatura del telefono dal Dizionario dettatura."; fine(""); }); } };
    ctx.V.recCampo = idCampo;
    Whisper.avvia().then(() => aggiorna()).catch((e) => { ctx.V.rec = null; ctx.V.recCampo = ""; A.errore = /denied|allowed/i.test(String(e)) ? "Consenti all'app l'uso del microfono per dettare." : "Microfono non disponibile: " + e; aggiorna(); });
    aggiorna();
  }
  // ---------- il verbalizzante: dati del cliente presi dalla voce, SUL TELEFONO (all'IA vanno solo segnaposto) ----------
  const MESI = { gennaio: 1, febbraio: 2, marzo: 3, aprile: 4, maggio: 5, giugno: 6, luglio: 7, agosto: 8, settembre: 9, ottobre: 10, novembre: 11, dicembre: 12 };
  const RE_CF = /\b[A-Z]{6}\d{2}[A-EHLMPRST]\d{2}[A-Z]\d{3}[A-Z]\b/;
  function estraiDati(testo) {
    const t = " " + String(testo || "").replace(/\s+/g, " ") + " ", d = {}, c = {}, im = {};
    const nm = /(?:[Nn]uov[oa] [Cc]lient[ea]|[Cc]lient[ea]|[Ss]i chiama|[Mm]i chiamo|(?:[Ii]o )?[Ss]ono(?: di nuovo| ancora)?|[Ii]l signor[ea]?|[Ll]a signora|[Nn]ome e cognome)\s*(?:è|e)?\s*:?\s*([A-ZÀ-Ý][a-zà-ÿ']+(?:\s+(?:de|di|del|della|la|lo|d')?\s*[A-ZÀ-Ý][a-zà-ÿ']+){1,3})/.exec(t);
    if (nm) { const NO = /^(devo|deve|dobbiamo|vorrei|volevo|vuole|ho|abbiamo|avrei|per|e|ed|sono|mi|ci|la|il|lo|le|buongiorno|buonasera|salve|grazie|allora|quindi|perché|perche|siamo|abito|vivo|chiedo|serve|bisogna|vengo|sto|stiamo)$/i; const w = nm[1].trim().split(/\s+/); while (w.length > 1 && NO.test(w[w.length - 1])) w.pop(); if (w.length >= 2) c.nome = w.join(" "); }
    // dettato a voce spesso arriva tutto minuscolo («mi chiamo giuseppe esposito»): con le frasi chiare di presentazione il nome si prende lo stesso
    if (!c.nome) { const nl = /(?:mi chiamo|il mio nome (?:è|e)|nome e cognome(?:\s+(?:è|e))?\s*:?|sono (?:il signor[ea]?|la signora))\s+([a-zà-ÿ']{2,}(?:\s+[a-zà-ÿ']{1,}){1,3})/i.exec(t);
      if (nl) { const NOm = /^(devo|deve|vorrei|volevo|vuole|ho|abbiamo|avrei|per|e|ed|sono|mi|ci|vi|do|ti|il|lo|le|un|una|abito|vivo|chiedo|serve|vengo|sto|da|a|in|al|che|della|mia|mio|nato|nata|residente|codice|telefono|buongiorno|grazie)$/i, PART = /^(de|di|del|della|la|lo|d'|dello|degli)$/i;
        const w = nl[1].trim().split(/\s+/), out = [];
        for (const x of w) { if (out.length >= 2 && !PART.test(out[out.length - 1])) break; if (NOm.test(x) && !(out.length === 1 && PART.test(x))) break; out.push(x); }
        if (out.length >= 2 && !PART.test(out[out.length - 1])) c.nome = out.map((x) => x[0].toUpperCase() + x.slice(1).toLowerCase()).join(" "); } }
    if (!c.nome) delete c.nome;
    const dn = /nat[oa]\s+(?:a\s+([A-ZÀ-Ý][\wà-ÿ' ]{1,30}?)\s+)?(?:il\s+)?(\d{1,2})(?:\s+|\/|-|\.)(\d{1,2}|gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?:\s+|\/|-|\.)(\d{4})/i.exec(t);
    if (dn) { const mm = isNaN(+dn[3]) ? MESI[dn[3].toLowerCase()] : +dn[3]; const data = `${String(dn[2]).padStart(2, "0")}/${String(mm).padStart(2, "0")}/${dn[4]}`; c.nascita = (dn[1] ? dn[1].trim() + ", " : "") + data; d.dataNascita = dn[0]; }
    else { const ln = /nat[oa]\s+a\s+([A-ZÀ-Ý][a-zà-ÿ']+(?:\s+[A-ZÀ-Ý][a-zà-ÿ']+)?)/.exec(t); if (ln) c.nascita = ln[1]; }
    const cfz = /codice fiscale\s*(?:è|e)?\s*:?\s*([A-Za-z0-9 ]{16,40})/i.exec(t), cfc = (cfz ? cfz[1] : "").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 16);
    const cf = RE_CF.test(cfc) ? cfc : (RE_CF.exec(t.toUpperCase()) || [])[0]; if (cf) c.cf = cf;
    const tel = /(?:telefono|cellulare|numero di telefono|cell)\D{0,12}((?:\+?39\s?)?3\d{2}[\s.]?\d{3}[\s.]?\d{3,4})/i.exec(t); if (tel) c.tel = tel[1].replace(/[\s.]/g, "");
    const em = /([\w.+-]+)\s*(?:@|chiocciola)\s*([\w-]+)\s*(?:\.|punto)\s*([a-z]{2,6})/i.exec(t); if (em) c.email = `${em[1]}@${em[2]}.${em[3]}`.toLowerCase();
    const via = /\b(via|viale|vico|vicolo|piazza|corso|largo|località|contrada|traversa|strada)\s+([A-ZÀ-Ýa-zà-ÿ'.]+(?:\s+[A-ZÀ-Ýa-zà-ÿ'.]+){0,4}?)(?:\s*,?\s*(?:numero|n\.?|civico)?\s*(\d+[a-zA-Z]?))?(?=\s*[,.;]|\s+(?:a|in|nel|al|comune|foglio|particella|che|dove|piano|scala|interno|int|rendita|categoria|classe)\b|\s*$)/i.exec(t);
    if (via) im.indirizzo = `${via[1][0].toUpperCase() + via[1].slice(1).toLowerCase()} ${via[2]}${via[3] ? " " + via[3] : ""}`.trim();
    if (via) { const dopo = /^\s*,?\s*(?:a|in)\s+([A-ZÀ-Ý][a-zà-ÿ']+(?:\s+(?:di|de|del)?\s*[A-ZÀ-Ý][a-zà-ÿ']+)?)/.exec(t.slice(via.index + via[0].length)); if (dopo) im.comune = dopo[1].trim(); }
    const com = /(?:[Cc]omune di|nel comune di|situat[oa] a|si trova a|immobile a|casa a|terreno a)\s+([A-ZÀ-Ý][a-zà-ÿ']+(?:\s+(?:di|de|del|a|al)?\s*[A-ZÀ-Ý][a-zà-ÿ']+){0,3})/.exec(t); if (com && !im.comune) im.comune = com[1].trim();
    const fo = /foglio\s*(?:n\.?|numero)?\s*(\d+)/i.exec(t), pa = /(?:particella|mappale)\s*(?:n\.?|numero)?\s*(\d+)/i.exec(t), su = /\bsub(?:alterno)?\s*(?:n\.?|numero)?\s*(\d+)/i.exec(t), ca = /categoria\s*(?:catastale)?\s*([A-F])\s*\/?\s*(\d{1,2})/i.exec(t);
    const rd = /rendita\s*(?:catastale)?\s*:?\s*(?:euro|eur|€)?\s*:?\s*(\d{1,3}(?:\.\d{3})*,\d{2}|\d+(?:,\d{1,2})?)/i.exec(t); if (rd) im.rendita = rd[1];
    if (fo) im.foglio = fo[1]; if (pa) im.particella = pa[1]; if (su) im.sub = su[1]; if (ca) im.categoria = ca[1].toUpperCase() + "/" + ca[2];
    return { c, im, d };
  }
  window.estraiDatiCliente = estraiDati;
  // ogni dato riconosciuto va nella rubrica e nella pratica (solo i campi vuoti) e resta sul telefono
  function annota(pid, testo) {
    const p = pratica(pid); if (!p) return [];
    const { c, im } = estraiDati(testo), fatti = [];
    if (Object.keys(c).length) {
      let cl = cliente(p.cliente);
      if (!cl && (c.nome || c.cf)) { cl = trovaCliente(c); if (cl) { p.cliente = cl.id; fatti.push("cliente già in rubrica"); } else if (c.nome) { cl = { id: nuovoId(), tipo: "privato" }; CL.push(cl); p.cliente = cl.id; } }
      if (cl) Object.entries(c).forEach(([k, v]) => { if (!cl[k]) { cl[k] = v; fatti.push(({ nome: "nome", nascita: "nascita", cf: "codice fiscale", tel: "telefono", email: "email" })[k] || k); } });
      salvaClienti();
    }
    p.imm = p.imm || {};
    Object.entries(im).forEach(([k, v]) => { if (!p.imm[k]) { p.imm[k] = v; fatti.push(({ indirizzo: "indirizzo", comune: "Comune", foglio: "foglio", particella: "particella", sub: "subalterno", categoria: "categoria" })[k] || k); } });
    if (fatti.length) { salvaLista(); const M = msgsDi(pid); M.push({ r: "v", t: fatti, d: Date.now() }); put("ass_p_" + pid, M); }
    return fatti;
  }
  // prima di inviare all'IA: nomi, codici fiscali, nascita, telefoni ed email diventano segnaposto
  function maschera(testo, pid) {
    let t = String(testo || "");
    const p = pratica(pid) || {}, cl = cliente(p.cliente) || {};
    const sost = (val, seg) => { if (val && String(val).length > 2) t = t.split(String(val)).join(seg); };
    sost(cl.cf, "{{CLIENTE.CF}}"); sost(cl.nome, "{{CLIENTE.NOME}}"); sost(cl.tel, "[telefono]"); sost(cl.email, "[email]");
    // altri dati personali: campi "personali" dei modelli compilati (firmatari, testimoni, PEC…) e nomi degli altri clienti in rubrica
    Object.entries(p.moduli || {}).forEach(([mid, d]) => { const m = MOD()[mid]; if (!m || !m.sez || !d) return; m.sez.forEach((s2) => s2.f.forEach((f) => { if (f && f.p && d[f.k] && typeof d[f.k] === "string") sost(d[f.k].trim(), "[dato personale]"); })); });
    CL.forEach((c) => { if (c.id !== cl.id && c.nome && /\s/.test(c.nome.trim())) sost(c.nome.trim(), "[altro cliente]"); });
    if (cl.nome) cl.nome.split(/\s+/).filter((w) => w.length > 3).forEach((w) => { t = t.replace(new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "g"), "[nome]"); });
    const { d } = estraiDati(t); if (d.dataNascita) t = t.split(d.dataNascita).join("nato/a il [data di nascita]");
    t = t.replace(new RegExp(RE_CF.source, "g"), "[codice fiscale]").replace(/\b[A-Z]{3}\s?[A-Z]{3}\s?\d{2}\s?[A-Z]\s?\d{2}\s?[A-Z]\s?\d{3}\s?[A-Z]\b/g, "[codice fiscale]");
    t = t.replace(/\bIT\s?\d{2}\s?[A-Z]\s?(?:\d\s?){10}(?:[0-9A-Z]\s?){12}\b/g, "[IBAN]").replace(/[\w.+-]+@[\w-]+\.[a-z]{2,6}/gi, "[email]").replace(/(?:\+?39\s?)?3\d{2}[\s.]?\d{3}[\s.]?\d{3,4}/g, "[telefono]");
    return t;
  }
  // v457 («Guarda questa schermata»): maschera pensata per un testo che non appartiene a una sola pratica:
  // prima la maschera di sempre, poi OGNI cliente della rubrica (nome, parole del nome, CF, telefono, email, indirizzo) e gli indirizzi degli immobili delle pratiche
  window.assMascheraTutto = (testo) => {
    let t = maschera(testo, null);
    const sost = (val, seg) => { const v = String(val || "").trim(); if (v.length > 3) t = t.split(v).join(seg); };
    const fresco = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } }; // le liste in memoria possono essere vecchie (eliminazioni): si rileggono
    const clienti = [...fresco("ass_clienti"), ...(CL || [])], pratiche = [...fresco("ass_pratiche"), ...(PR || [])];
    clienti.forEach((c) => {
      sost(c.nome, "[cliente]"); sost(c.cf, "[codice fiscale]"); sost(c.tel, "[telefono]"); sost(c.email, "[email]"); sost(c.indirizzo, "[indirizzo]");
      String(c.nome || "").split(/\s+/).filter((w) => w.length > 2).forEach((w) => { t = t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "giu"), "[nome]"); });
    });
    pratiche.forEach((p) => sost(((p || {}).imm || {}).indirizzo, "[indirizzo]"));
    return t.replace(/\b(?:via|viale|piazza|corso|largo|vico|strada|contrada|c\.da|loc\.)\s+[A-Za-zÀ-ÿ'.\s]{2,40}?,?\s*(?:n\.?\s*)?\d{1,4}[a-z]?\b/gi, "[indirizzo]")
      .replace(/(?<!\d)0\d{1,3}[\s./-]?\d{5,8}(?!\d)/g, "[telefono]")
      .replace(/\b[A-Za-z0-9_-]{32,}\b/g, "[chiave]");
  };
  // ---------- nuove competenze da imparare (app, software, portali, procedure) ----------
  const RE_NUOVO = /\b(nuov[aoie]|lanciat[aoie]|disponibile|al via|arriva|debutta|online)\s.{0,50}?(app|applicazione|software|piattaforma|portale|servizio (?:online|telematico)|procedura telematica|modulistica|funzionalità|versione)(?![a-z])|\b(app|software|piattaforma|portale)\s.{0,30}?(nuov[aoie]|aggiornat[aoie])(?![a-z])/i;
  const IMPARATE = ["f73d788d939dd61a", "a09b29089c2e39d2", "47c4f87a8c24cd6d", "5e6a29cfb059391c", "c06fd3d3cf8b0803", "ccbeb7e4c7adbff9", "2749beaffe2517fb", "65f910a5d6e371f5", "1bd15b038e48bba7", "a1913dfcac4daa8f", "26a4a917d1a1dda2"];
  // temi già imparati: le stesse notizie riprese da altri giornali non tornano in "Da imparare"
  const TEMI_IMPARATI = [/accordo stato.?regioni\s*2025|formator[ei].{0,80}(sicurezza|accordo|2025)|corso datore di lavoro/i, /eduscopio|scuole migliori d.italia|(classifica|migliori).{0,40}(scuole superiori|licei).{0,40}(fondazione agnelli|2026)/i, /\bqgis\b|georeferenzia.{0,60}vincol|vincol.{0,60}(portal[ei] cartografic|georeferenzia)/i, /accordo stato.?regioni.{0,80}(formazion|cors)|(cors[oi]|formazion).{0,80}(datore di lavoro|preposto|rspp|rls).{0,80}(accordo|2025|linee guida)/i, /imu precompilat/i, /delega.{0,40}gse|gse.{0,40}delega/i, /fiume sarno.{0,60}(app|segnal)|(app|segnal).{0,60}fiume sarno|occhi sul sarno/i, /piattaforma.{0,60}(alloggi|case|casa)|(alloggi|case|casa).{0,40}(accessibil|prezzi accessibili)/i, /edilizia in un clic|edilizia scolastica.{0,60}(piattaforma|portale)|(piattaforma|portale).{0,60}edilizia scolastica/i, /cosmo v9|jsign3|dispositiv\w* (di )?firma qualificata|\bqscd\b/i, /(apertura|aprire) .{0,20}partita iva.{0,60}(online|telematic|agenzia)|partita iva.{0,40}(servizio online|procedura telematica)/i, /(affitt|locazion)\w* (brevi|turistic).{0,80}(modul|modell)|(modul|modell).{0,60}(affitt|locazion)\w* (brevi|turistic)/i]; // notizie già trasformate in competenze dell'app
  // v387: il calcolo passa su migliaia di notizie con espressioni lunghe: si rifà solo se cambiano le notizie, le ignorate o l'ora (prima a ogni disegno dello Studio = blocchi da 300 ms)
  let _CDN = { k: "", v: [] };
  function competenzeDaNotizie() {
    const nw = (typeof state !== "undefined" && state.news) || [], ig = get("ass_imp_ign", []), k = nw.length + "|" + (nw[0] || {}).id + "|" + (nw[nw.length - 1] || {}).id + "|" + ig.length + "|" + Math.floor(Date.now() / 36e5);
    if (_CDN.k === k) return _CDN.v; const v = competenzeDaNotizie0(); _CDN = { k, v }; return v;
  }
  function competenzeDaNotizie0() {
    const ign = [...get("ass_imp_ign", []), ...IMPARATE], limite = Date.now() - 21 * 864e5, out = [];
    ((typeof state !== "undefined" && state.news) || []).forEach((n) => {
      if (ign.includes(n.id) || TEMI_IMPARATI.some((re) => re.test(n.titolo || "")) || !RE_NUOVO.test(n.titolo || "") || new Date(n.pubblicata || n.data || 0).getTime() < limite || /vulnerabil|pubblicit|regole|risarciment/i.test(n.titolo || "")) return;
      const f = FIGURE.find((x) => (n.prof || []).some((q) => x.prof.includes(q))) || FIGURE.find((x) => (x.chips || []).some((c) => (n.titolo || "").toLowerCase().includes(c.toLowerCase().split(" ")[0])));
      if (f && (!n.nicchia || n.nicchia === "edilizia")) out.push({ id: n.id, fig: f.id, t: n.titolo, link: n.link, da: "notizie" });
    });
    return out.slice(0, 40);
  }
  // una competenza già imparata non torna in "Da imparare", anche se l'aveva segnalata un assistente in chat
  const giaImparata = (x) => TEMI_IMPARATI.some((re) => re.test(x.t || "") || re.test(x.m || ""));
  const competenze = () => [...get("ass_imparare", []).filter((x) => !x.fatto && !giaImparata(x)), ...competenzeDaNotizie()];
  const richiestaClaude = (x) => { const f = FIGURE.find((y) => y.id === x.fig) || {}; return `Claude, nell'app Rassegna (repo super-agente) aggiungi questa NUOVA COMPETENZA per ${f.nome || "lo studio"}: "${x.t}"${x.link ? ` (fonte: ${x.link})` : ""}${x.m ? ` — ${x.m}` : ""}. Studiala con le skill replica (ricerca, confronto, costruzione, test) e aggiungi nell'app quello che serve: modello guidato con "Come si fa", strumento o calcolatore, istruzioni per l'assistente. Gratis, senza servizi a pagamento.`; };
  // 📚 APPRENDIMENTO AUTOMATICO: le cose "da imparare" le studiano da soli (con verifica sul web), senza che l'utente faccia nulla
  const appreseDi = (fid) => get("ass_apprese", []).filter((x) => x.fig === fid).slice(-15);
  // v368: tutto automatico. Ogni giro studia fino a 6 argomenti; quelli che il web non conferma dopo 2 tentativi vanno in ARCHIVIO con il motivo (mai persi: «Rimetti»).
  const archImp = () => get("ass_imp_arch", []);
  function archiviaImp(x, motivo) { const A2 = archImp(); if (!A2.some((y) => (y.id && y.id === x.id) || y.t === x.t)) A2.push({ id: x.id || "", fig: x.fig, t: x.t, m: x.m || "", link: x.link || "", da: x.da || "chat", motivo: String(motivo || "").slice(0, 160), d: Date.now() }); put("ass_imp_arch", A2.slice(-200)); }
  function rimettiImp(i) { const A2 = archImp(), x = A2[i]; if (!x) return false; A2.splice(i, 1); put("ass_imp_arch", A2);
    if (x.da === "notizie") put("ass_imp_ign", get("ass_imp_ign", []).filter((k) => k !== x.id)); else { const Ls = get("ass_imparare", []), y = Ls.find((z) => (x.id && z.id === x.id) || z.t === x.t); if (y) y.fatto = false; else Ls.push({ id: x.id || nuovoId(), fig: x.fig, t: x.t, m: x.m, da: "studio", link: x.link }); put("ass_imparare", Ls); }
    const T = get("ass_imp_tent", {}); delete T[x.id || x.t]; put("ass_imp_tent", T); return true; }
  window.ImparareArchivio = { lista: archImp, rimetti: rimettiImp };
  async function autoApprendimento(forza, silenzio) {
    const st = get("ass_appr_stato", {}), ora = Date.now(), res = { imparate: [], archiviate: 0, restano: 0, errore: "" };
    if ((!forza && st.quando && ora - st.quando < 30 * 60000) || A.apprendendo || !haIA()) { res.errore = !haIA() ? "nessuna IA collegata" : ""; return res; }
    const L = competenze().slice(0, 6); put("ass_appr_stato", { quando: ora }); if (!L.length) return res;
    A.apprendendo = true; if (!silenzio) aggiorna();
    try {
      const r = await rispondi(L.map((x, i) => `[K${i + 1}] per ${nomeFig(x.fig)} (id ${x.fig}): ${x.t}${x.m ? " – " + x.m : ""}${x.link ? " (" + x.link + ")" : ""}`).join("\n"), { senzaStoria: true, web: true, sistema: `Sei il responsabile della formazione di uno studio tecnico multidisciplinare in provincia di Caserta. Per ogni argomento cerca sul web le fonti ufficiali e aggiornate e prepara la scheda di studio del professionista indicato: cos'è, a cosa serve nel lavoro di tutti i giorni, come si usa passo per passo (portali, software o procedure gratuite), norme e date in vigore, errori da evitare. Scarta ciò che è vecchio, superato o pubblicitario. Rispondi SOLO con righe: Knumero | id_professionista | nome breve | scheda in 2-4 frasi precise con norme e date. Per gli argomenti da scartare: Knumero | SCARTA | motivo.` });
const ap = get("ass_apprese", []), ign = get("ass_imp_ign", []), Ls = get("ass_imparare", []), T = get("ass_imp_tent", {}), visti = new Set();
      String(r.testo || "").split("\n").forEach((riga) => { const m = /^\s*[-*•]?\s*K(\d+)\s*\|\s*([a-z_A-Z]+)\s*\|\s*([^|]+?)\s*(?:\|\s*(.+))?$/.exec(riga); if (!m) return; const x = L[+m[1] - 1]; if (!x) return; visti.add(+m[1] - 1);
        if (x.da === "notizie") ign.push(x.id); else { const y = Ls.find((z) => z.id === x.id || z.t === x.t); if (y) y.fatto = true; }
        if (m[2] === "SCARTA") { archiviaImp(x, "scartata: " + m[3].replace(/\*\*/g, "")); res.archiviate++; return; }
        if (m[4]) { const o = { fig: FIGURE.some((f) => f.id === m[2]) ? m[2] : x.fig, nome: m[3].replace(/\*\*/g, "").slice(0, 80), t: m[4].replace(/\*\*/g, "").slice(0, 600), link: x.link || "", fonti: (r.web || []).slice(0, 3).map((w) => w.uri), d: Date.now() }; if (!ap.some((y) => y.fig === o.fig && y.nome === o.nome)) ap.push(o); res.imparate.push(o.nome);
          if (x.da === "studio" && window.Approvazioni) window.Approvazioni.proponi({ da: nomeFig(o.fig), titolo: "Strumento nuovo: " + o.nome, dettaglio: (x.m || o.t).slice(0, 300), tipo: "strumento", dati: { nome: o.nome, link: x.link || "" } }); } });
      L.forEach((x, i) => { if (visti.has(i)) return; const k = x.id || x.t; T[k] = (T[k] || 0) + 1; if (T[k] >= 2) { if (x.da === "notizie") ign.push(x.id); else { const y = Ls.find((z) => z.id === x.id || z.t === x.t); if (y) y.fatto = true; } archiviaImp(x, "il web non l'ha confermato dopo 2 tentativi"); res.archiviate++; delete T[k]; } });
      put("ass_apprese", ap.slice(-300)); put("ass_imp_ign", ign.slice(-500)); put("ass_imparare", Ls); put("ass_imp_tent", T);
    } catch (e) { res.errore = String((e && e.message) || e).slice(0, 120); problema("Apprendimento automatico delle competenze", e); } finally { A.apprendendo = false; res.restano = competenze().length; if (!silenzio) aggiorna(); }
    return res;
  }
  // v368: «Studia ora» (facoltativo) e giro automatico: studia le novità, poi tutto ciò che è «da imparare», finché non resta niente. Riepilogo breve in ass_riep.
  async function studiaTutto(manuale) {
    if (A.studiaTutto || !haIA()) { if (manuale && !haIA()) { A.stMsg = "Serve almeno un'IA collegata (Impostazioni → IA)."; aggiorna(); } return; }
    A.studiaTutto = true; const riep = { quando: Date.now(), imparate: [], archiviate: 0, manuale: !!manuale }; A.stMsg = "Studio le novità…"; aggiorna();
    try {
      await studioQuotidiano(!!manuale);
      for (let giro = 0; giro < 6 && competenze().length; giro++) {
        A.stMsg = `Imparo… restano ${competenze().length} argomenti`; aggiorna();
        const r = await autoApprendimento(true, true); riep.imparate.push(...r.imparate); riep.archiviate += r.archiviate;
        if (r.errore) { riep.errore = r.errore; break; }
      }
    } catch (e) { riep.errore = String((e && e.message) || e).slice(0, 120); }
    A.studiaTutto = false; riep.restano = competenze().length;
    A.stMsg = riep.errore ? `Non sono riuscito a finire: ${riep.errore}. Riprovo da solo più tardi.` : `Fatto: ${riep.imparate.length} cose imparate${riep.archiviate ? `, ${riep.archiviate} archiviate (le ritrovi in fondo)` : ""}${riep.restano ? `, ne restano ${riep.restano}` : ""}.`;
    put("ass_riep", riep); if (window.Popup && manuale) window.Popup.toast(A.stMsg); aggiorna();
  }
  setTimeout(() => { if (!window.Leggera()) studiaTutto(false); }, 40000); setInterval(() => { if (!document.hidden && !window.Leggera()) studiaTutto(false); }, 30 * 60000); // automatico: nessun tasto da premere
  window._autoApprendimento = autoApprendimento;
  function renderImparare() {
    const L = competenze();
    return `<div class="ass-studio"><div class="ass-st-top"><b>🆕 Da imparare</b><button class="mini" data-ass-acc>← Accoglienza</button></div>
      ${pannelloStudio()}
      <p class="ass-nota"><b>Come funziona.</b> Fa tutto da solo: ogni mezz'ora (e di notte con l'ufficio H24) gli assistenti leggono le novità, le verificano sul web, imparano e le usano nelle pratiche. Tu devi solo leggere qui sotto cosa hanno imparato; gli strumenti nuovi arrivano in «Da approvare» e ciò che scartano resta in archivio.</p>
      ${A.stMsg ? `<p class="ass-nota">${A.studiaTutto ? "⏳ " : "✓ "}${esc(A.stMsg)}</p>` : ""}
      ${(() => { const R = get("ass_riep", null); return R ? `<p class="ass-nota"><small>Ultimo giro: ${new Date(R.quando).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · imparate ${R.imparate.length}${R.archiviate ? " · archiviate " + R.archiviate : ""}${R.restano ? " · in coda " + R.restano : ""}</small></p>` : ""; })()}
      ${(() => { const Ap = get("ass_apprese", []).slice(-30).reverse(); return Ap.length ? `<div class="ass-area"><div class="ass-area-t"><span>📚 Cosa hanno imparato</span><small>${Ap.length} recenti</small></div>${Ap.map((c) => { const f = FIGURE.find((y) => y.id === c.fig) || {}; return `<p style="margin:4px 0"><b>${f.ic || ""} ${esc(f.nome || "")} · ${esc(c.nome)}</b> <small>${new Date(c.d).toLocaleDateString("it-IT")}</small><br><small>${esc(c.t)}</small>${(c.fonti && c.fonti[0]) || c.link ? `<br><small><a href="${esc((c.fonti && c.fonti[0]) || c.link)}" target="_blank" rel="noopener">fonte</a></small>` : ""}</p>`; }).join("")}</div>` : ""; })()}
      ${A.apprendendo ? `<p class="ass-nota">⏳ Stanno studiando…</p>` : ""}
      ${L.length ? L.map((x, i) => { const f = FIGURE.find((y) => y.id === x.fig) || {}; return `<div class="ass-area"><div class="ass-area-t"><span>${f.ic || "🆕"} ${esc(f.nome || "")}</span><small>${x.da === "notizie" ? "dalle notizie" : "segnalata in chat"}</small></div><p style="margin:4px 0 8px;line-height:1.4"><b>${esc(x.t)}</b>${x.m ? `<br><small>${esc(x.m)}</small>` : ""}</p>${x.link ? `<a class="lk" href="${esc(x.link)}" target="_blank" rel="noopener">Apri la fonte</a>` : ""}<details class="ass-nota"><summary>Facoltativo</summary><div class="ass-form-b" style="flex-direction:row;margin-top:8px"><button class="pop-btn" data-ass-impcopia="${i}">📋 Prepara la richiesta</button><button class="pop-btn sec" data-ass-impign="${i}">Archivia</button></div></details></div>`; }).join("") : `<p class="ass-vuoto">Niente in coda: hanno già studiato tutto.</p>`}
      ${(() => { const R = archImp().slice().reverse(); return R.length ? `<details class="ass-area"><summary><b>🗃️ Archivio (${R.length})</b> <small>scartate o non confermate: si possono rimettere</small></summary>${R.slice(0, 30).map((x) => `<p style="margin:6px 0"><b>${esc(x.t)}</b><br><small>${esc(x.motivo)}</small> <button class="mini" data-ass-imprimetti="${archImp().indexOf(x)}">Rimetti in coda</button></p>`).join("")}</details>` : ""; })()}</div>`;
  }
  // v431+: Riunione a voce, richieste di ingresso dei colleghi, colloquio guidato, accoglienza e titolo da progetto → docs/ass-colloquio.js
  const { ingressoAuto, quandoLibero, mostraIngresso, rispondiIngresso, nomeFig, sintesiCaso, apriColloquio, intervistaModello, rispostaColloquio, normN, trovaCliente, trovaPratica, eDomanda, ISTR_CLIENTE, titolaPratica, finoStrati, stratiPratica, cercaStoria } = window.AssColloquio({ FIGURE, STOP, get, put, A, haIA, PR, salvaLista, msgsDi, pratica, CL, salvaClienti, cliente, passo, rispondi, jsonDa, MOD, datiMod, completezza, aggiorna, titoloAnon, invia, get V() { return ctx.V; }, leggi, vocAuto, zitto, vaiUltimo, MESI, maschera });
  // ---------- 💾 salvataggio di riserva, SENZA IA: la richiesta del cliente resta nella pratica anche se nessuna IA risponde ----------
  const RE_PRES = /(nuov[oa]\s+client|mi chiamo|il mio nome|nome e cognome|sono (?:il |la )?(?:signor|signora)|\{\{CLIENTE|\[nome\])/i;
  function partiRichiesta(testo) {
    const pulito = String(testo || "").replace(/\b(?:io\s+)?(?:sono\s+)?(?:un[ao]?\s+)?nuov[oa]\s+client[ea]\b[\s,]*/gi, "")
      .replace(/\b(?:mi chiamo|il mio nome (?:è|e)|nome e cognome\s*:?|sono (?:il signor[ea]?|la signora))\s+[^\s,.;:]+(?:\s+(?:de|di|del|della|la|lo|d')?\s*[^\s,.;:]+)?[\s,]*/gi, "")
      .replace(/\b[Ss]ono\s+(?:di nuovo\s+)?[A-ZÀ-Ý][a-zà-ÿ']+\s+(?:(?:De|Di|Del|Della|La|Lo|D')\s*)?[A-ZÀ-Ý][a-zà-ÿ']+[\s,]*/g, "")
      .replace(/\b(?:(?:vi|le|ti)\s+)?(?:do|affido|conferisco|vorrei dare|volevo dare)\s+(?:l'?\s*|un\s+)?incarico\s+(?:per|di)\s+/gi, "");
    return pulito.split(/[.!?;\n]+|:\s/).map((x) => x.replace(/^\s*(?:e\s+)?(?:buongiorno|buonasera|salve|ciao)\b[\s,!]*/i, "")
      .replace(/^\s*(?:(?:vi|le|ti)\s+(?:do|affido|conferisco|vorrei dare)\s+(?:l'|un\s+)?incarico\s+(?:per|di)\s+|vorrei\s+|volevo\s+|(?:ho|avrei)\s+bisogno\s+di\s+|mi\s+serve\s+)/i, "").trim())
      .filter((x) => x.length > 3 && !RE_PRES.test(x));
  }
  function titoloRiserva(testo) {
    const P = partiRichiesta(testo), ogg = /\b(?:deve|devo|vuole|vorrebbe|dobbiamo|bisogna|serve)\s+(?:fare\s+|realizzare\s+)?(.{4,60}?)(?:[.;]|$)/i.exec(testo);
    let t = P.length ? P.slice(0, 2).join(" – ") : ogg ? ogg[1] : "";
    t = t.replace(/\s+/g, " ").trim(); if (t.length > 70) t = t.slice(0, 70).replace(/\s+\S*$/, "") + "…";
    return t ? t[0].toUpperCase() + t.slice(1) : `Pratica del ${dataB(Date.now())}`;
  }
  // la richiesta del cliente va SUBITO nelle note e nella memoria della pratica (sul telefono): non dipende da nessuna IA
  function ricordaRichiesta(p, testo, ripresa) {
    if (!p || !String(testo || "").trim()) return;
    const quando = new Date().toLocaleDateString("it-IT"), t = String(testo).trim().slice(0, 1500);
    if (!(p.note || "").includes(t)) p.note = ((p.note || "").trim() + `\n${ripresa ? "• Nuova richiesta" : "• Richiesta del cliente"} (${quando}): ${t}`).trim();
    const P = partiRichiesta(testo), sint = (P.join("; ") || t).replace(/\s+/g, " ").slice(0, 200);
    p.fatti = p.fatti || [];
    if (sint && !p.fatti.some((x) => x.t.endsWith(sint))) p.fatti.push({ t: (ripresa ? "Nuova richiesta: " : "Richiesta del cliente: ") + sint, fig: p.fig, d: Date.now(), auto: true });
    p.agg = Date.now(); salvaLista();
  }
  window.ricordaRichiesta = ricordaRichiesta;
  async function accogli(testo, opz = {}) {
    const { c } = estraiDati(testo), cl = trovaCliente(c), ripresa = cl ? trovaPratica(cl, testo) : null;
    A.acc = false; A.imparare = false; A.ptab = "chat"; A.bozza = ""; A.errore = ""; A.filtro = "aperta"; A.accTesto = "";
    let p = ripresa, annuncio, incerto = false;
    if (p) {
      A.aperta = p.id; A.fig = p.fig;
      const M = msgsDi(p.id); M.push({ r: "v", k: "ripreso", t: `Fascicolo ripreso: ${p.titolo.includes(cl.nome) ? p.titolo : cl.nome + " · " + p.titolo}`, d: Date.now() }); put("ass_p_" + p.id, M);
      annuncio = `Bentornato. Riprendo la pratica: ${p.titolo.replace(cl.nome + " – ", "")}.`;
    } else {
      const sm = smista(testo); p = { id: nuovoId(), fig: sm.fig, team: sm.team, titolo: "", titNuova: true, note: "", stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "", imm: {} };
      if (cl) p.cliente = cl.id;
      PR.push(p); salvaLista(); A.aperta = p.id; A.fig = sm.fig;
      incerto = !sm.certo;
      if (cl) { const M = msgsDi(p.id); const n = PR.filter((x) => x.cliente === cl.id).length; M.push({ r: "v", k: "ripreso", t: `Nuova pratica nel fascicolo di ${cl.nome} (${n} in tutto)`, d: Date.now() }); put("ass_p_" + p.id, M); }
      annuncio = `Entra ${(FIGURE.find((x) => x.id === p.fig) || {}).nome}.`;
    }
    annota(p.id, testo);
    if (!ripresa) { const cl2 = cliente(p.cliente); p.titolo = ((cl2 && cl2.nome ? cl2.nome + " – " : "") + titoloRiserva(testo)).trim(); }
    ricordaRichiesta(p, testo, !!ripresa);
    p.agg = Date.now(); salvaLista();
    // v225: parole non riconosciute → sceglie la segreteria con l'IA. Prima la richiesta è già salvata e il cliente è in rubrica (così il nome viene mascherato)
    if (incerto && haIA()) { aggiorna(); const id = await sceltaTecnicoIA(testo, p.id); if (id && id !== p.fig) { p.fig = id; p.team = []; if (A.aperta === p.id) A.fig = id; (p.fatti || []).forEach((x) => { if (x.auto) x.fig = id; }); salvaLista(); annuncio = `Entra ${(FIGURE.find((x) => x.id === id) || {}).nome}.`; } }
    if (opz.voce) ctx.V.conv = true;
    aggiorna(); window.scrollTo(0, 0);
    if (vocAuto()) leggi(annuncio, "annuncio", p.fig);
    const domanda = eDomanda(testo);
    if (domanda && haIA()) {
      // prima la risposta completa alle domande del cliente, poi (se attivo) il colloquio per raccogliere i dati
      invia(testo, { pid: p.id, tieniVoce: true, cliente: true }).then(() => { if (!ripresa && get("ass_coll", true) && puoFig(p.fig, "coll") && A.aperta === p.id) apriColloquio(p.id, p.fig, testo, null, true).then(() => titolaPratica(p.id)); else if (!ripresa) titolaPratica(p.id); });
    } else if (!ripresa && get("ass_coll", true) && puoFig(p.fig, "coll") && haIA()) {
      const M = msgsDi(p.id), um = { r: "u", t: testo, d: Date.now(), att: true }; M.push(um); put("ass_p_" + p.id, M); aggiorna();
      apriColloquio(p.id, p.fig, testo).then((ok) => { if (!ok) { invia(testo, { pid: p.id, tieniVoce: true, uD: um.d }); } else { delete um.att; put("ass_p_" + p.id, M); titolaPratica(p.id); } });
    } else invia(testo, { pid: p.id, tieniVoce: true, cliente: domanda });
  }
  const nuovoClienteVoce = (testo) => accogli(testo, { voce: true });
  async function riascolta(pid) {
    if (!ctx.V.conv || A.aperta !== pid || A.attesa) return;
    for (let k = 0; k < 600 && parlando(); k++) await new Promise((r) => setTimeout(r, 500));
    if (!ctx.V.conv || A.aperta !== pid || A.attesa || ctx.V.rec) return;
    detta("ass-in", (x) => { if (/\b(fine|chiudi(amo)?|termina) (la )?riunione\b|\babbiamo finito\b/i.test(x)) chiudiRiunione(); else invia(x); });
  }
  async function chiudiRiunione() {
    const pid = A.aperta, p = pratica(pid); ctx.V.conv = false; if (ctx.V.rec) ctx.V.rec.stop(); if (!p) return;
    if (p.coll) { p.coll.attiva = false; p.coll.coda = []; salvaLista(); }
    await invia(`Fine della riunione. Redigi il VERBALE come un verbalizzante attento, senza perdere nulla di quanto detto: 1) dati e fatti dichiarati dal cliente (usa i segnaposto per i dati personali e dell'immobile), 2) cosa chiede il cliente e obiettivi, 3) decisioni prese e soluzione scelta (procedura, norma, tecnica più adatta, enti coinvolti: catasto, Agenzia delle Entrate, Comune, Genio Civile…), 4) per OGNI professionista che ha partecipato: la sua checklist di cosa fare e cosa deve preparare per il collega dell'altra stanza, 5) documenti da chiedere al cliente, 6) dati ancora mancanti. In fondo una riga per ogni compito, esattamente così: COMPITO: <id del professionista> | <cosa fare> | <entro quando>`, { fig: p.fig, nascondi: true, intervento: "verbale della riunione", quadro: true, verbale: true });
    if (vocAuto()) leggi("Riunione chiusa. Il verbale e le checklist di ognuno sono nella pratica.", "chiusura");
  }

  // ---------- 📂 FALDONE CHE SI LEGGE DA SOLO (v203): ogni documento caricato viene letto sul telefono (niente esce),
  // messo nella cartella giusta in base a cosa c'è scritto, e le date con «scadenza / entro / valido fino» diventano compiti,
  // con la riga del documento come prova. Un documento alla volta, ogni 2 minuti, solo con l'app aperta.
  const CAT_TESTO = [["Catasto", /visura (catastale|per immobile|per soggetto)|planimetria catastale|ufficio provinciale.{0,20}territorio|categoria\s+[A-F]\/\d|rendita catastale/i],
    ["Titoli edilizi e urbanistica", /permesso di costruire|segnalazione certificata|\bS\.?C\.?I\.?A\b|\bC\.?I\.?L\.?A\b|certificato di destinazione urbanistica|agibilit|condono|sanatoria/i],
    ["Identità e deleghe", /carta d.identit|repubblica italiana.{0,40}(identit|patente)|codice fiscale.{0,30}tessera|delega|procura speciale/i],
    ["Contratti e atti", /\bnotaio\b|compravendita|contratto di (locazione|appalto|comodato)|preliminare di vendita|repertorio n/i],
    ["Certificazioni e impianti", /attestato di prestazione energetica|dichiarazione di conformit|D\.?M\.? 37\/2008|libretto di impianto|certificato di prevenzione incendi/i],
    ["Corrispondenza ed enti", /\bprot(ocollo)?\.? ?n|posta elettronica certificata|si comunica|oggetto:|preavviso di rigetto|richiesta di integrazione/i]];
  const RE_DATA = /\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})\b/g, RE_SCAD = /scad|entro\b|valid[oa] fino|fino al|termine|rinnov|decadenz|da presentare|da integrare|giorni dalla/i;
  function analizzaTesto(d, testo) {
    const out = { cat: null, date: [] };
    if (!d.cat || ["Altro", "Foto e sopralluogo", "Da software"].includes(catDa(d))) { const c = CAT_TESTO.find(([, re]) => re.test(testo)); if (c) out.cat = c[0]; }
    const oggi = ymd(new Date());
    testo.split("\n").map((r) => r.replace(/\s+/g, " ").trim()).filter((r) => RE_SCAD.test(r)).forEach((r) => { let m; RE_DATA.lastIndex = 0;
      while ((m = RE_DATA.exec(r))) { const dd = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; if (dd >= oggi && dd < "2100" && !out.date.some((x) => x.d === dd)) out.date.push({ d: dd, riga: r.slice(0, 200) }); } });
    return out;
  }
  async function leggiFaldoneUno() {
    if (A.faldLegge || !window.ATTREZZI_S || !window.ATTREZZI_S.testoDi || get("ass_fald_auto", "si") !== "si") return;
    A.faldLegge = true;
    try {
      for (const p of PR.filter((x) => x.stato === "aperta")) {
        const D = (await docsDi(p.id).catch(() => [])) || [];
        const d = D.find((x) => !x.letto && x.blob && x.size < 15e6 && (/pdf/.test(x.mime || "") || (/^image\//.test(x.mime || "") && !x.priv && catDa(x) !== "Foto e sopralluogo")));
        if (!d) continue;
        let testo = ""; try { testo = d.testo || await window.ATTREZZI_S.testoDi(d.blob, d.mime); } catch (e) { testo = ""; }
        const an = analizzaTesto(d, testo || "");
        d.letto = Date.now(); if (testo && !d.testo) d.testo = testo.slice(0, 20000); if (an.cat) { d.cat = an.cat; d.catAuto = true; }
        await addDoc(d);
        if (an.date.length) {
          p.compiti = p.compiti || [];
          an.date.slice(0, 3).forEach((x) => { if (!p.compiti.some((c) => c.d === x.d && c.da === d.id)) p.compiti.push({ t: `Scadenza da «${d.nome}»: ${x.riga.slice(0, 120)}`, d: x.d, da: d.id, prova: x.riga, auto: true }); });
          (p.fatti = p.fatti || []).push({ t: `Letto «${d.nome}»: ${an.date.length} date di scadenza messe nei compiti`, fig: p.fig, d: Date.now() }); salvaLista();
        }
        if (A.docs[p.id]) await caricaDocs(p.id);
        break; // uno alla volta
      }
    } catch (e) { problema("Lettura automatica del Faldone", e); } finally { A.faldLegge = false; }
  }
  setTimeout(() => { if (!window.Leggera()) leggiFaldoneUno(); }, 45000); setInterval(() => { if (!document.hidden && !window.Leggera()) leggiFaldoneUno(); }, 120000);
  window._leggiFaldone = leggiFaldoneUno;
  return { vaiUltimo, pillLibere, barraMsg, aggiornaBarra, detta, estraiDati, annota, maschera, giaImparata, competenze, richiestaClaude, appreseDi, archiviaImp, rimettiImp, studiaTutto, renderImparare, ingressoAuto, quandoLibero, mostraIngresso, rispondiIngresso, nomeFig, sintesiCaso, apriColloquio, intervistaModello, rispostaColloquio, normN, ISTR_CLIENTE, titolaPratica, finoStrati, stratiPratica, cercaStoria, ricordaRichiesta, accogli, nuovoClienteVoce, chiudiRiunione, leggiFaldoneUno };
};
