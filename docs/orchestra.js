/* 📌 Incarichi (v269): il cervello centrale. Scrivi un lavoro complesso; l'app prepara un PIANO a passi (ricerca nella Biblioteca, uno o più tecnici),
   te lo mostra con il numero di richieste all'IA, e SOLO quando lo avvii lo esegue passo per passo, ognuno con i risultati di quelli da cui dipende.
   Alla fine il capo scrive una sintesi. Regole:
   - lo stato finale lo calcola l'app dai passi veri (mai dal testo dell'IA): «Completo» solo se ogni passo è fatto, altrimenti «Incompleto: N passi non riusciti»;
   - un passo di un tecnico vale solo se la risposta è lunga almeno 80 caratteri; le fonti (link, citazioni della Biblioteca) sono raccolte, senza fonte = «da verificare»;
   - dopo ogni passo l'incarico è salvato; «Riprendi» rifà SOLO i passi non finiti; un incarico rimasto «in corso» all'apertura diventa «fermo»;
   - la domanda è scritta senza nomi: l'app toglie comunque codici fiscali, email e telefoni; con la modalità riservata accesa non parte;
   - non scrive nelle pratiche da sola: propone «Salva nella pratica» nella coda delle approvazioni.
   Controllore (v270): dopo ogni passo di un tecnico una seconda IA, DIVERSA da quella che ha scritto (`evita`), ricontrolla norme, importi e scadenze (doppio controllo dello Studio). Se trova problemi il passo resta «fatto» ma segnato «da verificare» con i punti; se il controllore non risponde è «non controllato». Costa +1 richiesta per tecnico; si può spegnere per incarico.
   Dati in ass_incarichi (ultimi 15). Esterni: Orchestra.apri(testo), Orchestra._pianifica. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const API = () => window.DossierApi;
  const K = "ass_incarichi";
  const lg = () => { try { const L = JSON.parse(localStorage.getItem(K) || "[]"); return Array.isArray(L) ? L : []; } catch (e) { return []; } };
  const sv = (L) => { try { localStorage.setItem(K, JSON.stringify(L.slice(-15))); } catch (e) {} };
  const S = { ctrl: true, sel: null, q: "", msg: "", corso: false, fermaTu: false };
  const maschera = (t) => String(t).replace(/\b[A-Z]{6}\d{2}[A-EHLMPRST]\d{2}[A-Z]\d{3}[A-Z]\b/gi, "{{CF}}").replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "{{EMAIL}}").replace(/(?<!\d)(\+?39)?\s?3\d{2}[\s.-]?\d{6,7}(?!\d)/g, "{{TEL}}");
  const MIN_RIS = 80;
  const nuovoId = () => "inc" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const salvaUno = (inc) => { const L = lg(), i = L.findIndex((x) => x.id === inc.id); if (i >= 0) L[i] = inc; else L.push(inc); sv(L); };

  // ---------- piano ----------
  // L'IA propone il piano in JSON; qui lo si controlla (solo passi ammessi, tecnici che esistono, massimo 5 passi e 3 tecnici). Se l'IA non risponde, piano fisso.
  function pulisciPiano(arr, figure) {
    const ok = new Set(figure.map((f) => f.id)), P = [], per = {}; let nT = 0;
    (Array.isArray(arr) ? arr : []).forEach((x, ix) => {
      if (!x || P.length >= 5) return;
      const tipo = String(x.tipo || "").toLowerCase(), cosa = String(x.cosa || "").trim().slice(0, 300);
      if (cosa.length < 8) return;
      if (tipo === "biblioteca") { if (!P.some((p) => p.tipo === "biblioteca")) { P.push({ tipo: "biblioteca", chi: "Biblioteca dello studio", cosa, dip: [], stato: "attesa" }); per[ix + 1] = P[P.length - 1]; } return; }
      const m = /^tecnico:?\s*(.*)$/.exec(tipo), fid = (m && m[1]) || String(x.tecnico || x.chi || "").toLowerCase();
      if (!m && tipo !== "tecnico") return;
      if (!ok.has(fid) || nT >= 3) return; // tecnico inesistente o troppi: il passo salta
      nT++; P.push({ tipo: "tecnico:" + fid, chi: figure.find((f) => f.id === fid).nome, cosa, dip: [], stato: "attesa", _d: Array.isArray(x.dip) ? x.dip : [], _r: /^redattore/i.test(String(x.ruolo || "")) ? "redattore" : /^cercatore/i.test(String(x.ruolo || "")) ? "cercatore" : "" }); per[ix + 1] = P[P.length - 1];
    });
    P.forEach((p, i) => { p.id = "s" + (i + 1); });
    // dipendenze: ogni tecnico legge la Biblioteca se c'è; l'ultimo tecnico legge anche i tecnici prima di lui (solo se l'IA lo ha chiesto, altrimenti no)
    const bib = P.find((p) => p.tipo === "biblioteca");
    P.forEach((p, i) => { if (p.tipo !== "biblioteca" && bib) p.dip.push(bib.id); (p._d || []).forEach((n) => { const d = per[+n]; if (d && d !== p && P.indexOf(d) < i && !p.dip.includes(d.id)) p.dip.push(d.id); }); delete p._d; });
    // v291 ruoli: «cercatore» trova i fatti con le fonti sul web; «redattore» scrive la bozza usando SOLO ciò che hanno trovato gli altri passi
    P.forEach((p) => { if (p.tipo === "biblioteca") return; const legge = p.dip.some((d) => (P.find((x) => x.id === d) || {}).tipo !== "biblioteca"); p.ruolo = p._r === "redattore" && legge ? "redattore" : p._r === "cercatore" ? "cercatore" : legge ? "redattore" : "cercatore"; delete p._r; });
    return P;
  }
  function pianoFisso(q, a) {
    const F = a.figure(), top = (a.proponi(q) || []).filter((id) => F.some((f) => f.id === id));
    const ids = [...new Set([...top, ...F.map((f) => f.id)])].slice(0, 2);
    return pulisciPiano([{ tipo: "biblioteca", cosa: "Cerca nei documenti dello studio ciò che riguarda: " + q.slice(0, 200) }, ...ids.map((id) => ({ tipo: "tecnico:" + id, cosa: "Rispondi alla richiesta dal punto di vista del tuo mestiere: " + q.slice(0, 220) }))], F);
  }
  async function pianifica(q) {
    const a = API(); if (!a) return { passi: [], da: "nessuna" };
    const F = a.figure();
    if (a.haIA && a.haIA()) {
      try {
        const sis = "Sei il capo di uno studio multidisciplinare in provincia di Caserta. Dividi l'INCARICO in al massimo 5 passi. Rispondi SOLO con un array JSON, senza altro testo. Ogni passo: {\"tipo\":\"biblioteca\" oppure \"tecnico:<id>\",\"ruolo\":\"cercatore\" (trova i fatti con le fonti) oppure \"redattore\" (scrive la bozza dai fatti trovati),\"cosa\":\"cosa deve fare, in una frase\",\"dip\":[numeri dei passi (1,2,…) che deve leggere prima]}. Usa al massimo un passo \"biblioteca\" (ricerca nei documenti caricati) e al massimo 3 passi di tecnico. Id ammessi: " + F.map((f) => f.id + " (" + f.nome + ")").join(", ") + ".";
        const r = await a.rispondi("INCARICO: " + q, { senzaStoria: true, sistema: sis, web: false });
        const m = /\[[\s\S]*\]/.exec(String(r.testo || "")), arr = m ? JSON.parse(m[0]) : null, P = pulisciPiano(arr, F);
        if (P.some((p) => p.tipo.startsWith("tecnico:"))) return { passi: P, da: "ia" };
      } catch (e) { /* piano fisso */ }
    }
    return { passi: pianoFisso(q, a), da: "fisso" };
  }
  const nRichieste = (passi, ctrl) => { const t = passi.filter((p) => p.tipo.startsWith("tecnico:")).length; return t * (ctrl === false ? 1 : 2) + 1; };

  // ---------- esecuzione ----------
  const fontiDa = (t) => { const F = []; (String(t).match(/https?:\/\/[^\s)\]>"']+/g) || []).forEach((u) => { if (!F.includes(u)) F.push(u); }); (String(t).match(/\(Biblioteca:[^)]+\)/g) || []).forEach((u) => { if (!F.includes(u)) F.push(u); }); return F.slice(0, 6); };
  function statoFinale(inc) {
    const n = inc.passi.length, fatti = inc.passi.filter((p) => p.stato === "fatto").length;
    if (!n) return "errore";
    if (fatti === n) return "finito";
    return "incompleto";
  }
  async function eseguiPasso(inc, p) {
    const a = API();
    p.stato = "corso"; p.ris = ""; p.fonti = []; p.dubbi = ""; salvaUno(inc); render();
    try {
      if (p.tipo === "biblioteca") {
        const B = window.BIBLIO;
        if (!B || !B.cerca) throw new Error("Biblioteca non disponibile");
        const R = (await B.cerca(inc.q, { riservati: false, n: 4 })).filter((r) => r.s >= 2.5);
        p.ris = R.length ? R.map((r, i) => `[B${i + 1}] ${r.nome}, ${r.rif || "p. " + r.pag}: ${String(r.t).slice(0, 500)}`).join("\n") : "Nessun documento della Biblioteca c'entra con la richiesta.";
        p.fonti = R.map((r) => `(Biblioteca: ${r.nome}, ${r.rif || "p. " + r.pag})`).slice(0, 6);
        p.stato = "fatto"; // anche «niente trovato» è un risultato vero della ricerca
      } else {
        const fid = p.tipo.split(":")[1], f = a.figure().find((x) => x.id === fid);
        if (!f) throw new Error("Tecnico non trovato");
        const prima = (p.dip || []).map((d) => inc.passi.find((x) => x.id === d)).filter((x) => x && x.stato === "fatto" && x.ris).map((x) => `RISULTATO DEL PASSO «${x.chi}»:\n${String(x.ris).slice(0, 1500)}`).join("\n\n");
        const sis = `Sei ${f.nome} in uno studio multidisciplinare in provincia di Caserta. Il tuo mestiere: ${String(f.ruolo || "").slice(0, 600)}\nFai SOLO il passo che ti è affidato, dal punto di vista del tuo mestiere, in massimo 250 parole. Cita la fonte (norma con articolo, o link) di ogni affermazione importante. Se non sei sicuro scrivi «DA VERIFICARE» e perché. Non inventare numeri.${p.ruolo === "redattore" ? "\nRUOLO REDATTORE: scrivi la bozza (relazione, lettera o parere) usando SOLO i fatti dei passi precedenti; non aggiungere fatti nuovi e mantieni le loro fonti. Se manca un'informazione scrivilo." : "\nRUOLO CERCATORE: cerca sul web e nelle fonti ufficiali i fatti che servono e riportali con la fonte, senza opinioni e senza scrivere la bozza finale."}`;
        const dom = `INCARICO: ${inc.q}\n\nIL TUO PASSO: ${p.cosa}${prima ? "\n\n" + prima : ""}`;
        const r = await a.rispondi(dom, { senzaStoria: true, sistema: sis, web: p.ruolo !== "redattore", fig: fid });
        const t = String((r && r.testo) || "").trim();
        if (t.length < MIN_RIS) throw new Error("risposta troppo corta o vuota");
        p.ris = t; p.fonti = fontiDa(t); p.modello = (r && r.modello) || "";
        p.dubbi = p.fonti.length ? "" : "senza fonte: da verificare";
        p.stato = "fatto";
        if (inc.ctrl !== false && a.controlla) {
          try {
            const c = await a.controlla(t, { evita: p.modello, max: 3 });
            p.ctrl = { esito: c.esito, punti: c.punti || [], mod: c.mod || "" };
            if (c.esito === "dubbio") p.dubbi = ((p.dubbi ? p.dubbi + " · " : "") + "il controllore ha dubbi: " + (c.punti || []).join("; ")).slice(0, 500);
            else if (c.esito !== "ok") p.ctrl.esito = "non controllato";
          } catch (e) { p.ctrl = { esito: "non controllato", punti: [], mod: "" }; }
        }
      }
    } catch (e) { p.stato = "errore"; p.ris = ""; p.dubbi = String(e && e.message ? e.message : "errore"); }
    salvaUno(inc); render();
  }
  async function sintesi(inc) {
    const a = API(), buoni = inc.passi.filter((p) => p.stato === "fatto" && p.tipo !== "biblioteca" && p.ris);
    const testo = (s) => `INCARICO: ${inc.q}\n\n${s}`;
    const fisso = () => buoni.map((p) => `• ${p.chi}: ${String(p.ris).split("\n")[0].slice(0, 220)}`).join("\n") || "Nessun tecnico ha risposto.";
    if (buoni.length < 1) return fisso();
    try {
      const sis = "Sei il capo di uno studio multidisciplinare in provincia di Caserta. Hai i risultati dei passi di un incarico. Scrivi in massimo 200 parole: COSA FARE PER PRIMO, COSA VERIFICARE, DOVE I TECNICI NON CONCORDANO. Usa solo ciò che c'è nei risultati; se un passo è fallito o il controllore ha dubbi dillo chiaramente.";
      const r = await a.rispondi(testo(inc.passi.map((p) => `PASSO «${p.chi}» (${p.stato}${p.ctrl && p.ctrl.esito === "dubbio" ? ", IL CONTROLLORE HA DUBBI: " + p.ctrl.punti.join("; ") : ""}): ${String(p.ris || p.dubbi || "").slice(0, 1200)}`).join("\n\n")), { senzaStoria: true, sistema: sis, web: false });
      const t = String((r && r.testo) || "").trim(); return t.length >= 40 ? t : fisso();
    } catch (e) { return fisso(); }
  }
  async function esegui(inc) {
    const a = API(); if (!a || S.corso) return;
    if (a.riservato()) { S.msg = "Modalità riservata accesa: gli incarichi usano IA online, quindi non partono."; render(); return; }
    S.corso = true; S.fermaTu = false; S.msg = ""; inc.stato = "in corso"; salvaUno(inc); render();
    try {
      for (const p of inc.passi) {
        if (S.fermaTu) break;
        if (p.stato === "fatto") continue; // «Riprendi» salta ciò che è già fatto
        const manca = (p.dip || []).map((d) => inc.passi.find((x) => x.id === d)).filter((x) => x && x.stato !== "fatto");
        if (manca.length && manca.every((x) => x.stato === "errore")) { p.stato = "saltato"; p.dubbi = "salta: il passo da cui dipende non è riuscito"; salvaUno(inc); continue; }
        await eseguiPasso(inc, p);
      }
      if (S.fermaTu) { inc.stato = "fermo"; }
      else {
        S.msg = "Il capo scrive la sintesi…"; render();
        inc.sintesi = await sintesi(inc);
        inc.stato = statoFinale(inc); inc.eseguito = Date.now();
        const nonOk = inc.passi.filter((p) => p.stato !== "fatto").length;
        const dub = inc.passi.filter((p) => p.ctrl && p.ctrl.esito === "dubbio").length;
        inc.esito = inc.stato === "finito" ? (dub ? "Completo, ma " + dub + (dub === 1 ? " passo da verificare" : " passi da verificare") : "Completo") : "Incompleto: " + nonOk + (nonOk === 1 ? " passo non riuscito" : " passi non riusciti");
        if (window.Eventi) window.Eventi.emit("incarico.finito", { testo: `Incarico «${inc.q.slice(0, 50)}»: ${inc.esito}` });
        if (window.Registro && window.Registro.annota) window.Registro.annota("incarico", `${inc.esito}: ${inc.q.slice(0, 60)}`);
      }
    } catch (e) { inc.stato = "fermo"; }
    finally { S.corso = false; S.msg = ""; salvaUno(inc); render(); }
  }
  function riprendi(inc) { inc.passi.forEach((p) => { if (p.stato === "errore" || p.stato === "saltato" || p.stato === "corso") { p.stato = "attesa"; p.dubbi = ""; } }); inc.esito = ""; return esegui(inc); }

  // ---------- pannello ----------
  const ETI = { attesa: "⏳ in attesa", corso: "⚙️ al lavoro", fatto: "✅ fatto", errore: "❌ non riuscito", saltato: "⏭️ saltato" };
  const ETI_INC = { pianificato: "da avviare", "in corso": "in corso", fermo: "fermo", finito: "finito", incompleto: "incompleto", errore: "errore" };
  function scheda(inc) {
    const ok = inc.passi.filter((p) => p.stato === "fatto").length;
    return `<div class="ass-scheda" data-inc-id="${esc(inc.id)}"><b>📌 ${esc(inc.q.slice(0, 120))}</b><br><small class="ass-nota">${esc(ETI_INC[inc.stato] || inc.stato)}${inc.esito ? " · " + esc(inc.esito) : ""} · ${ok} di ${inc.passi.length} passi</small>
      ${inc.passi.map((p) => `<div class="bib-r" data-inc-passo="${esc(p.id)}"><b>${esc(p.chi)}</b>${p.ruolo ? ` <small class="ass-nota">· ${p.ruolo === "redattore" ? "redattore" : "cercatore"}</small>` : ""} <small class="ass-nota">${ETI[p.stato] || p.stato}</small><br><small>${esc(p.cosa)}</small>${p.dip && p.dip.length ? `<br><small class="ass-nota">legge: ${esc(p.dip.join(", "))}</small>` : ""}
        ${p.stato === "fatto" && p.ris ? `<details><summary>Risultato</summary><p style="white-space:pre-wrap">${esc(p.ris)}</p>${p.fonti && p.fonti.length ? `<small class="ass-nota">Fonti: ${esc(p.fonti.join(" · "))}</small>` : ""}${p.dubbi ? `<br><small class="ass-nota">⚠️ ${esc(p.dubbi)}</small>` : ""}</details><small class="ass-nota" data-inc-ctrl>${p.ctrl ? (p.ctrl.esito === "ok" ? "✅ ricontrollato da " + esc(p.ctrl.mod || "un'altra IA") : p.ctrl.esito === "dubbio" ? "⚠️ il controllore ha dubbi: da verificare" : "🔍 non controllato") : ""}</small>` : ""}${p.stato === "errore" || p.stato === "saltato" ? `<br><small class="ass-nota">⚠️ ${esc(p.dubbi || "")}</small>` : ""}</div>`).join("")}
      ${inc.sintesi ? `<p><b>Sintesi del capo</b></p><p style="white-space:pre-wrap" data-inc-sint>${esc(inc.sintesi)}</p>` : ""}
      <div class="ass-az">${inc.stato === "pianificato" ? `<button class="mini" data-inc-vai${S.corso ? " disabled" : ""}>▶ Avvia (${nRichieste(inc.passi, inc.ctrl)} richieste all'IA)</button>` : ""}${(inc.stato === "fermo" || inc.stato === "incompleto") && !S.corso ? `<button class="mini" data-inc-riprendi>↻ Riprendi i passi non finiti</button>` : ""}${S.corso && S.sel === inc.id ? `<button class="mini" data-inc-ferma>■ Ferma</button>` : ""}${inc.sintesi && inc.stato !== "pianificato" && !S.corso ? `<button class="mini" data-inc-pratica>📎 Salva nella pratica…</button>` : ""}<button class="mini" data-inc-del>🗑</button></div></div>`;
  }
  function render() {
    const o = $("#inc-ov"); if (!o) return;
    const att = document.activeElement && document.activeElement.id, pos = att && document.activeElement.selectionStart;
    const L = lg().slice().reverse(), cur = S.sel && lg().find((x) => x.id === S.sel);
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>📌 Incarichi</b><button class="mini" data-inc-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Scrivi un lavoro complesso: l'app prepara un piano a passi e te lo mostra. Parte solo quando premi «Avvia». Scrivi senza nomi o indirizzi dei clienti.</p>
      <textarea class="ass-in" id="inc-q" rows="3" placeholder="Es. Un cliente vuole ristrutturare un capannone e cambiare la destinazione d'uso: cosa serve, in che ordine?">${esc(S.q)}</textarea>
      <label class="ass-nota"><input type="checkbox" id="inc-ctrl"${S.ctrl === false ? "" : " checked"}> Fai ricontrollare ogni risposta da un'altra IA (+1 richiesta per tecnico)</label>
      <div class="ass-az"><button class="mini" data-inc-piano${S.corso ? " disabled" : ""}>Prepara il piano</button></div>
      ${S.msg ? `<p class="ass-nota" data-inc-msg>${esc(S.msg)}</p>` : ""}${cur ? scheda(cur) : ""}
      ${!cur && L.length ? `<h3 class="bib-h">I tuoi incarichi</h3>${L.map((x) => `<div class="bib-r"><b>${esc(x.q.slice(0, 80))}</b><br><small class="ass-nota">${esc(ETI_INC[x.stato] || x.stato)}${x.esito ? " · " + esc(x.esito) : ""}</small> <button class="mini" data-inc-apri="${esc(x.id)}">Apri</button></div>`).join("")}` : ""}
      ${cur ? `<div class="ass-az"><button class="mini" data-inc-lista>← Tutti gli incarichi</button></div>` : ""}</div>`;
    if (att && $("#" + att)) { const e = $("#" + att); e.focus(); try { e.setSelectionRange(pos, pos); } catch (x) {} }
  }
  function apri(testo) {
    let o = $("#inc-ov");
    if (!o) { o = document.createElement("div"); o.id = "inc-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Incarichi"); document.body.appendChild(o); document.body.style.overflow = "hidden"; }
    if (typeof testo === "string" && testo.trim()) { S.q = testo.trim(); S.sel = null; }
    render();
  }
  function chiudi() { const o = $("#inc-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  async function preparaPiano() {
    const a = API(); if (!a || S.corso) return; const q = maschera(($("#inc-q") || {}).value || S.q).trim(); S.q = q;
    if (a.riservato()) { S.msg = "Modalità riservata accesa: gli incarichi usano IA online, quindi non partono."; render(); return; }
    if (q.length < 15) { S.msg = "Scrivi il lavoro un po' più per esteso."; render(); return; }
    S.msg = "Preparo il piano…"; render();
    const r = await pianifica(q);
    if (!r.passi.length) { S.msg = "Non sono riuscito a preparare un piano."; render(); return; }
    const cc = $("#inc-ctrl"); if (cc) S.ctrl = cc.checked;
    const inc = { ctrl: S.ctrl, id: nuovoId(), q, creato: Date.now(), stato: "pianificato", passi: r.passi, sintesi: "", da: r.da };
    salvaUno(inc); S.sel = inc.id; S.msg = r.da === "fisso" ? "Piano semplice (l'IA non ha risposto): Biblioteca e due tecnici." : ""; render();
  }
  // un incarico rimasto «in corso» (app chiusa a metà) diventa «fermo»: i passi finiti restano
  function sistemaAlCaricamento() { const L = lg(); let m = false; L.forEach((x) => { if (x.stato === "in corso") { x.stato = "fermo"; x.passi.forEach((p) => { if (p.stato === "corso") p.stato = "attesa"; }); m = true; } }); if (m) sv(L); }

  document.addEventListener("input", (e) => { if (e.target.id === "inc-q") S.q = e.target.value; });
  document.addEventListener("change", (e) => { if (e.target.id === "inc-ctrl") S.ctrl = e.target.checked; });
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s); let t;
    if (b("[data-incarichi]")) { apri(); return; }
    if (!b("#inc-ov")) return;
    const q = $("#inc-q"); if (q) S.q = q.value;
    if (b("[data-inc-x]")) { chiudi(); return; }
    if (b("[data-inc-piano]")) { preparaPiano(); return; }
    if ((t = b("[data-inc-apri]"))) { S.sel = t.dataset.incApri; render(); return; }
    if (b("[data-inc-lista]")) { S.sel = null; render(); return; }
    const cur = S.sel && lg().find((x) => x.id === S.sel); if (!cur) return;
    if (b("[data-inc-vai]")) { esegui(cur); return; }
    if (b("[data-inc-riprendi]")) { riprendi(cur); return; }
    if (b("[data-inc-ferma]")) { S.fermaTu = true; return; }
    if (b("[data-inc-del]")) { if (S.corso) return; sv(lg().filter((x) => x.id !== cur.id)); S.sel = null; render(); return; }
    if (b("[data-inc-pratica]")) {
      if (!window.Approvazioni) return;
      const primo = String(cur.sintesi || "").match(/COSA FARE PER PRIMO\W{0,6}([^\n]{12,260})/i), dopo = primo && /^completo/i.test(cur.esito || "") || primo && /da verificare/i.test(cur.esito || "") ? { da: "Incarichi", titolo: "Da fare per primo: " + primo[1].replace(/^[\s:*\-–]+/, "").slice(0, 90), dettaglio: "Dall'incarico «" + cur.q.slice(0, 60) + "». Non è stato verificato da una persona: controlla prima.", tipo: "compito", dati: { testo: primo[1].replace(/^[\s:*\-–]+/, "").slice(0, 160) } } : null;
      window.Approvazioni.proponi({ da: "Incarichi", titolo: "Salva l'incarico nella pratica", dettaglio: String(cur.sintesi).slice(0, 300), tipo: "fatto", dati: { testo: `Incarico «${cur.q.slice(0, 80)}» (${cur.esito || "da completare"}): ${String(cur.sintesi).slice(0, 700)}` }, dopo });
      S.msg = "Proposta messa nella coda delle approvazioni: scegli tu la pratica."; render(); return;
    }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && chiudi()) e.preventDefault(); });
  sistemaAlCaricamento();
  window.Orchestra = { apri, chiudi, _pianifica: pianifica, _pulisci: pulisciPiano, _stato: S, _lista: lg };
})();
