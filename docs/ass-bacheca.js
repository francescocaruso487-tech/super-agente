/* Verifiche in sospeso, cronoprogramma, collegamenti tra pratiche
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssBacheca = (ctx) => {
  const { FIGURE, get, put, A, haIA, PR, salvaLista, msgsDi, pratica, cliente, oggi, parole, rispondi, jsonDa, MOD, eur, contiPratica, aggiorna, nQ, titoloAnon, notifica, faseDi, h24Attivo, obiettivi, ymd, problema, doppioControllo, vaiUltimo, maschera, quandoLibero, nomeFig, normN } = ctx;
  // ---------- ❓ VERIFICHE IN SOSPESO (dalle righe «Da verificare» delle risposte) ----------
  function catturaVerifiche(p, testo, chi) {
    const m = /(?:❓|✅)\s*\**\s*Da verificare\s*:?\s*\**\s*:?\s*([^\n]*)((?:\n[ \t]*[-•*][^\n]+)*)/i.exec(testo || ""); if (!p || !m) return 0;
    const pezzi = [m[1], ...(m[2] || "").split("\n")].map((x) => x.replace(/^\s*[-•*]\s*/, "").replace(/\*\*/g, "").trim()).filter(Boolean)
      .flatMap((x) => x.split(/;\s+|\s+·\s+/)).map((x) => x.replace(/^[«"]|[.»"]+$/g, "").trim()).filter((x) => x.length > 4 && !/^(nessun|niente)/i.test(x)).slice(0, 5);
    p.verifiche = p.verifiche || []; let n = 0;
    pezzi.forEach((t) => { const k = t.toLowerCase().slice(0, 60); if (!p.verifiche.some((v) => v.t.toLowerCase().slice(0, 60) === k)) { p.verifiche.push({ t: t.slice(0, 200), fig: chi, d: Date.now(), ok: false }); n++; } });
    p.verifiche = p.verifiche.slice(-40); if (n) salvaLista(); return n;
  }
  function pannelloVerifiche(p) {
    const V = (p.verifiche || []).map((v, k) => ({ v, k })), ap = V.filter((x) => !x.v.ok), ok = V.filter((x) => x.v.ok);
    if (!V.length) return "";
    const riga = ({ v, k }) => { const x = FIGURE.find((y) => y.id === v.fig); return `<label class="ass-comp${v.ok ? " ok" : ""}"><input type="checkbox" data-ver="${k}"${v.ok ? " checked" : ""}><span><b>${esc(v.t)}</b><small>${x ? x.ic + " " + esc(x.nome) + " · " : ""}${new Date(v.d).toLocaleDateString("it-IT")}${v.esito ? " · " + esc(v.esito) : ""}</small></span>${v.ok ? "" : `<button class="mini" data-ass-ver2c="${k}" title="Diventa un compito">→ ✅</button>`}<button class="mini" data-ass-verdel="${k}" aria-label="Elimina">✕</button></label>`; };
    return `<div class="ass-docs ass-verif"><b>❓ Verifiche in sospeso <small>${ap.length}</small></b>${ap.map(riga).join("") || `<p class="ass-nota">Tutto verificato.</p>`}${ok.length ? `<details><summary>Già verificate (${ok.length})</summary>${ok.map(riga).join("")}</details>` : ""}<small class="ass-nota">Nascono da sole dalle righe «❓ Da verificare» delle risposte. Spuntale quando hai controllato.</small></div>`;
  }
  // ---------- 📊 CRONOPROGRAMMA dei compiti ----------
  function cronoprogramma(p) {
    const C = (p.compiti || []).filter((c) => c.d); if (!C.length) return "";
    const g = (x) => new Date(x + "T12:00").getTime(), ini = (c) => Math.min(c.cr || p.creata || Date.now(), g(c.d)), oggi = Date.now();
    let a = Math.min(oggi, ...C.map(ini)), b = Math.max(oggi + 864e5, ...C.map((c) => g(c.d))); a -= 864e5; b += 864e5;
    const pc = (t) => ((t - a) / (b - a)) * 100, fd = (t) => new Date(t).toLocaleDateString("it-IT", { day: "numeric", month: "short" });
    const R = C.slice().sort((x, y) => x.d.localeCompare(y.d)).map((c) => { const s = pc(ini(c)), e = pc(g(c.d)), cls = c.ok ? "ok" : g(c.d) < oggi - 864e5 / 2 ? "tardi" : g(c.d) - oggi < 3 * 864e5 ? "presto" : "";
      return `<div class="ass-gr"><span class="ass-gl">${esc(c.t)}</span><span class="ass-gb"><i class="${cls}" style="left:${s.toFixed(1)}%;width:${Math.max(3, e - s).toFixed(1)}%"></i><em style="left:${pc(oggi).toFixed(1)}%"></em></span></div>`; }).join("");
    return `<details class="ass-azioni ass-gantt" open><summary>📊 Cronoprogramma</summary><div class="ass-gh"><span></span><span><small>${fd(a)}</small><small>oggi</small><small>${fd(b)}</small></span></div>${R}<small class="ass-nota">Barra dal giorno in cui è nato il compito alla scadenza. Rosso = scaduto, arancio = entro 3 giorni, verde = fatto. La linea blu è oggi.</small></details>`;
  }
  // ---------- 🔗 COLLEGAMENTI tra pratiche (stesso cliente, stesso immobile) ----------
  const viaDi = (s) => nQ(s || "").replace(/\b\d+\s*[a-z]?\b/g, " ").replace(/\b(n|civ|snc)\b/g, " ").replace(/\s+/g, " ").trim();
  const cognomeDi = (c) => { const w = normN((c || {}).nome).split(" ").filter((x) => x.length > 2); return w.length >= 2 ? w[w.length - 1] : ""; };
  function collegamenti(p) {
    const im = p.imm || {}, cp = cliente(p.cliente), out = [];
    PR.forEach((q) => { if (q.id === p.id || q.corso) return; const qi = q.imm || {}, why = []; let doc = false;
      if (p.cliente && q.cliente === p.cliente) { why.push("stesso cliente"); doc = true; }
      const stessoCom = im.comune && nQ(qi.comune || "") === nQ(im.comune);
      if (stessoCom && im.foglio && im.particella && String(qi.foglio).trim() === String(im.foglio).trim() && String(qi.particella).trim() === String(im.particella).trim()) { why.push(`stesso foglio ${esc(im.foglio)} particella ${esc(im.particella)}`); doc = true; }
      else if (stessoCom && im.indirizzo && nQ(qi.indirizzo || "") === nQ(im.indirizzo)) { why.push("stesso indirizzo"); doc = true; }
      else if (stessoCom && im.indirizzo && qi.indirizzo && viaDi(im.indirizzo).length > 3 && viaDi(im.indirizzo) === viaDi(qi.indirizzo)) why.push("stessa via, civico diverso");
      const cq = cliente(q.cliente); if (!(p.cliente && q.cliente === p.cliente) && cp && cq && cognomeDi(cp) && cognomeDi(cp) === cognomeDi(cq)) why.push("cliente con lo stesso cognome");
      if (why.length) out.push({ q, why, doc }); });
    if (!out.length) return "";
    return `<div class="ass-docs"><b>🔗 Collegamenti</b>${out.sort((x, y) => y.doc - x.doc || y.q.agg - x.q.agg).slice(0, 10).map(({ q, why, doc }) => `<button class="ass-comp ass-comp-b" data-ass-vaip="${q.id}"><span><b>${esc(q.titolo)}</b><small>${doc ? "📎 documentato" : "🤔 dedotto"}: ${why.join(", ")}${q.stato !== "aperta" ? " · archiviata" : ""}</small></span></button>`).join("")}<small class="ass-nota">📎 documentato = risulta dai dati inseriti. 🤔 dedotto = solo un indizio: controlla prima di usarlo.</small></div>`;
  }
  // ---------- 📰 quali pratiche può riguardare una notizia ----------
  function interessateDa(n) {
    const S = new Set(parole(n.titolo + " " + (n.sintesi || "")).filter((w) => w.length > 3));
    return PR.filter((p) => p.stato === "aperta" && !p.corso && !/^📰/.test(p.titolo)).map((p) => {
      const pw = parole([p.titolo, Object.keys(p.moduli || {}).map((k) => (MOD()[k] || {}).nome || k).join(" "), p.note, (p.fatti || []).map((f) => f.t).join(" ")].join(" ")).filter((w) => w.length > 3);
      const com = [...new Set(pw.filter((w) => S.has(w)))], fi = FIGURE.find((x) => x.id === p.fig);
      return { p, s: com.length + (fi && (n.prof || []).some((q) => fi.prof.includes(q)) ? 0.5 : 0), com };
    }).filter((x) => x.com.length && x.s >= 1.5).sort((a, b) => b.s - a.s).slice(0, 5);
  }
  window.praticheInteressate = (id) => {
    const n = ((typeof state !== "undefined" && state.news) || []).find((x) => x.id === id); if (!n) return "";
    const L = interessateDa(n); if (!L.length) return "";
    return `<div class="pop-interessate"><small>📁 Può riguardare ${L.length === 1 ? "questa pratica" : "queste pratiche"}:</small>${L.map((x) => `<button class="pop-btn sec" data-notizia-pratica="${x.p.id}|${n.id}">${esc(x.p.titolo)}</button>`).join("")}</div>`;
  };
  window.notiziaInPratica = (pid, nid) => {
    const n = ((typeof state !== "undefined" && state.news) || []).find((x) => x.id === nid), p = pratica(pid); if (!n || !p) return;
    A.aperta = p.id; A.fig = p.fig; A.ptab = "chat"; A.modulo = null; A.acc = false; A.imparare = false; A.rubrica = false; A.calcoli = false; A.bacheca = false;
    A.bozza = `Ho letto questa novità: «${n.titolo}» (${n.fonte_nome || "fonte"}). Riguarda questa pratica? Se sì, cosa cambia e cosa dobbiamo fare.`;
    if (window.vaiTab) window.vaiTab("studio"); aggiorna(); vaiUltimo();
  };
  // ---------- 🗓️ IL PUNTO DELLA SETTIMANA (calcolato sul telefono, senza IA) ----------
  const lunedi = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d); };
  function puntoSettimana(chiudibile) {
    const oggi = ymd(new Date()), tra7 = ymd(new Date(Date.now() + 7 * 864e5)), AP = PR.filter((p) => p.stato === "aperta" && !p.corso), C = [];
    AP.forEach((p) => (p.compiti || []).forEach((c) => { if (!c.ok && c.d) C.push({ p, c }); }));
    const scad = C.filter((x) => x.c.d < oggi), sett = C.filter((x) => x.c.d >= oggi && x.c.d <= tra7).sort((a, b) => (a.c.d + (a.c.h || "")).localeCompare(b.c.d + (b.c.h || "")));
    const ferme = AP.filter((p) => p.n && Date.now() - (p.agg || 0) > 14 * 864e5), attesa = AP.filter((p) => faseDi(p) === "cliente");
    const ver = AP.filter((p) => (p.verifiche || []).some((v) => !v.ok)), dec = AP.filter((p) => (p.decisioni || []).some((d) => !d.ok));
    const resta = PR.reduce((s, p) => s + (p.comp ? contiPratica(p).resta : 0), 0);
    const gg = (d) => new Date(d + "T12:00").toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" });
    const blocco = (tit, L) => (L.length ? `<div class="ass-pu-b"><b>${tit}</b>${L.slice(0, 6).join("")}${L.length > 6 ? `<small class="ass-nota">… e altre ${L.length - 6}</small>` : ""}</div>` : "");
    const rp = (p, x) => `<button class="ass-comp ass-comp-b" data-ass-vaip="${p.id}"><span><b>${x}</b><small>📁 ${esc(p.titolo)}</small></span></button>`;
    const corpo = blocco(`🔴 Scaduti <small>${scad.length}</small>`, scad.map(({ p, c }) => rp(p, `${esc(c.t)} · era ${gg(c.d)}`)))
      + blocco(`📅 Questa settimana <small>${sett.length}</small>`, sett.map(({ p, c }) => rp(p, `${gg(c.d)}${c.h ? " ore " + c.h : ""} · ${esc(c.t)}`)))
      + blocco(`⏳ Aspettiamo il cliente <small>${attesa.length}</small>`, attesa.map((p) => rp(p, `${esc((cliente(p.cliente) || {}).nome || "Cliente")} · da ${Math.floor((Date.now() - (p.faseD || p.agg)) / 864e5)} giorni`)))
      + blocco(`💤 Ferme da più di 2 settimane <small>${ferme.length}</small>`, ferme.map((p) => rp(p, `Ultimo movimento ${new Date(p.agg).toLocaleDateString("it-IT")}`)))
      + blocco(`🗺️ Decisioni da prendere <small>${dec.length}</small>`, dec.map((p) => rp(p, esc((p.decisioni.find((d) => !d.ok) || {}).t || ""))))
      + blocco(`❓ Verifiche in sospeso <small>${ver.reduce((s, p) => s + p.verifiche.filter((v) => !v.ok).length, 0)}</small>`, ver.map((p) => rp(p, esc(p.verifiche.find((v) => !v.ok).t))));
    return `<div class="ass-docs ass-punto"><div class="ass-fald-top"><b>🗓️ Il punto della settimana</b>${chiudibile ? `<button class="mini" data-ass-puntox>Fatto ✓</button>` : ""}</div><small class="ass-nota">${AP.length} pratiche in corso${resta > 0 ? ` · da incassare ${eur(resta)}` : ""}</small>${corpo || `<p class="ass-nota">Niente di urgente: nessuna scadenza, nessuna pratica ferma. Buona settimana!</p>`}</div>`;
  }

  // ---------- 🌙 STUDIO SERALE: come in un ufficio vero, la sera i tecnici si portano a casa il pensiero delle pratiche aperte ----------
  // Studiano novità e opzioni migliori (ricerca web), ne parlano con qualcuno di casa che ha un'altra competenza
  // e la mattina, alla prima apertura dell'app, portano al titolare la miglioria rispetto a quello che si era deciso.
  const titolare = () => String(get("ass_titolare", "") || "").trim().slice(0, 40);
  const CERCHIA_STD = [["la moglie", "commercialista"], ["un amico", "avvocato"], ["un cugino", "funzionario di banca (mutui e finanziamenti)"], ["un vicino", "agente assicurativo"], ["il cognato", "impresario edile"]];
  const CERCHIA = {
    ingegnere: [["la moglie", "commercialista"], ["un amico", "direttore di banca"], ["il suocero", "impresario edile"]],
    geometra: [["un amico", "avvocato"], ["la moglie", "agente immobiliare"], ["il cognato", "impresario edile"]],
    architetto: [["la compagna", "commercialista"], ["il cugino", "funzionario di banca (mutui)"], ["un amico", "ex funzionario dell'ufficio tecnico comunale"]],
    commercialista: [["il marito", "ingegnere"], ["un'amica", "notaio"], ["il fratello", "funzionario di banca"]],
    caf: [["la sorella", "avvocato"], ["un amico", "commercialista"], ["il vicino", "agente immobiliare"]],
    avvocato: [["la moglie", "commercialista"], ["un amico", "geometra"], ["il cugino", "funzionario di banca"]],
    lavoro: [["il marito", "commercialista"], ["un'amica", "avvocato del lavoro"], ["il vicino", "impresario edile"]],
  };
  const cerchiaDi = (f) => (CERCHIA[f.id] || CERCHIA_STD.filter(([, c]) => !new RegExp(c.split(" ")[0], "i").test(f.nome + " " + f.id))).slice(0, 4);
  const SERA_MAX = 2; // pratiche per giro: a ogni apertura dell'app e ogni 30 minuti mentre resta aperta
  const seraAttiva = () => get("ass_sera", "si") === "si";
  function praticheSerali() {
    const toccate = new Set(((get("ass_smist", {}).ultimi) || []).map((x) => x.pid));
    return PR.filter((p) => p.stato === "aperta" && !p.corso && (msgsDi(p.id).length || (p.fatti || []).length) && !((p.sera || {}).d > Date.now() - 20 * 36e5))
      .filter((p) => toccate.has(p.id) || !p.sera || Date.now() - p.sera.d > 3 * 864e5)
      .sort((a, b) => (toccate.has(b.id) - toccate.has(a.id)) || (!b.sera - !a.sera) || ((a.sera || {}).d || 0) - ((b.sera || {}).d || 0));
  }
  const aspettaLibero = async (max = 1500) => { for (let i = 0; A.attesa && i < max; i++) await new Promise((ok) => setTimeout(ok, 400)); return !A.attesa; };
  // prepara le domande dello studio fuori orario: servono sia al telefono sia all'ufficio H24 su Cloudflare
  function preparaSera(p) {
    const pid = p.id;
    const f = FIGURE.find((x) => x.id === p.fig) || FIGURE[0], cer = cerchiaDi(f), tit = titolare(), im = p.imm || {};
    const M = msgsDi(pid).filter((m) => !m.nascosto && !m.serale);
    const decisioni = [...(p.decisioni || []).map((d) => `- ${d.ok ? "decisa" : "da decidere"}: ${d.t}`), ...M.filter((m) => m.r === "a" && /La mia proposta/i.test(m.t || "")).slice(-3).map((m) => "- proposta di " + nomeFig(m.fig) + ": " + String(m.t).split(/La mia proposta:?\**/i).pop().slice(0, 400))].join("\n");
    const conv = M.slice(-8).map((m) => `${m.r === "u" ? "TITOLARE/CLIENTE" : nomeFig(m.fig)}: ${String(m.t || "").replace(/\s+/g, " ").slice(0, 350)}`).join("\n");
    const prima = p.sera && !p.sera.nulla ? `\nL'ULTIMA VOLTA (${new Date(p.sera.d).toLocaleDateString("it-IT")}) AVEVI GIÀ PORTATO: ${p.sera.ora} — non ripeterlo, cerca altro.` : "";
    const domanda = maschera(`PRATICA APERTA: ${p.titolo}${im.comune ? "\nComune: " + im.comune + " (Campania)" : ""}${im.categoria ? "\nCategoria catastale: " + im.categoria : ""}
FATTI ACCERTATI:\n${(p.fatti || []).slice(-20).map((x) => "- " + x.t).join("\n") || "-"}
DECISIONI E PROPOSTE GIÀ FATTE:\n${decisioni || "- nessuna decisione scritta: ricavala dalla conversazione"}
ULTIMI MESSAGGI:\n${conv || "-"}${(p.note || "").trim() ? "\nNOTE: " + p.note.trim().slice(-800) : ""}${prima}${obiettivi() ? "\nOBIETTIVI DELLO STUDIO: " + obiettivi().slice(0, 500) : ""}`, pid);
    return { f, domanda, queryWeb: `${maschera(p.titolo, pid).replace(/–.*$/, "")} novità normativa ${new Date().getFullYear()} ${im.comune || "Campania"}`.trim(), sistema: `Sei il ${f.nome} (${f.ruolo.slice(0, 220)}) di uno studio tecnico multidisciplinare in provincia di Caserta. Oggi è il ${oggi()}. Lavori per il TITOLARE dello studio${tit ? ", " + tit : ""}: è il tuo capo, porta i clienti e decide lui.
Come ogni professionista vero, ieri sera tornato a casa hai continuato a pensare a QUESTA pratica aperta. Hai fatto due cose:
1) STUDIO: con la RICERCA WEB su fonti ufficiali (Gazzetta Ufficiale, Normattiva, Agenzia delle Entrate, GSE, ENEA, Regione Campania, Comune, ordini professionali, sentenze) hai cercato novità di legge, circolari, sentenze, bonus, scadenze o procedure più convenienti uscite di recente che toccano questa pratica. Controlla che siano IN VIGORE oggi. Niente invenzioni: se non trovi conferma, non metterla.
2) CHIACCHIERA A CASA: ne hai parlato a cena con una di queste persone, che hanno un'altra competenza: ${cer.map(([chi, c]) => `${chi} (${c})`).join("; ")}. Scegli quella che può dare l'idea più utile per questa pratica e riporta il suo punto di vista concreto (fisco, contratti, finanziamenti, assicurazioni, cantiere…), anche se ribalta la vostra impostazione.
Poi CONFRONTA con le decisioni già prese: c'è una MIGLIORIA concreta (risparmio, guadagno, meno tempo, meno rischi, una strada nuova)? Se dopo aver cercato davvero non c'è niente di nuovo e utile, metti "nulla": true: è meglio dire che la strada resta quella giusta che inventare.
Rispondi SOLO con un oggetto JSON, senza testo prima o dopo:
{"nulla":false,"studio":"cosa hai studiato e trovato, 1-3 frasi con norma, numero e data","casa_chi":"la persona scelta, es. la moglie","casa_comp":"la sua professione","casa":"l'idea che ti ha dato, 1-2 frasi concrete (vuoto se non serve)","prima":"la decisione o strada presa finora, in 1 frase","ora":"cosa proponi di cambiare o aggiungere, in 1-2 frasi","perche":"perché conviene, con cifre indicative","passo":"il primo passo che fai tu oggi","urgente":false,"fonti":[{"t":"titolo","u":"https://…"}]}` };
  }
  async function seraPratica(pid) {
    const p = pratica(pid); if (!p) return null;
    const { f, domanda, queryWeb, sistema } = preparaSera(p);
    const r = await rispondi(domanda, { senzaStoria: true, web: true, fig: f.id, queryWeb, sistema });
    const j = jsonDa(r.testo); if (!j) throw new Error("risposta dell'IA in formato sbagliato");
    return applicaSera(pid, j, r, null, true);
  }
  // scrive nella pratica quello che il tecnico ha portato (dal telefono o dall'ufficio H24)
  async function applicaSera(pid, j, r, ctrl, controlla) {
    const p = pratica(pid); if (!p) return null;
    const f = FIGURE.find((x) => x.id === p.fig) || FIGURE[0], tit = titolare();
    const s = (x, n) => String(x || "").replace(/\*\*/g, "").trim().slice(0, n);
    const fonti = [...(Array.isArray(j.fonti) ? j.fonti : []).filter((w) => w && /^https?:\/\//.test(w.u || "")).map((w) => ({ t: s(w.t, 120), u: w.u })), ...(r.web || []).map((w) => ({ t: w.title, u: w.uri }))].slice(0, 8);
    const q = pratica(pid); if (!q) return null;
    if (j.nulla || !s(j.ora, 10)) { q.sera = { d: Date.now(), nulla: true, fig: f.id, mod: r.modello || "" }; salvaLista(); return q.sera; }
    const sera = { d: Date.now(), fig: f.id, studio: s(j.studio, 600), chi: s(j.casa_chi, 40), comp: s(j.casa_comp, 60), casa: s(j.casa, 400), prima: s(j.prima, 300), ora: s(j.ora, 400), perche: s(j.perche, 400), passo: s(j.passo, 300), urg: !!j.urgente, web: (r.web || []).length > 0 || fonti.length > 0, mod: r.modello || "" };
    const ora = new Date().getHours(), ciao = ora < 13 ? "Buongiorno" : ora < 18 ? "Ciao" : "Buonasera";
    const t = `🌙 **${ciao}${tit ? " " + tit : ""}. ${ora < 12 ? "Ieri sera ho ripensato" : "Ho continuato a pensare"} a questa pratica.**
${sera.studio ? `\n📚 **Ho studiato:** ${sera.studio}\n` : ""}${sera.casa ? `\n🏠 **Ne ho parlato con ${sera.chi || "una persona di casa"}${sera.comp ? " (" + sera.comp + ")" : ""}:** ${sera.casa}\n` : ""}
🔄 **Rispetto a quello che avevamo deciso**
- Prima: ${sera.prima || "-"}
- Ora propongo: ${sera.ora}
- Perché conviene: ${sera.perche || "-"}

👉 La mia proposta: ${sera.passo || sera.ora} Se sei d'accordo, procedo io; altrimenti restiamo sulla strada di prima.${fonti.length ? "\n\n**Fonti:** " + fonti.slice(0, 4).map((w) => `[${w.t || "fonte"}](${w.u})`).join(" · ") : ""}`;
    const msg = { r: "a", fig: f.id, t, serale: true, wf: fonti.length ? fonti : undefined, mod: r.modello || undefined, d: Date.now() };
    // 🔍 doppio controllo: un'altra IA ricontrolla prima che arrivi al titolare (la verifica non si toglie mai)
    if (ctrl) msg.ctrl = ctrl;
    else if (controlla && get("ass_doppio", true)) { try { msg.ctrl = await doppioControllo(t, { fonti, evita: r.modello, queryWeb: (sera.ora + " " + new Date().getFullYear()).slice(0, 150) }); } catch (e) { if (e.message === "ANNULLATO") throw e; } }
    sera.ctrl = msg.ctrl ? msg.ctrl.esito : "";
    const Ms = msgsDi(pid); Ms.push(msg); put("ass_p_" + pid, Ms);
    q.sera = sera; q.nuoviAvvisi = (q.nuoviAvvisi || 0) + 1; salvaLista();
    return sera;
  }
  async function studioSerale(forza) {
    const g = ymd(new Date()), st = get("ass_sera_g", {});
    if (A.seraIn || !haIA() || (!forza && (!seraAttiva() || h24Attivo() || Date.now() - (st.inizio || 0) < 50 * 60000))) return;
    const P = praticheSerali().slice(0, SERA_MAX); put("ass_sera_g", { giorno: g, fatte: [], n: P.length, inizio: Date.now(), quando: st.quando });
    if (!P.length) return;
    A.seraIn = { tot: P.length, i: 0 }; aggiorna();
    const fatte = [];
    try {
      for (const p of P) {
        if (!(await aspettaLibero())) break;
        A.seraIn.i++; A.seraIn.pid = p.id; if (!A.aperta) aggiorna();
        const vecchio = A.lavoro; A.lavoro = p.id;
        try { const s = await seraPratica(p.id); if (s) fatte.push(p.id); }
        catch (e) { if (e.message === "CHIAVE" || e.message === "ANNULLATO") break; problema("Studio serale dei tecnici", e); }
        finally { A.lavoro = vecchio; }
      }
      put("ass_sera_g", { giorno: g, fatte, n: P.length, inizio: Date.now(), quando: Date.now() });
      const nuove = fatte.map(pratica).filter((p) => p && p.sera && !p.sera.nulla && p.sera.ctrl !== "dubbio");
      if (get("ass_avvisi", "si") === "si") nuove.forEach((p) => notifica("sera", titoloAnon(p), [maschera(p.sera.ora, p.id), p.sera.perche ? "💡 " + maschera(p.sera.perche, p.id) : "", "👉 Apri la pratica e rispondi sì o no."], { pid: p.id, prio: p.sera.urg ? 5 : 3, fonte: nomeFig(p.sera.fig) + (p.sera.chi ? `, dopo averne parlato con ${p.sera.chi}` : "") }));
    } finally { A.seraIn = null; aggiorna(); }
  }
  // blocco del Buongiorno: cosa hanno portato da casa stamattina
  function bloccoSera(rp) {
    const oggiI = new Date(); oggiI.setHours(0, 0, 0, 0);
    const L = PR.filter((p) => p.stato === "aperta" && p.sera && p.sera.d >= oggiI.getTime());
    const nuove = L.filter((p) => !p.sera.nulla), ferme = L.length - nuove.length;
    if (A.seraIn) return `<div class="ass-pu-b"><b>🌙 Portato da casa</b><p class="ass-nota">⏳ I tecnici stanno raccontando cosa hanno studiato ieri sera (${A.seraIn.i} di ${A.seraIn.tot})…</p>${nuove.map((p) => rp(p, `${(FIGURE.find((x) => x.id === p.sera.fig) || {}).ic || "🌙"} ${esc(nomeFig(p.sera.fig))}: ${esc(p.sera.ora.slice(0, 110))}`)).join("")}</div>`;
    if (!L.length) return "";
    return `<div class="ass-pu-b"><b>🌙 Portato da casa <small>${nuove.length}</small></b>${nuove.map((p) => rp(p, `${(FIGURE.find((x) => x.id === p.sera.fig) || {}).ic || "🌙"} ${esc(nomeFig(p.sera.fig))}${p.sera.chi ? ` <small>(e ${esc(p.sera.chi)})</small>` : ""}: ${esc(p.sera.ora.slice(0, 110))}${p.sera.ctrl === "dubbio" ? " · ⚠️ da verificare" : ""}`)).join("")}${ferme ? `<small class="ass-nota">${nuove.length ? "Nelle altre " + ferme : ferme === 1 ? "Nell'unica pratica ripassata" : "Nelle " + ferme + " pratiche ripassate"} nessuna novità: la strada decisa resta quella giusta.</small>` : ""}</div>`;
  }
  // per la chat: il tecnico ricorda cosa ha studiato a casa su questa pratica
  function istrSera(p) {
    const s = p && p.sera; if (!s || s.nulla || Date.now() - s.d > 10 * 864e5) return "";
    return `\n\nSTUDIO SERALE (${new Date(s.d).toLocaleDateString("it-IT")}, ${nomeFig(s.fig)}${s.chi ? ", dopo averne parlato con " + s.chi + (s.comp ? " (" + s.comp + ")" : "") : ""}): prima si era deciso «${s.prima}»; la miglioria proposta è «${s.ora}» perché ${s.perche}.${s.ctrl === "dubbio" ? " Il doppio controllo ha dei dubbi: ricontrolla prima di applicarla." : ""} Se il titolare l'approva, applicala; se ne parla, tienine conto.`;
  }
  window._studioSerale = studioSerale; window._praticheSerali = praticheSerali; window._cerchiaDi = (id) => cerchiaDi(FIGURE.find((x) => x.id === id) || FIGURE[0]);
  setTimeout(() => { quandoLibero(() => studioSerale(false).catch((e) => problema("Studio serale dei tecnici", e))); }, 45000);
  setInterval(() => { if (!A.attesa && !document.hidden) studioSerale(false).catch((e) => problema("Studio serale dei tecnici", e)); }, 30 * 60000);

  return { catturaVerifiche, pannelloVerifiche, cronoprogramma, collegamenti, lunedi, puntoSettimana, titolare, SERA_MAX, seraAttiva, praticheSerali, preparaSera, applicaSera, studioSerale, bloccoSera, istrSera };
};
