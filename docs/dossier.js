/* 🧑‍🤝‍🧑 Dossier a più tecnici (v253, idea 31): una domanda complessa, 2-4 tecnici di mestieri diversi rispondono ognuno dal suo punto di vista
   (con ricerca web), poi il capo dello studio scrive una sintesi: dove concordano, dove divergono, cosa fare per primo, cosa verificare.
   Costa 1 richiesta per tecnico + 1: parte SOLO quando lo chiedi tu. Con la modalità riservata accesa non parte (le IA sono online).
   La domanda va scritta senza nomi, codici fiscali o indirizzi: l'app toglie comunque codici fiscali, email e telefoni. Dossier in ass_dossier (ultimi 20). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const API = () => window.DossierApi;
  const lg = () => { try { return JSON.parse(localStorage.getItem("ass_dossier") || "[]"); } catch (e) { return []; } };
  const sv = (L) => { try { localStorage.setItem("ass_dossier", JSON.stringify(L.slice(-20))); } catch (e) {} };
  const S = { q: "", sel: [], corso: false, ris: null, msg: "" };
  const maschera = (t) => String(t).replace(/\b[A-Z]{6}\d{2}[A-EHLMPRST]\d{2}[A-Z]\d{3}[A-Z]\b/gi, "{{CF}}").replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "{{EMAIL}}").replace(/(?<!\d)(\+?39)?\s?3\d{2}[\s.-]?\d{6,7}(?!\d)/g, "{{TEL}}");
  const sisTecnico = (f) => `Sei ${f.nome} in uno studio multidisciplinare in provincia di Caserta. Il tuo mestiere: ${String(f.ruolo || "").slice(0, 600)}\nRispondi alla domanda SOLO dal punto di vista del tuo mestiere, in massimo 150 parole: cosa dici, il rischio principale, cosa servirebbe verificare, con norme e articoli precisi. Se la domanda non è di tua competenza dillo in una riga. Non inventare norme o numeri: se non sei sicuro scrivilo.`;
  const SIS_CAPO = "Sei il capo di uno studio multidisciplinare in provincia di Caserta. Hai davanti le risposte di più tecnici alla stessa domanda. Scrivi una SINTESI in massimo 250 parole, con questi titoli: CONCORDANO su… / DIVERGONO su… (chi dice cosa) / COSA FARE PER PRIMO (massimo 3 passi) / DA VERIFICARE. Usa SOLO quello che c'è nelle risposte: non aggiungere norme o numeri tuoi. Se due tecnici si contraddicono dillo chiaramente.";
  function render() {
    const o = $("#dos-ov"); if (!o || !API()) return; const F = API().figure(), L = lg().slice().reverse();
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🧑‍🤝‍🧑 Dossier a più tecnici</b><button class="mini" data-dos-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Una domanda complessa a più mestieri, poi una sintesi del capo. Costa una richiesta all'IA per tecnico, più una. Scrivi senza nomi o indirizzi dei clienti.</p>
      <textarea class="ass-in" id="dos-q" rows="3" placeholder="Es. Un cliente vuole trasformare un magazzino in due appartamenti e venderli: cosa serve?">${esc(S.q)}</textarea>
      <div class="hm-es"><button class="mini" data-dos-prop>Scegli i tecnici per me</button></div>
      <div class="ass-fig">${F.map((f) => `<button class="chip${S.sel.includes(f.id) ? " on" : ""}" data-dos-f="${esc(f.id)}">${f.ic} ${esc(f.nome)}</button>`).join("")}</div>
      <div class="ass-az"><button class="mini" data-dos-vai${S.corso ? " disabled" : ""}>${S.corso ? "⏳ Lavorano…" : "Chiedi ai tecnici selezionati (" + S.sel.length + ")"}</button></div>
      ${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}${S.ris ? dossier(S.ris, true) : ""}
      ${L.length && !S.ris ? `<h3 class="bib-h">I tuoi dossier</h3>${L.map((d, i) => `<div class="bib-r"><b>${esc(String(d.q).slice(0, 80))}</b><br><small class="ass-nota">${new Date(d.d).toLocaleDateString("it-IT")} · ${d.t.length} tecnici</small> <button class="mini" data-dos-apri="${lg().length - 1 - i}">Apri</button></div>`).join("")}` : ""}</div>`;
  }
  function dossier(d, azioni) {
    return `<div class="ass-scheda"><b>📋 Sintesi del capo</b><p style="white-space:pre-wrap">${esc(d.sintesi || "Sintesi non disponibile: leggi le risposte qui sotto.")}</p>${d.t.map((x) => `<details><summary>${esc(x.ic)} ${esc(x.nome)}${x.modello ? ` <small>· ${esc(x.modello)}</small>` : ""}</summary><p style="white-space:pre-wrap">${esc(x.testo)}</p></details>`).join("")}${azioni ? `<div class="ass-az"><button class="mini" data-dos-scarica>📄 Scarica</button><button class="mini" data-dos-fatto>📎 Metti nella pratica</button><button class="mini" data-dos-nuovo>Nuova domanda</button></div>` : ""}</div>`;
  }
  const testo = (d) => `DOSSIER A PIÙ TECNICI\nData: ${new Date(d.d).toLocaleString("it-IT")}\nDomanda: ${d.q}\n\nSINTESI DEL CAPO\n${d.sintesi || "—"}\n\n${d.t.map((x) => `--- ${x.nome} ---\n${x.testo}\n`).join("\n")}\nNota: risposte di IA, da ricontrollare su norme e numeri prima di usarle.\n`;
  async function chiedi() {
    const a = API(); if (!a) return; const q = maschera(($("#dos-q") || {}).value || S.q).trim(); S.q = q;
    if (a.riservato()) { S.msg = "Modalità riservata accesa: il dossier usa IA online, quindi non parte. Spegnila dalle impostazioni dello Studio se la domanda non ha dati dei clienti."; render(); return; }
    if (q.length < 15) { S.msg = "Scrivi la domanda un po' più per esteso."; render(); return; }
    if (S.sel.length < 2) { S.msg = "Scegli almeno due tecnici."; render(); return; }
    S.corso = true; S.msg = ""; S.ris = null; render();
    const F = a.figure().filter((f) => S.sel.includes(f.id)), T = [];
    try {
      for (const f of F) {
        S.msg = `Risponde ${f.nome} (${T.length + 1} di ${F.length})…`; render();
        try { const r = await a.rispondi(q, { senzaStoria: true, sistema: sisTecnico(f), web: true, fig: f.id }); T.push({ id: f.id, ic: f.ic, nome: f.nome, testo: String(r.testo || "").trim(), modello: r.modello || "" }); }
        catch (e) { T.push({ id: f.id, ic: f.ic, nome: f.nome, testo: "Non ha risposto (" + (e && e.message ? e.message : "errore") + ").", modello: "" }); }
      }
      let sintesi = ""; const buoni = T.filter((x) => !/^Non ha risposto/.test(x.testo));
      if (buoni.length >= 2) { S.msg = "Il capo scrive la sintesi…"; render(); try { const r = await a.rispondi(`DOMANDA: ${q}\n\n${buoni.map((x) => `RISPOSTA DI ${x.nome.toUpperCase()}:\n${x.testo.slice(0, 1800)}`).join("\n\n")}`, { senzaStoria: true, sistema: SIS_CAPO, web: false }); sintesi = String(r.testo || "").trim(); } catch (e) { sintesi = ""; } }
      const d = { q, d: Date.now(), sintesi, t: T }; const L = lg(); L.push(d); sv(L); S.ris = d; S.msg = buoni.length < 2 ? "Meno di due tecnici hanno risposto: niente sintesi." : "";
    } finally { S.corso = false; render(); }
  }
  function apri() { let o = $("#dos-ov"); if (!o) { o = document.createElement("div"); o.id = "dos-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Dossier a più tecnici"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; render(); }
  function chiudi() { const o = $("#dos-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("input", (e) => { if (e.target.id === "dos-q") S.q = e.target.value; });
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s); let t;
    if (b("[data-dossier]")) { apri(); return; }
    if (!b("#dos-ov")) return;
    const q = $("#dos-q"); if (q) S.q = q.value;
    if (b("[data-dos-x]")) { chiudi(); return; }
    if ((t = b("[data-dos-f]"))) { const id = t.dataset.dosF; S.sel = S.sel.includes(id) ? S.sel.filter((x) => x !== id) : S.sel.length < 4 ? [...S.sel, id] : S.sel; render(); return; }
    if (b("[data-dos-prop]")) { S.sel = API() ? API().proponi(S.q) : []; if (S.sel.length < 2 && API()) S.sel = [...new Set([...S.sel, ...API().figure().map((f) => f.id)])].slice(0, 2); render(); return; }
    if (b("[data-dos-vai]") && !S.corso) { chiedi(); return; }
    if ((t = b("[data-dos-apri]"))) { S.ris = lg()[+t.dataset.dosApri] || null; render(); return; }
    if (b("[data-dos-nuovo]")) { S.ris = null; S.q = ""; S.msg = ""; render(); return; }
    if (b("[data-dos-scarica]") && S.ris) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([testo(S.ris)], { type: "text/plain;charset=utf-8" })); a.download = "dossier-" + new Date().toISOString().slice(0, 10) + ".txt"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); return; }
    if (b("[data-dos-fatto]") && S.ris) { const tx = `🧑‍🤝‍🧑 Dossier a ${S.ris.t.length} tecnici: ${String(S.ris.sintesi || S.ris.q).replace(/\s+/g, " ").slice(0, 220)}`;
      if (window.Approvazioni) { window.Approvazioni.proponi({ da: "Dossier", titolo: "Salva il dossier nella pratica: " + String(S.ris.q).slice(0, 50), dettaglio: tx, tipo: "fatto", dati: { testo: tx } }); S.msg = "Proposta pronta in «Azioni da approvare»: lì scegli la pratica e approvi."; }
      else { const P = window.praticheTutte ? window.praticheTutte() : []; const ok = P[0] && window.aggiungiFattoPratica && window.aggiungiFattoPratica(P[0].id, tx); S.msg = ok ? `Messo tra i fatti della pratica «${String(P[0].titolo).slice(0, 30)}».` : "Prima crea una pratica nello Studio."; }
      render(); return; }
  });
  window.Dossier = { apri, chiudi, maschera, testo, _stato: S };
})();
