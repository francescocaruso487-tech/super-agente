/* 📅 Pianificazione (v240, dalla «quarta lista» di ChatGPT: Gantt, carico di lavoro, rischi, time tracking). La bacheca a colonne e il cronoprogramma della singola pratica
   c'erano già nello Studio: qui c'è la vista di TUTTE le pratiche insieme: carico delle prossime settimane, linea del tempo, rischi da guardare e ore lavorate.
   Legge le pratiche (`praticheTutte`), non cambia niente in esse. Le ore stanno solo sul telefono (`ass_ore`, timer `ass_ore_on`). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* memoria piena */ } };
  const DAY = 864e5, S = { pid: "", msg: "" };
  const giorno = (iso) => new Date(iso + "T12:00").getTime();
  const lunedi = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
  const fd = (t) => new Date(t).toLocaleDateString("it-IT", { day: "numeric", month: "short" });
  const aperte = () => (window.praticheTutte ? window.praticheTutte() : []).filter((p) => p.fase !== "chiusa");
  const ore = () => J("ass_ore", []);
  const ora = () => J("ass_ore_on", null);
  const hm = (min) => { min = Math.round(min); return min >= 60 ? Math.floor(min / 60) + " h " + (min % 60 ? (min % 60) + " min" : "").trim() : min + " min"; };

  // carico: compiti aperti per settimana (prossime 6) e in ritardo
  function carico(P, ora0 = Date.now()) {
    const l0 = lunedi(ora0), sett = Array.from({ length: 6 }, (_, i) => ({ da: l0 + i * 7 * DAY, n: 0, pr: new Set() })); let ritardo = 0, senza = 0;
    P.forEach((p) => p.compiti.filter((c) => !c.ok).forEach((c) => {
      if (!c.d) { senza++; return; }
      const t = giorno(c.d); if (t < ora0 - DAY / 2) { ritardo++; return; }
      const k = Math.floor((t - l0) / (7 * DAY)); if (k >= 0 && k < 6) { sett[k].n++; sett[k].pr.add(p.id); }
    }));
    return { sett: sett.map((x) => ({ da: x.da, n: x.n, pratiche: x.pr.size })), ritardo, senza };
  }
  // rischi: dal più grave: rischi alti del funzionario, compiti scaduti, attesa cliente da 7+ giorni, verifiche aperte, rischi medi
  function rischi(P, ora0 = Date.now()) {
    const R = [], oggi0 = ora0 - (ora0 % DAY);
    P.forEach((p) => {
      p.rischi.filter((r) => r.grav === "alta").forEach((r) => R.push({ g: 3, pid: p.id, p: p.titolo, t: "Rischio alto: " + (r.t || "") }));
      const sc = p.compiti.filter((c) => !c.ok && c.d && giorno(c.d) < oggi0 - DAY / 2);
      if (sc.length) R.push({ g: 3, pid: p.id, p: p.titolo, t: sc.length === 1 ? "Compito scaduto: " + sc[0].t : sc.length + " compiti scaduti (il primo: " + sc[0].t + ")" });
      if (p.fase === "cliente" && p.faseD && ora0 - p.faseD >= 7 * DAY) R.push({ g: 2, pid: p.id, p: p.titolo, t: "Aspetta il cliente da " + Math.floor((ora0 - p.faseD) / DAY) + " giorni: da sollecitare" });
      if (p.verifiche) R.push({ g: 2, pid: p.id, p: p.titolo, t: p.verifiche + (p.verifiche === 1 ? " verifica ancora aperta" : " verifiche ancora aperte") });
      p.rischi.filter((r) => r.grav !== "alta").slice(0, 2).forEach((r) => R.push({ g: 1, pid: p.id, p: p.titolo, t: "Rischio: " + (r.t || "") }));
    });
    return R.sort((a, b) => b.g - a.g);
  }
  // v285: capacità e piano del giorno. Ore a settimana che hai davvero (ass_pia_cap, 30 se non scrivi niente); durata stimata di un compito = media dalle tue ore
  // registrate (ore totali / compiti chiusi, tra 15 e 240 minuti), altrimenti 60. Il piano di oggi mette prima i compiti scaduti, poi quelli di oggi, poi per priorità della pratica, fino alle ore del giorno.
  const capSett = () => { const v = +J("ass_pia_cap", 30); return v > 0 && v <= 100 ? v : 30; };
  function stimaMin(P, L = ore()) { const chiusi = P.reduce((s, p) => s + p.compiti.filter((c) => c.ok).length, 0), tot = L.reduce((s, x) => s + x.min, 0); return chiusi >= 3 && tot > 0 ? Math.max(15, Math.min(240, Math.round(tot / chiusi))) : 60; }
  function caricoOre(P, cap = capSett(), ora0 = Date.now()) { const C = carico(P, ora0), m = stimaMin(P); return { m, sett: C.sett.map((x) => ({ da: x.da, n: x.n, ore: Math.round(x.n * m / 6) / 10, troppo: x.n * m / 60 > cap })), ritardoOre: Math.round(C.ritardo * m / 6) / 10 }; }
  // v327: dipendenze tra compiti — scrivendo «… (dopo: titolo di un altro compito)» il compito aspetta finché quell'altro non è chiuso
  const dopoDi = (c) => { const m = String(c.t || "").match(/\(?\bdopo:\s*([^)]+)\)?/i); return m ? m[1].trim().toLowerCase() : ""; };
  const bloccato = (p, c) => { const d = dopoDi(c); return !!d && p.compiti.some((x) => !x.ok && x !== c && String(x.t || "").toLowerCase().includes(d)); };
  // v334: propone (non fa) lo spostamento delle date scadute: una richiesta di approvazione per pratica
  function proponiSpostamenti(P = (window.praticheTutte ? window.praticheTutte() : []), giorni = 3) {
    const oggiS = new Date().toISOString().slice(0, 10); let n = 0;
    P.forEach((p) => { const sc = (p.compiti || []).filter((c) => !c.ok && c.d && c.d < oggiS); if (sc.length && window.Approvazioni && window.Approvazioni.proponi({ da: "Pianificazione", titolo: `Sposta ${sc.length} ${sc.length === 1 ? "compito scaduto" : "compiti scaduti"} di «${String(p.titolo).slice(0, 50)}» a tra ${giorni} giorni`, dettaglio: sc.map((c) => c.t).slice(0, 5).join("; "), tipo: "sposta", dati: { pid: p.id, giorni } })) n++; });
    return n;
  }
  function pianoOggi(P, capGiorno = capSett() / 5, ora0 = Date.now()) {
    const m = stimaMin(P), oggi0 = giorno(new Date(ora0).toISOString().slice(0, 10)), C = [];
    P.forEach((p) => p.compiti.filter((c) => !c.ok && c.d && giorno(c.d) <= oggi0 + 0.5 * DAY && !bloccato(p, c)).forEach((c) => C.push({ pid: p.id, p: p.titolo, t: c.t, d: c.d, prio: p.prio || 2, scad: giorno(c.d) < oggi0 - 0.5 * DAY })));
    C.sort((x, y) => (y.scad - x.scad) || (x.d < y.d ? -1 : x.d > y.d ? 1 : 0) || (x.prio - y.prio));
    let usati = 0; const fare = [], resto = [];
    C.forEach((c) => { if (!fare.length || usati + m <= capGiorno * 60) { fare.push({ ...c, min: m, motivo: c.scad ? "scaduto" : "per oggi" }); usati += m; } else resto.push(c); });
    return { fare, resto: resto.length, minuti: usati, capMin: Math.round(capGiorno * 60), m };
  }
  function aggiungiOre(pid, min, nota) {
    min = Math.round(+min); if (!pid || !(min > 0) || min > 24 * 60) throw new Error("scrivi quanti minuti (da 1 a 1440) e scegli la pratica");
    const L = ore(); L.push({ pid, d: new Date().toISOString().slice(0, 10), min, nota: String(nota || "").slice(0, 80) }); W("ass_ore", L.slice(-2000));
    if (window.Registro) window.Registro.annota("ore", `Ore registrate: ${hm(min)}`);
  }
  function avvia(pid) { if (ora()) throw new Error("c'è già un conteggio in corso: fermalo prima"); if (!pid) throw new Error("scegli la pratica"); W("ass_ore_on", { pid, t0: Date.now() }); }
  function ferma() { const o = ora(); if (!o) return 0; const min = Math.max(1, Math.round((Date.now() - o.t0) / 60000)); localStorage.removeItem("ass_ore_on"); aggiungiOre(o.pid, Math.min(min, 1440), "timer"); return min; }
  function totaliOre(P) {
    const l0 = lunedi(Date.now()), L = ore(), R = {};
    L.forEach((x) => { const r = (R[x.pid] = R[x.pid] || { tot: 0, sett: 0 }); r.tot += x.min; if (giorno(x.d) >= l0) r.sett += x.min; });
    return P.map((p) => ({ id: p.id, titolo: p.titolo, tot: (R[p.id] || {}).tot || 0, sett: (R[p.id] || {}).sett || 0 })).filter((x) => x.tot);
  }

  function render() {
    const o = $("#pia-ov"); if (!o) return;
    const P = aperte(), C = carico(P), R = rischi(P), mx = Math.max(1, ...C.sett.map((x) => x.n)), on = ora(), T = totaliOre(P);
    // linea del tempo: da creata (o primo compito) all'ultima scadenza
    const righe = P.map((p) => { const ds = p.compiti.filter((c) => c.d).map((c) => giorno(c.d)); return { p, ds, fine: ds.length ? Math.max(...ds) : 0, prox: ds.filter((t) => t >= Date.now() - DAY).sort((a, b) => a - b)[0] || Infinity }; }).filter((x) => x.ds.length).sort((a, b) => a.prox - b.prox).slice(0, 14);
    const a = Math.min(Date.now() - 7 * DAY, ...righe.map((x) => x.p.creata || Date.now())), b = Math.max(Date.now() + 14 * DAY, ...righe.map((x) => x.fine)), pc = (t) => Math.max(0, Math.min(100, ((t - a) / (b - a)) * 100));
    const barra = (x) => { const s = pc(x.p.creata || a), e = pc(x.fine); return `<div class="ass-gr"><span class="ass-gl">${esc(x.p.titolo)}</span><span class="ass-gb"><i style="left:${s.toFixed(1)}%;width:${Math.max(3, e - s).toFixed(1)}%"></i>${x.p.compiti.filter((c) => c.d && !c.ok).map((c) => `<em class="pia-m" style="left:${pc(giorno(c.d)).toFixed(1)}%" title="${esc(c.t)}"></em>`).join("")}<em style="left:${pc(Date.now()).toFixed(1)}%"></em></span></div>`; };
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>📅 Pianificazione</b><button class="mini" data-pia-x aria-label="Chiudi">✕</button></div>
      <p class="ass-nota">Tutte le pratiche aperte insieme. Per una pratica sola trovi già la bacheca a colonne e il cronoprogramma nello Studio. ${P.length} pratiche aperte.</p>
      <h3 class="bib-h">Carico delle prossime settimane</h3>
      ${C.ritardo ? `<p><b>${C.ritardo}</b> ${C.ritardo === 1 ? "compito è" : "compiti sono"} già in ritardo.</p>` : ""}
      ${C.sett.map((x, i) => `<div class="ass-gr"><span class="ass-gl">${i ? "dal " + fd(x.da) : "questa settimana"}</span><span class="ass-gb"><i style="left:0;width:${(x.n / mx * 100).toFixed(0)}%"></i></span><small>${x.n}${x.n ? " in " + x.pratiche + (x.pratiche === 1 ? " pratica" : " pratiche") : ""}</small></div>`).join("")}
      ${C.senza ? `<small class="ass-nota">${C.senza} compiti non hanno ancora una data e non sono contati.</small>` : ""}
      ${(() => { const X = caricoOre(P, capSett()), O = pianoOggi(P); return `<h3 class="bib-h">Quanto lavoro è, rispetto alle tue ore</h3>
      <p class="ass-nota">Ore a settimana che hai: <input class="ass-in" style="width:5em" type="number" min="5" max="100" data-pia-cap value="${capSett()}"> · un compito conta circa ${hm(X.m)} (${X.m === 60 ? "valore standard" : "dalle tue ore registrate"}).</p>
      ${X.sett.map((x, i) => `<div class="ass-gr" data-pia-ore><span class="ass-gl">${i ? "dal " + fd(x.da) : "questa settimana"}</span><small>~${String(x.ore).replace(".", ",")} h${x.troppo ? " ⚠️ più delle tue ore: sposta o delega qualcosa" : ""}</small></div>`).join("")}
      ${X.ritardoOre ? `<small class="ass-nota">Il ritardo da smaltire vale circa ${String(X.ritardoOre).replace(".", ",")} h.</small>` : ""}
      ${C.ritardo ? `<button class="mini" data-pia-spost>📆 Proponi di spostare le date scadute</button>${S.msg ? ` <small class="ass-nota">${esc(S.msg)}</small>` : ""}` : ""}
      <h3 class="bib-h">Piano di oggi</h3>${O.fare.length ? O.fare.map((c) => `<div class="bib-r" data-pia-oggi><b>${esc(c.p)}</b> <small class="ass-nota">${c.motivo}</small><br>${esc(c.t)}</div>`).join("") + `<small class="ass-nota">${hm(O.minuti)} su ${hm(O.capMin)} di oggi${O.resto ? " · altri " + O.resto + " rimandabili" : ""}.</small>` : `<p class="ass-nota">Niente di scaduto o in scadenza oggi.</p>`}`; })()}
      <h3 class="bib-h">Linea del tempo</h3>${righe.length ? `<div class="ass-gh"><span></span><span><small>${fd(a)}</small><small>oggi</small><small>${fd(b)}</small></span></div>${righe.map(barra).join("")}<small class="ass-nota">Ogni barra va da quando è nata la pratica all'ultima scadenza; i puntini sono i compiti ancora da fare, la linea blu è oggi.</small>` : `<p class="ass-nota">Nessuna pratica ha compiti con una data.</p>`}
      <h3 class="bib-h">Rischi da guardare</h3>${R.length ? R.slice(0, 15).map((r) => `<div class="bib-r"><b>${r.g === 3 ? "🔴" : r.g === 2 ? "🟠" : "🟡"} ${esc(r.p)}</b><br><span>${esc(r.t)}</span></div>`).join("") : `<p class="ass-nota">Nessun rischio in vista.</p>`}
      <h3 class="bib-h">Ore lavorate</h3>
      ${on ? `<p>⏱️ In corso su «${esc((P.find((p) => p.id === on.pid) || {}).titolo || "pratica")}» da ${hm((Date.now() - on.t0) / 60000)}. <button class="mini ass-si" data-pia-stop>Ferma</button></p>` : ""}
      <select class="ass-in" data-pia-sel><option value="">— scegli una pratica —</option>${P.map((p) => `<option value="${esc(p.id)}"${S.pid === p.id ? " selected" : ""}>${esc(p.titolo)}</option>`).join("")}</select>
      <div class="bib-meta"><button class="mini" data-pia-avvia>▶ Avvia il conteggio</button><input class="ass-in" data-pia-min type="number" min="1" max="1440" placeholder="oppure minuti"><button class="mini ass-si" data-pia-ok>Aggiungi</button></div>
      ${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}
      ${T.length ? T.map((x) => `<div class="bib-r"><b>${esc(x.titolo)}</b><br><small class="ass-nota">Questa settimana ${hm(x.sett)} · in tutto ${hm(x.tot)}</small></div>`).join("") : `<p class="ass-nota">Ancora nessuna ora registrata.</p>`}</div>`;
  }
  function apri() { let o = $("#pia-ov"); if (!o) { o = document.createElement("div"); o.id = "pia-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Pianificazione"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; render(); }
  function chiudi() { const o = $("#pia-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  const prova = (f) => { try { f(); S.msg = ""; } catch (x) { S.msg = x.message || String(x); } render(); };
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-pianifica]")) { apri(); return; }
    if (!b("#pia-ov")) return;
    if (b("[data-pia-x]")) { chiudi(); return; }
    if (b("[data-pia-spost]")) { const n = proponiSpostamenti(); S.msg = n ? `Ho preparato ${n} ${n === 1 ? "proposta" : "proposte"}: le trovi in «Da approvare» nella Home.` : "Nessuna proposta nuova."; render(); return; }
    if (b("[data-pia-avvia]")) { prova(() => avvia(S.pid)); return; }
    if (b("[data-pia-stop]")) { const m = ferma(); S.msg = `Registrati ${hm(m)}.`; render(); return; }
    if (b("[data-pia-ok]")) { prova(() => { aggiungiOre(S.pid, ($("[data-pia-min]") || {}).value, ""); S.msg = "Ore aggiunte."; }); }
  });
  document.addEventListener("change", (e) => { if (e.target.closest && e.target.closest("#pia-ov") && e.target.matches("[data-pia-sel]")) { S.pid = e.target.value; S.msg = ""; render(); } });
  document.addEventListener("change", (e) => { if (e.target && e.target.matches && e.target.matches("[data-pia-cap]") && e.target.closest("#pia-ov")) { const v = +e.target.value; if (v >= 5 && v <= 100) { W("ass_pia_cap", v); try { e.target.blur(); } catch (x) { /* già fuori */ } setTimeout(render, 60); } } });
  window.Pianifica = { proponiSpostamenti, bloccato, stimaMin, caricoOre, pianoOggi, apri, chiudi, carico, rischi, aggiungiOre, avvia, ferma, totaliOre };
})();
