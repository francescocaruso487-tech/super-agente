/* 🎯 Missioni (v258, idea 22): «ogni lunedì controlla X e avvisami solo se è importante». Tu scrivi COSA controllare e ogni quanto; quando l'app è aperta
   e la missione è in scadenza, un tecnico cerca sul web (verifica sempre accesa) e risponde «importante sì/no» con le fonti.
   Regole di sicurezza: un «sì» senza almeno un link NON conta come importante (resta «da verificare»); la notifica non contiene nomi di clienti
   (scrivi le missioni in modo generale, es. «bandi per l'efficientamento energetico in Campania»); non parte con la modalità riservata;
   massimo 4 controlli automatici al giorno (per non consumare le richieste gratuite); ogni controllo, anche «niente di nuovo», resta nel registro. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lg = () => { try { return JSON.parse(localStorage.getItem("ass_missioni") || "[]"); } catch (e) { return []; } };
  const sv = (L) => { try { localStorage.setItem("ass_missioni", JSON.stringify(L)); } catch (e) {} };
  const cap = () => { try { const c = JSON.parse(localStorage.getItem("ass_miss_cap") || "{}"); return c.g === ymd(new Date()) ? c.n : 0; } catch (e) { return 0; } };
  const capSet = (n) => { try { localStorage.setItem("ass_miss_cap", JSON.stringify({ g: ymd(new Date()), n })); } catch (e) {} };
  const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const GG = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"], DAY = 864e5, MAXG = 4;
  const FREQ = { g1: { n: "Ogni giorno", gg: 1 }, g3: { n: "Ogni 3 giorni", gg: 3 }, s0: { n: "Ogni domenica", w: 0 }, s1: { n: "Ogni lunedì", w: 1 }, s3: { n: "Ogni mercoledì", w: 3 }, s5: { n: "Ogni venerdì", w: 5 }, m1: { n: "Ogni mese", gg: 30 } };
  const S = { msg: "", corso: "" };
  const SIS = "Sei un tecnico che sorveglia le novità per uno studio in provincia di Caserta. Cerca SUL WEB (fonti ufficiali e stampa tecnica seria) novità recenti, degli ultimi 30 giorni, sull'argomento che ti viene dato. Rispondi SEMPRE in questo formato:\nIMPORTANTE: SI oppure NO\nSINTESI: massimo 80 parole, con date, importi e norme precisi\nFONTI: i link usati, uno per riga\nScrivi IMPORTANTE: SI solo se c'è una novità concreta che un professionista deve conoscere e hai almeno una fonte con link. Se non trovi niente di verificabile scrivi IMPORTANTE: NO. Non inventare mai.";
  function scaduta(m, ora) {
    if (!m.attiva) return false; const f = FREQ[m.f] || FREQ.s1, ult = m.ult || 0, oggi = ymd(ora);
    if (ult && ymd(new Date(ult)) === oggi) return false;
    if (f.w != null) return ora.getDay() === f.w && ora.getHours() >= 7;
    return !ult || ora.getTime() - ult >= f.gg * DAY - 2 * 36e5;
  }
  function leggi(t) {
    const x = String(t || ""), si = /IMPORTANTE:\s*\**\s*S[IÌ]/i.test(x), no = /IMPORTANTE:\s*\**\s*NO/i.test(x), sint = (x.match(/SINTESI:\s*([\s\S]*?)(?:\n\s*FONTI:|$)/i) || [])[1] || x, links = (x.match(/https?:\/\/[^\s)>\]]+/g) || []).slice(0, 5);
    const esito = si && links.length ? "importante" : si ? "verificare" : no ? "niente" : "verificare";
    return { esito, testo: String(sint).trim().slice(0, 600), links };
  }
  // registra un esito (dal telefono o dall'ufficio H24): registro, evento, e se è importante la proposta da approvare
  function registraEsito(m, r, daH24) {
    m.ult = Math.max(m.ult || 0, r.d || Date.now()); m.storia = [{ d: r.d || Date.now(), esito: r.esito, testo: r.testo, links: r.links || [], modello: r.modello || "", h24: !!daH24 }, ...(m.storia || [])].slice(0, 15); if (r.esito === "importante") m.nuovo = true;
    if (window.Registro) window.Registro.annota("missione", `Missione ${daH24 ? "(ufficio H24) " : ""}controllata: ${m.t.slice(0, 60)} → ${r.esito}`);
    if (window.Eventi) window.Eventi.emit("missione." + r.esito, { testo: m.t.slice(0, 80) });
    if (r.esito === "importante" && window.Approvazioni) window.Approvazioni.proponi({ da: "Missione", titolo: `Salva la novità: ${m.t.slice(0, 60)}`, dettaglio: `${r.testo}\n${(r.links || []).join("\n")}`.slice(0, 600), tipo: "fatto", dati: { testo: `🎯 Missione «${m.t.slice(0, 60)}»: ${String(r.testo).slice(0, 160)} (${new Date(r.d || Date.now()).toLocaleDateString("it-IT")})` } });
  }
  // ☁️ per l'ufficio H24: cosa passare al Worker e come ritirare i suoi risultati
  const perH24 = () => lg().map((m) => ({ id: m.id, t: m.t, f: m.f, attiva: !!m.attiva, ult: m.ult || 0 }));
  function applicaH24(x) { const L = lg(), m = L.find((y) => y.id === x.mid); if (!m || (m.storia || []).some((h) => h.d === x.d)) return false; registraEsito(m, { esito: x.esito, testo: x.testo, links: x.links, modello: x.mod, d: x.d }, true); sv(L); return x.esito === "importante"; }
  async function esegui(id, manuale) {
    const A = window.DossierApi; const L = lg(), m = L.find((x) => x.id === id); if (!A || !m || S.corso) return;
    if (A.riservato()) { S.msg = "Modalità riservata accesa: le missioni cercano sul web e non partono."; render(); return; }
    if (!A.haIA()) { S.msg = "Serve almeno una chiave IA o un'IA gratuita attiva: vedi Studio → 🔑."; render(); return; }
    S.corso = id; S.msg = ""; render(); let r;
    try { const x = await A.rispondi(`ARGOMENTO DA CONTROLLARE: ${m.t}\nOggi è il ${new Date().toLocaleDateString("it-IT")}.`, { senzaStoria: true, sistema: SIS, web: true }); r = leggi(x.testo); r.modello = x.modello || ""; if (!r.links.length && (x.web || []).length) r.links = x.web.map((w) => w.u || w.uri).filter(Boolean).slice(0, 5); if (r.esito === "verificare" && r.links.length && /IMPORTANTE:\s*\**\s*S[IÌ]/i.test(x.testo)) r.esito = "importante"; }
    catch (e) { r = { esito: "errore", testo: "Controllo non riuscito: " + (e && e.message ? e.message : "errore"), links: [] }; }
    const L2 = lg(), m2 = L2.find((x) => x.id === id); if (m2) { registraEsito(m2, Object.assign({ d: Date.now() }, r), false); sv(L2); }
    if (r.esito === "importante") notifica(m);
    S.corso = ""; S.msg = r.esito === "importante" ? "Trovata una novità importante." : r.esito === "niente" ? "Controllato: niente di nuovo." : r.esito === "errore" ? r.testo : "Controllato: l'esito è da verificare."; render();
  }
  function notifica(m) { try { if (!("Notification" in window) || Notification.permission !== "granted") return; const body = `Missione: novità importante — ${m.t.slice(0, 70)}`; navigator.serviceWorker && navigator.serviceWorker.getRegistration().then((reg) => { if (reg && reg.showNotification) reg.showNotification("Super Agente", { body, tag: "missione-" + m.id }); else new Notification("Super Agente", { body }); }).catch(() => {}); } catch (e) { /* notifiche non disponibili */ } }
  async function giro() {
    if (document.hidden || S.corso || cap() >= MAXG) return; const A = window.DossierApi; if (!A || A.riservato() || !A.haIA()) return;
    const m = lg().find((x) => scaduta(x, new Date())); if (!m) return; capSet(cap() + 1); await esegui(m.id, false);
  }
  function render() {
    const o = $("#mis-ov"); if (!o) return; const L = lg(), perm = "Notification" in window ? Notification.permission : "no";
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🎯 Missioni</b><button class="mini" data-mis-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Scrivi cosa vuoi tenere d'occhio e ogni quanto. Quando l'app è aperta un tecnico cerca sul web e ti avvisa solo se trova una novità importante con le fonti. Massimo ${MAXG} controlli automatici al giorno. Scrivi in modo generale, senza nomi di clienti.</p>
      <input class="ass-in" id="mis-t" placeholder="Es. nuovi bandi per l'efficientamento energetico in Campania">
      <select class="ass-in" id="mis-f">${Object.entries(FREQ).map(([k, v]) => `<option value="${k}"${k === "s1" ? " selected" : ""}>${v.n}</option>`).join("")}</select>
      <button class="mini" data-mis-add>+ Aggiungi missione</button>${perm !== "granted" ? `<button class="mini" data-mis-perm>🔔 Attiva le notifiche</button>` : ""}
      ${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}
      ${L.map((m) => { const u = (m.storia || [])[0], ic = { importante: "⚠️ Importante", niente: "✓ Niente di nuovo", verificare: "❔ Da verificare", errore: "✖ Non riuscito" }[u && u.esito] || "— mai controllata";
        return `<div class="bib-r"><b>${esc(m.t)}</b><br><small class="ass-nota">${esc((FREQ[m.f] || {}).n || "")}${m.attiva ? "" : " · in pausa"} · ${m.ult ? "ultimo controllo " + new Date(m.ult).toLocaleDateString("it-IT") : "non ancora controllata"} · ${ic}</small>
        <div class="ass-az"><button class="mini" data-mis-ora="${esc(m.id)}"${S.corso ? " disabled" : ""}>${S.corso === m.id ? "⏳ Cerco…" : "Controlla ora"}</button><button class="mini" data-mis-pausa="${esc(m.id)}">${m.attiva ? "Pausa" : "Riattiva"}</button><button class="mini" data-mis-del="${esc(m.id)}">Togli</button></div>
        ${(m.storia || []).length ? `<details><summary>Registro dei controlli (${m.storia.length})</summary>${m.storia.map((h) => `<p class="ass-nota"><b>${new Date(h.d).toLocaleDateString("it-IT")}</b> · ${esc(h.esito)}<br>${esc(h.testo)}${(h.links || []).map((l) => `<br><a href="${esc(l)}" target="_blank" rel="noopener">${esc(l.slice(0, 60))}</a>`).join("")}</p>`).join("")}</details>` : ""}</div>`; }).join("") || `<p class="ass-nota">Ancora nessuna missione.</p>`}</div>`;
  }
  function apri() { let o = $("#mis-ov"); if (!o) { o = document.createElement("div"); o.id = "mis-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Missioni"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; const L = lg(); L.forEach((m) => delete m.nuovo); sv(L); render(); }
  function chiudi() { const o = $("#mis-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  function aggiungi(t, f) { t = String(t || "").trim().slice(0, 200); if (t.length < 8) return null; const L = lg(), m = { id: "m" + Date.now().toString(36), t, f: FREQ[f] ? f : "s1", attiva: true, ult: 0, storia: [] }; L.push(m); sv(L); return m; }
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s); let t;
    if (b("[data-missioni]")) { apri(); return; }
    if (!b("#mis-ov")) return;
    if (b("[data-mis-x]")) { chiudi(); return; }
    if (b("[data-mis-add]")) { const m = aggiungi(($("#mis-t") || {}).value, ($("#mis-f") || {}).value); S.msg = m ? "Missione aggiunta." : "Scrivi cosa controllare (almeno una frase)."; render(); return; }
    if (b("[data-mis-perm]")) { try { await Notification.requestPermission(); } catch (x) { /* rifiutato */ } render(); return; }
    if ((t = b("[data-mis-ora]"))) { esegui(t.dataset.misOra, true); return; }
    if ((t = b("[data-mis-pausa]"))) { const L = lg(), m = L.find((x) => x.id === t.dataset.misPausa); if (m) { m.attiva = !m.attiva; sv(L); } render(); return; }
    if ((t = b("[data-mis-del]"))) { sv(lg().filter((x) => x.id !== t.dataset.misDel)); render(); return; }
  });
  setTimeout(() => { if (!window.Leggera()) giro().catch(() => {}); setInterval(() => { if (!document.hidden && !window.Leggera()) giro().catch(() => {}); }, 30 * 60e3); }, 90e3);
  window.Missioni = { SIS, perH24, applicaH24, registraEsito, apri, chiudi, aggiungi, esegui, scaduta, leggi, giro, FREQ, _lista: lg };
})();
