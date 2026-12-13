/* 📦 Backup completo (v261): un solo file .zip con TUTTO quello che sta solo sul telefono: pratiche, messaggi, clienti, allegati (come file veri, non dentro un
   json enorme), foto dei sopralluoghi, la Biblioteca (schede, testi letti e file originali) e le impostazioni (le chiavi delle IA NON ci sono, di proposito).
   Il file si ripristina da qui senza toccare quello che c'è già (si aggiunge solo quello che manca). Il .zip non è cifrato: contiene dati dei clienti,
   conservalo dove sai tu (Drive personale, PC, scheda). Il vecchio backup .json dello Studio resta com'è. Zip scritto «a mano» (senza compressione), nessuna libreria. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const S = { msg: "", corso: false, info: null };
  // ---------- zip (solo «store») ----------
  const TAB = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u8) => { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = TAB[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const enc = new TextEncoder(), dec = new TextDecoder();
  async function creaZip(files) { // files: [{nome, blob|testo}] → Blob
    const parti = [], cd = []; let off = 0;
    for (const f of files) {
      const dati = f.blob ? new Uint8Array(await f.blob.arrayBuffer()) : enc.encode(f.testo || ""), nome = enc.encode(f.nome), crc = crc32(dati);
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, 0, true); h.setUint16(12, 0x21, true);
      h.setUint32(14, crc, true); h.setUint32(18, dati.length, true); h.setUint32(22, dati.length, true); h.setUint16(26, nome.length, true); h.setUint16(28, 0, true);
      parti.push(h.buffer, nome, dati); cd.push({ nome, crc, n: dati.length, off }); off += 30 + nome.length + dati.length;
    }
    let cdLen = 0; const cdParti = [];
    for (const e of cd) { const h = new DataView(new ArrayBuffer(46)); h.setUint32(0, 0x02014b50, true); h.setUint16(4, 20, true); h.setUint16(6, 20, true); h.setUint16(8, 0x0800, true); h.setUint16(12, 0, true); h.setUint16(14, 0x21, true); h.setUint32(16, e.crc, true); h.setUint32(20, e.n, true); h.setUint32(24, e.n, true); h.setUint16(28, e.nome.length, true); h.setUint32(42, e.off, true); cdParti.push(h.buffer, e.nome); cdLen += 46 + e.nome.length; }
    const f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, cd.length, true); f.setUint16(10, cd.length, true); f.setUint32(12, cdLen, true); f.setUint32(16, off, true);
    return new Blob([...parti, ...cdParti, f.buffer], { type: "application/zip" });
  }
  async function leggiZip(file) { // → { nomi:[], blob(nome) }
    const fine = await file.slice(Math.max(0, file.size - 65557)).arrayBuffer(), v = new DataView(fine); let e = -1;
    for (let i = fine.byteLength - 22; i >= 0; i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error("non è un file zip");
    const n = v.getUint16(e + 10, true), cdLen = v.getUint32(e + 12, true), cdOff = v.getUint32(e + 16, true), cd = new DataView(await file.slice(cdOff, cdOff + cdLen).arrayBuffer()), E = {}; let p = 0;
    for (let i = 0; i < n; i++) { if (cd.getUint32(p, true) !== 0x02014b50) throw new Error("zip rovinato"); const met = cd.getUint16(p + 10, true), cs = cd.getUint32(p + 20, true), nl = cd.getUint16(p + 28, true), el = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true), lo = cd.getUint32(p + 42, true);
      E[dec.decode(new Uint8Array(cd.buffer, p + 46, nl))] = { met, cs, lo }; p += 46 + nl + el + cl; }
    return { nomi: Object.keys(E), async blob(nome) { const x = E[nome]; if (!x) return null; const l = new DataView(await file.slice(x.lo, x.lo + 30).arrayBuffer()), ini = x.lo + 30 + l.getUint16(26, true) + l.getUint16(28, true), dati = file.slice(ini, ini + x.cs);
      if (x.met === 0) return dati; if (x.met === 8 && window.DecompressionStream) return new Response(dati.stream().pipeThrough(new DecompressionStream("deflate-raw"))).blob(); throw new Error("compressione non supportata"); },
      async testo(nome) { const b = await this.blob(nome); return b ? await b.text() : null; } };
  }
  // ---------- cosa c'è sul telefono ----------
  async function conta() {
    const o = { foto: 0, bib: 0, bibMB: 0 };
    try { o.foto = window.Sopralluogo ? window.Sopralluogo.fotoIds().length : 0; } catch (e) {}
    try { if (window.BIBLIO && window.BIBLIO.esportaTutto) { const T = await window.BIBLIO.esportaTutto(); o.bib = T.doc.length; o.bibMB = T.file.reduce((a, f) => a + ((f.blob && f.blob.size) || 0), 0) / 1048576; } } catch (e) {}
    try { const s = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; o.uso = s && s.usage; } catch (e) {}
    return o;
  }
  async function crea(opz) {
    const A = window.BackupApi; if (!A) throw new Error("lo Studio non è ancora pronto");
    const { dati, blobs } = await A.costruisci(false), F = [], man = { app: "Rassegna-backup-completo", v: 1, data: new Date().toISOString(), versioneApp: window.VERSIONE_APP || "", pratiche: dati.pratiche.length, clienti: (dati.clienti || []).length, allegati: Object.keys(blobs).length, foto: 0, biblioteca: 0 };
    F.push({ nome: "copia.json", testo: JSON.stringify(dati) });
    for (const [n, b] of Object.entries(blobs)) F.push({ nome: n, blob: b });
    if (opz.foto && window.Sopralluogo) for (const id of window.Sopralluogo.fotoIds()) { const b = await window.Sopralluogo.fotoGet(id).catch(() => null); if (b) { F.push({ nome: "foto-sopralluogo/" + id, blob: b }); man.foto++; } }
    if (opz.bib && window.BIBLIO && window.BIBLIO.esportaTutto) { const T = await window.BIBLIO.esportaTutto(); F.push({ nome: "biblioteca/doc.json", testo: JSON.stringify(T.doc) }, { nome: "biblioteca/pezzi.json", testo: JSON.stringify(T.pezzi) }); T.file.forEach((f) => f.blob && F.push({ nome: "biblioteca/file/" + f.id, blob: f.blob })); man.biblioteca = T.doc.length; }
    F.unshift({ nome: "MANIFEST.json", testo: JSON.stringify(man, null, 1) });
    return { zip: await creaZip(F), man };
  }
  // v332: backup cifrato (facoltativo). Formato: «SACIF1» + sale(16) + iv(12) + AES-GCM; chiave da parola d'ordine (PBKDF2 600000). Senza parola d'ordine il file non si apre.
  const MAGIC = new TextEncoder().encode("SACIF1");
  async function chiaveDa(pass, salt) { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]); return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); }
  async function cifraBlob(blob, pass) {
    if (!pass || pass.length < 8) throw new Error("la parola d'ordine deve avere almeno 8 caratteri");
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), key = await chiaveDa(pass, salt);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, await blob.arrayBuffer()));
    return new Blob([MAGIC, salt, iv, ct], { type: "application/octet-stream" });
  }
  async function eCifrato(file) { const h = new Uint8Array(await file.slice(0, MAGIC.length).arrayBuffer()); return h.length === MAGIC.length && h.every((v, i) => v === MAGIC[i]); }
  async function decifraBlob(file, pass) {
    if (!pass) throw new Error("questo backup è cifrato: scrivi la parola d'ordine");
    const buf = new Uint8Array(await file.arrayBuffer()), salt = buf.slice(MAGIC.length, MAGIC.length + 16), iv = buf.slice(MAGIC.length + 16, MAGIC.length + 28), key = await chiaveDa(pass, salt);
    try { return new Blob([await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, buf.slice(MAGIC.length + 28))], { type: "application/zip" }); } catch (e) { throw new Error("parola d'ordine sbagliata o file rovinato"); }
  }
  async function ripristina(file) {
    if (await eCifrato(file)) file = await decifraBlob(file, S.pw || ($("#bk-pw") || {}).value || "");
    const Z = await leggiZip(file), man = JSON.parse((await Z.testo("MANIFEST.json")) || "null"); if (!man || man.app !== "Rassegna-backup-completo") throw new Error("non è un backup completo di questa app");
    const d = JSON.parse(await Z.testo("copia.json")), R = { pratiche: 0, foto: 0, bib: 0 };
    R.pratiche = await window.BackupApi.applica(d, async (x) => (x.file ? await Z.blob(x.file) : null));
    if (window.Sopralluogo) for (const nome of Z.nomi.filter((x) => x.startsWith("foto-sopralluogo/"))) { const id = nome.slice(17); if (!(await window.Sopralluogo.fotoEsiste(id))) { await window.Sopralluogo.fotoPut(id, await Z.blob(nome)); R.foto++; } }
    if (window.BIBLIO && window.BIBLIO.importaTutto && Z.nomi.includes("biblioteca/doc.json")) { const f = []; for (const nome of Z.nomi.filter((x) => x.startsWith("biblioteca/file/"))) f.push({ id: nome.slice(16), blob: await Z.blob(nome) }); R.bib = await window.BIBLIO.importaTutto({ doc: JSON.parse(await Z.testo("biblioteca/doc.json")), pezzi: JSON.parse((await Z.testo("biblioteca/pezzi.json")) || "[]"), file: f }); }
    return R;
  }
  // ---------- pannello ----------
  const giorni = () => { const t = +localStorage.getItem("ass_ultimo_backup") || 0; return t ? Math.floor((Date.now() - t) / 864e5) : null; };
  function render() {
    const o = $("#bk-ov"); if (!o) return; const I = S.info || {}, g = giorni(), mb = (x) => (x || 0).toLocaleString("it-IT", { maximumFractionDigits: 0 });
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>📦 Backup completo</b><button class="mini" data-bk-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Un solo file .zip con pratiche, clienti, allegati, foto dei sopralluoghi, Biblioteca e impostazioni. Le chiavi delle IA non ci sono. Il file non è cifrato: contiene dati dei clienti, conservalo in un posto sicuro.</p>
      <p class="ass-nota">${g == null ? "Non hai ancora fatto nessuna copia." : g === 0 ? "Ultima copia: oggi." : `Ultima copia: ${g} giorni fa.`}${I.uso ? ` · L'app occupa ${mb(I.uso / 1048576)} MB sul telefono.` : ""}</p>
      <label class="ass-check"><input type="checkbox" id="bk-foto" checked> Foto dei sopralluoghi (${I.foto || 0})</label>
      <label class="ass-check"><input type="checkbox" id="bk-bib" checked> Biblioteca (${I.bib || 0} documenti, circa ${mb(I.bibMB)} MB)</label>
      <label class="ass-nota">Parola d'ordine (facoltativa, almeno 8 caratteri): cifra il file. Serve anche per ripristinarlo; se la perdi il backup non si apre più.</label><input class="ass-in" id="bk-pw" type="password" autocomplete="new-password" placeholder="Parola d'ordine del backup">
      <div class="ass-az"><button class="mini on" data-bk-crea${S.corso ? " disabled" : ""}>${S.corso ? "⏳ Preparo il file…" : "📦 Crea il backup (.zip)"}</button><label class="mini" style="position:relative;overflow:hidden">♻️ Ripristina da un backup<input type="file" id="bk-file" style="position:absolute;inset:0;opacity:0;width:100%;height:100%"></label>${window.NativoApk && window.NativoApk.disponibile("FilePicker") ? '<button class="mini" data-bk-nativo>📂 Scegli il file (modo 2, per l\'APK)</button>' : ""}</div>
      <div class="ass-az" style="flex-direction:column;align-items:stretch"><b>🔁 Passa il backup a un altro telefono o all'APK, senza scegliere file</b>
        <small class="ass-nota">1) Nell'app dove hai i dati tocca «Manda al ponte»: ottieni un codice, già copiato. 2) Nell'altra app incolla il codice qui sotto e tocca «Prendi dal ponte». Serve il ponte Cloudflare; il file sparisce dopo 1 ora.</small>
        <div class="ass-az"><button class="mini" data-bk-invia${S.corso ? " disabled" : ""}>📤 Manda al ponte</button></div>
        <small class="ass-nota">🔑 Le chiavi delle IA NON stanno nel backup. Per portarle: scegli una parola d'ordine (almeno 8 caratteri, la ricordi tu) e tocca «Manda le chiavi»: viaggiano cifrate.</small>
        <input type="password" id="bk-kpw" placeholder="Parola d'ordine per le chiavi" autocomplete="off" value="${esc(S.kpw || "")}"><div class="ass-az"><button class="mini" data-bk-chiavi${S.corso ? " disabled" : ""}>🔑 Manda le chiavi (cifrate)</button></div>
        ${S.codice ? `<code style="word-break:break-all;user-select:all">${esc(S.codice)}</code>` : ""}
        <textarea id="bk-cod" rows="2" placeholder="Incolla qui il codice (SA1|…)" style="width:100%">${esc(S.cod || "")}</textarea>
        <div class="ass-az"><button class="mini on" data-bk-prendi${S.corso ? " disabled" : ""}>📥 Prendi dal ponte</button></div></div>
      ${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}<small class="ass-nota">Ripristinare aggiunge solo quello che manca: le pratiche e i documenti già presenti non si toccano.</small></div>`;
  }
  async function apri() { let o = $("#bk-ov"); if (!o) { o = document.createElement("div"); o.id = "bk-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Backup completo"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; render(); S.info = await conta(); render(); }
  function chiudi() { const o = $("#bk-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-backup]")) { apri(); return; }
    if (!b("#bk-ov")) return;
    if (b("[data-bk-x]")) { chiudi(); return; }
    if (b("[data-bk-crea]") && !S.corso) {
      const opz = { foto: !!($("#bk-foto") || {}).checked, bib: !!($("#bk-bib") || {}).checked, pw: ($("#bk-pw") || {}).value || "" }; S.corso = true; S.msg = ""; render();
      try { const pw = opz.pw, { zip: zip0, man } = await crea(opz), zip = pw ? await cifraBlob(zip0, pw) : zip0, a = document.createElement("a"); a.href = URL.createObjectURL(zip); a.download = `super-agente-backup-${new Date().toISOString().slice(0, 10)}.${pw ? "sacif" : "zip"}`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        localStorage.setItem("ass_ultimo_backup", String(Date.now())); if (window.Registro) window.Registro.annota("copia", `Backup completo: ${man.pratiche} pratiche, ${man.allegati} allegati, ${man.foto} foto, ${man.biblioteca} documenti`); if (window.Eventi) window.Eventi.emit("backup.fatto", { testo: `${man.pratiche} pratiche, ${man.allegati} allegati` });
        S.msg = `Fatto: ${man.pratiche} pratiche, ${man.clienti} clienti, ${man.allegati} allegati, ${man.foto} foto, ${man.biblioteca} documenti della Biblioteca (${(zip.size / 1048576).toLocaleString("it-IT", { maximumFractionDigits: 1 })} MB).`; } catch (x) { S.msg = "Non sono riuscito a fare il backup: " + (x && x.message ? x.message : "errore"); }
      S.corso = false; render(); return;
    }
  });
  // v301: nell'APK il selettore del browser può non aprirsi: il «modo 2» usa il selettore nativo di Android (plugin FilePicker) e passa il file all'app
  async function ripristinaFile(f) {
    S.pw = ($("#bk-pw") || {}).value || ""; S.corso = true; S.msg = "Ripristino…"; render();
    try { const R = await ripristina(f); S.msg = `Ripristinate ${R.pratiche} pratiche, ${R.foto} foto, ${R.bib} documenti della Biblioteca. Quello che c'era già non è stato toccato.`; if (window.Registro) window.Registro.annota("copia", "Backup completo ripristinato"); } catch (x) { S.msg = "Non riesco a ripristinare: " + (x && x.message ? x.message : "file non valido"); }
    S.corso = false; render();
  }
  document.addEventListener("click", async (e) => {
    if (!e.target.closest || !e.target.closest("[data-bk-nativo]")) return;
    try {
      const FP = window.NativoApk.plugin("FilePicker"), r = await FP.pickFiles({ limit: 1, readData: true }), x = r && r.files && r.files[0];
      if (!x) return;
      let blob = x.blob; if (!blob && x.data) { const bin = atob(x.data), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); blob = new Blob([u], { type: "application/zip" }); }
      if (!blob) throw new Error("il telefono non ha passato il file");
      await ripristinaFile(new File([blob], x.name || "backup.zip", { type: "application/zip" }));
    } catch (x) { if (!/cancel/i.test(String(x && x.message))) { S.msg = "Modo 2 non riuscito: " + (x && x.message ? x.message : "errore"); render(); } }
  });
  // v302: passaggio via ponte (Worker Cloudflare): pezzi da 18 MB, codice di 20 caratteri esadecimali
  const PEZZO = 18e6, leg = (k) => { try { const v = localStorage.getItem(k); return v == null ? "" : JSON.parse(v); } catch (e) { return ""; } };
  document.addEventListener("input", (e) => { if (e.target.id === "bk-cod") S.cod = e.target.value; if (e.target.id === "bk-kpw") S.kpw = e.target.value; });
  document.addEventListener("click", async (e) => {
    const c = e.target.closest && e.target.closest("#bk-ov"); if (!c || S.corso) return;
    if (e.target.closest("[data-bk-invia]")) {
      const ponte = String(leg("ass_ponte") || "").trim().replace(/\/+$/, ""), pw = leg("ass_h24_pw");
      if (!ponte || !pw) { S.msg = "Qui non c'è il ponte collegato (Altro → Studio → ufficio H24): serve nell'app dove hai i dati."; render(); return; }
      S.corso = true; S.msg = "Preparo e mando il backup…"; S.codice = ""; render();
      try {
        const { zip } = await crea({ foto: true, bib: true }), tot = Math.ceil(zip.size / PEZZO), a = new Uint8Array(10); crypto.getRandomValues(a); const cod = [...a].map((x) => x.toString(16).padStart(2, "0")).join("");
        if (tot > 6) throw new Error("il backup è troppo grande per il ponte (oltre 100 MB): togli le foto e riprova dal pannello");
        for (let n = 0; n < tot; n++) {
          S.msg = `Mando il pezzo ${n + 1} di ${tot}…`; render();
          const r = await fetch((/^https?:/i.test(ponte) ? ponte : "https://" + ponte) + "/studio/bkput", { method: "POST", headers: { "x-studio": pw, "x-codice": cod, "x-n": String(n), "x-tot": String(tot) }, body: zip.slice(n * PEZZO, (n + 1) * PEZZO) });
          if (!r.ok) throw new Error("il ponte ha risposto " + r.status + (r.status === 403 ? " (password dell'ufficio non valida)" : ""));
        }
        S.codice = "SA1|" + (/^https?:/i.test(ponte) ? ponte : "https://" + ponte) + "|" + cod;
        try { await navigator.clipboard.writeText(S.codice); S.msg = "Fatto. Il codice è stato copiato: incollalo nell'altra app entro 1 ora."; } catch (x) { S.msg = "Fatto. Copia il codice qui sotto (tienilo premuto) e incollalo nell'altra app entro 1 ora."; }
      } catch (x) { S.msg = "Non sono riuscito a mandarlo: " + (x && x.message ? x.message : "errore"); }
      S.corso = false; render(); return;
    }
    if (e.target.closest("[data-bk-chiavi]")) {
      const ponte = String(leg("ass_ponte") || "").trim().replace(/\/+$/, ""), pw = leg("ass_h24_pw"), P = ponte ? (/^https?:/i.test(ponte) ? ponte : "https://" + ponte) : "";
      if (!P || !pw) { S.msg = "Qui non c'è il ponte collegato (Altro → Studio → ufficio H24): serve nell'app dove hai le chiavi."; render(); return; }
      if (!window.Cassaforte || !window.Cassaforte.pacchetto) { S.msg = "Manca il modulo delle chiavi: ricarica l'app."; render(); return; }
      S.corso = true; S.msg = "Cifro e mando le chiavi…"; S.codice = ""; render();
      try {
        const { blocco, n } = await window.Cassaforte.pacchetto(S.kpw || ""), a = new Uint8Array(10); crypto.getRandomValues(a); const cod = [...a].map((x) => x.toString(16).padStart(2, "0")).join("");
        const r = await fetch(P + "/studio/bkput", { method: "POST", headers: { "x-studio": pw, "x-codice": cod, "x-n": "0", "x-tot": "1" }, body: new Blob([JSON.stringify(blocco)]) });
        if (!r.ok) throw new Error("il ponte ha risposto " + r.status + (r.status === 403 ? " (password dell'ufficio non valida)" : ""));
        S.codice = "SK1|" + P + "|" + cod;
        try { await navigator.clipboard.writeText(S.codice); S.msg = `Fatto: ${n} voci cifrate. Il codice è copiato: incollalo nell'altra app, scrivi la STESSA parola d'ordine e tocca «Prendi dal ponte».`; } catch (x) { S.msg = `Fatto: ${n} voci cifrate. Copia il codice qui sotto e incollalo nell'altra app con la stessa parola d'ordine.`; }
      } catch (x) { S.msg = "Non sono riuscito a mandare le chiavi: " + (x && x.message ? x.message : "errore"); }
      S.corso = false; render(); return;
    }
    if (e.target.closest("[data-bk-prendi]")) {
      const m = String(S.cod || ($("#bk-cod") || {}).value || "").trim().match(/^(SA1|SK1)\|(https:\/\/[^|\s]+)\|([0-9a-f]{20})$/);
      if (!m) { S.msg = "Il codice non è valido: deve cominciare con SA1| o SK1| e arrivare dall'altra app."; render(); return; }
      S.corso = true; S.msg = "Cerco il backup…"; render();
      try {
        const base = m[2].replace(/\/+$/, "") + "/bk/" + m[3], meta = await fetch(base); if (!meta.ok) throw new Error((await meta.json().catch(() => ({}))).errore || "ponte " + meta.status);
        const { tot } = await meta.json(), pezzi = [];
        if (m[1] === "SK1") {
          const r = await fetch(base + "/0"); if (!r.ok) throw new Error("pacchetto non disponibile");
          if (!window.Cassaforte || !window.Cassaforte.apriPacchetto) throw new Error("manca il modulo delle chiavi: ricarica l'app");
          const q = await window.Cassaforte.apriPacchetto(JSON.parse(await r.text()), S.kpw || ""); S.msg = `Chiavi arrivate (${q}). Riapri le impostazioni delle IA per vederle.`; S.corso = false; render(); return;
        }
        for (let n = 0; n < tot; n++) { S.msg = `Scarico il pezzo ${n + 1} di ${tot}…`; render(); const r = await fetch(base + "/" + n); if (!r.ok) throw new Error("pezzo " + (n + 1) + " non disponibile"); pezzi.push(await r.blob()); }
        S.corso = false; await ripristinaFile(new File(pezzi, "backup.zip", { type: "application/zip" })); return;
      } catch (x) { S.msg = "Non sono riuscito a prenderlo: " + (x && x.message ? x.message : "errore"); }
      S.corso = false; render();
    }
  });
  document.addEventListener("change", async (e) => {
    if (e.target.id !== "bk-file" || !e.target.files[0]) return; const f = e.target.files[0]; S.corso = true; S.msg = "Ripristino…"; render();
    try { const R = await ripristina(f); S.msg = `Ripristinate ${R.pratiche} pratiche, ${R.foto} foto, ${R.bib} documenti della Biblioteca. Quello che c'era già non è stato toccato.`; if (window.Registro) window.Registro.annota("copia", "Backup completo ripristinato"); } catch (x) { S.msg = "Non riesco a ripristinare: " + (x && x.message ? x.message : "file non valido"); }
    S.corso = false; render();
  });
  window.Backup = { cifraBlob, decifraBlob, eCifrato, apri, chiudi, crea, ripristina, creaZip, leggiZip, crc32 };
})();
