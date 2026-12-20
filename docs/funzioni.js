/* 🧬 Registro unico delle funzioni (v356) — il cuore dell'ecosistema.
   Ogni funzione dell'app (le voci di Altro, i riquadri della Home, le schede) esiste UNA volta qui, con:
   nome · icona · area · parole per trovarla · azione di apertura · widget (riquadro Home) · se è agganciata · quando è stata usata.
   Da qui nascono: la ricerca in tutta l'app (barra della Home e Cerca), «Le tue funzioni» (agganciate alla Home), «Suggerite per te» (secondo cosa succede nello studio),
   il menu «Aggancia alla Home» con la pressione lunga, e il controllo automatico delle regole di integrazione.
   REGOLE DI INTEGRAZIONE (ogni funzione nuova deve avere): 1 nome · 2 icona · 3 area · 4 parole di ricerca · 5 apertura dalla barra universale · 6 agganciabile alla Home · 7 un widget (se ha numeri o stati da mostrare) · 8 collegamenti con le altre (pratica, norma, mappa, documento) · 9 permessi (riservato = mai online).
   Nulla viene tolto: Altro resta com'è; il registro lo legge e lo collega al resto. */
(function () {
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* pieno */ } };
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  // parole in più per trovare le funzioni anche col linguaggio di tutti i giorni
  const PAROLE = {
    "data-misura": "misura pdf tavola scala lunghezza area metri quadri computo conteggio takeoff planimetria", "data-pronto": "pronto per partire offline senza internet campo preparare ascolta punto pratica voce", "data-schede": "schede clienti illustrate presentazione", "data-fatti": "fatti date validità", "data-dossier": "dossier pratica cartella", "data-sopralluogo": "sopralluogo foto voce visita", "data-ricette": "ricette procedure", "data-appv": "appunti veloci rapidi nota fissa promemoria scrivi subito", "data-pnote": "note interne etichette da richiamare manca firma verbale riunione decisioni azioni commenti", "data-approvazioni": "approvare conferma coda decisioni", "data-cestino": "cestino ripristina eliminati",
    "data-biblioteca": "pdf documenti norme libreria cerca nei documenti", "data-contratti": "contratto clausole incarico parcella", "data-wiki": "wiki collegamenti sentenze norme citate", "data-norme": "norme leggi dpr tue 380 cila scia sanatoria", "data-scanner": "scanner scansione foto documento pdf", "data-tabelle": "tabelle excel foto tabella", "data-confronto": "confronto confronti due auto immobili offerte differenze",
    "data-cantiere": "cantiere sal pos psc imprese giornale lavori", "data-registri": "registri manutenzioni garanzie preventivi ore", "data-pianifica": "pianificazione ore carico compiti calendario", "data-bim-file": "bim ifc 3d modello",
    "data-rapporto": "rapporto zona sismica clima territorio", "data-mappe-off": "mappe offline senza internet", "data-rete": "rete tecnici collaboratori", "data-verifiche": "verifiche controlli vincoli", "data-sentinelle": "sentinelle enti albo bandi pagine",
    "data-ui=calcoli": "calcoli calcolatori imu iva mutuo detrazioni", "data-famiglia": "famiglia persona scadenze spese viaggi", "data-finprof": "finanza investimenti risparmio profilo", "data-ui=gare": "gare appalti bandi",
    "data-regole": "regole se allora avvisi automatici", "data-missioni": "missioni obiettivi", "data-incarichi": "incarichi tecnici squadra orchestra", "data-registro": "registro attività diario",
    "data-gestoreia": "ia telefono modelli locali gemma qwen scarica", "data-notifiche": "notifiche telegram avvisi silenzio", "data-monitor": "monitor batteria memoria", "data-diagnosi": "diagnosi problemi salute app", "data-catalogo": "catalogo strumenti chiavi", "data-radar": "radar repo novità tecnologie",
    "data-guarda": "guarda schermata occhio leggi cosa vedo spiega questa pagina chiedi al tecnico voce parlare microfono joyride", "data-umore": "umore notizie mercato", "data-aspetto": "aspetto tema colori grafica icone", "data-ui=backup": "backup copia sicurezza", "data-cassaforte": "cassaforte chiavi cifrate"
  };
  const TAB = [["home", "Home", "la tua giornata, i widget"], ["novita", "Notizie", "rassegna e novità normative"], ["studio", "Studio", "pratiche, clienti e tecnici"], ["archivio", "Cerca", "cerca in tutta l'app"], ["altro", "Altro", "tutte le funzioni per area"]];
  const icoTab = { home: "home", novita: "newspaper", studio: "briefcase", archivio: "search", altro: "layout-grid" };
  let cache = null;
  function costruisci() {
    const X = window.AltroIdx, L = [];
    if (X) X.righe().forEach((r) => { if (r.querySelector("input")) return; const k = X.chiave(r), nome = X.titolo(r).trim(); if (!nome) return; const a = X.areaDi(r) || { id: "altro", nome: "Altro", h: 215 };
      L.push({ id: "fn:" + k, tipo: "funzione", nome, nota: X.sotto(r).trim(), ic: (r.querySelector(".ui-ic") || {}).innerHTML || "", area: a, chiave: k, el: r, parole: norm(nome + " " + X.sotto(r) + " " + a.nome + " " + (PAROLE[k.replace("=", "=")] || PAROLE["data-" + k] || PAROLE[k] || "")) }); });
    TAB.forEach(([t, n, d]) => L.push({ id: "tab:" + t, tipo: "schermata", nome: n, nota: d, ic: window.ICONE && window.ICONE.I[icoTab[t]] ? window.ICONE.svg(icoTab[t]) : "", area: { id: "schermate", nome: "Schermate", h: 215 }, parole: norm(n + " " + d) }));
    const H = window.HOME && window.HOME.NOMI; if (H) Object.keys(H).forEach((k) => L.push({ id: "wid:" + k, tipo: "widget", nome: String(H[k]).replace(/^[^\wÀ-ÿ]+/u, "").trim(), nota: "riquadro della Home", ic: "", area: { id: "home", nome: "Home", h: 215 }, parole: norm(H[k] + " widget riquadro home") }));
    return L;
  }
  const lista = () => (cache = cache || costruisci());
  const ricostruisci = () => { cache = null; return lista(); };
  const poi = (id) => lista().find((f) => f.id === id);
  // ---- apertura e uso ----
  const usi = () => J("fun_usi", {});
  function segna(f) { const u = usi(); u[f.id] = { n: ((u[f.id] || {}).n || 0) + 1, t: Date.now() }; W("fun_usi", u); }
  function apri(id) {
    const f = typeof id === "string" ? poi(id) : id; if (!f) return false; segna(f);
    if (f.tipo === "schermata") { if (window.vaiTab) window.vaiTab(f.id.slice(4)); return true; }
    if (f.tipo === "widget") { if (window.vaiTab) window.vaiTab("home"); setTimeout(() => { const w = document.querySelector(`[data-hm-w="${f.id.slice(4)}"]`); if (w && w.scrollIntoView) w.scrollIntoView({ behavior: "smooth", block: "center" }); }, 250); return true; }
    if (f.el) { f.el.click(); return true; } return false;
  }
  // ---- ricerca ----
  function cerca(q, max) {
    const t = norm(q).split(" ").filter((w) => w.length > 1); if (!t.length) return []; const U = usi();
    return lista().map((f) => { let s = 0; const nn = norm(f.nome); t.forEach((w) => { if (nn.startsWith(w)) s += 6; else if (nn.includes(w)) s += 4; else if (f.parole.includes(w)) s += 2; else if (f.parole.split(" ").some((p) => p.length > 3 && w.length > 3 && (p.startsWith(w.slice(0, 4)) || w.startsWith(p.slice(0, 4))))) s += 1; }); if (s && U[f.id]) s += Math.min(2, U[f.id].n / 3); return { f, s }; })
      .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, max || 6).map((x) => x.f);
  }
  // ---- agganciate alla Home ----
  const pin = () => [...new Set(J("fun_pin", []))];
  const agganciata = (id) => pin().includes(id);
  function setPin(L) { W("fun_pin", [...new Set(L || [])].filter((id) => poi(id)).slice(0, 12)); if (window.aggiornaHome) window.aggiornaHome(); }
  function aggancia(id) { const P = pin(); if (!P.includes(id)) { P.push(id); W("fun_pin", P.slice(-12)); } W("fun_tolte", J("fun_tolte", []).filter((x) => x !== id)); if (window.aggiornaHome) window.aggiornaHome(); }
  function stacca(id) { if (pin().includes(id)) W("fun_tolte", [id, ...J("fun_tolte", []).filter((x) => x !== id)].slice(0, 30)); W("fun_pin", pin().filter((x) => x !== id)); if (window.aggiornaHome) window.aggiornaHome(); }
  // nulla si elimina: le funzioni staccate e i suggerimenti scartati restano recuperabili (nascosti.js)
  const tolte = () => J("fun_tolte", []).filter((i) => poi(i) && !pin().includes(i)), scartate = () => Object.keys(J("sug_no", {})).filter((i) => poi(i));
  function scarta(id) { const s = J("sug_no", {}); s[id] = Date.now(); W("sug_no", s); }
  function riammetti(id) { const s = J("sug_no", {}); delete s[id]; W("sug_no", s); }
  // ---- suggerite secondo il contesto (senza IA: regole sullo stato dello studio) ----
  function suggerite(S, max) {
    const out = [], add = (id, perche) => { const f = poi(id); if (f && !out.some((x) => x.f.id === id)) out.push({ f, perche }); };
    const k = (n) => "fn:" + n.replace(/^data-(ui|goto)=/, "$1="), appr = window.Approvazioni ? window.Approvazioni.conta() : 0, ora = new Date().getHours();
    if (appr) add(k("data-approvazioni"), `${appr} da approvare`);
    if (S && S.scadute && S.scadute.length) { add(k("data-pianifica"), `${S.scadute.length} scadenze passate: ripianifica`); add(k("data-regole"), "avvisi automatici per non perderne"); }
    if (S && S.attesa) add(k("data-schede"), `${S.attesa} in attesa del cliente: scheda illustrata`);
    if (S && S.ferme) add(k("data-incarichi"), "pratiche ferme: dai un incarico");
    if (S && S.aperte) { add(k("data-norme"), "norme per le pratiche aperte"); add(k("data-biblioteca"), "cerca nei tuoi documenti"); }
    if (ora >= 7 && ora < 10) add(k("data-ui=oggi"), "le notizie di oggi"); if (ora >= 17) add(k("data-registro"), "cosa è successo oggi");
    const U = usi(); Object.keys(U).sort((a, b) => U[b].t - U[a].t).slice(0, 3).forEach((id) => add(id, "usata da poco"));
    const no = J("sug_no", {}); return out.filter((x) => !agganciata(x.f.id) && !no[x.f.id]).slice(0, max || 4);
  }
  // ---- controllo delle regole di integrazione ----
  function regole() { const R = []; lista().forEach((f) => { const m = []; if (!f.nome) m.push("nome"); if (f.tipo === "funzione" && !f.ic) m.push("icona"); if (!f.area) m.push("area"); if (f.parole.length < 4) m.push("parole di ricerca"); if (f.tipo === "funzione" && !f.el) m.push("apertura"); if (m.length) R.push({ id: f.id, nome: f.nome, mancano: m }); }); return R; }
  // ---- aggancia dalla pressione lunga ----
  const di = (el) => { const r = el && el.closest && el.closest("#tab-altro .ui-riga,#altro-area .ui-riga,#altro-hub .ui-riga"); if (!r) return null; const X = window.AltroIdx; return X ? poi("fn:" + X.chiave(r)) : null; };
  // ---- ricerca nella barra della Home e in Cerca: sotto al campo compaiono le funzioni che corrispondono ----
  document.addEventListener("input", (e) => {
    const q = e.target && e.target.id; if (q !== "hm-q" && q !== "cerca") return;
    const dopo = q === "hm-q" ? e.target.closest("form") : e.target; if (!dopo) return; let box = dopo.nextElementSibling; if (!box || !box.classList.contains("fn-ris")) { box = document.createElement("div"); box.className = "fn-ris"; dopo.insertAdjacentElement("afterend", box); }
    const R = e.target.value.trim().length >= 2 ? cerca(e.target.value, 5) : [];
    box.innerHTML = R.length ? `<small>Funzioni</small>${R.map((f) => `<button class="fn-r" data-fn-apri="${f.id.replace(/"/g, "&quot;")}"><span class="fn-i">${f.ic || ""}</span><span><b>${f.nome}</b><small>${f.area.nome}${f.nota ? " · " + f.nota.slice(0, 48) : ""}</small></span></button>`).join("")}` : "";
  });
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-fn-apri]"); if (b) { e.preventDefault(); e.stopPropagation(); apri(b.dataset.fnApri); } }, true);
  window.Funzioni = { tolte, scartate, scarta, riammetti, setPin, lista, ricostruisci, poi, apri, cerca, pin, agganciata, aggancia, stacca, suggerite, regole, di, usi, PAROLE };
  setTimeout(ricostruisci, 700);
})();
