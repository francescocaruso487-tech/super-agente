/* 👁 Guarda questa schermata (v457) — idea presa dal progetto Joyride (MIT, fun.inc), rifatta a modo nostro.
   Joyride manda schermo e microfono a OpenAI; qui NO: dalla schermata si prende solo il TESTO, i nomi dei clienti, i codici fiscali,
   gli indirizzi, i telefoni, le email e le chiavi lunghe diventano segnaposto PRIMA dell'invio (regola 4), e a rispondere sono le IA gratuite dell'app
   (nell'ordine di sempre, `assRispondi`). Niente di tutto questo parte da solo: si invia solo quando tocchi «Chiedi».
   · un tocco sul tasto rotondo = accende o spegne il tecnico: ti ascolta, guarda la schermata che hai davanti, risponde PARLANDO e poi
     ti riascolta, finché non tocchi di nuovo (o dici «basta»)
   · pressione lunga = impostazioni e domanda scritta (con la schermata, il testo coperto, voce e tasto)
   Non legge mappe, foto e disegni: solo il testo (lo dice sempre). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lg = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const sc = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* spazio finito */ } };
  const NOMI = { home: "Home", novita: "Notizie", studio: "Studio", archivio: "Cerca", altro: "Altro" };
  const MAX = 6000;
  const S = { prev: "home", cat: null, domanda: "", risposta: "", err: "", stato: "", rec: null, parla: false, tok: 0, tokV: 0, tokA: 0, attivo: false, sr: null, sil: 0, b: null, avviso: "" };
  const fabOn = () => lg("guarda_fab", "1") !== "0";
  const vocOn = () => lg("guarda_voce", "1") !== "0";
  const maniOn = () => lg("guarda_mani", "1") !== "0";
  // ---- ricordo l'ultima schermata «vera» (non Altro), per poterci tornare dalla riga di Altro ----
  const tabOra = () => document.body.dataset.tab || "home";
  const nota = () => { const t = tabOra(); if (t !== "altro") S.prev = t; };
  try { new MutationObserver(nota).observe(document.body, { attributes: true, attributeFilter: ["data-tab"] }); } catch (e) { /* vecchio browser */ }
  nota();
  // ---- 1) il testo della schermata ----
  const visibile = (el) => { if (!el || !el.getClientRects().length) return false; const cs = getComputedStyle(el); return cs.display !== "none" && cs.visibility !== "hidden"; };
  function elementoSchermata() {
    const ov = [...document.querySelectorAll(".sk-ov,[id$='-ov']")].filter((e) => e.id !== "guarda-ov" && !e.classList.contains("pp-ov") && visibile(e));
    if (ov.length) { const e = ov[ov.length - 1]; const t = (e.querySelector("h1,h2,h3,.sk-t,header b") || {}).textContent; return { el: e, nome: (t || "Pannello aperto").trim().slice(0, 60) }; }
    const t = tabOra(); return { el: $("#tab-" + t) || document.body, nome: NOMI[t] || t };
  }
  function catturaTesto() {
    const { el, nome } = elementoSchermata();
    let t = String(el.innerText || el.textContent || "").replace(/[ \t\u00a0]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    const lungo = t.length > MAX; if (lungo) t = t.slice(0, MAX);
    return { nome, testo: t, lungo };
  }
  // i dati personali diventano segnaposto: se la maschera non c'è, NON si invia niente
  const maschera = (t) => (typeof window.assMascheraTutto === "function" ? window.assMascheraTutto(t) : null);
  // ---- 2) la domanda all'IA (la stessa per il pannello e per il tecnico che ascolta) ----
  async function domandaIA(dom, cat, corto) {
    if (typeof window.assRispondi !== "function") throw new Error("Lo Studio non è ancora pronto: aspetta un attimo e riprova.");
    const q = (cat ? `Sto guardando una schermata dell'app dello studio («${cat.nome}»). Ecco il testo che compare, con i dati personali già sostituiti da segnaposto:\n"""\n${cat.sicuro}\n"""\n` : "") +
      (dom || "Spiegami cosa sto guardando e dimmi cosa devo controllare o fare adesso.") +
      `\nRispondi in italiano semplice e breve (${corto ? "al massimo 5 frasi, parlato, senza elenchi né simboli" : "al massimo 8 righe, niente tabelle"}). Se serve qualcosa che si vede solo nelle immagini o nelle mappe, dimmelo.`;
    return chiamaIA(q);
  }
  async function chiamaIA(q) {
    if (typeof window.assRispondi !== "function") throw new Error("Lo Studio non è ancora pronto: aspetta un attimo e riprova.");
    let riservato = false; try { riservato = JSON.parse(lg("ass_riservato", "false")) === true; } catch (e) { /* valore strano: non riservato */ }
    const r = await window.assRispondi(q, riservato ? { senzaStoria: true, chatD: true } : { senzaStoria: true }); // «riservato» = risponde solo l'IA del telefono, niente online
    return String((r && r.testo) || r || "").trim() || "Nessuna risposta: riprova tra poco.";
  }
  const messaggioErrore = (e) => "Nessuna IA ha risposto" + (e && e.message ? " (" + String(e.message).slice(0, 120) + ")" : "") + ". Controlla le chiavi in «Strumenti IA».";
  async function chiedi() {
    const campo = $("#gd-q"); S.domanda = campo ? campo.value.trim() : S.domanda;
    if (S.rec) { S.err = "Prima tocca «Ho finito» sul microfono."; ridisegna(); return; }
    const dom = maschera(S.domanda || ""), schermo = S.cat ? S.cat.sicuro : "";
    if (dom == null || (S.cat && schermo == null)) { S.err = "Non riesco a coprire i dati personali, quindi non invio niente."; ridisegna(); return; }
    const tok = ++S.tok; S.stato = "pensa"; S.err = ""; S.risposta = ""; ferma(); ridisegna();
    try { const t = await domandaIA(dom, S.cat); if (tok !== S.tok) return; S.risposta = t; S.stato = ""; }
    catch (e) { if (tok !== S.tok) return; S.stato = ""; S.err = messaggioErrore(e); }
    ridisegna();
  }
  // ---- 3) voce: dettatura per il pannello (Whisper se scelto, altrimenti quella del telefono) ----
  const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
  function dettatura(fine) {
    const comeWhisper = window.Whisper && ((Whisper.motore() === "whisper") || (Whisper.motore() === "cloudflare" && Whisper.cloudflare())) && Whisper.disponibile();
    if (comeWhisper) {
      S.rec = { stop: () => { S.rec = null; S.stato = "trascrivo"; ridisegna(); Whisper.ferma(() => {}).then((t) => { S.stato = ""; fine(t || ""); }).catch((e) => { S.stato = ""; S.err = "Whisper: " + (e && e.message ? e.message : e); fine(""); }); } };
      Whisper.avvia().then(ridisegna).catch((e) => { S.rec = null; S.err = /denied|allowed/i.test(String(e)) ? "Consenti all'app l'uso del microfono." : "Microfono non disponibile: " + e; ridisegna(); });
      return true;
    }
    const R = SR(); if (!R) { S.err = "La dettatura non è disponibile qui: usa il microfono della tastiera."; return false; }
    const r = new R(); let tx = "", er = ""; r.lang = "it-IT"; r.interimResults = false; r.continuous = true;
    r.onresult = (ev) => { tx = ""; for (let k = 0; k < ev.results.length; k++) tx += ev.results[k][0].transcript + " "; };
    r.onerror = (ev) => { er = ev.error || ""; if (er === "not-allowed" || er === "service-not-allowed") S.err = "Consenti all'app l'uso del microfono."; };
    r.onend = () => { S.rec = null; if (!tx.trim() && er && !S.err) S.err = "Il microfono si è fermato senza sentire niente (" + er + ")."; fine(tx.trim()); };
    S.rec = { stop: () => { try { r.stop(); } catch (e) { S.rec = null; fine(tx.trim()); } } };
    try { r.start(); } catch (e) { S.rec = null; S.err = "Microfono non disponibile."; return false; }
    return true;
  }
  function parla() {
    if (S.rec) { S.rec.stop(); return; }
    ferma(); const campo = $("#gd-q"), base = campo ? campo.value.trim() : "";
    dettatura((t) => { S.domanda = ((base ? base + " " : "") + t).replace(/\s+/g, " ").trim(); ridisegna(); });
    ridisegna();
  }
  // ---- 4) la voce che risponde ----
  // Una frase alla volta, come il lettore dell'app (ass-voce.js): ogni frase parte quando finisce la precedente, con una guardia se il
  // telefono non avvisa la fine. Dopo uno stop si aspetta un attimo prima di riparlare (su Android un «cancel» seguito subito da «speak» perde la voce).
  const pulisci = (t) => String(t || "").replace(/^_?ℹ️.*$/gm, "").replace(/\{\{[^}]+\}\}/g, " ").replace(/[*_#>`|]+/g, " ").replace(/\p{Extended_Pictographic}/gu, " ").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim();
  const frasi = (t) => (pulisci(t).match(/[^.!?;:]+[.!?;:]*\s*/g) || []).map((x) => x.trim()).filter((x) => x.replace(/[^\wà-ÿ]/g, "").length > 1).reduce((a, x) => { const l = a[a.length - 1]; if (l !== undefined && (l + " " + x).length < 170) a[a.length - 1] = l + " " + x; else a.push(x); return a; }, []);
  let vf = null; // chiude la lettura in corso
  function ferma() { S.tokV++; if ("speechSynthesis" in window) try { speechSynthesis.cancel(); } catch (e) { /* niente voce */ } S.parla = false; const f = vf; vf = null; if (f) f(); }
  function parlaTesto(testo) {
    return new Promise((ok) => {
      const SY = window.speechSynthesis; S.avviso = "";
      if (!SY) { S.avviso = "Questo telefono non ha la voce: leggi la risposta sullo schermo."; ok(); return; }
      ferma(); const mio = S.tokV, pezzi = frasi(testo); if (!pezzi.length) { ok(); return; }
      let i = 0, chiusa = false; const fine = () => { if (chiusa) return; chiusa = true; if (S.tokV === mio) { S.parla = false; vf = null; } ok(); };
      vf = fine; S.parla = true;
      const dire = () => {
        if (chiusa || S.tokV !== mio) return; if (i >= pezzi.length) { fine(); return; }
        const u = new SpeechSynthesisUtterance(pezzi[i]), v = SY.getVoices().find((x) => x.lang.replace("_", "-").toLowerCase().startsWith("it")); u.lang = "it-IT"; if (v) u.voice = v;
        let partita = false, passata = false, guardia = null;
        const avanti = () => { if (passata || chiusa || S.tokV !== mio) return; passata = true; clearTimeout(guardia); i++; dire(); };
        u.onstart = () => { partita = true; };
        u.onend = avanti;
        u.onerror = (e) => { if (e && /interrupted|canceled/.test(e.error || "")) return; if (i === 0 && !partita) { S.avviso = "La voce del telefono non è partita (" + ((e && e.error) || "errore") + "): leggi la risposta sullo schermo."; fine(); return; } avanti(); };
        guardia = setTimeout(() => { if (i === 0 && !partita) { S.avviso = "La voce del telefono non è partita: controlla il volume e che sia installata una voce italiana. Intanto leggi la risposta sullo schermo."; try { SY.cancel(); } catch (e) { /* ok */ } fine(); } else avanti(); }, i === 0 ? 4500 : pezzi[i].length * 90 + 3500);
        try { SY.resume(); } catch (e) { /* ok */ } SY.speak(u);
      };
      setTimeout(dire, 160);
    });
  }
  function leggi() { if (!S.risposta) return; parlaTesto(S.risposta).then(() => { ridisegna(); }); ridisegna(); }
  // ---- 5) il tecnico che ascolta (un tocco sul tasto rotondo) ----
  const bollaDisegna = () => {
    let b = $("#gd-bolla"); const x = S.b;
    if (!x) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("div"); b.id = "gd-bolla"; b.setAttribute("role", "status"); b.setAttribute("aria-live", "polite"); document.body.appendChild(b); }
    b.innerHTML = `${x.fase ? `<small>${esc(x.fase)}</small>` : ""}${x.testo ? `<div class="gd-b-t">${esc(x.testo)}</div>` : ""}${x.avviso ? `<div class="gd-b-a">${esc(x.avviso)}</div>` : ""}`;
  };
  const mostra = (fase, testo, avviso) => { S.b = { fase, testo: testo || "", avviso: avviso || "" }; bollaDisegna(); };
  function segnaFab() { const b = $("#gd-fab"); if (!b) return; b.classList.toggle("gd-on", S.attivo); b.setAttribute("aria-pressed", S.attivo ? "true" : "false"); }
  function fermaAscolto() { const r = S.sr; S.sr = null; if (r) { r.onend = null; r.onresult = null; r.onerror = null; try { r.abort ? r.abort() : r.stop(); } catch (e) { /* già fermo */ } } }
  function spegni(msg) {
    S.attivo = false; S.tokA++; fermaAscolto(); ferma(); segnaFab(); if (window.GuardaMani) window.GuardaMani.azzera();
    if (msg) { const m = { fase: "", testo: msg, avviso: "" }; S.b = m; bollaDisegna(); setTimeout(() => { if (!S.attivo && S.b === m) { S.b = null; bollaDisegna(); } }, 5000); } else { S.b = null; bollaDisegna(); }
  }
  function attiva() {
    if (!SR()) { apri(); S.err = "Il microfono per parlare non è disponibile qui: scrivi la domanda nel riquadro."; ridisegna(); return; }
    if ($("#guarda-ov")) chiudi();
    if (window.GuardaMani) window.GuardaMani.azzera();
    S.attivo = true; S.sil = 0; S.ultima = ""; segnaFab(); ascoltaTurno();
  }
  function ascoltaTurno() {
    if (!S.attivo) return; const tk = ++S.tokA; fermaAscolto();
    mostra("Ti ascolto… parla pure", S.ultima || "", S.avviso);
    const R = SR(), r = new R(); let tx = "", er = ""; r.lang = "it-IT"; r.continuous = false; r.interimResults = true;
    r.onresult = (ev) => { tx = ""; for (let k = 0; k < ev.results.length; k++) tx += ev.results[k][0].transcript + " "; if (tk === S.tokA && S.attivo) mostra("Ti ascolto…", tx.trim()); };
    r.onerror = (ev) => { er = ev.error || ""; };
    r.onend = () => {
      if (S.sr === r) S.sr = null; if (tk !== S.tokA || !S.attivo) return; const t = tx.trim();
      if (er === "not-allowed" || er === "service-not-allowed") { spegni("Consenti all'app l'uso del microfono, poi tocca di nuovo l'occhio."); return; }
      if (!t && er && er !== "no-speech" && er !== "aborted") { spegni("Il microfono si è fermato (" + er + "). Tocca di nuovo l'occhio per riprovare."); return; }
      if (!t) { if (++S.sil >= 3) { spegni("Non ti sento: ho spento il tecnico. Tocca l'occhio per riattivarlo."); return; } setTimeout(ascoltaTurno, 300); return; }
      S.sil = 0;
      if (/^\W*(basta|stop|spegniti|spegni|chiudi|grazie basta)\b/i.test(t)) { spegni("Spento."); return; }
      rispondiVoce(t, tk);
    };
    S.sr = r; try { r.start(); } catch (e) { spegni("Il microfono non parte: tocca di nuovo l'occhio."); }
  }
  async function rispondiVoce(t, tk) {
    mostra("Ci penso…", t);
    try {
      const cat = catturaTesto(); cat.sicuro = maschera(cat.testo); const dom = maschera(t);
      if (cat.sicuro == null || dom == null) throw new Error("Non riesco a coprire i dati personali, quindi non invio niente");
      let testo, leggibile;
      if (maniOn() && window.GuardaMani) { const r = await window.GuardaMani.turno(t, dom, cat, chiamaIA); testo = r.parla; leggibile = (r.testo || r.parla).replace(/\*\*/g, "").trim(); }
      else { testo = await domandaIA(dom, cat, true); leggibile = testo.replace(/^_?ℹ️.*$/gm, "").replace(/\*\*/g, "").replace(/^#+\s*/gm, "").trim(); }
      if (tk !== S.tokA || !S.attivo) return; S.ultima = "";
      S.ultima = leggibile; if (vocOn()) { mostra("Rispondo a voce", leggibile); await parlaTesto(testo); if (tk !== S.tokA || !S.attivo) return; mostra("", leggibile, S.avviso); } else mostra("", leggibile);
      setTimeout(() => { if (tk === S.tokA && S.attivo) ascoltaTurno(); }, 500);
    } catch (e) { if (tk !== S.tokA || !S.attivo) return; spegni(/dati personali/.test(String(e && e.message)) ? e.message + "." : messaggioErrore(e)); }
  }
  // ---- 6) pannello (pressione lunga): domanda scritta, impostazioni, cosa viene inviato ----
  function chiudi() { ferma(); S.tok++; if (S.rec) { try { S.rec.stop(); } catch (e) { /* già fermo */ } S.rec = null; } const o = $("#guarda-ov"); if (o) o.remove(); document.body.classList.remove("gd-aperto"); }
  function apri(opz = {}) {
    if (S.attivo) spegni();
    const cat = opz.senza ? null : catturaTesto();
    if (cat) cat.sicuro = maschera(cat.testo);
    Object.assign(S, { cat, domanda: "", risposta: "", err: "", stato: "" });
    if (cat && cat.sicuro == null) S.err = "Non riesco a coprire i dati personali: la schermata non verrà inviata.";
    let o = $("#guarda-ov"); if (!o) { o = document.createElement("div"); o.id = "guarda-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Guarda questa schermata"); document.body.appendChild(o); }
    document.body.classList.add("gd-aperto"); ridisegna();
  }
  function registroHtml() {
    const R = window.GuardaMani ? window.GuardaMani.registro().slice(-8).reverse() : []; if (!R.length) return "";
    return `<details class="gd-det"><summary>Cosa ha fatto il tecnico (${R.length})</summary><ul class="gd-reg">${R.map((x) => `<li>${esc(new Date(x.d).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }))} · ${esc(x.t)}</li>`).join("")}</ul>${window.GuardaMani.annullabili() ? `<button class="mini" data-gd-annulla>Annulla l'ultima cosa</button>` : ""}</details>`;
  }
  function ridisegna() {
    const o = $("#guarda-ov"); if (!o) return; const c = S.cat;
    const ascolta = !!S.rec, occupato = S.stato === "pensa" || S.stato === "trascrivo";
    o.innerHTML = `<div class="gd"><div class="gd-top"><b>Guarda questa schermata</b><button class="mini" data-gd-x>Chiudi</button></div>
      <p class="ass-nota">Un tocco sull'occhio accende il tecnico: ti ascolta, guarda la schermata e ti risponde a voce, finché lo tocchi di nuovo o dici «basta». Qui sotto puoi invece scrivere la domanda.</p>
      ${c ? `<p class="gd-sc"><b>${esc(c.nome)}</b> · ${c.testo.length} caratteri di testo${c.lungo ? " (solo l'inizio)" : ""}</p>` : `<p class="gd-sc">Domanda libera, senza schermata. <button class="mini" data-gd-prima>Guarda la schermata di prima</button></p>`}
      <p class="ass-nota">Legge solo il testo: mappe, foto e disegni non si vedono. Nomi dei clienti, codici fiscali, telefoni, email e indirizzi vengono coperti prima dell'invio (controlla comunque «Cosa viene inviato»).</p>
      <textarea id="gd-q" rows="3" placeholder="Che cosa vuoi sapere? (se lasci vuoto, ti spiego cosa stai guardando)">${esc(S.domanda)}</textarea>
      <div class="gd-az"><button class="mini${ascolta ? " gd-rec" : ""}" data-gd-parla>${ascolta ? "Ho finito" : "Parla"}</button><button class="mini ass-si" data-gd-chiedi${occupato || ascolta ? " disabled" : ""}>${S.stato === "pensa" ? "Il tecnico sta guardando…" : S.stato === "trascrivo" ? "Trascrivo…" : "Chiedi"}</button></div>
      ${ascolta ? `<p class="gd-sc">Ti ascolto… parla e poi tocca «Ho finito».</p>` : ""}${S.err ? `<p class="gd-err">${esc(S.err)}</p>` : ""}${S.avviso ? `<p class="gd-err">${esc(S.avviso)}</p>` : ""}
      ${S.risposta ? `<div class="gd-ris"><div class="gd-testo">${esc(S.risposta.replace(/^_?ℹ️.*$/gm, "").replace(/\*\*/g, "").replace(/^#+\s*/gm, "").trim())}</div><div class="gd-az"><button class="mini" data-gd-leggi>${S.parla ? "Ferma la voce" : "Leggi a voce"}</button><button class="mini" data-gd-copia>Copia</button></div></div>` : ""}
      ${c && c.sicuro != null ? `<details class="gd-det"><summary>Cosa viene inviato</summary><pre>${esc(c.sicuro)}</pre></details>` : ""}
      ${registroHtml()}
      <div class="gd-imp"><label><input type="checkbox" data-gd-opt="voce"${vocOn() ? " checked" : ""}> Il tecnico risponde a voce</label><label><input type="checkbox" data-gd-opt="mani"${maniOn() ? " checked" : ""}> Il tecnico può usare l'app al posto mio (le cose delicate le chiede a voce)</label><label><input type="checkbox" data-gd-opt="fab"${fabOn() ? " checked" : ""}> Tasto rotondo su ogni schermata</label></div></div>`;
    if (ascolta) { const q = $("#gd-q"); if (q) q.blur(); }
  }
  // ---- 7) tasto rotondo: tocco = accende/spegne il tecnico; pressione lunga = impostazioni ----
  function fab() {
    let b = $("#gd-fab");
    if (!fabOn()) { if (S.attivo) spegni(); if (b) b.remove(); return; }
    if (b) return; b = document.createElement("button"); b.id = "gd-fab"; b.type = "button"; b.setAttribute("aria-label", "Tecnico che ascolta: tocca per accendere o spegnere, tieni premuto per le impostazioni");
    b.innerHTML = `<svg class="ic" viewBox="0 0 24 24"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>`;
    let t = null, lungo = false;
    const via = () => { clearTimeout(t); t = null; };
    b.addEventListener("pointerdown", () => { lungo = false; via(); t = setTimeout(() => { lungo = true; t = null; if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) { /* niente vibrazione */ } apri(); }, 550); });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, via));
    b.addEventListener("contextmenu", (e) => e.preventDefault());
    b.addEventListener("click", () => { if (lungo) { lungo = false; return; } if (S.attivo) spegni("Spento."); else attiva(); });
    document.body.appendChild(b); segnaFab();
  }
  // ---- eventi ----
  document.addEventListener("click", (e) => {
    const t = e.target; if (!t || !t.closest) return;
    if (t.closest("[data-guarda]")) { e.preventDefault(); apri({ senza: true }); return; }
    if (!t.closest("#guarda-ov")) return;
    if (t.closest("[data-gd-x]")) { chiudi(); return; }
    if (t.closest("[data-gd-parla]")) { parla(); return; }
    if (t.closest("[data-gd-chiedi]")) { chiedi(); return; }
    if (t.closest("[data-gd-leggi]")) { if (S.parla) { ferma(); ridisegna(); } else leggi(); return; }
    if (t.closest("[data-gd-annulla]")) { window.GuardaMani.annulla().then((m) => { S.err = m; ridisegna(); }); return; }
    if (t.closest("[data-gd-copia]")) { try { navigator.clipboard.writeText(S.risposta); S.err = ""; } catch (x) { S.err = "Non riesco a copiare: seleziona il testo a mano."; } ridisegna(); return; }
    if (t.closest("[data-gd-prima]")) { chiudi(); if (window.vaiTab) window.vaiTab(S.prev); setTimeout(() => apri(), 450); return; }
  });
  document.addEventListener("input", (e) => { if (e.target && e.target.id === "gd-q") S.domanda = e.target.value; });
  document.addEventListener("change", (e) => {
    const o = e.target && e.target.dataset && e.target.dataset.gdOpt; if (!o) return;
    if (o === "mani") sc("guarda_mani", e.target.checked ? "1" : "0"); if (o === "voce") sc("guarda_voce", e.target.checked ? "1" : "0"); if (o === "fab") { sc("guarda_fab", e.target.checked ? "1" : "0"); fab(); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && $("#guarda-ov")) chiudi(); });
  // a pagina nascosta il microfono non resta acceso
  document.addEventListener("visibilitychange", () => { if (document.hidden && S.attivo) spegni(); });
  window.Guarda = { elemento: elementoSchermata, apri, chiudi, attiva, spegni, cattura: catturaTesto, maschera, stato: () => ({ ...S, rec: !!S.rec, sr: !!S.sr }), fab };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fab); else fab();
})();
