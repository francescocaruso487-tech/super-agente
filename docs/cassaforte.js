/* 🔐 Cassaforte delle chiavi (v244, dalla specifica ChatGPT «cifratura locale WebCrypto»). Le chiavi delle IA e delle ricerche (ass_*key, ass_piu)
   si cifrano con una parola d'ordine (PBKDF2 310.000 giri + AES-GCM 256, tutto sul telefono). Con la cassaforte CHIUSA le chiavi non stanno più in chiaro nel telefono;
   per usarle si sblocca (all'apertura, o quando si torna dopo un po'). Ogni volta che si chiude, quello che hai cambiato nel frattempo viene cifrato di nuovo.
   Sicurezza prima di tutto: prima di togliere le chiavi in chiaro si PROVA a decifrare; si scarica una copia cifrata; senza parola d'ordine le chiavi NON si recuperano
   (si rifanno dai siti delle IA: pratiche e dati restano). Non toccano la cassaforte: la password dell'ufficio H24 e il token Telegram (restano come prima).
   Limite onesto: se il sistema chiude l'app di colpo, le chiavi possono restare in chiaro fino alla riapertura. Chiavi: `ass_cassaforte` (blocco cifrato), `ass_cass_stato`, `ass_cass_min`. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const IT = 310000, enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = (u) => { let s = ""; new Uint8Array(u).forEach((c) => (s += String.fromCharCode(c))); return btoa(s); };
  const ub64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  const stato = () => (localStorage.getItem("ass_cassaforte") ? localStorage.getItem("ass_cass_stato") || "aperta" : "nessuna");
  const minuti = () => { const v = parseInt(localStorage.getItem("ass_cass_min") ?? "15", 10); return [0, 5, 15, 60].includes(v) ? v : 15; };
  const nomiChiavi = () => Object.keys(localStorage).filter((k) => /^ass_[a-z0-9]*key$/.test(k) || k === "ass_piu");
  let CK = null, SALT = null, nascosta = 0; // chiave di cifratura SOLO in memoria

  async function derivaChiave(pass, salt, it = IT) {
    const base = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: it }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function cifra(chiave, salt, oggetto, it = IT) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), d = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, chiave, enc.encode(JSON.stringify(oggetto)));
    return { v: 1, it, salt: b64(salt), iv: b64(iv), d: b64(d) };
  }
  async function decifra(chiave, blocco) { const p = await crypto.subtle.decrypt({ name: "AES-GCM", iv: ub64(blocco.iv) }, chiave, ub64(blocco.d)); return JSON.parse(dec.decode(p)); }
  const leggiBlocco = () => { try { return JSON.parse(localStorage.getItem("ass_cassaforte")); } catch (e) { return null; } };
  const raccogli = () => Object.fromEntries(nomiChiavi().map((k) => [k, localStorage.getItem(k)]).filter(([, v]) => v != null && v !== ""));
  const nota = (t) => { if (window.Registro) window.Registro.annota("cassaforte", t); };

  async function abilita(pass, pass2) {
    if (stato() !== "nessuna") throw new Error("la cassaforte c'è già");
    if (String(pass || "").length < 8) throw new Error("la parola d'ordine deve avere almeno 8 caratteri");
    if (pass !== pass2) throw new Error("le due parole d'ordine non sono uguali");
    const K = raccogli(); if (!Object.keys(K).length) throw new Error("non hai ancora nessuna chiave da proteggere: mettine una nel pannello delle chiavi");
    const salt = crypto.getRandomValues(new Uint8Array(16)), ck = await derivaChiave(pass, salt), blocco = await cifra(ck, salt, K);
    const prova = await decifra(ck, blocco); if (JSON.stringify(prova) !== JSON.stringify(K)) throw new Error("la prova di decifratura non è riuscita: non cambio niente");
    localStorage.setItem("ass_cassaforte", JSON.stringify(blocco)); localStorage.setItem("ass_cass_stato", "aperta"); CK = ck; SALT = salt;
    nota(`Cassaforte attivata (${Object.keys(K).length} chiavi)`); return Object.keys(K).length;
  }
  // cifra di nuovo le chiavi correnti e le toglie in chiaro; solo se la prova di decifratura riesce
  async function blocca() {
    if (stato() === "nessuna") return false; if (stato() === "chiusa") return true;
    if (!CK) throw new Error("per chiudere serve prima sbloccare con la parola d'ordine");
    const K = raccogli(), blocco = await cifra(CK, SALT, K), prova = await decifra(CK, blocco);
    if (JSON.stringify(prova) !== JSON.stringify(K)) throw new Error("la prova di decifratura non è riuscita: le chiavi restano dove sono");
    localStorage.setItem("ass_cassaforte", JSON.stringify(blocco)); Object.keys(K).forEach((k) => localStorage.removeItem(k)); localStorage.setItem("ass_cass_stato", "chiusa");
    nota("Cassaforte chiusa"); return true;
  }
  async function sblocca(pass) {
    const bl = leggiBlocco(); if (!bl) throw new Error("nessuna cassaforte");
    const salt = ub64(bl.salt), ck = await derivaChiave(String(pass || ""), salt, bl.it || IT); let K;
    try { K = await decifra(ck, bl); } catch (e) { throw new Error("parola d'ordine sbagliata"); }
    Object.entries(K).forEach(([k, v]) => { if (localStorage.getItem(k) == null) localStorage.setItem(k, v); }); // una chiave appena scritta non si perde
    CK = ck; SALT = salt; localStorage.setItem("ass_cass_stato", "aperta"); nota("Cassaforte sbloccata"); return Object.keys(K).length;
  }
  async function disabilita(pass) {
    if (stato() === "nessuna") return;
    if (stato() === "chiusa" || !CK) await sblocca(pass);
    localStorage.removeItem("ass_cassaforte"); localStorage.removeItem("ass_cass_stato"); CK = SALT = null; nota("Cassaforte tolta: le chiavi sono di nuovo in chiaro");
  }
  function scaricaCopia() {
    const bl = localStorage.getItem("ass_cassaforte"); if (!bl) throw new Error("non c'è niente da scaricare");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([bl], { type: "application/json" })); a.download = "chiavi-cifrate-super-agente.json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function importaCopia(testo) {
    let b; try { b = JSON.parse(testo); } catch (e) { throw new Error("il file non è valido"); }
    if (!b || b.v !== 1 || !b.salt || !b.iv || !b.d) throw new Error("questo file non è una copia delle chiavi");
    if (stato() !== "nessuna") throw new Error("c'è già una cassaforte: toglila prima");
    localStorage.setItem("ass_cassaforte", JSON.stringify(b)); localStorage.setItem("ass_cass_stato", "chiusa");
  }

  // v304: pacchetto cifrato per portare le chiavi in un'altra app (es. PWA → APK) senza che passino in chiaro: stessa cifratura della cassaforte,
  // con una parola d'ordine scelta al momento. Include anche l'indirizzo del ponte e la password dell'ufficio H24 (servono per lavorare con lo stesso ufficio).
  const EXTRA = ["ass_ponte", "ass_h24_pw"];
  async function pacchetto(pass) {
    if (String(pass || "").length < 8) throw new Error("la parola d'ordine deve avere almeno 8 caratteri");
    if (stato() === "chiusa") throw new Error("la cassaforte è chiusa: sbloccala prima (Altro → Cassaforte delle chiavi)");
    const K = raccogli(); EXTRA.forEach((k) => { const v = localStorage.getItem(k); if (v != null && v !== "") K[k] = v; });
    if (!Object.keys(K).some((k) => !EXTRA.includes(k))) throw new Error("qui non ci sono chiavi IA da mandare");
    const salt = crypto.getRandomValues(new Uint8Array(16)), ck = await derivaChiave(pass, salt), blocco = await cifra(ck, salt, K);
    return { blocco, n: Object.keys(K).length };
  }
  async function apriPacchetto(blocco, pass) {
    if (!blocco || blocco.v !== 1 || !blocco.salt || !blocco.iv || !blocco.d) throw new Error("non è un pacchetto di chiavi");
    let K; try { K = await decifra(await derivaChiave(String(pass || ""), ub64(blocco.salt), blocco.it || IT), blocco); } catch (e) { throw new Error("parola d'ordine sbagliata"); }
    const ok = Object.entries(K).filter(([k]) => /^ass_[a-z0-9]*key$/.test(k) || k === "ass_piu" || EXTRA.includes(k));
    ok.forEach(([k, v]) => localStorage.setItem(k, v)); nota(`Chiavi ricevute da un'altra app (${ok.length})`); return ok.length;
  }

  const S = { msg: "", copiata: false };
  function render() {
    const o = $("#cas-ov"); if (!o) return;
    const st = stato(), m = minuti();
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🔐 Cassaforte delle chiavi</b><button class="mini" data-cas-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Cifra le chiavi delle IA e delle ricerche con una parola d'ordine tua. Chiusa, nel telefono non restano chiavi in chiaro. <b>Se perdi la parola d'ordine le chiavi non si recuperano</b>: dovrai rifarle dai siti delle IA (le pratiche e i dati non si toccano). Restano fuori la password dell'ufficio H24 e il token Telegram.</p>
      <p><b>Stato:</b> ${st === "nessuna" ? "⚪ non attiva" : st === "chiusa" ? "🔒 chiusa" : CK ? "🔓 aperta" : "🔓 aperta (da richiudere: scrivi la parola d'ordine)"}</p>${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}
      ${st === "nessuna" ? `<input class="ass-in" type="password" data-cas-p1 placeholder="Parola d'ordine (almeno 8 caratteri)" autocomplete="new-password"><input class="ass-in" type="password" data-cas-p2 placeholder="Ripetila" autocomplete="new-password"><button class="mini ass-si" data-cas-on>Attiva la cassaforte</button>` : ""}
      ${st !== "nessuna" ? `<button class="mini" data-cas-copia>⬇️ Scarica la copia cifrata</button>${S.copiata ? "" : `<small class="ass-nota"> Consigliato: tienila al sicuro (serve la stessa parola d'ordine).</small>`}
        ${st === "chiusa" || !CK ? `<input class="ass-in" type="password" data-cas-p1 placeholder="Parola d'ordine" autocomplete="current-password"><button class="mini ass-si" data-cas-sb>${st === "chiusa" ? "Sblocca" : "Sblocca per poter richiudere"}</button>` : `<button class="mini ass-si" data-cas-bl>🔒 Chiudi adesso</button>`}
        <h3 class="bib-h">Chiusura automatica</h3><select class="ass-in" data-cas-min>${[[0, "Appena esco dall'app"], [5, "Dopo 5 minuti fuori dall'app"], [15, "Dopo 15 minuti fuori dall'app"], [60, "Dopo 1 ora fuori dall'app"]].map(([v, l]) => `<option value="${v}"${m === v ? " selected" : ""}>${l}</option>`).join("")}</select>
        <h3 class="bib-h">Disattivare la cassaforte</h3><p class="ass-nota">Puoi spegnerla e riaccenderla quando vuoi, anche con una parola d'ordine nuova: le chiavi non si perdono.</p><input class="ass-in" type="password" data-cas-p3 placeholder="Parola d'ordine" autocomplete="current-password"><button class="mini" data-cas-off>Disattiva la cassaforte (chiavi di nuovo in chiaro)</button>` : `<h3 class="bib-h">Hai già una copia?</h3><input class="ass-in" type="file" accept=".json,application/json" data-cas-file>`}</div>`;
  }
  function apri() { let o = $("#cas-ov"); if (!o) { o = document.createElement("div"); o.id = "cas-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Cassaforte delle chiavi"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; render(); }
  function chiudi() { const o = $("#cas-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  const val = (s) => ($(s) || {}).value || "";
  const prova = async (f) => { try { S.msg = (await f()) || ""; } catch (x) { S.msg = x.message || String(x); } render(); };
  // richiesta di sblocco all'apertura dell'app
  function chiedi() {
    if (stato() === "nessuna" || CK || $("#cas-ask")) return;
    const d = document.createElement("div"); d.id = "cas-ask"; d.className = "sk-ov"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Sblocca le chiavi");
    d.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🔐 Sblocca le chiavi</b></div><p class="ass-nota">Scrivi la parola d'ordine per usare le IA con le tue chiavi. Senza, l'app funziona solo con le IA che non ne hanno bisogno.</p><input class="ass-in" type="password" data-ask-p autocomplete="current-password" placeholder="Parola d'ordine"><p class="ass-nota" data-ask-m></p><button class="mini ass-si" data-ask-ok>Sblocca</button> <button class="mini" data-ask-no>Più tardi</button></div>`;
    document.body.appendChild(d);
  }
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-cassaforte]")) { apri(); return; }
    if (b("[data-ask-no]")) { const d = $("#cas-ask"); if (d) d.remove(); return; }
    if (b("[data-ask-ok]")) { try { await sblocca(val("[data-ask-p]")); const d = $("#cas-ask"); if (d) d.remove(); if (window.aggiornaStudio) window.aggiornaStudio(); } catch (x) { const m = $("[data-ask-m]"); if (m) m.textContent = x.message; } return; }
    if (!b("#cas-ov")) return;
    if (b("[data-cas-x]")) { chiudi(); return; }
    if (b("[data-cas-on]")) { await prova(async () => { const n = await abilita(val("[data-cas-p1]"), val("[data-cas-p2]")); return `Attivata: ${n} chiavi protette. Scarica ora la copia cifrata e poi chiudi la cassaforte.`; }); return; }
    if (b("[data-cas-copia]")) { try { scaricaCopia(); S.copiata = true; S.msg = "Copia scaricata."; } catch (x) { S.msg = x.message; } render(); return; }
    if (b("[data-cas-sb]")) { await prova(async () => { const n = await sblocca(val("[data-cas-p1]")); return `Sbloccata: ${n} chiavi pronte.`; }); return; }
    if (b("[data-cas-bl]")) { await prova(async () => { await blocca(); return "Chiusa: le chiavi non sono più in chiaro."; }); return; }
    if (b("[data-cas-off]")) { await prova(async () => { await disabilita(val("[data-cas-p3]")); return "Cassaforte disattivata: le chiavi sono di nuovo in chiaro. Puoi riattivarla quando vuoi."; }); }
  });
  document.addEventListener("change", (e) => {
    if (e.target.matches && e.target.matches("[data-cas-min]")) { localStorage.setItem("ass_cass_min", e.target.value); return; }
    if (e.target.matches && e.target.matches("[data-cas-file]") && e.target.files[0]) { e.target.files[0].text().then((t) => { try { importaCopia(t); S.msg = "Copia caricata: scrivi la parola d'ordine per sbloccare."; } catch (x) { S.msg = x.message; } render(); chiedi(); }); }
  });
  // chiusura quando si esce dall'app
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { nascosta = Date.now(); if (CK && stato() === "aperta" && minuti() === 0) blocca().catch(() => {}); }
    else if (CK && stato() === "aperta" && nascosta && Date.now() - nascosta >= minuti() * 60e3) { nascosta = 0; blocca().then(chiedi).catch(() => {}); }
    else if (stato() !== "nessuna" && !CK && stato() === "chiusa") chiedi();
  });
  window.addEventListener("pagehide", () => { if (CK && stato() === "aperta" && minuti() === 0) blocca().catch(() => {}); });
  setTimeout(chiedi, 1200);
  window.Cassaforte = { pacchetto, apriPacchetto, apri, chiudi, abilita, blocca, sblocca, disabilita, scaricaCopia, importaCopia, stato, nomiChiavi, sbloccata: () => !!CK };
})();
