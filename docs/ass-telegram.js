/* Telegram dello studio: pannello, ritiro dei messaggi e dei file, promemoria
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssTelegram = (ctx) => {
  const { get, put, A, nuovoId, PR, salvaLista, pratica, tx, addDoc, delDoc, caricaDocs, cliente, tecnico, ponte, smista, aggiorna, checklistDoc, titoloAnon, dIt, FASI, faseDi, h24On, h24Pw, h24Chiama, h24Sync, h24Ritira, h24Giro, h24Affida, riprendiSospesi, problema, annota, ricordaRichiesta, leggiFaldoneUno, exifInfo } = ctx;
  // ---------- ✈️ TELEGRAM (v202): parli con lo studio anche con l'app chiusa (passa dal Worker, serve l'ufficio collegato) ----------
  function pannelloTelegram() {
    const t = get("ass_tg", null);
    return `<div class="ass-tg"><b>✈️ Telegram: lo studio risponde anche ad app chiusa</b>
      ${t && t.collegato ? `<p class="ass-nota">✅ Collegato al bot <b>@${esc(t.bot)}</b>. Scrivigli o mandagli un vocale: risponde un tecnico con le pratiche (senza nomi). Le soluzioni trovate di notte arrivano anche lì con 👍 / 👎. Ogni mattina alle 8 ti manda il Buongiorno dello studio (o scrivi <b>/oggi</b>).</p><button class="mini" data-ass-tgtogli>Scollega Telegram</button>`
      : t && t.codice ? `<p class="ass-nota">Ultimo passo: apri <a href="https://t.me/${esc(t.bot)}" target="_blank" rel="noopener">@${esc(t.bot)}</a> e scrivi <b>/start ${esc(t.codice)}</b>. Poi torna qui e tocca 🔍 Controlla l'ufficio.</p><button class="mini" data-ass-tgtogli>Annulla</button>`
      : `<ol class="ass-nota"><li>Su Telegram apri <a href="https://t.me/BotFather" target="_blank" rel="noopener">@BotFather</a>, scrivi <b>/newbot</b>, dagli un nome (es. «Studio Francesco») e un nome utente che finisce con «bot».</li><li>Copia il <b>token</b> che ti dà (numeri, due punti, lettere) e incollalo qui sotto.</li></ol>
        <input id="ass-tg-tok" placeholder="123456789:AA…" autocomplete="off" value="${esc(A.tgTok || "")}" oninput="this.dataset.v=1"><button class="mini ass-si" data-ass-tgcollega${A.tgIn ? " disabled" : ""}>${A.tgIn ? "⏳ Collego…" : "✈️ Collega Telegram"}</button>`}
      ${A.tgErr ? `<p class="ass-nota">⚠️ ${esc(A.tgErr)}</p>` : ""}</div>`;
  }
  async function collegaTelegram(togli) {
    // il token si legge PRIMA di ridisegnare il pannello (ridisegnando il campo si svuota)
    const grezzo = (($("#ass-tg-tok") || {}).value || A.tgTok || "").trim(); A.tgTok = grezzo;
    A.tgIn = true; A.tgErr = ""; aggiorna();
    try { const RT = /\d{5,}:[A-Za-z0-9_-]{30,}/, tok = (grezzo.match(RT) || grezzo.replace(/\s+/g, "").match(RT) || [])[0] || "";
      if (!togli && !tok) throw new Error(grezzo ? "nel testo incollato non trovo il token: deve essere tipo 123456789:AAH… (numeri, due punti, circa 35 lettere)" : "incolla prima il token che ti ha dato @BotFather"); const d = await h24Chiama("telegram", togli ? { togli: true } : { token: tok }); put("ass_tg", d.tg || null); A.tgTok = ""; }
    catch (e) { A.tgErr = e.message === "password" ? "Prima collega l'ufficio H24 (sopra)." : e.message; } finally { A.tgIn = false; aggiorna(); }
  }
  // messaggi e risposte arrivati da Telegram mentre l'app era chiusa
  // v212: anche ⏰ promemoria, ➕ pratiche nuove, 📸 foto e 📄 documenti (scaricati dal ponte e messi nel Faldone), note e spostamenti
  const quandoTg = (t) => new Date(t).toLocaleString("it-IT", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  async function tuttiDocs() { return (await tx("readonly", (st) => st.getAll()).catch(() => [])) || []; }
  async function daTelegram(d) {
    const presi = [];
    if (d.tg !== undefined) put("ass_tg", d.tg);
    // un ritiro alla volta (h24Ritira parte da più punti): un file non entra mai due volte nel Faldone
    if (A.tgRit) return presi; A.tgRit = true;
    try { return await daTelegramUno(d, presi); } finally { A.tgRit = false; }
  }
  async function daTelegramUno(d, presi) {
    // le liste si rileggono e si salvano a ogni modifica: un «Fatto» toccato mentre si scaricano i file non si perde
    const cambia = (k, fn) => { const X = get(k, []); fn(X); put(k, X.slice(k === "ass_tg_log" ? -60 : k === "ass_tg_fare" ? -30 : -20)); };
    const L = { push: (x) => cambia("ass_tg_log", (X) => X.push(x)) };
    const fatto = (p, t) => { (p.fatti = p.fatti || []).push({ t, fig: p.fig, d: Date.now(), auto: true }); p.agg = Date.now(); p.nuoviAvvisi = (p.nuoviAvvisi || 0) + 1; };
    for (const x of d.telegram || []) {
      try {
        if (!x.tipo) { L.push(x); const m = /DA FARE:\s*(.+)$/im.exec(x.a || ""); if (m) cambia("ass_tg_fare", (F) => F.push({ t: m[1].trim().slice(0, 200), d: x.d })); }
        else if (x.tipo === "prom") { if (!x.fatto) cambia("ass_tg_fare", (F) => { const f = F.find((f) => f.pr === x.rif); if (f) { f.quando = x.t; f.t = "⏰ " + quandoTg(x.t) + " · " + x.cosa; } else F.push({ t: "⏰ " + quandoTg(x.t) + " · " + x.cosa, d: x.d, pr: x.rif, quando: x.t }); }); }
        else if (x.tipo === "promfatto") cambia("ass_tg_fare", (F) => { const k = F.findIndex((f) => f.pr === String(x.rif).replace(/^pr/, "")); if (k >= 0) F.splice(k, 1); });
        else if (x.tipo === "promsposta") cambia("ass_tg_fare", (F) => { const f = F.find((f) => f.pr === String(x.rif).replace(/^pr/, "")); if (f) { f.quando = x.t; f.t = f.t.replace(/^⏰ [^·]+·/, "⏰ " + quandoTg(x.t) + " ·"); } });
        else if (x.tipo === "nuova") {
          if (!PR.some((p) => p.tgNv === String(x.id).replace(/^tg-/, ""))) {
            const sm = smista(x.testo), p = { id: nuovoId(), fig: x.fig || sm.fig, team: x.fig ? [] : sm.team, cliente: "", titolo: x.testo.replace(/\s+/g, " ").slice(0, 70), titNuova: true, note: "", stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "", imm: {}, tgNv: String(x.id).replace(/^tg-/, ""), daTg: true };
            PR.push(p); annota(p.id, "Nuovo cliente: " + x.testo.replace(/^[\s,:;.-]+/, ""));
            // il nome del cliente va in rubrica e nel titolo resta nella forma «Nome – cosa serve», così all'IA arriva mascherato
            // se il nome non si riconosce (es. dettato tutto minuscolo) il titolo resta generico: nelle notifiche non deve mai finire un nome
            const cl = cliente(p.cliente); if (!(cl && cl.nome)) p.titolo = "Nuovo cliente da Telegram – da completare"; else { const resto = x.testo.replace(new RegExp(cl.nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), "").replace(/^[\s,:;.-]+|[\s,;:-]+$/g, "").replace(/\s+/g, " "); p.titolo = (cl.nome + " – " + (resto || "nuova pratica")).slice(0, 80); }
            ricordaRichiesta(p, x.testo, false); fatto(p, "➕ Pratica aperta da Telegram");
          }
        }
        else if (x.tipo === "nuovafig") { const p = PR.find((y) => y.tgNv === x.rif); if (p && x.fig) { p.fig = x.fig; p.team = (p.team || []).filter((t) => t !== x.fig); } }
        else if (x.tipo === "media") {
          if ((await tuttiDocs()).some((y) => y.tgm === x.rif)) { presi.push(x.id); continue; }
          const r = await fetch(ponte() + "/studio/file?m=" + encodeURIComponent(x.rif), { headers: { "x-studio": h24Pw() } });
          if (!r.ok) throw new Error("file " + r.status);
          const blob = await r.blob(); let p = x.pid ? pratica(x.pid) : null;
          if (!p && x.nuova) { const sm = smista(x.descr || x.nome); p = { id: nuovoId(), fig: sm.fig, team: sm.team, cliente: "", titolo: (x.foto ? "Sopralluogo" : "Documento") + " da Telegram – da completare", titNuova: true, note: "", stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "", imm: {}, daTg: true }; PR.push(p); }
          const doc = { id: nuovoId(), pid: p ? p.id : "_tg", nome: x.nome, mime: x.mime || blob.type, size: blob.size, blob, creato: Date.now(), escluso: true, cat: x.cat || (x.foto ? "Foto e sopralluogo" : "Altro"), tgm: x.rif, descr: x.descr || "", nota: x.nota || "" };
          // 📸 v221: foto mandata su Telegram come FILE (tiene la posizione): la posizione va sulla mappa della pratica
          if (/^image\//.test(doc.mime)) { try { const ex = exifInfo(await blob.slice(0, 262144).arrayBuffer()); if (ex.lat != null) doc.gps = { lat: ex.lat, lon: ex.lon }; } catch (e) { /* foto senza posizione */ } }
          await addDoc(doc);
          const testo = `${x.foto ? "📸 Foto dal sopralluogo" : "📄 Documento"} da Telegram «${x.nome}»: ${x.descr || "da guardare"}${(x.punti || []).length ? " Da notare: " + x.punti.join("; ") + "." : ""}${(x.scad || []).length ? " Scadenze: " + x.scad.join("; ") + "." : ""}${x.nota ? " Nota del titolare: " + x.nota : ""}`;
          if (p) fatto(p, testo.slice(0, 900)); else cambia("ass_tg_sosp", (S) => S.push({ doc: doc.id, nome: x.nome, descr: x.descr || "", testo: testo.slice(0, 900), d: x.d, foto: !!x.foto }));
        }
        else if (x.tipo === "mediainfo") {
          // il bot ha finito di leggere il file dopo che l'app l'aveva già ritirato: si aggiornano descrizione, categoria e pratica
          const doc = (await tuttiDocs()).find((y) => y.tgm === x.rif);
          if (doc) {
            doc.descr = x.descr || doc.descr; if (x.cat) doc.cat = x.cat; let p = pratica(doc.pid);
            if (!p && x.pid && pratica(x.pid)) { p = pratica(x.pid); doc.pid = p.id; cambia("ass_tg_sosp", (S) => { const k = S.findIndex((y) => y.doc === doc.id); if (k >= 0) S.splice(k, 1); }); }
            await addDoc(doc);
            const testo = `${doc.mime && /^image/.test(doc.mime) ? "📸 Foto" : "📄 Documento"} da Telegram «${doc.nome}»: ${x.descr || ""}${(x.punti || []).length ? " Da notare: " + x.punti.join("; ") + "." : ""}${(x.scad || []).length ? " Scadenze: " + x.scad.join("; ") + "." : ""}`;
            if (p) fatto(p, testo.slice(0, 900)); else cambia("ass_tg_sosp", (S) => { const y = S.find((z) => z.doc === doc.id); if (y) { y.descr = x.descr || y.descr; y.testo = testo.slice(0, 900); } });
          }
        }
        else if (x.tipo === "sposta" || x.tipo === "nota") {
          const doc = (await tuttiDocs()).find((y) => y.tgm === x.rif);
          if (doc) {
            if (x.tipo === "nota") { doc.nota = x.nota; await addDoc(doc); const p = pratica(doc.pid); if (p) fatto(p, `✍️ Nota sul file «${doc.nome}»: ${x.nota}`.slice(0, 600)); }
            else {
              let p = x.pid ? pratica(x.pid) : null;
              if (!p && x.nuova) { const sm = smista(doc.descr || doc.nome); p = { id: nuovoId(), fig: sm.fig, team: sm.team, cliente: "", titolo: "Pratica da Telegram – da completare", titNuova: true, note: "", stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "", imm: {}, daTg: true }; PR.push(p); }
              if (p && doc.pid !== p.id) { doc.pid = p.id; await addDoc(doc); const S = get("ass_tg_sosp", []), y = S.find((z) => z.doc === doc.id); fatto(p, (y ? y.testo : `📎 File da Telegram «${doc.nome}»`).slice(0, 900)); cambia("ass_tg_sosp", (S2) => { const k = S2.findIndex((z) => z.doc === doc.id); if (k >= 0) S2.splice(k, 1); }); }
            }
          }
        }
        presi.push(x.id);
      } catch (e) { if (Date.now() - (x.d || 0) > 864e5) problema("File o messaggio da Telegram", e); } // riprova al prossimo ritiro; si segna solo se non va da un giorno
    }
    for (const x of d.tgDec || []) { const p = PR.find((y) => y.sera && y.sera.rid === x.rid); if (p) { p.sera.tg = x.ok ? "si" : "no"; (p.fatti = p.fatti || []).push({ t: `Da Telegram hai risposto ${x.ok ? "SÌ" : "NO"} alla proposta: ${String(p.sera.ora || "").slice(0, 160)}`, fig: p.fig, d: x.d }); } presi.push(x.id); }
    salvaLista();
    return presi;
  }
  document.addEventListener("change", async (e) => {
    const sel = e.target.closest && e.target.closest("[data-ass-tgsposta]"); if (!sel || !sel.value) return;
    const S = get("ass_tg_sosp", []), x = S[+sel.dataset.assTgsposta], p = pratica(sel.value); if (!x || !p) return;
    const doc = (await tuttiDocs()).find((y) => y.id === x.doc); if (doc) { doc.pid = p.id; await addDoc(doc); }
    (p.fatti = p.fatti || []).push({ t: x.testo, fig: p.fig, d: Date.now(), auto: true }); p.agg = Date.now();
    S.splice(+sel.dataset.assTgsposta, 1); put("ass_tg_sosp", S); salvaLista(); aggiorna();
  });
  // ---------- 📤 CONDIVIDI → SUPER AGENTE (v214): file e testi condivisi da WhatsApp, Gmail, Galleria… (Web Share Target) ----------
  // Il service worker li mette nella cache «condivisi»; qui diventano documenti del Faldone in attesa di pratica (pid «_cond»).
  // La pratica giusta si indovina SENZA IA (nomi dei clienti e parole del titolo nel nome del file o nel testo): un tocco per confermare.
  // Appena entrano in una pratica, il Faldone li legge da solo (scadenze, categoria). Niente esce dal telefono.
  const CAT_NOME = [["Catasto", /visur|planimetr|catast|docfa|pregeo/i], ["Titoli edilizi e urbanistica", /cila|scia|permesso|pdc|concession|condono|sanatori|agibil/i], ["Foto e sopralluogo", /^(img|foto|pxl|whatsapp image|screenshot)/i], ["Contratti e atti", /rogito|atto|contratt|compravend|preliminar/i], ["Progetto, disegni e calcoli", /\.(ifc|dwg|dxf)$|tavol|pianta|prospett|sezion/i]];
  function indovinaPratica(nome, testo) {
    const t = (" " + String(nome || "") + " " + String(testo || "") + " ").toLowerCase().replace(/[_\-.]+/g, " ");
    let best = null, bp = 0;
    for (const p of PR.filter((x) => x.stato === "aperta" && !x.corso)) {
      const cl = cliente(p.cliente) || {}; let pt = 0;
      String(cl.nome || "").toLowerCase().split(/\s+/).filter((w) => w.length >= 4).forEach((w) => { if (t.includes(" " + w + " ")) pt += 3; });
      String(p.titolo || "").toLowerCase().replace(/[^a-zàèéìòù0-9 ]/g, " ").split(/\s+/).filter((w) => w.length >= 5).forEach((w) => { if (t.includes(w)) pt += 1; });
      if ((p.imm || {}).comune && t.includes(String(p.imm.comune).toLowerCase())) pt += 1;
      if (pt > bp) { bp = pt; best = p; }
    }
    return bp >= 2 ? best : null;
  }
  async function ritiraCondivisi() {
    if (A.condIn || !("caches" in window)) return 0; A.condIn = true; let n = 0;
    try {
      const c = await caches.open("condivisi"), K = await c.keys();
      for (const k of K) {
        const r = await c.match(k); if (!r) { await c.delete(k); continue; }
        const nome = decodeURIComponent(r.headers.get("x-nome") || "file"), testo = decodeURIComponent(r.headers.get("x-testo") || ""), mime = (r.headers.get("content-type") || "").split(";")[0];
        if (/\-t$/.test(k.url)) { const tt = await r.text(); const p = indovinaPratica("", tt); const S = get("ass_cond", []); S.push({ testo: tt.slice(0, 1500), nome: "Testo condiviso", d: Date.now(), prop: p ? p.id : "" }); put("ass_cond", S.slice(-40)); }
        else {
          const blob = await r.blob(), cat = (CAT_NOME.find(([, re]) => re.test(nome)) || ["Altro"])[0], p = indovinaPratica(nome, testo);
          if (blob.size > (/\.ifc$/i.test(nome) ? 150 : 40) * 1048576) { A.errore = `«${nome}» è troppo grande per l'app (max 40 MB, 150 MB per i modelli IFC): non l'ho preso.`; await c.delete(k); continue; }
          const doc = { id: nuovoId(), pid: "_cond", nome, mime: mime || blob.type, size: blob.size, blob, creato: Date.now(), escluso: true, cat: /^image\//.test(mime) && cat === "Altro" ? "Foto e sopralluogo" : cat, descr: testo.slice(0, 300) };
          await addDoc(doc); const S = get("ass_cond", []); S.push({ doc: doc.id, nome, testo: testo.slice(0, 600), mime, size: blob.size, d: Date.now(), prop: p ? p.id : "" }); put("ass_cond", S.slice(-40));
        }
        await c.delete(k); n++;
      }
    } catch (e) { problema("File condivisi con l'app", e); } finally { A.condIn = false; }
    if (n) aggiorna(); return n;
  }
  async function mettiCondiviso(i, pid) {
    const S = get("ass_cond", []), x = S[i]; if (!x) return;
    let p = pid === "_nuova" ? null : pratica(pid);
    if (pid === "_nuova") { const sm = smista(x.nome + " " + x.testo); p = { id: nuovoId(), fig: sm.fig, team: sm.team, cliente: "", titolo: "Nuova pratica da file condiviso – da completare", titNuova: true, note: "", stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "", imm: {} }; PR.push(p); }
    if (!p) return;
    if (x.doc) { const doc = (await tuttiDocs()).find((y) => y.id === x.doc); if (doc) { doc.pid = p.id; await addDoc(doc); } }
    (p.fatti = p.fatti || []).push({ t: x.doc ? `📤 File condiviso nell'app: «${x.nome}»${x.testo ? " — " + x.testo.slice(0, 300) : ""}` : `📤 Testo condiviso nell'app: ${x.testo.slice(0, 700)}`, fig: p.fig, d: Date.now(), auto: true });
    p.agg = Date.now(); put("ass_cond", get("ass_cond", []).filter((y) => !(y.d === x.d && y.nome === x.nome))); salvaLista(); if (A.docs[p.id]) await caricaDocs(p.id);
    aggiorna(); setTimeout(() => leggiFaldoneUno(), 1500);
  }
  async function togliCondiviso(i) { const S = get("ass_cond", []), x = S[i]; if (!x) return; if (x.doc) await delDoc(x.doc).catch(() => {}); S.splice(i, 1); put("ass_cond", S); aggiorna(); }
  function boxCondivisi() {
    const S = get("ass_cond", []); if (!S.length) return "";
    const aperte = PR.filter((p) => p.stato === "aperta" && !p.corso).slice(0, 60), kb = (n) => n > 1e6 ? (n / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1e3)) + " KB";
    return `<div class="ass-docs ass-punto"><div class="ass-fald-top"><b>📤 Condivisi con l'app</b><small>${S.length}</small></div>${S.map((x, i) => { const pp = x.prop && pratica(x.prop);
      return `<div class="ass-comp"><span><b>${x.doc ? (/^image\//.test(x.mime || "") ? "📸" : "📄") : "💬"} ${esc(x.nome)}</b><small>${x.size ? kb(x.size) + " · " : ""}${esc(String(x.testo || "").slice(0, 140))}</small>${pp ? `<small class="ass-nota">Forse è di «${esc(pp.titolo.slice(0, 60))}»</small>` : ""}</span>
        ${pp ? `<button class="mini ass-si" data-ass-condsi="${i}|${pp.id}">✅ Sì, lì</button>` : ""}<select class="ass-fsel" data-ass-condsel="${i}" aria-label="In quale pratica?"><option value="">${pp ? "Un'altra…" : "In quale pratica?"}</option>${aperte.map((p) => `<option value="${p.id}">${esc(p.titolo.slice(0, 50))}</option>`).join("")}<option value="_nuova">➕ Nuova pratica</option></select><button class="mini" data-ass-condvia="${i}" aria-label="Togli">🗑️</button></div>`; }).join("")}
      <small class="ass-nota">Da WhatsApp, Gmail o Galleria tocca «Condividi» e scegli Rassegna. Appena il file entra in una pratica, il Faldone lo legge da solo.</small></div>`;
  }
  document.addEventListener("change", (e) => { const sel = e.target.closest && e.target.closest("[data-ass-condsel]"); if (sel && sel.value) mettiCondiviso(+sel.dataset.assCondsel, sel.value).catch((er) => problema("File condivisi con l'app", er)); });
  document.addEventListener("click", (e) => {
    const s1 = e.target.closest && e.target.closest("[data-ass-condsi]"); if (s1) { const [i, pid] = s1.dataset.assCondsi.split("|"); mettiCondiviso(+i, pid).catch((er) => problema("File condivisi con l'app", er)); return; }
    const s2 = e.target.closest && e.target.closest("[data-ass-condvia]"); if (s2) togliCondiviso(+s2.dataset.assCondvia);
  });
  setTimeout(() => ritiraCondivisi(), 800); document.addEventListener("visibilitychange", () => { if (!document.hidden) ritiraCondivisi(); });
  window.SA_DOC = async (id) => (await tuttiDocs()).find((d) => d.id === id); // per il visore 3D (bim.js)
  window._condivisi = { ritiraCondivisi, indovinaPratica, mettiCondiviso };
  // ---------- 👥 PAGINA PER IL CLIENTE (v214): un link personale per pratica, servito dal ponte Cloudflare ----------
  // Sul ponte va solo il minimo (scelta di Francesco l'8/12): titolo senza nome, fase, documenti che mancano, messaggio scritto da lui,
  // recapiti dello studio. Si aggiorna da sola a ogni sincronizzazione; i file del cliente entrano nel Faldone e notifica sul canale Studio.
  const PASSO_CLI = { nuova: "Stiamo raccogliendo i dati e i documenti per partire.", corso: "Stiamo preparando la pratica.", cliente: "Aspettiamo da lei i documenti qui sotto: appena arrivano andiamo avanti.", inviata: "La pratica è stata presentata: aspettiamo la risposta dell'ente.", chiusa: "La pratica è conclusa. Grazie per la fiducia!" };
  function datiCliente(p) {
    const f = faseDi(p), i = Math.max(0, FASI.findIndex((x) => x[0] === f)), t = tecnico();
    const manca = A.docs[p.id] ? checklistDoc(p).filter((c) => c.st === "manca").map((c) => c.t).slice(0, 15) : ((p.cli || {}).manca || []);
    return { titolo: titoloAnon(p).replace(/\{\{[^}]+\}\}|\[[^\]]+\]/g, "").replace(/\s+/g, " ").trim() || "La sua pratica", fasi: ["Nuova", "In corso", "Aspettiamo lei", "Presentata", "Conclusa"], fase: i, manca, passo: PASSO_CLI[f] || "", msg: (p.cli || {}).msg || "",
      studio: { nome: [t.titolo, t.nome].filter(Boolean).join(" ") || "Lo studio tecnico", tel: t.tel || "", email: t.email || "" } };
  }
  const linkCliente = (p) => p.cli && p.cli.tok ? ponte() + "/cliente/" + p.cli.tok : "";
  async function pubblicaCliente(p, forza) {
    if (!p || !p.cli || !p.cli.tok || !h24On()) return false;
    const dati = datiCliente(p), firma = JSON.stringify(dati);
    if (!forza && firma === p.cli.firma && Date.now() - (p.cli.agg || 0) < 30 * 864e5) return false; // niente di cambiato
    await h24Chiama("cliente", { tok: p.cli.tok, pid: p.id, dati });
    p.cli.firma = firma; p.cli.agg = Date.now(); p.cli.manca = dati.manca; salvaLista(); return true;
  }
  async function creaLinkCliente(pid) {
    const p = pratica(pid); if (!p) return;
    if (!h24On()) { A.cliErr = "Serve il ponte con l'ufficio H24 acceso (tocca 🔑)."; return aggiorna(); }
    const a = new Uint8Array(20); crypto.getRandomValues(a);
    p.cli = { tok: [...a].map((b) => b.toString(16).padStart(2, "0")).join(""), d: Date.now(), msg: (p.cli || {}).msg || "" }; A.cliErr = "";
    if (!A.docs[p.id]) await caricaDocs(p.id).catch(() => {});
    try { await pubblicaCliente(p, true); (p.fatti = p.fatti || []).push({ t: "👥 Creato il link della pagina per il cliente", fig: p.fig, d: Date.now(), auto: true }); }
    catch (e) { delete p.cli; A.cliErr = "Non sono riuscito: " + e.message + ". Se hai appena aggiornato l'app, ricopia il codice del ponte su Cloudflare."; }
    salvaLista(); aggiorna();
  }
  async function togliLinkCliente(pid) {
    const p = pratica(pid); if (!p || !p.cli) return;
    try { await h24Chiama("cliente", { tok: p.cli.tok, via: true }); } catch (e) { A.cliErr = "Il link resta attivo: " + e.message; return aggiorna(); }
    delete p.cli; (p.fatti = p.fatti || []).push({ t: "👥 Tolto il link della pagina per il cliente", fig: p.fig, d: Date.now(), auto: true }); salvaLista(); aggiorna();
  }
  function bloccoCliente(p) {
    const k = p.cli, url = linkCliente(p), cl = cliente(p.cliente) || {}, tel = String(cl.tel || "").replace(/[^\d]/g, "").replace(/^(?!39)(3\d{8,9})$/, "39$1");
    if (!k) return `<details class="ass-fsez"><summary>👥 Pagina per il cliente</summary><p class="ass-nota">Un link personale per il cliente: vede a che punto è la pratica e cosa manca da parte sua, e ti manda foto e PDF che entrano da soli nel Faldone. Sul tuo Cloudflare va solo il minimo: titolo senza nome, fase, documenti che mancano e il tuo messaggio.</p><button class="mini ass-si" data-ass-clicrea="${p.id}">🔗 Crea il link</button>${A.cliErr ? `<small class="ass-nota">⚠️ ${esc(A.cliErr)}</small>` : ""}</details>`;
    const testo = `Buongiorno, qui può vedere a che punto è la sua pratica e mandarci i documenti che servono: ${url}`;
    return `<details class="ass-fsez"${A.cliAperto === p.id ? " open" : ""}><summary>👥 Pagina per il cliente <small>attiva${k.agg ? " · aggiornata " + dIt(k.agg) : ""}</small></summary>
      <p class="ass-nota"><a href="${esc(url)}" target="_blank" rel="noopener">${esc(url)}</a></p>
      <div class="ass-vbtn">${tel ? `<a class="mini ass-si" href="https://wa.me/${tel}?text=${encodeURIComponent(testo)}" target="_blank" rel="noopener">💬 Mandalo su WhatsApp</a>` : ""}<button class="mini" data-ass-clicopia="${p.id}">📋 Copia il link</button><button class="mini" data-ass-cliagg="${p.id}">🔄 Aggiorna adesso</button><button class="mini" data-ass-clivia="${p.id}">🗑️ Togli il link</button></div>
      <label class="ass-campo"><small>Messaggio per il cliente (lo vede nella pagina)</small><textarea id="ass-climsg-${p.id}" rows="2" placeholder="es. Ci servono le foto del bagno prima dei lavori">${esc(k.msg || "")}</textarea></label><button class="mini" data-ass-climsg="${p.id}">Salva il messaggio</button>
      <small class="ass-nota">Si aggiorna da sola quando cambia la fase o arrivano documenti. Scade dopo 6 mesi senza aggiornamenti.</small>${A.cliErr ? `<small class="ass-nota">⚠️ ${esc(A.cliErr)}</small>` : ""}</details>`;
  }
  document.addEventListener("click", (e) => {
    const g = (k) => e.target.closest && e.target.closest("[data-ass-" + k + "]"), q = (b, k) => b.getAttribute("data-ass-" + k);
    let b;
    if ((b = g("clicrea"))) { A.cliAperto = q(b, "clicrea"); creaLinkCliente(q(b, "clicrea")); return; }
    if ((b = g("clivia"))) { togliLinkCliente(q(b, "clivia")); return; }
    if ((b = g("clicopia"))) { const p = pratica(q(b, "clicopia")); if (p) navigator.clipboard.writeText(linkCliente(p)).then(() => { b.textContent = "✅ Copiato"; }).catch(() => {}); return; }
    if ((b = g("cliagg"))) { const p = pratica(q(b, "cliagg")); A.cliAperto = p && p.id; if (p) pubblicaCliente(p, true).then(() => { A.cliErr = ""; aggiorna(); }).catch((er) => { A.cliErr = er.message; aggiorna(); }); return; }
    if ((b = g("climsg"))) { const p = pratica(q(b, "climsg")), t = document.getElementById("ass-climsg-" + q(b, "climsg")); A.cliAperto = p && p.id; if (p && p.cli && t) { p.cli.msg = t.value.slice(0, 1200); salvaLista(); pubblicaCliente(p, true).then(() => { A.cliErr = ""; aggiorna(); }).catch((er) => { A.cliErr = er.message; aggiorna(); }); } }
  });
  // i documenti mandati dal cliente dalla sua pagina: entrano nel Faldone della pratica (poi il Faldone li legge da solo)
  async function daPaginaCliente(d) {
    const presi = [];
    if (A.cliRit || !(d.cliIn || []).length) return presi; A.cliRit = true; // un ritiro alla volta (niente doppioni nel Faldone)
    try { for (const x of d.cliIn || []) {
      try {
        const p = pratica(x.pid);
        if ((await tuttiDocs()).some((y) => y.cli === x.id)) { presi.push(x.id); continue; }
        const r = await fetch(ponte() + "/studio/file?c=" + encodeURIComponent(x.id), { headers: { "x-studio": h24Pw() } }); if (!r.ok) throw new Error("file " + r.status);
        const blob = await r.blob(), nome = x.nome || "documento";
        // pratica eliminata: il file non si butta, aspetta tra i «Condivisi con l'app»
        if (!p) { const doc = { id: nuovoId(), pid: "_cond", nome, mime: x.mime || blob.type, size: blob.size, blob, creato: Date.now(), escluso: true, cat: "Altro", cli: x.id };
          await addDoc(doc); const S = get("ass_cond", []); S.push({ doc: doc.id, nome, testo: "Dalla pagina di un cliente (la pratica non c'è più)", mime: doc.mime, size: blob.size, d: Date.now(), prop: "" }); put("ass_cond", S.slice(-40)); presi.push(x.id); continue; }
        await addDoc({ id: nuovoId(), pid: p.id, nome, mime: x.mime || blob.type, size: blob.size, blob, creato: Date.now(), escluso: true, cat: (CAT_NOME.find(([, re]) => re.test(nome)) || [/^image\//.test(x.mime || "") ? "Foto e sopralluogo" : "Altro"])[0], cli: x.id });
        (p.fatti = p.fatti || []).push({ t: `📥 Il cliente ha mandato «${nome}» dalla sua pagina`, fig: p.fig, d: Date.now(), auto: true }); p.agg = Date.now(); p.nuoviAvvisi = (p.nuoviAvvisi || 0) + 1;
        if (A.docs[p.id]) await caricaDocs(p.id); presi.push(x.id);
      } catch (e) { problema("Documenti dalla pagina del cliente", e); }
    } } finally { A.cliRit = false; }
    if (presi.length) { salvaLista(); setTimeout(() => leggiFaldoneUno(), 1500); }
    return presi;
  }
  window._cliente = { datiCliente, pubblicaCliente, creaLinkCliente, linkCliente, daPaginaCliente, docsCli: async (id) => (await tuttiDocs()).filter((y) => y.cli === id).length };
  function boxTelegram() {
    const F = get("ass_tg_fare", []), L = get("ass_tg_log", []).filter((x) => x.d > get("ass_tg_visto", 0)), S = get("ass_tg_sosp", []);
    if (!F.length && !L.length && !S.length) return "";
    const aperte = PR.filter((p) => p.stato === "aperta" && !p.corso).slice(0, 60);
    const sosp = S.map((x, i) => `<div class="ass-comp"><span><b>${x.foto ? "📸" : "📄"} ${esc(x.nome)}</b><small>${esc(String(x.descr).slice(0, 160))}</small></span><select class="ass-fsel" data-ass-tgsposta="${i}" aria-label="In quale pratica?"><option value="">In quale pratica?</option>${aperte.map((p) => `<option value="${p.id}">${esc(p.titolo.slice(0, 50))}</option>`).join("")}</select></div>`).join("");
    return `<div class="ass-docs ass-punto"><div class="ass-fald-top"><b>✈️ Da Telegram</b><button class="mini" data-ass-tgvisto>Letto ✓</button></div>
      ${sosp}${F.map((x, i) => `<div class="ass-comp"><span><b>${/^⏰/.test(x.t) ? "" : "📌 "}${esc(x.t)}</b><small>${new Date(x.d).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small></span><button class="mini" data-ass-tgfatto="${i}">Fatto</button></div>`).join("")}
      ${L.slice(-3).map((x) => `<p class="ass-nota">${x.voce ? "🎙️" : "💬"} <b>${esc(String(x.u).slice(0, 140))}</b><br>↳ ${esc(String(x.a).slice(0, 220))}</p>`).join("")}</div>`;
  }
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-ass-tgcollega]")) { e.preventDefault(); collegaTelegram(false); return; }
    if (t.closest("[data-ass-tgtogli]")) { e.preventDefault(); collegaTelegram(true); return; }
    if (t.closest("[data-ass-tgvisto]")) { put("ass_tg_visto", Date.now()); aggiorna(); return; }
    const tf = t.closest("[data-ass-tgfatto]"); if (tf) { const F = get("ass_tg_fare", []); F.splice(+tf.dataset.assTgfatto, 1); put("ass_tg_fare", F); aggiorna(); return; }
  });
  window._h24Sync = h24Sync; window._h24Ritira = h24Ritira; window._h24Giro = h24Giro;
  setTimeout(() => { if (h24On() && !window.Leggera()) h24Giro(); }, 15000);
  setInterval(() => { if (h24On() && !document.hidden && !window.Leggera()) h24Giro(); }, 10 * 60000);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { h24Affida(); if (h24On() && Date.now() - get("ass_h24_sync", 0) > 5 * 60000) h24Sync().catch(() => {}); }
    else { (h24On() ? h24Ritira().catch(() => {}) : Promise.resolve()).then(() => setTimeout(riprendiSospesi, 500)); }
  });

  return { pannelloTelegram, daTelegram, boxCondivisi, pubblicaCliente, bloccoCliente, daPaginaCliente, boxTelegram };
};
