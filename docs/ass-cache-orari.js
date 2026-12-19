/* Cache risposte, dizionario dettatura, lingue, orari al cliente, fammi studiare
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssCacheOrari = (ctx) => {
  const { K, get, put, A, PR, salvaLista, STRUMENTI, AZIONI, cliente, tecnico, normQ, chiama, rispondi, jsonOk, MOD, aggiorna, NON_DOC, checklistDoc, modelloTTS, domaniNove, pulisciAudio } = ctx;
  // ---------- ♻️ CACHE delle risposte (riassunti video, "cosa cambia"): una domanda già fatta non si ripaga ----------
  function cacheGet(k) { const C = get("ass_cache", {}), x = C[k]; return x && Date.now() - x.d < 60 * 864e5 ? x : null; }
  function cachePut(k, t) { const C = get("ass_cache", {}); C[k] = { t: String(t).slice(0, 8000), d: Date.now() }; const L = Object.entries(C).sort((a, b) => b[1].d - a[1].d).slice(0, 25); put("ass_cache", Object.fromEntries(L)); }
  // ---------- 📖 DIZIONARIO DELLA DETTATURA: sigle scritte giuste ----------
  const DIZ_BASE = [["c i l a|c\\.i\\.l\\.a\\.?|cila|scila|chila", "CILA"], ["cilas|c i l a s", "CILAS"], ["s c i a|s\\.c\\.i\\.a\\.?|scia", "SCIA"], ["doc ?fa|dock ?fa|doc far", "DOCFA"], ["d u r c|durc|durk", "DURC"], ["pre ?geo", "Pregeo"],
    ["a p e", "APE"], ["i m u|imu", "IMU"], ["d p r|dpr", "DPR"], ["p s c|psc", "PSC"], ["p o s|pos", "POS"], ["d v r|dvr", "DVR"], ["s u a p|suap", "SUAP"], ["s u e", "SUE"], ["c p i|cpi", "CPI"], ["p e c|pec", "PEC"], ["spid", "SPID"],
    ["salva casa|salvacasa", "Salva Casa"], ["sisma ?bonus", "Sismabonus"], ["eco ?bonus", "Ecobonus"], ["super ?bonus", "Superbonus"], ["pri ?mus", "PriMus"], ["ter ?mus", "TerMus"], ["cer ?tus", "CerTus"], ["acca software|h software|acca", "ACCA"], ["norma ?ttiva", "Normattiva"], ["sister", "Sister"], ["c t u|ctu", "CTU"], ["i v a|iva", "IVA"], ["c f|codice fiscale", "codice fiscale"]];
  const escRe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function correggiDettatura(t) {
    let x = String(t || ""); const regola = (da, a) => { try { x = x.replace(new RegExp(`(?<![\\p{L}\\d])(?:${da})(?![\\p{L}\\d])`, "giu"), a); } catch (e) {} };
    get("ass_dettatura", []).forEach((r) => r.da && regola(escRe(r.da.trim()).replace(/\s+/g, "\\s+"), r.a));
    DIZ_BASE.forEach(([da, a]) => regola(da.replace(/ /g, "\\s*"), a));
    return x;
  }
  function pannelloDiz() {
    const L = get("ass_dettatura", []);
    return `<div class="ass-nuova ass-diz"><div class="ass-fald-top"><b>📖 Dizionario della dettatura</b><button class="mini" data-ass-diz>Chiudi</button></div><small class="ass-nota">Quando detti, queste parole vengono scritte giuste. Aggiungi le tue: ciò che il telefono capisce male → come va scritto.</small>
      ${L.map((r, k) => `<div class="ass-comp"><span><b>${esc(r.da)} → ${esc(r.a)}</b></span><button class="mini" data-ass-dizdel="${k}" aria-label="Elimina">✕</button></div>`).join("")}
      <div class="ass-form"><input id="ass-diz-da" class="ass-cerca" placeholder="Il telefono scrive (es. ciglia)"><input id="ass-diz-a" class="ass-cerca" placeholder="Va scritto (es. CILA)"><button class="pop-btn" data-ass-dizadd>Aggiungi</button></div>
      ${pannelloWhisper()}
      <details><summary>Già incluse (${DIZ_BASE.length})</summary><small class="ass-nota">${DIZ_BASE.map((r) => esc(r[1])).filter((v, i, a) => a.indexOf(v) === i).join(" · ")}</small></details></div>`;
  }
  function pannelloWhisper() {
    const W = window.Whisper; if (!W) return "";
    const mo = W.motore(), md = W.modello(), st = A.whisperPrep || (W.pronto() ? "✅ Modello già scaricato: funziona anche senza rete" : "");
    return `<div class="ass-whisper"><b>🎙️ Chi trascrive quando detti</b>
      <label class="ass-chk"><input type="radio" name="ass-wm" value="telefono" data-ass-wmotore${mo !== "whisper" && mo !== "cloudflare" ? " checked" : ""}> Riconoscimento del telefono (Google, serve la rete, scrive mentre parli)</label>
      <label class="ass-chk"><input type="radio" name="ass-wm" value="whisper" data-ass-wmotore${mo === "whisper" ? " checked" : ""}${W.disponibile() ? "" : " disabled"}> Whisper sul telefono (gratis, privato, anche offline: trascrive quando tocchi ⏹)</label>
      <label class="ass-chk"><input type="radio" name="ass-wm" value="cloudflare" data-ass-wmotore${mo === "cloudflare" ? " checked" : ""}${W.disponibile() && W.cloudflare && W.cloudflare() ? "" : " disabled"}> ☁️ Whisper grande su Cloudflare (gratis nel tuo Worker, più preciso per riunioni lunghe e dialetto; serve la rete${W.cloudflare && W.cloudflare() ? "" : " · si accende col passo 4 dell'ufficio H24"})</label>
      ${mo === "whisper" ? `<div class="ass-form"><select id="ass-wmod" class="ass-cerca" data-ass-wmod>${Object.entries(W.MODELLI).map(([k, v]) => `<option value="${k}"${k === md ? " selected" : ""}>${v.nome}</option>`).join("")}</select><button class="pop-btn" data-ass-wprep>⬇️ Scarica ora</button></div>` : ""}
      ${st ? `<small class="ass-nota">${esc(st)}</small>` : ""}
      <small class="ass-nota">Il modello si scarica una sola volta (meglio col Wi-Fi) e resta nel telefono. La voce non esce dal telefono.</small></div>`;
  }
  // ---------- 🌍 ISTRUZIONI PER LA SQUADRA in altre lingue (traduzione + voce) ----------
  const LINGUE = [["ro", "Romeno", "ro-RO"], ["sq", "Albanese", "sq-AL"], ["uk", "Ucraino", "uk-UA"], ["ar", "Arabo", "ar-SA"], ["bn", "Bengalese", "bn-BD"], ["hi", "Hindi", "hi-IN"], ["pa", "Punjabi", "pa-IN"], ["pl", "Polacco", "pl-PL"], ["en", "Inglese", "en-GB"], ["fr", "Francese", "fr-FR"], ["es", "Spagnolo", "es-ES"], ["zh", "Cinese", "zh-CN"]];
  function pannelloSquadra(p) {
    const S = A.sq && A.sq.pid === p.id ? A.sq : {}, l = get("ass_sq_l", "ro"), lg = LINGUE.find((x) => x[0] === (S.l || l)) || LINGUE[0], ult = p.squadra || [];
    return `<details class="ass-azioni ass-sq"${A.sqApri ? " open" : ""}><summary>🌍 Istruzioni per la squadra in altre lingue</summary>
      <textarea id="ass-sq-in" rows="4" placeholder="es. Domani alle 7:30 si getta il solaio: casco e imbracatura obbligatori, nessuno sotto la gru.">${esc(A.sqIn || "")}</textarea>
      <div class="ass-form"><select id="ass-sq-l" class="ass-cerca">${LINGUE.map((x) => `<option value="${x[0]}"${x[0] === lg[0] ? " selected" : ""}>${x[1]}</option>`).join("")}</select><button class="pop-btn" data-ass-sqtrad${S.busy ? " disabled" : ""}>${S.busy ? "⏳ Traduco…" : "🌍 Traduci"}</button></div>
      ${S.err ? `<p class="ass-nota">⚠️ ${esc(S.err)}</p>` : ""}
      ${S.tr ? `<div class="ass-sq-out" dir="auto" lang="${lg[0]}">${esc(S.tr).replace(/\n/g, "<br>")}</div><small class="ass-nota">Controllo, ritradotto in italiano: ${esc(S.it || "")}${S.cache ? " · ♻️ già tradotto, nessuna domanda consumata" : ""}</small>
      <div class="ass-vbtn"><button class="mini ass-si" data-ass-sqplay>🔊 Ascolta</button><button class="mini" data-ass-sqinv="wa">WhatsApp</button><button class="mini" data-ass-sqinv="copia">Copia</button></div>` : ""}
      ${ult.length ? `<small class="ass-nota">Ultime: ${ult.slice(-4).reverse().map((u, k) => `<button class="chip" data-ass-sqult="${ult.length - 1 - k}">${esc((LINGUE.find((x) => x[0] === u.l) || [, u.l])[1])}: ${esc(u.it.slice(0, 30))}…</button>`).join("")}</small>` : ""}
      <small class="ass-nota">La traduzione la fa l'IA (1 domanda): fai controllare le istruzioni di sicurezza importanti. La voce usa Gemini se disponibile, altrimenti quella del telefono.</small></details>`;
  }
  async function traduciSquadra(p) {
    const testo = (($("#ass-sq-in") || {}).value || A.sqIn || "").trim(), l = (($("#ass-sq-l") || {}).value || get("ass_sq_l", "ro")), lg = LINGUE.find((x) => x[0] === l) || LINGUE[0];
    A.sqIn = testo; A.sqApri = true; put("ass_sq_l", l); if (!testo) return;
    const k = "tr:" + l + ":" + testo.toLowerCase().replace(/\s+/g, " "), hit = cacheGet(k);
    const fine = (j, cache) => { A.sq = { pid: p.id, l, tr: j.tr, it: j.it, cache }; (p.squadra = p.squadra || []).push({ l, it: testo.slice(0, 500), tr: j.tr.slice(0, 2000), back: (j.it || "").slice(0, 600), d: Date.now() }); p.squadra = p.squadra.slice(-10); salvaLista(); aggiorna(); };
    if (hit) { try { return fine(JSON.parse(hit.t), true); } catch (e) {} }
    A.sq = { pid: p.id, l, busy: true }; aggiorna();
    try {
      const r = await rispondi(testo, { leggero: true, sistema: `Sei un traduttore per i cantieri edili. Traduci in ${lg[1]} le istruzioni del tecnico per gli operai: frasi brevi e chiare, parole semplici, numeri, orari e misure identici, termini di sicurezza precisi (casco, imbracatura, ponteggio, DPI). Poi ritraduci la tua traduzione in italiano per il controllo. Rispondi SOLO con JSON valido: {"tr":"testo in ${lg[1]}","it":"ritraduzione in italiano"}` });
      const j = jsonOk(r.testo); if (!j.tr) throw new Error("vuota");
      cachePut(k, JSON.stringify({ tr: j.tr, it: j.it || "" })); fine(j, false);
    } catch (e) { A.sq = { pid: p.id, l, err: "Traduzione non riuscita: riprova tra poco." }; aggiorna(); }
  }
  async function ascoltaSquadra() {
    const S = A.sq || {}; if (!S.tr) return; const lg = LINGUE.find((x) => x[0] === S.l) || LINGUE[0], key = get(K.key, "");
    if (key && get("ass_tts_skip", 0) < Date.now()) {
      try {
        const d = await chiama(key, await modelloTTS(key), { contents: [{ parts: [{ text: `Read aloud in ${lg[1]} (language code ${lg[2]}), slowly and clearly, like a site foreman giving instructions:\n\n${S.tr}` }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } } } });
        const part = (((d.candidates || [])[0] || {}).content || {}).parts || [], dato = part.find((x) => x.inlineData || x.inline_data) || {}, inl = dato.inlineData || dato.inline_data;
        if (inl && inl.data) { const rate = +((/rate=(\d+)/.exec(inl.mimeType || inl.mime_type || "") || [0, 24000])[1]), bin = atob(inl.data), n = bin.length >> 1, f = new Float32Array(n);
          for (let q = 0; q < n; q++) { let x = bin.charCodeAt(2 * q) | (bin.charCodeAt(2 * q + 1) << 8); if (x >= 32768) x -= 65536; f[q] = x / 32768; }
          const pf = pulisciAudio(f, rate), ctx = (ctx.V.ctx = ctx.V.ctx || new (window.AudioContext || window.webkitAudioContext)()), buf = ctx.createBuffer(1, pf.length, rate); buf.getChannelData(0).set(pf); const src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination); src.start(); return; }
      } catch (e) { if (e.stato === 429 || e.stato === 403 || e.stato === 404 || e.stato === 400) put("ass_tts_skip", e.stato === 429 ? domaniNove() : Date.now() + 864e5); }
    }
    if ("speechSynthesis" in window) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(S.tr); u.lang = lg[2]; const v = speechSynthesis.getVoices().find((x) => x.lang.replace("_", "-").toLowerCase().startsWith(lg[0])); if (v) u.voice = v; else A.sq.err = `Il telefono non ha una voce in ${lg[1]}: la lettura potrebbe non essere corretta. Puoi aggiungerla nelle impostazioni di sintesi vocale.`; u.rate = 0.9; speechSynthesis.speak(u); aggiorna(); }
  }

  // ---------- 📅 PROPONI GLI ORARI al cliente ----------
  const orariStudio = () => Object.assign({ giorni: [1, 2, 3, 4, 5], ore: ["09:30", "11:30", "15:30", "17:30"] }, get("ass_orari", {}));
  function occupati() { const S = new Set(); PR.forEach((q) => (q.compiti || []).forEach((c) => { if (c.d && c.h && !c.ok) S.add(c.d + " " + c.h); })); return S; }
  function slotLiberi(n = 3) {
    const O = orariStudio(), occ = occupati(), out = [], d = new Date(); d.setHours(0, 0, 0, 0);
    for (let g = 1; g < 30 && out.length < n; g++) { const x = new Date(d.getTime() + g * 864e5); if (!O.giorni.includes(x.getDay())) continue; const ds = ymd(x);
      const libera = O.ore.find((h, k) => !occ.has(ds + " " + h) && (k + out.length) % 2 === out.length % 2) || O.ore.find((h) => !occ.has(ds + " " + h)); if (libera) out.push({ d: ds, h: libera }); }
    return out;
  }
  const ymd = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  const fmtSlot = (s) => new Date(s.d + "T" + s.h).toLocaleString("it-IT", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  function pannelloOrari(p) {
    const cl = cliente(p.cliente) || {}, S = A.slot || (A.slot = slotLiberi(3)), tipo = A.slotTipo || "Sopralluogo", man = checklistDoc(p).filter((c) => c.st === "manca").map((c) => c.t).slice(0, 5);
    const testo = `Gentile ${cl.nome || "cliente"},\nper ${tipo === "Sopralluogo" ? "il sopralluogo" : tipo === "Telefonata" ? "una telefonata" : tipo === "Videochiamata" ? "una videochiamata" : "un incontro in studio"} sulla pratica «${p.titolo}» le propongo:\n${S.map((s, k) => `${k + 1}) ${fmtSlot(s)}`).join("\n")}\nMi risponda con il numero che preferisce.${man.length && tipo !== "Telefonata" ? `\nSe può, porti o mi mandi prima:\n${man.map((x) => "- " + x).join("\n")}` : ""}\nGrazie,\n${[tecnico().titolo, tecnico().nome].filter(Boolean).join(" ") || "lo Studio"}`;
    return `<div class="ass-docs ass-orari"><div class="ass-fald-top"><b>📅 Proponi gli orari al cliente</b><button class="mini" data-ass-orari>Chiudi</button></div>
      <label class="ass-campo"><small>Tipo</small><select id="ass-sl-tipo">${["Sopralluogo", "Incontro in studio", "Telefonata", "Videochiamata"].map((x) => `<option${x === tipo ? " selected" : ""}>${x}</option>`).join("")}</select></label>
      ${S.map((s, k) => `<div class="ass-form ass-slot"><b>${k + 1})</b><input type="date" data-sl-d="${k}" value="${s.d}" class="ass-cerca"><input type="time" data-sl-h="${k}" value="${s.h}" class="ass-cerca"></div>`).join("")}
      <small class="ass-nota">Orari liberi presi dall'agenda di tutte le pratiche (giorni e fasce si cambiano in 📅 Agenda).</small>
      <textarea id="ass-sl-testo" rows="9">${esc(testo)}</textarea>
      <div class="ass-vbtn"><button class="mini ass-si" data-ass-slinvia="wa">WhatsApp</button><button class="mini" data-ass-slinvia="mail">Email</button><button class="mini" data-ass-slinvia="copia">Copia</button></div>
      <b class="ass-sl-sc">Il cliente ha scelto:</b><div class="ass-vbtn">${S.map((s, k) => `<button class="mini" data-ass-slok="${k}">${k + 1}) ${esc(fmtSlot(s))}</button>`).join("")}</div></div>`;
  }

  // ---------- 🎓 Fammi studiare: test d'ingresso, percorso a tappe, lezioni, esercizi, cose imparate ----------
  const appresoDi = (pid) => get("ass_appreso", []).filter((x) => x.pid === pid);
  function istrCorso(p) {
    const c = p.corso || {}, T = c.tappe || [], ap = appresoDi(p.id);
    return `Sei il DOCENTE di un percorso di studio per il tecnico che usa l'app (non è un cliente). Argomento: «${c.arg}». Insegni in italiano semplice, con esempi di cantiere e di pratiche reali, citando le norme solo se ne sei certo o se sono nelle fonti dello studio.
Metodo, in quest'ordine:
1. TEST D'INGRESSO (se il percorso non ha ancora tappe): fai UNA domanda alla volta (al massimo 5 in tutto) sui prerequisiti dell'argomento. A ogni domanda chiedi anche «Quanto sei sicuro? e perché?». Dalle risposte, dalla sicurezza dichiarata e dal ragionamento capisci DOVE si blocca davvero la comprensione (una risposta giusta data tirando a indovinare non è ancora una cosa saputa).
2. PERCORSO: dopo il test scrivi la mappa delle tappe, dalla base all'obiettivo, una per riga nel formato esatto «TAPPA: <numero> | <titolo breve> | <fatto|ora|dopo>» (fatto = già la sa, ora = quella che si fa adesso, dopo = da fare). Riscrivi TUTTE le righe TAPPA ogni volta che lo stato cambia.
3. LEZIONE della tappa «ora»: prima chiedi di PROVARE A PREVEDERE la risposta a una situazione concreta, poi spiega in breve, poi una domanda di verifica. Se emerge un equivoco correggilo SUBITO, prima di andare avanti.
4. ESERCIZI: quando la tappa è capita, proponi 1-2 casi pratici di cantiere/pratica diversi tra loro, adattati a come ragiona; dai un suggerimento solo se lo chiede o sbaglia.
5. Quando una cosa è capita davvero, scrivi una riga «APPRESO: <la regola o il concetto in una frase> | <fonte: norma, notizia o documento>» e aggiorna le TAPPE.
Una cosa alla volta: messaggi brevi, adatti al telefono, sempre con una domanda finale.
${T.length ? "Mappa attuale: " + T.map((t) => `${t.n}. ${t.t} (${t.s})`).join("; ") + "." : "Il percorso non ha ancora tappe: inizia o continua il test d'ingresso."}
${ap.length ? "Già appreso in questo percorso: " + ap.map((x) => x.t).join("; ") + "." : ""}`;
  }
  function novitaCorso(p) {
    const ap = appresoDi(p.id); if (!ap.length || typeof state === "undefined" || !state.news) return [];
    const da = Math.max(Math.min(...ap.map((x) => x.d)), p.corso.visto || 0), w = [...new Set(normQ(p.corso.arg).match(/[a-z0-9]{5,}/g) || [])].map((x) => x.slice(0, -1));
    if (!w.length) return [];
    return state.news.filter((n) => Date.parse(n.pubblicata || n.visto || 0) > da && w.some((x) => normQ(n.titolo).includes(x))).slice(0, 3);
  }
  function pannelloCorso(p) {
    const T = (p.corso || {}).tappe || [], N = novitaCorso(p), ap = appresoDi(p.id);
    return `<div class="ass-corso"><b>🎓 ${esc(p.corso.arg)}</b>${T.length ? `<ol class="ass-tappe">${T.map((t) => `<li class="t-${t.s}">${t.s === "fatto" ? "✅" : t.s === "ora" ? "👉" : "🔒"} ${esc(t.t)}</li>`).join("")}</ol><small>${T.filter((t) => t.s === "fatto").length}/${T.length} tappe · ${ap.length} cose imparate</small>` : `<small>Prima un breve test d'ingresso: rispondi e di' anche quanto sei sicuro e perché.</small>`}
      ${N.length ? `<div class="ass-drift">⚠️ <b>Novità su quello che hai studiato:</b> ${N.map((n) => esc(n.titolo)).join(" · ")} <button class="mini ass-si" data-ass-ripassa>🔁 Cosa cambia?</button></div>` : ""}</div>`;
  }

  // ---------- 🪪 scheda professionale di ogni esperto: missione, regole, come misura un lavoro fatto bene ----------
  const SCHEDA = {
    commercialista: ["Far pagare al cliente il giusto, nei tempi giusti, scegliendo il regime e le agevolazioni migliori.", "nessuna scadenza mancata, nessuna sanzione, risparmio fiscale documentato"],
    caf: ["Seguire le pratiche fiscali e assistenziali della famiglia (730, ISEE, IMU, successioni) senza errori.", "dichiarazioni accolte, rimborsi ottenuti, ISEE corretto al primo invio"],
    geometra: ["Mettere in regola gli immobili: catasto, titoli edilizi, rilievi, stime e pratiche comunali.", "pratica accolta senza integrazioni, dati catastali coerenti con lo stato reale"],
    ingegnere: ["Progettare e verificare strutture, impianti ed energia in sicurezza e secondo le norme tecniche.", "calcoli verificabili, nessuna non conformità, costi e tempi rispettati"],
    architetto: ["Dare forma e qualità al progetto rispettando vincoli, paesaggio e regole urbanistiche.", "progetto approvato dagli enti, cliente soddisfatto della soluzione"],
    geologo: ["Capire il terreno: rischi geologici, sismici e idraulici, indagini e relazione geologica.", "modello del sottosuolo motivato da indagini, rischi segnalati in tempo"],
    agronomo: ["Seguire terreni, fondi agricoli, verde e boschi: stime, piani e contributi rurali.", "domande di contributo accolte, valori agricoli motivati"],
    energia: ["Ridurre consumi e bollette: diagnosi, rinnovabili, comunità energetiche e incentivi.", "risparmio misurabile in kWh ed euro, incentivi ottenuti"],
    condominio: ["Gestire il condominio con conti chiari, assemblee valide e manutenzioni programmate.", "delibere valide, rendiconto approvato, morosità sotto controllo"],
    acustica: ["Misurare e prevenire il rumore: requisiti acustici, impatto e clima acustico.", "misure ripetibili, limiti rispettati, relazione accettata dall'ente"],
    archeologo: ["Tutelare il patrimonio archeologico nei progetti: verifiche preventive e sorveglianza.", "procedura VPIA chiusa senza blocchi del cantiere"],
    antincendio: ["Rendere sicuri edifici e attività contro l'incendio: progetto, SCIA e pratiche VVF.", "pratica VVF senza prescrizioni, misure di sicurezza applicabili"],
    digitale: ["Mettere lo studio e i clienti in regola col digitale: identità, PEC, firma, conservazione, sicurezza.", "nessun accesso perso, documenti conservati a norma"],
    valutatore: ["Dare il valore giusto agli immobili con metodi riconosciuti e confronti documentati.", "stima motivata e ripetibile, accettata da banca o tribunale"],
    perito: ["Accertare i fatti tecnici in modo imparziale per il giudice o la parte.", "risposte complete ai quesiti, relazione depositata nei termini"],
    sicurezza: ["Proteggere chi lavora in cantiere e in azienda: PSC, POS, DVR, formazione.", "zero infortuni, documenti adeguati al cantiere reale"],
    lavoro: ["Gestire assunzioni, buste paga, contributi e contratti del personale.", "paghe corrette, adempimenti puntuali, nessun contenzioso"],
    avvocato: ["Tutelare i diritti del cliente: pareri, diffide, contratti e cause.", "rischi spiegati prima, termini rispettati, soluzione al minor costo"],
    notaio: ["Rendere sicuri atti e passaggi di proprietà: verifiche, atti, successioni, società.", "atto valido e trascritto, nessuna sorpresa dopo"],
    medico: ["Tutelare la salute dei lavoratori: sorveglianza sanitaria e idoneità.", "visite in scadenza rispettate, idoneità motivate"],
    privacy: ["Proteggere i dati personali e rendere conformi studio e clienti al GDPR.", "registri e informative aggiornati, incidenti gestiti nei termini"],
    qualita: ["Ottenere e mantenere certificazioni, qualificazioni SOA e requisiti per le gare.", "certificazioni rinnovate, requisiti dimostrabili"],
    ambiente: ["Gestire rifiuti, autorizzazioni e impatti ambientali secondo le norme.", "formulari e registri corretti, autorizzazioni in regola"],
    broker: ["Trovare le coperture assicurative giuste e seguire i sinistri.", "massimali adeguati al rischio, sinistri liquidati"],
    finanza: ["Trovare e ottenere contributi, finanziamenti e garanzie per i progetti.", "domande ammesse, fondi incassati, rendicontazione senza revoche"],
    patrimonio: ["Far rendere i risparmi del cliente con il rischio giusto per lui, senza costi nascosti.", "rendimento netto dopo costi e tasse, rischio adatto alla persona, nessuna truffa"],
    mutui: ["Ottenere il credito alle condizioni migliori del momento.", "TAEG più basso trovato, mutuo approvato, rata sostenibile"],
    immobiliare: ["Comprare, vendere o affittare al prezzo giusto e senza sorprese.", "prezzo in linea con la zona, tempi brevi, documenti in regola"],
    azienda: ["Far crescere l'impresa del cliente in regola e con i conti sotto controllo.", "margini e cassa migliorati, adempimenti in regola, obiettivi raggiunti"],
    costruttore: ["Realizzare i lavori a regola d'arte, nei tempi e nei costi, con un cantiere sicuro.", "lavori collaudati, SAL pagati, nessun infortunio"],
  };
  const REGOLE_STUDIO = ["Non inventa norme, numeri, scadenze o link: se non è sicuro lo dice e indica dove verificare", "Non firma e non assevera al posto del professionista abilitato: prepara, spiega e segnala cosa va firmato", "Usa i dati del cliente solo come segnaposto: nomi, codici fiscali e indirizzi restano sul telefono", "Quando la domanda non è sua chiama il collega giusto invece di improvvisare", "Segnala subito rischi, costi e scadenze, anche se non richiesti"];
  function schedaDi(f) {
    const sc = SCHEDA[f.id] || ["", ""], mods = Object.entries(MOD()).filter(([k, m]) => (m.per || []).includes(f.id) && m.sez && m.per[0] === f.id).map(([k, m]) => m.nome).slice(0, 8);
    const az = (STRUMENTI[f.id] || []).filter((k) => AZIONI[k] && !NON_DOC.includes(k)).map((k) => AZIONI[k][0].replace(/^\S+\s/, ""));
    return { missione: sc[0], misura: sc[1], consegna: [...mods, ...az].slice(0, 12), regole: REGOLE_STUDIO, stile: "Prima in parole semplici, poi i dettagli tecnici; frasi brevi; sempre i prossimi passi concreti." };
  }
  const istrScheda = (f) => { const S = schedaDi(f); return S.missione ? `\n\n=== LA TUA SCHEDA PROFESSIONALE ===\nMissione: ${S.missione}\nCosa consegni di solito: ${S.consegna.join("; ") || "pareri e documenti della tua materia"}.\nRegole che non violi mai: ${S.regole.join("; ")}.\nUn lavoro è fatto bene quando: ${S.misura}.\nStile: ${S.stile}` : ""; };

  return { cacheGet, cachePut, correggiDettatura, pannelloDiz, pannelloSquadra, traduciSquadra, ascoltaSquadra, orariStudio, ymd, pannelloOrari, istrCorso, novitaCorso, pannelloCorso, schedaDi, istrScheda };
};
