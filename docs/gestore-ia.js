/* 🧠 Gestore delle IA sul telefono (v264): una sola schermata in Altro con tutti i modelli che girano sul telefono (web-llm):
   quali sono già scaricati, quanto pesano, quale è in uso, la velocità provata, e i tasti Usa / Prova velocità / Togli.
   Dà un consiglio dai risultati veri delle prove e libera spazio con un tasto (toglie tutti tranne quello in uso, con doppio tocco).
   Usa solo le funzioni di locale.js: niente scaricamenti da soli, i modelli si scaricano solo quando premi «Usa» o «Prova velocità». */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const S = { dentro: {}, spazio: null, bat: null, m: {}, conferma: "", msg: "", caricato: false };
  const gb = (mb) => (mb / 1024).toLocaleString("it-IT", { maximumFractionDigits: 1 }) + " GB";
  const L = () => window.Locale;
  async function leggi() {
    const l = L(); if (!l) return;
    try { S.dentro = await l.inMemoria(); } catch (e) { S.dentro = {}; }
    try { S.spazio = await l.spazio(); } catch (e) { S.spazio = null; }
    try { S.bat = await l.batteria(); } catch (e) { S.bat = null; }
    S.caricato = true;
  }
  function consiglio() {
    const l = L(), B = l.banco(), P = l.cat.filter((x) => B[x.id] && B[x.id].tps > 0);
    if (!P.length) return "Prova la velocità di almeno due modelli: poi qui ti dico quale conviene sul tuo telefono.";
    const buoni = P.filter((x) => B[x.id].primo <= 10), pool = buoni.length ? buoni : P, mig = pool.slice().sort((a, b) => B[b.id].tps - B[a.id].tps)[0];
    const b = B[mig.id]; return `Il più veloce che hai provato è ${mig.nome}: ${b.tps.toLocaleString("it-IT")} parole al secondo, la prima parola arriva in ${b.primo.toLocaleString("it-IT")} s.${l.scelto() === mig.id ? " È già quello in uso." : " Puoi metterlo in uso."}`;
  }
  function render() {
    const o = $("#gi-ov"); if (!o) return; const l = L();
    if (!l) { o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🧠 IA sul telefono</b><button class="mini" data-gi-x aria-label="Chiudi">✕</button></div><p class="ass-vuoto">Il modulo delle IA sul telefono non è caricato.</p></div>`; return; }
    const B = l.banco(), uso = l.scelto(), scaricati = l.cat.filter((x) => S.dentro[x.id]), tot = scaricati.reduce((n, x) => n + x.mb, 0), sp = S.spazio;
    const riga = (x) => { const b = B[x.id], dentro = !!S.dentro[x.id], inUso = uso === x.id && !!S.dentro[x.id], scelto = uso === x.id && !dentro, st = S.m[x.id];
      return `<div class="ass-comp bib-doc"><span><b>${inUso || scelto ? "⭐ " : ""}${esc(x.nome)}</b><small>${dentro ? "✅ nel telefono" : scelto ? "scelto, ancora da scaricare" : "non scaricato"} · ${gb(x.mb)}${b ? ` · provato: ${b.tps.toLocaleString("it-IT")} parole/s, prima parola in ${b.primo.toLocaleString("it-IT")} s` : ""}<br>${esc(x.nota)}${st ? `<br><b>${esc(st)}</b>` : ""}</small></span>
        <span class="ass-locb"><button class="mini${inUso ? " on" : ""}" data-gi-usa="${esc(x.id)}">${inUso ? "In uso" : dentro ? "Usa" : "Scarica e usa"}</button><button class="mini" data-gi-vel="${esc(x.id)}">⏱️ Prova</button>${dentro ? `<button class="mini" data-gi-via="${esc(x.id)}">${S.conferma === x.id ? "Sicuro? Tocca ancora" : "🗑️ Togli"}</button>` : ""}</span></div>`; };
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🧠 IA sul telefono</b><button class="mini" data-gi-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Qui gestisci le IA che girano dentro il telefono: funzionano anche senza internet e senza limiti di richieste. Si scaricano solo quando lo chiedi (consiglio il Wi-Fi: pesano GB).</p>
      <p class="ass-nota">${l.webgpu() ? "✅ Questo telefono può farle girare." : "⚠️ Questo browser non supporta ancora la scheda grafica per le IA: i modelli grandi non partono."}
        ${S.bat ? ` Batteria ${S.bat.livello}%${S.bat.carica ? " (in carica)" : ""}.` : ""}${sp && sp.quota ? ` L'app occupa ${(sp.usato / 1073741824).toLocaleString("it-IT", { maximumFractionDigits: 1 })} GB su ${Math.round(sp.quota / 1073741824)} GB disponibili${sp.fisso ? ", dati protetti" : ""}.` : ""}</p>
      ${sp && sp.det ? `<p class="ass-nota">📦 <b>Dove va lo spazio:</b> ${[["indexedDB", "documenti, pratiche e Biblioteca"], ["caches", "mappe, voci e file dell'app"], ["serviceWorkerRegistrations", "motore dell'app"], ["fileSystem", "modelli e voci"]].filter(([k]) => sp.det[k] > 1048576).map(([k, n]) => `${n}: ${(sp.det[k] / 1048576).toLocaleString("it-IT", { maximumFractionDigits: 0 })} MB`).join(" · ") || "poco, meno di 1 MB per voce"}</p>` : ""}
      ${window.VocePiper && window.VocePiper.installata() ? `<div class="ass-az"><button class="mini" data-gi-piperrim>Rimuovi la voce migliore (libera ~60 MB)</button></div>` : ""}
      <label class="ass-chk"><input type="checkbox" data-gi-scheda${localStorage.getItem("ass_scheda") === "1" ? " checked" : ""}> Risposte a scheda fissa (breve · norma · rischi · prossimo passo · non verificato) nella chat con le IA gratuite</label>
      ${window.NativoApk && window.NativoApk.nativo ? `<div class="ass-az" style="flex-direction:column;align-items:stretch"><small class="ass-nota">📲 App Android: versione nativa <b>${esc(localStorage.getItem("apk_mio") || "?")}</b>${localStorage.getItem("apk_ult") ? ` · ultima pubblicata <b>${esc(localStorage.getItem("apk_ult"))}</b>` : ""}. Le novità dell'app arrivano da sole; l'APK nuovo serve solo per le parti native.</small><div class="ass-az"><button class="mini on" data-gi-apk>🔄 Controlla se c'è un nuovo APK</button>${window.NativoApk.nuovoApk() ? `<button class="mini" data-gi-apkscarica>⬇️ Scarica il guscio ${esc(String(window.NativoApk.nuovoApk().n))}</button>` : ""}</div></div>` : ""}
      ${window.VocePiper && window.VocePiper.supportato() ? `<div class="ass-az"><button class="mini${window.VocePiper.installata() ? "" : " on"}" data-gi-piper>${S.pdl ? esc(S.pdl) : window.VocePiper.installata() ? "🔊 Voce migliore (Piper): installata ✓" : "🔊 Scarica la voce migliore per la lettura (~60 MB)"}</button></div>` : ""}
      ${sp && !sp.fisso ? `<div class="ass-az"><button class="mini" data-gi-tieni>🛡️ Proteggi i dati dell'app dalla pulizia automatica</button></div>` : ""}
      <p class="ass-nota"><b>💡 ${esc(consiglio())}</b></p>
      ${l.cat.map(riga).join("")}
      <p class="ass-nota">${scaricati.length ? `Nel telefono: ${scaricati.length} model${scaricati.length === 1 ? "lo" : "li"}, circa ${gb(tot)}.` : "Nessun modello grande scaricato."}</p>
      <label class="ass-chk"><input type="checkbox" id="gi-staff"${l.staffetta.attiva() ? " checked" : ""}> Staffetta: un modello per mestiere, solo tra quelli già scaricati</label>
      <div class="ass-az">${scaricati.filter((x) => x.id !== uso).length ? `<button class="mini" data-gi-libera>${S.conferma === "tutti" ? "Sicuro? Tocca ancora" : "🧹 Libera spazio: togli tutti tranne quello in uso"}</button>` : ""}<button class="mini" data-gi-ric>🔄 Aggiorna</button></div>
      ${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}</div>`;
  }
  async function apri() { let o = $("#gi-ov"); if (!o) { o = document.createElement("div"); o.id = "gi-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "IA sul telefono"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; S.conferma = ""; render(); await leggi(); render(); }
  function chiudi() { const o = $("#gi-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  const nota = (t) => { if (window.Registro) window.Registro.annota("ia-locale", t); };
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-gestoreia]")) { apri(); return; }
    if (!b("#gi-ov")) return;
    const l = L(); if (b("[data-gi-x]")) { chiudi(); return; }
    if (b("[data-gi-ric]")) { S.msg = ""; await leggi(); render(); return; }
    if (b("[data-gi-scheda]")) { try { localStorage.setItem("ass_scheda", b("[data-gi-scheda]").checked ? "1" : "0"); } catch (x) { /* pieno */ } return; }
    if (b("[data-gi-apk]")) { S.msg = "Controllo le novità dell'APK…"; render(); try { const n = await window.NativoApk.controllaApk(); S.msg = n ? `C'è un nuovo APK (guscio ${n.n}, tu hai il ${n.mio}): tocca «Scarica» qui sopra.` : "Hai già l'APK più recente."; } catch (x) { S.msg = "Non riesco a controllare (serve la rete): " + String((x && x.message) || x).slice(0, 80); } render(); window.dispatchEvent(new Event("apk-nuovo")); return; }
    if (b("[data-gi-apkscarica]")) { window.NativoApk.scaricaApk(); return; }
    if (b("[data-gi-piperrim]")) { if (window.VocePiper) await window.VocePiper.rimuovi(); S.msg = "Voce migliore rimossa: la lettura torna alla voce del telefono (o si può riscaricare quando vuoi)."; await leggi(); render(); return; }
    if (b("[data-gi-piper]")) { const V = window.VocePiper; if (!V || S.pdl) return; if (V.installata()) { S.msg = "La voce migliore è già installata: la usa «🔊 Leggi» nella Biblioteca."; render(); return; }
      S.pdl = "Scarico… 0%"; render(); try { await V.scarica((pc) => { S.pdl = `Scarico… ${pc}%`; render(); }); V.imposta(true); S.pdl = ""; S.msg = "Voce migliore pronta: funziona anche senza rete. Usa «🔊 Leggi» nella Biblioteca."; } catch (x) { S.pdl = ""; S.msg = "Non sono riuscito a scaricare la voce (" + String((x && x.message) || x).slice(0, 90) + "). Riprova con la rete."; } render(); return; }
    if (b("[data-gi-tieni]")) { S.msg = "Controllo…"; render(); const ok = await l.tieni(), apk = !!(window.NativoApk && window.NativoApk.nativo); S.msg = ok ? (apk ? "Protetti: nell'app Android i dati stanno nella memoria privata dell'app e Android non li cancella da solo (si perdono solo se disinstalli l'app o cancelli i dati da Impostazioni). Ogni tanto fai la copia di sicurezza." : "Dati protetti: il browser non li cancella da solo.") : "Il telefono non ha concesso la protezione: succede se l'app non è installata sulla schermata Home. Nessun danno: fai ogni tanto la copia di sicurezza (.zip)."; await leggi(); render(); return; }
    const u = b("[data-gi-usa]"); if (u) {
      const id = u.dataset.giUsa, x = l.cat.find((y) => y.id === id);
      if (x && !S.dentro[id] && window.Popup) {
        // v353: scaricare GB va confermato, con peso, tipo di rete e spazio libero
        const c = navigator.connection || {}, wifi = c.type ? c.type === "wifi" : (c.effectiveType ? null : null), sp = S.spazio, libero = sp && sp.quota ? (sp.quota - sp.usato) / 1048576 : null;
        const avv = [wifi === false || c.saveData ? "⚠️ Non sei sul Wi-Fi: userai i dati del telefono." : wifi ? "Sei sul Wi-Fi." : "Meglio con il Wi-Fi.", libero != null ? (libero < x.mb * 1.2 ? `⚠️ Spazio libero stimato ${Math.round(libero)} MB: potrebbe non bastare.` : `Spazio libero stimato: ${gb(libero)}.`) : "", S.bat && !S.bat.carica && S.bat.livello < 30 ? `⚠️ Batteria al ${S.bat.livello}%: collega il caricatore.` : ""].filter(Boolean).join("\n");
        if (!(await window.Popup.conferma({ icona: "⬇️", titolo: `Scaricare ${x.nome}?`, testo: `Pesa circa ${gb(x.mb)}. Resta nel telefono e funziona anche senza rete.\n${avv}`, ok: "Scarica e usa" }))) return;
      }
      try { await l.scegli(id); localStorage.setItem("loc_grande", "1"); S.m[id] = S.dentro[id] ? "Metto in uso…" : "Scarico il modello (può volerci qualche minuto)…"; render();
        const t = setInterval(render, 1500);
        try { await l.prepara("grande", (st) => { S.m[id] = st; }); S.m[id] = "✅ In uso"; nota(`IA sul telefono: in uso ${x ? x.nome : id}`); } finally { clearInterval(t); }
      } catch (err) { S.m[id] = "⚠️ " + (err && err.message ? err.message : err); }
      await leggi(); render(); return;
    }
    const v = b("[data-gi-vel]"); if (v) {
      const id = v.dataset.giVel; localStorage.setItem("loc_grande", "1"); S.m[id] = "Preparo la prova (la prima volta scarica il modello)…"; render(); const t = setInterval(render, 1500);
      try { const r = await l.provaVelocita(id, (st) => { S.m[id] = st; }); S.m[id] = `Prova fatta: ${r.tps.toLocaleString("it-IT")} parole al secondo.`; } catch (err) { S.m[id] = "⚠️ " + (err && err.message ? err.message : err); } finally { clearInterval(t); }
      await leggi(); render(); return;
    }
    const via = b("[data-gi-via]"); if (via) {
      const id = via.dataset.giVia; if (S.conferma !== id) { S.conferma = id; render(); return; } S.conferma = "";
      try { await l.elimina(id); S.m[id] = "Tolto dal telefono."; nota("IA sul telefono: tolto " + l.nomeMod(id)); } catch (err) { S.m[id] = "⚠️ " + (err && err.message ? err.message : err); }
      await leggi(); render(); return;
    }
    if (b("[data-gi-libera]")) {
      if (S.conferma !== "tutti") { S.conferma = "tutti"; render(); return; } S.conferma = ""; let n = 0;
      for (const x of l.cat) if (S.dentro[x.id] && x.id !== l.scelto()) { try { await l.elimina(x.id); n++; } catch (err) { /* uno che resta */ } }
      S.msg = `Tolti ${n} modelli dal telefono.`; if (n) nota(`IA sul telefono: liberato spazio (${n} modelli tolti)`); await leggi(); render();
    }
  });
  document.addEventListener("change", (e) => { if (e.target && e.target.id === "gi-staff" && L()) { L().staffetta.imposta(e.target.checked); } });
  window.GestoreIA = { apri, chiudi, consiglio, leggi };
})();
