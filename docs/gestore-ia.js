/* 🧠 Gestore delle IA sul telefono (v264): una sola schermata in Altro con tutti i modelli che girano sul telefono (web-llm):
   quali sono già scaricati, quanto pesano, quale è in uso, la velocità provata, e i tasti Usa / Prova velocità / Togli.
   Dà un consiglio dai risultati veri delle prove e libera spazio con un tasto (toglie tutti tranne quello in uso, con doppio tocco).
   Usa solo le funzioni di locale.js: niente scaricamenti da soli, i modelli si scaricano solo quando premi «Usa» o «Prova velocità». */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  document.addEventListener("change", (e) => { const t = e.target.closest && e.target.closest("[data-gi-tetto]"); if (t && window.Locale) { window.Locale.impostaTetto(t.value); if (window.Registro) window.Registro.annota("tetto", "Tetto di spazio per i modelli IA: " + (+t.value ? t.value + " GB" : "nessuno")); } });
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
  const tetto = (x) => { const m = /^(?:circa\s+)?([\d.]+)\s+al giorno/.exec(x.lim || ""); return m ? +m[1].replace(".", "") : 0; };
  // v373: suggerimenti automatici in un solo posto (chiavi mancanti, quote, IA lente, modelli spariti)
  function suggerimenti(l, scaricati) {
    const IN = window.IAInternet ? window.IAInternet() : [], S2 = [], coll = IN.filter((x) => x.stato === "chiave");
    if (!coll.length) S2.push("🔑 Nessuna chiave collegata: senza chiavi l'app usa solo le IA sul telefono. Aggiungi almeno OpenRouter e Groq (gratuite).");
    else if (coll.length === 1) S2.push("🔑 Hai una sola IA su Internet (" + coll[0].nome + "): se finisce la quota non c'è ripiego. Aggiungine un'altra gratuita.");
    coll.forEach((x) => { const q = tetto(x); if (q && x.oggi >= q * 0.8) S2.push("⚠️ " + x.nome + ": " + x.oggi + " richieste su ~" + q + " oggi, quasi finita. L'app passerà alle altre."); });
    let man = []; try { man = JSON.parse(localStorage.getItem("loc_mancanti") || "[]"); } catch (e) { /* ok */ }
    if (man.length) S2.push("📦 Il telefono ha tolto " + man.length + " modello/i: " + man.map((id) => (l.cat.find((c) => c.id === id) || {}).nome || id).join(", ") + ". Riscaricali (non lo faccio da solo).");
    const att = scaricati.filter((x) => l.eAttivo(x.id));
    if (scaricati.length && !att.length) S2.push("📱 Hai modelli scaricati ma nessuno attivo: accendi «Attivo» su quelli da usare.");
    if (!scaricati.length && window.Motore && Object.keys(window.Motore.AREE).some((a) => window.Motore.modo(a) !== "internet")) S2.push("📱 Una zona è su Locale/Senza restrizioni ma non hai modelli scaricati: userà Internet.");
    const B = l.banco(), lenti = scaricati.filter((x) => B[x.id] && B[x.id].primo > 20); if (lenti.length) S2.push("🐢 Lenti sul tuo telefono: " + lenti.map((x) => x.nome).join(", ") + " (prima parola oltre 20 s). Meglio non preferirli.");
    if (!S2.length) return `<p class="ass-nota"><b>✅ Tutto in ordine:</b> ${coll.length} IA su Internet, ${att.length} modelli attivi sul telefono.</p>`;
    return `<div class="ass-area"><div class="ass-area-t"><span>💡 Suggerimenti</span></div>${S2.map((t) => `<p class="ass-nota">${esc(t)}</p>`).join("")}</div>`;
  }
  function render() {
    const o = $("#gi-ov"); if (!o) return; const l = L();
    if (!l) { o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🧠 IA sul telefono</b><button class="mini" data-gi-x aria-label="Chiudi">✕</button></div><p class="ass-vuoto">Il modulo delle IA sul telefono non è caricato.</p></div>`; return; }
    const B = l.banco(), uso = l.scelto(), scaricati = l.cat.filter((x) => S.dentro[x.id]), tot = scaricati.reduce((n, x) => n + x.mb, 0), sp = S.spazio;
    const riga = (x) => { const b = B[x.id], dentro = !!S.dentro[x.id], inUso = uso === x.id && !!S.dentro[x.id], scelto = uso === x.id && !dentro, st = S.m[x.id];
      return `<div class="ass-comp bib-doc"><span><b>${inUso || scelto ? "⭐ " : ""}${esc(x.nome)}</b><small>${dentro ? "✅ nel telefono" : scelto ? "scelto, ancora da scaricare" : "non scaricato"} · ${gb(x.mb)}${b ? ` · provato: ${b.tps.toLocaleString("it-IT")} parole/s, prima parola in ${b.primo.toLocaleString("it-IT")} s` : ""}<br>${esc(x.nota)}${st ? `<br><b>${esc(st)}</b>` : ""}</small></span>
        <span class="ass-locb">${dentro ? `<button class="mini${l.eAttivo(x.id) ? " on" : ""}" data-gi-att="${esc(x.id)}" aria-pressed="${l.eAttivo(x.id)}">${l.eAttivo(x.id) ? "✅ Attivo" : "Non attivo"}</button>${l.eAttivo(x.id) ? `<button class="mini${uso === x.id ? " on" : ""}" data-gi-pref="${esc(x.id)}">${uso === x.id ? "⭐ Preferito" : "☆ Preferito"}</button>` : ""}${l.versNuova(x.id) ? `<button class="mini on" data-gi-agg="${esc(x.id)}">⬆️ Aggiorna</button>` : ""}` : `<button class="mini on" data-gi-usa="${esc(x.id)}">⬇️ Scarica</button>`}<button class="mini" data-gi-vel="${esc(x.id)}">⏱️ Prova</button>${dentro ? `<button class="mini" data-gi-via="${esc(x.id)}">${S.conferma === x.id ? "Sicuro? Tocca ancora" : "🗑️ Togli"}</button>` : ""}</span></div>`; };
    o.innerHTML = `<div class="sk-box"><div class="sk-top"><b>🧠 IA sul telefono</b><button class="mini" data-gi-x aria-label="Chiudi">✕</button></div>
      <div class="ass-area"><div class="ass-area-t"><span>🧭 Dove si cambia cosa</span></div>
        <p class="ass-nota"><b>1. Modalità</b> (Internet · Locale · Senza restrizioni): col tasto in alto per la schermata in cui sei, oppure qui sotto per tutta l'app. <b>La scelta di una schermata vale per quella schermata; se non l'hai fatta, vale quella generale.</b><br><b>2. Modelli del telefono:</b> si attivano qui sotto (✅ Attivo); l'app li usa tutti, scegliendo per compito.<br><b>3. Chiavi e ordine delle IA online:</b> nel pannello Chiavi (tasto sotto).<br><b>4. 🔒 Modalità riservata:</b> qui sotto; forza «Locale» in tutta l'app.<br>Non esistono altri punti per le stesse cose: un cambio qui aggiorna subito tutto il resto.</p>
        <div class="ass-az" style="flex-wrap:wrap"><button class="mini" data-gi-vai="chiavi">🔑 Chiavi e ordine</button><button class="mini" data-gi-vai="modo">🔀 Modalità di questa schermata</button><button class="mini" data-gi-vai="modelli">📱 Modelli</button></div>
        <label class="ass-chk"><input type="checkbox" data-ass-riservato${localStorage.getItem("ass_riservato") === "true" ? " checked" : ""}> 🔒 <b>Modalità riservata</b>: nella chat delle pratiche risponde solo il telefono, niente esce su internet.</label>
        ${l.staffetta ? `<label class="ass-chk"><input type="checkbox" data-ass-staff${l.staffetta.attiva() ? " checked" : ""}> 🔁 <b>Staffetta tra i modelli</b>: ogni domanda va al modello più adatto, uno per volta.</label>` : ""}
      </div>
      <div class="ass-area"><div class="ass-area-t"><span>🔀 Come l'app sceglie</span></div>
        <p class="ass-nota">Tieni scaricati quanti modelli vuoi e <b>attivali</b>: l'app li usa TUTTI, scegliendo per ogni richiesta quello adatto (casi difficili, scrittura, conti, risposte rapide) e passando al successivo se uno non risponde. Il ⭐ <b>Preferito</b> serve per tutto il resto. I modelli «🔓 senza filtri» si usano solo in modalità Senza restrizioni.</p>
        <p class="ass-nota">Modalità: 🌐 Internet (chiavi API) · 📱 Locale · 🔓 Senza restrizioni. La scegli col tasto in alto, per ogni area (chat, Notizie, Cerca…); qui la imposti per tutta l'app:</p>
        <div class="hm-es" style="justify-content:center">${(window.Motore ? window.Motore.MODI : []).map(([id, ic, nome]) => `<button class="chip${window.Motore.cfg().def === id ? " on" : ""}" data-gi-modo="${id}">${ic} ${esc(nome)}</button>`).join("")}</div>
        <p class="ass-nota"><small>Attivi ora: 📱 ${scaricati.filter((x) => !x.sf && l.eAttivo(x.id)).length} locali · 🔓 ${scaricati.filter((x) => x.sf && l.eAttivo(x.id)).length} senza filtri. I lavori automatici (studio, avvisi) restano sempre su Internet con verifica sul web.</small></p></div>
      <p class="ass-nota">Qui gestisci le IA che girano dentro il telefono: funzionano anche senza internet e senza limiti di richieste. Si scaricano solo quando lo chiedi (consiglio il Wi-Fi: pesano GB).</p>
      <p class="ass-nota">${l.webgpu() ? "✅ Questo telefono può farle girare." : "⚠️ Questo browser non supporta ancora la scheda grafica per le IA: i modelli grandi non partono."}
        ${S.bat ? ` Batteria ${S.bat.livello}%${S.bat.carica ? " (in carica)" : ""}.` : ""}${sp && sp.quota ? ` L'app occupa ${(sp.usato / 1073741824).toLocaleString("it-IT", { maximumFractionDigits: 1 })} GB su ${Math.round(sp.quota / 1073741824)} GB disponibili${sp.fisso ? ", dati protetti" : ""}.` : ""}</p>
      ${sp && sp.det ? `<p class="ass-nota">📦 <b>Dove va lo spazio:</b> ${[["indexedDB", "documenti, pratiche e Biblioteca"], ["caches", "mappe, voci e file dell'app"], ["serviceWorkerRegistrations", "motore dell'app"], ["fileSystem", "modelli e voci"]].filter(([k]) => sp.det[k] > 1048576).map(([k, n]) => `${n}: ${(sp.det[k] / 1048576).toLocaleString("it-IT", { maximumFractionDigits: 0 })} MB`).join(" · ") || "poco, meno di 1 MB per voce"}</p>` : ""}
      <label class="ass-campo"><small>💾 Spazio massimo per i modelli IA sul telefono</small><select class="ass-in" data-gi-tetto aria-label="Spazio massimo per i modelli IA">${[[0, "Nessun tetto"], [4, "4 GB"], [8, "8 GB"], [12, "12 GB"], [20, "20 GB"], [40, "40 GB"]].map(([g, n]) => `<option value="${g}"${(l.tetto ? l.tetto() : 0) === g ? " selected" : ""}>${n}</option>`).join("")}</select><small class="ass-nota">Se un modello nuovo farebbe superare il tetto, non lo scarico e ti dico cosa togliere.</small></label>
      ${window.VocePiper && window.VocePiper.installata() ? `<div class="ass-az"><button class="mini" data-gi-piperrim>Rimuovi la voce migliore (libera ~60 MB)</button></div>` : ""}
      <label class="ass-chk"><input type="checkbox" data-gi-scheda${localStorage.getItem("ass_scheda") === "1" ? " checked" : ""}> Risposte a scheda fissa (breve · norma · rischi · prossimo passo · non verificato) nella chat con le IA gratuite</label>
      ${window.NativoApk && window.NativoApk.nativo ? `<div class="ass-az" style="flex-direction:column;align-items:stretch"><small class="ass-nota">📲 App Android: versione nativa <b>${esc(localStorage.getItem("apk_mio") || "?")}</b>${localStorage.getItem("apk_ult") ? ` · ultima pubblicata <b>${esc(localStorage.getItem("apk_ult"))}</b>` : ""}. Le novità dell'app arrivano da sole; l'APK nuovo serve solo per le parti native.</small><div class="ass-az"><button class="mini on" data-gi-apk>🔄 Controlla se c'è un nuovo APK</button>${window.NativoApk.nuovoApk() ? `<button class="mini" data-gi-apkscarica>⬇️ Scarica il guscio ${esc(String(window.NativoApk.nuovoApk().n))}</button>` : ""}</div></div>` : ""}
      ${window.VocePiper && window.VocePiper.supportato() ? `<div class="ass-az"><button class="mini${window.VocePiper.installata() ? "" : " on"}" data-gi-piper>${S.pdl ? esc(S.pdl) : window.VocePiper.installata() ? "🔊 Voce migliore (Piper): installata ✓" : "🔊 Scarica la voce migliore per la lettura (~60 MB)"}</button></div>` : ""}
      ${sp && !sp.fisso ? `<div class="ass-az"><button class="mini" data-gi-tieni>🛡️ Proteggi i dati dell'app dalla pulizia automatica</button></div>` : ""}
      ${suggerimenti(l, scaricati)}
      <p class="ass-nota"><b>💡 ${esc(consiglio())}</b></p>
      ${(() => { const loc = l.cat.filter((x) => !x.sf), lib = l.cat.filter((x) => x.sf), IN = window.IAInternet ? window.IAInternet() : [];
        const sez = (t, n, h) => `<div class="ass-area-t" style="margin-top:var(--sp3,13px)"><span>${t}</span><small>${n}</small></div>${h}`;
        return sez("📱 Locali", `${loc.filter((x) => S.dentro[x.id]).length} scaricati · ${loc.filter((x) => S.dentro[x.id] && l.eAttivo(x.id)).length} attivi`, loc.map(riga).join(""))
          + sez("🔓 Senza restrizioni", `${lib.filter((x) => S.dentro[x.id]).length} scaricati · ${lib.filter((x) => S.dentro[x.id] && l.eAttivo(x.id)).length} attivi`, lib.map(riga).join(""))
          + sez("🌐 Internet con chiavi API", `${IN.filter((x) => x.on).length} attive su ${IN.length}`, IN.map((x) => { const q = tetto(x), pc = q ? Math.min(100, Math.round(100 * x.oggi / q)) : null, es = (window.IAStato ? window.IAStato().esiti : {})[x.id],
              st = x.stato === "saldo" ? "⚠️ Saldo insufficiente (riprova domani)" : x.stato === "chiave" ? (pc != null && pc >= 90 ? "⚠️ Attiva · quasi finita" : "✅ Attiva") : x.stato === "libera" ? "✅ Attiva senza chiave" : x.stato === "pronta" ? "✅ Pronta" : "❌ Manca la chiave",
              bt = x.stato === "assente" ? (x.id === "cloudflare" ? "＋ Imposta" : "＋ Aggiungi chiave") : x.stato === "libera" ? "🔑 Chiave facoltativa" : x.id === "cloudflare" ? "⚙️ Ponte" : "🔑 Chiave";
            return `<div class="ass-comp bib-doc"><span><b>${x.ic} ${esc(x.nome)}</b><small>${st}${x.stato !== "assente" ? ` · oggi ${x.oggi}${q ? " su ~" + q : ""} richieste` : ""}${x.lim ? "<br>" + esc(x.lim) : ""}</small>${x.stato !== "assente" && pc != null ? `<i class="gi-barra"><b style="width:${pc}%"></b></i>` : ""}${es ? `<small>Ultima prova: ${es}</small>` : ""}</span><span class="ass-locb"><button class="mini" data-gi-chiavi="${esc(x.id)}">${bt}</button></span></div>`; }).join("") +
            `<div class="ass-az"><button class="mini on" data-gi-provatutte>🧪 Prova tutte le IA</button><button class="mini" data-gi-chiavi>🔑 Tutte le chiavi</button></div>${window.IAStato && window.IAStato().riepilogo ? `<p class="ass-nota"><small>${window.IAStato().riepilogo}</small></p>` : ""}<p class="ass-nota"><small>Il pallino colorato accanto al nome è solo il colore di riconoscimento di quell'IA, non lo stato: lo stato è la scritta (✅ Attiva, ❌ Manca la chiave). Nomi, ordine e stati sono gli stessi del pannello delle chiavi nello Studio.</small></p><p class="ass-nota"><small>Ordine d'uso: quando aspetti tu parte OpenRouter, poi le altre gratuite in ordine, Gemini per ultima; nei lavori automatici OpenRouter resta per ultima per tenerti le richieste. Se una non risponde l'app passa alla successiva da sola.</small></p>`)
          + sez("🎛️ Dove uso cosa", "per area", (window.Motore ? Object.entries(window.Motore.AREE).filter(([a]) => a !== "chat").map(([a, nome]) => `<div class="ass-comp bib-doc"><span><b>${esc(nome)}</b></span><span class="hm-es" style="margin:0">${window.Motore.MODI.map(([id, ic]) => `<button class="chip${window.Motore.modo(a) === id ? " on" : ""}" data-gi-area="${a}:${id}" aria-label="${esc(nome)}: ${esc(id)}">${ic}</button>`).join("")}</span></div>`).join("") + `<div class="ass-comp bib-doc"><span><b>Chat coi tecnici</b><small>segue la scelta di «Studio e chat»</small></span></div>` : "")); })()}
      <p class="ass-nota">${scaricati.length ? `Nel telefono: ${scaricati.length} model${scaricati.length === 1 ? "lo" : "li"}, circa ${gb(tot)}.` : "Nessun modello grande scaricato."}</p>
      <label class="ass-chk"><input type="checkbox" id="gi-staff"${l.staffetta.attiva() ? " checked" : ""}> Staffetta: un modello per mestiere, solo tra quelli già scaricati</label>
      <div class="ass-az">${scaricati.filter((x) => x.id !== uso).length ? `<button class="mini" data-gi-libera>${S.conferma === "tutti" ? "Sicuro? Tocca ancora" : "🧹 Libera spazio: togli tutti tranne quello in uso"}</button>` : ""}<button class="mini" data-gi-ric>🔄 Aggiorna</button></div>
      ${S.msg ? `<p class="ass-nota">${esc(S.msg)}</p>` : ""}</div>`;
  }
  async function apri() { let o = $("#gi-ov"); if (!o) { o = document.createElement("div"); o.id = "gi-ov"; o.className = "sk-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "IA sul telefono"); document.body.appendChild(o); } document.body.style.overflow = "hidden"; S.msg = ""; S.conferma = ""; render(); await leggi(); render(); }
  document.addEventListener("ia-cambiata", () => { if ($("#gi-ov")) setTimeout(() => { try { render(); } catch (e) { /* ok */ } }, 50); });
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
    if (b("[data-gi-chiavi]")) { const id = b("[data-gi-chiavi]").dataset.giChiavi; chiudi(); if (window.vaiTab) window.vaiTab("studio"); if (id && window.IAVaiAChiave) window.IAVaiAChiave(id); else if (window.apriIAStudio) window.apriIAStudio(); return; }
    if (b("[data-gi-provatutte]")) { chiudi(); if (window.vaiTab) window.vaiTab("studio"); if (window.apriIAStudio) window.apriIAStudio(); setTimeout(() => { const t = document.querySelector("[data-ass-provatutte]"); if (t) t.click(); }, 700); return; }
    if (b("[data-gi-tieni]")) { S.msg = "Controllo…"; render(); const ok = await l.tieni(), apk = !!(window.NativoApk && window.NativoApk.nativo); S.msg = ok ? (apk ? "Protetti: nell'app Android i dati stanno nella memoria privata dell'app e Android non li cancella da solo (si perdono solo se disinstalli l'app o cancelli i dati da Impostazioni). Ogni tanto fai la copia di sicurezza." : "Dati protetti: il browser non li cancella da solo.") : "Il telefono non ha concesso la protezione: succede se l'app non è installata sulla schermata Home. Nessun danno: fai ogni tanto la copia di sicurezza (.zip)."; await leggi(); render(); return; }
    const vai = b("[data-gi-vai]"); if (vai) { const w = vai.dataset.giVai; if (w === "chiavi") { chiudi(); if (window.vaiTab) window.vaiTab("studio"); if (window.apriIAStudio) window.apriIAStudio(); } else if (w === "modo") { chiudi(); if (window.Motore) window.Motore.apriScelta(); } else { const m = $("#gi-ov [data-gi-att]") || $("#gi-ov [data-gi-pref]"); if (m && m.scrollIntoView) m.scrollIntoView({ block: "center" }); } return; }
    const at = b("[data-gi-att]"); if (at) { const id = at.dataset.giAtt; l.attiva(id, !l.eAttivo(id)); render(); return; }
    const pf = b("[data-gi-pref]"); if (pf) { await l.scegli(pf.dataset.giPref); localStorage.setItem("loc_grande", "1"); render(); return; }
    const ar = b("[data-gi-area]"); if (ar && window.Motore) { const [a, m] = ar.dataset.giArea.split(":"); window.Motore.imposta(a, m); render(); return; }
    const mo = b("[data-gi-modo]"); if (mo && window.Motore) { window.Motore.imposta("def", mo.dataset.giModo); render(); return; }
    const ag = b("[data-gi-agg]"); if (ag) { const id = ag.dataset.giAgg; if (window.Popup && !(await window.Popup.conferma({ titolo: "Aggiornare il modello?", testo: "Scarico la versione nuova e tolgo la vecchia. Meglio con il Wi-Fi.", ok: "Aggiorna" }))) return; try { await l.elimina(id); } catch (x) { /* si riscarica comunque */ } localStorage.setItem("loc_ver_" + id, "0"); await leggi(); render(); const bt = document.querySelector('[data-gi-usa="' + id + '"]'); if (bt) bt.click(); return; }
    const u = b("[data-gi-usa]"); if (u) {
      const id = u.dataset.giUsa, x = l.cat.find((y) => y.id === id);
      if (x && !S.dentro[id] && window.Popup) {
        // v353: scaricare GB va confermato, con peso, tipo di rete e spazio libero
        const c = navigator.connection || {}, wifi = c.type ? c.type === "wifi" : (c.effectiveType ? null : null), sp = S.spazio, libero = sp && sp.quota ? (sp.quota - sp.usato) / 1048576 : null;
        const avv = [wifi === false || c.saveData ? "⚠️ Non sei sul Wi-Fi: userai i dati del telefono." : wifi ? "Sei sul Wi-Fi." : "Meglio con il Wi-Fi.", libero != null ? (libero < x.mb * 1.2 ? `⚠️ Spazio libero stimato ${Math.round(libero)} MB: potrebbe non bastare.` : `Spazio libero stimato: ${gb(libero)}.`) : "", S.bat && !S.bat.carica && S.bat.livello < 30 ? `⚠️ Batteria al ${S.bat.livello}%: collega il caricatore.` : ""].filter(Boolean).join("\n");
        if (!(await window.Popup.conferma({ icona: "⬇️", titolo: `Scaricare ${x.nome}?`, testo: `Pesa circa ${gb(x.mb)}. Resta nel telefono e funziona anche senza rete.\n${avv}`, ok: "Scarica e usa" }))) return;
      }
      try { await l.controllaTetto(id); await l.scegli(id); localStorage.setItem("loc_grande", "1"); S.m[id] = S.dentro[id] ? "Metto in uso…" : "Scarico il modello (può volerci qualche minuto)…"; render();
        const t = setInterval(render, 1500);
        try { await l.prepara("grande", (st) => { S.m[id] = st; }); l.attiva(id, true); l.segnaVersione(id); S.m[id] = "✅ Scaricato e attivo"; nota(`IA sul telefono: scaricato e attivo ${x ? x.nome : id}`); } finally { clearInterval(t); }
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
