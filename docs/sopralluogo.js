/* 🎙️ Sopralluogo a voce (v251, idea 24): scegli la pratica, detti le constatazioni stanza per stanza, l'app le numera e prepara una relazione
   di sopralluogo SENZA IA (nessuna richiesta consumata e nessun dato del cliente fuori dal telefono). Facoltativo: chiedere a un tecnico di sistemarla.
   Quello che scrive o detta non si tocca mai: il testo non viene ridisegnato mentre lavora. Bozze in ass_sopr (una per pratica). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lg = () => { try { return JSON.parse(localStorage.getItem("ass_sopr") || "{}"); } catch (e) { return {}; } };
  const sv = (o) => { try { localStorage.setItem("ass_sopr", JSON.stringify(o)); } catch (e) {} };
  // 📷 foto: restano sul telefono (IndexedDB «sa_sopr»), ridotte a 1280 px; la nota ne ricorda solo il numero
  const db = () => new Promise((ok, ko) => { const r = indexedDB.open("sa_sopr", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  const idb = async (modo, fn) => { const d = await db(); return new Promise((ok, ko) => { const t = d.transaction("f", modo), q = fn(t.objectStore("f")); t.oncomplete = () => ok(q && q.result); t.onerror = () => ko(t.error); }); };
  const fotoPut = (id, blob) => idb("readwrite", (o) => o.put(blob, id)), fotoGet = (id) => idb("readonly", (o) => o.get(id)), fotoDel = (id) => idb("readwrite", (o) => o.delete(id));
  async function riduci(file) {
    try { const bm = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(bm.width, bm.height)), c = document.createElement("canvas"); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height); return await new Promise((ok) => c.toBlob((b) => ok(b || file), "image/jpeg", 0.8)); } catch (e) { return file; }
  }
  const dataUrl = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
  async function aggiungiFoto(pid, file, testo) {
    const blob = await riduci(file), id = "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); await fotoPut(id, blob);
    const b = bozza(pid); b.note.push({ t: String(testo || "").trim() || "Foto", h: new Date().toTimeString().slice(0, 5), f: id }); salva(pid, b); return id;
  }
  async function pagina(pid) {
    const p = pratiche().find((x) => x.id === pid), b = bozza(pid); let n = 0, h = "";
    for (const x of b.note) { h += `<li>${esc(x.t)}${x.f ? `<br><img style="max-width:100%;max-height:420px" src="${await dataUrl(await fotoGet(x.f))}">` : ""}</li>`; n++; }
    return `<!doctype html><meta charset="utf-8"><title>Sopralluogo</title><body style="font-family:sans-serif;max-width:720px;margin:auto;padding:12px"><h2>Relazione di sopralluogo</h2><p><b>Pratica:</b> ${esc(p ? p.titolo : "—")}<br><b>Data:</b> ${new Date(b.d).toLocaleDateString("it-IT")}<br><b>Presenti:</b> ${esc(b.presenti || "da indicare")}</p><ol>${h || "<li>(nessuna annotazione)</li>"}</ol><p><small>Trascrizione di annotazioni prese sul posto: misure e conformità vanno controllate con rilievo e documenti.</small></p>`;
  }
  const S = { pid: "", sr: null, msg: "" };
  const pratiche = () => { try { return window.praticheTutte ? window.praticheTutte() : []; } catch (e) { return []; } };
  const bozza = (pid) => Object.assign({ presenti: "", note: [], d: Date.now() }, lg()[pid] || {});
  function salva(pid, b) { const o = lg(); o[pid] = b; sv(o); }
  // «stanza cucina ...» a voce: la parola «stanza/ambiente/locale» apre un nuovo titolo
  const aggiungi = (pid, t) => { t = String(t || "").trim(); if (!t) return false; const b = bozza(pid); b.note.push({ t, h: new Date().toTimeString().slice(0, 5) }); salva(pid, b); return true; };
  // v323: misure dettate («3,40 per 2,80», «3.4 x 2.8») → superficie scritta accanto e totale per stanza
  const num = (x) => parseFloat(String(x).replace(",", "."));
  function misure(t) { const m = String(t).match(/(\d+(?:[.,]\d+)?)\s*(?:x|×|per|\*)\s*(\d+(?:[.,]\d+)?)(?!\s*(?:x|×|per)\s*\d)/i); if (!m) return null; const a = num(m[1]) * num(m[2]); return isFinite(a) && a > 0 && a < 5000 ? a : null; }
  const fmt = (a) => a.toFixed(2).replace(".", ",") + " m²";
  function relazione(pid) {
    const p = pratiche().find((x) => x.id === pid), b = bozza(pid), data = new Date(b.d).toLocaleDateString("it-IT");
    let out = `RELAZIONE DI SOPRALLUOGO\nPratica: ${p ? p.titolo : "—"}\nData: ${data}\nPresenti: ${b.presenti || "da indicare"}\n\nCostatazioni:\n`;
    let n = 0, zona = "";
    let tz = 0, tt = 0; const chiudiZona = () => { if (tz) out += `   Superficie ${zona ? "di " + zona + " " : ""}dalle misure dettate: ${fmt(tz)}\n`; tz = 0; };
    const riga = (t) => { const a = misure(t); if (a) { tz += a; tt += a; return `${++n}. ${t} (= ${fmt(a)})\n`; } return `${++n}. ${t}\n`; };
    b.note.forEach((x) => { const m = x.t.match(/^(stanza|ambiente|locale|zona)\s+(.+?)[:\.]\s*(.*)$/i); if (m) { chiudiZona(); zona = m[2]; out += `\n${zona.toUpperCase()}\n`; if (m[3]) out += riga(m[3]); } else out += riga(x.t); });
    chiudiZona(); if (tt) out += `\nTotale delle superfici dalle misure dettate: ${fmt(tt)} (calcolo base × altezza, da verificare con rilievo).\n`;
    if (!n) out += "(nessuna annotazione)\n";
    return out + `\nDa verificare: quanto sopra è la trascrizione di annotazioni dettate sul posto; misure e conformità vanno controllate con rilievo e documenti.\n`;
  }
  function render() {
    const o = $("#sop-ov"); if (!o) return; const P = pratiche(); if (!S.pid && P[0]) S.pid = P[0].id; const b = S.pid ? bozza(S.pid) : null;
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🎙️ Sopralluogo a voce</b><button class="mini" data-sop-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Detta le constatazioni una alla volta (anche «stanza cucina: umidità sul muro nord»). La relazione si prepara sul telefono, senza IA.</p>
      ${P.length ? `<select class="ass-in" data-sop-pr>${P.map((p) => `<option value="${esc(p.id)}"${p.id === S.pid ? " selected" : ""}>${esc(String(p.titolo).slice(0, 50))}</option>`).join("")}</select>
      <input class="ass-in" id="sop-pres" placeholder="Presenti (nomi e ruoli)" value="${esc(b.presenti)}">
      <div class="hm-es"><button class="chip" data-sop-mic>🎤 Detta</button><button class="chip" data-sop-foto>📷 Foto</button><input type="file" id="sop-file" accept="image/*" capture="environment" multiple hidden></div>
      <textarea class="ass-in" id="sop-t" rows="3" placeholder="Scrivi o detta una constatazione"></textarea><button class="mini" data-sop-add>+ Aggiungi</button>
      <h3 class="bib-h">Annotazioni (${b.note.length})</h3>${b.note.map((x, i) => `<div class="bib-r"><small class="ass-nota">${esc(x.h)}</small> ${esc(x.t)}${x.f ? ` <img data-sop-img="${esc(x.f)}" alt="Foto" style="display:block;max-width:140px;max-height:100px;border-radius:6px">` : ""} <button class="mini" data-sop-del="${i}" aria-label="Togli">✕</button></div>`).join("") || `<p class="ass-nota">Ancora nessuna annotazione.</p>`}
      <div class="ass-az"><button class="mini" data-sop-rel>📄 Scarica relazione</button><button class="mini" data-sop-html>🖼️ Con foto (pagina)</button><button class="mini" data-sop-fatto>📎 Metti nella pratica</button><button class="mini" data-sop-tec>🧑‍💼 Fai sistemare a un tecnico</button><button class="mini" data-sop-nuovo>Nuovo sopralluogo</button></div>` : `<p class="ass-nota">Prima crea una pratica nello Studio.</p>`}
      ${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}</div>`;
    o.querySelectorAll("[data-sop-img]").forEach((im) => fotoGet(im.dataset.sopImg).then((bl) => { if (bl) im.src = URL.createObjectURL(bl); }).catch(() => {}));
  }
  function apri(pid) { let o = $("#sop-ov"); if (!o) { o = document.createElement("div"); o.id = "sop-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Sopralluogo a voce"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; if (pid) S.pid = pid; S.msg = ""; render(); }
  function chiudi() { fermaMic(); const o = $("#sop-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  function fermaMic() { if (S.sr) { try { S.sr.stop(); } catch (e) {} S.sr = null; } }
  function mic(btn) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, t = $("#sop-t");
    if (!SR) { S.msg = "La dettatura non c'è su questo telefono: usa il microfono della tastiera."; render(); return; }
    if (S.sr) { fermaMic(); return; }
    const r = (S.sr = new SR()); r.lang = "it-IT"; r.continuous = true; r.interimResults = false; btn.classList.add("on");
    r.onresult = (ev) => { for (let i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal && t) t.value = (t.value + " " + ev.results[i][0].transcript).trim(); };
    r.onend = () => { S.sr = null; btn.classList.remove("on"); };
    try { r.start(); } catch (e) { S.sr = null; btn.classList.remove("on"); }
  }
  const scarica = (nome, testo, tipo) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([testo], { type: tipo || "text/plain;charset=utf-8" })); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); };
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s); let t;
    if (b("[data-sopralluogo]")) { apri(); return; }
    if (!b("#sop-ov")) return;
    if (b("[data-sop-x]")) { chiudi(); return; }
    if (!S.pid) return;
    const pres = $("#sop-pres"); if (pres) { const bz = bozza(S.pid); if (bz.presenti !== pres.value) { bz.presenti = pres.value; salva(S.pid, bz); } }
    if ((t = b("[data-sop-mic]"))) { mic(t); return; }
    if (b("[data-sop-foto]")) { const f = $("#sop-file"); if (f) f.click(); return; }
    if (b("[data-sop-html]")) { pagina(S.pid).then((h) => scarica(`sopralluogo-${new Date().toISOString().slice(0, 10)}.html`, h, "text/html;charset=utf-8")); return; }
    if (b("[data-sop-add]")) { const ta = $("#sop-t"); if (aggiungi(S.pid, ta && ta.value)) { fermaMic(); S.msg = ""; render(); } return; }
    if ((t = b("[data-sop-del]"))) { const bz = bozza(S.pid), x = bz.note.splice(+t.dataset.sopDel, 1)[0]; if (x && x.f) fotoDel(x.f).catch(() => {}); salva(S.pid, bz); render(); return; }
    if (b("[data-sop-rel]")) { scarica(`sopralluogo-${new Date().toISOString().slice(0, 10)}.txt`, relazione(S.pid)); S.msg = "Relazione scaricata."; render(); return; }
    if (b("[data-sop-fatto]")) { const bz = bozza(S.pid); const ok = window.aggiungiFattoPratica && bz.note.length && window.aggiungiFattoPratica(S.pid, `📝 Sopralluogo del ${new Date(bz.d).toLocaleDateString("it-IT")}: ${bz.note.length} annotazioni. ${bz.note.slice(0, 2).map((x) => x.t).join(" · ")}`); S.msg = ok ? "Messo tra i fatti della pratica." : "Prima aggiungi almeno una annotazione."; render(); return; }
    if (b("[data-sop-tec]")) { const testo = relazione(S.pid); if (window.chiediAlVolo) { chiudi(); window.chiediAlVolo("Sistema in modo ordinato questa relazione di sopralluogo, senza inventare nulla:\n" + testo); } return; }
    if (b("[data-sop-nuovo]")) { bozza(S.pid).note.forEach((x) => x.f && fotoDel(x.f).catch(() => {})); const o = lg(); delete o[S.pid]; sv(o); S.msg = "Nuovo sopralluogo iniziato."; render(); return; }
  });
  document.addEventListener("change", async (e) => {
    if (e.target.id === "sop-file" && S.pid && e.target.files.length) { const ta = $("#sop-t"), testo = ta ? ta.value : ""; for (const f of e.target.files) await aggiungiFoto(S.pid, f, testo); S.msg = `${e.target.files.length} foto aggiunte.`; render(); return; } if (e.target.matches && e.target.matches("[data-sop-pr]")) { S.pid = e.target.value; S.msg = ""; render(); } if (e.target.id === "sop-pres" && S.pid) { const bz = bozza(S.pid); bz.presenti = e.target.value; salva(S.pid, bz); } });
  // per il backup completo: tutte le foto (id → file) e il rimetterle a posto
  const fotoIds = () => Object.values(lg()).flatMap((b) => (b.note || []).map((x) => x.f).filter(Boolean));
  window.Sopralluogo = { misure, apri, chiudi, aggiungi, relazione, bozza, aggiungiFoto, fotoGet, pagina, fotoIds, fotoPut, fotoEsiste: async (id) => !!(await fotoGet(id)) };
})();
