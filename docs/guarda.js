/* 👁 Guarda questa schermata (v457) — idea presa dal progetto Joyride (MIT, fun.inc), rifatta a modo nostro.
   Joyride manda schermo e microfono a OpenAI; qui NO: dalla schermata si prende solo il TESTO, i nomi dei clienti, i codici fiscali,
   gli indirizzi, i telefoni, le email e le chiavi lunghe diventano segnaposto PRIMA dell'invio (regola 4), e a rispondere sono le IA gratuite dell'app
   (nell'ordine di sempre, `assRispondi`). Niente di tutto questo parte da solo: si invia solo quando tocchi «Chiedi».
   · tocco sul tasto rotondo = guarda la schermata e scrivi/detta la domanda
   · pressione lunga sul tasto = parli subito, tocchi «Ho finito» e il tecnico risponde anche a voce
   Non legge mappe, foto e disegni: solo il testo (lo dice sempre). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lg = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const sc = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* spazio finito */ } };
  const NOMI = { home: "Home", novita: "Notizie", studio: "Studio", archivio: "Cerca", altro: "Altro" };
  const MAX = 6000;
  const S = { prev: "home", cat: null, domanda: "", risposta: "", err: "", stato: "", rec: null, voceAuto: false, parla: false, tok: 0 };
  const fabOn = () => lg("guarda_fab", "1") !== "0";
  const vocOn = () => lg("guarda_voce", "1") !== "0";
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
  // ---- 2) la domanda all'IA ----
  async function chiedi() {
    const campo = $("#gd-q"); S.domanda = campo ? campo.value.trim() : S.domanda;
    if (S.rec) { S.err = "Prima tocca «Ho finito» sul microfono."; ridisegna(); return; }
    if (typeof window.assRispondi !== "function") { S.err = "Lo Studio non è ancora pronto: aspetta un attimo e riprova."; ridisegna(); return; }
    const dom = maschera(S.domanda || ""), schermo = S.cat ? S.cat.sicuro : "";
    if (dom == null || (S.cat && schermo == null)) { S.err = "Non riesco a coprire i dati personali, quindi non invio niente."; ridisegna(); return; }
    const tok = ++S.tok; S.stato = "pensa"; S.err = ""; S.risposta = ""; ferma(); ridisegna();
    const q = (S.cat ? `Sto guardando una schermata dell'app dello studio («${S.cat.nome}»). Ecco il testo che compare, con i dati personali già sostituiti da segnaposto:\n"""\n${schermo}\n"""\n` : "") +
      (dom || "Spiegami cosa sto guardando e dimmi cosa devo controllare o fare adesso.") +
      `\nRispondi in italiano semplice e breve (al massimo 8 righe, niente tabelle). Se serve qualcosa che si vede solo nelle immagini o nelle mappe, dimmelo.`;
    try {
      let riservato = false; try { riservato = JSON.parse(lg("ass_riservato", "false")) === true; } catch (e) { /* valore strano: non riservato */ }
      const r = await window.assRispondi(q, riservato ? { senzaStoria: true, chatD: true } : { senzaStoria: true }); // «riservato» = risponde solo l'IA del telefono, niente online
      if (tok !== S.tok) return;
      S.risposta = String((r && r.testo) || r || "").trim() || "Nessuna risposta: riprova tra poco."; S.stato = "";
      if (S.voceAuto && vocOn()) leggi();
    } catch (e) { if (tok !== S.tok) return; S.stato = ""; S.err = "Nessuna IA ha risposto" + (e && e.message ? " (" + String(e.message).slice(0, 120) + ")" : "") + ". Controlla le chiavi in «Strumenti IA»."; }
    S.voceAuto = false; ridisegna();
  }
  // ---- 3) voce: dettatura (Whisper se scelto, altrimenti quella del telefono) e lettura ----
  const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
  function dettatura(fine) {
    const comeWhisper = window.Whisper && ((Whisper.motore() === "whisper") || (Whisper.motore() === "cloudflare" && Whisper.cloudflare())) && Whisper.disponibile();
    if (comeWhisper) {
      S.rec = { stop: () => { S.rec = null; S.stato = "trascrivo"; ridisegna(); Whisper.ferma(() => {}).then((t) => { S.stato = ""; fine(t || ""); }).catch((e) => { S.stato = ""; S.err = "Whisper: " + (e && e.message ? e.message : e); fine(""); }); } };
      Whisper.avvia().then(ridisegna).catch((e) => { S.rec = null; S.err = /denied|allowed/i.test(String(e)) ? "Consenti all'app l'uso del microfono." : "Microfono non disponibile: " + e; ridisegna(); });
      return true;
    }
    const R = SR(); if (!R) { S.err = "La dettatura non è disponibile qui: usa il microfono della tastiera."; return false; }
    const r = new R(); let tx = ""; r.lang = "it-IT"; r.interimResults = false; r.continuous = true;
    r.onresult = (ev) => { tx = ""; for (let k = 0; k < ev.results.length; k++) tx += ev.results[k][0].transcript + " "; };
    r.onerror = (ev) => { if (ev.error === "not-allowed" || ev.error === "service-not-allowed") S.err = "Consenti all'app l'uso del microfono."; };
    r.onend = () => { S.rec = null; fine(tx.trim()); };
    S.rec = { stop: () => { try { r.stop(); } catch (e) { S.rec = null; fine(tx.trim()); } } };
    try { r.start(); } catch (e) { S.rec = null; S.err = "Microfono non disponibile."; return false; }
    return true;
  }
  function parla() {
    if (S.rec) { S.rec.stop(); return; }
    ferma(); const campo = $("#gd-q"), base = campo ? campo.value.trim() : "";
    dettatura((t) => { const v = ((base ? base + " " : "") + t).replace(/\s+/g, " ").trim(); S.domanda = v; ridisegna(); if (S.voceAuto && v) chiedi(); else S.voceAuto = false; });
    ridisegna();
  }
  const pulisci = (t) => String(t || "").replace(/^_?ℹ️.*$/gm, "").replace(/\{\{[^}]+\}\}/g, " ").replace(/[*_#>`|]+/g, " ").replace(/\p{Extended_Pictographic}/gu, " ").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim();
  function leggi() {
    if (!("speechSynthesis" in window) || !S.risposta) return; ferma();
    const pezzi = (pulisci(S.risposta).match(/[^.!?;:]+[.!?;:]*\s*/g) || []).reduce((a, x) => { const l = a[a.length - 1]; if (l !== undefined && (l + x).length < 170) a[a.length - 1] = l + x; else a.push(x); return a; }, []);
    const v = speechSynthesis.getVoices().find((x) => x.lang.replace("_", "-").toLowerCase().startsWith("it")); S.parla = true;
    pezzi.forEach((p, i) => { const u = new SpeechSynthesisUtterance(p); u.lang = "it-IT"; if (v) u.voice = v; if (i === pezzi.length - 1) u.onend = () => { S.parla = false; ridisegna(); }; speechSynthesis.speak(u); });
    ridisegna();
  }
  function ferma() { if ("speechSynthesis" in window) speechSynthesis.cancel(); S.parla = false; }
  // ---- 4) pannello ----
  function chiudi() { ferma(); S.tok++; if (S.rec) { try { S.rec.stop(); } catch (e) { /* già fermo */ } S.rec = null; } const o = $("#guarda-ov"); if (o) o.remove(); document.body.classList.remove("gd-aperto"); }
  function apri(opz = {}) {
    const cat = opz.senza ? null : catturaTesto();
    if (cat) cat.sicuro = maschera(cat.testo);
    Object.assign(S, { cat, domanda: "", risposta: "", err: "", stato: "", voceAuto: !!opz.voce });
    if (cat && cat.sicuro == null) S.err = "Non riesco a coprire i dati personali: la schermata non verrà inviata.";
    let o = $("#guarda-ov"); if (!o) { o = document.createElement("div"); o.id = "guarda-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Guarda questa schermata"); document.body.appendChild(o); }
    document.body.classList.add("gd-aperto"); ridisegna(); if (opz.voce) setTimeout(parla, 120);
  }
  function ridisegna() {
    const o = $("#guarda-ov"); if (!o) return; const c = S.cat;
    const ascolta = !!S.rec, occupato = S.stato === "pensa" || S.stato === "trascrivo";
    o.innerHTML = `<div class="gd"><div class="gd-top"><b>Guarda questa schermata</b><button class="mini" data-gd-x>Chiudi</button></div>
      ${c ? `<p class="gd-sc"><b>${esc(c.nome)}</b> · ${c.testo.length} caratteri di testo${c.lungo ? " (solo l'inizio)" : ""}</p>` : `<p class="gd-sc">Domanda libera, senza schermata. <button class="mini" data-gd-prima>Guarda la schermata di prima</button></p>`}
      <p class="ass-nota">Legge solo il testo: mappe, foto e disegni non si vedono. Nomi dei clienti, codici fiscali, telefoni, email e indirizzi vengono coperti prima dell'invio (controlla comunque «Cosa viene inviato»).</p>
      <textarea id="gd-q" rows="3" placeholder="Che cosa vuoi sapere? (se lasci vuoto, ti spiego cosa stai guardando)">${esc(S.domanda)}</textarea>
      <div class="gd-az"><button class="mini${ascolta ? " gd-rec" : ""}" data-gd-parla>${ascolta ? "Ho finito" : "Parla"}</button><button class="mini ass-si" data-gd-chiedi${occupato || ascolta ? " disabled" : ""}>${S.stato === "pensa" ? "Il tecnico sta guardando…" : S.stato === "trascrivo" ? "Trascrivo…" : "Chiedi"}</button></div>
      ${ascolta ? `<p class="gd-sc">Ti ascolto… parla e poi tocca «Ho finito».</p>` : ""}${S.err ? `<p class="gd-err">${esc(S.err)}</p>` : ""}
      ${S.risposta ? `<div class="gd-ris"><div class="gd-testo">${esc(S.risposta.replace(/^_?ℹ️.*$/gm, "").replace(/\*\*/g, "").replace(/^#+\s*/gm, "").trim())}</div><div class="gd-az"><button class="mini" data-gd-leggi>${S.parla ? "Ferma la voce" : "Leggi a voce"}</button><button class="mini" data-gd-copia>Copia</button></div></div>` : ""}
      ${c && c.sicuro != null ? `<details class="gd-det"><summary>Cosa viene inviato</summary><pre>${esc(c.sicuro)}</pre></details>` : ""}
      <div class="gd-imp"><label><input type="checkbox" data-gd-opt="voce"${vocOn() ? " checked" : ""}> Leggi la risposta a voce quando parlo</label><label><input type="checkbox" data-gd-opt="fab"${fabOn() ? " checked" : ""}> Tasto rotondo su ogni schermata</label></div></div>`;
    if (ascolta) { const q = $("#gd-q"); if (q) q.blur(); }
  }
  // ---- 5) tasto rotondo: tocco = guarda; pressione lunga = parla subito ----
  function fab() {
    let b = $("#gd-fab");
    if (!fabOn()) { if (b) b.remove(); return; }
    if (b) return; b = document.createElement("button"); b.id = "gd-fab"; b.type = "button"; b.setAttribute("aria-label", "Guarda questa schermata (tieni premuto per parlare)");
    b.innerHTML = `<svg class="ic" viewBox="0 0 24 24"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>`;
    let t = null, lungo = false;
    const via = () => { clearTimeout(t); t = null; };
    b.addEventListener("pointerdown", () => { lungo = false; via(); t = setTimeout(() => { lungo = true; t = null; if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) { /* niente vibrazione */ } apri({ voce: true }); }, 550); });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, via));
    b.addEventListener("contextmenu", (e) => e.preventDefault());
    b.addEventListener("click", () => { if (lungo) { lungo = false; return; } apri(); });
    document.body.appendChild(b);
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
    if (t.closest("[data-gd-copia]")) { try { navigator.clipboard.writeText(S.risposta); S.err = ""; } catch (x) { S.err = "Non riesco a copiare: seleziona il testo a mano."; } ridisegna(); return; }
    if (t.closest("[data-gd-prima]")) { chiudi(); if (window.vaiTab) window.vaiTab(S.prev); setTimeout(() => apri(), 450); return; }
  });
  document.addEventListener("input", (e) => { if (e.target && e.target.id === "gd-q") S.domanda = e.target.value; });
document.addEventListener("change", (e) => {
    const o = e.target && e.target.dataset && e.target.dataset.gdOpt; if (!o) return;
    if (o === "voce") sc("guarda_voce", e.target.checked ? "1" : "0"); if (o === "fab") { sc("guarda_fab", e.target.checked ? "1" : "0"); fab(); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && $("#guarda-ov")) chiudi(); });
  window.Guarda = { apri, chiudi, cattura: catturaTesto, maschera, stato: () => ({ ...S, rec: !!S.rec }), fab };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fab); else fab();
})();
