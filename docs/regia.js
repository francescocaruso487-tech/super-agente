/* 🎬 Regia (v268): come l'app «dirige» le risposte dei tecnici. Idee scelte da Francesco il 12/12 dai repo FreeHand (il modello vede il suo contatore),
   BMAD (corsia veloce / piena profondità), superpowers (domande prima, prova prima di dire «fatto») e BMAD/FreeHand (istruzioni diverse per IA diverse).
   • Contatore ai tecnici (7): ogni tecnico sa quante richieste sono state fatte oggi e quante IA gratuite sono ferme, e regola la lunghezza (mai le fonti).
   • Corsia veloce o approfondita (9): la domanda semplice ha risposta breve e subito; la scelta complessa segue un piano (capito → strade a confronto → raccomandazione → da verificare).
   • Domande prima di consigliare (10): solo per le scelte complesse con dati mancanti, una volta sola, con via d'uscita («dammi comunque la risposta»).
   • Istruzioni per IA diverse (8): le IA piccole ricevono in fondo una guida passo-passo; le grandi nessuna aggiunta (non si taglia nulla: lo spirito dei tecnici non si riduce).
   • Autodiagnosi (11): ogni lavoro automatico fallito riceve la causa probabile e cosa fare, in italiano semplice, senza IA.
   Vale solo per la chat di Francesco; i lavori automatici ricevono solo il contatore e la regola «prova prima di dire fatto». La verifica sul web non si tocca mai. */
(() => {
  const SALTA = /\b(salta le domande|senza domande|dammi comunque|rispondi comunque|comunque la risposta|non farmi domande)\b/i;
  const CHIESTO = "🙋 Prima di consigliarti";

  // ---------- 7 · contatore visibile ai tecnici ----------
  // uso: { n: richieste oggi, q: volte «limite raggiunto» oggi, fermi: [id delle IA ferme ora] }
  function livello(uso) {
    const u = uso || {}, f = (u.fermi || []).length;
    return f >= 3 || (u.q || 0) >= 5 ? "scarso" : f >= 1 || (u.n || 0) >= 60 ? "ridotto" : "ampio";
  }
  function risorse(uso, chat) {
    const u = uso || {}, L = livello(u), f = (u.fermi || []).slice(0, 6);
    const come = { ampio: "ragiona e cerca a fondo quanto serve.", ridotto: "vai al punto e tieni al massimo due alternative a confronto; ogni cifra resta con fonte e data.", scarso: "risposta compatta (massimo 12 righe), una sola proposta, e di' al titolare cosa approfondirai quando le richieste tornano libere." }[L];
    return `=== RISORSE DI OGGI (contatore dell'app) ===\nRichieste fatte oggi alle IA da questo telefono: ${u.n || 0}. IA gratuite ferme per limite in questo momento: ${f.length ? f.join(", ") : "nessuna"}. Livello: ${L}.${chat ? " Come regolarti: " + come : ""} Non togliere MAI la verifica delle fonti per risparmiare: si accorcia la risposta, non il controllo.`;
  }

  // ---------- 9 · corsia veloce / approfondita ----------
  function corsia(q, fin) {
    const t = String(q || "").trim(), n = t.length, dom = (t.match(/\?/g) || []).length;
    const soldi = /\d[\d.,]*\s?(€|euro|%|mila\b|k\b)|\b\d{4,}\b/i.test(t);
    const scelta = /\b(conviene|meglio|confront\w*|strategia|piano|scegliere|scelta|investire|investimento|mutuo|acquist\w*|comprare|vendere|ristruttur\w*|alternativ\w*|quale|come faccio a|cosa mi consigli)\b/i.test(t);
    if (n > 280 || dom >= 2 || (scelta && (soldi || n > 160)) || (fin && soldi && n > 90)) return "approfondita";
    if (n <= 140 && dom <= 1 && !soldi) return "veloce";
    return "normale";
  }
  const TESTO_CORSIA = {
    veloce: "=== CORSIA VELOCE ===\nÈ una domanda semplice: rispondi subito, in 2-5 righe, con il punto e un solo passo successivo. Cifre e norme restano verificate con fonte e data: si accorcia la risposta, non il controllo.",
    approfondita: "=== CORSIA APPROFONDITA ===\nÈ una domanda che chiede una scelta. Segui il piano: 1) «Ho capito che…» in una riga; 2) le strade possibili a confronto, con una tabella di numeri netti; 3) la raccomandazione e perché per QUESTO cliente; 4) i primi passi in ordine; 5) «Da verificare» con le fonti. Cerca e controlla ogni norma e ogni cifra con la data di oggi.",
  };

  // ---------- 10 · domande prima di consigliare ----------
  function chiarimenti(o) {
    if (SALTA.test(o.domanda || "")) return "";
    if (o.giaChiesto || String(o.ultimoA || "").includes(CHIESTO)) return "=== CHIARIMENTI GIÀ CHIESTI ===\nHai già fatto le domande e il titolare ha risposto: ora dai il consiglio completo. Se manca ancora un dato indispensabile scrivilo come ipotesi dichiarata e vai avanti, senza altre domande.";
    if (!(o.profiloMancante || o.scarsi)) return "";
    const cosa = o.fin ? "per quanto tempo il cliente può lasciare fermi i soldi, quanto potrebbe vedere scendere senza problemi, se ha una scorta di emergenza e che esperienza ha" : "l'obiettivo vero del cliente, i vincoli (tempo, soldi, documenti già in mano) e cosa ha già provato";
    return `=== CHIARIMENTI PRIMA DI CONSIGLIARE ===\nPer consigliare bene ti mancano dati che cambiano la strada. NON dare ancora il consiglio. Scrivi: «${CHIESTO}, ho capito che…» con una riga di cosa hai capito, poi 2-3 domande brevi e numerate, SOLO quelle che cambiano la risposta (qui: ${cosa}). Chiudi con «Rispondimi e preparo il consiglio completo» e fermati: niente cifre e niente tabelle. Se il titolare dice «dammi comunque la risposta», rispondi subito per il caso più probabile.`;
  }

  // ---------- 11 · prova prima di dire «fatto» ----------
  const VERIFICA = "=== PROVA PRIMA DI DIRE «FATTO» ===\nNon scrivere «ho inviato / depositato / salvato / compilato / prenotato» se non l'ha fatto l'app davanti al titolare: tu proponi, l'app o il titolare eseguono; scrivi «da fare» o «pronto da inviare». Una norma, un importo o una scadenza si dicono «confermati» solo se hai visto la fonte di oggi; altrimenti scrivi «da verificare».";

  function istruzione(o) {
    o = o || {}; let t = "\n\n" + risorse(o.uso, o.chat) + "\n\n" + VERIFICA;
    if (o.chat) {
      // chi risponde alle domande del tecnico scrive poco (sarebbe «veloce»), ma ora serve il consiglio completo
      const c = String(o.ultimoA || "").includes(CHIESTO) ? "approfondita" : corsia(o.domanda, o.fin);
      if (TESTO_CORSIA[c]) t += "\n\n" + TESTO_CORSIA[c];
      if (c === "approfondita") { const ch = chiarimenti(o); if (ch) t += "\n\n" + ch; }
    }
    return t;
  }

  // ---------- 8 · istruzioni diverse per IA diverse ----------
  const taglia = (id) => { const m = String(id).match(/(\d+(?:\.\d+)?)b(?![a-z])/i); return m ? +m[1] : 0; };
  const DEBOLE = /\b(mini|small|lite|nano|tiny|instant)\b|0\.5b|1b\b|3b\b|7b\b|8b\b/i;
  const debole = (id, modello) => { const m = String(modello || ""), tg = taglia(m); return (tg > 0 && tg <= 24) || DEBOLE.test(m) || /^(cohere|sealion)/i.test(String(id || "")) && tg > 0 && tg <= 40; };
  const GUIDA = "\n\n=== GUIDA PASSO-PASSO (per te) ===\n1) Leggi l'ULTIMO messaggio del titolare e rispondi a quello. 2) Scrivi prima la risposta in 1-3 frasi. 3) Poi i passi numerati, uno per riga. 4) Ogni cifra o norma con la sua fonte e la data; se non la sai scrivi «da verificare». 5) Chiudi con «✅ Da verificare:» e 1-3 controlli. Non inventare, non ripetere, non uscire da questi passi.";
  // v335: risposte «a scheda fissa» (facoltative, ass_scheda=1): stessa forma ogni volta, così si controllano più in fretta. Vale per le IA gratuite della chat (non per Gemini)
  const SCHEDA = "\n\n=== FORMA DELLA RISPOSTA (scheda fissa) ===\nRispondi SEMPRE con queste cinque voci, nell'ordine e con questi titoli: «Risposta in breve:» (1-3 frasi) · «Cosa dice la norma:» (norma, articolo, data, fonte; se non la sai «da verificare») · «Rischi:» (cosa può andare storto) · «Prossimo passo:» (una sola azione concreta) · «Non verificato:» (cosa non hai potuto controllare). Voce senza contenuto: scrivi «nessuno».";
  const schedaOn = () => { try { return localStorage.getItem("ass_scheda") === "1"; } catch (e) { return false; } };
  function adatta(msgs, id, modello) {
    try {
      if (Array.isArray(msgs) && msgs.length && schedaOn()) { const j = msgs.findIndex((m) => m.role === "system" && typeof m.content === "string"); if (j >= 0 && !msgs[j].content.includes("scheda fissa")) { msgs = msgs.map((m) => m); msgs[j] = { ...msgs[j], content: msgs[j].content + SCHEDA }; } }
      if (!Array.isArray(msgs) || !msgs.length || !debole(id, modello)) return msgs;
      let st = {}; try { st = JSON.parse(localStorage.getItem("ass_adatta") || "{}"); } catch (e) { st = {}; }
      if (st.off) return msgs;
      const i = msgs.findIndex((m) => m.role === "system" && typeof m.content === "string"); if (i < 0 || msgs[i].content.includes("GUIDA PASSO-PASSO")) return msgs;
      const out = msgs.map((m) => m); out[i] = { ...msgs[i], content: msgs[i].content + GUIDA };
      try { const g = new Date().toISOString().slice(0, 10); if (st.g !== g) { st.g = g; st.oggi = 0; } st.oggi++; st.tot = (st.tot || 0) + 1; localStorage.setItem("ass_adatta", JSON.stringify(st)); } catch (e) { /* memoria piena */ }
      return out;
    } catch (e) { return msgs; }
  }

  // ---------- 11 · autodiagnosi dei lavori automatici falliti ----------
  const DIAG = [
    [/limite gratuito|429|quota|rate.?limit/i, "Le IA gratuite hanno finito le richieste di oggi.", "Riprova più tardi (il conteggio riparte di notte). Una seconda chiave nel pannello 🔑 allunga la giornata."],
    [/manca una chiave|CHIAVE|401|403.*key|api key/i, "Nessuna chiave IA valida.", "Apri 🔑 Chiavi e premi «Prova tutte»: toglie o rifai quella che risulta ❌."],
    [/Failed to fetch|NetworkError|TEMPO|connessione|timeout|lenta/i, "Manca la rete oppure l'IA è lenta.", "Riprova con la rete attiva. Se capita spesso, controlla che il ponte risponda (Altro → Ponte)."],
    [/CORS|blocca|bloccat|451|403|robot/i, "Il sito o l'IA blocca le richieste dal telefono (non si aggira).", "Apri la pagina a mano, oppure passa dal ponte; non servono trucchi."],
    [/ricerca web|tavily|jina|exa\b|firecrawl|web/i, "La ricerca web gratuita non risponde.", "Controlla le chiavi di ricerca (Tavily, Jina, Exa). Senza di loro il lavoro usa Gemini con il web, ma conta le richieste di Google."],
    [/vuot|empty|nessuna risposta/i, "L'IA ha risposto a vuoto.", "Capita con i modelli gratuiti sovraccarichi: riprova tra poco, il giro prova da solo un'altra IA."],
    [/JSON|parse|formato/i, "L'IA ha risposto in un formato che l'app non capisce.", "Riprova: di solito passa. Se si ripete, segnala il lavoro che fallisce."],
  ];
  function diagnosi(msg) {
    const t = String(msg || "");
    for (const [rx, causa, rimedio] of DIAG) if (rx.test(t)) return { causa, rimedio };
    return { causa: "Causa non riconosciuta.", rimedio: "Copia il messaggio e mandalo a Claude: lo guarda e lo corregge." };
  }

  window.Regia = { SCHEDA, schedaOn, istruzione, risorse, livello, corsia, chiarimenti, adatta, debole, diagnosi, CHIESTO, GUIDA, VERIFICA, _taglia: taglia };
})();
