/* ✈️ Pronto per partire (v418): prima di andare in cantiere senza campo, un controllo solo di cosa funziona senza internet (app, mappe salvate, IA sul telefono, voce, Biblioteca, copia di sicurezza)
   con un tasto «Prepara l'app» che scarica in anticipo i file dell'app. E 🔊 «Ascolta il punto»: il telefono legge a voce lo stato di una pratica (obiettivo, cosa manca, scadenze).
   Niente va online: la lettura usa la voce del telefono. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const S = { msg: "", busy: false, r: null };
  const gb = (x) => (x / 1073741824).toLocaleString("it-IT", { maximumFractionDigits: 1 }) + " GB";

  // ---------- controllo ----------
  async function controlla() {
    const R = [];
    const sw = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
    let nShell = 0; try { if ("caches" in window) for (const k of await caches.keys()) if (k !== "mappa-offline") nShell += (await (await caches.open(k)).keys()).length; } catch (e) { /* senza cache */ }
    R.push({ id: "app", ok: sw && nShell > 20, t: "L'app funziona senza internet", d: sw ? `${nShell} file già sul telefono` : "Non ancora installata: apri l'app con internet e tocca «Prepara l'app»." });
    let nm = 0; try { nm = "caches" in window ? (await (await caches.open("mappa-offline")).keys()).length : 0; } catch (e) { /* niente */ }
    R.push({ id: "mappe", ok: nm > 0, t: "Mappe della zona di lavoro", d: nm ? `${nm.toLocaleString("it-IT")} immagini salvate` : "Nessuna zona salvata: apri la mappa, avvicinati al cantiere e premi «Zona offline»." });
    const cat = window.CatastoTel ? Object.values(window.CatastoTel.elenco()) : [];
    R.push({ id: "catasto", ok: cat.length > 0, t: "Catasto senza internet", d: cat.length ? `Particelle di ${cat.map((x) => x.n).join(", ")}` : "Nessun Comune salvato: si salva insieme alla «Zona senza internet» della mappa." });
    const att = J("loc_attivi", []);
    R.push({ id: "ia", ok: Array.isArray(att) && att.length > 0, t: "IA sul telefono", d: att && att.length ? `${att.length} modell${att.length === 1 ? "o attivo" : "i attivi"}` : "Nessun modello attivo: senza internet i tecnici non rispondono. Scaricane uno dal Gestore IA." });
    const voci = window.speechSynthesis ? speechSynthesis.getVoices().filter((v) => /^it/i.test(v.lang)).length : 0, piper = window.VocePiper && window.VocePiper.installata && window.VocePiper.installata();
    R.push({ id: "voce", ok: voci > 0 || !!piper, t: "Voce italiana per la lettura", d: voci > 0 || piper ? (piper ? "voce migliore scaricata" : "voce del telefono") : "Manca: installa una voce italiana nelle impostazioni del telefono." });
    let nb = 0; try { if (window.BIBLIO && window.BIBLIO.elenco) nb = (await window.BIBLIO.elenco()).length; } catch (e) { /* niente */ }
    R.push({ id: "biblio", ok: nb > 0, t: "Biblioteca con le norme", d: nb ? `${nb} documenti sul telefono` : "Vuota: carica i documenti o lascia fare «Riempi da sola»." });
    const t = +localStorage.getItem("ass_ultimo_backup") || 0, g = t ? Math.floor((Date.now() - t) / 864e5) : null;
    R.push({ id: "backup", ok: g != null && g <= 7, t: "Copia di sicurezza recente", d: g == null ? "Mai fatta: Altro → Backup." : g <= 7 ? (g === 0 ? "fatta oggi" : `fatta ${g} giorn${g === 1 ? "o" : "i"} fa`) : `l'ultima è di ${g} giorni fa` });
    let sp = ""; try { const e = await navigator.storage.estimate(); sp = `${gb(e.usage)} usati su ${gb(e.quota)}`; R.push({ id: "spazio", ok: e.quota - e.usage > 5e8, t: "Spazio libero", d: sp }); } catch (e) { /* senza stima */ }
    S.r = R; return R;
  }
  const SHELL_URL = () => { try { return fetch("sw.js", { cache: "no-store" }).then((r) => r.text()).then((t) => { const m = t.match(/const SHELL = (\[[^\]]*\])/); return m ? JSON.parse(m[1]) : []; }); } catch (e) { return Promise.resolve([]); } };
  async function prepara() {
    if (S.busy) return; S.busy = true; S.msg = "⏳ Scarico in anticipo i file dell'app…"; render();
    try {
      const L = await SHELL_URL(); let n = 0; const base = new URL("./", location.href);
      for (const f of L) { if (!navigator.onLine) throw new Error("internet non c'è"); try { const r = await fetch(new URL(f, base), { cache: "reload" }); if (r.ok) n++; } catch (e) { /* uno non va: gli altri sì */ } }
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) { const g = await navigator.serviceWorker.getRegistration(); if (g) g.update().catch(() => {}); }
      S.msg = `✅ Controllati ${n} file dell'app su ${L.length}.`;
    } catch (e) { S.msg = "Non riesco: " + (window.Italiano ? Italiano.traduci(String(e.message || e)) : String(e.message || e)) + "."; }
    S.busy = false; await controlla(); render();
  }

  // ---------- pannello ----------
  const chiudi = () => { const o = $("#pronto-ov"); if (o) o.remove(); document.body.style.overflow = ""; };
  function render() {
    let o = $("#pronto-ov"); if (!o) return; const R = S.r || [], ko = R.filter((x) => !x.ok).length;
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>✈️ Pronto per partire</b><button class="mini" data-pronto-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Prima di andare dove non c'è campo: controllo cosa funziona senza internet.</p>
      <p><b>${R.length ? (ko ? `${ko} cos${ko === 1 ? "a da sistemare" : "e da sistemare"}` : "Tutto pronto") : "Controllo…"}</b></p>
      ${R.map((x) => `<div class="mu-r"><span>${x.ok ? "✅" : "⚠️"} <b>${esc(x.t)}</b><br><small>${esc(x.d)}</small></span></div>`).join("")}
      ${S.msg ? `<p class="ass-nota" aria-live="polite">${esc(S.msg)}</p>` : ""}
      <div class="hm-es"><button class="pop-btn" data-pronto-prep${S.busy ? " disabled" : ""}>⬇️ Prepara l'app</button><button class="chip" data-pronto-ricontrolla>Ricontrolla</button></div></div>`;
  }
  async function apri() {
    chiudi(); const o = document.createElement("div"); o.id = "pronto-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Pronto per partire"); document.body.appendChild(o); document.body.style.overflow = "hidden"; S.r = null; S.msg = ""; render(); await controlla(); render();
  }

  // ---------- 🔊 ascolta il punto della pratica ----------
  const comp = (t, id) => (window.praticaCompila ? window.praticaCompila(t, id) : t);
  function testoPunto(p) {
    const oggi = new Date().toISOString().slice(0, 10), R = [];
    R.push(`Pratica: ${p.titolo || "senza titolo"}.`);
    const ob = p.obiettivo && p.obiettivo.t; if (ob) R.push(`Obiettivo: ${String(comp(ob, p.id)).slice(0, 200)}.`);
    const C = (p.compiti || []).filter((c) => !c.ok);
    if (C.length) {
      R.push(`Ci sono ${C.length} cose da fare.`);
      C.slice(0, 5).forEach((c) => { const sc = c.d ? (c.d < oggi ? ", scaduta" : c.d === oggi ? ", per oggi" : ", entro il " + c.d.split("-").reverse().join("/")) : ""; R.push(String(comp(c.t || "", p.id)).slice(0, 120) + sc + "."); });
    } else R.push("Non ci sono cose da fare aperte.");
    const F = ((window.Fatti && window.Fatti.di ? window.Fatti.di(p.id) : p.fatti) || []).slice(-2); if (F.length) R.push("Ultimi fatti: " + F.map((f) => String(f.t || f).slice(0, 100)).join(". ") + ".");
    if (p.note) R.push("Note: " + String(comp(p.note, p.id)).slice(0, 200) + ".");
    return R.join(" ");
  }
  function ascolta(pid) {
    const S2 = window.speechSynthesis; const P = J("ass_pratiche", []).find((x) => x.id === pid);
    if (!P) return { ok: false, motivo: "pratica non trovata" }; if (!S2) return { ok: false, motivo: "questo telefono non ha la voce" };
    const t = testoPunto(P); S2.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "it-IT"; const v = S2.getVoices().find((x) => /^it/i.test(x.lang)); if (v) u.voice = v; S2.speak(u);
    if (window.Registro) { try { window.Registro.annota("lettura", "Letto a voce il punto di una pratica (sul telefono)"); } catch (e) { /* senza registro */ } }
    return { ok: true, testo: t };
  }
  const zitto = () => { if (window.speechSynthesis) speechSynthesis.cancel(); };

  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-pronto]")) { apri(); return; }
    if (b("[data-pronto-x]")) { chiudi(); return; }
    if (b("[data-pronto-prep]")) { prepara(); return; }
    if (b("[data-pronto-ricontrolla]")) { controlla().then(render); return; }
    const as = b("[data-pronto-ascolta]"); if (as) { const r = ascolta(as.dataset.prontoAscolta); if (!r.ok && window.Popup) window.Popup.toast("Non riesco a leggere: " + r.motivo); return; }
    if (b("[data-pronto-zitto]")) zitto();
  });
  window.Pronto = { apri, chiudi, controlla, prepara, ascolta, zitto, testoPunto };
})();
