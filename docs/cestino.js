/* 🗑️ Cestino (v341, idea da File Guardian di Good Guardians): le pratiche eliminate restano 30 giorni e si possono recuperare con conversazione e documenti.
   I documenti veri si cancellano solo alla scadenza o con «Svuota». Tutto sul telefono. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const K = "ass_cestino", GG = 30 * 864e5;
  const lg = () => { try { return JSON.parse(localStorage.getItem(K) || "[]"); } catch (e) { return []; } };
  const sv = (L) => { try { localStorage.setItem(K, JSON.stringify(L)); } catch (e) { /* pieno */ } };
  const esc = (x) => String(x == null ? "" : x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let msg = "";
  function metti(p, chat) { const L = lg().filter((x) => x.p.id !== p.id); L.unshift({ p, chat: chat || null, d: Date.now() }); sv(L.slice(0, 20)); if (window.Registro) { try { window.Registro.annota("cestino", "Pratica spostata nel cestino"); } catch (e) { /* diario */ } } }
  function elimina(x) { if (window.delDocsPraticaCestino) window.delDocsPraticaCestino(x.p.id).catch(() => {}); }
  function pulisci() { const lim = Date.now() - GG, L = lg(), tieni = L.filter((x) => x.d > lim); L.filter((x) => x.d <= lim).forEach(elimina); if (tieni.length !== L.length) sv(tieni); }
  function ripristina(id) { const L = lg(), i = L.findIndex((x) => x.p.id === id); if (i < 0) return false; const ok = window.ripristinaPraticaCestino && window.ripristinaPraticaCestino(L[i].p, L[i].chat); if (ok) { L.splice(i, 1); sv(L); } return !!ok; }
  function svuota() { lg().forEach(elimina); sv([]); }
  function render() {
    const o = $("#cst-ov"); if (!o) return; const L = lg();
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🗑️ Cestino</b><button class="mini" data-cst-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Le pratiche eliminate restano qui 30 giorni, con conversazione e documenti.</p>${msg ? `<p class="ass-nota">${esc(msg)}</p>` : ""}
      ${L.length ? L.map((x) => `<div class="bib-r"><b>${esc(x.p.titolo)}</b><br><small class="ass-nota">eliminata il ${new Date(x.d).toLocaleDateString("it-IT")} · si cancella il ${new Date(x.d + GG).toLocaleDateString("it-IT")}</small><br><button class="mini ass-si" data-cst-r="${esc(x.p.id)}">♻️ Recupera</button></div>`).join("") + `<button class="mini" data-cst-v>Svuota il cestino</button>` : `<p class="ass-nota">Il cestino è vuoto.</p>`}</div>`;
  }
  function apri() { pulisci(); let o = $("#cst-ov"); if (!o) { o = document.createElement("div"); o.id = "cst-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Cestino"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; msg = ""; render(); }
  function chiudi() { const o = $("#cst-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-cestino]")) { apri(); return; }
    if (!b("#cst-ov")) return;
    if (b("[data-cst-x]")) { chiudi(); return; }
    const r = b("[data-cst-r]"); if (r) { msg = ripristina(r.dataset.cstR) ? "Pratica recuperata: la trovi nello Studio." : "Non riesco a recuperarla (esiste già?)."; render(); return; }
    if (b("[data-cst-v]")) { svuota(); msg = "Cestino svuotato."; render(); }
  });
  setTimeout(pulisci, 5000);
  window.Cestino = { metti, lista: lg, ripristina, svuota, pulisci, apri, chiudi };
})();
