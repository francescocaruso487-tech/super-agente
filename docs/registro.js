/* 🧾 Registro delle attività e livelli di autonomia (v236, specifica «Super Agente» di ChatGPT scelta da Francesco: Super Core + Super Autonomy).
   Registro: ogni azione importante dell'app (domanda mandata a una IA online, copia di sicurezza, modalità riservata, cambio di livello) lascia una riga
   con data, tipo e una breve descrizione, MAI il testo delle domande né i dati dei clienti. Le righe sono legate a catena con SHA-256: se qualcuno ne
   cambia o ne toglie una in mezzo, «Controlla il registro» lo vede. Non è un archivio a prova di manomissione (sta nel telefono): serve a notare errori e modifiche.
   Livelli: 4 preimpostazioni che accendono o spengono gli interruttori che l'app ha già (ass_auto, ass_coll, ass_entrano, ass_ufficio, ass_avvisi),
   con «Annulla» per tornare ai valori di prima. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const CH = "reg_att", BASE = "reg_base", LIV = "ass_livello", PRIMA = "ass_livello_prima", MAX = 400;
  const leggi = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* memoria piena: il registro non deve mai fermare l'app */ } };
  const S = { audit: null, filtro: "", msg: "", conferma: false };

  async function sha(t) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 24); }
  const riga = (prev, r) => `${prev}|${r.i}|${r.t}|${r.k}|${r.d}`;
  let coda = Promise.resolve();
  // una alla volta: due annotazioni insieme romperebbero la catena
  function annota(k, d) {
    coda = coda.then(async () => {
      try {
        const L = leggi(CH, []), prev = L.length ? L[L.length - 1].h : leggi(BASE, "inizio");
        const r = { i: (L.length ? L[L.length - 1].i : leggi("reg_n", 0)) + 1, t: Date.now(), k: String(k).slice(0, 20), d: String(d || "").slice(0, 140) };
        r.h = await sha(riga(prev, r)); L.push(r);
        while (L.length > MAX) { const x = L.shift(); scrivi(BASE, x.h); scrivi("reg_n", x.i); }
        scrivi(CH, L);
      } catch (e) { /* mai fermare l'app per il registro */ }
    });
    return coda;
  }
  async function verifica() {
    const L = leggi(CH, []); let prev = leggi(BASE, "inizio");
    for (let n = 0; n < L.length; n++) { const h = await sha(riga(prev, L[n])); if (h !== L[n].h) return { ok: false, n: L.length, rotta: L[n].i }; prev = L[n].h; }
    return { ok: true, n: L.length };
  }

  // ---------- livelli di autonomia ----------
  const LIVELLI = [
    { n: 1, nome: "Assistito", cosa: "I tecnici rispondono solo quando glielo chiedi. Niente avvio da soli, niente ufficio, niente avvisi.", v: { ass_auto: false, ass_coll: false, ass_entrano: false, ass_ufficio: "no", ass_avvisi: "no" } },
    { n: 2, nome: "Semi-autonomo", cosa: "Preparano da soli bozze e compiti e chiedono ai colleghi, ma non lavorano mentre non ci sei e non ti mandano avvisi.", v: { ass_auto: true, ass_coll: true, ass_entrano: false, ass_ufficio: "no", ass_avvisi: "no" } },
    { n: 3, nome: "Autonomo", cosa: "Come il 2, più l'ufficio che lavora anche a telefono spento (Worker) e gli avvisi sulle novità che toccano le pratiche.", v: { ass_auto: true, ass_coll: true, ass_entrano: false, ass_ufficio: "si", ass_avvisi: "si" } },
    { n: 4, nome: "Proattivo", cosa: "Come il 3, più i colleghi entrano da soli in una conversazione quando serve. Gli invii all'esterno e le cancellazioni chiedono sempre conferma.", v: { ass_auto: true, ass_coll: true, ass_entrano: true, ass_ufficio: "si", ass_avvisi: "si" } },
  ];
  const livelloAttuale = () => { const n = leggi(LIV, 0), x = LIVELLI.find((l) => l.n === n); if (!x) return 0; return Object.entries(x.v).every(([k, v]) => leggi(k, null) === v) ? n : 0; }; // 0 = impostato a mano
  function imposta(n) {
    const x = LIVELLI.find((l) => l.n === n); if (!x) return false;
    const prima = {}; Object.keys(x.v).forEach((k) => { prima[k] = localStorage.getItem(k); });
    scrivi(PRIMA, { liv: leggi(LIV, 0), v: prima });
    Object.entries(x.v).forEach(([k, v]) => scrivi(k, v)); scrivi(LIV, n);
    annota("livello", `Livello ${n}: ${x.nome}`); if (window.aggiornaStudio) window.aggiornaStudio(); return true;
  }
  function annulla() {
    const p = leggi(PRIMA, null); if (!p) return false;
    Object.entries(p.v).forEach(([k, v]) => { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); });
    scrivi(LIV, p.liv || 0); localStorage.removeItem(PRIMA); annota("livello", "Annullato il cambio di livello"); if (window.aggiornaStudio) window.aggiornaStudio(); return true;
  }

  // ---------- permessi per singolo tecnico (v419) ----------
  // Di base ogni tecnico può tutto ciò che il livello scelto permette. Qui si toglie a UN tecnico: chiamare i colleghi, lavorare da solo, preparare bozze quando non ci sei.
  const PERM = "ass_perm_fig", AZ = [["coll", "Chiamare i colleghi"], ["auto", "Lavorare da solo"], ["ufficio", "Bozze quando non ci sei"]];
  const permessi = () => leggi(PERM, {});
  const puo = (fig, az) => { const m = permessi()[fig]; return !(m && m[az] === false); };
  function imponi(fig, az, on) {
    const m = permessi(); const x = m[fig] || {}; if (on) delete x[az]; else x[az] = false;
    if (Object.keys(x).length) m[fig] = x; else delete m[fig];
    scrivi(PERM, m); const nome = ((window.FIGURE_STUDIO || []).find((f) => f.id === fig) || {}).nome || fig;
    annota("permessi", `${nome}: «${(AZ.find((a) => a[0] === az) || [])[1]}» ${on ? "permesso" : "non permesso"}`); return true;
  }
  const ripristinaPerm = () => { scrivi(PERM, {}); annota("permessi", "Permessi dei tecnici ripristinati"); };

  // ---------- schermata ----------
  const ICONA = { permessi: "🔑", ia: "🤖", copia: "💾", riservata: "🔒", livello: "🎚️", errore: "⚠️" };
  async function render() {
    const o = $("#reg-ov"); if (!o) return;
    const L = leggi(CH, []).slice().reverse(), tipi = [...new Set(L.map((x) => x.k))], F = L.filter((x) => !S.filtro || x.k === S.filtro), liv = livelloAttuale();
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🧾 Registro e autonomia</b><button class="mini" data-reg-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota"><b>Quanto possono fare da soli i tecnici?</b> Scegli un livello: accende o spegne gli interruttori che già esistono. Puoi sempre cambiarli a mano uno per uno${liv ? "" : " (ora sono impostati a mano)"}.</p>
      ${LIVELLI.map((x) => `<button class="ass-comp reg-liv${liv === x.n ? " on" : ""}" data-reg-liv="${x.n}"><span><b>${x.n}. ${x.nome}${liv === x.n ? " · attivo" : ""}</b><small>${esc(x.cosa)}</small></span></button>`).join("")}
      ${leggi(PRIMA, null) ? `<button class="mini" data-reg-annulla>↩️ Annulla l'ultimo cambio di livello</button>` : ""}
      <p class="ass-nota">Qualunque livello: invii all'esterno, pubblicazioni, cancellazioni e operazioni finanziarie chiedono sempre la tua conferma. Le cose delicate non diventano mai automatiche.</p>
      <h3 class="bib-h">Permessi dei singoli tecnici</h3>
      <p class="ass-nota">Il livello vale per tutti. Qui puoi togliere a un tecnico solo una cosa (per esempio non far chiamare i colleghi al finanziario). Le cose delicate chiedono comunque sempre conferma.</p>
      ${(window.FIGURE_STUDIO || []).map((f) => `<details class="ass-azioni"><summary>${f.ic} ${esc(f.nome)}${AZ.some((a) => !puo(f.id, a[0])) ? " · limitato" : ""}</summary>${AZ.map((a) => `<label class="ass-chk"><input type="checkbox" data-reg-pm="${esc(f.id)}|${a[0]}"${puo(f.id, a[0]) ? " checked" : ""}> ${a[1]}</label>`).join("")}</details>`).join("")}
      ${Object.keys(permessi()).length ? `<button class="mini" data-reg-pmrip>↩️ Ripristina i permessi</button>` : ""}
      <h3 class="bib-h">Librerie dell'app (audit)</h3>
      ${(() => { const A = S.audit; if (A === null) return `<p class="ass-nota">Controllo in corso…</p>`; if (!A) return `<p class="ass-nota">Il controllo settimanale non è ancora stato eseguito (parte da solo ogni lunedì).</p>`; const V = A.librerie.filter((x) => x.vulnerabilita.length), I = A.librerie.filter((x) => x.indietro && !x.vulnerabilita.length);
        return `<p class="ass-nota">Ultimo controllo: ${new Date(A.data).toLocaleDateString("it-IT")} · ${A.librerie.length} librerie · <b>${V.length ? V.length + " con problemi noti" : "nessun problema noto"}</b>${I.length ? " · " + I.length + " non aggiornate" : ""}${(A.pdf_senza_difesa || []).length ? ` · ⚠️ apertura PDF senza difesa in ${esc(A.pdf_senza_difesa.join(", "))}` : ""}</p>${A.errore ? `<p class="ass-nota">${esc(A.errore)}</p>` : ""}`
        + A.librerie.filter((x) => x.vulnerabilita.length || x.indietro).map((x) => `<p class="ass-nota reg-r">${x.vulnerabilita.length ? "⚠️" : "ℹ️"} <b>${esc(x.nome)}</b> ${esc(x.versione || "?")} → ultima ${esc(x.ultima || "?")}${x.vulnerabilita.map((v) => `<br>· ${esc(v.gravita)}: ${esc(v.titolo)}`).join("")}${x.nota ? `<br><i>${esc(x.nota)}</i>` : ""}</p>`).join(""); })()}
      <h3 class="bib-h">Registro delle attività</h3>
      <p class="ass-nota">Qui restano le azioni importanti (domande mandate a IA online, copie di sicurezza, modalità riservata, cambi di livello) con data e ora. Non c'è mai il testo delle domande né i dati dei clienti.</p>
      <div class="ass-vbtn"><button class="chip${!S.filtro ? " on" : ""}" data-reg-f="">Tutto <small>${L.length}</small></button>${tipi.map((k) => `<button class="chip${S.filtro === k ? " on" : ""}" data-reg-f="${esc(k)}">${ICONA[k] || "•"} ${esc(k)}</button>`).join("")}</div>
      <div class="hm-es"><button class="chip" data-reg-ver>🔎 Controlla il registro</button><button class="chip" data-reg-copia>📋 Copia</button><button class="chip" data-reg-vuota>${S.conferma ? "Sicuro? Tocca ancora" : "🗑️ Svuota"}</button></div>
      ${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}
      ${F.slice(0, 60).map((x) => `<p class="ass-nota reg-r">${ICONA[x.k] || "•"} ${new Date(x.t).toLocaleString("it-IT")} · ${esc(x.d)}</p>`).join("") || `<p class="ass-nota">Ancora nessuna voce.</p>`}</div>`;
  }
  function caricaAudit() { if (S.audit !== null) return; fetch("data/audit-librerie.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : false)).catch(() => false).then((d) => { S.audit = d || false; render(); }); }
  function apri() { caricaAudit(); let o = $("#reg-ov"); if (!o) { o = document.createElement("div"); o.id = "reg-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Registro e autonomia"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; render(); }
  function chiudi() { const o = $("#reg-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-registro]")) { apri(); return; }
    if (!b("#reg-ov")) return;
    if (b("[data-reg-x]")) { chiudi(); return; }
    const l = b("[data-reg-liv]"); if (l) { imposta(+l.dataset.regLiv); S.msg = "Livello cambiato. «Annulla» riporta gli interruttori com'erano."; render(); return; }
    if (b("[data-reg-annulla]")) { annulla(); S.msg = "Tornati i valori di prima."; render(); return; }
    const pm = b("[data-reg-pm]"); if (pm) { const [fg, az] = pm.dataset.regPm.split("|"); imponi(fg, az, pm.checked); render(); return; }
    if (b("[data-reg-pmrip]")) { ripristinaPerm(); S.msg = "Permessi ripristinati."; render(); return; }
    const f = b("[data-reg-f]"); if (f) { S.filtro = f.dataset.regF; render(); return; }
    if (b("[data-reg-ver]")) { const r = await verifica(); S.msg = r.ok ? `✅ Catena integra: ${r.n} voci, nessuna modificata o tolta in mezzo.` : `⚠️ La voce n. ${r.rotta} non torna: il registro è stato modificato o è rovinato.`; render(); return; }
    if (b("[data-reg-copia]")) { const tx = leggi(CH, []).map((x) => `${new Date(x.t).toISOString()} ${x.k} ${x.d}`).join("\n"); try { await navigator.clipboard.writeText(tx); S.msg = "Copiato."; } catch (x) { S.msg = "Non riesco a copiare."; } render(); return; }
    if (b("[data-reg-vuota]")) { if (!S.conferma) { S.conferma = true; render(); return; } S.conferma = false; localStorage.removeItem(CH); localStorage.removeItem(BASE); await annota("registro", "Registro svuotato"); S.msg = "Registro svuotato."; render(); }
  });
  window.Registro = { _audit: (d) => { S.audit = d; }, puo, imponi, permessi, ripristinaPerm, annota, verifica, apri, chiudi, livelli: LIVELLI, imposta, annulla, livello: livelloAttuale };
})();
