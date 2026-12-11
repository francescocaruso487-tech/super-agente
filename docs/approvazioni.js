/* ✅ Azioni da approvare (v259): tutto quello che un modulo automatico (regole, missioni, tecnici, dossier) vuole FARE — non solo dire — passa da qui.
   Il modulo PROPONE, tu approvi o rifiuti, l'app esegue e scrive tutto nel registro attività. Niente di delicato parte da solo.
   API per i moduli: Approvazioni.proponi({da, titolo, dettaglio, tipo, dati}) · Approvazioni.registra(tipo, fn). Tipi pronti: «fatto» (mette un fatto in una pratica a tua scelta).
   Le proposte restano 30 giorni; le ultime 40 decisioni si vedono nello storico. Sezione «Cosa è successo» = ultimi eventi della bacheca. Chiavi: ass_appr. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lg = () => { try { const o = JSON.parse(localStorage.getItem("ass_appr") || "{}"); return { p: o.p || [], s: o.s || [] }; } catch (e) { return { p: [], s: [] }; } };
  const sv = (o) => { try { localStorage.setItem("ass_appr", JSON.stringify({ p: o.p.slice(-60), s: o.s.slice(0, 40) })); } catch (e) {} };
  const EX = {}, S = { msg: "" };
  const registra = (tipo, fn) => { EX[tipo] = fn; };
  const pratiche = () => { try { return window.praticheTutte ? window.praticheTutte() : []; } catch (e) { return []; } };
  registra("fatto", async (az, scelta) => { const pid = scelta || (pratiche()[0] || {}).id; if (!pid) throw new Error("nessuna pratica"); if (!window.aggiungiFattoPratica || !window.aggiungiFattoPratica(pid, az.dati.testo)) throw new Error("pratica non trovata"); return "Messo tra i fatti della pratica."; });
  function pulisci(o) { const lim = Date.now() - 30 * 864e5; o.p = o.p.filter((x) => x.d > lim); return o; }
  function proponi(x) {
    const o = pulisci(lg()), p = { id: "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), da: String(x.da || "app").slice(0, 40), titolo: String(x.titolo || "Azione").slice(0, 120), dettaglio: String(x.dettaglio || "").slice(0, 600), tipo: x.tipo || "fatto", dati: x.dati || {}, d: Date.now() };
    if (o.p.some((q) => q.tipo === p.tipo && q.titolo === p.titolo && JSON.stringify(q.dati) === JSON.stringify(p.dati))) return null; // niente doppioni
    o.p.push(p); sv(o); if (window.Eventi) window.Eventi.emit("approvazione.richiesta", { testo: `${p.da}: ${p.titolo}` }); if (window.aggiornaHome) try { window.aggiornaHome(); } catch (e) {} aggiorna(); return p;
  }
  const conta = () => pulisci(lg()).p.length;
  async function decidi(id, ok, scelta) {
    const o = lg(), i = o.p.findIndex((x) => x.id === id); if (i < 0) return; const p = o.p.splice(i, 1)[0]; let esito = ok ? "approvata" : "rifiutata", nota = "";
    if (ok) { try { if (!EX[p.tipo]) throw new Error("azione sconosciuta"); nota = (await EX[p.tipo](p, scelta)) || ""; } catch (e) { esito = "non riuscita"; nota = e && e.message ? e.message : "errore"; } }
    o.s.unshift({ titolo: p.titolo, da: p.da, esito, nota, d: Date.now() }); sv(o);
    if (window.Registro) window.Registro.annota("approvazione", `${esito}: ${p.titolo.slice(0, 80)}`);
    if (window.Eventi) window.Eventi.emit("approvazione." + (esito === "approvata" ? "ok" : esito === "rifiutata" ? "no" : "errore"), { testo: p.titolo });
    S.msg = ok ? (esito === "approvata" ? "Fatto. " + nota : "Non è riuscita: " + nota) : "Rifiutata."; if (window.aggiornaHome) try { window.aggiornaHome(); } catch (e) {} aggiorna();
  }
  function aggiorna() { if ($("#appr-ov")) render(); }
  function render() {
    const o = $("#appr-ov"); if (!o) return; const D = pulisci(lg()), P = pratiche(), ev = window.Eventi ? window.Eventi.ultimi(12) : [];
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>✅ Azioni da approvare</b><button class="mini" data-ap-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Regole, missioni e tecnici possono solo PROPORRE. Qui approvi o rifiuti: se rifiuti non succede niente, se approvi l'app lo fa e lo scrive nel registro.</p>${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}
      ${D.p.map((p) => `<div class="bib-r"><b>${esc(p.titolo)}</b><br><small class="ass-nota">${esc(p.da)} · ${new Date(p.d).toLocaleDateString("it-IT")}</small>${p.dettaglio ? `<p class="ass-nota" style="white-space:pre-wrap">${esc(p.dettaglio)}</p>` : ""}
        ${p.tipo === "fatto" ? (P.length ? `<select class="ass-in" data-ap-pr="${esc(p.id)}">${P.map((x) => `<option value="${esc(x.id)}">${esc(String(x.titolo).slice(0, 45))}</option>`).join("")}</select>` : `<small class="ass-nota">Prima crea una pratica nello Studio.</small>`) : ""}
        <div class="ass-az"><button class="mini on" data-ap-si="${esc(p.id)}">✅ Approva</button><button class="mini" data-ap-no="${esc(p.id)}">✖ Rifiuta</button></div></div>`).join("") || `<p class="ass-nota">Niente da approvare.</p>`}
      ${D.s.length ? `<details><summary>Decisioni recenti (${D.s.length})</summary>${D.s.slice(0, 15).map((s) => `<p class="ass-nota"><b>${esc(s.esito)}</b> · ${esc(s.titolo)}${s.nota ? " — " + esc(s.nota) : ""} <small>${new Date(s.d).toLocaleDateString("it-IT")}</small></p>`).join("")}</details>` : ""}
      ${ev.length ? `<details><summary>Cosa è successo (${ev.length} eventi recenti)</summary>${ev.map((e) => `<p class="ass-nota"><small>${new Date(e.d).toLocaleString("it-IT", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}</small> · ${esc(e.tipo)}${e.testo ? ": " + esc(e.testo) : ""}</p>`).join("")}</details>` : ""}</div>`;
  }
  function apri() { let o = $("#appr-ov"); if (!o) { o = document.createElement("div"); o.id = "appr-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Azioni da approvare"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; render(); }
  function chiudi() { const o = $("#appr-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s); let t;
    if (b("[data-approvazioni]")) { apri(); return; }
    if (!b("#appr-ov")) return;
    if (b("[data-ap-x]")) { chiudi(); return; }
    if ((t = b("[data-ap-si]"))) { const id = t.dataset.apSi, sel = $(`[data-ap-pr="${id}"]`); decidi(id, true, sel && sel.value); return; }
    if ((t = b("[data-ap-no]"))) { decidi(t.dataset.apNo, false); return; }
  });
  window.Approvazioni = { apri, chiudi, proponi, registra, conta, decidi, _lista: () => lg() };
})();
