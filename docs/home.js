// 🏠 v229 HOME con riquadri (idea «centro di comando» delle proposte ChatGPT, scelta da Francesco l'11/12).
// Prima schermata dell'app: barra «chiedi o comanda», giornata, pratiche urgenti, scadenze, notizie del giorno,
// stato delle IA e scorciatoie. Tutto calcolato sul telefono, SENZA IA (nessuna richiesta consumata ad aprire la Home).
// Ordine automatico (ora del giorno + urgenza) oppure scelto da lui con «Personalizza» (localStorage home_w).
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const leggi = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const NOMI = { comando: "🎛️ Centro di comando", polso: "📊 Il polso dello studio", bot: "🤖 Stato dei bot", approvazioni: "✅ Da approvare", barra: "💬 Chiedi o comanda", giornata: "📅 La giornata", urgenti: "⚠️ Pratiche da seguire", scadenze: "⏰ Scadenze", notizie: "📰 Notizie di oggi", ia: "🧠 Intelligenze artificiali", sistema: "🩺 Salute dell'app", scorciatoie: "✨ Scorciatoie", funzioni: "📌 Le tue funzioni", suggerite: "💡 Suggerite per te", casa: "🏠 Casa e famiglia", attivita: "🤖 Cosa fanno le IA", pila: "✨ Pila intelligente" };
  const TUTTI = Object.keys(NOMI);
  let pers = false; // pannello «Personalizza» aperto
  let RIS = null; // risposta ai comandi a frase libera, mostrata sotto la barra
  const SC_BASE = [["novita", "📰", "Notizie"], ["studio", "🏢", "Studio"], ["mappa", "🗺️", "Mappa"], ["calcoli", "🧮", "Calcoli"], ["verifiche", "🔎", "Verifiche"], ["archivio", "🔍", "Cerca"], ["biblioteca", "📚", "Biblioteca"], ["scanner", "📷", "Scanner"], ["altro", "🧰", "Altro"], ["home-ia", "🧠", "IA"]];
  const scTutte = () => SC_BASE; let scModo = false;
  const scScelte = () => { try { const v = JSON.parse(localStorage.getItem("home_sc") || "null"); if (Array.isArray(v) && v.length) return [...new Set(v)]; } catch (e) { /* predefinito */ } return SC_BASE.map((x) => x[0]); };
  let bozzaBarra = ""; // quello che sta scrivendo nella barra: resta anche se la Home si ridisegna (regola: il suo testo non si tocca)

  const studio = () => { try { return window.homeStudio ? window.homeStudio() : null; } catch (e) { return null; } };
  const notizie = () => { try { return (typeof state !== "undefined" && state.news) || []; } catch (e) { return []; } };
  const dataIt = (d) => { const [a, m, g] = String(d).split("-"); return g ? `${+g}/${+m}` : d; };

  // 🧭 comandi riconosciuti senza IA; il resto va al tecnico giusto (window.chiediAlVolo)
  function esegui(q) {
    q = String(q || "").trim(); if (!q) return;
    RIS = null; const l = q.toLowerCase();
    let m;
    // v272: ricerca universale (pratiche + Biblioteca + notizie, senza IA)
    if ((m = l.match(/^(cerca|trova|ricerca)\s+(ovunque|dappertutto|dappertutto in app|tutto)\s+(.+)/)) && window.Ricerca) { const qq = q.slice(q.length - m[3].length); window.Ricerca.ovunque(qq).then((r) => { RIS = r; disegna(); }); return "ricerca"; }
    if ((m = l.match(/^(cerca|trova|ricerca)\s+(.+)/))) { window.vaiTab("archivio"); const c = $("#cerca"); if (c) { c.value = q.slice(q.length - m[2].length); c.dispatchEvent(new Event("input", { bubbles: true })); } return "cerca"; }
    if (/^(apri |mostra )?(la )?(mappa|catasto)\b|\bfoglio\s+\d+|\bparticell/.test(l) && window.Mappa) {
      window.Mappa.apri({}); const testo = q.replace(/^(apri |mostra )?(la )?(mappa|catasto)\s*(di|a|in)?\s*/i, "").trim();
      if (testo) setTimeout(() => { const i = $("#mp-q"); if (i) { i.value = testo; i.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); } }, 400);
      return "mappa";
    }
    if (/^(apri |fai )?(i |un )?calcol/.test(l) && window.apriCalcoli) { window.apriCalcoli(); window.vaiTab("studio"); return "calcoli"; }
    if (/^(apri )?(le )?verific|partita iva|\bvies\b|\bappalti\b/.test(l) && window.VERIFICHE) { window.VERIFICHE.apri(); return "verifiche"; }
    if (/^(apri )?(la )?biblioteca\b|^cerca nei (miei )?document/.test(l) && window.BIBLIO) { window.BIBLIO.apri(); return "biblioteca"; }
    if (/^(apri )?(le )?notizie$/.test(l)) { window.vaiTab("novita"); return "notizie"; }
    if (/^(apri )?(lo )?studio$|^(apri )?(le )?pratiche$/.test(l)) { window.vaiTab("studio"); return "studio"; }
    // v249: comandi a voce per i pannelli di Altro e per i profili
    const PAN = [[/profilo\s+(lavoro|cantiere|risparmio)/, null], [/profilo (del cliente|finanziario|investimenti)|profilo investimenti/, "Finanza"], [/umore( delle notizie)?|clima delle notizie/, "Umore"], [/cantiere|magazzino|\bsal\b/, "Cantiere"], [/catalogo|strumenti/, "Catalogo"], [/pianific|bacheca|carico di lavoro/, "Pianifica"], [/registr[oi]/, "RegistriMestiere"], [/regole/, "Regole"], [/approva|da approvare/, "Approvazioni"], [/cassaforte/, "Cassaforte"], [/rapporto( di zona)?/, "Rapporto"], [/mapp[ae] senza internet|zone offline|mappe offline/, "MappeOffline"]];
    if ((m = l.match(/^(apri |vai a |mostra )?(il |la |le |i |lo )?(.+)$/)) && /^(apri|vai|mostra|profilo|metti)/.test(l) && !/pratica/.test(l)) {
      for (const [re, nome] of PAN) { const r = l.match(re); if (!r) continue;
        if (!nome) { if (window.HOME && window.HOME.applicaProfilo) { window.HOME.applicaProfilo(r[1]); return "profilo"; } continue; }
        if (window[nome] && window[nome].apri) { window[nome].apri(); return nome; } }
    }
    // v362: comandi per usare l'app (regole subito; il modello piccolo si collega dopo)
    const az = window.AzioniApp && window.AzioniApp.prova(q); if (az) { if (!az.ok && az.msg && window.Popup) window.Popup.toast(az.msg); return "azione"; }
    // v267: frasi libere (aprire una pratica per nome, aggiungere un compito, domande su scadenze e pratiche ferme): senza IA, i nomi non escono dal telefono
    const ris = window.Comandi && window.Comandi.prova(q);
    if (ris) { RIS = ris; if (ris.apri && window.apriPraticaStudio) { RIS = null; window.vaiTab("studio"); window.apriPraticaStudio(ris.apri); return "pratica"; } disegna(); return "comando"; }
    if (window.chiediAlVolo) { window.chiediAlVolo(q); return "tecnico"; }
    window.vaiTab("studio"); return "studio";
  }

  // v283: collegamenti diretti sotto una pratica: documenti (Faldone) e mappa, se la pratica ha un punto
  const coll = (pid) => `<span class="hm-coll"><button class="mini" data-co="doc" data-pid="${esc(pid)}">Faldone</button>${window.praticaHaPunto && window.praticaHaPunto(pid) ? `<button class="mini" data-co="map" data-pid="${esc(pid)}">Mappa</button>` : ""}</span>`;
  // ---------- riquadri ----------
  const W = {
    bot: () => (window.Polso ? window.Polso.bot() : ""),
    polso: (S) => { setTimeout(() => { if (window.Polso) window.Polso.meteo(); }, 0); return window.Polso ? window.Polso.html(S) : ""; },
    barra: () => `<form class="hm-barra" data-hm-form><input id="hm-q" type="search" enterkeyhint="send" autocomplete="off" placeholder="Chiedi a un tecnico o scrivi un comando"><button type="button" class="hm-vai hm-mic" data-hm-mic aria-label="Parla" title="Parla">🎤</button><button class="hm-vai" aria-label="Invia">➤</button></form>
      <div class="hm-es">${["Serve la CILA per il bagno?", "mappa Caserta via Roma", "cosa scade questa settimana", "quali pratiche sono ferme", "trova ovunque sismica", "calcoli"].map((x) => `<button class="chip" data-hm-es="${esc(x)}">${esc(x)}</button>`).join("")}</div>${RIS ? `<div class="hm-ris"><b>${esc(RIS.titolo)}</b>${(RIS.righe || []).map((r) => r.pid ? `<button class="hm-el" data-hm-p="${esc(r.pid)}"><b>${esc(r.t)}</b></button>` : r.nid ? `<button class="hm-el" data-hm-n="${esc(r.nid)}"><b>${esc(r.t)}</b></button>` : r.bib ? `<button class="hm-el" data-hm-sc="biblioteca"><b>${esc(r.t)}</b></button>` : r.wiki ? `<button class="hm-el" data-hm-sc="wiki"><b>${esc(r.t)}</b></button>` : r.sent ? `<a class="hm-el" href="${esc(r.sent)}" target="_blank" rel="noopener"><b>${esc(r.t)}</b></a>` : `<p class="hm-riga">${r.sez ? "<b>" + esc(r.t) + "</b>" : esc(r.t)}</p>`).join("")}<button class="mini" data-hm-risx>Chiudi</button></div>` : ""}`,
    pila: (S) => { const K = pilaChiavi(); if (!K.length) return `<p class="hm-riga">La pila è vuota: scegli cosa metterci.</p><div class="hm-es"><button class="chip" data-hm-pilascegli>Scegli i riquadri</button></div>`;
      const h = new Date().getHours(), pref = h < 12 ? ["giornata", "scadenze", "notizie"] : h < 18 ? ["urgenti", "scadenze", "giornata"] : ["giornata", "scadenze", "notizie"], ini = Math.max(0, K.indexOf(pref.find((x) => K.includes(x)) || K[0]));
      return `<div class="hm-pila" data-hm-pila data-ini="${ini}">${K.map((k) => `<div class="hm-slide" data-hm-slide="${k}"><h4>${esc(NOMI[k])}</h4>${W[k] ? W[k](S) : ""}</div>`).join("")}</div><div class="hm-dots" data-hm-dots>${K.map((k, i) => `<i${i === ini ? ' class="on"' : ""}></i>`).join("")}</div><div class="hm-es"><button class="chip" data-hm-pilascegli>Cosa c'è nella pila</button><small class="ass-nota">Scorri di lato · all'inizio mostra ciò che serve a quest'ora</small></div>`; },
    attivita: () => { const L = leggi("reg_att", []).slice(-40), g = Date.now() - 864e5, ia = L.filter((x) => x.k === "ia" && x.t > g).length, R = L.slice(-5).reverse();
      const fa = (t) => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? "ora" : m < 60 ? m + " min fa" : m < 1440 ? Math.round(m / 60) + " h fa" : Math.round(m / 1440) + " g fa"; };
      return `<p class="hm-riga"><b>${ia}</b> domande alle IA nelle ultime 24 ore · <b>${L.filter((x) => x.t > g).length}</b> azioni registrate</p>${R.length ? R.map((x) => `<div class="hm-el"><span class="hm-prio p3"></span><b>${esc(x.d || x.k)}</b> <small>${fa(x.t)}</small></div>`).join("") : `<p class="hm-riga">Ancora nessuna attività registrata.</p>`}<div class="hm-es"><button class="chip" data-hm-fn="fn:data-registro">Apri il registro</button></div>`; },
    casa: () => { const Fm = window.Famiglia; if (!Fm) return ""; let v = [], sp = null, d = null; try { d = Fm.dati(); v = Fm.calc.vicine(d).slice(0, 4); sp = Fm.calc.totaleSpese(d.spese || []); } catch (e) { /* senza dati */ }
      return `${v.length ? v.map((x) => { let s = { t: "", k: "vicina" }; try { s = Fm.calc.stato(x); } catch (e) { /* ok */ } return `<button class="hm-el" data-hm-fn="fn:data-famiglia"><span class="hm-prio p${s.k === "scaduta" ? 1 : 2}"></span><b>${esc(x.tipo || "Scadenza")}${x.nome ? " · " + esc(x.nome) : ""}</b> <small>${esc(s.t)}</small></button>`; }).join("") : `<p class="hm-riga">Niente di urgente in casa: nessuna scadenza vicina.</p>`}${sp && sp.tot ? `<p class="hm-riga">Spese di casa: circa <b>${Math.round(sp.mese)} €</b> al mese.</p>` : ""}<div class="hm-es"><button class="chip" data-hm-fn="fn:data-famiglia">Apri Famiglia</button></div>`; },
    funzioni: () => { const F = window.Funzioni; if (!F) return ""; const P = F.pin().map((id) => F.poi(id)).filter(Boolean);
      return `${P.length ? `<div class="hm-fn">${P.map((f) => `<button class="hm-sc" data-hm-fn="${esc(f.id)}"><span>${f.ic || ""}</span>${esc(f.nome)}</button>`).join("")}</div>` : `<p class="hm-riga">Qui metti le funzioni che usi di più, da qualunque area di Altro. Anche tenendo premuta una voce di Altro.</p>`}<div class="hm-es"><button class="chip" data-hm-fnscegli>＋ Scegli funzioni…</button>${P.length ? `<button class="chip" data-hm-fncerca>Cerca una funzione</button>` : ""}</div>`; },
    suggerite: (S) => { const F = window.Funzioni; if (!F) return ""; const L = F.suggerite(S, 4); return L.length ? L.map(({ f, perche }) => `<div class="hm-sug-w"><button class="hm-el hm-sug" data-hm-fn="${esc(f.id)}"><span class="hm-sg-i">${f.ic || ""}</span><span><b>${esc(f.nome)}</b><small>${esc(perche)}</small></span></button><button class="hm-sug-x" data-hm-sugno="${esc(f.id)}" aria-label="Non mi interessa">×</button></div>`).join("") : ""; },
    approvazioni: () => { const n = window.Approvazioni ? window.Approvazioni.conta() : 0; return n ? `<p class="hm-riga">${n} ${n === 1 ? "azione aspetta" : "azioni aspettano"} la tua approvazione.</p><button class="mini on" data-hm-appr>Apri e decidi</button>` : ""; },
    comando: (S) => {
      const h = new Date().getHours(), saluto = h < 13 ? "Buongiorno" : h < 18 ? "Buon pomeriggio" : "Buonasera";
      const oggi = new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
      const L = (typeof state !== "undefined" && state.lette) || null, letta = (id) => !!L && (L.has ? L.has(id) : L[id]);
      const nuove = notizie().filter((n) => !letta(n.id) && n.pubblicata && Date.now() - Date.parse(n.pubblicata) < 864e5).length;
      const appr = window.Approvazioni ? window.Approvazioni.conta() : 0;
      const K = [["Scadute", S ? S.scadute.length : 0, S && S.scadute.length ? "rosso" : "", "studio"], ["Questa settimana", S ? S.settimana.length : 0, "", "studio"], ["Pratiche aperte", S ? S.aperte : 0, "", "studio"], ["Da approvare", appr, appr ? "arancio" : "", "appr"], ["Nuove da oggi", nuove, "", "archivio"], ["Regole attive", (() => { try { return JSON.parse(localStorage.getItem("ass_regole") || "[]").filter((r) => r.attiva).length; } catch (e) { return 0; } })(), "", "altro"]];
      const tutte = S ? [...S.scadute.map((x) => ({ ...x, pass: true })), ...S.settimana] : [], gruppi = [];
      tutte.forEach((x) => { const k = x.pid + "|" + String(x.t).trim().toLowerCase(), g = gruppi.find((y) => y.k === k); if (g) { g.n++; g.date.push(x.d); } else gruppi.push({ ...x, k, n: 1, date: [x.d] }); });
      const prossime = gruppi.slice(0, 3);
      const ia = (window.Locale && window.Locale.pronta && window.Locale.pronta()) ? "IA sul telefono pronta" : "IA online";
      return `<div class="cmd-hero"><div class="cmd-top"><div><div class="cmd-sal">${saluto}, Francesco</div><div class="cmd-data">${esc(oggi)}</div></div><span class="cmd-ia">${esc(ia)}</span></div>
        <div class="cmd-kpi">${K.map(([t, n, c, to]) => `<button class="cmd-k ${c}" ${to === "appr" ? "data-hm-appr" : `data-hm-tab="${to}"`}><b>${n}</b><span>${t}</span></button>`).join("")}</div>
        <div class="cmd-adesso"><b>Adesso${gruppi.length > 3 ? ` · altre ${gruppi.length - 3}` : ""}</b>${prossime.length ? prossime.map((c) => `<div class="cmd-riga"><button class="cmd-el${c.pass ? " pass" : ""}" data-hm-p="${esc(c.pid)}"><span>${esc(dataIt(c.d))}${c.h ? " " + esc(c.h) : ""}</span>${esc(String(c.t).slice(0, 60))}${c.n > 1 ? `<em>×${c.n}</em>` : ""}</button><button class="cmd-q" data-hm-fatto="${esc(c.pid)}" data-hm-t="${esc(c.t)}" aria-label="Fatto">✓</button><button class="cmd-q" data-hm-rinv="${esc(c.pid)}" data-hm-t="${esc(c.t)}" aria-label="Rinvia a domani">⏭</button></div>`).join("") : `<p>Niente di urgente: nessuna scadenza nei prossimi giorni.</p>`}</div>
        <div class="cmd-az">${[["chiedi", "Chiedi", "💬"], ["scanner", "Scanner", "📷"], ["mappa", "Mappa", "🗺️"], ["calcoli", "Calcoli", "🧮"]].map(([k, n, e]) => k === "chiedi" ? `<button class="cmd-a" data-hm-es=""><span>${e}</span>${n}</button>` : `<button class="cmd-a" data-hm-sc="${k}"><span>${e}</span>${n}</button>`).join("")}</div></div>`;
    },
    giornata: (S) => {
      const h = new Date().getHours(), saluto = h < 13 ? "Buongiorno" : h < 18 ? "Buon pomeriggio" : "Buonasera";
      const oggi = new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
      const L = (typeof state !== "undefined" && state.lette) || null, letta = (id) => !!L && (L.has ? L.has(id) : L[id]);
      const nuove = notizie().filter((n) => !letta(n.id) && Date.now() - Date.parse(n.pubblicata || n.visto) < 864e5).length;
      const r = S ? [`${S.aperte} pratiche aperte`, S.scadute.length ? `${S.scadute.length} scadenze passate` : "", S.settimana.length ? `${S.settimana.length} cose questa settimana` : "", S.attesa ? `${S.attesa} in attesa del cliente` : ""] : [];
      return `<p class="hm-saluto">${saluto}, Francesco</p><p class="hm-data">${esc(oggi)}</p><p class="hm-riga">${esc([...r, nuove ? `${nuove} notizie nuove` : ""].filter(Boolean).join(" · ") || "Niente di urgente oggi")}</p>`;
    },
    urgenti: (S) => {
      if (!S || !S.urgenti.length) return `<p class="hm-vuoto">Nessuna pratica aperta. <button class="mini" data-hm-tab="studio">Apri lo Studio</button></p>`;
      return S.urgenti.map((p) => `<button class="hm-el" data-hm-p="${esc(p.id)}"><span class="hm-prio p${p.prio}">${p.prio === 1 ? "Alta" : p.prio === 2 ? "Media" : "Bassa"}</span><b>${esc(String(p.titolo).slice(0, 70))}</b>${p.cliente ? `<small>aspetta il cliente</small>` : ""}</button>${coll(p.id)}`).join("");
    },
    scadenze: (S) => {
      const L = S ? [...S.scadute.map((x) => ({ ...x, pass: true })), ...S.settimana].slice(0, 6) : [];
      if (!L.length) return `<p class="hm-vuoto">Nessuna scadenza nei prossimi 7 giorni.</p>`;
      return L.map((c) => `<button class="hm-el${c.pass ? " hm-pass" : ""}" data-hm-p="${esc(c.pid)}"><span class="hm-d">${esc(dataIt(c.d))}${c.h ? " " + esc(c.h) : ""}</span><b>${esc(String(c.t).slice(0, 70))}</b><small>${esc(String(c.titolo).slice(0, 50))}</small></button>${coll(c.pid)}`).join("");
    },
    notizie: () => {
      const N = notizie(), lim = Date.now() - 2 * 864e5;
      // v336: «stesso tema» — gruppi di notizie recenti sullo stesso argomento (significato se il modello c'è, altrimenti parole del titolo)
      setTimeout(async () => { const el = $("#hm-temi"); if (!el || !window.Significato) return; const R = N.filter((n) => Date.parse(n.pubblicata || n.visto) >= lim).slice(0, 40); try { const r = await window.Significato.raggruppa(R.map((n) => n.titolo)); el.innerHTML = r.gruppi.slice(0, 3).map((g) => `<p class="hm-riga">🧩 ${g.length} notizie sullo stesso tema: <b>${esc(String(R[g[0]].titolo).slice(0, 70))}</b></p>`).join(""); } catch (e) { /* senza raggruppamento la lista resta com'è */ } }, 0);
      const L = N.filter((n) => Date.parse(n.pubblicata || n.visto) >= lim).sort((a, b) => (b.normativa ? 1 : 0) - (a.normativa ? 1 : 0)).slice(0, 5);
      if (!L.length) return `<p class="hm-vuoto">${N.length ? "Nessuna notizia nelle ultime 48 ore." : "Le notizie si stanno caricando…"} <button class="mini" data-hm-tab="novita">Tutte le notizie</button></p>`;
      return L.map((n) => `<button class="hm-el" data-hm-n="${esc(n.id)}">${n.normativa ? `<span class="hm-prio p1">Legge</span>` : ""}<b>${esc(String(n.titolo).slice(0, 100))}</b><small>${esc(n.fonte_nome || "")}</small></button>`).join("") + `<div id="hm-temi"></div><button class="mini hm-tutte" data-hm-tab="novita">Tutte le notizie</button>`;
    },
    ia: () => {
      const Lo = window.Locale, ris = leggi("ass_riservato", false), es = leggi("ass_esami", null);
      const loc = !Lo ? "non disponibile su questo telefono" : !Lo.webgpu() ? "questo browser non la supporta" : Lo.pronta() ? `pronta (${esc(Lo.nomeMod(Lo.scelto()))})` : Lo.scelto() ? `scelta ${esc(Lo.nomeMod(Lo.scelto()))}, da caricare` : "da scaricare (una volta sola)";
      let esame = "";
      if (es && typeof es === "object") { const L = Object.entries(es).filter(([, v]) => v && v.tot).sort((a, b) => b[1].ok - a[1].ok).slice(0, 3); if (L.length) esame = `<p class="hm-riga">📝 Ultimo esame: ${L.map(([k, v]) => `${esc(k === "telefono" ? "telefono" : k)} ${v.ok}/${v.tot}`).join(" · ")}</p>`; }
      return `<p class="hm-riga">📱 IA sul telefono: ${loc}</p><p class="hm-riga">🔒 Modalità riservata: ${ris ? "<b>accesa</b> (le tue domande restano sul telefono)" : "spenta"}</p>${esame}<div class="hm-es"><button class="chip" data-hm-ia="chiavi">Chiavi ed esame delle IA</button><button class="chip" data-hm-ia="telefono">IA sul telefono</button></div>`;
    },
    // 🩺 v231 i sistemi dietro l'app: archivio protetto, spazio, copia di sicurezza, versione e dati (si riempie da solo, senza rete)
    sistema: () => { setTimeout(salute, 0); const b = +leggi("ass_ultimo_backup", 0), gg = b ? Math.floor((Date.now() - b) / 864e5) : null;
      return `<div id="hm-sis"><p class="hm-riga">Controllo…</p></div><p class="hm-riga">💾 Copia di sicurezza: ${b ? (gg === 0 ? "fatta oggi" : `${gg} giorn${gg === 1 ? "o" : "i"} fa`) : "mai fatta"}${gg == null || gg > 7 ? " · <b>conviene farla</b>" : ""}</p>
        ${diarioHtml()}<div class="hm-es"><button class="chip" data-hm-backup>Fai la copia ora</button></div>`; },
    scorciatoie: () => { const O0 = ordine(studio()), cmdOn = O0.ord.includes("comando") && !O0.off.includes("comando"), inComando = (k) => cmdOn && ["chiedi", "scanner", "mappa", "calcoli"].includes(k); // ciò che il Centro di comando mostra già non si ripete qui (niente doppioni)
     const L = scTutte(), on = scScelte(); return scModo
      ? `<p class="hm-riga">Tocca per accendere o spegnere.</p><div class="hm-griglia">${L.map(([k, e, n]) => `<button class="hm-sc${on.includes(k) ? "" : " hm-sc-off"}" data-hm-scsel="${k}" aria-pressed="${on.includes(k)}"><span>${e}</span>${n}</button>`).join("")}</div><div class="hm-es"><button class="chip" data-hm-screset>Ripristina il predefinito</button><button class="chip on" data-hm-scfine>Fatto</button></div>`
      
      : `<div class="hm-griglia">${L.filter((x) => on.includes(x[0]) && !(inComando(x[0]))).map(([k, e, n]) => `<button class="hm-sc" data-hm-sc="${k}"><span>${e}</span>${n}</button>`).join("")}</div><div class="hm-es"><button class="mini" data-hm-scmodo>Scegli i tasti</button></div>`; },
  };

  // 🧾 v232 diario degli errori (fase 1 della roadmap): gli errori del programma restano sul telefono (ultimi 30, senza dati dei clienti: solo il tipo,
  // il file e la riga) e si possono copiare per Claude. Non parte nulla in rete.
  const DIARIO = "diario_err";
  function annotaErrore(msg, dove) {
    try {
      const L = JSON.parse(localStorage.getItem(DIARIO) || "[]"), m = String(msg || "").replace(/https?:\/\/\S+/g, (u) => u.split(/[?#]/)[0]).slice(0, 160);
      const ult = L[L.length - 1];
      if (ult && ult.m === m) { ult.n = (ult.n || 1) + 1; ult.t = Date.now(); } else L.push({ t: Date.now(), m, d: String(dove || "").split("/").pop().split("?")[0].slice(0, 60), v: window.VERSIONE_APP || "" });
      localStorage.setItem(DIARIO, JSON.stringify(L.slice(-60)));
    } catch (e) { /* diario pieno o bloccato: niente */ }
  }
  window.addEventListener("error", (e) => { if (e.message && !/ResizeObserver/.test(e.message)) annotaErrore(e.message, (e.filename || "") + ":" + (e.lineno || "")); });
  window.addEventListener("unhandledrejection", (e) => { const r = e.reason; annotaErrore("Promessa non gestita: " + (r && r.message ? r.message : r), ""); });
  // v294 (scelta di Francesco): nessun errore sparisce o si nasconde; ognuno resta finché lo cancelli tu e mostra il suo stato.
  // Quando una versione corregge un errore si aggiunge qui: «corretto nella vN» vale per gli errori comparsi PRIMA di quella versione.
  const CORREZIONI = [{ re: /external Instance reference/i, v: 293 }];
  function statoErrore(x) { const c = CORREZIONI.find((k) => k.re.test(x.m)); return c && (+x.v || 0) < c.v ? { ok: true, t: `✅ corretto nella v${c.v}` } : { ok: false, t: "🔧 da correggere" }; }
  function diarioHtml() {
    let L = []; try { L = JSON.parse(localStorage.getItem(DIARIO) || "[]"); } catch (e) { /* vuoto */ }
    if (!L.length) return `<p class="hm-riga">🧾 Diario degli errori: nessuno, tutto regolare</p>`;
    return `<details class="hm-riga"><summary>🧾 Diario degli errori: ${L.length} registrat${L.length === 1 ? "o" : "i"}</summary>${L.slice().reverse().map((x) => { const st = statoErrore(x); return `<p class="ass-nota">${new Date(x.t).toLocaleString("it-IT")} · v${esc(x.v)} · ${esc(x.m)}${x.n > 1 ? ` (×${x.n})` : ""} <small>${esc(x.d)}</small><br><b>${st.t}</b> <button class="mini" data-hm-diario="del:${x.t}">Cancella</button></p>`; }).join("")}<button class="mini" data-hm-diario="copia">Copia per Claude</button> <button class="mini" data-hm-diario="vuota">Svuota</button></details>`;
  }
  window.diarioErrori = { annota: annotaErrore };

  async function salute() {
    const el = $("#hm-sis"); if (!el) return; const R = [];
    try { const p = (navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : false) || !!(window.NativoApk && window.NativoApk.nativo); R.push(p ? "📌 Archivio protetto: il telefono non cancella i tuoi dati" : "📌 Archivio non ancora protetto: tocca «Proteggi» in IA sul telefono"); } catch (e) {}
    try { const s = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; if (s && s.usage != null) R.push(`💾 Spazio usato dall'app: ${(s.usage / 1048576).toFixed(0)} MB${s.quota ? ` su ${(s.quota / 1073741824).toFixed(0)} GB disponibili` : ""}`); } catch (e) {}
    const ag = ($("#aggiornato") || {}).textContent || "";
    R.push(`🔄 Versione ${esc(window.VERSIONE_APP || "?")}${ag && !/Caricamento/.test(ag) ? " · " + esc(ag.replace(/\s*·.*$/, "")) : ""}`);
    if ($("#hm-sis")) $("#hm-sis").innerHTML = R.map((x) => `<p class="hm-riga">${x}</p>`).join("");
  }
  // ordine automatico: barra sempre prima; poi secondo ora e urgenza
  function ordineAuto(S) {
    const h = new Date().getHours(), urgente = S && S.scadute.length;
    let o = h < 12 ? ["giornata", "scadenze", "notizie", "urgenti"] : h < 18 ? ["urgenti", "scadenze", "giornata", "notizie"] : ["giornata", "scadenze", "urgenti", "notizie"];
    if (urgente) o = ["scadenze", ...o.filter((x) => x !== "scadenze")];
    return ["comando", "barra", "approvazioni", "polso", ...o, "suggerite", "funzioni", "bot", "ia", "attivita", "scorciatoie", "sistema"];
  }
  // ✨ v363 pila intelligente (come su iPhone): più riquadri in uno, si scorre di lato. Ciò che è nella pila non compare anche da solo (niente doppioni).
  const PILA_OK = ["giornata", "scadenze", "urgenti", "notizie", "approvazioni", "polso", "bot", "ia", "attivita", "casa", "suggerite"];
  const pilaChiavi = () => { const v = leggi("home_pila", null); return [...new Set(Array.isArray(v) ? v : ["giornata", "scadenze", "urgenti", "notizie"])].filter((k) => PILA_OK.includes(k) && W[k]); };
  const inPila = (k, O) => k !== "pila" && O.ord.includes("pila") && !O.off.includes("pila") && pilaChiavi().includes(k);
  function ordine(S) {
    const c = leggi("home_w", null);
    const base = c && c.ord ? [...new Set([...c.ord.filter((k) => TUTTI.includes(k)), ...TUTTI.filter((k) => !c.ord.includes(k))])] : [...new Set(ordineAuto(S))];
    const off = ((c && c.off) || []).slice(); TUTTI.filter((k) => !base.includes(k)).forEach((k) => { if (!off.includes(k)) off.push(k); }); if (!(c && c.ord && c.ord.includes("casa")) && !off.includes("casa")) off.push("casa");
    if (!(c && c.ord && c.ord.includes("comando")) && c && c.ord) base.unshift(...base.splice(base.indexOf("comando"), 1));
    const b2 = base.filter((k) => k !== "approvazioni"); b2.splice(Math.min(1, b2.length), 0, "approvazioni");
    return { ord: b2, off, mio: !!(c && c.ord) };
  }

  // 🔄 v306: nell'APK, se c'è un guscio più nuovo (parti native cambiate) un riquadro lo dice con il tasto per scaricarlo
  function bannerApk() { const n = window.NativoApk && window.NativoApk.nativo && window.NativoApk.nuovoApk && window.NativoApk.nuovoApk(); return n ? `<section class="hm-w"><div class="hm-c"><p class="hm-riga">🔄 <b>C'è un nuovo APK</b> (guscio ${n.n}, tu hai il ${n.mio}): serve per le novità native. Le novità dell'app arrivano già da sole.</p><button class="mini on" data-hm-apk>Scarica e installa</button></div></section>` : ""; }
  function disegna() {
    const box = $("#home-box"); if (!box) return;
    const S = studio(), O = ordine(S), attivo = document.activeElement && document.activeElement.id === "hm-q";
    if (window.NativoApk && window.NativoApk.sincronizza && S) window.NativoApk.sincronizza(S);
    if (pers) {
      box.innerHTML = `<div class="hm-w"><h3>Personalizza la Home</h3><p class="hm-riga">Accendi o spegni i riquadri e spostali con le frecce.</p>${O.ord.map((k, i) => `<div class="hm-pr"><label><input type="checkbox" data-hm-on="${k}"${O.off.includes(k) ? "" : " checked"}> ${esc(NOMI[k])}</label><span><button class="mini" data-hm-su="${i}" aria-label="Su"${i ? "" : " disabled"}>↑</button><button class="mini" data-hm-giu="${i}" aria-label="Giù"${i < O.ord.length - 1 ? "" : " disabled"}>↓</button></span></div>`).join("")}
        <div class="hm-es"><button class="chip" data-hm-auto>Ordine automatico</button><button class="chip on" data-hm-fine>Fatto</button></div></div>`;
      return;
    }
    // v351: una «schermata mia» attiva prende il posto dei riquadri (stesso contenitore, quindi tutti i tasti dei riquadri funzionano)
    const SM = window.Schermate && window.Schermate.attiva();
    if (SM) { if (attivo) return; box.innerHTML = bannerApk() + chipProfili() + window.Schermate.html(SM, S); return; }
    // se sta scrivendo nella barra non ridisegniamo (regola: quello che scrive non si tocca)
    if (attivo && box.querySelector(".hm-w")) { O.ord.filter((k) => k !== "barra" && !O.off.includes(k)).forEach((k) => { const el = box.querySelector(`[data-hm-w="${k}"] .hm-c`); if (el) el.innerHTML = W[k](S); }); return; }
    box.innerHTML = bannerApk() + chipProfili() + O.ord.filter((k) => !O.off.includes(k) && !inPila(k, O) && !(k === "approvazioni" && !(window.Approvazioni && window.Approvazioni.conta())) && !(k === "suggerite" && !W.suggerite(S))).map((k) => `<section class="hm-w" data-hm-w="${k}" data-sz="${dimRiq(k)}">${k === "barra" || k === "comando" ? "" : `<h3>${esc(NOMI[k])}</h3>`}<div class="hm-c">${W[k](S)}</div></section>`).join("")
      + `<p class="hm-piede"><button class="mini" data-hm-pers>Personalizza la Home</button>${O.mio ? "" : " <small>ordine automatico secondo l'ora</small>"}</p>`;
    if (bozzaBarra) { const i = $("#hm-q"); if (i) i.value = bozzaBarra; }
  }

  // 🎚️ v248 profili di lavoro: un tocco cambia ordine e riquadri della Home (stessa memoria di «Personalizza»)
  // v357: spazi preimpostati — Ufficio, Cantiere, Casa (poi Focus e Risparmio); ognuno ha i suoi riquadri e le sue funzioni agganciate, che poi puoi cambiare
  const PROF = {
    lavoro: { n: "💼 Ufficio", ord: ["comando", "barra", "approvazioni", "scadenze", "urgenti", "giornata", "suggerite", "funzioni", "notizie", "polso"], off: ["ia", "sistema", "bot", "scorciatoie", "casa", "attivita", "pila"],
      pin: ["fn:data-approvazioni", "fn:data-schede", "fn:data-biblioteca", "fn:data-norme", "fn:data-contratti", "fn:data-pianifica"] },
    cantiere: { n: "🏗️ Cantiere", ord: ["comando", "barra", "scadenze", "urgenti", "giornata", "funzioni", "scorciatoie"], off: ["notizie", "ia", "sistema", "polso", "bot", "casa", "suggerite", "attivita", "pila"],
      pin: ["fn:data-cantiere", "fn:data-sopralluogo", "fn:data-registri", "fn:data-rapporto", "fn:ui=calcoli", "fn:data-scanner"] },
    casa: { n: "🏠 Casa", ord: ["comando", "barra", "giornata", "casa", "scadenze", "funzioni", "notizie", "suggerite"], off: ["polso", "bot", "ia", "sistema", "urgenti", "scorciatoie", "approvazioni", "attivita", "pila"],
      pin: ["fn:data-famiglia", "fn:data-registri", "fn:data-finprof", "fn:ui=calcoli", "fn:ui=oggi", "fn:data-notifiche"] },
    focus: { n: "🎯 Focus", ord: ["comando", "barra", "giornata", "scadenze"], off: ["notizie", "ia", "sistema", "scorciatoie", "polso", "bot", "urgenti", "casa", "funzioni", "suggerite", "attivita", "pila"] },
    risparmio: { n: "🔋 Risparmio", ord: ["barra", "giornata", "scadenze", "urgenti"], off: ["notizie", "ia", "sistema", "scorciatoie", "casa", "funzioni", "suggerite", "attivita", "pila"] },
  };

  if (!leggi("home_mig357", 0)) { const N = leggi("home_prof_nomi", {}); if (/^casa$/i.test(N.risparmio || "")) { delete N.risparmio; scrivi("home_prof_nomi", N); } scrivi("home_mig357", 1); }
  const PROF_BASE = ["lavoro", "casa"]; // di fabbrica restano solo Ufficio e Casa; gli altri compaiono in modalità Modifica
  const profilo = () => { const k = leggi("home_prof", ""); return PROF[k] ? k : ""; };
  // v348 «workspace» tuoi: salvi il layout attuale (riquadri, misure, scorciatoie, colori e testo) con un nome e lo richiami con un tocco
  const WS = () => leggi("home_ws", []), wsAtt = () => leggi("home_ws_att", -1);
  // v350: nomi dei profili scelti da te (rinominati con la pressione lunga): valgono subito, a ogni disegno, in tutti i profili
  const NOMI_PROF = () => leggi("home_prof_nomi", {});
  const ICO_NOME = [[/casa|famigl|person/i, "🏠"], [/uffic|lavor|studio/i, "💼"], [/cantier|sopralluog/i, "🏗️"], [/focus|concentr/i, "🎯"], [/viagg|vacanz|ferie/i, "✈️"], [/notte|sera|riposo/i, "🌙"]];
  const nomeProf = (k, v) => { const o = NOMI_PROF()[k]; if (!o) return v.n; const ic = (ICO_NOME.find(([r]) => r.test(o)) || [null, v.n.split(" ")[0]])[1]; return ic + " " + o; };
  function rinominaProfilo(k, nome) { const N = NOMI_PROF(); if (nome) N[k] = String(nome).slice(0, 18); else delete N[k]; scrivi("home_prof_nomi", N); disegna(); }
  const chipProfili = () => `<div class="hm-es hm-prof-in" data-hm-profili>${Object.entries(PROF).filter(([k]) => PROF_BASE.includes(k) || (window.EdOn && window.EdOn()) || profilo() === k).map(([k, v]) => `<button class="chip${PROF_BASE.includes(k) ? "" : " hm-prof-x"}${profilo() === k && wsAtt() < 0 ? " on" : ""}" data-hm-prof="${k}">${esc(nomeProf(k, v))}</button>`).join("")}<button class="chip${wsAtt() >= 0 ? " on" : ""}" data-hm-wsmenu>▦ Layout${wsAtt() >= 0 ? ": " + esc((WS()[wsAtt()] || {}).n || "") : ""}</button>${window.Schermate ? Schermate.lista().map((s) => `<button class="chip${Schermate.attiva() && Schermate.attiva().id === s.id ? " on" : ""}" data-sm-usa="${s.id}">${esc(s.nome)}</button>`).join("") + `<button class="chip" data-sm-apri>＋ Schermata mia</button>` : ""}</div><div class="hm-es hm-barra-wd"><button class="chip on" data-wd-aggiungi>＋ Aggiungi</button><button class="chip${document.body.classList.contains("home-edit") ? " on" : ""}" data-wd-modifica>✎ Modifica</button></div>`;
  function salvaWs(nome) {
    const L = WS(), a = (window.Aspetto && Aspetto.leggi) ? Aspetto.leggi() : {}, w = { n: String(nome).trim().slice(0, 18), w: leggi("home_w", null), sz: leggi("home_sz", {}), sc: leggi("home_sc", null), wc: leggi("home_wc", {}), pin: leggi("fun_pin", []), prof: leggi("home_prof", ""), asp: { ts: a.ts || {}, d: a.d || {}, col: a.col || {}, ico: a.ico, r: a.r } };
    const i = L.findIndex((x) => x.n.toLowerCase() === w.n.toLowerCase()); if (i >= 0) L[i] = w; else L.push(w); scrivi("home_ws", L.slice(-8)); scrivi("home_ws_att", i >= 0 ? i : Math.min(L.length, 8) - 1); disegna();
  }
  function applicaWs(i) {
    const w = WS()[i]; if (!w) return;
    const rip = (k, v) => { if (v == null || (typeof v === "object" && !Object.keys(v).length && !Array.isArray(v))) localStorage.removeItem(k); else scrivi(k, v); };
    rip("home_w", w.w); rip("home_sz", w.sz); rip("home_sc", w.sc); rip("home_wc", w.wc); rip("home_prof", w.prof); if (window.Funzioni && w.pin) window.Funzioni.setPin(w.pin);
    if (window.Aspetto && Aspetto.leggi && w.asp) { const a = Aspetto.leggi(); a.ts = w.asp.ts; a.d = w.asp.d; a.col = w.asp.col; if (w.asp.ico != null) a.ico = w.asp.ico; if (w.asp.r != null) a.r = w.asp.r; Aspetto.salva(a); Aspetto.applica(); }
    scrivi("home_ws_att", i); disegna();
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest("#home-box [data-hm-ws],#home-box [data-hm-wsdel],#home-box [data-hm-prof]"); if (!t) return;
    if (t.dataset.hmWs != null) { applicaWs(+t.dataset.hmWs); e.stopImmediatePropagation(); return; }
    if (t.dataset.hmWsdel != null) { const L = WS(); L.splice(+t.dataset.hmWsdel, 1); scrivi("home_ws", L); scrivi("home_ws_att", -1); disegna(); e.stopImmediatePropagation(); return; }
    scrivi("home_ws_att", -1); // scegliendo un profilo fisso il workspace tuo non è più quello attivo
  }, true);
  document.addEventListener("click", (e) => { const t = e.target.closest && e.target.closest("#home-box [data-hm-fatto],#home-box [data-hm-rinv]"); if (!t || !window.compitoDaHome) return; e.stopImmediatePropagation(); e.preventDefault();
    const fatto = t.dataset.hmFatto != null, pid = fatto ? t.dataset.hmFatto : t.dataset.hmRinv, tit = t.dataset.hmT, n = window.compitoDaHome(pid, tit, fatto ? "fatto" : "rinvia", 1);
    if (n && window.Popup) window.Popup.toast(fatto ? "Segnato come fatto" : "Rinviato a domani", { annulla: () => { /* torna com'era */ window.compitoDaHome(pid, tit, fatto ? "riapri" : "rinvia", -1); } }); disegna(); }, true);
  // v356: funzioni agganciate / suggerite / scelta
  document.addEventListener("click", async (e) => { const t = e.target.closest && e.target.closest("#home-box [data-hm-fn],#home-box [data-hm-fnscegli],#home-box [data-hm-fncerca]"); if (!t || !window.Funzioni) return; e.stopImmediatePropagation(); e.preventDefault(); const F = window.Funzioni;
    if (t.dataset.hmFn) { F.apri(t.dataset.hmFn); return; }
    F.ricostruisci(); const voci = F.lista().filter((f) => f.tipo === "funzione").map((f) => ({ id: f.id, nome: f.nome, nota: f.nota, ico: f.ic, gruppo: t.dataset.hmFncerca == null && F.agganciata(f.id) ? "Già in Home (tocca per toglierla)" : f.area.nome, attivo: F.agganciata(f.id) }));
    if (t.dataset.hmFncerca == null) voci.sort((a, b) => (b.attivo ? 1 : 0) - (a.attivo ? 1 : 0)); // ciò che è già agganciato sta in un gruppo suo e non si ripete tra le scelte
    const s = await window.Popup.elenco({ titolo: t.dataset.hmFncerca != null ? "Cerca una funzione" : "Aggancia alla Home", voci }); if (!s) return;
    if (t.dataset.hmFncerca != null) { F.apri(s); return; } if (F.agganciata(s)) F.stacca(s); else F.aggancia(s); window.Popup.toast(F.agganciata(s) ? "Agganciata alla Home" : "Tolta dalla Home", { annulla: () => (F.agganciata(s) ? F.stacca(s) : F.aggancia(s)) }); }, true);
  document.addEventListener("click", async (e) => { const t = e.target.closest && e.target.closest("[data-hm-pilascegli]"); if (!t || !window.Popup) return; e.preventDefault(); e.stopImmediatePropagation();
    for (;;) { const K = pilaChiavi(), s = await window.Popup.elenco({ titolo: "Cosa c'è nella pila", voci: PILA_OK.filter((k) => W[k]).map((k) => ({ id: k, nome: String(NOMI[k]).replace(/^[^\wÀ-ÿ]+/u, ""), nota: K.includes(k) ? "nella pila: tocca per toglierlo" : "tocca per aggiungerlo", gruppo: K.includes(k) ? "Nella pila" : "Disponibili", attivo: K.includes(k) })).sort((a, b) => (b.attivo ? 1 : 0) - (a.attivo ? 1 : 0)) }); if (!s || s === "no") break;
      scrivi("home_pila", K.includes(s) ? K.filter((x) => x !== s) : K.concat(s)); disegna(); } }, true);
  document.addEventListener("click", (e) => { const t = e.target.closest && e.target.closest("[data-hm-sugno]"); if (!t || !window.Funzioni) return; e.preventDefault(); e.stopImmediatePropagation(); const id = t.dataset.hmSugno; window.Funzioni.scarta(id); disegna();
    if (window.Popup) window.Popup.toast("Suggerimento nascosto: lo ritrovi in ＋ Aggiungi → Tolti", { annulla: () => { window.Funzioni.riammetti(id); disegna(); } }); }, true);
  // v354: i layout si gestiscono da un solo menu (richiama, salva quello attuale, elimina)
  document.addEventListener("click", async (e) => { const t = e.target.closest && e.target.closest("#home-box [data-hm-wsmenu]"); if (!t || !window.Popup) return; e.stopImmediatePropagation(); e.preventDefault();
    const L = WS(), att = wsAtt(), voci = L.map((w, i) => ({ id: "u" + i, nome: w.n, nota: "Richiama questo layout", attivo: att === i })).concat([{ id: "salva", nome: "Salva il layout attuale…", nota: "Riquadri, misure, scorciatoie, colori e testo" }], att >= 0 ? [{ id: "del", nome: "Elimina «" + ((L[att] || {}).n || "") + "»", nota: "Non si può annullare" }] : []);
    const s = await window.Popup.scelta({ titolo: "I tuoi layout", voci }); if (!s) return;
    if (s === "salva") { const n = await window.Popup.testo({ titolo: "Nome del layout", segnaposto: "es. Mattina in cantiere", ok: "Salva" }); if (n && n.trim()) { salvaWs(n); window.Popup.toast("Layout salvato"); } }
    else if (s === "del") { const ok = await window.Popup.conferma({ pericolo: true, titolo: "Eliminare il layout?", testo: "«" + ((L[att] || {}).n || "") + "» sarà tolto.", ok: "Elimina" }); if (ok) { L.splice(att, 1); scrivi("home_ws", L); scrivi("home_ws_att", -1); disegna(); } }
    else if (s[0] === "u") applicaWs(+s.slice(1)); }, true);
  document.addEventListener("submit", (e) => { const f = e.target.closest && e.target.closest("[data-hm-wsf]"); if (!f) return; e.preventDefault(); const v = (f.querySelector("#hm-ws-nome") || {}).value || ""; if (v.trim()) salvaWs(v); });
  function applicaProfilo(k) {
    const P = PROF[k]; if (!P) return;
    const prima0 = leggi("home_prof", "lavoro") || "lavoro";
    if (prima0 === k) { disegna(); return; } // stesso profilo: non si perde l'ordine che hai scelto
    { const mioW = leggi("home_w", null); if (mioW) scrivi("home_w_" + prima0, mioW); else localStorage.removeItem("home_w_" + prima0); } // l'ordine di OGNI profilo si ricorda (prima si perdeva cambiando profilo)
    const salvato = leggi("home_w_" + k, null);
    if (salvato && salvato.ord) scrivi("home_w", salvato); else if (P.ord) { const ord = [...P.ord, ...TUTTI.filter((x) => !P.ord.includes(x))]; scrivi("home_w", { ord, off: P.off }); } else localStorage.removeItem("home_w");
    if (window.Funzioni) { const F = window.Funzioni, prima = prima0; scrivi("fun_pin_" + prima, F.pin()); const mio = leggi("fun_pin_" + k, null); F.setPin(mio || P.pin || F.pin()); }
    scrivi("home_prof", k); disegna();
  }
  // 📐 v316 riquadri a misura tua (idea da Good Lock/Home Up): tenendo premuto un riquadro si sceglie Compatto, Normale o Largo, si nasconde o si sposta.
  const dimRiq = (k) => { const z = leggi("home_sz", {}); return z[k] === 0 || z[k] === 2 ? z[k] : 1; };
  function impostaDim(k, v) { const z = leggi("home_sz", {}); if (v === 1) delete z[k]; else z[k] = v; scrivi("home_sz", z); disegna(); }
  function chiudiMenuRiq() { const m = $("#hm-menu-riq"); if (m) m.remove(); }
  function menuRiq(k) {
    chiudiMenuRiq(); const sec = $(`#home-box [data-hm-w="${k}"]`); if (!sec || k === "barra" || k === "comando") return;
    const S = studio(), O = ordine(S), i = O.ord.indexOf(k), z = dimRiq(k), m = document.createElement("div"); m.id = "hm-menu-riq"; m.className = "hm-menu-riq";
    m.innerHTML = `<b>${esc(NOMI[k] || k)}</b><div class="hm-es">${[[0, "Compatto"], [1, "Normale"], [2, "Largo"]].map(([v, t]) => `<button class="chip${z === v ? " on" : ""}" data-hm-dim="${k}" data-v="${v}">${t}</button>`).join("")}</div><div class="hm-es"><button class="chip" data-hm-muovi="${k}" data-v="-1"${i <= 0 ? " disabled" : ""}>Sposta su</button><button class="chip" data-hm-muovi="${k}" data-v="1"${i >= O.ord.length - 1 ? " disabled" : ""}>Sposta giù</button><button class="chip" data-hm-nascondi="${k}">Nascondi</button><button class="chip" data-wd-imp="${k}">Forma, colore, nome…</button><button class="chip" data-hm-chiudi-menu>Chiudi</button></div>`;
    sec.insertBefore(m, sec.firstChild.nextSibling);
  }
  let premuto = null;
  document.addEventListener("pointerdown", (e) => {
    const sec = e.target.closest && e.target.closest("#home-box .hm-w[data-hm-w]"); if (!sec || e.target.closest("button,input,textarea,a,select,.hm-menu-riq")) return;
    const k = sec.dataset.hmW; clearTimeout(premuto); premuto = setTimeout(() => { premuto = null; if (navigator.vibrate) try { navigator.vibrate(12); } catch (x) { /* ok */ } menuRiq(k); }, 550);
  });
  ["pointerup", "pointermove", "pointercancel", "scroll"].forEach((t) => document.addEventListener(t, () => { if (premuto) { clearTimeout(premuto); premuto = null; } }, true));
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest("#home-box [data-hm-dim], #home-box [data-hm-muovi], #home-box [data-hm-nascondi], #home-box [data-hm-chiudi-menu]"); if (!t) return;
    const d = t.dataset;
    if (d.hmDim) { impostaDim(d.hmDim, +d.v); return; }
    if (d.hmChiudiMenu != null) { chiudiMenuRiq(); return; }
    const S = studio(), O = ordine(S);
    if (d.hmMuovi) { const i = O.ord.indexOf(d.hmMuovi), j = i + (+d.v), o = O.ord.slice(); if (i < 0 || j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; salvaOrd(o, O.off); return; }
    if (d.hmNascondi) { const off = O.off.filter((x) => x !== d.hmNascondi); off.push(d.hmNascondi); salvaOrd(O.ord, off); }
  });
  // 🗃️ v366 niente si elimina davvero: ciò che togli dalla Home finisce in «Tolti» (＋ Aggiungi → Tolti) e si rimette con un tocco
  function tracciaTolti(prima, dopo) { let T = leggi("home_tolti", []); (dopo || []).forEach((k) => { if (!(prima || []).includes(k) && !T.includes(k)) T.push(k); }); T = T.filter((k) => (dopo || []).includes(k)); scrivi("home_tolti", [...new Set(T)]); }
  function salvaOrd(ord, off) { tracciaTolti(ordine(studio()).off, off); scrivi("home_w", { ord, off }); disegna(); }

  document.addEventListener("submit", (e) => {
    const f = e.target.closest && e.target.closest("[data-hm-form]"); if (!f) return;
    e.preventDefault(); const i = $("#hm-q"), q = i ? i.value : ""; if (!q.trim()) return;
    i.value = ""; bozzaBarra = ""; i.blur(); esegui(q);
  });
  // 🎤 v249: «premi e parla» con la dettatura del telefono; il testo resta nella barra, parte da solo solo se è un comando riconosciuto (nessuna IA consumata)
  let sr = null;
  function parla(btn) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, i = $("#hm-q");
    if (!SR) { if (i) { i.placeholder = "Dettatura non disponibile qui: usa il microfono della tastiera"; i.focus(); } return; }
    if (sr) { try { sr.stop(); } catch (e) {} return; }
    sr = new SR(); sr.lang = "it-IT"; sr.interimResults = true; sr.continuous = false; let fin = "";
    btn.classList.add("on"); btn.textContent = "■";
    sr.onresult = (ev) => { let t = ""; for (const r of ev.results) { t += r[0].transcript; if (r.isFinal) fin = t; } if (i) { i.value = t; bozzaBarra = t; } };
    const chiudi = () => { sr = null; btn.classList.remove("on"); btn.textContent = "🎤"; const q = ((i && i.value) || fin || "").trim(); if (q && i) { i.value = ""; bozzaBarra = ""; esegui(q); } };
    sr.onend = chiudi; sr.onerror = () => { /* onend chiude */ };
    try { sr.start(); } catch (e) { sr = null; btn.classList.remove("on"); btn.textContent = "🎤"; }
  }
  document.addEventListener("input", (e) => { if (e.target && e.target.id === "hm-q") bozzaBarra = e.target.value; });
  window.addEventListener("apk-nuovo", () => { try { disegna(); } catch (e) { /* mai fermare la Home */ } });
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("[data-hm-apk]") && window.NativoApk) window.NativoApk.scaricaApk(); });
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest("#home-box [data-hm-es], #home-box [data-hm-p], #home-box [data-hm-n], #home-box [data-hm-tab], #home-box [data-hm-sc], #home-box [data-hm-ia], #home-box [data-hm-mic], #home-box [data-hm-appr], #home-box [data-hm-pers], #home-box [data-hm-prof], #home-box [data-hm-fine], #home-box [data-hm-auto], #home-box [data-hm-su], #home-box [data-hm-giu], #home-box [data-hm-on], #home-box [data-hm-scsel], #home-box [data-hm-scmodo], #home-box [data-hm-scfine], #home-box [data-hm-screset], #home-box [data-hm-backup], #home-box [data-hm-diario]");
    if (!t) return;
    const d = t.dataset, S = studio(), O = ordine(S);
    if (d.hmEs != null) { const i = $("#hm-q"); if (i) { i.value = d.hmEs; bozzaBarra = d.hmEs; i.focus(); } return; }
    if (d.hmScmodo != null) { scModo = true; disegna(); return; }
    if (d.hmScfine != null) { scModo = false; disegna(); return; }
    if (d.hmScreset != null) { localStorage.removeItem("home_sc"); disegna(); return; }
    if (d.hmScsel) { const on = scScelte(), k = d.hmScsel, n = on.includes(k) ? on.filter((x) => x !== k) : on.concat(k); if (n.length) localStorage.setItem("home_sc", JSON.stringify(n)); disegna(); return; }
    if (d.hmRisx != null) { RIS = null; disegna(); return; }
    if (d.hmP) { if (window.apriPraticaStudio) { window.vaiTab("studio"); window.apriPraticaStudio(d.hmP); } return; }
    if (d.hmN) { const n = notizie().find((x) => x.id === d.hmN); if (n && typeof apriNews === "function") apriNews(n); return; }
    if (d.hmTab) { window.vaiTab(d.hmTab); return; }
    if (d.hmSc) { const k = d.hmSc; if (k === "mappa") esegui("mappa"); else if (k === "calcoli") esegui("calcoli"); else if (k === "verifiche") esegui("verifiche"); else if (k === "scanner") { if (window.Scanner) window.Scanner.apri({}); } else if (k === "biblioteca") { if (window.BIBLIO) window.BIBLIO.apri(); } else if (k === "wiki") { if (window.Wiki) window.Wiki.apri(); } else if (k === "home-ia") { window.vaiTab("studio"); if (window.apriIAStudio) window.apriIAStudio("chiavi"); window.scrollTo(0, 0); } else window.vaiTab(k); return; }
    if (d.hmIa != null) { window.vaiTab("studio"); if (window.apriIAStudio) window.apriIAStudio(d.hmIa); window.scrollTo(0, 0); if (d.hmIa === "telefono") setTimeout(() => { const x = document.querySelector("[data-ass-locusa], [data-ass-locprova]"); if (x) x.scrollIntoView({ block: "center" }); }, 350); return; }
    if (d.hmDiario) { if (/^del:/.test(d.hmDiario)) { const id = +d.hmDiario.slice(4); let L = []; try { L = JSON.parse(localStorage.getItem(DIARIO) || "[]"); } catch (x) { /* vuoto */ } localStorage.setItem(DIARIO, JSON.stringify(L.filter((x) => x.t !== id))); disegna(); } else if (d.hmDiario === "vuota") { localStorage.removeItem(DIARIO); disegna(); } else { let L = []; try { L = JSON.parse(localStorage.getItem(DIARIO) || "[]"); } catch (x) { /* vuoto */ } const tx = "Errori registrati dall'app Super Agente:\n" + L.map((x) => `${new Date(x.t).toISOString()} v${x.v} ${x.m} (${x.d})${x.n > 1 ? " x" + x.n : ""} [${statoErrore(x).t.replace(/^\S+ /, "")}]`).join("\n"); (navigator.clipboard ? navigator.clipboard.writeText(tx) : Promise.reject()).then(() => { t.textContent = "Copiato"; }, () => { t.textContent = "Non riesco a copiare"; }); } return; }
    if (d.hmBackup != null) { if (window.esportaStudio) window.esportaStudio(); setTimeout(disegna, 1500); return; }
    if (d.hmAppr != null) { if (window.Approvazioni) window.Approvazioni.apri(); return; }
    if (d.hmMic != null) { parla(t); return; }
    if (d.hmProf) { applicaProfilo(d.hmProf); return; }
    if (d.hmPers != null) { pers = true; disegna(); window.scrollTo(0, 0); return; }
    if (d.hmFine != null) { pers = false; disegna(); return; }
    if (d.hmAuto != null) { localStorage.removeItem("home_w"); localStorage.removeItem("home_prof"); localStorage.removeItem("home_sz"); pers = false; disegna(); return; }
    if (d.hmSu != null || d.hmGiu != null) { const i = +(d.hmSu != null ? d.hmSu : d.hmGiu), j = d.hmSu != null ? i - 1 : i + 1, o = O.ord.slice(); if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; salvaOrd(o, O.off); return; }
    if (d.hmOn) { const off = O.off.filter((k) => k !== d.hmOn); if (!t.checked) off.push(d.hmOn); salvaOrd(O.ord, off); return; }
  });

  // si ridisegna quando si torna alla Home, quando arrivano le notizie e ogni minuto (scadenze, ora)
  window.aggiornaHome = disegna;
  document.addEventListener("ed-cambiato", () => disegna());
  window.HOME = { ridisegna: () => disegna(), NOMI, riquadro: (k, S) => (W[k] ? `<section class="hm-w" data-hm-w="${k}" data-sz="${dimRiq(k)}">${k === "barra" || k === "comando" ? "" : `<h3>${esc(NOMI[k])}</h3>`}<div class="hm-c">${W[k](S)}</div></section>` : ""), scorciatoieTutte: () => SC_BASE, tracciaTolti, pilaChiavi, PILA_OK, rinominaProfilo, esegui, disegna, ordineAuto, applicaProfilo, profilo, PROF, ordine, leggi, scrivi, studio, dimRiq, impostaDim, TUTTI, W, menuRiq };
  const sePrima = () => { if (document.body.dataset.tab === "home") disegna(); };
  setInterval(() => { if (!document.hidden) sePrima(); }, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) sePrima(); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", disegna); else disegna();
  setTimeout(disegna, 1500); // le notizie e le pratiche arrivano dopo l'avvio
})();
