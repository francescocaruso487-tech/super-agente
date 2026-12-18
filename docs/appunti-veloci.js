/* ⚡ Appunti veloci (v401, idea da Blinko/Notes): scrivi subito, si salva da solo mentre digiti, fissi quelli che servono sempre in cima
   e quando vuoi li sposti come nota in una pratica. Restano SOLO sul telefono e non vanno mai all'IA. Tolto = resta in «Tolti». */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* memoria piena */ } };
  const KL = "appv_lista", KB = "appv_bozza";
  const lista = () => J(KL, []);
  const S = { msg: "", t: null, sposta: "" };
  const bozza = () => (S.t == null ? (S.t = String(J(KB, "") || "")) : S.t);
  let timer = 0;
  const salvaBozza = () => { clearTimeout(timer); timer = setTimeout(() => W(KB, S.t || ""), 350); };
  const nuovoId = () => "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
  function aggiungi(t) {
    t = String(t == null ? bozza() : t).trim().slice(0, 1000); if (!t) throw new Error("scrivi qualcosa");
    const L = lista(), a = { id: nuovoId(), t, fis: false, off: false, d: Date.now() };
    L.unshift(a); W(KL, L.slice(0, 300)); S.t = ""; W(KB, ""); return a;
  }
  const cambia = (id, f) => { const L = lista(), a = L.find((x) => x.id === id); if (!a) return false; f(a); W(KL, L); return true; };
  const fissa = (id) => cambia(id, (a) => { a.fis = !a.fis; });
  const togli = (id) => cambia(id, (a) => { a.off = true; });
  const rimetti = (id) => cambia(id, (a) => { a.off = false; });
  const tolte = () => lista().filter((a) => a.off);
  function inPratica(id, pid) {
    const a = lista().find((x) => x.id === id); if (!a || !pid) throw new Error("scegli la pratica");
    if (!window.PraticaNote) throw new Error("le note delle pratiche non sono pronte");
    window.PraticaNote.aggiungi(pid, a.t, []); togli(id); return true;
  }
  const ordinati = () => lista().filter((a) => !a.off).sort((x, y) => (y.fis ? 1 : 0) - (x.fis ? 1 : 0) || y.d - x.d);
  function render() {
    const o = $("#av-ov"); if (!o) return;
    const P = window.praticheTutte ? window.praticheTutte() : [];
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>Appunti veloci</b><button class="mini" data-av-x aria-label="Chiudi">✕</button></div>
      ${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}
      <div class="bib-r"><textarea class="ass-in" rows="3" data-av-t aria-label="Testo dell'appunto" placeholder="Scrivi o detta: si salva da solo, anche se chiudi">${esc(bozza())}</textarea><div class="ass-vbtn"><button class="mini ass-si" data-av-add>Salva l'appunto</button></div></div>
      ${ordinati().map((a) => `<div class="bib-r"><b>${a.fis ? "📌 " : ""}${new Date(a.d).toLocaleDateString("it-IT")}</b><p>${esc(a.t)}</p>
        ${S.sposta === a.id ? `<select class="ass-in" data-av-pid aria-label="Pratica"><option value="">— scegli la pratica —</option>${P.map((p) => `<option value="${esc(p.id)}">${esc(p.titolo)}</option>`).join("")}</select>` : ""}
        <p><button class="mini" data-av-fis="${esc(a.id)}">${a.fis ? "Non fissare" : "Fissa in cima"}</button> <button class="mini" data-av-sp="${esc(a.id)}">Metti in una pratica</button> <button class="mini" data-av-via="${esc(a.id)}" aria-label="Togli l'appunto">Togli</button></p></div>`).join("") || `<p class="ass-nota">Nessun appunto.</p>`}</div>`;
  }
  function apri() { let o = $("#av-ov"); if (!o) { o = document.createElement("div"); o.id = "av-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Appunti veloci"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; S.sposta = ""; render(); }
  function chiudi() { const o = $("#av-ov"); if (!o) return false; W(KB, S.t == null ? J(KB, "") : S.t); o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-appv]")) { apri(); return; }
    if (!b("#av-ov")) return;
    if (b("[data-av-x]")) { chiudi(); return; }
    if (b("[data-av-add]")) { try { aggiungi(); S.msg = "Appunto salvato."; } catch (x) { S.msg = x.message || String(x); } render(); return; }
    const f = b("[data-av-fis]"); if (f) { fissa(f.dataset.avFis); render(); return; }
    const sp = b("[data-av-sp]"); if (sp) { S.sposta = S.sposta === sp.dataset.avSp ? "" : sp.dataset.avSp; render(); return; }
    const v = b("[data-av-via]"); if (v) { togli(v.dataset.avVia); S.msg = "Appunto tolto: lo ritrovi in «Tolti»."; render(); }
  });
  document.addEventListener("change", (e) => {
    if (!e.target.matches || !e.target.matches("[data-av-pid]") || !S.sposta) return;
    try { inPratica(S.sposta, e.target.value); S.msg = "Messo tra le note della pratica."; S.sposta = ""; } catch (x) { S.msg = x.message || String(x); } render();
  });
  // quello che scrivi non si tocca: mentre digiti non si ridisegna niente
  document.addEventListener("input", (e) => { if (e.target.matches && e.target.matches("[data-av-t]")) { S.t = e.target.value; salvaBozza(); } });
  window.AppuntiVeloci = { apri, chiudi, aggiungi, fissa, togli, rimetti, tolte, inPratica, lista, bozza: () => J(KB, "") };
})();
