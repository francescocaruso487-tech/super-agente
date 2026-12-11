/* 🕰️ Fatti con stato (v238, specifica ChatGPT «memoria temporale» scelta da Francesco): per ogni pratica i dati importanti (superficie, vincoli, date, importi...)
   hanno uno stato: ATTUALE, SUPERATO (c'era un valore diverso, ora è cambiato: resta nella storia con la data), DA VERIFICARE.
   Se scrivi un valore nuovo per lo stesso dato, quello vecchio diventa «superato» da solo. I tecnici ricevono i fatti attuali e l'elenco di quelli superati
   con l'avviso di NON usarli, così non rispondono più con il dato vecchio. Solo sul telefono (`ass_fatti`); nel testo per l'IA passa dalla maschera dei dati dei clienti. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const K = "ass_fatti";
  const tutti = () => { try { const v = JSON.parse(localStorage.getItem(K) || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  const scrivi = (o) => { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) { /* memoria piena */ } };
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const S = { pid: "", msg: "", storia: "" };
  const di = (pid) => tutti()[pid] || [];

  // aggiunge o aggiorna un fatto. Stesso dato con valore diverso: il vecchio diventa «superato» (con la data), il nuovo è «attuale» o «da verificare».
  function metti(pid, chiave, valore, opz = {}) {
    const k = String(chiave || "").trim().slice(0, 60), v = String(valore || "").trim().slice(0, 200); if (!pid || !k || !v) throw new Error("servono il dato e il valore");
    const O = tutti(), L = (O[pid] = O[pid] || []), ora = Date.now(), att = L.find((x) => x.s !== "superato" && norm(x.k) === norm(k));
    if (att && norm(att.v) === norm(v)) { att.d = ora; if (opz.fonte) att.f = String(opz.fonte).slice(0, 80); att.s = opz.daVerificare ? "da verificare" : "attuale"; scrivi(O); return att; }
    if (att) { att.s = "superato"; att.fino = ora; }
    const n = { id: "f" + ora.toString(36) + Math.random().toString(36).slice(2, 4), k, v, s: opz.daVerificare ? "da verificare" : "attuale", d: ora, f: String(opz.fonte || "").slice(0, 80) };
    L.push(n); O[pid] = L.slice(-120); scrivi(O);
    if (window.Registro) window.Registro.annota("fatto", att ? `Fatto «${k}» cambiato: il vecchio valore è superato` : `Fatto «${k}» aggiunto`);
    return n;
  }
  const data = (t) => new Date(t).toLocaleDateString("it-IT");
  // testo per i tecnici: attuali e da verificare, poi gli ultimi superati con l'avviso
  function istruzione(pid) {
    const L = di(pid); if (!L.length) return "";
    const A = L.filter((x) => x.s === "attuale"), V = L.filter((x) => x.s === "da verificare"), U = L.filter((x) => x.s === "superato").slice(-6);
    let t = "\n\n=== FATTI DELLA PRATICA (con stato: usa SOLO quelli attuali) ===\n";
    if (A.length) t += A.map((x) => `- ${x.k}: ${x.v} (dal ${data(x.d)}${x.f ? ", fonte: " + x.f : ""})`).join("\n") + "\n";
    if (V.length) t += "DA VERIFICARE (non darli per certi, chiedi conferma):\n" + V.map((x) => `- ${x.k}: ${x.v}`).join("\n") + "\n";
    if (U.length) t += "SUPERATI (erano veri prima, ora NON valgono: non usarli nei calcoli e nelle risposte):\n" + U.map((x) => `- ${x.k}: ${x.v} (fino al ${data(x.fino || x.d)})`).join("\n") + "\n";
    return t;
  }

  function render() {
    const o = $("#fat-ov"); if (!o) return;
    const P = window.praticheTutte ? window.praticheTutte() : [], L = di(S.pid), uno = (x) => `<div class="bib-r${x.s === "superato" ? " fat-sup" : ""}"><b>${esc(x.k)}</b>: ${esc(x.v)}<br><small class="ass-nota">${x.s === "attuale" ? "✅ attuale" : x.s === "da verificare" ? "❓ da verificare" : "⏳ superato"} · ${x.s === "superato" ? "fino al " + data(x.fino || x.d) : "dal " + data(x.d)}${x.f ? " · fonte: " + esc(x.f) : ""}</small></div>`;
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🕰️ Fatti della pratica</b><button class="mini" data-fat-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">I dati importanti di una pratica con il loro stato. Se un dato cambia, scrivi il valore nuovo: quello vecchio diventa «superato» e i tecnici non lo usano più. Così sai anche quando è cambiato.</p>
      <select class="ass-in" data-fat-sel><option value="">— scegli una pratica —</option>${P.map((p) => `<option value="${esc(p.id)}"${S.pid === p.id ? " selected" : ""}>${esc(p.titolo)}</option>`).join("")}</select>
      ${S.pid ? `<div class="bib-meta"><input class="ass-in" data-fat-k placeholder="Dato (es. superficie utile)" autocomplete="off"><input class="ass-in" data-fat-v placeholder="Valore (es. 85 mq)" autocomplete="off"></div>
        <input class="ass-in" data-fat-f placeholder="Fonte (es. visura del 3/12, facoltativa)"><label class="ass-chk"><input type="checkbox" data-fat-dv> ❓ Non è sicuro: da verificare</label><button class="mini ass-si" data-fat-ok>Aggiungi o aggiorna</button>` : ""}
      ${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}
      ${S.pid ? (L.length ? `<h3 class="bib-h">Attuali e da verificare</h3>${L.filter((x) => x.s !== "superato").map(uno).join("") || "<p class=\"ass-nota\">Nessuno.</p>"}${L.some((x) => x.s === "superato") ? `<h3 class="bib-h">Superati (la storia)</h3>${L.filter((x) => x.s === "superato").slice().reverse().map(uno).join("")}` : ""}` : `<p class="ass-nota">Ancora nessun fatto per questa pratica.</p>`) : ""}</div>`;
  }
  function apri(pid) { let o = $("#fat-ov"); if (!o) { o = document.createElement("div"); o.id = "fat-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Fatti della pratica"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.pid = pid || S.pid; S.msg = ""; render(); }
  function chiudi() { const o = $("#fat-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-fatti]")) { apri(); return; }
    if (!b("#fat-ov")) return;
    if (b("[data-fat-x]")) { chiudi(); return; }
    if (b("[data-fat-ok]")) {
      const g = (s) => ($(s) || {}).value || "";
      try { const n = metti(S.pid, g("[data-fat-k]"), g("[data-fat-v]"), { fonte: g("[data-fat-f]"), daVerificare: !!($("[data-fat-dv]") || {}).checked }); S.msg = `«${n.k}» è ora: ${n.v}.`; } catch (x) { S.msg = x.message || String(x); }
      render();
    }
  });
  document.addEventListener("change", (e) => { if (e.target.closest && e.target.closest("#fat-ov") && e.target.matches("[data-fat-sel]")) { S.pid = e.target.value; S.msg = ""; render(); } });
  window.Fatti = { apri, chiudi, metti, istruzione, di, tutti };
})();
