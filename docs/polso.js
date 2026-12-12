/* v278 — «Il polso dello studio»: riquadro della Home con dati veri e aggiornati, calcolati sul telefono (nessuna richiesta all'IA):
   carico dei prossimi 7 giorni, pratiche ferme, richieste IA di oggi, missioni e incarichi, notizie di legge, cantieri e meteo.
   Ogni tessera si tocca e porta al modulo giusto. Il meteo (Open-Meteo, gratis) si prende al massimo una volta l'ora e, se non arriva, la tessera resta senza. */
(() => {
  const leggi = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const ymd = (d) => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 6e4); return z.toISOString().slice(0, 10); };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const GG = ["D", "L", "M", "M", "G", "V", "S"];
  const LAT = 41.07, LON = 14.33; // Caserta
  const CODICI = (c) => (c === 0 ? "sereno" : c <= 3 ? "nuvoloso" : c <= 48 ? "nebbia" : c <= 57 ? "pioviggine" : c <= 67 ? "pioggia" : c <= 77 ? "neve" : c <= 82 ? "rovesci" : "temporale");

  function carico(S) {
    const oggi = ymd(new Date()), giorni = [];
    for (let i = 0; i < 7; i++) { const d = new Date(Date.now() + i * 864e5); giorni.push({ k: ymd(d), l: i === 0 ? "oggi" : GG[d.getDay()], n: 0 }); }
    const scadute = S ? S.scadute.length : 0;
    if (S) S.settimana.forEach((c) => { const g = giorni.find((x) => x.k === c.d); if (g) g.n++; });
    if (scadute) giorni[0].n += scadute;
    const tot = giorni.reduce((s, g) => s + g.n, 0), max = Math.max(1, ...giorni.map((g) => g.n));
    const barre = giorni.map((g, i) => `<i class="po-b${g.n ? " c" : ""}${i === 0 && scadute ? " r" : ""}" style="height:${g.n ? 14 + Math.round((g.n / max) * 28) : 4}px" title="${g.n}"></i>`).join("");
    return { tot, scadute, barre, giorni: giorni.map((g) => `<span>${g.l}</span>`).join("") };
  }

  function html(S) {
    const c = carico(S), uso = leggi("ass_uso", {}), oggiK = new Date().toISOString().slice(0, 10);
    const nRic = uso && (uso.g === oggiK || uso.g === ymd(new Date())) ? uso.n || 0 : 0;
    const st = leggi("ass_uso_storia", {}), sett = [];
    for (let i = 6; i >= 0; i--) { const k = ymd(new Date(Date.now() - i * 864e5)), g = (st && st[k]) || {}; sett.push(Object.values(g).reduce((s, v) => s + ((v && v[0]) || 0), 0)); }
    if (sett[6] < nRic) sett[6] = nRic;
    const mx = Math.max(1, ...sett), spark = `<span class="po-bars po-s">${sett.map((n) => `<i class="po-b${n ? " c" : ""}" style="height:${n ? 8 + Math.round((n / mx) * 22) : 3}px" title="${n}"></i>`).join("")}</span>`, tot7 = sett.reduce((a, b) => a + b, 0);
    const mis = leggi("ass_missioni", []), misOn = Array.isArray(mis) ? mis.filter((m) => !m.off && !m.stop && m.attiva !== false).length : 0;
    const inc = leggi("ass_incarichi", []), incOn = Array.isArray(inc) ? inc.filter((x) => x.stato === "in corso" || x.stato === "fermo" || x.stato === "da approvare").length : 0;
    let N = []; try { N = (typeof state !== "undefined" && state.news) || []; } catch (e) {}
    const lim = Date.now() - 2 * 864e5, legge = N.filter((n) => n.normativa && Date.parse(n.pubblicata || n.visto) >= lim).length;
    let ore = null; try { if (state.aggiornato) ore = Math.max(0, Math.round((Date.now() - Date.parse(state.aggiornato)) / 36e5)); } catch (e) {}
    const vecchio = ore != null && ore > 12;
    const cant = leggi("ass_cantieri", []), nCant = Array.isArray(cant) ? cant.filter((x) => !x.chiuso).length : 0;
    const ap = S ? S.aperte : 0, fe = S ? S.ferme : 0, at = S ? S.attesa : 0, ok = Math.max(0, ap - fe - at);
    const seg = ap ? `<div class="po-seg"><i class="o" style="flex:${ok}"></i><i class="a" style="flex:${at}"></i><i class="f" style="flex:${fe}"></i></div>` : "";
    return `<div class="po-griglia">
      <button class="po-t" data-po="carico" style="--h:350"><small>Carico 7 giorni</small><b>${c.tot}</b><span class="po-bars">${c.barre}</span><span class="po-gg">${c.giorni}</span>${c.scadute ? `<em class="r">${c.scadute} in ritardo</em>` : `<em>${c.tot ? "scadenze in arrivo" : "nessuna scadenza"}</em>`}</button>
      <button class="po-t" data-po="pratiche" style="--h:265"><small>Pratiche aperte</small><b>${ap}</b>${seg}<em>${fe ? `<span class="r">${fe} ferm${fe === 1 ? "a" : "e"}</span>` : ""}${fe && at ? " · " : ""}${at ? `${at} aspett${at === 1 ? "a" : "ano"} il cliente` : ""}${!fe && !at ? (ap ? "tutte in regola" : "nessuna") : ""}</em></button>
      <button class="po-t" data-po="auto" style="--h:330"><small>Automazioni</small><b>${misOn + incOn}</b><em>${misOn} ${misOn === 1 ? "missione" : "missioni"} · ${incOn} ${incOn === 1 ? "incarico" : "incarichi"} attivi</em></button>
      <button class="po-t" data-po="ia" style="--h:190"><small>Richieste IA oggi</small><b>${nRic}</b>${spark}<em>${tot7} negli ultimi 7 giorni</em></button>
      <button class="po-t" data-po="notizie" style="--h:200"><small>Dati e fonti</small><b>${ore == null ? "…" : ore < 1 ? "ora" : ore + " h"}</b><em>${vecchio ? `<span class="r">non si aggiornano da ore</span>` : "dall'ultimo aggiornamento"} · ${N.length} notizie, ${legge} di legge (48 h)</em></button>
      <button class="po-t" data-po="cantiere" style="--h:28"><small>Cantieri · meteo Caserta</small><b>${nCant}</b><em id="po-meteo">${meteoTesto()}</em></button>
    </div>`;
  }

  function meteoTesto() {
    const m = leggi("polso_meteo", null);
    if (!m || Date.now() - m.t > 6 * 36e5) return "meteo non disponibile";
    return `${m.temp}° · ${esc(m.cond)}${m.pioggia >= 40 ? ` · <span class="r">pioggia ${m.pioggia}%</span>` : ""}`;
  }
  async function meteo() {
    const m = leggi("polso_meteo", null);
    if (m && Date.now() - m.t < 36e5) return;
    if (!window.Geo || !window.Geo.chiama) return;
    if (Date.now() - (+localStorage.getItem("polso_meteo_err") || 0) < 15 * 6e4) return; // se non arriva, riprova dopo 15 minuti (non a ogni ridisegno)
    localStorage.setItem("polso_meteo_err", String(Date.now()));
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,weather_code&hourly=precipitation_probability&forecast_hours=12&timezone=auto`;
      const r = await window.Geo.chiama(url);
      const j = typeof r === "string" ? JSON.parse(r) : r;
      if (!j || !j.current) return;
      const pr = Math.max(0, ...(((j.hourly || {}).precipitation_probability) || [0]));
      localStorage.setItem("polso_meteo", JSON.stringify({ t: Date.now(), temp: Math.round(j.current.temperature_2m), cond: CODICI(j.current.weather_code), pioggia: pr }));
      const e = document.getElementById("po-meteo"); if (e) e.innerHTML = meteoTesto();
    } catch (e) { /* senza meteo la tessera resta com'è */ }
  }

  // ---------- stato dei bot (fonti e sentinelle): legge i file già pubblicati dai bot, nessuna IA ----------
  let BOT = null, botT = 0;
  const fa = (iso) => { const m = Math.round((Date.now() - Date.parse(iso)) / 6e4); return !(m >= 0) ? "—" : m < 60 ? `${m} min fa` : m < 1440 ? `${Math.round(m / 60)} h fa` : `${Math.round(m / 1440)} g fa`; };
  async function carica() {
    if (BOT && Date.now() - botT < 10 * 6e4) return BOT;
    try {
      const [a, b] = await Promise.all([fetch("data/status.json").then((r) => (r.ok ? r.json() : null)).catch(() => null), fetch("data/sentinelle.json").then((r) => (r.ok ? r.json() : null)).catch(() => null)]);
      BOT = { s: a, n: b }; botT = Date.now();
    } catch (e) { BOT = { s: null, n: null }; }
    return BOT;
  }
  function botHtml(D) {
    const s = D && D.s, n = D && D.n; if (!s && !n) return `<p class="hm-vuoto">Stato dei bot non disponibile adesso.</p>`;
    let h = "";
    if (s) {
      const F = s.fonti || [], bad = F.filter((f) => f.errore || (f.falliti_di_fila || 0) >= 2 || !/^ok/.test(f.stato || "")), ok = Math.max(0, (s.fonti_totale || F.length) - bad.length), tot = s.fonti_totale || F.length || 1;
      h += `<div class="po-seg po-big"><i class="o" style="flex:${ok}"></i><i class="f" style="flex:${bad.length}"></i></div><p class="hm-riga"><b>${ok}/${tot}</b> fonti in regola · ultimo giro ${fa(s.aggiornato)}</p>`;
      h += bad.slice(0, 3).map((f) => `<p class="hm-riga po-bad"><span class="r">${esc(f.nome || f.id)}</span> · ${esc(String(f.errore || f.stato || "non risponde").slice(0, 60))}${f.falliti_di_fila ? ` (${f.falliti_di_fila} giri)` : ""}</p>`).join("") + (bad.length > 3 ? `<p class="hm-riga">… e altre ${bad.length - 3}</p>` : "");
    }
    if (n) {
      const P = Object.values(n.pagine || {}), cambi = (n.cambi || []).length, ko = P.filter((x) => x.ok === false).length, rec = P.filter((x) => x.ultimo_cambio && Date.now() - Date.parse(x.ultimo_cambio) < 864e5).length;
      h += `<p class="hm-riga">Sentinelle: <b>${P.length - ko}/${P.length}</b> pagine degli enti leggibili${ko ? ` (<span class="r">${ko} no</span>)` : ""} · ${rec} cambiate nelle ultime 24 ore${cambi ? ` · ${cambi} novità segnalate` : ""} · giro ${fa(n.aggiornato)}</p>`;
    }
    return h + `<div class="hm-es"><button class="chip" data-co="fonti">Fonti</button><button class="chip" data-co="sentinelle">Sentinelle</button></div>`;
  }
  function bot() { carica().then((D) => { const e = document.getElementById("po-bot"); if (e) e.innerHTML = botHtml(D); }); return `<div id="po-bot">${BOT ? botHtml(BOT) : '<p class="hm-riga">Controllo…</p>'}</div>`; }

  document.addEventListener("click", (e) => {
    const c = e.target.closest && e.target.closest("#home-box [data-co]");
    if (c) {
      const k = c.dataset.co, pid = c.dataset.pid;
      if (k === "doc" && window.apriPraticaStudio) window.apriPraticaStudio(pid, "doc");
      else if (k === "map" && window.apriMappaPratica) window.apriMappaPratica(pid);
      else if (k === "fonti") window.vaiTab("fonti");
      else if (k === "sentinelle" && window.SENTINELLE && window.SENTINELLE.apri) window.SENTINELLE.apri();
      return;
    }
    const t = e.target.closest && e.target.closest("#home-box [data-po]"); if (!t) return;
    const k = t.dataset.po;
    if (k === "carico") { window.vaiTab("studio"); setTimeout(() => { const b = document.querySelector("[data-ass-age]"); if (b) b.click(); }, 150); }
    else if (k === "pratiche") { window.vaiTab("studio"); setTimeout(() => { const b = document.querySelector("[data-ass-prat]"); if (b) b.click(); }, 150); }
    else if (k === "auto") { if (window.Missioni && window.Missioni.apri) window.Missioni.apri(); }
    else if (k === "ia") { window.vaiTab("studio"); if (window.apriIAStudio) window.apriIAStudio("chiavi"); }
    else if (k === "notizie") window.vaiTab("fonti");
    else if (k === "cantiere") { if (window.Cantiere && window.Cantiere.apri) window.Cantiere.apri(); }
  });
  window.Polso = { html, bot, meteo, _carico: carico };
})();
