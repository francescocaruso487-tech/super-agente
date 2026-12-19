/* 🔔 Centro notifiche (v347, scelte di Francesco 13/12). Un solo punto per i tre canali:
   • Notifiche dell'app (sul telefono): scadenze e agenda, e gli avvisi dell'app quando ntfy è spento;
   • Telegram: urgenti dell'ufficio H24, soluzioni notturne e UN riepilogo mattutino con le notizie del giorno (dal Worker);
   • ntfy: spento di serie, riattivabile come riserva (qui per gli avvisi dell'app; per i bot delle notizie con la variabile NTFY_ATTIVO=1 su GitHub).
   Orari silenziosi (di serie 22-7): niente suono; Telegram arriva muto, le notifiche locali slittano alle 7. Chiave `notif_cfg`, diario `notif_log`. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const K = "notif_cfg", L = "notif_log";
  const esc = (x) => String(x == null ? "" : x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const DEF = () => ({ ntfy: false, tg: true, locali: true, notizie: true, sil: true, da: 22, a: 7 });
  const cfg = () => { try { return Object.assign(DEF(), JSON.parse(localStorage.getItem(K) || "{}")); } catch (e) { return DEF(); } };
  const salva = (c) => { try { localStorage.setItem(K, JSON.stringify(c)); } catch (e) { /* pieno */ } };
  const log = () => { try { return JSON.parse(localStorage.getItem(L) || "[]"); } catch (e) { return []; } };
  const scrivi = (tipo, canale, titolo) => { const l = log(); l.unshift({ t: Date.now(), tipo, canale, titolo: String(titolo || "").slice(0, 80) }); try { localStorage.setItem(L, JSON.stringify(l.slice(0, 60))); } catch (e) { /* pieno */ } };
  const inSilenzio = (d) => { const c = cfg(); if (!c.sil) return false; const h = (d || new Date()).getHours(); return c.da > c.a ? h >= c.da || h < c.a : h >= c.da && h < c.a; };
  // se un orario cade nel silenzio lo sposta alle `a` del mattino
  function fuoriSilenzio(d) { if (!inSilenzio(d)) return d; const c = cfg(), x = new Date(d); if (x.getHours() >= c.da && c.da > c.a) x.setDate(x.getDate() + 1); x.setHours(c.a, 0, 0, 0); return x; }
  const plugin = () => (window.NativoApk && NativoApk.nativo && NativoApk.disponibile && NativoApk.disponibile("LocalNotifications") ? NativoApk.plugin("LocalNotifications") : null);
  async function locale(tipo, titolo, righe) {
    const c = cfg(); scrivi(tipo, "locale", titolo); if (!c.locali) return false;
    const corpo = (righe || []).filter(Boolean).join(" · ").slice(0, 160), quando = fuoriSilenzio(new Date(Date.now() + 1500));
    try {
      const LN = plugin();
      if (LN) { let pm = await LN.checkPermissions(); if (pm.display !== "granted") pm = await LN.requestPermissions(); if (pm.display !== "granted") return false; await LN.schedule({ notifications: [{ id: 5000 + Math.floor(Math.random() * 4000), title: String(titolo).slice(0, 80), body: corpo, schedule: { at: quando, allowWhileIdle: true } }] }); return true; }
      if (inSilenzio()) return false;
      if ("Notification" in window && Notification.permission === "granted") { new Notification(String(titolo).slice(0, 80), { body: corpo }); return true; }
    } catch (e) { /* resta nel diario */ }
    return false;
  }
  const perH24 = () => { const c = cfg(); return { silenzio: c.sil ? [c.da, c.a] : [], notizie: c.notizie, tg: c.tg }; };
  let st = { tg: null, msg: "", ntfyTopic: null };
  async function stati() {
    try { const x = await fetch("data/catasto/config.json").then((r) => r.json()); st.ntfyTopic = x.topic_avvisi || ""; } catch (e) { st.ntfyTopic = ""; }
    st.tg = null; try { if (window.h24Chiama) { const r = await window.h24Chiama("risultati"); st.tg = r.tg || { collegato: false }; } } catch (e) { st.tg = "errore:" + String((e && e.message) || e).slice(0, 80); }
  }
  const punto = (ok) => `<span style="color:${ok ? "var(--ok,#1f9d6b)" : "var(--mute,#888)"}">●</span>`;
  async function render() {
    const o = $("#nt-ov"); if (!o) return; const c = cfg(), LN = plugin(), l = log().slice(0, 8);
    const tg = st.tg, tgOk = tg && typeof tg === "object" && tg.collegato;
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>Centro notifiche</b><button class="mini" data-nt-x aria-label="Chiudi">✕</button></div>
      ${st.msg ? `<p class="ass-nota">${esc(st.msg)}</p>` : ""}
      <h3 class="bib-h">${punto(c.locali)} Notifiche dell'app</h3><p class="ass-nota">Scadenze e agenda (un'ora prima se c'è l'ora), e gli avvisi dell'app. ${LN ? "Sul telefono (app Android)." : "In questo browser servono i permessi di notifica; nell'app Android funzionano anche a app chiusa."}</p>
      <label class="ass-chk"><input type="checkbox" data-nt-loc${c.locali ? " checked" : ""}> Attive</label> <button class="mini" data-nt-prova="loc">Prova invio</button>
      <h3 class="bib-h">${punto(tgOk && c.tg)} Telegram</h3><p class="ass-nota">${tgOk ? "Collegato." : tg === null ? "Controllo…" : typeof tg === "string" ? "Non raggiungibile: " + esc(tg.slice(7)) : "Non collegato: si fa da «Telegram» nell'ufficio H24."} Urgenti dell'ufficio H24, soluzioni notturne e UN riepilogo ogni mattina con scadenze e notizie del giorno.</p>
      <label class="ass-chk"><input type="checkbox" data-nt-tg${c.tg ? " checked" : ""}> Attivo</label> <label class="ass-chk"><input type="checkbox" data-nt-not${c.notizie ? " checked" : ""}> Notizie nel riepilogo del mattino</label> <button class="mini" data-nt-prova="tg">Prova invio</button>
      <h3 class="bib-h">${punto(c.ntfy)} ntfy (riserva)</h3><p class="ass-nota">Spento di serie, per evitare doppioni. Se lo accendi qui, gli avvisi dell'app e dell'ufficio H24 arrivano anche su ntfy. ${st.ntfyTopic ? "Canale Studio collegato." : "Canale Studio non configurato."} I bot di notizie su GitHub restano spenti finché non imposti la variabile NTFY_ATTIVO = 1.</p>
      <label class="ass-chk"><input type="checkbox" data-nt-ntfy${c.ntfy ? " checked" : ""}> Riattiva ntfy per l'app e l'ufficio</label> <button class="mini" data-nt-prova="ntfy">Prova invio</button>
      <h3 class="bib-h">Orari silenziosi</h3><label class="ass-chk"><input type="checkbox" data-nt-sil${c.sil ? " checked" : ""}> Dalle <select data-nt-da>${[20, 21, 22, 23].map((h) => `<option${c.da === h ? " selected" : ""}>${h}</option>`).join("")}</select> alle <select data-nt-a>${[6, 7, 8, 9].map((h) => `<option${c.a === h ? " selected" : ""}>${h}</option>`).join("")}</select>: Telegram arriva senza suono, le notifiche dell'app aspettano il mattino.</label>
      <h3 class="bib-h">Chi manda cosa</h3><div class="ass-nota">Scadenza o agenda → notifica dell'app<br>Urgente / H24 → Telegram (e app aperta)<br>Notizie → riepilogo Telegram delle 8-11<br>Errori tecnici → diario errori, nessuna notifica<br>Stesso evento = un solo canale</div>
      ${l.length ? `<h3 class="bib-h">Ultimi avvisi</h3>${l.map((x) => `<div class="bib-r"><b>${esc(x.titolo)}</b> <small class="ass-nota">${esc(x.canale)} · ${new Date(x.t).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small></div>`).join("")}` : ""}
      <button class="mini" data-nt-rip>Ripristina le regole</button></div>`;
  }
  async function apri() { let o = $("#nt-ov"); if (!o) { o = document.createElement("div"); o.id = "nt-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Centro notifiche"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; st.msg = ""; render(); await stati(); render(); }
  function chiudi() { const o = $("#nt-ov"); if (!o) return false; o.remove(); document.body.style.overflow = ""; return true; }
  async function prova(k) {
    st.msg = "Invio di prova…"; render();
    try {
      if (k === "loc") { const ok = await locale("prova", "🔔 Prova Super Agente", ["Se vedi questa notifica, i canali dell'app funzionano."]); st.msg = ok ? "Notifica dell'app inviata." : "Non partita: controlla il permesso di notifica o gli orari silenziosi."; }
      else if (k === "tg") { await window.h24Chiama("tgprova", {}); scrivi("prova", "telegram", "Prova Telegram"); st.msg = "Messaggio di prova mandato su Telegram."; }
      else { if (!st.ntfyTopic) throw new Error("canale Studio non configurato"); const r = await fetch("https://ntfy.sh/", { method: "POST", body: JSON.stringify({ topic: st.ntfyTopic, title: "🔔 Prova Super Agente", message: "Prova del canale ntfy (riserva).", priority: 3 }) }); if (!r.ok) throw new Error("ntfy ha risposto " + r.status); scrivi("prova", "ntfy", "Prova ntfy"); st.msg = "Messaggio di prova mandato su ntfy."; }
    } catch (e) { st.msg = "Prova non riuscita: " + (window.Italiano ? Italiano.traduci(String((e && e.message) || e)) : String((e && e.message) || e)).slice(0, 120); }
    render();
  }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-notifiche]")) { apri(); return; }
    if (!b("#nt-ov")) return;
    if (b("[data-nt-x]")) { chiudi(); return; }
    if (b("[data-nt-prova]")) { prova(b("[data-nt-prova]").dataset.ntProva); return; }
    if (b("[data-nt-rip]")) { localStorage.removeItem(K); st.msg = "Regole ripristinate."; render(); if (window.h24Sync) window.h24Sync(); }
  });
  document.addEventListener("change", (e) => {
    const t = e.target; if (!t.closest || !t.closest("#nt-ov")) return; const c = cfg(), d = t.dataset;
    if ("ntLoc" in d) c.locali = t.checked; else if ("ntTg" in d) c.tg = t.checked; else if ("ntNot" in d) c.notizie = t.checked; else if ("ntNtfy" in d) c.ntfy = t.checked; else if ("ntSil" in d) c.sil = t.checked; else if ("ntDa" in d) c.da = +t.value; else if ("ntA" in d) c.a = +t.value; else return;
    salva(c); render(); if (window.h24Sync) window.h24Sync();
  });
  window.Notifiche = { cfg, salva, locale, inSilenzio, fuoriSilenzio, perH24, apri, chiudi, log };
})();
