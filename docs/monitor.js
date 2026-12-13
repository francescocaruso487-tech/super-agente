/* 📟 Monitor del telefono (v342, idee da Battery Tracker, Memory Guardian, Thermal Guardian e Media File Guardian di Good Guardians).
   Dal browser si vedono batteria, memoria, spazio e rete; nell'app Android (v343, plugin Monitor) anche temperatura, caldo, RAM vera, tempo d'uso per app e registro notifiche, con permessi decisi dall'utente.
   Ogni apertura (e ogni 15 minuti mentre è aperta) salva un campione; si tengono 7 giorni. Pulizia: documenti duplicati della Biblioteca. Tutto sul telefono. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const K = "ass_mon", GG = 7 * 864e5;
  const esc = (x) => String(x == null ? "" : x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const mb = (n) => (n / 1048576).toLocaleString("it-IT", { maximumFractionDigits: 1 }) + " MB";
  const lg = () => { try { return JSON.parse(localStorage.getItem(K) || "[]"); } catch (e) { return []; } };
  let msg = "", dup = null, timer = null, nat = null;
  const PL = () => (window.NativoApk && NativoApk.nativo && NativoApk.disponibile && NativoApk.disponibile("Monitor") ? NativoApk.plugin("Monitor") : null);
  const TERM = ["nessuno", "leggero", "moderato", "severo", "critico", "emergenza", "spegnimento"];
  const SAL = { 2: "buona", 3: "surriscaldata", 4: "da sostituire", 5: "sovratensione", 6: "errore", 7: "fredda" };
  async function leggiNativo() {
    const P = PL(); if (!P) return null;
    const r = { st: null, ac: null, uso: null, noti: null };
    try { r.st = await P.stato(); } catch (e) { /* non leggibile */ }
    try { r.ac = await P.accessi(); } catch (e) { /* non leggibile */ }
    if (r.ac && r.ac.uso) { try { r.uso = (await P.usoApp({ giorni: nat && nat.gg || 1 })).app; } catch (e) { /* senza dati */ } }
    if (r.ac && r.ac.notifiche) { try { r.noti = await P.notifLeggi(); } catch (e) { /* senza registro */ } }
    return r;
  }
  const ore = (m) => m >= 60 ? Math.floor(m / 60) + " h " + (m % 60) + " min" : m + " min";
  function htmlNativo(n) {
    if (!n) return `<h3 class="bib-h">Dal telefono (app Android)</h3><p class="ass-nota">Temperatura, memoria vera, tempo d'uso per app e registro notifiche si vedono solo nell'app Android (APK) aggiornata. Da browser restano i dati qui sopra.</p>`;
    const s = n.st || {}, a = n.ac || {};
    let h = `<h3 class="bib-h">Dal telefono (app Android)</h3>`;
    h += `<p><b>Batteria:</b> ${s.livello}%${s.carica ? " · in carica" : ""} · <b>${(s.temp || 0).toLocaleString("it-IT")} °C</b> · ${(s.mv / 1000).toLocaleString("it-IT")} V · salute ${esc(SAL[s.salute] || "non nota")}</p>`;
    if (s.termico >= 0) h += `<p><b>Caldo del telefono:</b> ${esc(TERM[s.termico] || s.termico)}${s.termico >= 3 ? " — meglio fermare l'IA sul telefono" : ""}</p>`;
    if (s.ramTot) h += `<p><b>Memoria:</b> ${s.ramLib} MB liberi su ${s.ramTot} MB${s.ramBassa ? " · <b>memoria quasi finita</b>" : ""}</p>`;
    if (s.discoTot) h += `<p><b>Spazio:</b> ${(s.discoLib / 1024).toLocaleString("it-IT", { maximumFractionDigits: 1 })} GB liberi su ${(s.discoTot / 1024).toLocaleString("it-IT", { maximumFractionDigits: 0 })} GB</p>`;
    h += `<h3 class="bib-h">Tempo d'uso per app</h3>`;
    if (!a.uso) h += `<p class="ass-nota">Per vedere quanto usi ogni app serve «Accesso ai dati di utilizzo»: lo decidi tu nelle impostazioni di Android, e si toglie quando vuoi. I dati restano sul telefono. Android non dà alle app normali il consumo di batteria per app: qui vedi il tempo schermo, che è un buon indizio.</p><button class="mini" data-mon-perm="uso">Concedi accesso ai dati di utilizzo</button>`;
    else h += `<div><button class="mini" data-mon-gg="1">Oggi</button> <button class="mini" data-mon-gg="7">7 giorni</button></div>` + ((n.uso || []).length ? (n.uso || []).map((x) => `<div class="bib-r"><b>${esc(x.nome)}</b> <small class="ass-nota">${esc(ore(x.min))}</small></div>`).join("") : `<p class="ass-nota">Nessun dato per ora.</p>`);
    h += `<h3 class="bib-h">Registro delle notifiche</h3>`;
    if (!a.notifiche) h += `<p class="ass-nota">Tiene per 7 giorni l'elenco delle notifiche arrivate (app e ora; il titolo solo se lo accendi, mai il testo). Serve «Accesso alle notifiche», che concedi tu nelle impostazioni di Android. Non esce dal telefono e non va mai all'IA.</p><button class="mini" data-mon-perm="noti">Concedi accesso alle notifiche</button>`;
    else {
      const L = (n.noti && n.noti.log) || [], C = {}; L.forEach((x) => { C[x.n] = (C[x.n] || 0) + 1; });
      const top = Object.entries(C).sort((x, y) => y[1] - x[1]).slice(0, 8);
      h += `<p class="ass-nota">${L.length} notifiche negli ultimi 7 giorni.</p>` + top.map((t) => `<div class="bib-r"><b>${esc(t[0])}</b> <small class="ass-nota">${t[1]}</small></div>`).join("");
      h += `<label class="ass-nota"><input type="checkbox" data-mon-titoli ${n.noti && n.noti.titoli ? "checked" : ""}> Salva anche il titolo (mai il testo)</label> <button class="mini" data-mon-noti-azz>Svuota il registro</button>`;
    }
    return h;
  }
  async function campione() {
    const c = { t: Date.now() };
    try { if (navigator.getBattery) { const b = await navigator.getBattery(); c.bat = Math.round(b.level * 100); c.car = !!b.charging; } } catch (e) { /* senza batteria */ }
    try { if (performance && performance.memory) c.heap = Math.round(performance.memory.usedJSHeapSize / 1048576); } catch (e) { /* non disponibile */ }
    try { if (navigator.storage && navigator.storage.estimate) { const s = await navigator.storage.estimate(); c.uso = Math.round((s.usage || 0) / 1048576); } } catch (e) { /* non disponibile */ }
    return c;
  }
  async function registra() { const c = await campione(), L = lg().filter((x) => x.t > Date.now() - GG); L.push(c); try { localStorage.setItem(K, JSON.stringify(L.slice(-300))); } catch (e) { /* pieno */ } return c; }
  const barre = (L, k, max, un) => { const P = L.filter((x) => x[k] != null).slice(-24); if (P.length < 2) return `<small class="ass-nota">Servono almeno due rilevazioni: riapri questa schermata più tardi.</small>`; return `<div style="display:flex;gap:2px;align-items:flex-end;height:46px">${P.map((x) => `<i title="${new Date(x.t).toLocaleString("it-IT")}: ${x[k]}${un}" style="flex:1;background:var(--accent);opacity:.75;height:${Math.max(4, Math.round(46 * x[k] / max))}px;border-radius:3px 3px 0 0"></i>`).join("")}</div><small class="ass-nota">da ${new Date(P[0].t).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} a ora, ${P.length} rilevazioni</small>`; };
  async function trovaDuplicati() {
    if (!window.BIBLIO) return [];
    const D = await window.BIBLIO.elenco(), G = new Map(); D.forEach((d) => { const k = String(d.nome).trim().toLowerCase() + "|" + (d.dim || 0); (G.get(k) || G.set(k, []).get(k)).push(d); });
    const R = []; G.forEach((v) => { if (v.length > 1) { v.sort((a, b) => b.d - a.d); R.push({ tieni: v[0], via: v.slice(1) }); } }); return R;
  }
  async function render() {
    const o = $("#mon-ov"); if (!o) return; const c = await registra(), L = lg(), conn = navigator.connection || {};
    const spazio = window.Locale && Locale.spazio ? await Locale.spazio().catch(() => null) : null;
    if (PL()) nat = Object.assign(nat || { gg: 1 }, await leggiNativo());
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>📟 Monitor del telefono</b><button class="mini" data-mon-x aria-label="Chiudi">✕</button></div>
      <h3 class="bib-h">Batteria</h3>${c.bat != null ? `<p><b>${c.bat}%</b>${c.car ? " · in carica" : ""}</p>${barre(L, "bat", 100, "%")}` : `<p class="ass-nota">Questo browser non dà il livello della batteria.</p>`}
      <h3 class="bib-h">Memoria</h3><p>${navigator.deviceMemory ? `Il telefono dichiara circa ${navigator.deviceMemory} GB di RAM. ` : ""}${c.heap != null ? `L'app usa ora ${c.heap} MB.` : "L'uso di memoria dell'app non è leggibile in questo browser."}</p>${c.heap != null ? barre(L, "heap", Math.max(...L.map((x) => x.heap || 0), 50), " MB") : ""}
      <h3 class="bib-h">Spazio dell'app</h3><p>${c.uso != null ? `${c.uso} MB usati.` : "Non leggibile."}${spazio && spazio.det ? ` Modelli IA: ${esc(mb((spazio.det.modelli || 0)))}.` : ""}</p>${c.uso != null ? barre(L, "uso", Math.max(...L.map((x) => x.uso || 0), 50), " MB") : ""}
      <h3 class="bib-h">Rete</h3><p>${conn.effectiveType ? esc(conn.effectiveType.toUpperCase()) : "—"}${conn.downlink ? " · circa " + conn.downlink + " Mbps" : ""}${conn.saveData ? " · risparmio dati acceso" : ""}</p>
      <p class="ass-nota">Versione dell'app web: v${esc(window.VERSIONE_APP || "?")} (il guscio Android carica sempre l'ultima da Internet; ${PL() ? "questo APK ha il Monitor nativo" : "questo non è un APK con il Monitor nativo: installa il guscio più recente"}).</p>
      ${PL() ? "" : `<h3 class="bib-h">Temperatura</h3><p class="ass-nota">Un'app web non può leggere la temperatura del telefono: nell'app Android sì. Per cambiare le soglie di caldo serve invece un'app di sistema (Thermal Guardian).</p>`}
      ${(() => { const c = window.Locale && Locale.memoriaCaricata ? Locale.memoriaCaricata() : null; return c ? `<p class="ass-nota"><b>Modelli IA in memoria adesso:</b> ${c.n.length ? c.n.map(esc).join(", ") + " · circa " + (c.mb / 1024).toLocaleString("it-IT", { maximumFractionDigits: 1 }) + " GB" : "nessuno (i file restano sul telefono, la memoria si libera dopo 10 minuti senza uso)"}.</p>` : ""; })()}
      ${window.PerfLog ? window.PerfLog.html() : ""}
      ${htmlNativo(PL() ? nat : null)}
      <h3 class="bib-h">Pulizia della Biblioteca</h3>${msg ? `<p class="ass-nota">${esc(msg)}</p>` : ""}${dup == null ? `<button class="mini" data-mon-dup>Cerca documenti doppi</button>` : dup.length ? `<p class="ass-nota">${dup.length} documenti compaiono più volte (stesso nome e stessa dimensione). Tengo il più recente di ognuno.</p>${dup.slice(0, 10).map((g) => `<div class="bib-r"><b>${esc(g.tieni.nome)}</b> <small class="ass-nota">${g.via.length} copie in più, circa ${esc(mb(g.via.reduce((s, x) => s + (x.dim || 0), 0)))}</small></div>`).join("")}<button class="mini ass-si" data-mon-pulisci>Togli le copie in più</button>` : `<p class="ass-nota">Nessun documento doppio.</p>`}
      <button class="mini" data-mon-azzera>Cancella la cronologia delle rilevazioni</button></div>`;
  }
  function apri() { let o = $("#mon-ov"); if (!o) { o = document.createElement("div"); o.id = "mon-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Monitor del telefono"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; msg = ""; dup = null; render(); clearInterval(timer); timer = setInterval(() => { if ($("#mon-ov")) render(); else clearInterval(timer); }, 15 * 60 * 1000); }
  function chiudi() { const o = $("#mon-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; clearInterval(timer); return true; }
  document.addEventListener("click", async (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-monitor]")) { apri(); return; }
    if (!b("#mon-ov")) return;
    if (b("[data-mon-x]")) { chiudi(); return; }
    if (b("[data-mon-dup]")) { dup = await trovaDuplicati(); render(); return; }
    if (b("[data-mon-pulisci]")) { let n = 0; for (const g of dup || []) for (const x of g.via) { try { await window.BIBLIO.elimina(x.id); n++; } catch (x2) { /* passa oltre */ } } dup = null; msg = `Tolte ${n} copie in più.`; render(); return; }
    if (b("[data-mon-perm]")) { const P = PL(); if (P) { try { await (b("[data-mon-perm]").dataset.monPerm === "uso" ? P.apriAccessoUso() : P.apriAccessoNotifiche()); } catch (x) { msg = "Non riesco ad aprire le impostazioni di Android."; } } return; }
    if (b("[data-mon-gg]")) { nat = nat || {}; nat.gg = +b("[data-mon-gg]").dataset.monGg; render(); return; }
    if (b("[data-mon-titoli]")) { const P = PL(); if (P) await P.notifTitoli({ on: b("[data-mon-titoli]").checked }); render(); return; }
    if (b("[data-mon-noti-azz]")) { const P = PL(); if (P) await P.notifAzzera(); render(); return; }
    if (b("[data-mon-azzera]")) { localStorage.removeItem(K); msg = "Cronologia cancellata."; render(); }
  });
  window.Monitor = { apri, chiudi, campione, registra, trovaDuplicati, lista: lg };
})();
