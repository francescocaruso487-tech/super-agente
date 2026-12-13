/* 🔔 Regole «se succede X, avvisami» (v243, dalla «quarta lista» di ChatGPT: motore di automazione con storico).
   Le regole girano SUL TELEFONO quando l'app è aperta (all'avvio e ogni 30 minuti) e guardano pratiche, registri del mestiere e notizie.
   L'azione è sempre e solo un AVVISO (nessuna azione rischiosa: approvazione umana). Se il telefono lo permette arriva anche una notifica,
   senza nomi di clienti (solo «2 compiti in scadenza»); i dettagli si leggono nel pannello. Per i controlli ad app chiusa restano ufficio H24, sentinelle e Telegram.
   Chiavi: `ass_regole` (le regole), `ass_regole_st` (storico, 100), `ass_regole_vis` (già avvisati oggi). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const DAY = 864e5, dIt = (t) => new Date(t).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const giorno = (iso) => new Date(iso + "T12:00").getTime();
  // tipi di regola: n = soglia (giorni o parola), cerca() restituisce le cose trovate [{k: chiave stabile, t: testo con dettagli}]
  const TIPI = {
    compiti: { nome: "Compiti in scadenza", unita: "giorni", def: 3, descr: (n) => `Un compito di una pratica scade entro ${n} giorni (o è già scaduto)`,
      cerca: ({ P, ora }, n) => P.flatMap((p) => p.compiti.filter((c) => !c.ok && c.d && giorno(c.d) <= ora + n * DAY).map((c) => ({ k: p.id + "|" + c.t + "|" + c.d, pid: p.id, az: `⏰ Compito in scadenza: ${c.t} (entro il ${new Date(giorno(c.d)).toLocaleDateString("it-IT")})`, t: `${p.titolo}: ${c.t} (${new Date(giorno(c.d)).toLocaleDateString("it-IT")})` }))) },
    ferma: { nome: "Pratica ferma", unita: "giorni", def: 14, descr: (n) => `Una pratica aperta non si muove da ${n} giorni`,
      cerca: ({ P, ora }, n) => P.filter((p) => p.fase !== "chiusa" && p.fase !== "cliente" && (p.faseD || p.agg) && ora - (p.faseD || p.agg) > n * DAY && p.fase !== "inviata").map((p) => ({ k: p.id + "|ferma", pid: p.id, az: "⏸️ Pratica ferma da tempo: decidere il prossimo passo o sentire il cliente", t: `${p.titolo}: ferma da ${Math.floor((ora - (p.faseD || p.agg)) / DAY)} giorni` })) },
    cliente: { nome: "Attesa del cliente", unita: "giorni", def: 7, descr: (n) => `Una pratica aspetta il cliente da ${n} giorni: da sollecitare`,
      cerca: ({ P, ora }, n) => P.filter((p) => p.fase === "cliente" && p.faseD && ora - p.faseD >= n * DAY).map((p) => ({ k: p.id + "|cliente", pid: p.id, az: "📞 Il cliente non risponde: da sollecitare", t: `${p.titolo}: aspetta il cliente da ${Math.floor((ora - p.faseD) / DAY)} giorni` })) },
    manut: { nome: "Manutenzioni, garanzie e non conformità", unita: "giorni", def: 30, descr: (n) => `Un controllo, una garanzia o un rimedio scade entro ${n} giorni`,
      cerca: ({ R }, n) => R(n).map((x) => ({ k: x.tipo + "|" + x.id + "|" + x.d, t: `${x.t} (${new Date(giorno(x.d)).toLocaleDateString("it-IT")})` })) },
    notizia: { nome: "Novità con una parola", unita: "parola", def: "SCIA", descr: (n) => `Nelle notizie delle ultime 36 ore compare «${n}»`,
      cerca: ({ N, ora }, n) => { const w = String(n || "").toLowerCase().trim(); return w.length < 3 ? [] : N.filter((x) => (x.titolo || "").toLowerCase().includes(w) && ora - Date.parse(x.visto || x.pubblicata || 0) < 36 * 3600e3).slice(0, 5).map((x) => ({ k: "n|" + x.id, t: `Novità: ${x.titolo}` })); } },
  };
  const MODELLI = [{ tipo: "compiti", n: 3, nome: "Compiti in scadenza" }, { tipo: "cliente", n: 7, nome: "Cliente che non risponde" }, { tipo: "manut", n: 30, nome: "Scadenze dei registri" }, { tipo: "ferma", n: 14, nome: "Pratiche ferme" }];
  const regole = () => J("ass_regole", []), storico = () => J("ass_regole_st", []);
  const nuovoId = () => "g" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
  function aggiungi(tipo, n, nome) {
    const T = TIPI[tipo]; if (!T) throw new Error("tipo di regola sconosciuto");
    const val = T.unita === "parola" ? String(n ?? "").trim().slice(0, 40) : Math.round(+n);
    if (T.unita === "parola" ? val.length < 3 : !(val >= 1 && val <= 365)) throw new Error(T.unita === "parola" ? "scrivi una parola di almeno 3 lettere" : "scrivi un numero di giorni da 1 a 365");
    const L = regole(); if (L.length >= 30) throw new Error("troppe regole: tienine al massimo 30");
    if (L.some((r) => r.tipo === tipo && r.n === val)) throw new Error("questa regola c'è già");
    const r = { id: nuovoId(), tipo, n: val, nome: String(nome || T.nome).slice(0, 50), attiva: true, creata: Date.now() }; L.push(r); W("ass_regole", L);
    if (window.Registro) window.Registro.annota("regola", `Regola aggiunta: ${r.nome}`); return r;
  }
  const togli = (id) => W("ass_regole", regole().filter((r) => r.id !== id));
  const accendi = (id) => { const L = regole(); L.forEach((r) => { if (r.id === id) r.attiva = !r.attiva; }); W("ass_regole", L); };
  async function notizie() { try { const r = await fetch("data/news.json", { cache: "no-store" }); const j = await r.json(); return (j.notizie || []).slice(0, 400); } catch (e) { return []; } }
  // valuta le regole accese; chi è già stato avvisato oggi non si ripete. opz.contesto serve ai test.
  async function valuta(opz = {}) {
    const ora = opz.ora || Date.now(), oggi = new Date(ora).toISOString().slice(0, 10);
    const P = opz.P || (window.praticheTutte ? window.praticheTutte() : []), RM = window.RegistriMestiere;
    const ctx = { P, ora, R: opz.R || ((g) => (RM ? RM.scadenze(g, ora) : [])), N: opz.N || (regole().some((r) => r.attiva && r.tipo === "notizia") ? await notizie() : []) };
    let vis = J("ass_regole_vis", {}); if (vis._g !== oggi) vis = { _g: oggi };
    const nuovi = [], prop = J("ass_regole_prop", {}), daProporre = [];
    regole().filter((r) => r.attiva && TIPI[r.tipo]).forEach((r) => {
      const trov = TIPI[r.tipo].cerca(ctx, r.n).filter((x) => !vis[r.id + "|" + x.k]);
      if (!trov.length) return; trov.forEach((x) => { vis[r.id + "|" + x.k] = 1; });
      trov.forEach((x) => { if (x.pid && x.az && !prop[r.id + "|" + x.k]) { prop[r.id + "|" + x.k] = 1; daProporre.push({ r, x }); } });
      nuovi.push({ d: ora, regola: r.nome, tipo: r.tipo, n: trov.length, righe: trov.map((x) => x.t).slice(0, 8) });
    });
    W("ass_regole_vis", vis);
    // v267: la regola non si limita ad avvisare: PROPONE di scrivere la cosa nella pratica (coda «Azioni da approvare»). Una sola volta per ogni caso, max 5 a giro.
    if (window.Approvazioni && !opz.senzaProposte && daProporre.length) { const pp = {}; Object.keys(prop).slice(-400).forEach((k) => { pp[k] = 1; }); W("ass_regole_prop", pp); daProporre.slice(0, 5).forEach(({ r, x }) => window.Approvazioni.proponi({ da: "Regola «" + r.nome + "»", titolo: "Scrivi nella pratica: " + x.az.slice(0, 70), dettaglio: x.t, tipo: "fatto", dati: { testo: x.az, pid: x.pid } })); }
    if (nuovi.length) { W("ass_regole_st", [...nuovi, ...storico()].slice(0, 100)); if (window.Registro) window.Registro.annota("regola", `${nuovi.length} avvisi dalle regole`); if (window.Eventi) window.Eventi.emit("regola.avviso", { testo: nuovi.map((x) => x.regola).join(", ").slice(0, 80) }); if (!opz.senzaNotifica) notifica(nuovi); }
    return nuovi;
  }
  // notifica senza nomi di clienti: solo il tipo e il numero
  function notifica(nuovi) {
    try {
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      const testo = nuovi.map((x) => `${x.regola}: ${x.n}`).join(" · ");
      navigator.serviceWorker && navigator.serviceWorker.getRegistration().then((reg) => { if (reg && reg.showNotification) reg.showNotification("Super Agente", { body: testo, tag: "regole" }); else new Notification("Super Agente", { body: testo }); }).catch(() => {});
    } catch (e) { /* notifiche non disponibili */ }
  }
  const S = { msg: "", tipo: "compiti" };
  function render() {
    const o = $("#reg2-ov"); if (!o) return;
    const L = regole(), H = storico(), T = TIPI[S.tipo], perm = "Notification" in window ? Notification.permission : "no";
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🔔 Regole automatiche</b><button class="mini" data-rg-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">«Se succede questo, avvisami». Le regole controllano pratiche, registri e notizie quando l'app è aperta (all'avvio e ogni 30 minuti) e fanno solo una cosa: ti avvisano. La notifica non contiene nomi di clienti. Ad app chiusa lavorano l'ufficio H24, le sentinelle e Telegram.</p>
      ${perm === "default" ? `<button class="mini" data-rg-perm>Permetti le notifiche del telefono</button>` : perm === "denied" ? `<small class="ass-nota">Le notifiche sono bloccate nelle impostazioni del browser: gli avvisi restano qui.</small>` : ""}
      <button class="mini ass-si" data-rg-prova>Controlla adesso</button>${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}
      <h3 class="bib-h">Le tue regole (${L.length})</h3>
      ${L.map((r) => { const ult = H.find((x) => x.regola === r.nome); return `<div class="bib-r"><b>${r.attiva ? "🟢" : "⚪"} ${esc(r.nome)}</b>
        <div class="rg-cat" aria-label="Catena della regola"><span class="rg-n rg-q"><small>QUANDO</small>L'app è aperta, all'avvio e ogni 30 minuti</span><i>→</i><span class="rg-n rg-se"><small>SE</small>${esc(TIPI[r.tipo].descr(r.n))}</span><i>→</i><span class="rg-n rg-al"><small>ALLORA</small>Avviso nel pannello e notifica dell'app${ult ? `<em>ultimo scatto ${dIt(ult.d)}</em>` : ""}</span></div><button class="mini" data-rg-on="${r.id}">${r.attiva ? "Spegni" : "Accendi"}</button> <button class="mini" data-rg-del="${r.id}">Elimina</button></div>`; }).join("") || `<p class="ass-nota">Nessuna regola. Parti da un modello qui sotto.</p>`}
      <h3 class="bib-h">Modelli pronti</h3><div class="ass-fig">${MODELLI.map((m, i) => `<button class="chip" data-rg-mod="${i}">+ ${esc(m.nome)}</button>`).join("")}</div>
      <h3 class="bib-h">Una regola tua</h3><select class="ass-in" data-rg-tipo>${Object.entries(TIPI).map(([k, t]) => `<option value="${k}"${S.tipo === k ? " selected" : ""}>${esc(t.nome)}</option>`).join("")}</select>
      <input class="ass-in" data-rg-n ${T.unita === "parola" ? "" : 'type="number" min="1" max="365"'} value="${esc(T.def)}" placeholder="${T.unita === "parola" ? "parola da cercare" : "giorni"}"><button class="mini ass-si" data-rg-ok>Aggiungi la regola</button>
      <h3 class="bib-h">Cosa è scattato</h3>${H.slice(0, 15).map((x) => `<div class="bib-r"><b>${esc(x.regola)}</b> <small class="ass-nota">· ${dIt(x.d)}</small>${x.righe.map((t) => `<br><span>${esc(t)}</span>`).join("")}</div>`).join("") || `<p class="ass-nota">Ancora niente.</p>`}</div>`;
  }
  function apri() { let o = $("#reg2-ov"); if (!o) { o = document.createElement("div"); o.id = "reg2-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Regole automatiche"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; render(); }
  function chiudi() { const o = $("#reg2-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  const prova = (f) => { try { S.msg = f() || ""; } catch (x) { S.msg = x.message || String(x); } render(); };
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-regole]")) { apri(); return; }
    if (!b("#reg2-ov")) return;
    let t;
    if (b("[data-rg-x]")) { chiudi(); return; }
    if (b("[data-rg-perm]")) { try { await Notification.requestPermission(); } catch (x) { /* rifiutato */ } render(); return; }
    if (b("[data-rg-prova]")) { const n = await valuta(); S.msg = n.length ? `Trovato: ${n.map((x) => x.regola + " (" + x.n + ")").join(", ")}.` : "Controllato: niente di nuovo."; render(); return; }
    if ((t = b("[data-rg-mod]"))) { const m = MODELLI[+t.dataset.rgMod]; prova(() => { aggiungi(m.tipo, m.n, m.nome); return "Regola aggiunta."; }); return; }
    if (b("[data-rg-ok]")) { prova(() => { aggiungi(S.tipo, ($("[data-rg-n]") || {}).value); return "Regola aggiunta."; }); return; }
    if ((t = b("[data-rg-on]"))) { accendi(t.dataset.rgOn); render(); return; }
    if ((t = b("[data-rg-del]"))) { togli(t.dataset.rgDel); render(); }
  });
  document.addEventListener("change", (e) => { if (e.target.closest && e.target.closest("#reg2-ov") && e.target.matches("[data-rg-tipo]")) { S.tipo = e.target.value; render(); } });
  // controllo automatico: 40 secondi dopo l'avvio e ogni 30 minuti
  setTimeout(() => { if (!window.Leggera()) valuta().catch(() => {}); setInterval(() => { if (!document.hidden && !window.Leggera()) valuta().catch(() => {}); }, 30 * 60e3); }, 40e3);
  window.Regole = { apri, chiudi, aggiungi, valuta, regole, storico, TIPI, MODELLI };
})();
