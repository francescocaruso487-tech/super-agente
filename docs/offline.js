/* 🗺️ Mappe senza internet (v247, idea n. 10/37 di ChatGPT: sfruttare il terabyte del telefono). Le zone salvate dalla mappa («📥 Zona offline») si vedono qui con data e numero di immagini,
   si tolgono una per una (senza toccare le immagini che servono a un'altra zona), e si sceglie quanto spazio concedere (tetto) e quanto dettaglio salvare.
   Il satellite si salva solo per le zone che scegli tu, mai in blocco. Stima: circa 25 KB a immagine. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const KB = 25, CAPS = [[6000, "Piccolo: circa 150 MB"], [20000, "Medio: circa 500 MB"], [60000, "Grande: circa 1,5 GB"], [150000, "Molto grande: circa 4 GB"]];
  const mb = (n) => (n * KB / 1024).toLocaleString("it-IT", { maximumFractionDigits: n * KB > 10240 ? 0 : 1 }) + " MB";
  const Z = () => (window.Mappa && window.Mappa.zoneOffline) || null;
  const catasto = (x) => { const n = window.CatastoTel ? window.CatastoTel.nomi(x.com) : []; return n.length ? "catasto di " + esc(n.join(", ")) : "catasto non ancora salvato"; };
  const S = { msg: "", tot: null, uso: null };
  async function conta() {
    try { S.tot = "caches" in window ? (await (await caches.open("mappa-offline")).keys()).length : 0; } catch (e) { S.tot = null; }
    try { const s = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; S.uso = s && s.usage != null ? { u: s.usage, q: s.quota } : null; } catch (e) { S.uso = null; }
  }
  function render() {
    const o = $("#off-ov"); if (!o) return; const z = Z(), L = z ? z.elenco() : [], cf = z ? z.conf() : { cap: 20000, det: "norm" };
    const gb = (x) => (x / 1073741824).toLocaleString("it-IT", { maximumFractionDigits: 1 }) + " GB";
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🗺️ Mappe senza internet</b><button class="mini" data-off-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Per salvare una zona: apri la mappa, avvicinati al cantiere, premi «📥 Zona offline». Qui le vedi e le togli. Insieme al satellite si salvano i confini delle particelle.</p>
      ${S.tot != null ? `<p><b>${S.tot.toLocaleString("it-IT")}</b> immagini salvate, circa ${mb(S.tot)}${S.uso ? ` · l'app usa in tutto ${gb(S.uso.u)} su ${gb(S.uso.q)} concessi dal telefono` : ""}</p>` : ""}${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}
      <h3 class="bib-h">Quanto spazio concedere</h3><select class="ass-in" data-off-cap>${CAPS.map(([v, l]) => `<option value="${v}"${cf.cap === v ? " selected" : ""}>${l}</option>`).join("")}</select>
      <small class="ass-nota">Quando si supera il tetto si tolgono prima le immagini più vecchie.</small>
      <h3 class="bib-h">Dettaglio delle prossime zone</h3><select class="ass-in" data-off-det><option value="norm"${cf.det === "norm" ? " selected" : ""}>Normale: vicino, fino alla massima nitidezza</option><option value="ampio"${cf.det === "ampio" ? " selected" : ""}>Ampio: zona più larga, meno nitida</option></select>
      <h3 class="bib-h">Le tue zone (${L.length})</h3>${L.slice().reverse().map((x) => `<div class="bib-r"><b>Zona del ${new Date(x.d).toLocaleDateString("it-IT")}</b><br><small class="ass-nota">${x.n} immagini (circa ${mb(x.n)}) · dettaglio ${x.det === "ampio" ? "ampio" : "normale"} · ${catasto(x)} · <a href="https://www.google.com/maps?q=${((x.box[0] + x.box[2]) / 2).toFixed(5)},${((x.box[1] + x.box[3]) / 2).toFixed(5)}" target="_blank" rel="noopener">vedi dove</a></small><br><button class="mini" data-off-del="${esc(x.id)}">Togli questa zona</button></div>`).join("") || `<p class="ass-nota">Ancora nessuna zona salvata.</p>`}</div>`;
  }
  async function apri() { let o = $("#off-ov"); if (!o) { o = document.createElement("div"); o.id = "off-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Mappe senza internet"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; render(); await conta(); render(); }
  function chiudi() { const o = $("#off-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s); let t;
    if (b("[data-mappe-off]")) { apri(); return; }
    if (!b("#off-ov")) return;
    if (b("[data-off-x]")) { chiudi(); return; }
    if ((t = b("[data-off-del]"))) { const n = await Z().togli(t.dataset.offDel); S.msg = `Zona tolta: ${n} immagini liberate.`; await conta(); render(); }
  });
  document.addEventListener("change", (e) => {
    if (!(e.target.closest && e.target.closest("#off-ov")) || !Z()) return;
    if (e.target.matches("[data-off-cap]")) { Z().setConf({ cap: +e.target.value }); S.msg = "Tetto cambiato."; render(); }
    if (e.target.matches("[data-off-det]")) { Z().setConf({ det: e.target.value }); S.msg = "Dettaglio cambiato."; render(); }
  });
  window.MappeOffline = { apri, chiudi, CAPS };
})();
