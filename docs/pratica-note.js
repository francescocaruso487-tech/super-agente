/* 📝 Note e verbali (v397, idee da Chatwoot, AppFlowy e OpenProject: note interne con etichette, commenti, verbale di riunione).
   - Note interne per pratica con etichette («da richiamare», «manca la firma»…): restano SOLO sul telefono e non vanno mai all'IA.
   - Verbale di riunione col cliente: data, presenti, ordine del giorno, decisioni, chi fa cosa. Salvandolo, le decisioni entrano tra i fatti
     della pratica e ogni azione diventa un compito (con la data, se scritta a parole).
   - Una nota tolta non sparisce: resta in «Tolti» e si rimette con un tocco. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* memoria piena */ } };
  const KN = "ass_note_int", KV = "ass_verbali";
  const ET = ["da richiamare", "manca la firma", "attendo il cliente", "urgente"];
  const note = () => J(KN, []), verbali = () => J(KV, []);
  const S = { tab: "note", pid: "", fil: "", msg: "", nuova: { t: "", et: [] }, v: null };
  const pr = () => (window.praticheTutte ? window.praticheTutte() : []);
  const nomeP = (id) => { const p = pr().find((x) => x.id === id); return p ? p.titolo : "(pratica non più presente)"; };
  const oggi = () => new Date().toISOString().slice(0, 10);
  const dIt = (s) => { const [y, m, d] = String(s).split("-"); return d ? `${d}/${m}/${y}` : s; };
  const nuovoId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);

  // ---------- note ----------
  function aggiungi(pid, t, et) {
    t = String(t || "").trim().slice(0, 500);
    if (!pid || !t) throw new Error("scegli la pratica e scrivi la nota");
    const L = note(), n = { id: nuovoId("n"), pid, t, et: (et || []).filter((x) => x).slice(0, 4), ok: false, off: false, d: Date.now() };
    L.unshift(n); W(KN, L.slice(0, 500));
    if (window.Registro) window.Registro.annota("nota", "Nota interna aggiunta a una pratica");
    return n;
  }
  const cambia = (id, f) => { const L = note(), n = L.find((x) => x.id === id); if (!n) return false; f(n); W(KN, L); return true; };
  const segna = (id) => cambia(id, (n) => { n.ok = !n.ok; });
  const togli = (id) => cambia(id, (n) => { n.off = true; });
  const rimetti = (id) => cambia(id, (n) => { n.off = false; });
  const tolte = () => note().filter((n) => n.off);
  const aperte = (et) => note().filter((n) => !n.off && !n.ok && (!et || (n.et || []).includes(et)));

  // ---------- verbali ----------
  function testoVerbale(v) {
    const az = String(v.az || "").split("\n").map((x) => x.trim()).filter(Boolean);
    return [`VERBALE DI RIUNIONE del ${dIt(v.data || oggi())} – ${v.titolo || nomeP(v.pid)}`, v.part ? `Presenti: ${v.part}` : "", v.odg ? `Ordine del giorno: ${v.odg}` : "", v.dec ? `Decisioni: ${v.dec}` : "",
      az.length ? "Chi fa cosa:\n" + az.map((x) => "- " + x).join("\n") : ""].filter(Boolean).join("\n");
  }
  function salvaVerbale(v) {
    if (!v || !v.pid) throw new Error("scegli la pratica");
    if (!String(v.dec || "").trim() && !String(v.az || "").trim()) throw new Error("scrivi almeno le decisioni o chi fa cosa");
    const az = String(v.az || "").split("\n").map((x) => x.trim()).filter(Boolean);
    const r = { id: nuovoId("v"), pid: v.pid, data: v.data || oggi(), part: String(v.part || "").slice(0, 200), odg: String(v.odg || "").slice(0, 400), dec: String(v.dec || "").slice(0, 800), az: az.join("\n").slice(0, 800), d: Date.now() };
    W(KV, [r, ...verbali()].slice(0, 200));
    let nc = 0;
    if (window.aggiungiFattoPratica && r.dec) window.aggiungiFattoPratica(r.pid, `📝 Riunione del ${dIt(r.data)}: ${r.dec}`.slice(0, 290));
    if (window.aggiungiCompitoPratica) az.forEach((t) => { if (window.aggiungiCompitoPratica(r.pid, t)) nc++; });
    if (window.Registro) window.Registro.annota("verbale", `Verbale salvato (${nc} compiti creati)`);
    return { r, nc };
  }

  // ---------- schermata ----------
  function chips(sel, attr) { return ET.map((e) => `<button class="chip${sel.includes(e) ? " on" : ""}" ${attr}="${esc(e)}">${esc(e)}</button>`).join(""); }
  function render() {
    const o = $("#pn-ov"); if (!o) return;
    const P = pr(), L = note().filter((n) => !n.off && (!S.pid || n.pid === S.pid) && (!S.fil || (n.et || []).includes(S.fil)));
    const sel = `<select class="ass-in" data-pn-pid aria-label="Pratica"><option value="">— tutte le pratiche —</option>${P.map((p) => `<option value="${esc(p.id)}"${S.pid === p.id ? " selected" : ""}>${esc(p.titolo)}</option>`).join("")}</select>`;
    let corpo;
    if (S.tab === "note") {
      corpo = `<div class="bib-r"><b>Nuova nota</b>${sel}<textarea class="ass-in" rows="3" data-pn-t aria-label="Testo della nota" placeholder="Cosa devi ricordare (resta solo sul tuo telefono)">${esc(S.nuova.t)}</textarea>
        <div class="ass-fr-l">${chips(S.nuova.et, "data-pn-etn")}</div><button class="mini ass-si" data-pn-add>Aggiungi la nota</button></div>
        <div class="ass-fr-l"><button class="chip${S.fil ? "" : " on"}" data-pn-fil="">Tutte</button>${ET.map((e) => `<button class="chip${S.fil === e ? " on" : ""}" data-pn-fil="${esc(e)}">${esc(e)} (${aperte(e).length})</button>`).join("")}</div>
        ${L.map((n) => `<div class="bib-r"><b>${n.ok ? "✓ " : ""}${esc(nomeP(n.pid))}</b> · ${new Date(n.d).toLocaleDateString("it-IT")}<p>${esc(n.t)}</p>
          <small class="ass-nota">${(n.et || []).map(esc).join(" · ")}</small><p><button class="mini" data-pn-ok="${esc(n.id)}">${n.ok ? "Riapri" : "Fatto"}</button> <button class="mini" data-pn-via="${esc(n.id)}" aria-label="Togli la nota">Togli</button></p></div>`).join("") || `<p class="ass-nota">Nessuna nota qui.</p>`}`;
    } else {
      const v = S.v || (S.v = { pid: S.pid, data: oggi(), part: "", odg: "", dec: "", az: "" }), V = verbali().filter((x) => !S.pid || x.pid === S.pid).slice(0, 8);
      corpo = `<div class="bib-r"><b>Nuovo verbale</b><select class="ass-in" data-pn-vpid aria-label="Pratica del verbale"><option value="">— scegli la pratica —</option>${P.map((p) => `<option value="${esc(p.id)}"${v.pid === p.id ? " selected" : ""}>${esc(p.titolo)}</option>`).join("")}</select>
        <input class="ass-in" type="date" data-pn-v="data" aria-label="Data della riunione" value="${esc(v.data)}"><input class="ass-in" data-pn-v="part" placeholder="Presenti" value="${esc(v.part)}"><input class="ass-in" data-pn-v="odg" placeholder="Ordine del giorno" value="${esc(v.odg)}">
        <textarea class="ass-in" rows="3" data-pn-v="dec" placeholder="Decisioni prese">${esc(v.dec)}</textarea><textarea class="ass-in" rows="4" data-pn-v="az" placeholder="Chi fa cosa, una riga per azione (es. Rossi porta la firma entro venerdì)">${esc(v.az)}</textarea>
        <div class="ass-vbtn"><button class="mini ass-si" data-pn-vsalva>Salva nella pratica</button> <button class="mini" data-pn-vcopia>Copia il testo</button></div>
        <p class="ass-nota">Le decisioni entrano tra i fatti della pratica e ogni riga di «chi fa cosa» diventa un compito.</p></div>
        ${V.map((x) => `<div class="bib-r"><b>${esc(nomeP(x.pid))}</b> · ${dIt(x.data)}<p>${esc(x.dec || x.az)}</p></div>`).join("")}`;
    }
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>Note e verbali</b><button class="mini" data-pn-x aria-label="Chiudi">✕</button></div>
      <div class="ass-fr-l"><button class="chip${S.tab === "note" ? " on" : ""}" data-pn-tab="note">Note interne</button><button class="chip${S.tab === "verbale" ? " on" : ""}" data-pn-tab="verbale">Verbale di riunione</button></div>
      ${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}${corpo}</div>`;
  }
  function apri() { let o = $("#pn-ov"); if (!o) { o = document.createElement("div"); o.id = "pn-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Note e verbali"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; render(); }
  function chiudi() { const o = $("#pn-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }

  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-pnote]")) { apri(); return; }
    if (!b("#pn-ov")) return;
    if (b("[data-pn-x]")) { chiudi(); return; }
    const tab = b("[data-pn-tab]"); if (tab) { S.tab = tab.dataset.pnTab; S.msg = ""; render(); return; }
    const en = b("[data-pn-etn]"); if (en) { const k = en.dataset.pnEtn, i = S.nuova.et.indexOf(k); if (i < 0) S.nuova.et.push(k); else S.nuova.et.splice(i, 1); render(); return; }
    const fi = b("[data-pn-fil]"); if (fi) { S.fil = fi.dataset.pnFil; render(); return; }
    if (b("[data-pn-add]")) { try { aggiungi(S.pid, S.nuova.t, S.nuova.et); S.nuova = { t: "", et: [] }; S.msg = "Nota aggiunta."; } catch (x) { S.msg = x.message || String(x); } render(); return; }
    const ok = b("[data-pn-ok]"); if (ok) { segna(ok.dataset.pnOk); render(); return; }
    const via = b("[data-pn-via]"); if (via) { togli(via.dataset.pnVia); S.msg = "Nota tolta: la ritrovi in «Tolti»."; render(); return; }
    if (b("[data-pn-vsalva]")) { try { const x = salvaVerbale(S.v); S.msg = `Verbale salvato: ${x.nc} compiti creati nella pratica.`; S.v = null; } catch (er) { S.msg = er.message || String(er); } render(); return; }
    if (b("[data-pn-vcopia]")) { const v = S.v || {}; try { navigator.clipboard.writeText(testoVerbale(v)); S.msg = "Testo copiato."; } catch (er) { S.msg = "Non riesco a copiare da qui."; } render(); }
  });
  document.addEventListener("change", (e) => {
    if (!e.target.closest || !e.target.closest("#pn-ov")) return;
    if (e.target.matches("[data-pn-pid]")) { S.pid = e.target.value; render(); }
    if (e.target.matches("[data-pn-vpid]")) { (S.v = S.v || {}).pid = e.target.value; }
  });
  // quello che scrivi non si tocca: durante la scrittura non si ridisegna niente
  document.addEventListener("input", (e) => {
    if (!e.target.closest || !e.target.closest("#pn-ov")) return;
    if (e.target.matches("[data-pn-t]")) S.nuova.t = e.target.value;
    if (e.target.matches("[data-pn-v]")) (S.v = S.v || {})[e.target.dataset.pnV] = e.target.value;
  });
  window.PraticaNote = { apri, chiudi, aggiungi, segna, togli, rimetti, tolte, aperte, salvaVerbale, testoVerbale, conta: () => aperte().length, ETICHETTE: ET };
})();
