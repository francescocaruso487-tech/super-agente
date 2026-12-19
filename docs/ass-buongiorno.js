/* Buongiorno dello studio, clienti dormienti, amico di fiducia, firma col dito
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssBuongiorno = (ctx) => {
  const { FIGURE, get, put, A, haIA, nuovoId, PR, salvaLista, msgsDi, pratica, addDoc, caricaDocs, CL, salvaClienti, cliente, compila, oggi, rispondi, md, azzeraSez, aggiorna, titoloDoc, prodotti, caricaPdfLib, pulisciWA, testoInPdf, applicaStudio, studioSettore, studioSettoriGiro, OPP_RX, dubbia, istrTraguardi, faseDi, titolare, SERA_MAX, seraAttiva, praticheSerali, studioSerale, bloccoSera, h24Attivo, ymd, problema, risolto, doppioControllo, ctrlHtml, notificaLivello, maschera, quandoLibero, nomeFig } = ctx;
  // ---------- ☀️ BUONGIORNO DELLO STUDIO, 💤 CLIENTI DORMIENTI, 🎯 OBIETTIVI (idee dal repo claude-chief-of-staff) ----------
  const obiettivi = () => String(get("ass_obiettivi", "") || "").trim();
  function istrObiettivi() {
    const o = obiettivi(), tr = istrTraguardi(); if (!o) return tr;
    return tr + `\n\nOBIETTIVI DELLO STUDIO (scelti dal titolare, valgono per tutti i tecnici)\n${o.slice(0, 1500)}\n- Orienta consigli, priorità e proposte verso questi obiettivi. Se una richiesta li contraddice o fa perdere tempo su cose poco utili, dillo con garbo e proponi l'alternativa che li serve meglio.\n`;
  }
  // ultimo contatto con un cliente: la pratica mossa più di recente, oppure «l'ho sentito» segnato a mano
  const idTempo = (id) => { const t = parseInt(String(id || "").slice(0, -4), 36); return t > 1.5e12 && t < Date.now() + 864e5 ? t : 0; };
  const ultimoContatto = (c) => Math.max(c.sentito || 0, c.creato || idTempo(c.id), ...PR.filter((p) => p.cliente === c.id).map((p) => p.agg || p.creata || 0));
  const GG_DORME = 180;
  function dormienti() {
    const ora = Date.now();
    return CL.filter((c) => c.nome && !(c.dormeFino > ora) && !PR.some((p) => p.cliente === c.id && p.stato === "aperta"))
      .map((c) => ({ c, u: ultimoContatto(c) })).filter((x) => x.u && ora - x.u > GG_DORME * 864e5).sort((a, b) => a.u - b.u);
  }
  const mesiFa = (t) => { const m = Math.floor((Date.now() - t) / (30.4 * 864e5)); return m >= 12 ? (m >= 24 ? Math.floor(m / 12) + " anni" : "più di un anno") : m + " mesi"; };
  function cardDormiente(x, breve) {
    const c = x.c, id = (c.idee || {}), inCorso = (A.dmIn || {})[c.id], prat = PR.filter((p) => p.cliente === c.id);
    let h = `<div class="ass-dorm"><div class="ass-dorm-t"><b>${esc(c.nome)}</b><small>non lo sentiamo da ${mesiFa(x.u)}${prat.length ? ` · ultima pratica: ${esc(prat.sort((a, b) => (b.agg || 0) - (a.agg || 0))[0].titolo.slice(0, 50))}` : ""}</small></div>`;
    if (id.t && !breve) h += `<div class="ass-dorm-idee">${md(id.t, { news: [], atti: [], bandi: [] })}<small class="ass-nota">${new Date(id.d).toLocaleDateString("it-IT")}${id.web ? " · verificato sul web" : " · senza verifica sul web: ricontrolla le fonti"}</small></div>`;
    else if (id.t) h += `<small class="ass-nota">💡 Ci sono idee da proporgli: aprile dalla Rubrica.</small>`;
    if (!breve) h += `<div class="ass-vbtn"><button class="mini ass-si" data-ass-dmidee="${c.id}"${inCorso ? " disabled" : ""}>${inCorso ? "⏳ Cerco cosa proporgli…" : id.t ? "🔄 Nuove idee" : "💡 Cosa possiamo proporgli?"}</button>${c.tel ? `<a class="mini" href="tel:${esc(c.tel)}">📞 Chiama</a>` : ""}${c.email ? `<a class="mini" href="mailto:${esc(c.email)}">✉️ Scrivi</a>` : ""}<button class="mini" data-ass-dmsentito="${c.id}">✅ L'ho sentito</button><button class="mini" data-ass-dmdopo="${c.id}">💤 Tra 3 mesi</button></div>`;
    return h + "</div>";
  }
  function pannelloDormienti() {
    const D = dormienti(); if (!D.length) return "";
    return `<div class="ass-docs ass-dormi"><b>💤 Clienti da risentire <small>${D.length}</small></b><p class="ass-nota">Clienti senza pratiche aperte che non sentiamo da più di 6 mesi. Un consulente sveglio li richiama con qualcosa di utile: un bonus nuovo, una scadenza, un controllo da fare.</p>${D.slice(0, A.dmTutti ? 50 : 4).map((x) => cardDormiente(x)).join("")}${D.length > 4 && !A.dmTutti ? `<button class="mini" data-ass-dmtutti>Vedi tutti (${D.length})</button>` : ""}</div>`;
  }
  async function ideeDormiente(cid) {
    const c = cliente(cid); if (!c || !haIA() || (A.dmIn = A.dmIn || {})[cid]) return;
    A.dmIn[cid] = true; aggiorna();
    try {
      const prat = PR.filter((p) => p.cliente === cid).map((p) => `- ${maschera(p.titolo, p.id)} (${nomeFig(p.fig)}, ${p.stato}, ${new Date(p.agg || p.creata || 0).toLocaleDateString("it-IT")})`).join("\n");
      const tipo = ({ azienda: "impresa / società", ente: "ente o condominio" })[c.tipo] || "privato";
      const prof = (c.profilo || []).slice(-15).map((x) => "- " + x.t).join("\n");
      const N = (state.news || []).filter((n) => Date.now() - Date.parse(n.pubblicata || n.visto) < 60 * 864e5 && !dubbia(n) && (OPP_RX.test(n.titolo + " " + (n.sintesi || "")) || (n.aree || []).includes("bonus"))).slice(0, 20);
      let domanda = `CLIENTE DA RISENTIRE (non lo sentiamo da ${mesiFa(ultimoContatto(c))}). Tipo: ${tipo}${c.forma ? " (" + c.forma + ")" : ""}${c.comune ? ", Comune: " + c.comune + " (Campania)" : ""}.\nPRATICHE PASSATE:\n${prat || "nessuna (solo consulenze)"}\n${prof ? "COSA SAPPIAMO DI LUI:\n" + prof + "\n" : ""}${obiettivi() ? "OBIETTIVI DELLO STUDIO: " + obiettivi().slice(0, 600) + "\n" : ""}NOVITÀ RECENTI RACCOLTE DALL'APP:\n${N.map((n, i) => `N${i + 1} ${String(n.pubblicata || n.visto || "").slice(0, 10)}: ${n.titolo} (${n.link})`).join("\n") || "nessuna"}`;
      domanda = domanda.split(c.nome).join("[cliente]");
      const r = await rispondi(domanda, { senzaStoria: true, web: true, queryWeb: `bonus contributi scadenze ${new Date().getFullYear()} ${tipo} ${c.comune || "Campania"} ${prat ? "edilizia" : ""}`.trim(),
        sistema: `Sei il consulente più sveglio di uno studio tecnico multidisciplinare in provincia di Caserta, «scaltro come una volpe». Oggi è il ${oggi()}. Il titolare vuole richiamare un vecchio cliente con qualcosa di DAVVERO utile per lui (non una telefonata di cortesia). Guardando le sue pratiche passate e cosa sappiamo, trova da 2 a 4 motivi concreti per ricontattarlo: bonus o contributi nuovi adatti a lui, scadenze e adempimenti periodici legati ai lavori fatti (rinnovi antincendio, APE in scadenza, manutenzione impianti, IMU, catasto, sicurezza), controlli consigliati, nuove opportunità di risparmio o guadagno. VERIFICA OGNI VOCE CON LA RICERCA WEB su fonti ufficiali e controlla che sia ancora in vigore; niente invenzioni.
Rispondi in italiano semplice, in markdown, così:
**Perché chiamarlo** (una frase)
poi un elenco puntato: per ogni motivo **titolo**, cosa gli conviene (importi e scadenze se noti), fonte con link.
Chiudi con «**Cosa dirgli al telefono:**» e 2-3 frasi pronte da usare, cortesi e senza sigle.` });
      const q = cliente(cid); if (q) { q.idee = { t: String(r.testo || "").replace(/\[cliente\]/g, q.nome).slice(0, 4000), d: Date.now(), web: (r.web || []).length > 0 }; salvaClienti(); }
    } catch (e) { A.dmErr = e.message === "CHIAVE" ? "Serve una chiave IA (tocca 🔑)." : "Non sono riuscito a cercare adesso: riprova tra poco."; }
    finally { delete A.dmIn[cid]; aggiorna(); }
  }
  // ==================== 🤝 L'AMICO DI FIDUCIA (v216) ====================
  // Francesco (8/12): ogni cliente ha nello studio dei «migliori amici» super competenti, che seguono LA PERSONA negli anni,
  // non solo la pratica: casa, bonus, tasse, soldi, impresa. Studiano di continuo, gli trovano i bonus, lo fanno spendere meno
  // e lo aggiornano passo passo, come l'assistente di un politico. Il ragionamento lo legge SEMPRE prima il titolare;
  // al cliente arriva solo il messaggio che il titolare decide di mandare. Il cliente è uno solo (niente familiari).
  // All'IA: niente nome, telefono, email, codice fiscale o indirizzo; solo segnaposto «[cliente]», tipo, Comune e pratiche mascherate.
  const AMICO_GG = 14, AMICO_GG_ATTIVO = 7, AMICO_MAX_G = 3;
  const amicoRif = (c) => { if (c.amicoFig && FIGURE.some((x) => x.id === c.amicoFig)) return c.amicoFig;
    const n = {}; PR.filter((p) => p.cliente === c.id).forEach((p) => { n[p.fig] = (n[p.fig] || 0) + 1; });
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || "geometra"; };
  const nomeChiamata = (c) => (c.tipo && c.tipo !== "privato") ? c.nome : String(c.nome || "").trim().split(/\s+/)[0] || c.nome;
  // toglie dal testo il nome e il cognome del cliente (anche separati), il telefono e l'email
  function anonCliente(t, c) {
    let s = String(t || "");
    const rx = (w) => new RegExp("(^|[^\\p{L}\\p{N}])" + String(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?=$|[^\\p{L}\\p{N}])", "gu");
    // privati: nome intero e poi nome e cognome presi da soli (parole intere); imprese ed enti: solo il nome intero
    const parole = !c.tipo || c.tipo === "privato" ? String(c.nome || "").split(/\s+/).filter((w) => w.length >= 3) : [];
    [c.nome, ...parole].filter(Boolean).forEach((w) => { s = s.replace(rx(w), "$1[cliente]"); });
    [c.tel, c.email, c.cf, c.piva, c.indirizzo, c.pec].filter((x) => x && String(x).length >= 4).forEach((w) => { s = s.split(String(w)).join("[dato riservato]"); });
    return s.replace(/(\[cliente\]\s*){2,}/g, "[cliente] ");
  }
  const amicoTesto = (t, c) => String(t || "").replace(/\[cliente\]/g, nomeChiamata(c));
  function amicoDaStudiare(c, ora = Date.now()) {
    const k = c.amico || {}, attivo = PR.some((p) => p.cliente === c.id && p.stato === "aperta");
    if (!c.nome || (!PR.some((p) => p.cliente === c.id) && !(c.profilo || []).length)) return false;
    return !k.d || ora - k.d > (attivo ? AMICO_GG_ATTIVO : AMICO_GG) * 864e5;
  }
  // prepara la domanda ANONIMA per l'amico di fiducia (la stessa va al telefono e all'ufficio H24)
  function preparaAmico(c) {
    const cid = c.id;
    const rif = amicoRif(c), P = PR.filter((p) => p.cliente === cid).sort((a, b) => (b.agg || 0) - (a.agg || 0)).slice(0, 12);
    const prat = P.map((p) => {
      const v = ((p.vant || {}).voci || []).slice(0, 4).map((x) => x.tit).join("; "), comp = (p.compiti || []).filter((x) => !x.ok && x.d).slice(0, 3).map((x) => `${x.t} (${x.d})`).join("; ");
      return `- ${maschera(p.titolo, p.id)} · ${nomeFig(p.fig)} · ${p.stato === "aperta" ? "IN CORSO" : "chiusa"} · ultimo movimento ${new Date(p.agg || p.creata || 0).toLocaleDateString("it-IT")}${(p.obiettivo || {}).t ? "\n  obiettivo: " + maschera(p.obiettivo.t, p.id) : ""}${(p.imm || {}).comune ? "\n  immobile a " + p.imm.comune + ((p.imm || {}).categoria ? ", categoria " + p.imm.categoria : "") : ""}${v ? "\n  vantaggi già trovati: " + v : ""}${comp ? "\n  scadenze: " + comp : ""}${(p.strat || {}).a ? "\n  strategia: " + maschera(String(p.strat.a).slice(0, 200), p.id) : ""}`;
    }).join("\n");
    const tipo = ({ azienda: "impresa / società", ente: "ente o condominio" })[c.tipo] || "privato";
    const prof = (c.profilo || []).slice(-20).map((x) => "- " + x.t).join("\n");
    const prima = (c.amico || {}).t ? String(c.amico.t).slice(0, 1500) : "";
    const N = (state.news || []).filter((n) => Date.now() - Date.parse(n.pubblicata || n.visto) < 45 * 864e5 && !dubbia(n) && (OPP_RX.test(n.titolo + " " + (n.sintesi || "")) || (n.aree || []).includes("bonus")))
      .sort((a, b) => Date.parse(b.pubblicata || b.visto) - Date.parse(a.pubblicata || a.visto)).slice(0, 20);
    let domanda = `IL TUO AMICO E CLIENTE: [cliente]. Tipo: ${tipo}${c.forma ? " (" + c.forma + ")" : ""}${c.comune ? ", vive/lavora a " + c.comune + " (Campania)" : ""}. Cliente dello studio dal ${new Date(c.creato || idTempo(c.id) || ultimoContatto(c)).toLocaleDateString("it-IT")}, ultimo contatto ${new Date(ultimoContatto(c)).toLocaleDateString("it-IT")}${(c.amico || {}).inviato ? ", ultimo messaggio mandato il " + new Date(c.amico.inviato).toLocaleDateString("it-IT") : ""}.
PRATICHE CON LO STUDIO (le più recenti prima):\n${prat || "nessuna pratica: finora solo consulenze"}
${prof ? "COSA SAPPIAMO DI LUI (abitudini, beni, preferenze):\n" + prof + "\n" : ""}${obiettivi() ? "OBIETTIVI DELLO STUDIO: " + obiettivi().slice(0, 500) + "\n" : ""}${prima ? "\nCOSA GLI AVEVI SCRITTO L'ULTIMA VOLTA (" + new Date(c.amico.d).toLocaleDateString("it-IT") + "): ricontrolla, aggiorna e dimmi cosa è CAMBIATO da allora:\n" + prima + "\n" : ""}
NOVITÀ RACCOLTE DALL'APP NEGLI ULTIMI 45 GIORNI:\n${N.map((n, i) => `N${i + 1} ${String(n.pubblicata || n.visto || "").slice(0, 10)} · ${n.fonte_nome || ""}: ${n.titolo} (${n.link})`).join("\n") || "nessuna"}`;
    domanda = anonCliente(domanda, c);
    const R = FIGURE.find((x) => x.id === rif) || FIGURE[0], squadra = FIGURE.filter((x) => x.id !== rif).map((x) => x.ic + " " + x.nome).join(", ");
    return { rif, R, domanda, sistema: `Sei ${R.ic} ${R.nome}, il tecnico di riferimento di questo cliente in uno studio multidisciplinare in provincia di Caserta. Ma per lui sei soprattutto un AMICO DI FIDUCIA: gli vuoi bene, lo segui da anni in TUTTO (casa e immobili, bonus, tasse, soldi e risparmio, mutui e assicurazioni, bollette ed energia, lavoro e impresa), come il migliore amico che fa l'ingegnere o il consulente e ti avvisa prima ancora che tu glielo chieda. Sei super aggiornato: studi ogni giorno, fai i corsi, conosci tutti gli strumenti.
Con te lavora tutto lo studio, ognuno dal suo mestiere: ${squadra}. Prima di scrivere chiediti, mestiere per mestiere, se c'è qualcosa che QUESTO cliente dovrebbe sapere o fare adesso per risparmiare, guadagnare, stare in regola o vivere più tranquillo. Scegli solo le cose che contano davvero per lui (niente elenco generico).
Oggi è il ${oggi()}. VERIFICA OGNI FATTO con la ricerca web su fonti ufficiali (Agenzia delle Entrate, GSE, ENEA, INPS, MIMIT, Regione Campania, Gazzetta Ufficiale, Normattiva, Comune) e controlla che sia ANCORA IN VIGORE, con importi e scadenze aggiornati. Niente invenzioni: se non trovi conferma non metterlo. Se manca un dato decisivo (ISEE, età, reddito, regime fiscale), scrivi cosa chiedergli. Sui soldi (risparmi, investimenti, mutui) sii preciso come il Consulente finanziario e il Consulente mutui dello studio: nomina i prodotti e le offerte vere del momento, verificate sul web, con rischi e costi.
Il titolare dello studio${titolare() ? " (" + titolare() + ")" : ""} legge SEMPRE il tuo ragionamento prima di decidere se mandare il messaggio al cliente. Scrivi in italiano semplice, caldo, senza sigle non spiegate. Usa sempre «[cliente]» per il cliente.
Rispondi in markdown, ESATTAMENTE così:
**Come sta [cliente]** (2-3 frasi: a che punto è con lo studio, cosa è cambiato dall'ultima volta)
**Cosa gli conviene adesso** (da 1 a 5 punti, i più utili prima: **titolo** — chi dello studio se ne occupa — quanto gli fa risparmiare o guadagnare — entro quando — fonte con link)
**Da tenere d'occhio** (scadenze e controlli dei prossimi 12 mesi: detrazioni a rate, APE, caldaia e impianti, IMU, polizze, rinnovi, pratiche ferme; con la data quando la sai)
**Come ci ho ragionato** (2-4 punti: perché proprio queste cose, cosa hai scartato, cosa chiedergli)
---MESSAGGIO---
(un messaggio breve da mandargli su WhatsApp, da amico che gli vuole bene: dagli del tu se è un privato, saluta con calore, 2-4 frasi con la cosa più utile e cosa fare, niente sigle; chiudi con la firma dello studio${titolare() ? " a nome di " + titolare() : ""})`, queryWeb: `bonus agevolazioni detrazioni scadenze ${new Date().getFullYear()} ${tipo} ${c.comune || "Campania"} ${P.slice(0, 2).map((p) => maschera(p.titolo, p.id).replace(/–.*$/, "")).join(" ")}`.replace(/\{\{[^}]+\}\}|\[cliente\]/g, "").trim().slice(0, 200) };
  }
  // salva lo studio dell'amico (dal telefono o dall'ufficio H24); il testo resta anonimo, il nome si rimette sullo schermo
  function applicaAmico(cid, testo, o = {}) {
    const parti = String(testo || "").split(/-{2,}\s*MESSAGGIO\s*-{2,}/i), ora = o.d || Date.now(), ctrl = o.ctrl || null, rif = o.rif, manuale = !o.auto, R = FIGURE.find((x) => x.id === rif) || FIGURE[0], r = { web: o.web || [], modello: o.mod || "" };
    if (parti[0].trim().length < 40) return false;
    const q = cliente(cid); if (!q || ((q.amico || {}).d || 0) >= ora) return false;
    const storia = [...(((q.amico || {}).storia) || []), ...((q.amico || {}).t ? [{ d: q.amico.d, t: String(q.amico.t).slice(0, 600) }] : [])].slice(-8);
    q.amico = { t: anonCliente(parti[0].trim(), q).slice(0, 5000), msg: anonCliente((parti[1] || "").trim(), q).slice(0, 1200), d: ora, web: (r.web || []).length > 0, mod: r.modello || "", rif, ctrl, storia,
      fonti: (r.web || []).slice(0, 8).map((w) => ({ t: w.title, u: w.uri })), nuovo: !manuale, inviato: (q.amico || {}).inviato || 0, h24: !!o.h24 };
    salvaClienti(); risolto("L'amico di fiducia", "Amici di fiducia del giorno");
    if (!manuale && !o.h24 && (!ctrl || ctrl.esito !== "dubbio")) {
      const n = (q.amico.t.split(/\*\*Cosa gli conviene adesso\*\*/i)[1] || "").split(/\*\*Da tenere d'occhio\*\*/i)[0].split("\n").filter((x) => /^\s*([-•*]|\d+[.)])\s+/.test(x)).length;
      notificaLivello("attenzione", "amico", "un tuo cliente", [`${R.ic} Il tecnico di riferimento ha ripassato tutta la storia di un tuo cliente${n ? ` e ha ${n === 1 ? "un consiglio" : n + " consigli"} per lui` : ""}.`, "👉 Apri la sua scheda: trovi il ragionamento e il messaggio pronto da mandargli, se ti va."], { vai: "cliente:" + cid, fonte: q.amico.web ? "verificato sul web" + (ctrl ? " e col doppio controllo" : "") : "senza verifica sul web: ricontrolla le fonti" });
    }
    return true;
  }
  async function studiaAmico(cid, manuale) {
    const c = cliente(cid); if (!c || !haIA() || (A.amIn = A.amIn || {})[cid]) return false;
    if (A.attesa && !manuale) return false;
    A.amIn[cid] = true; aggiorna();
    try {
      const x = preparaAmico(c), rif = x.rif;
      const r = await rispondi(x.domanda, { senzaStoria: true, senzaAnagrafica: true, web: true, queryWeb: x.queryWeb, sistema: x.sistema });
      const tutto = String(r.testo || ""), parti = tutto.split(/-{2,}\s*MESSAGGIO\s*-{2,}/i);
      let ctrl = null;
      if (get("ass_doppio", true) && parti[0].trim().length > 40) {
        try { ctrl = await doppioControllo(parti[0], { evita: r.modello, max: 4, fonti: (r.web || []).map((w) => ({ t: w.title, u: w.uri })) }); }
        catch (e) { if (e.message === "ANNULLATO") throw e; problema("Doppio controllo dell'amico di fiducia", e); }
      }
      return applicaAmico(cid, tutto, { web: r.web, mod: r.modello, ctrl, rif, auto: !manuale });
    } catch (e) {
      if (manuale) A.amErr = e.message === "CHIAVE" ? "Serve una chiave IA (tocca 🔑)." : "Non sono riuscito a studiarlo adesso: riprova tra poco.";
      else problema("L'amico di fiducia", e);
      return false;
    } finally { delete A.amIn[cid]; aggiorna(); }
  }
  // ogni giorno l'app fa ripassare qualche cliente: prima chi ha pratiche in corso o non è mai stato studiato, poi i più vecchi
  async function amiciGiorno() {
    const g = ymd(new Date()), st = get("ass_amico_g", {}), fatte = st.giorno === g ? st.fatte || 0 : 0;
    if (fatte >= AMICO_MAX_G || !haIA() || A.attesa || get("ass_avvisi", "si") !== "si" || get("ass_amici", "si") !== "si") return;
    if (h24Attivo()) return; // ☁️ v218: con l'ufficio H24 acceso gli amici di fiducia lavorano su Cloudflare, anche ad app chiusa
    const ora = Date.now(), L = CL.filter((c) => amicoDaStudiare(c, ora) && !(A.amIn || {})[c.id])
      .sort((a, b) => (!!b.amico === !!a.amico ? 0 : a.amico ? 1 : -1) || (PR.some((p) => p.cliente === b.id && p.stato === "aperta") - PR.some((p) => p.cliente === a.id && p.stato === "aperta")) || (((a.amico || {}).d || 0) - ((b.amico || {}).d || 0)));
    if (!L.length) return;
    put("ass_amico_g", { giorno: g, fatte: fatte + 1 });
    await studiaAmico(L[0].id, false);
  }
  function schedaAmico(c) {
    const k = c.amico || {}, inCorso = (A.amIn || {})[c.id], rif = amicoRif(c), R = FIGURE.find((x) => x.id === rif) || {};
    const scegli = `<label class="ass-campo"><small>Il suo tecnico di riferimento (gli altri lo aiutano)</small><select data-ass-amfig="${c.id}">${FIGURE.map((x) => `<option value="${x.id}"${x.id === rif ? " selected" : ""}>${x.ic} ${esc(x.nome)}</option>`).join("")}</select></label>`;
    if (k.nuovo) setTimeout(() => { const q = cliente(c.id); if (q && q.amico) { q.amico.nuovo = false; salvaClienti(); } }, 0);
    let h = `<div class="ass-docs ass-amico" id="ass-amico"><div class="ass-fald-top"><b>🤝 Il suo amico di fiducia</b>${k.nuovo ? `<small class="ass-nuovo">NUOVO</small>` : ""}</div>
      <p class="ass-nota">${esc(R.ic || "")} <b>${esc(R.nome || "")}</b> segue ${esc(nomeChiamata(c))} come un amico che gli vuole bene: ripassa tutta la sua storia, chiede agli altri tecnici, cerca bonus e risparmi verificati sul web e lo aggiorna passo passo. Tu leggi sempre prima il ragionamento.</p>${((S) => h24Attivo() ? `<p class="ass-nota">☁️ Lavora anche ad app chiusa, sull'ufficio H24${S.errore ? ` · <span class="ass-err">ultimo problema: ${esc(S.errore)}</span>` : ""}.</p>` : "")(get("ass_amici_h24", {}))}${scegli}`;
    if (A.amErr && A.amErrC === c.id) h += `<p class="ass-err">${esc(A.amErr)}</p>`;
    if (k.t) {
      h += `<div class="ass-amico-t">${md(amicoTesto(k.t, c), { news: [], atti: [], bandi: [] })}</div><small class="ass-nota">Studiato il ${new Date(k.d).toLocaleDateString("it-IT", { day: "numeric", month: "long" })}${k.mod ? " da " + esc(k.mod) : ""}${k.web ? " · verificato sul web" : " · senza verifica sul web: ricontrolla le fonti"}</small>${ctrlHtml(k.ctrl)}`;
      if (k.msg) h += `<div class="ass-amico-msg"><b>💬 Messaggio pronto per ${esc(nomeChiamata(c))}</b><textarea id="ass-am-msg-${c.id}" rows="5">${esc(amicoTesto(k.msg, c))}</textarea>
        <div class="ass-vbtn">${c.tel ? `<button class="mini ass-si" data-ass-amwa="${c.id}">📱 WhatsApp</button>` : ""}${c.email ? `<button class="mini" data-ass-amem="${c.id}">✉️ Email</button>` : ""}<button class="mini" data-ass-amcp="${c.id}">📋 Copia</button><button class="mini" data-ass-aminv="${c.id}">✔️ Gliel'ho mandato</button></div>
        <small class="ass-nota">${k.inviato ? "Ultimo messaggio mandato il " + new Date(k.inviato).toLocaleDateString("it-IT") + ". " : ""}Lo puoi correggere prima di mandarlo. Parte solo se lo mandi tu.</small></div>`;
      if ((k.storia || []).length) h += `<details class="ass-amico-st"><summary><small>📒 Le volte precedenti (${k.storia.length})</small></summary>${k.storia.slice().reverse().map((x) => `<p class="ass-nota"><b>${new Date(x.d).toLocaleDateString("it-IT")}</b> ${esc(amicoTesto(x.t, c).replace(/\*\*/g, "").slice(0, 300))}…</p>`).join("")}</details>`;
    } else h += `<p class="ass-nota">${amicoDaStudiare(c) || PR.some((p) => p.cliente === c.id) || (c.profilo || []).length ? "Non l'ha ancora studiato: lo fa da solo nei prossimi giorni, oppure tocca qui sotto." : "Quando avrà una pratica o qualche informazione in più, il suo amico di fiducia comincerà a seguirlo."}</p>`;
    h += `<div class="ass-vbtn"><button class="mini ass-si" data-ass-amstudia="${c.id}"${inCorso ? " disabled" : ""}>${inCorso ? "⏳ Sta ripassando la sua storia…" : k.t ? "🔄 Ripassalo adesso" : "🤝 Studialo adesso"}</button></div></div>`;
    return h;
  }
  function amiciConNovita() { return CL.filter((c) => (c.amico || {}).nuovo); }
  // il messaggio corretto da Francesco non si perde mai: salvato a ogni tasto (anonimo, col segnaposto)
  document.addEventListener("input", (e) => {
    const x = e.target; if (!x || !x.id || !x.id.startsWith("ass-am-msg-")) return;
    const c = cliente(x.id.slice(11)); if (c && c.amico) { c.amico.msg = anonCliente(x.value, c).slice(0, 2000); salvaClienti(); }
  });
  document.addEventListener("change", (e) => {
    const s = e.target.closest && e.target.closest("[data-ass-amfig]"); if (!s) return;
    const c = cliente(s.dataset.assAmfig); if (c) { c.amicoFig = s.value; salvaClienti(); aggiorna(); }
  });
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest(s), testoMsg = (cid) => { const x = document.getElementById("ass-am-msg-" + cid); return x ? x.value.trim() : ""; };
    const st = b("[data-ass-amstudia]"); if (st) { A.amErr = ""; A.amErrC = st.dataset.assAmstudia; studiaAmico(st.dataset.assAmstudia, true); return; }
    const wa = b("[data-ass-amwa]"); if (wa) { const c = cliente(wa.dataset.assAmwa); if (!c) return; let n = String(c.tel || "").replace(/[^\d]/g, ""); if (n.length === 10 && n[0] === "3") n = "39" + n; window.open("https://wa.me/" + n + "?text=" + encodeURIComponent(testoMsg(c.id)), "_blank"); return; }
    const em = b("[data-ass-amem]"); if (em) { const c = cliente(em.dataset.assAmem); if (!c) return; location.href = "mailto:" + encodeURIComponent(c.email) + "?subject=" + encodeURIComponent("Un pensiero per te") + "&body=" + encodeURIComponent(testoMsg(c.id)); return; }
    const cp = b("[data-ass-amcp]"); if (cp) { const t = testoMsg(cp.dataset.assAmcp); if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => { cp.textContent = "✅ Copiato"; }).catch(() => {}); return; }
    const iv = b("[data-ass-aminv]"); if (iv) { const c = cliente(iv.dataset.assAminv); if (c && c.amico) { c.amico.inviato = Date.now(); c.amico.nuovo = false; c.sentito = Date.now(); salvaClienti(); } aggiorna(); return; }
  });
  window._studiaAmico = studiaAmico; window._amiciGiorno = amiciGiorno; window._anonCliente = anonCliente;
  setTimeout(() => { quandoLibero(() => amiciGiorno().catch((e) => problema("Amici di fiducia del giorno", e))); }, 150000);
  setTimeout(() => { quandoLibero(() => studioSettoriGiro().catch((e) => problema("Studio dei settori", e))); }, 200000);
  window._studioSettore = (id) => studioSettore(FIGURE.find((f) => f.id === id), true); window._applicaStudio = applicaStudio; window._studioSettoriGiro = studioSettoriGiro;
  function buongiorno() {
    const g = ymd(new Date()), letto = get("ass_bg_letto", "") === g, seraDopo = PR.some((p) => p.sera && !p.sera.nulla && p.sera.d > get("ass_bg_letto_t", 0));
    if ((letto && !A.seraIn && !seraDopo) || !PR.length && !CL.length) return "";
    const AP = PR.filter((p) => p.stato === "aperta" && !p.corso), C = [];
    AP.forEach((p) => (p.compiti || []).forEach((c) => { if (!c.ok && c.d && c.d <= g) C.push({ p, c }); }));
    C.sort((a, b) => (a.c.d + (a.c.h || "")).localeCompare(b.c.d + (b.c.h || "")));
    const domani = ymd(new Date(Date.now() + 864e5)), dom = []; AP.forEach((p) => (p.compiti || []).forEach((c) => { if (!c.ok && c.d === domani) dom.push({ p, c }); }));
    const ferme = AP.filter((p) => p.n && Date.now() - (p.agg || 0) > 7 * 864e5).sort((a, b) => a.agg - b.agg), attesa = AP.filter((p) => faseDi(p) === "cliente");
    const vant = AP.filter((p) => (p.vant || {}).nuovi), D = dormienti(), ob = obiettivi();
    const rp = (p, x) => `<button class="ass-comp ass-comp-b" data-ass-vaip="${p.id}"><span><b>${x}</b><small>📁 ${esc(p.titolo)}</small></span></button>`;
    const blocco = (tit, L, max = 4) => (L.length ? `<div class="ass-pu-b"><b>${tit}</b>${L.slice(0, max).join("")}${L.length > max ? `<small class="ass-nota">… e altre ${L.length - max}</small>` : ""}</div>` : "");
    const corpo = blocco(`📌 Da fare oggi <small>${C.length}</small>`, C.map(({ p, c }) => rp(p, `${c.d < g ? "⚠️ scaduto · " : c.h ? "ore " + c.h + " · " : ""}${esc(c.t)}`)))
      + blocco(`🗓️ Domani <small>${dom.length}</small>`, dom.map(({ p, c }) => rp(p, `${c.h ? "ore " + c.h + " · " : ""}${esc(c.t)}`)), 3)
      + bloccoSera(rp)
      + blocco(`💰 Vantaggi nuovi per i clienti <small>${vant.length}</small>`, vant.map((p) => rp(p, `${p.vant.nuovi} da proporre · ${esc(((p.vant.voci || []).find((v) => v.nuovo) || (p.vant.voci || [])[0] || {}).tit || "")}`)), 3)
      + blocco(`⏳ Aspettiamo il cliente <small>${attesa.length}</small>`, attesa.map((p) => rp(p, `${esc((cliente(p.cliente) || {}).nome || "Cliente")} · da ${Math.floor((Date.now() - (p.faseD || p.agg)) / 864e5)} giorni: un sollecito?`)), 3)
      + blocco(`🕒 Ferme da più di una settimana <small>${ferme.length}</small>`, ferme.map((p) => rp(p, `Ultimo movimento ${new Date(p.agg).toLocaleDateString("it-IT")}`)), 3)
      + ((AM) => AM.length ? `<div class="ass-pu-b"><b>🤝 Gli amici di fiducia hanno novità <small>${AM.length}</small></b>${AM.slice(0, 3).map((c) => `<button class="ass-comp ass-comp-b" data-ass-dmapri="${c.id}"><span><b>${esc(c.nome)}</b><small>${esc(nomeFig(amicoRif(c)))} ha ripassato la sua storia: consigli e messaggio pronto</small></span></button>`).join("")}</div>` : "")(amiciConNovita())
      + (D.length ? `<div class="ass-pu-b"><b>💤 Clienti da risentire <small>${D.length}</small></b>${D.slice(0, 3).map((x) => `<button class="ass-comp ass-comp-b" data-ass-dmapri="${x.c.id}"><span><b>${esc(x.c.nome)}</b><small>non lo sentiamo da ${mesiFa(x.u)}${(x.c.idee || {}).t ? " · 💡 idee pronte" : ""}</small></span></button>`).join("")}</div>` : "");
    const h = new Date().getHours(), saluto = h < 13 ? "Buongiorno" : h < 18 ? "Buon pomeriggio" : "Buonasera";
    return `<div class="ass-docs ass-punto ass-bg"><div class="ass-fald-top"><b>☀️ ${saluto}, ecco la giornata dello studio</b><button class="mini" data-ass-bgx>Letto ✓</button></div><small class="ass-nota">${new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })} · ${AP.length} pratiche in corso</small>${ob ? `<p class="ass-bg-ob">🎯 <b>Obiettivi:</b> ${esc(ob.split("\n")[0].slice(0, 160))}${ob.length > 160 || ob.includes("\n") ? "…" : ""} <button class="mini" data-ass-obmod>✏️</button></p>` : `<p class="ass-bg-ob"><button class="mini" data-ass-obmod>🎯 Scrivi gli obiettivi dello studio</button> <small class="ass-nota">I tecnici li useranno per scegliere cosa proporti.</small></p>`}${corpo || `<p class="ass-nota">Niente di urgente oggi: nessuna scadenza, nessuna pratica ferma. Buon lavoro!</p>`}</div>`;
  }
  function pannelloObiettivi() {
    const o = obiettivi();
    return `<div class="ass-docs ass-obiettivi"><b>🎯 Obiettivi dello studio</b><p class="ass-nota">Scrivi in poche righe cosa conta di più quest'anno (es. «più lavori di efficientamento energetico», «chiudere le sanatorie entro marzo», «meno consulenze gratis»). Tutti i tecnici li leggono prima di rispondere e orientano consigli e proposte.</p>${A.obEdit ? `<textarea id="ass-ob-t" rows="5" placeholder="Un obiettivo per riga">${esc(o)}</textarea><button class="pop-btn" data-ass-obsalva>Salva</button><button class="mini" data-ass-obannulla>Annulla</button>` : o ? `<p class="ass-ob-t">${esc(o).replace(/\n/g, "<br>")}</p><button class="mini" data-ass-obmod>✏️ Modifica</button>` : `<button class="mini ass-si" data-ass-obmod>✏️ Scrivi gli obiettivi</button>`}${pannelloTitolare()}</div>`;
  }
  function pannelloTitolare() {
    const st = get("ass_sera_g", {}), n = praticheSerali().length;
    return `<div class="ass-titolare"><b>👔 Il titolare sei tu</b><p class="ass-nota">I tecnici sanno che lavorano per te: porti i clienti («Ragazzi, buongiorno, nuovo cliente»), glieli presenti e decidi tu.</p><label class="ass-campo"><small>Come ti chiamano i tecnici</small><input id="ass-tit-n" value="${esc(titolare())}" placeholder="il tuo nome"></label><button class="mini" data-ass-titsalva>Salva</button>
      <p class="ass-nota">🌙 <b>Studio serale:</b> come in un ufficio vero, la sera i tecnici si portano a casa le pratiche aperte, studiano le novità (sempre con verifica sul web), ne parlano con qualcuno di casa che fa un altro mestiere (commercialista, avvocato, banca…) e appena trovano una soluzione migliore rispetto a quello che avevate deciso te la portano, con una notifica. Ogni pratica viene ripensata al massimo una volta al giorno; per ora lavorano quando l'app è aperta (${SERA_MAX} pratiche per volta).${st.quando ? " Ultimo: " + new Date(st.quando).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + "." : ""}</p>
      <button class="chip${seraAttiva() ? " on" : ""}" data-ass-seratog>${seraAttiva() ? "🌙 Studio serale acceso" : "🌙 Studio serale spento"}</button> <button class="mini ass-si" data-ass-seraora${A.seraIn || !n ? " disabled" : ""}>${A.seraIn ? `⏳ Stanno studiando (${A.seraIn.i} di ${A.seraIn.tot})…` : n ? "🌙 Fate adesso lo studio serale" : "🌙 Già fatto per tutte le pratiche"}</button></div>`;
  }
  document.addEventListener("click", (e) => {
    const t = e.target, b = (s) => t.closest(s);
    if (b("[data-ass-bgx]")) { put("ass_bg_letto", ymd(new Date())); put("ass_bg_letto_t", Date.now()); aggiorna(); return; }
    if (b("[data-ass-titsalva]")) { const x = document.getElementById("ass-tit-n"); put("ass_titolare", x ? x.value.trim().slice(0, 40) : ""); aggiorna(); return; }
    if (b("[data-ass-seratog]")) { put("ass_sera", seraAttiva() ? "no" : "si"); aggiorna(); return; }
    if (b("[data-ass-seraora]")) { studioSerale(true).catch((e) => problema("Studio serale dei tecnici", e)); aggiorna(); return; }
    if (b("[data-ass-obmod]")) { azzeraSez(); A.cervello = true; A.aperta = null; A.obEdit = true; aggiorna(); setTimeout(() => { const x = document.getElementById("ass-ob-t"); if (x) { x.scrollIntoView({ block: "center" }); x.focus(); } }, 50); return; }
    if (b("[data-ass-obannulla]")) { A.obEdit = false; aggiorna(); return; }
    if (b("[data-ass-obsalva]")) { const x = document.getElementById("ass-ob-t"); put("ass_obiettivi", x ? x.value.trim().slice(0, 2000) : ""); A.obEdit = false; aggiorna(); return; }
    if (b("[data-ass-dmtutti]")) { A.dmTutti = true; aggiorna(); return; }
    const ap = b("[data-ass-dmapri]"); if (ap) { azzeraSez(); A.rubrica = true; A.aperta = null; A.cliEdit = ap.dataset.assDmapri; aggiorna(); window.scrollTo(0, 0); return; }
    const id = b("[data-ass-dmidee]"); if (id) { A.dmErr = ""; ideeDormiente(id.dataset.assDmidee); return; }
    const se = b("[data-ass-dmsentito]"); if (se) { const c = cliente(se.dataset.assDmsentito); if (c) { c.sentito = Date.now(); salvaClienti(); } aggiorna(); return; }
    const dp = b("[data-ass-dmdopo]"); if (dp) { const c = cliente(dp.dataset.assDmdopo); if (c) { c.dormeFino = Date.now() + 90 * 864e5; salvaClienti(); } aggiorna(); return; }
  });
  window._dormienti = dormienti; window._buongiorno = buongiorno;
  // ---------- ✍️ FDOC COL DITO (idea dal repo SignuDoc): incarichi, preventivi, informative firmati sul telefono ----------
  // Firma elettronica SEMPLICE: PDF con pagina delle firme, data e ora, impronta SHA-256 del testo. Non sostituisce la firma digitale qualificata.
  const FDOC = { pid: null, i: null, firme: [] };
  async function impronta256(t) { try { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); } catch (e) { return ""; } }
  function apriFirmaDoc(pid, i) {
    const p = pratica(pid), x = prodotti(pid).find((y) => y.i === i); if (!p || !x) return;
    FDOC.pid = pid; FDOC.i = i; FDOC.firme = []; disegnaFirmaDoc();
  }
  function chiudiFirmaDoc() { const o = document.getElementById("ass-fdoc"); if (o) o.remove(); FDOC.pid = null; document.body.style.overflow = ""; }
  function disegnaFirmaDoc() {
    const p = pratica(FDOC.pid), x = prodotti(FDOC.pid).find((y) => y.i === FDOC.i); if (!p || !x) return chiudiFirmaDoc();
    const cl = cliente(p.cliente) || {}, tit = titoloDoc(x.m).replace(/^\S+\s/, ""), n = FDOC.firme.length;
    const nomeDef = n === 0 ? cl.nome || "" : n === 1 ? ((get("ass_stile", null) || {}).nome || "") : "";
    let o = document.getElementById("ass-fdoc"); if (!o) { o = document.createElement("div"); o.id = "ass-fdoc"; o.className = "ass-fdoc"; document.body.appendChild(o); document.body.style.overflow = "hidden"; }
    o.innerHTML = `<div class="ass-fdoc-box"><div class="ass-fald-top"><b>✍️ Firma: ${esc(tit)}</b><button class="mini" data-fdoc-x aria-label="Chiudi">✕</button></div>
      ${n ? `<p class="ass-nota">Firme raccolte: ${FDOC.firme.map((f) => "✅ " + esc(f.nome)).join(", ")}</p>` : ""}
      <details class="ass-fdoc-doc"><summary>📄 Leggi il documento prima di firmare</summary><div class="ass-fdoc-testo">${md(compila(x.m.t, FDOC.pid, x.m.mid), { news: [], atti: [], bandi: [] })}</div></details>
      <label class="ass-campo"><small>Chi firma</small><input id="ass-fdoc-nome" type="text" value="${esc(nomeDef)}" placeholder="Nome e cognome" autocomplete="off"></label>
      <label class="ass-campo"><small>In qualità di</small><input id="ass-fdoc-ruolo" type="text" value="${n === 0 ? "Committente" : n === 1 ? "Professionista incaricato" : ""}" autocomplete="off"></label>
      <div class="ass-fdoc-pad"><canvas id="ass-fdoc-c"></canvas><small>Firma qui col dito</small></div>
      <label class="ass-fdoc-ok"><input type="checkbox" id="ass-fdoc-cons"> Ho letto il documento e accetto di firmarlo elettronicamente su questo telefono.</label>
      <div class="ass-vbtn"><button class="mini" data-fdoc-pulisci>↺ Cancella</button><button class="pop-btn" data-fdoc-ok>✓ Firma</button>${n ? `<button class="pop-btn ass-si" data-fdoc-pdf>📄 Crea il PDF firmato</button>` : ""}</div>
      <p class="ass-nota">È una firma elettronica semplice (eIDAS): va bene per incarichi, preventivi, informative privacy e consensi. Per le pratiche al Comune, al Genio Civile o ad altri enti serve la firma digitale qualificata.</p></div>`;
    const c = document.getElementById("ass-fdoc-c"), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
    const g = c.getContext("2d"); g.scale(dpr, dpr); g.lineWidth = 2.6; g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#13235c";
    let giu = false, ult = null; c.dataset.vuota = "1";
    const pt = (e) => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    c.onpointerdown = (e) => { giu = true; ult = pt(e); c.setPointerCapture(e.pointerId); g.beginPath(); g.arc(ult[0], ult[1], 1.2, 0, 7); g.fillStyle = g.strokeStyle; g.fill(); c.dataset.vuota = ""; };
    c.onpointermove = (e) => { if (!giu) return; const q = pt(e); g.beginPath(); g.moveTo(ult[0], ult[1]); g.lineTo(q[0], q[1]); g.stroke(); ult = q; };
    c.onpointerup = c.onpointercancel = () => { giu = false; };
  }
  async function confermaFirmaDoc() {
    const c = document.getElementById("ass-fdoc-c"), nome = (document.getElementById("ass-fdoc-nome").value || "").trim(), ruolo = (document.getElementById("ass-fdoc-ruolo").value || "").trim();
    const err = (t) => { let e = document.getElementById("ass-fdoc-err"); if (!e) { e = document.createElement("p"); e.id = "ass-fdoc-err"; e.className = "ass-err"; c.closest(".ass-fdoc-box").appendChild(e); } e.textContent = t; };
    if (!nome) return err("Scrivi il nome di chi firma.");
    if (c.dataset.vuota) return err("Manca la firma: firma nel riquadro col dito.");
    if (!document.getElementById("ass-fdoc-cons").checked) return err("Serve la spunta di consenso alla firma elettronica.");
    FDOC.firme.push({ nome, ruolo, png: c.toDataURL("image/png"), d: Date.now() });
    disegnaFirmaDoc();
  }
  async function pdfFirmato() {
    const pid = FDOC.pid, p = pratica(pid), M = msgsDi(pid), m = M[FDOC.i]; if (!p || !m) return;
    const bt = document.querySelector("[data-fdoc-pdf]"); if (bt) { bt.disabled = true; bt.textContent = "⏳ Preparo il PDF…"; }
    try {
      const L = await caricaPdfLib(), testo = compila(m.t, pid, m.mid), tit = titoloDoc(m).replace(/^\S+\s/, ""), hash = await impronta256(testo);
      const doc = await L.PDFDocument.create(); await testoInPdf(L, doc, testo, tit);
      const { StandardFonts, rgb } = L, fN = await doc.embedFont(StandardFonts.Helvetica), fB = await doc.embedFont(StandardFonts.HelveticaBold);
      const W = 595.28, H = 841.89, X = 56; let pg = doc.addPage([W, H]), y = H - 70;
      const scrivi = (t, f, sz, col) => { const parole = pulisciWA(t).split(/\s+/); let cur = ""; const out = []; parole.forEach((w) => { const pr = cur ? cur + " " + w : w; if (f.widthOfTextAtSize(pr, sz) > W - 2 * X && cur) { out.push(cur); cur = w; } else cur = pr; }); if (cur) out.push(cur); out.forEach((r) => { if (y < 70) { pg = doc.addPage([W, H]); y = H - 70; } pg.drawText(r, { x: X, y, size: sz, font: f, color: col || rgb(0, 0, 0) }); y -= sz * 1.4; }); };
      scrivi("Pagina delle firme", fB, 15); y -= 4; scrivi(`Documento: ${tit}`, fN, 10.5); scrivi(`Pratica: ${p.titolo}`, fN, 10.5); y -= 10;
      for (const f of FDOC.firme) {
        if (y < 200) { pg = doc.addPage([W, H]); y = H - 70; }
        const im = await doc.embedPng(f.png), k = Math.min(220 / im.width, 90 / im.height);
        scrivi(`${f.nome}${f.ruolo ? " - " + f.ruolo : ""}`, fB, 11);
        scrivi(`Firmato il ${new Date(f.d).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" })}`, fN, 9.5, rgb(0.3, 0.3, 0.3));
        pg.drawImage(im, { x: X, y: y - im.height * k, width: im.width * k, height: im.height * k }); y -= im.height * k + 6;
        pg.drawLine({ start: { x: X, y }, end: { x: X + 240, y }, thickness: 0.6, color: rgb(0.5, 0.5, 0.5) }); y -= 22;
      }
      y -= 6;
      scrivi("Impronta del documento (SHA-256 del testo firmato):", fB, 9); scrivi(hash || "non disponibile su questo dispositivo", fN, 8, rgb(0.25, 0.25, 0.25)); y -= 6;
      scrivi("Firma elettronica semplice raccolta su un dispositivo dello studio, con il consenso dei firmatari (art. 3 n. 10 Reg. UE 910/2014 eIDAS; art. 20 D.Lgs. 82/2005 CAD). Qualsiasi modifica al testo cambia l'impronta. Non sostituisce la firma digitale qualificata richiesta per le istanze agli enti.", fN, 8.5, rgb(0.3, 0.3, 0.3));
      doc.setSubject("Documento firmato - impronta SHA-256 " + hash); doc.setKeywords(["firmato", hash]); doc.setModificationDate(new Date());
      const blob = new Blob([await doc.save()], { type: "application/pdf" }), nome = `${tit} - firmato ${new Date().toISOString().slice(0, 10)}.pdf`.replace(/[\\/:*?"<>|]/g, "-");
      await addDoc({ id: nuovoId(), pid, nome, mime: "application/pdf", size: blob.size, blob, creato: Date.now(), escluso: true, cat: "Contratti e atti", firma: { chi: FDOC.firme.map((f) => f.nome), hash } });
      m.firmato = { d: Date.now(), chi: FDOC.firme.map((f) => f.nome), hash }; m.st = "firmato"; put("ass_p_" + pid, M); p.agg = Date.now(); salvaLista();
      chiudiFirmaDoc(); await caricaDocs(pid);
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    } catch (e) { if (bt) { bt.disabled = false; bt.textContent = "📄 Crea il PDF firmato"; } const er = document.createElement("p"); er.className = "ass-err"; er.textContent = "Non sono riuscito a creare il PDF: " + (e.message || e); (document.querySelector(".ass-fdoc-box") || document.body).appendChild(er); }
  }
  document.addEventListener("click", (e) => {
    const t = e.target, f = t.closest("[data-ass-fdoc]");
    if (f) { apriFirmaDoc(A.aperta, +f.dataset.assFdoc); return; }
    if (t.closest("[data-fdoc-x]")) { chiudiFirmaDoc(); return; }
    if (t.closest("[data-fdoc-pulisci]")) { const c = document.getElementById("ass-fdoc-c"); if (c) { c.getContext("2d").clearRect(0, 0, c.width, c.height); c.dataset.vuota = "1"; } return; }
    if (t.closest("[data-fdoc-ok]")) { confermaFirmaDoc(); return; }
    if (t.closest("[data-fdoc-pdf]")) { pdfFirmato(); return; }
  });
  window._apriFirmaDoc = apriFirmaDoc;

  return { obiettivi, istrObiettivi, dormienti, cardDormiente, pannelloDormienti, preparaAmico, applicaAmico, schedaAmico, buongiorno, pannelloObiettivi };
};
